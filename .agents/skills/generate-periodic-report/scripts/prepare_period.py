#!/usr/bin/env python3
"""Resolve and audit the fact inputs for a completed week, month, or year."""

from __future__ import annotations

import argparse
import json
from pathlib import Path

from report_common import (
    build_period_spec,
    now_local,
    parse_frontmatter,
    project_relative,
    relative_resource,
    write_json,
)


def inspect_fact(
    path: Path,
    project_root: Path,
    report_root: Path,
    expected_type: str,
    output: Path,
) -> dict[str, str]:
    frontmatter, _ = parse_frontmatter(path)
    if frontmatter.get("type") != expected_type:
        raise ValueError(f"expected {expected_type}, got {frontmatter.get('type')!r}")
    profile = frontmatter.get("x-lifekernel") or {}
    if profile.get("coverage") != "complete":
        raise ValueError("coverage is not complete")
    if frontmatter.get("status", "stable") != "stable":
        raise ValueError("input status is not stable")
    return {
        "path": project_relative(path, project_root),
        "resource": relative_resource(path, output),
        "title": frontmatter.get("title") or path.stem,
        "description": frontmatter.get("description", ""),
        "status": frontmatter.get("status", "stable"),
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="Prepare inputs for a periodic report")
    parser.add_argument("--period", choices=("week", "month", "year"), required=True)
    parser.add_argument("--target", help="YYYY-WNN, YYYY-MM, or YYYY")
    parser.add_argument("--report-root", default="feishu/logs")
    args = parser.parse_args()

    project_root = Path.cwd().resolve()
    report_root = (project_root / args.report_root).resolve()
    now = now_local()
    spec = build_period_spec(report_root, args.period, args.target, now.date())
    input_type = "Monthly Fact Record" if args.period == "year" else "Daily Fact Record"
    baseline_type = {
        "week": "Weekly Fact Record",
        "month": "Monthly Fact Record",
        "year": "Yearly Fact Record",
    }[args.period]
    available = []
    missing = []
    invalid = []
    for path in spec.input_paths:
        relative = project_relative(path, project_root)
        if not path.exists():
            missing.append(relative)
            continue
        try:
            record = inspect_fact(path, project_root, report_root, input_type, spec.facts_output)
        except Exception as exc:
            invalid.append({"path": relative, "error": str(exc)})
            continue
        available.append(record)

    baseline = None
    baseline_status = "missing"
    baseline_error = ""
    if spec.baseline_path.exists():
        try:
            baseline = inspect_fact(
                spec.baseline_path,
                project_root,
                report_root,
                baseline_type,
                spec.facts_output,
            )
            baseline_status = "available"
        except Exception as exc:
            baseline_status = "invalid"
            baseline_error = str(exc)

    status = "ready" if not missing and not invalid else "incomplete"
    run_id = now.strftime("%Y%m%dT%H%M%S%z")
    aggregation_dir = report_root / "evidence" / "aggregation" / args.period / spec.period_id / run_id
    context = {
        "schema_version": 1,
        "kind": "period-inputs",
        "status": status,
        "period": args.period,
        "period_id": spec.period_id,
        "start": spec.start.isoformat(),
        "end": spec.end.isoformat(),
        "generated_at": now.isoformat(),
        "inputs": available,
        "baseline": baseline,
        "baseline_status": baseline_status,
        "baseline_error": baseline_error,
        "missing": missing,
        "invalid": invalid,
        "facts_output": project_relative(spec.facts_output, project_root),
        "analysis_output": project_relative(spec.analysis_output, project_root),
    }
    manifest_path = aggregation_dir / "inputs.json"
    write_json(manifest_path, context)
    write_json(
        aggregation_dir.parent / "latest.json",
        {
            "run_id": run_id,
            "manifest": project_relative(manifest_path, project_root),
            "status": status,
        },
    )
    context["manifest"] = project_relative(manifest_path, project_root)
    print(json.dumps(context, ensure_ascii=False, indent=2))
    return 0 if status == "ready" else 2


if __name__ == "__main__":
    raise SystemExit(main())
