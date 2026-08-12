#!/usr/bin/env python3
"""Validate a versioned Jarvis prompt release record and its prompt hashes."""

from __future__ import annotations

import argparse
import hashlib
from pathlib import Path
from typing import Any

import yaml


SECTIONS = (
    "## 结论",
    "## 相对 Codex Baseline",
    "## 相对上一版本",
    "## 权限与数据边界",
    "## 精确差异",
    "## 评测与不确定性",
    "## 晋升与回滚",
)
PROMPT_KEYS = ("baseline", "previous", "candidate")
STATUSES = {"candidate", "promoted", "rolled-back", "superseded"}


def file_sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as source:
        for chunk in iter(lambda: source.read(65536), b""):
            digest.update(chunk)
    return digest.hexdigest()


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
    if not isinstance(frontmatter, dict) or frontmatter.get("type") != "Prompt Release Record":
        errors.append("type must be Prompt Release Record")
        frontmatter = {}
    if not frontmatter.get("version"):
        errors.append("missing version")
    if frontmatter.get("status") not in STATUSES:
        errors.append("invalid status")

    prompts: Any = frontmatter.get("prompts")
    hashes: Any = frontmatter.get("sha256")
    if not isinstance(prompts, dict):
        errors.append("missing prompts mapping")
        prompts = {}
    if not isinstance(hashes, dict):
        errors.append("missing sha256 mapping")
        hashes = {}

    resolved: dict[str, Path] = {}
    for key in PROMPT_KEYS:
        relative = prompts.get(key)
        expected_hash = hashes.get(key)
        if not isinstance(relative, str) or not relative:
            errors.append(f"missing prompts.{key}")
            continue
        prompt_path = (path.parent / relative).resolve()
        resolved[key] = prompt_path
        if not prompt_path.is_file():
            errors.append(f"prompt file does not exist: prompts.{key}")
            continue
        if not isinstance(expected_hash, str) or len(expected_hash) != 64:
            errors.append(f"invalid sha256.{key}")
            continue
        if file_sha256(prompt_path) != expected_hash.lower():
            errors.append(f"hash mismatch: {key}")

    if resolved.get("candidate") in {resolved.get("baseline"), resolved.get("previous")}:
        errors.append("candidate prompt must be distinct from comparison targets")

    body = parts[2]
    positions: list[int] = []
    for section in SECTIONS:
        if body.count(section) != 1:
            errors.append(f"section must occur exactly once: {section}")
        positions.append(body.find(section))
    if all(position >= 0 for position in positions) and positions != sorted(positions):
        errors.append("sections are out of order")
    return errors


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("path", type=Path)
    args = parser.parse_args()
    errors = validate(args.path)
    if errors:
        for error in errors:
            print(f"ERROR: {error}")
        return 1
    print("prompt release validation passed")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
