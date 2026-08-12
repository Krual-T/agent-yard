#!/usr/bin/env python3
"""Maintain a private, append-only capability observation ledger."""

from __future__ import annotations

import argparse
import hashlib
import json
import re
from datetime import datetime
from pathlib import Path
from typing import Any


KEY_RE = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
KINDS = {
    "repeated-request",
    "correction",
    "failure",
    "missing-signal",
    "manual-burden",
    "frontier-opportunity",
    "capability-combination",
}
IMPACT_ORDER = {"low": 0, "medium": 1, "high": 2}
SENSITIVE_MARKERS = ("access_token", "app_secret", "api_key", "password=", "private key")


def find_project_root(start: Path) -> Path:
    for candidate in (start, *start.parents):
        if (candidate / "AGENTS.md").is_file() and (candidate / "wiki").is_dir():
            return candidate
    raise ValueError("could not locate LifeKernel project root")


def ledger_path(project_root: Path, state_root: str | None) -> Path:
    base = Path(state_root).resolve() if state_root else project_root / ".lifekernel"
    return base / "evolution" / "observations.jsonl"


def validate_observation(value: dict[str, Any]) -> list[str]:
    errors: list[str] = []
    key = value.get("key")
    if not isinstance(key, str) or not KEY_RE.fullmatch(key):
        errors.append("key must be lowercase kebab-case")
    if value.get("kind") not in KINDS:
        errors.append("invalid kind")
    summary = value.get("summary")
    if not isinstance(summary, str) or not 10 <= len(summary) <= 500 or "\n" in summary:
        errors.append("summary must be 10-500 characters on one line")
    if isinstance(summary, str) and any(marker in summary.lower() for marker in SENSITIVE_MARKERS):
        errors.append("summary appears to contain sensitive material")
    if value.get("impact") not in IMPACT_ORDER:
        errors.append("impact must be low, medium, or high")
    confidence = value.get("confidence")
    if not isinstance(confidence, (int, float)) or not 0 <= confidence <= 1:
        errors.append("confidence must be between 0 and 1")
    evidence = value.get("evidence")
    if not isinstance(evidence, list) or not 1 <= len(evidence) <= 8:
        errors.append("evidence must contain 1-8 references")
    elif any(not isinstance(item, str) or len(item) > 500 for item in evidence):
        errors.append("invalid evidence reference")
    return errors


def load(path: Path) -> list[dict[str, Any]]:
    if not path.exists():
        return []
    values: list[dict[str, Any]] = []
    for line_number, line in enumerate(path.read_text(encoding="utf-8").splitlines(), start=1):
        if not line.strip():
            continue
        value = json.loads(line)
        if not isinstance(value, dict):
            raise ValueError(f"ledger line {line_number} is not an object")
        errors = validate_observation(value)
        if errors:
            raise ValueError(f"ledger line {line_number}: {'; '.join(errors)}")
        values.append(value)
    return values


def create_observation(args: argparse.Namespace) -> dict[str, Any]:
    occurred_at = args.occurred_at or datetime.now().astimezone().isoformat(timespec="seconds")
    core = {
        "key": args.key,
        "kind": args.kind,
        "summary": args.summary,
        "impact": args.impact,
        "confidence": args.confidence,
        "evidence": args.evidence,
        "source": args.source,
        "occurred_at": occurred_at,
    }
    digest = hashlib.sha256(json.dumps(core, sort_keys=True).encode()).hexdigest()[:10]
    value = {"id": f"obs-{digest}", **core}
    errors = validate_observation(value)
    if errors:
        raise ValueError("; ".join(errors))
    return value


def summarize(values: list[dict[str, Any]]) -> list[dict[str, Any]]:
    groups: dict[str, dict[str, Any]] = {}
    for value in values:
        group = groups.setdefault(
            value["key"],
            {
                "key": value["key"],
                "count": 0,
                "dates": set(),
                "kinds": set(),
                "max_impact": "low",
                "last_observed_at": "",
                "latest_summary": "",
                "eligible_for_exploration": False,
            },
        )
        group["count"] += 1
        group["dates"].add(str(value["occurred_at"])[:10])
        group["kinds"].add(value["kind"])
        if IMPACT_ORDER[value["impact"]] > IMPACT_ORDER[group["max_impact"]]:
            group["max_impact"] = value["impact"]
        if value["occurred_at"] >= group["last_observed_at"]:
            group["last_observed_at"] = value["occurred_at"]
            group["latest_summary"] = value["summary"]
    output: list[dict[str, Any]] = []
    for group in groups.values():
        group["eligible_for_exploration"] = (
            group["max_impact"] == "high" or (group["count"] >= 3 and len(group["dates"]) >= 2)
        )
        group["dates"] = sorted(group["dates"])
        group["kinds"] = sorted(group["kinds"])
        output.append(group)
    return sorted(output, key=lambda item: (not item["eligible_for_exploration"], item["key"]))


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--project-root")
    parser.add_argument("--state-root")
    subparsers = parser.add_subparsers(dest="command", required=True)

    observe = subparsers.add_parser("observe")
    observe.add_argument("--key", required=True)
    observe.add_argument("--kind", required=True, choices=sorted(KINDS))
    observe.add_argument("--summary", required=True)
    observe.add_argument("--impact", default="medium", choices=sorted(IMPACT_ORDER))
    observe.add_argument("--confidence", type=float, default=0.7)
    observe.add_argument("--evidence", action="append", required=True)
    observe.add_argument("--source", default="agent", choices=("human", "agent", "automation"))
    observe.add_argument("--occurred-at")
    observe.add_argument("--dry-run", action="store_true")

    subparsers.add_parser("summarize")
    subparsers.add_parser("validate")
    subparsers.add_parser("list")

    args = parser.parse_args()
    root = Path(args.project_root).resolve() if args.project_root else find_project_root(Path(__file__).resolve())
    path = ledger_path(root, args.state_root)

    if args.command == "observe":
        value = create_observation(args)
        if not args.dry_run:
            path.parent.mkdir(parents=True, exist_ok=True)
            with path.open("a", encoding="utf-8") as handle:
                handle.write(json.dumps(value, ensure_ascii=False, separators=(",", ":")) + "\n")
        print(json.dumps(value, ensure_ascii=False, indent=2))
        return 0

    values = load(path)
    if args.command == "summarize":
        print(json.dumps(summarize(values), ensure_ascii=False, indent=2))
    elif args.command == "list":
        print(json.dumps(values, ensure_ascii=False, indent=2))
    else:
        print(f"capability ledger validation passed; observations={len(values)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
