#!/usr/bin/env python3
"""Freeze one explicitly bounded snapshot, then prepare isolated daily jobs."""
import argparse
from datetime import date, timedelta
import json
import os
from pathlib import Path
import subprocess
import sys

from project_dialogues import read_source, source_config
from report_common import daily_evidence_dir, day_window, select_latest, write_json
from daily_storage import TMP_ROOT


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--start", required=True, type=date.fromisoformat)
    parser.add_argument("--end", required=True, type=date.fromisoformat, help="Last included day label")
    parser.add_argument("--output", required=True, type=Path)
    parser.add_argument("--exclude-thread", action="append", default=[])
    args = parser.parse_args()
    root = args.output.resolve()
    backfill_root = (Path.cwd() / TMP_ROOT / "backfills").resolve()
    if not root.is_relative_to(backfill_root) or root == backfill_root:
        parser.error(f"output must be a dedicated {TMP_ROOT}/backfills subdirectory")
    if root.exists() or not 0 <= (args.end - args.start).days <= 6:
        parser.error("use a new output directory and a range of at most seven days")
    start, _ = day_window(args.start)
    _, end = day_window(args.end)
    period = {"start": start.isoformat(), "end": end.isoformat()}
    excluded = set(args.exclude_thread)
    if os.environ.get("CODEX_THREAD_ID"):
        excluded.add(os.environ["CODEX_THREAD_ID"])
    registry = Path(".agents/skills/memory-pack/periodic-review/sources/codex/excluded-threads.json")
    if registry.exists():
        excluded.update(json.loads(registry.read_text()).get("thread_ids", []))
    for source in source_config(args.start, include_pending=True):
        value = read_source(source, period, sorted(excluded))
        write_json(root / "snapshot" / f"{source['id']}.json", {
            "source": source, "period": period, "excluded_thread_ids": sorted(excluded), "data": value})
        print(json.dumps({"source": source["id"], "records": len(value["records"]),
                          "failures": value["failures"], "context_gaps": len(value["context_gaps"])}), flush=True)
    summaries = []
    for offset in range((args.end - args.start).days + 1):
        target = args.start + timedelta(days=offset)
        day = target.isoformat()
        evidence_day = daily_evidence_dir(Path.cwd() / "wiki/journal", target)
        latest = select_latest(Path.cwd(), evidence_day)
        if latest is None:
            raise ValueError(f"no sealed Feishu snapshot for {target}")
        origin = latest["manifest"]
        command = [sys.executable, str(Path(__file__).with_name("collect_day.py")), "--date", day,
                   "--prepare", "--report-root", str(root / "bundle"), "--reuse-feishu-manifest", origin,
                   "--dialogue-snapshot", str(root / "snapshot"), "--run-id", f"codex-backfill-{day}"]
        result = subprocess.run(command, capture_output=True, text=True, check=True)
        context = json.loads(result.stdout)
        summaries.append({"date": day, "context": context["work_context"], "jobs": len(context["extraction_jobs"]),
                          "sources": context["source_status"]})
        print(json.dumps({"date": day, "context": context["work_context"], "jobs": len(context["extraction_jobs"]),
                          "sources": {key: {k: v for k, v in value.items() if k not in {"context_gaps", "failures"}}
                                      for key, value in context["source_status"].items()}}, ensure_ascii=False), flush=True)
    write_json(root / "backfill.json", {"start": args.start.isoformat(), "end": args.end.isoformat(), "days": summaries})


if __name__ == "__main__":
    main()
