"""Read only the sources registered for the daily summary."""

from __future__ import annotations

from datetime import date, datetime
import json
import os
from pathlib import Path
import re
import shlex
import shutil
import subprocess
import sys
from urllib.parse import quote, urlsplit

import yaml


SKILL = Path(__file__).resolve().parents[1]
FEISHU = SKILL / "sources/feishu"


def periodic_report_account(accounts_path: Path) -> dict:
    settings = yaml.safe_load(accounts_path.read_text(encoding="utf-8"))
    if not isinstance(settings, dict):
        raise ValueError("the Feishu account registry must be a mapping")
    defaults, accounts = settings.get("defaults"), settings.get("accounts")
    if not isinstance(defaults, dict) or not isinstance(accounts, dict):
        raise ValueError("the Feishu account registry needs defaults and accounts")
    account = accounts.get(defaults.get("periodic_report"))
    fields = ("lark_profile", "app_id", "open_id")
    if not isinstance(account, dict) or not all(isinstance(account.get(field), str) and account[field].strip()
                                                  for field in fields):
        raise ValueError("defaults.periodic_report must select a fully defined account")
    if sum(isinstance(item, dict) and item.get("lark_profile") == account["lark_profile"]
           for item in accounts.values()) != 1:
        raise ValueError("the periodic report profile must be unique")
    return account


def verify_lark_identity(account: dict) -> None:
    result = subprocess.run(["lark-cli", "--profile", account["lark_profile"],
                             "auth", "status", "--json", "--verify"],
                            text=True, capture_output=True, timeout=60)
    if result.returncode:
        raise RuntimeError(f"Feishu identity check failed (exit {result.returncode})")
    status = json.loads(result.stdout)
    user = (status.get("identities") or {}).get("user") or {}
    refreshable = (user.get("status") == "needs_refresh" and status.get("verified") is True
                   and user.get("verified") is True and user.get("available") is True)
    if ((status.get("appId"), user.get("openId")) != (account["app_id"], account["open_id"])
            or (user.get("status") != "ready" and not refreshable)):
        raise RuntimeError("Feishu identity does not match the registered periodic report account")


def read_json(path: Path):
    return json.loads(path.read_text(encoding="utf-8"))


def collect_feishu(config: Path, work: Path, start: datetime, end: datetime) -> list[str]:
    raw, drafts = work / "feishu-raw", work / "feishu"
    account = periodic_report_account(config / "身份/accounts.yaml")
    verify_lark_identity(account)
    result = subprocess.run([
        sys.executable, str(FEISHU / "export_raw.py"), "--profile", account["lark_profile"],
        "--timezone", "Asia/Shanghai", *[arg for kind in ("groups", "contacts", "docs", "tasks", "calendar",
                                                            "meetings", "minutes") for arg in ("--include", kind)],
        "--start", start.isoformat(), "--end", end.isoformat(), "--output-dir", str(raw), "--config-dir", str(config),
    ], text=True, capture_output=True, timeout=900)
    if result.returncode not in (0, 1) or not (raw / "_meta.json").is_file():
        raise RuntimeError(f"Feishu export failed (exit {result.returncode})")
    meta = read_json(raw / "_meta.json")
    if meta.get("current_user", {}).get("open_id") != account["open_id"]:
        raise RuntimeError("Feishu export identity does not match the registered account")
    failures = sorted(meta.get("failed_outputs", []))
    if result.returncode:
        derived = {"raw_doc_contents.json", "raw_doc_comments.json", "raw_doc_versions.json"}
        records = (read_json(path) for path in raw.glob("raw*.json") if path.name not in derived)
        if not failures or not any((r.get("ok") is True and not r.get("_error")) or r.get("tasks") or r.get("messages")
                                   for r in records):
            raise RuntimeError("Feishu export produced no usable responses")
    try:
        subprocess.run([sys.executable, str(FEISHU / "extract_drafts.py"), "--raw-dir", str(raw),
                        "--output-dir", str(drafts)], text=True, capture_output=True, timeout=180, check=True)
    except (OSError, subprocess.SubprocessError):
        shutil.rmtree(drafts, ignore_errors=True)
        failures.append("飞书摘要输入生成失败")
    return failures


def ephemeral_files(raw: Path) -> list[Path]:
    """Select actual message streams, comments and meeting minutes, not empty/error-only exports."""
    if not (raw / "_meta.json").is_file():
        return []
    messages = [p for pattern in ("raw_group_*.json", "raw_p2p_*.json") for p in raw.glob(pattern)
                if read_json(p).get("messages")]
    selected = messages.copy()
    if messages:
        selected.extend(p for p in (raw / "images").rglob("*") if p.is_file() and not p.is_symlink())

    def has_entries(response: dict) -> bool:
        data = response.get("data")
        return (response.get("ok") is not False and not response.get("_error")
                and isinstance(data, dict) and any(isinstance(v, list) and v for v in data.values()))

    comments = raw / "raw_doc_comments.json"
    if comments.is_file() and any(has_entries(row.get("comments", {})) for row in read_json(comments).get("results", [])):
        selected.append(comments)
    minutes = raw / "raw_minutes.json"
    if minutes.is_file() and has_entries(read_json(minutes)):
        selected.append(minutes)
    return sorted(p.relative_to(raw) for p in selected)


def source_config(target: date) -> list[dict]:
    config = read_json(SKILL / "sources/projects.json")
    return (config["sources"] if config["rollout_status"] == "active"
            and target >= date.fromisoformat(config["enabled_from"]) else [])


