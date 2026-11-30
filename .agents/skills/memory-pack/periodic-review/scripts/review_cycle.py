#!/usr/bin/env python3
"""Publish silent daily summaries and prepare one user-led review per ISO week."""

from __future__ import annotations

import argparse
from datetime import date, datetime, timedelta
import fcntl
import io
import json
import os
from pathlib import Path
import re
import subprocess
from tempfile import NamedTemporaryFile, TemporaryDirectory

from botocore.exceptions import ClientError

from collect_day import collect_feishu, periodic_report_account, raw_failures, verify_lark_identity
from daily_review import send_invitation
from daily_storage import OBJECT_ROOT, TMP_ROOT, StorageError, object_store, storage_client
from project_dialogues import read_source, source_config
from report_common import day_window, latest_completed_day, now_local, parse_frontmatter
from source_day import GIT_KINDS, default_message


SKILL = Path(__file__).resolve().parents[1]
WEEKLY_ROOT = "data/weekly_review"
DAY_SECTIONS = ("项目推进", "关键结论", "卡点", "待办线索")
WEEK_SECTIONS = ("本周进展", "时间分布", "卡点", "建议沉淀")


def date_key(target: date) -> str:
    return f"{OBJECT_ROOT}/{target:%Y/%m/%d}/summary.md"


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
    if result["version_id"] in (None, "", "null"):
        raise StorageError(f"expected a versioned object: {key}")
    return stream.getvalue(), object_store.object_uri(bucket, key, result["version_id"])


def put_verified(key: str, path: Path) -> str:
    s3, bucket = storage_client()
    result = object_store.put(s3, bucket, path, key, immutable=True)
    version = result["version_id"]
    remote = read_object(key, version=version)
    if not version or remote is None or remote[0] != path.read_bytes():
        raise StorageError(f"write not verified: {key}")
    return remote[1]


def collect_activity(project: Path, target: date, work: Path) -> list[str]:
    """Stage compact reader output for synthesis; nothing here is uploaded."""
    start, end = day_window(target)
    period = {"start": start.isoformat(), "end": end.isoformat()}
    config = project / "feishu"
    accounts = config / "身份/accounts.yaml"
    raw, drafts = work / "feishu-raw", work / "feishu"
    coverage = []
    try:
        _, account = periodic_report_account(accounts, None)
        profile = account["lark_profile"]
        verify_lark_identity(accounts, profile)
        collect_feishu(raw, drafts, config, profile, start, end)
        failures = sorted({Path(item["path"]).name for item in raw_failures(raw)})
        coverage.append("飞书：" + ("部分来源未取得（" + "、".join(failures) + "）" if failures else "已读取"))
    except (RuntimeError, ValueError, OSError, subprocess.SubprocessError) as exc:
        coverage.append(f"飞书：采集失败（{type(exc).__name__}），勿视为没有活动")

    excluded_path = SKILL / "sources/codex/excluded-threads.json"
    excluded = set(json.loads(excluded_path.read_text()).get("thread_ids", [])) if excluded_path.is_file() else set()
    if os.environ.get("CODEX_THREAD_ID"):
        excluded.add(os.environ["CODEX_THREAD_ID"])
    sources = source_config(target)
    for source in sources:
        value = read_source(source, period, sorted(excluded))
        counts = {"Codex": 0, "PR/Git": 0}
        with (work / f"{source['id']}.jsonl").open("w", encoding="utf-8") as stream:
            for record in value["records"]:
                git = record["kind"] in GIT_KINDS
                if record.get("background") or not (git or default_message(record)):
                    continue
                counts["PR/Git" if git else "Codex"] += 1
                text = record["text"]
                fields = ("record_id", "thread_id", "parent_thread_id", "timestamp", "kind", "role", "actor")
                item = {field: record.get(field) for field in fields}
                if git:
                    meta = record.get("git") or {}
                    item.update({name: meta.get(name) for name in ("url", "title", "author", "state_at_window_end")})
                    if record["kind"] == "git_pull_request":
                        # Retain PR context without copying full patchsets to the model input.
                        _, _, text = text.partition("PR description (participant statement, observed at collection time):\n")
                        text = text.partition("\n\nFinal merge-base-to-source text diff:")[0]
                item["text"] = text[:4500]
                if len(text) > 4500:
                    item["truncated"] = True
                stream.write(json.dumps(item, ensure_ascii=False) + "\n")
        coverage.append(
            f"{source['id']}：Codex {counts['Codex']} 条，PR/Git {counts['PR/Git']} 条"
            + (f"；采集错误 {len(value['failures'])} 项" if value.get("failures") else "")
            + (f"；上下文缺口 {len(value['context_gaps'])} 项" if value.get("context_gaps") else "")
        )
    if not sources:
        coverage.append("Codex 与 PR/Git：此日期没有启用的项目来源配置")
    return coverage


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
        coverage = collect_activity(project, target, work)
        footer = "\n".join(["## 采集覆盖", f"- 窗口（北京时间）：[{start.isoformat()}, {end.isoformat()})",
                            *(f"- {line}" for line in coverage)])
        title = f"# 日摘要 {target}"
        draft = synthesize("day", work, f"标题：{title}\n已登记来源覆盖：\n{footer}")
        text = f"{draft}\n\n{footer}\n"
        check_day_summary(text, target)
        path = work / "summary.md"
        path.write_text(text, encoding="utf-8")
        return {"status": "published", "uri": put_verified(key, path)}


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


