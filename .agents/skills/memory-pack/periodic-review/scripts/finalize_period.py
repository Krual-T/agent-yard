#!/usr/bin/env python3
"""Validate generated period concepts, rebuild indexes, and update the OKF log."""

from __future__ import annotations

import argparse
from datetime import date
import errno
from pathlib import Path
import subprocess

from render_reports import render_report
from report_common import (RESERVED_DIRECTORIES, RESERVED_MARKDOWN, load_json, now_local,
                           parse_frontmatter, resolve_stored_path)
from validate_bundle import validate_bundle
from daily_storage import TMP_ROOT


def directories_with_content(bundle: Path) -> list[Path]:
    directories = {bundle}
    for path in bundle.rglob("*.md"):
        relative = path.relative_to(bundle)
        if path.name in RESERVED_MARKDOWN or relative.parts[0] in RESERVED_DIRECTORIES:
            continue
        # A period directory is the concept container; indexes belong to its parents.
        current = path.parent.parent
        while current == bundle or bundle in current.parents:
            directories.add(current)
            if current == bundle:
                break
            current = current.parent
    return sorted(directories, key=lambda item: (len(item.parts), item.as_posix()), reverse=True)


def rebuild_indexes(bundle: Path) -> None:
    if bundle.name in {"journal", "logs"} and bundle.parent.name == "wiki":
        subprocess.run(["wiki-index", "ensure", "--project-root", str(bundle.parent.parent)], check=True)
        return
    content_directories = directories_with_content(bundle)
    content_directory_set = set(content_directories)
    for index in bundle.rglob("index.md"):
        relative = index.relative_to(bundle)
        if relative.parts[0] not in RESERVED_DIRECTORIES and index.parent not in content_directory_set:
            index.unlink()
    for directory in content_directories:
        concepts = []
        for path in sorted(directory.glob("*.md")):
            if path.name in RESERVED_MARKDOWN:
                continue
            data, _ = parse_frontmatter(path)
            concepts.append(
                (
                    path.name,
                    str(data.get("title") or path.stem),
                    str(data.get("description") or ""),
                )
            )
        subdirectories = [
            child
            for child in sorted(directory.iterdir())
            if child.is_dir()
            and child.name not in RESERVED_DIRECTORIES
            and any(item.name not in RESERVED_MARKDOWN for item in child.rglob("*.md"))
        ]
        lines = []
        if directory == bundle:
            lines.extend(["---", 'okf_version: "0.2"', "---", "", "# LifeKernel 飞书日志", ""])
        else:
            lines.extend([f"# {directory.name}", ""])
        if subdirectories:
            lines.append("## 目录")
            lines.append("")
            for child in subdirectories:
                lines.append(f"* [{child.name}]({child.name}) - {child.name} 飞书周期日志")
            lines.append("")
        if concepts:
            lines.append("## 文档")
            lines.append("")
            for filename, title, description in concepts:
                suffix = f" - {description}" if description else ""
                lines.append(f"* [{title}]({filename}){suffix}")
            lines.append("")
        (directory / "index.md").write_text("\n".join(lines).rstrip() + "\n", encoding="utf-8")


def update_log(bundle: Path, facts: Path, analysis: Path) -> None:
    log_path = bundle / "log.md"
    heading = f"## {now_local().date().isoformat()}"
    facts_link = facts.relative_to(bundle).as_posix()
    analysis_link = analysis.relative_to(bundle).as_posix()
    facts_data, _ = parse_frontmatter(facts)
    entry = f"* **Update**: Generated [{facts_data.get('title', facts.stem)}]({facts_link}) and [analysis]({analysis_link})."
    text = log_path.read_text(encoding="utf-8") if log_path.exists() else "# LifeKernel Knowledge Update Log\n"
    if heading in text:
        before, after = text.split(heading, 1)
        text = before + heading + "\n" + entry + after
    else:
        first_line, _, rest = text.partition("\n")
        text = first_line + "\n\n" + heading + "\n" + entry + "\n\n" + rest.lstrip()
    log_path.write_text(text.rstrip() + "\n", encoding="utf-8")


def checked_period_inputs(bundle: Path, facts: Path, analysis: Path, manifest: Path) -> Path:
    """Bind cleanup to the exact prepared input used by this report transaction."""
    project = bundle.parent.parent if bundle.name in {"journal", "logs"} and bundle.parent.name == "wiki" else bundle.parent
    profile = parse_frontmatter(facts)[0].get("x-lifekernel") or {}
    period, period_id = profile.get("period"), str(profile.get("period_id", ""))
    path = manifest.resolve()
    root = project / TMP_ROOT / "aggregation" / str(period) / period_id
    if (period not in {"week", "month", "year"} or not period_id or Path(period_id).name != period_id
            or path.name != "inputs.json" or path.parent.parent != root.resolve()):
        raise ValueError("--inputs must identify this report's prepared aggregation run")
    context = load_json(path)
    if (context.get("kind") != "period-inputs" or context.get("status") != "ready"
            or context.get("period") != period or context.get("period_id") != period_id
            or resolve_stored_path(project, context["facts_output"]).resolve() != facts
            or resolve_stored_path(project, context["analysis_output"]).resolve() != analysis):
        raise ValueError("prepared inputs do not match these report outputs")
    return path


def clear_period_inputs(manifest: Path) -> None:
    manifest.unlink()
    try:
        manifest.parent.rmdir()
    except OSError as exc:
        if exc.errno != errno.ENOTEMPTY:
            raise


def main() -> int:
    parser = argparse.ArgumentParser(description="Finalize one generated LifeKernel report period")
    parser.add_argument("--facts", required=True)
    parser.add_argument("--analysis", required=True)
    parser.add_argument("--bundle", default="wiki/journal")
    parser.add_argument("--inputs", type=Path, help="exact aggregation inputs.json from the preparation runtime")
    args = parser.parse_args()
    bundle = Path(args.bundle).resolve()
    facts = Path(args.facts).resolve()
    analysis = Path(args.analysis).resolve()
    for path in (facts, analysis):
        if not path.is_file() or bundle not in path.parents:
            raise SystemExit(f"output must be an existing file inside {bundle}: {path}")
    inputs = checked_period_inputs(bundle, facts, analysis, args.inputs) if args.inputs else None

    errors, warnings = validate_bundle(bundle, (facts, analysis))
    if errors:
        for error in errors:
            print(f"ERROR: {error}")
        return 1
    for warning in warnings:
        print(f"WARNING: {warning}")
    visual = render_report(bundle, analysis)
    update_log(bundle, facts, analysis)
    rebuild_indexes(bundle)
    all_errors, all_warnings = validate_bundle(bundle)
    for warning in all_warnings:
        print(f"WARNING: {warning}")
    if all_errors:
        for error in all_errors:
            print(f"ERROR: {error}")
        return 1
    facts_data, _ = parse_frontmatter(facts)
    profile = facts_data.get("x-lifekernel") or {}
    if profile.get("period") == "day":
        from daily_review import mark_completed
        mark_completed(bundle, date.fromisoformat(profile["period_id"]))
    if inputs is not None:
        clear_period_inputs(inputs)
    print(f"finalized: {facts}")
    print(f"finalized: {analysis}")
    print(f"visualized: {visual}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
