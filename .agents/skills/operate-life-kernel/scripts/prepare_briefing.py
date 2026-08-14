#!/usr/bin/env python3
"""Prepare bounded local context for a LifeKernel command-center briefing."""

from __future__ import annotations

import argparse
import json
import re
from datetime import date, datetime
from pathlib import Path
from typing import Any

import yaml


LEGACY_DAY_RE = re.compile(r"^(\d{4}-\d{2}-\d{2})-(facts|analysis)\.md$")


def find_project_root(start: Path) -> Path:
    for candidate in (start, *start.parents):
        if (candidate / "AGENTS.md").is_file() and (candidate / "wiki").is_dir():
            return candidate
    raise ValueError("could not locate LifeKernel project root")


def parse_frontmatter(path: Path) -> dict[str, Any]:
    text = path.read_text(encoding="utf-8")
    if not text.startswith("---\n"):
        return {}
    parts = text.split("---\n", 2)
    if len(parts) != 3:
        return {}
    value = yaml.safe_load(parts[1]) or {}
    return value if isinstance(value, dict) else {}


def json_safe(value: Any) -> Any:
    if isinstance(value, (date, datetime)):
        return value.isoformat()
    if isinstance(value, dict):
        return {str(key): json_safe(item) for key, item in value.items()}
    if isinstance(value, list):
        return [json_safe(item) for item in value]
    return value


def latest_day_source(root: Path, target: date, kind: str) -> Path | None:
    matches: list[tuple[date, Path]] = []
    days_root = root / "feishu" / "logs" / "days"
    if not days_root.is_dir():
        return None
    for path in days_root.rglob("*.md"):
        legacy_match = LEGACY_DAY_RE.match(path.name)
        if legacy_match and legacy_match.group(2) == kind:
            source_date = date.fromisoformat(legacy_match.group(1))
        elif path.name == f"{kind}.md":
            period = parse_frontmatter(path).get("x-lifekernel", {})
            if not isinstance(period, dict) or period.get("period") != "day":
                continue
            try:
                source_date = date.fromisoformat(str(period.get("period_id")))
            except ValueError:
                continue
        else:
            continue
        if source_date < target:
            matches.append((source_date, path))
    return max(matches, default=(date.min, None), key=lambda item: item[0])[1]


def load_json_source(path: Path | None, root: Path) -> dict[str, Any]:
    if path is None:
        return {"status": "missing", "path": None}
    resolved = path if path.is_absolute() else root / path
    try:
        value = json.loads(resolved.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as exc:
        return {
            "status": "failed",
            "path": str(resolved.relative_to(root)) if resolved.is_relative_to(root) else str(resolved),
            "error": type(exc).__name__,
        }
    return {
        "status": "available",
        "path": str(resolved.relative_to(root)) if resolved.is_relative_to(root) else str(resolved),
        "data": value,
    }


def active_handoffs(root: Path) -> list[dict[str, Any]]:
    handoffs: list[dict[str, Any]] = []
    active_root = root / "wiki" / "continuity" / "handoffs" / "active"
    for path in sorted(active_root.glob("*.md")):
        if path.name == "index.md":
            continue
        frontmatter = parse_frontmatter(path)
        continuity = frontmatter.get("x-lifekernel-continuity")
        if not isinstance(continuity, dict):
            continue
        handoffs.append(
            {
                "path": str(path.relative_to(root)),
                "thread_key": continuity.get("thread_key"),
                "state": continuity.get("state"),
                "protected": continuity.get("protected"),
                "last_engaged_at": json_safe(continuity.get("last_engaged_at")),
                "card": json_safe(continuity.get("card")),
            }
        )
    return handoffs


def latest_file(root: Path, pattern: str) -> Path | None:
    matches = [path for path in root.glob(pattern) if path.is_file()]
    return max(matches, default=None, key=lambda path: path.stat().st_mtime)


def relative(root: Path, path: Path | None) -> str | None:
    if path is None:
        return None
    return str(path.relative_to(root)) if path.is_relative_to(root) else str(path)


def build_context(args: argparse.Namespace) -> dict[str, Any]:
    root = Path(args.project_root).resolve() if args.project_root else find_project_root(Path(__file__).resolve())
    target = date.fromisoformat(args.date) if args.date else datetime.now().astimezone().date()
    state_root = Path(args.state_root).resolve() if args.state_root else root / ".lifekernel"
    briefing_output = state_root / "briefings" / f"{target.isoformat()}.md"
    latest_review = latest_file(state_root / "evolution" / "reviews", "*.md")

    return {
        "schema_version": 2,
        "target_date": target.isoformat(),
        "timezone": "Asia/Shanghai",
        "generated_at": datetime.now().astimezone().isoformat(timespec="seconds"),
        "briefing_output": relative(root, briefing_output),
        "briefing_delivery_output": relative(root, state_root / "briefings" / f"{target.isoformat()}.delivery.md"),
        "sources": {
            "latest_daily_facts": relative(root, latest_day_source(root, target, "facts")),
            "latest_daily_analysis": relative(root, latest_day_source(root, target, "analysis")),
            "active_handoffs": active_handoffs(root),
            "agenda": load_json_source(Path(args.agenda) if args.agenda else None, root),
            "tasks": load_json_source(Path(args.tasks) if args.tasks else None, root),
            "latest_capability_review": relative(root, latest_review),
        },
        "authority": {
            "automatic": ["read", "organize", "analyze", "alert", "draft"],
            "requires_confirmation": ["external-write", "speak-for-user", "permission-expansion"],
            "prohibited_automatic": ["high-risk-action"],
        },
    }


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--date", help="Target date in YYYY-MM-DD")
    parser.add_argument("--project-root")
    parser.add_argument("--state-root")
    parser.add_argument("--agenda", help="Path to lark-cli agenda JSON")
    parser.add_argument("--tasks", help="Path to lark-cli tasks JSON")
    args = parser.parse_args()
    print(json.dumps(build_context(args), ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