def publish_week(project: Path, monday: date, document: Path, *, conversation: str, closed: bool) -> Path:
    prefix = "conversation://"
    if not closed or not conversation.startswith(prefix) or not conversation.removeprefix(prefix).strip():
        raise ValueError("explicit user closure and its conversation:// source are required")
    target = week_page(project, monday)
    if target.exists():
        raise FileExistsError(target)
    brief_uri = show_week(project, monday)["brief_uri"]
    frontmatter, body = parse_frontmatter(document)
    sources = frontmatter.get("sources")
    resources = [item.get("resource") for item in sources if isinstance(item, dict)] if isinstance(sources, list) else []
    title, description = frontmatter.get("title"), frontmatter.get("description")
    if (frontmatter.get("type") != "Note" or frontmatter.get("status") != "stable"
        or not isinstance(title, str) or week_id(monday) not in title
        or not isinstance(description, str) or not description.strip() or not body.strip()
        or not {brief_uri, conversation}.issubset(resources)):
        raise ValueError("stable weekly Note must include the selected week, brief version and closing conversation")
    target.parent.mkdir(parents=True, exist_ok=True)
    with NamedTemporaryFile(dir=target.parent, prefix=".review-") as temporary:
        temporary.write(document.read_bytes())
        temporary.flush()
        os.link(temporary.name, target)  # Fail if another writer published, including a dangling symlink.
    return target


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="command", required=True)
    commands.add_parser("report-day").add_argument("--date", type=date.fromisoformat)
    for name in ("report-week", "show-week", "publish-week"):
        command = commands.add_parser(name)
        command.add_argument("--week", required=name == "publish-week")
        if name == "publish-week":
            command.add_argument("--document", required=True, type=Path)
            command.add_argument("--conversation", required=True)
            command.add_argument("--closed-by-user", action="store_true")
    args = parser.parse_args()
    project = Path.cwd().resolve()
    current = now_local()
    try:
        if args.command == "show-week":
            result = show_week(project, resolve_week(args.week, current))
        elif args.command == "publish-week":
            monday = resolve_week(args.week, current)
            result = {"status": "published",
                      "document": str(publish_week(project, monday, args.document,
                                                   conversation=args.conversation, closed=args.closed_by_user))}
        else:
            lock_dir = project / TMP_ROOT
            lock_dir.mkdir(parents=True, exist_ok=True)
            with (lock_dir / "automation.lock").open("a") as lock:
                fcntl.flock(lock, fcntl.LOCK_EX)
                if args.command == "report-day":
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
