#!/usr/bin/env python3
"""Fail when a Skill Markdown file references missing local resources."""

from __future__ import annotations

import argparse
import re
from pathlib import Path

MARKDOWN_LINK = re.compile(r"\[[^\]]*\]\((?!https?://|#|mailto:)([^)]+)\)")
INLINE_CODE = re.compile(r"(?<!`)`([^`\n]+)`(?!`)")
RESOURCE_TOKEN = re.compile(r"\b((?:references|scripts|templates)/[^\s<>]+)")


def referenced_paths(skill_file: Path) -> list[str]:
    text = skill_file.read_text(encoding="utf-8")
    values = [match.group(1).split("#", 1)[0] for match in MARKDOWN_LINK.finditer(text)]
    for code in INLINE_CODE.finditer(text):
        token = RESOURCE_TOKEN.search(code.group(1))
        if token:
            values.append(token.group(1).rstrip(".,;:)]}"))
    return sorted({value for value in values if value})


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("skill_file", nargs="?", default="SKILL.md")
    args = parser.parse_args()

    skill_file = Path(args.skill_file).expanduser().resolve()
    if not skill_file.is_file():
        print(f"ERROR: Skill file does not exist: {skill_file}")
        return 2

    missing: list[str] = []
    references = referenced_paths(skill_file)
    for relative in references:
        target = (skill_file.parent / relative).resolve()
        if not target.exists():
            missing.append(relative)

    print(f"Skill resource validation: {skill_file}")
    print(f"Referenced local resources: {len(references)}")
    for relative in references:
        state = "MISSING" if relative in missing else "OK"
        print(f"{state}: {relative}")

    if missing:
        print(f"FAIL: {len(missing)} dangling resource path(s)")
        return 1
    print("PASS: no dangling resource paths")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
