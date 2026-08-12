#!/usr/bin/env python3
"""Validate a bounded LifeKernel capability exploration review."""

from __future__ import annotations

import argparse
from pathlib import Path
from typing import Any

import yaml


SECTIONS = (
    "## 能力信号",
    "## 扩张问题",
    "## 候选能力",
    "## 最小试验",
    "## 权限与风险",
    "## 建议",
)


def validate(path: Path) -> list[str]:
    try:
        text = path.read_text(encoding="utf-8")
    except OSError as exc:
        return [str(exc)]
    if not text.startswith("---\n"):
        return ["missing YAML frontmatter"]
    parts = text.split("---\n", 2)
    if len(parts) != 3:
        return ["unterminated YAML frontmatter"]
    try:
        frontmatter = yaml.safe_load(parts[1]) or {}
    except yaml.YAMLError as exc:
        return [str(exc)]
    errors: list[str] = []
    if not isinstance(frontmatter, dict) or frontmatter.get("type") != "Capability Exploration Review":
        errors.append("type must be Capability Exploration Review")
    metadata: Any = frontmatter.get("x-lifekernel-evolution") if isinstance(frontmatter, dict) else None
    if not isinstance(metadata, dict):
        errors.append("missing x-lifekernel-evolution mapping")
    else:
        for key in ("date", "lookback_days", "status"):
            if metadata.get(key) in (None, ""):
                errors.append(f"missing x-lifekernel-evolution.{key}")
        if metadata.get("status") not in {"no-candidate", "exploring", "proposal-ready"}:
            errors.append("invalid evolution status")
    body = parts[2]
    positions: list[int] = []
    for section in SECTIONS:
        if body.count(section) != 1:
            errors.append(f"section must occur exactly once: {section}")
        positions.append(body.find(section))
    if all(position >= 0 for position in positions) and positions != sorted(positions):
        errors.append("sections are out of order")
    if body.count("### 候选") > 3:
        errors.append("review contains more than three candidates")
    if body.count("### 试验") > 1:
        errors.append("review contains more than one experiment")
    return errors


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("path")
    args = parser.parse_args()
    errors = validate(Path(args.path))
    if errors:
        for error in errors:
            print(f"ERROR: {error}")
        return 1
    print("evolution review validation passed")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
