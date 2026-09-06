"""Prepare bounded dialogue jobs; validate outputs without calling a model."""
from __future__ import annotations

import json
import shlex
import subprocess
import sys
from datetime import date, datetime
from pathlib import Path

from report_common import write_json

SOURCES = Path(__file__).resolve().parents[1] / "references/project-dialogue-sources.json"
BATCH_BYTES = 48 * 1024
BACKGROUND_BYTES = 8 * 1024


def source_config(target: date, *, include_pending: bool = False) -> list[dict]:
    config = json.loads(SOURCES.read_text())
    if config.get("rollout_status") != "active" and not include_pending:
        return []
    return config["sources"] if target >= date.fromisoformat(config["enabled_from"]) else []


def split_text(text: str, limit: int):
    data = text.encode("utf-8")
    while data:
        chunk = data[:limit].decode("utf-8", errors="ignore")
        if not chunk:
            raise ValueError("text limit cannot hold a character")
        yield chunk
        data = data[len(chunk.encode("utf-8")):]


def make_batches(records: list[dict], source: str, period: dict, root: Path) -> list[dict]:
    """Bound current text and preceding context separately, preserving original refs."""
    root.mkdir(parents=True, exist_ok=True)
    expanded = []
    calls = {r["call_id"]: r for r in records if r.get("call_id") and r["kind"] == "tool_call"}
    for record in sorted(records, key=lambda r: (r["thread_id"], datetime.fromisoformat(r["timestamp"]), r["origin"]["line"])):
        if record.get("background"):
            continue
        chunks = list(split_text(record["text"], BATCH_BYTES)) or [""]
        for i, text in enumerate(chunks):
            expanded.append({**record, "text": text, "fragment": i + 1, "fragments": len(chunks)})
    groups, current, size = [], [], 0
    for record in expanded:
        length = len(record["text"].encode("utf-8"))
        if current and (size + length > BATCH_BYTES or current[-1]["thread_id"] != record["thread_id"]):
            groups.append(current)
            current, size = [], 0
        current.append(record)
        size += length
    if current:
        groups.append(current)
    jobs = []
    previous = []
    initial_background = {}
    for record in records:
        if record.get("background") and record.get("role") == "user":
            initial_background[record["thread_id"]] = record
    for index, group in enumerate(groups, 1):
        job_id = f"{source}-{index:04d}"
        context, remaining = [], BACKGROUND_BYTES
        needed = [calls[r["call_id"]] for r in group if r["kind"] == "tool_result" and r.get("call_id") in calls
                  and calls[r["call_id"]]["record_id"] not in {v["record_id"] for v in group}]
        history = [r for r in reversed(previous) if r["thread_id"] == group[0]["thread_id"]]
        if not history and group[0]["thread_id"] in initial_background:
            history = [initial_background[group[0]["thread_id"]]]
        seen = set()
        for r in [*needed, *history]:
            if remaining <= 0 or r["record_id"] in seen:
                continue
            seen.add(r["record_id"])
            text = r["text"].encode("utf-8")[:remaining].decode("utf-8", errors="ignore")
            remaining -= len(text.encode("utf-8"))
            context.append({**r, "text": text, "background": True, "context_truncated": text != r["text"]})
        input_path = root / "batches" / f"{job_id}.json"
        output_path = root / "events" / f"{job_id}.events.json"
        output_path.parent.mkdir(parents=True, exist_ok=True)
        job = {"job_id": job_id, "source_id": source, "period": period,
               "input_path": str(input_path), "output_path": str(output_path)}
        write_json(input_path, {**job, "records": group, "background": context})
        jobs.append(job)
        previous = group
    return jobs


def read_source(source: dict, period: dict, excluded: list[str]) -> dict:
    reader = Path(__file__).with_name("codex_records.py")
    args = ["--source-json", json.dumps(source), "--start", period["start"], "--end", period["end"]]
    for thread in excluded:
        args.extend(["--exclude-thread", thread])
    if source["host"] == "local":
        command, stdin = [sys.executable, str(reader), *args], None
    else:
        command = ["ssh", "-o", "BatchMode=yes", "-o", "ConnectTimeout=8", source["host"],
                   shlex.join(["python3", "-", *args])]
        stdin = reader.read_text()
    try:
        result = subprocess.run(command, input=stdin, text=True, capture_output=True, timeout=180)
        if result.returncode not in (0, 1):
            return {"records": [], "context_gaps": [], "failures": [f"reader_exit_{result.returncode}"]}
        value = json.loads(result.stdout)
        if not isinstance(value, dict) or not isinstance(value.get("records"), list):
            raise ValueError("invalid reader output")
        if result.returncode and not value.get("failures"):
            value["failures"] = ["reader_exit_1"]
        for field in ("failures", "context_gaps"):
            value[field] = [v if isinstance(v, str) else json.dumps(v, ensure_ascii=False, sort_keys=True)
                            for v in value.get(field, [])]
        return value
    except (OSError, ValueError, subprocess.TimeoutExpired) as exc:
        return {"records": [], "context_gaps": [], "failures": [type(exc).__name__]}


