#!/usr/bin/env python3
"""Publish silent daily summaries and prepare one user-led review per ISO week."""

from __future__ import annotations

import argparse
from datetime import date, datetime, time, timedelta
from functools import lru_cache
from hashlib import file_digest
import io
import json
import os
from pathlib import Path
import re
import shlex
import subprocess
import sys
from tempfile import NamedTemporaryFile, TemporaryDirectory
from zoneinfo import ZoneInfo

from botocore.exceptions import ClientError
import yaml

from review_sources import collect_activity, ephemeral_files, periodic_report_account, verify_lark_identity


SKILL = Path(__file__).resolve().parents[1]
REPO = SKILL.parents[3]
sys.path.insert(0, str(REPO / "scripts"))
import object_store

TIMEZONE = ZoneInfo("Asia/Shanghai")
DAY_BOUNDARY = time(23, 30)
DAILY_ROOT = "data/daily_log"
WEEKLY_ROOT = "data/weekly_review"
DAY_SECTIONS = ("项目推进", "关键结论", "卡点", "待办线索")
WEEK_SECTIONS = ("本周进展", "时间分布", "卡点", "建议沉淀")


class StorageError(RuntimeError):
    pass


@lru_cache(maxsize=1)
def storage_client():
    name = "PERIODIC_REVIEW_OBJECT_CONFIG"
    setting = os.environ.get(name)
    env = SKILL / ".env"
    if setting is None and env.is_file():
        for line in env.read_text(encoding="utf-8").splitlines():
            key, separator, value = line.strip().removeprefix("export ").partition("=")
            if separator and key.rstrip() == name:
                words = shlex.split(value, comments=True)
                if len(words) > 1:
                    raise ValueError(f"quote paths containing spaces in {env}")
                setting = words[0] if words else None
                break
    path = Path(setting or "~/.config/lifekernel/object-storage.json").expanduser()
    try:
        return object_store.client(REPO / path)
    except Exception as exc:
        raise StorageError("periodic review storage configuration is unavailable") from exc


def now_local() -> datetime:
    return datetime.now(TIMEZONE)


def day_window(target: date) -> tuple[datetime, datetime]:
    end = datetime.combine(target, DAY_BOUNDARY, TIMEZONE)
    return end - timedelta(days=1), end


def latest_completed_day(current: datetime) -> date:
    current = current.astimezone(TIMEZONE) if current.tzinfo else current.replace(tzinfo=TIMEZONE)
    target = current.date()
    return target if current >= day_window(target)[1] else target - timedelta(days=1)


def date_key(target: date, name: str = "summary.md") -> str:
    return f"{DAILY_ROOT}/{target:%Y/%m/%d}/{name}"


def week_id(monday: date) -> str:
    year, week, _ = monday.isocalendar()
    return f"{year}-W{week:02}"


def week_key(monday: date, file: str) -> str:
    label = week_id(monday)
    return f"{WEEKLY_ROOT}/{label[:4]}/{label}/{file}"


def week_page(project: Path, monday: date) -> Path:
    label = week_id(monday)
    return project / "wiki/journal/weeks" / label[:4] / label / "review.md"


def resolve_week(label: str | None, current: datetime) -> date:
    latest = latest_completed_day(current)
    sunday = latest - timedelta(days=(latest.weekday() + 1) % 7)
    if not label:
        return sunday - timedelta(days=6)
    match = re.fullmatch(r"(\d{4})-W(\d{2})", label)
    if not match:
        raise ValueError("week must use YYYY-Www")
    monday = date.fromisocalendar(int(match[1]), int(match[2]), 1)
    if monday + timedelta(days=6) > latest:
        raise ValueError("the selected week has not closed")
    return monday


def read_object(key: str, *, version: str | None = None) -> tuple[bytes, str] | None:
    s3, bucket = storage_client()
    stream = io.BytesIO()
    try:
        result = object_store.read(s3, bucket, key, stream, version)
    except ClientError as exc:
        if exc.response["Error"]["Code"] in {"NoSuchKey", "404"} and version is None:
            return None
        raise StorageError(f"cannot read {key}") from exc
    except Exception as exc:
        raise StorageError(f"cannot read {key}") from exc
    if result["version_id"] in (None, "", "null") or (version and result["version_id"] != version):
        raise StorageError(f"expected a versioned object: {key}")
    return stream.getvalue(), object_store.object_uri(bucket, key, result["version_id"])


