#!/usr/bin/env python3
"""Validate and optionally render a command-center briefing."""

from __future__ import annotations

import argparse
from pathlib import Path
from typing import Any

import yaml


SECTIONS = (
    "## 今日态势",
    "## 优先级",
    "## 日程与时间",
    "## 承诺与等待",
    "## 建议动作",
    "## 能力观察",
    "## 数据覆盖",
)

DELIVERY_REQUIRED_SECTIONS = (
    "## 今日态势",
    "## 今天要做的",
)

DELIVERY_OPTIONAL_SECTIONS = (
    "## 需要注意",
)

AUDIT_ONLY_SECTIONS = (
    "## 优先级",
    "## 日程与时间",
    "## 承诺与等待",
    "## 建议动作",
    "## 能力观察",
    "## 数据覆盖",
)

DELIVERY_FORBIDDEN_SUBSTRINGS = (
    ".lifekernel",
    ".agents/",
    "scripts/",
    "resolve_account",
    "prepare_briefing",
    "validate_briefing",
    "run_command_center",
    "lark-cli",
    "accounts.yaml",
    "open_id",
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


def validate_delivery(path: Path) -> tuple[list[str], str]:
    errors: list[str] = []
    try:
        text = path.read_text(encoding="utf-8").strip()
    except OSError as exc:
        return [f"cannot read delivery body: {exc}"], ""
    for section in DELIVERY_REQUIRED_SECTIONS:
        if text.count(section) != 1:
            errors.append(f"delivery section must occur exactly once: {section}")
    for section in DELIVERY_OPTIONAL_SECTIONS:
        if text.count(section) > 1:
            errors.append(f"delivery section may occur at most once: {section}")
    for section in AUDIT_ONLY_SECTIONS:
        if section in text:
            errors.append(f"audit-only section must not appear in delivery body: {section}")
    for substring in DELIVERY_FORBIDDEN_SUBSTRINGS:
        if substring in text:
            errors.append(f"internal detail must not appear in delivery body: {substring}")
    positions: list[int] = []
    for section in DELIVERY_REQUIRED_SECTIONS + DELIVERY_OPTIONAL_SECTIONS:
        positions.append(text.find(section))
    present = [position for position in positions if position >= 0]
    if present and present != sorted(present):
        errors.append("delivery sections are out of order")
    if not 100 <= len(text) <= 5000:
        errors.append("delivery body length must be between 100 and 5000 characters")
    return errors, text


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("path")
    parser.add_argument(
        "--delivery",
        help="Path to the short delivery body to validate alongside the audit briefing",
    )
    parser.add_argument("--print-body", action="store_true")
    args = parser.parse_args()
    errors, body = validate(Path(args.path))
    delivery_body = ""
    if args.delivery:
        delivery_errors, delivery_body = validate_delivery(Path(args.delivery))
        errors += delivery_errors
    if errors:
        for error in errors:
            print(f"ERROR: {error}")
        return 1
    if args.print_body:
        print(delivery_body if args.delivery else body)
    else:
        print("briefing validation passed")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
