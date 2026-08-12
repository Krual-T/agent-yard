#!/usr/bin/env python3
"""Prepare bounded evidence paths for a LifeKernel capability scan."""

from __future__ import annotations

import argparse
import importlib.util
import json
import sys
from datetime import date, datetime, timedelta
from pathlib import Path


def find_project_root(start: Path) -> Path:
    for candidate in (start, *start.parents):
        if (candidate / "AGENTS.md").is_file() and (candidate / "wiki").is_dir():
            return candidate
    raise ValueError("could not locate LifeKernel project root")


def load_ledger_module(skill_root: Path):
    path = skill_root / "scripts" / "capability_ledger.py"
    spec = importlib.util.spec_from_file_location("capability_ledger_runtime", path)
    if not spec or not spec.loader:
        raise ValueError("could not load capability ledger")
    module = importlib.util.module_from_spec(spec)
    sys.modules[spec.name] = module
    spec.loader.exec_module(module)
    return module


def dated_sources(root: Path, target: date, lookback: int) -> list[str]:
    start = target - timedelta(days=lookback)
    sources: list[tuple[date, Path]] = []
    for path in (root / "feishu/logs/days").rglob("*-analysis.md"):
        try:
            source_date = date.fromisoformat(path.name[:10])
        except ValueError:
            continue
        if start <= source_date < target:
            sources.append((source_date, path))
    return [str(path.relative_to(root)) for _, path in sorted(sources)]


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--date")
    parser.add_argument("--lookback", type=int, default=14)
    parser.add_argument("--project-root")
    parser.add_argument("--state-root")
    args = parser.parse_args()
    if not 1 <= args.lookback <= 31:
        raise ValueError("lookback must be between 1 and 31 days")

    skill_root = Path(__file__).resolve().parents[1]
    root = Path(args.project_root).resolve() if args.project_root else find_project_root(skill_root)
    target = date.fromisoformat(args.date) if args.date else datetime.now().astimezone().date()
    state_root = Path(args.state_root).resolve() if args.state_root else root / ".lifekernel"
    ledger = load_ledger_module(skill_root)
    observations_path = ledger.ledger_path(root, str(state_root))
    observations = ledger.load(observations_path)
    skills = sorted(
        str(path.relative_to(root))
        for path in (root / ".agents/skills").glob("*/SKILL.md")
        if path.is_file()
    )
    handoffs = sorted(
        str(path.relative_to(root))
        for path in (root / "wiki/continuity/handoffs/active").glob("*.md")
        if path.name != "index.md"
    )
    output = state_root / "evolution" / "reviews" / f"{target.isoformat()}.md"
    context = {
        "schema_version": 1,
        "target_date": target.isoformat(),
        "lookback_days": args.lookback,
        "generated_at": datetime.now().astimezone().isoformat(timespec="seconds"),
        "review_output": str(output.relative_to(root)) if output.is_relative_to(root) else str(output),
        "sources": {
            "daily_analyses": dated_sources(root, target, args.lookback),
            "active_handoffs": handoffs,
            "installed_skills": skills,
            "capability_observations": ledger.summarize(observations),
        },
        "limits": {"signals": 5, "candidates": 3, "experiments": 1},
    }
    print(json.dumps(context, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