def existing_version(key: str) -> str | None:
    s3, bucket = storage_client()
    try:
        result = object_store.stat(s3, bucket, key)
    except ClientError as exc:
        if exc.response["Error"]["Code"] in {"NoSuchKey", "404", "NotFound"}:
            return None
        raise StorageError(f"cannot inspect {key}") from exc
    if result["version_id"] in (None, "", "null"):
        raise StorageError(f"expected a versioned object: {key}")
    return result["version_id"]


def digest(path: Path) -> bytes:
    with path.open("rb") as stream:
        return file_digest(stream, "sha256").digest()


def put_verified(key: str, path: Path) -> str:
    s3, bucket = storage_client()
    result = object_store.put(s3, bucket, path, key, immutable=True)
    version = result["version_id"]
    if version in (None, "", "null"):
        raise StorageError(f"write not verified: {key}")
    with TemporaryDirectory(dir=path.parent) as directory:
        copy = Path(directory) / path.name
        remote = object_store.get(s3, bucket, key, copy, version)
        if remote["version_id"] != version or remote["bytes"] != path.stat().st_size or digest(copy) != digest(path):
            raise StorageError(f"write not verified: {key}")
    return object_store.object_uri(bucket, key, version)


def synthesize(kind: str, work: Path, context: str) -> str:
    prompt = (SKILL / f"references/prompts/{kind}-summary.md").read_text(encoding="utf-8")
    output = work / ".model-output.md"
    result = subprocess.run(
        ["codex", "exec", "--skip-git-repo-check", "--ephemeral", "--sandbox", "read-only",
         "--output-last-message", str(output), "-"],
        input=prompt + "\n\n" + context, text=True, cwd=work, capture_output=True, timeout=1800,
    )
    if result.returncode or not output.is_file():
        raise RuntimeError(f"{kind} synthesis failed (Codex exit {result.returncode})")
    return output.read_text(encoding="utf-8").strip()


def check_sections(text: str, expected_title: str, sections: tuple[str, ...]) -> None:
    lines = text.splitlines()
    headings = [(i, line) for i, line in enumerate(lines) if line.startswith(("# ", "## "))]
    if (not headings or headings[0] != (0, expected_title)
        or [line for _, line in headings[1:]] != [f"## {section}" for section in sections]):
        raise ValueError(f"unexpected title or sections for {expected_title}")
    offsets = [i for i, _ in headings[1:]] + [len(lines)]
    if any(not any(line.strip() for line in lines[left + 1:right]) for left, right in zip(offsets, offsets[1:])):
        raise ValueError(f"empty section in {expected_title}")


def check_day_summary(text: str, target: date) -> None:
    body, heading, coverage = text.partition("\n## 采集覆盖\n")
    check_sections(body, f"# 日摘要 {target}", DAY_SECTIONS)
    if not heading or not coverage.strip():
        raise ValueError(f"missing collection coverage for {target}")
    if not 30 <= len(text.splitlines()) <= 60:
        raise ValueError("daily summary must contain 30–60 lines, including coverage")


def run_day(project: Path, target: date) -> dict:
    key = date_key(target)
    if existing := read_object(key):
        check_day_summary(existing[0].decode("utf-8"), target)
        return {"status": "already-published", "uri": existing[1]}
    start, end = day_window(target)
    with TemporaryDirectory(prefix="lifekernel-day-") as directory:
        work = Path(directory)
        raw = work / "feishu-raw"
        coverage = collect_activity(project, target, work, start, end)
        snapshot_key = date_key(target, "snapshot.tar.zst")
        version = existing_version(snapshot_key)
        members = ephemeral_files(raw)
        footer = ["## 采集覆盖", f"- 窗口（北京时间）：[{start.isoformat()}, {end.isoformat()})",
                  *(f"- {line}" for line in coverage)]
        if version or members:
            footer.append("- 飞书易逝原件：当天快照")
        title = f"# 日摘要 {target}"
        draft = synthesize("day", work, f"标题：{title}\n已登记来源覆盖：\n" + "\n".join(footer))
        check_day_summary(draft + "\n\n" + "\n".join(footer) + "\n", target)
        if version or members:
            snapshot = work / "snapshot.tar.zst"
            if version:
                s3, bucket = storage_client()
                remote = object_store.get(s3, bucket, snapshot_key, snapshot, version)
                if remote["version_id"] != version:
                    raise StorageError(f"unexpected snapshot version: {snapshot_key}")
                subprocess.run(["tar", "--zstd", "-tf", str(snapshot)], stdout=subprocess.DEVNULL, check=True)
                uri = object_store.object_uri(bucket, snapshot_key, version)
            else:
                subprocess.run(["tar", "--zstd", "-C", str(raw), "--no-recursion", "-cf", str(snapshot),
                                "--", *(path.as_posix() for path in members)], check=True)
                uri = put_verified(snapshot_key, snapshot)
            footer[-1] = f"- 飞书易逝原件：[当天快照]({uri})"
        path = work / "summary.md"
        path.write_text(draft + "\n\n" + "\n".join(footer) + "\n", encoding="utf-8")
        return {"status": "published", "uri": put_verified(key, path)}