def read_component(source: dict, start: datetime, end: datetime, reader_name: str, *,
                   excluded: tuple[str, ...] = (), local: bool = False) -> dict:
    reader = SKILL / "sources" / reader_name
    args = ["--source-json", json.dumps(source), "--start", start.isoformat(), "--end", end.isoformat()]
    for thread in excluded:
        args.extend(["--exclude-thread", thread])
    if source["host"] == "local" or local:
        command, stdin = [sys.executable, str(reader), *args], None
    else:
        command = ["ssh", "-o", "BatchMode=yes", "-o", "ConnectTimeout=8", source["host"],
                   shlex.join(["python3", "-", *args])]
        stdin = reader.read_text(encoding="utf-8")
    try:
        result = subprocess.run(command, input=stdin, text=True, capture_output=True, timeout=180)
        if result.returncode not in (0, 1):
            raise RuntimeError(f"reader exit {result.returncode}")
        value = json.loads(result.stdout)
        if not isinstance(value, dict) or not isinstance(value.get("records"), list):
            raise ValueError("invalid reader output")
        return {"records": value["records"], "failures": value.get("failures") or (["reader exit 1"] if result.returncode else []),
                "context_gaps": value.get("context_gaps", [])}
    except (OSError, RuntimeError, ValueError, subprocess.TimeoutExpired) as exc:
        return {"records": [], "context_gaps": [], "failures": [type(exc).__name__]}


def source_pointer(source: dict, record: dict) -> tuple[str, str] | None:
    kind = record["kind"]
    if kind == "git_pull_request":
        url = (record.get("git") or {}).get("url") or ""
        try:
            parsed = urlsplit(url)
        except ValueError:
            return None
        if parsed.scheme in ("http", "https") and parsed.hostname and not parsed.username:
            return "PR", quote(parsed._replace(query="", fragment="").geturl(), safe=":/=%@+,-._~")
    elif kind == "git_commit":
        oid = (record.get("git") or {}).get("commit") or ""
        if re.fullmatch(r"(?:[0-9a-f]{40}|[0-9a-f]{64})", oid):
            repo = quote(source["project_root"], safe="/")
            location = f"git+ssh://{source['host']}" if source["host"] != "local" else "git+file://"
            return f"Git {oid[:8]}", f"{location}{repo}#{oid}"
    elif kind == "message" and (record["role"] == "user" or
                                (record["role"] == "assistant" and record.get("phase") == "final")):
        thread = record.get("thread_id") or ""
        if re.fullmatch(r"[\w-]+", thread):
            return "Codex", f"conversation://codex/{thread}"
    return None


def collect_activity(project: Path, target: date, work: Path, start: datetime, end: datetime) -> list[str]:
    coverage = []
    try:
        failures = collect_feishu(project / "feishu", work, start, end)
        coverage.append("飞书：" + ("部分来源未取得（" + "、".join(failures) + "）" if failures else "已读取"))
    except (RuntimeError, KeyError, ValueError, OSError, yaml.YAMLError, subprocess.SubprocessError) as exc:
        shutil.rmtree(work / "feishu-raw", ignore_errors=True)
        shutil.rmtree(work / "feishu", ignore_errors=True)
        coverage.append(f"飞书：采集失败（{type(exc).__name__}），勿视为没有活动")

    excluded = set(read_json(SKILL / "sources/codex/excluded-threads.json").get("thread_ids", []))
    if thread := os.environ.get("CODEX_THREAD_ID"):
        excluded.add(thread)
    sources = source_config(target)
    for source in sources:
        parts = []
        if source.get("codex", {}).get("enabled", True):
            parts.append(read_component(source, start, end, "codex/codex_records.py", excluded=tuple(sorted(excluded))))
        if source.get("git", {}).get("enabled") is True:
            prs = source["git"].get("collection_mode") == "pull_requests"
            parts.append(read_component(source, start, end, "git/pr_records.py" if prs else "git/git_records.py", local=prs))
        pointers = {"Codex": {}, "PR/Git": {}}
        counts = {"Codex": 0, "PR/Git": 0}
        with (work / f"{source['id']}.jsonl").open("w", encoding="utf-8") as stream:
            for record in (r for part in parts for r in part["records"]):
                if record.get("background") or not (pointer := source_pointer(source, record)):
                    continue
                kind, uri = pointer
                group = "Codex" if kind == "Codex" else "PR/Git"
                pointers[group][uri] = kind
                counts[group] += 1
                text = record["text"]
                if record["kind"] == "git_pull_request":
                    text = text.partition("PR description (participant statement, observed at collection time):\n")[2]
                    text = text.partition("\n\nFinal merge-base-to-source text diff:")[0]
                if record["kind"] == "git_commit":
                    text = str((record.get("git") or {}).get("subject") or text.split("\n\n", 1)[0])
                row = {name: record.get(name) for name in ("timestamp", "kind", "role", "parent_thread_id")}
                row.update(pointer=uri, text=text[:4500])
                if author := (record.get("git") or {}).get("author"):
                    row["author"] = author
                stream.write(json.dumps(row, ensure_ascii=False) + "\n")
        failures = sum(len(part["failures"]) for part in parts)
        gaps = sum(len(part["context_gaps"]) for part in parts)
        links = "、".join(f"[{name}]({uri})" for group in pointers.values() for uri, name in list(group.items())[-2:])
        coverage.append(f"{source['id']}：Codex {counts['Codex']} 条，PR/Git {counts['PR/Git']} 条"
                        + (f"；采集错误 {failures} 项" if failures else "")
                        + (f"；上下文缺口 {gaps} 项" if gaps else "") + (f"；{links}" if links else ""))
    if not sources:
        coverage.append("Codex 与 PR/Git：此日期没有启用的项目来源配置")
    return coverage