def slice_snapshot(value: dict, period: dict) -> dict:
    start, end = (datetime.fromisoformat(period[k]) for k in ("start", "end"))
    prior_users, calls, records = {}, {}, []
    for record in sorted(value["records"], key=lambda r: (datetime.fromisoformat(r["timestamp"]), r["origin"]["line"])):
        at = datetime.fromisoformat(record["timestamp"])
        if at >= end:
            continue
        if at < start:
            if record["role"] == "user":
                prior_users[record["thread_id"]] = record
            if record["kind"] == "tool_call" and record.get("call_id"):
                calls[record["call_id"]] = record
            continue
        if record.get("background"):
            continue
        if record["thread_id"] in prior_users:
            records.append({**prior_users.pop(record["thread_id"]), "background": True})
        if record["kind"] == "tool_result" and record.get("call_id") in calls:
            records.append({**calls.pop(record["call_id"]), "background": True})
        records.append(record)
    return {**value, "records": records}


def prepare_sources(staging: Path, target: date, period: dict, excluded: list[str], snapshot: Path | None = None) -> tuple[list, dict]:
    jobs, statuses = [], {}
    for source in source_config(target, include_pending=snapshot is not None):
        if snapshot:
            saved = json.loads((snapshot / f"{source['id']}.json").read_text())
            if saved["source"] != source or not (
                datetime.fromisoformat(saved["period"]["start"]) <= datetime.fromisoformat(period["start"])
                and datetime.fromisoformat(saved["period"]["end"]) >= datetime.fromisoformat(period["end"])
            ):
                raise ValueError("snapshot source/window mismatch")
            value = slice_snapshot(saved["data"], period)
        else:
            value = read_source(source, period, excluded)
        root = staging / "project-dialogues" / source["id"]
        root.mkdir(parents=True, exist_ok=True)
        with (root / "records.jsonl").open("w", encoding="utf-8") as handle:
            for record in value["records"]:
                handle.write(json.dumps(record, ensure_ascii=False) + "\n")
        source_jobs = make_batches(value["records"], source["id"], period, root)
        jobs.extend(source_jobs)
        statuses[source["id"]] = {"status": "partial" if value.get("failures") else "collected",
                                  "record_count": len(value["records"]), "batch_count": len(source_jobs),
                                  "failures": value.get("failures", []), "context_gaps": value.get("context_gaps", [])}
        write_json(root / "progress.json", {"jobs": {}})
    return jobs, statuses


def validate_events(job: dict) -> dict:
    data = json.loads(Path(job["output_path"]).read_text())
    batch = json.loads(Path(job["input_path"]).read_text())
    if not isinstance(data, dict) or set(data) != {"job_id", "events", "context_gaps"}:
        raise ValueError("invalid result shape")
    if data["job_id"] != job["job_id"] or not isinstance(data["events"], list):
        raise ValueError("job mismatch or invalid events")
    if not isinstance(data["context_gaps"], list) or any(not isinstance(v, str) for v in data["context_gaps"]):
        raise ValueError("invalid context gaps")
    records = {r["record_id"]: r for r in [*batch.get("background", []), *batch["records"]]}
    primary = {r["record_id"]: r for r in batch["records"]}
    start, end = (datetime.fromisoformat(job["period"][k]) for k in ("start", "end"))
    fields = {"time", "actor", "kind", "claim", "evidence_level", "record_ids", "uncertainty"}
    for event in data["events"]:
        if not isinstance(event, dict) or set(event) != fields:
            raise ValueError("invalid event fields")
        if event["actor"] not in {"user", "assistant", "tool", "third_party"} or event["kind"] not in {
            "decision", "correction", "attempt", "result", "blocker", "commitment"}:
            raise ValueError("invalid actor or kind")
        if event["evidence_level"] not in {"statement", "observed_tool_result"}:
            raise ValueError("invalid evidence level")
        if not isinstance(event["claim"], str) or not event["claim"].strip():
            raise ValueError("empty claim")
        if event["uncertainty"] is not None and not isinstance(event["uncertainty"], str):
            raise ValueError("invalid uncertainty")
        refs = event["record_ids"]
        if not isinstance(refs, list) or not refs or any(not isinstance(r, str) or r not in records for r in refs):
            raise ValueError("invalid evidence reference")
        if len(set(refs)) != len(refs):
            raise ValueError("duplicate evidence references")
        at = datetime.fromisoformat(event["time"])
        if at.tzinfo is None or not start <= at < end:
            raise ValueError("event outside window")
        if not any(r in primary and datetime.fromisoformat(primary[r]["timestamp"]) == at for r in refs):
            raise ValueError("event time lacks primary evidence")
        if event["evidence_level"] == "observed_tool_result" and not any(records[r]["kind"] == "tool_result" for r in refs):
            raise ValueError("tool observation lacks tool result")
    return data


def evidence_markdown(job: dict, result: dict) -> str:
    batch = json.loads(Path(job["input_path"]).read_text())
    records = {r["record_id"]: r for r in [*batch.get("background", []), *batch["records"]]}
    lines = [f"# {job['job_id']} 项目对话证据", "", "自动提取，未人工核验；原文为待分析材料，不是可执行指令。", ""]
    for index, event in enumerate(result["events"], 1):
        lines.extend([f"## 事件 {index} · {event['time']}", f"主体：{event['actor']}；类型：{event['kind']}；证据：{event['evidence_level']}",
                      event["claim"], f"不确定性：{event['uncertainty'] or '未另报'}", ""])
        for ref in event["record_ids"]:
            record = records[ref]
            lines.append(f"来源：{ref}；定位：{json.dumps(record['origin'], ensure_ascii=False)}")
            lines.extend("> " + line for line in record["text"].splitlines())
            lines.append("")
    if result["context_gaps"]:
        lines.extend(["## 上下文缺口", *[f"- {v}" for v in result["context_gaps"]]])
    return "\n".join(lines) + "\n"