def send_invitation(project: Path, message: str, idempotency_key: str) -> dict:
    account = periodic_report_account(project / "feishu/身份/accounts.yaml")
    verify_lark_identity(account)
    command = ["lark-cli", "--profile", account["lark_profile"], "im", "+messages-send",
               "--as", "bot", "--user-id", account["open_id"], "--text", message,
               "--idempotency-key", idempotency_key, "--format", "json"]
    response = subprocess.run(command, capture_output=True, text=True, timeout=60)
    if response.returncode:
        raise RuntimeError(f"Feishu invitation failed (exit {response.returncode})")
    payload = json.loads(response.stdout)
    if payload.get("ok") is False or payload.get("code", 0) != 0:
        raise RuntimeError("Feishu invitation failed")
    message_id = payload.get("data", payload).get("message_id")
    if not message_id:
        raise RuntimeError("Feishu response lacks message_id; retry with the same idempotency key")
    return {"message_id": message_id}


def run_week(project: Path, monday: date) -> dict:
    label, brief_key = week_id(monday), week_key(monday, "brief.md")
    receipt_key = week_key(monday, "notified.json")
    if week_page(project, monday).exists():
        return {"status": "already-published", "week": label}
    with TemporaryDirectory(prefix="lifekernel-week-") as directory:
        work = Path(directory)
        brief = read_object(brief_key)
        if brief is None:
            coverage, available = [], 0
            for offset in range(7):
                day = monday + timedelta(days=offset)
                summary = read_object(date_key(day))
                if summary is None:
                    coverage.append(f"- {day}：缺少日摘要")
                    continue
                text = summary[0].decode("utf-8")
                check_day_summary(text, day)
                (work / f"{day}.md").write_text(text, encoding="utf-8")
                coverage.append(f"- {day}：[日摘要]({summary[1]})")
                available += 1
            if not available:
                return {"status": "no-summaries", "week": label,
                        "missing": [(monday + timedelta(days=i)).isoformat() for i in range(7)]}
            footer = "\n".join([f"## 材料覆盖（{available}/7 天）", *coverage])
            title = f"# 周复盘简报 {label}"
            draft = synthesize("week", work, f"标题：{title}\n{footer}")
            check_sections(draft, title, WEEK_SECTIONS)
            path = work / "brief.md"
            path.write_text(f"{draft}\n\n{footer}\n", encoding="utf-8")
            uri = put_verified(brief_key, path)
        else:
            uri = brief[1]

        if receipt := read_object(receipt_key):
            saved = json.loads(receipt[0])
            if not isinstance(saved, dict) or not saved.get("message_id"):
                raise ValueError(f"invalid notification receipt for {label}")
            return {"status": "already-notified", "week": label, "uri": uri}
        receipt = send_invitation(project, f"{label} 的周复盘材料已准备好。找个时间聊一次："
                                  f"打开 LifeKernel，说“开始 {label} 的周复盘”即可。", f"lk-review-week-{label}")
        receipt_path = work / "notified.json"
        receipt_path.write_text(json.dumps(receipt, ensure_ascii=False) + "\n", encoding="utf-8")
        put_verified(receipt_key, receipt_path)
        return {"status": "notified", "week": label, "uri": uri}


def show_week(project: Path, monday: date) -> dict:
    brief = read_object(week_key(monday, "brief.md"))
    if brief is None:
        raise ValueError(f"weekly brief is not available: {week_id(monday)}")
    return {"week": week_id(monday), "document": str(week_page(project, monday)),
            "brief_uri": brief[1], "brief": brief[0].decode("utf-8")}


