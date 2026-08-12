#!/usr/bin/env python3
"""Validate and optionally render a command-center briefing."""

from __future__ import annotations

import argparse
from pathlib import Path
from typing import Any

import yaml


SECTIONS = (
    "## 今日态势",
    "## 三项优先级",
    "## 日程与时间",
    "## 承诺与等待",
    "## 建议动作",
    "## 能力观察",
    "## 数据覆盖",
)


def parse(path: Path) -> tuple[dict[str, Any], str]:
    text = path.read_text(encoding="utf-8")
    if not text.startswith("---\n"):
        raise ValueError("missing YAML frontmatter")
    parts = text.split("---\n", 2)
    if len(parts) != 3:
        raise ValueError("unterminated YAML frontmatter")
    frontmatter = yaml.safe_load(parts[1]) or {}
    if not isinstance(frontmatter, dict):
        raise ValueError("frontmatter must be a mapping")
    return frontmatter, parts[2].strip()


def validate(path: Path) -> tuple[list[str], str]:
    errors: list[str] = []
    try:
        frontmatter, body = parse(path)
    except (OSError, ValueError, yaml.YAMLError) as exc:
        return [str(exc)], ""
    if frontmatter.get("type") != "Command Center Briefing":
        errors.append("type must be Command Center Briefing")
    metadata = frontmatter.get("x-lifekernel-command-center")
    if not isinstance(metadata, dict):
        errors.append("missing x-lifekernel-command-center mapping")
    else:
        for key in ("date", "timezone", "coverage", "delivery"):
            if not metadata.get(key):
                errors.append(f"missing x-lifekernel-command-center.{key}")
        if metadata.get("timezone") != "Asia/Shanghai":
            errors.append("timezone must be Asia/Shanghai")
        if metadata.get("coverage") not in {"complete", "partial"}:
            errors.append("coverage must be complete or partial")
        if metadata.get("delivery") != "preview":
            errors.append("generated briefing delivery must remain preview")
    positions: list[int] = []
    for section in SECTIONS:
        if body.count(section) != 1:
            errors.append(f"section must occur exactly once: {section}")
        positions.append(body.find(section))
    if all(position >= 0 for position in positions) and positions != sorted(positions):
        errors.append("sections are out of order")
    if not 200 <= len(body) <= 12000:
        errors.append("briefing body length must be between 200 and 12000 characters")
    return errors, body


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("path")
    parser.add_argument("--print-body", action="store_true")
    args = parser.parse_args()
    errors, body = validate(Path(args.path))
    if errors:
        for error in errors:
            print(f"ERROR: {error}")
        return 1
    if args.print_body:
        print(body)
    else:
        print("briefing validation passed")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