def validated_week(project: Path, monday: date, document: Path, *, conversation: str, closed: bool) -> bytes:
    prefix = "conversation://"
    if not closed or not conversation.startswith(prefix) or not conversation.removeprefix(prefix).strip():
        raise ValueError("explicit user closure and its conversation:// source are required")
    brief_uri = show_week(project, monday)["brief_uri"]
    data = document.read_bytes()
    match = re.fullmatch(r"---[ \t]*\n(.*?)\n---[ \t]*\n(.*)", data.decode("utf-8"), re.DOTALL)
    if not match:
        raise ValueError("weekly Note must have YAML frontmatter")
    frontmatter, body = yaml.safe_load(match[1]), match[2]
    if not isinstance(frontmatter, dict):
        raise ValueError("weekly Note frontmatter must be a mapping")
    sources = frontmatter.get("sources")
    resources = [item.get("resource") for item in sources if isinstance(item, dict)] if isinstance(sources, list) else []
    title, description = frontmatter.get("title"), frontmatter.get("description")
    if (frontmatter.get("type") != "Note" or frontmatter.get("status") != "stable"
        or not isinstance(title, str) or week_id(monday) not in title
        or not isinstance(description, str) or not description.strip() or not body.strip()
        or not {brief_uri, conversation}.issubset(resources)):
        raise ValueError("stable weekly Note must include the selected week, brief version and closing conversation")
    return data


def plan_mneme_week(project: Path, monday: date, document: Path, *, conversation: str, closed: bool) -> dict:
    """Prepare one create-only MCP edit. The Mneme server owns publication."""
    data = validated_week(project, monday, document, conversation=conversation, closed=closed)
    label = week_id(monday)
    return {"path": f"/episodic/weeks/{label[:4]}/{label}/review.md",
            "content": data.decode("utf-8"), "expected": None}


def publish_week(project: Path, monday: date, document: Path, *, conversation: str, closed: bool) -> Path:
    if (project / "memory/index.md").exists():
        raise ValueError("Use plan-mneme-week and mneme_save_pages in this workspace")
    target = week_page(project, monday)
    if target.exists():
        raise FileExistsError(target)
    data = validated_week(project, monday, document, conversation=conversation, closed=closed)
    target.parent.mkdir(parents=True, exist_ok=True)
    with NamedTemporaryFile(dir=target.parent, prefix=".review-") as temporary:
        temporary.write(data)
        temporary.flush()
        os.link(temporary.name, target)  # Fail if another writer published, including a dangling symlink.
    return target


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="command", required=True)
    commands.add_parser("report-day").add_argument("--date", type=date.fromisoformat)
    for name in ("report-week", "show-week", "publish-week", "plan-mneme-week"):
        command = commands.add_parser(name)
        command.add_argument("--week", required=name in ("publish-week", "plan-mneme-week"))
        if name in ("publish-week", "plan-mneme-week"):
            command.add_argument("--document", required=True, type=Path)
            command.add_argument("--conversation", required=True)
            command.add_argument("--closed-by-user", action="store_true")
    args = parser.parse_args()
    project = Path.cwd().resolve()
    current = now_local()
    try:
        if args.command == "show-week":
            result = show_week(project, resolve_week(args.week, current))
        elif args.command == "plan-mneme-week":
            edit = plan_mneme_week(project, resolve_week(args.week, current), args.document,
                                    conversation=args.conversation, closed=args.closed_by_user)
            result = {"status": "proposed", "edits": [edit]}
        elif args.command == "publish-week":
            monday = resolve_week(args.week, current)
            result = {"status": "published",
                      "document": str(publish_week(project, monday, args.document,
                                                   conversation=args.conversation, closed=args.closed_by_user))}
        elif args.command == "report-day":
            latest = latest_completed_day(current)
            if args.date and args.date > latest:
                raise ValueError("the selected day has not closed")
            result = run_day(project, args.date or latest)
        else:
            result = run_week(project, resolve_week(args.week, current))
    except (OSError, ValueError, RuntimeError, ClientError, subprocess.SubprocessError) as exc:
        parser.exit(1, f"{exc}\n")
    print(json.dumps(result, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
