#!/usr/bin/env python3
"""Apply the reviewed 2026-11 Wiki file map and relocate local references.

This only changes tracked text and local Wiki files. Regenerate navigation with
wiki-index afterwards. S3 keys, version URIs and sealed manifests are untouched.
"""
from __future__ import annotations

import argparse
from datetime import date
import json
import os
from pathlib import Path
import re
import subprocess
from urllib.parse import quote, unquote

DEFAULT_MAP = Path(__file__).with_name("wiki-layout-20261124.json")
LINK = re.compile(r"\]\((?:<(?P<angle>[^>\n]+)>|(?P<plain>[^\s)\n]+))(?:\s+[\"'][^\n]*?[\"'])?\)")
FIELD = re.compile(r"(?m)^([ \t]*(?:-[ \t]+)?(?:resource|path|document):[ \t]*)([\"']?)([^\n]+?)\2[ \t]*$")
BARE = re.compile(r"(?<![\w/])wiki/(?:logs|research|journal|topics|projects)/[^\s`\"'<>\[\](){},;，。；：]+")
SCHEME = re.compile(r"^[a-z][a-z0-9+.-]*:", re.I)


def mapped_path(value: str, mapping: dict[str, str], reverse: bool = False) -> str:
    if value in mapping:
        return mapping[value]
    # Also cover documents created after the migration, for rollback.
    prefix = "wiki/journal/" if reverse else "wiki/logs/"
    if value.startswith(prefix):
        value = ("wiki/logs/" if reverse else "wiki/journal/") + value[len(prefix):]
        if reverse:
            match = re.match(r"(wiki/logs/days/)(\d{4})/(\d{2})/(\d{2})(/.*)?$", value)
            if match:
                target = date(int(match[2]), int(match[3]), int(match[4]))
                value = f"{match[1]}{target:%Y/%m/%Y-%m-%d}" + (match[5] or "")
        else:
            match = re.match(r"(wiki/journal/days/)(\d{4})/(\d{2})/(\d{4}-\d{2}-\d{2})(/.*)?$", value)
            if match:
                target = date.fromisoformat(match[4])
                if (target.year, target.month) != (int(match[2]), int(match[3])):
                    raise ValueError(f"day directory mismatch: {value}")
                value = f"{match[1]}{target:%Y/%m/%d}" + (match[5] or "")
        return value
    return value


def relocate(text: str, old: str, new: str, mapping: dict[str, str], reverse: bool = False) -> str:
    def destination(value: str) -> str:
        if not value or value.startswith(("#", "/")) or SCHEME.match(value):
            return value
        raw, sep, anchor = value.partition("#")
        raw, query_sep, query = raw.partition("?")
        decoded = unquote(raw)
        # Root-relative literal Wiki paths are handled separately, below.
        if decoded.startswith("wiki/"):
            return mapped_path(decoded, mapping, reverse) + (query_sep + query) + (sep + anchor)
        target = os.path.normpath(str(Path(old).parent / decoded))
        moved = mapped_path(target, mapping, reverse)
        if old == new and moved == target:
            return value
        rebased = os.path.relpath(moved, Path(new).parent)
        if "%" in raw:
            rebased = quote(rebased, safe="/.-_~")
        return rebased + (query_sep + query) + (sep + anchor)

    def link(match: re.Match) -> str:
        group = "angle" if match["angle"] is not None else "plain"
        value = match[group]
        a, b = match.span(group)
        return match[0][:a - match.start()] + destination(value) + match[0][b - match.start():]

    text = LINK.sub(link, text)
    def field(match: re.Match) -> str:
        value = match[3]
        # Code examples can contain `path: null, matches: 3`; these are values,
        # not local resources. Restrict relocation to a complete path scalar.
        if any(c in value for c in ',"{}') or not ("/" in value or re.search(r"\.\w+(?:#.*)?$", value)):
            return match[0]
        return match[1] + match[2] + destination(value) + match[2]
    if old.endswith(".md"):
        frontmatter = re.match(r"\A---[ \t]*\n.*?\n---[ \t]*(?:\n|$)", text, re.S)
        if frontmatter:
            text = FIELD.sub(field, frontmatter[0]) + text[frontmatter.end():]
    elif old.endswith((".yaml", ".yml")):
        text = FIELD.sub(field, text)
    # A historic git:// or external URI can contain a Wiki path. Preserve it.
    def bare(match: re.Match) -> str:
        start = text.rfind(" ", 0, match.start()) + 1
        token = text[start:match.start()]
        if "://" in token:
            return match[0]
        return mapped_path(match[0], mapping, reverse)
    return BARE.sub(bare, text)


def migrate(root: Path, manifest: dict, *, apply: bool = False, reverse: bool = False) -> dict:
    records = manifest["files"]
    mapping = {r["old"]: r["new"] for r in records}
    if reverse:
        # Generated indexes can converge on the same new directory.
        mapping = {r["new"]: r["old"] for r in records if r["kind"] not in {"navigation", "directory"}}
    tracked = subprocess.check_output(["git", "ls-files", "--cached", "--others", "--exclude-standard", "-z"], cwd=root).decode().split("\0")
    tracked = [p for p in tracked if p and (root / p).is_file()]
    moves = {p: mapped_path(p, mapping, reverse) for p in tracked}
    moves = {p: q for p, q in moves.items() if p != q and Path(p).name != "index.md"}
    destinations: set[str] = set()
    for old, new in moves.items():
        if new in destinations or ((root / new).exists() and new not in moves):
            raise ValueError(f"target collision: {old} -> {new}")
        destinations.add(new)
    writes = {}
    links_changed = 0
    for old in tracked:
        if old.startswith(("wiki/logs/", "wiki/research/")) and Path(old).name == "index.md":
            continue
        if not old.startswith(("wiki/", ".agents/", ".codex/", "scripts/")) and old not in {"AGENTS.md", "README.md", ".gitignore"}:
            continue
        new = moves.get(old, old)
        source = root / old
        # Runtime consumers are updated and tested separately. Do not rewrite
        # historic-path literals inside their compatibility regression fixtures.
        if source.suffix not in {".md", ".yaml", ".yml", ".puml", ".html"}:
            continue
        if source == DEFAULT_MAP or source.name == Path(__file__).name:
            continue
        original = source.read_text()
        updated = relocate(original, old, new, mapping, reverse)
        if updated != original:
            writes[old] = updated
            links_changed += 1
    if apply:
        for old, contents in writes.items():
            (root / old).write_text(contents)
        for old, new in moves.items():
            (root / new).parent.mkdir(parents=True, exist_ok=True)
            (root / old).rename(root / new)
        if not reverse:
            for subtree in ("wiki/logs", "wiki/research"):
                for index in (root / subtree).rglob("index.md"):
                    index.unlink()
                for directory in sorted((root / subtree).rglob("*"), reverse=True):
                    if directory.is_dir() and not any(directory.iterdir()):
                        directory.rmdir()
                if (root / subtree).is_dir() and not any((root / subtree).iterdir()):
                    (root / subtree).rmdir()
    return {"moves": len(moves), "text_files_updated": links_changed, "applied": apply, "reverse": reverse}


def normalize_review_documents(root: Path, *, apply: bool = False, reverse: bool = False) -> dict:
    """Normalize only mutable review pointers under the existing per-day lock.

    Run after moving the documents, while writers are paused. Each latest state
    is re-read under its lock; personal additions and notification receipts stay
    in that latest state. No sealed manifest or evidence object is rewritten.
    """
    sys_path = root / ".agents/skills/memory-pack/periodic-review/scripts"
    import sys
    sys.path.insert(0, str(sys_path))
    import daily_review
    from daily_storage import stored_dates
    from report_common import daily_evidence_root

    # Reverse mode also works after restoring the old report_common, which only
    # recognizes wiki/logs as a real bundle and would treat journal as scratch.
    bundle = root / ("wiki/logs" if reverse else "wiki/journal")
    changes = []
    for target in stored_dates(daily_evidence_root(bundle)):
        with daily_review.locked_review(bundle, target) as directory:
            state = daily_review.read_review(bundle, target)
            if not state or not state.get("document"):
                continue
            raw = str(state["document"])
            current = None
            for prefix in ("wiki/logs/", "wiki/journal/"):
                if raw.startswith(prefix):
                    current = raw
                    break
                if "/" + prefix in raw:
                    current = prefix + raw.split("/" + prefix, 1)[1]
                    break
            if current is None:
                raise ValueError(f"unknown review document layout: {raw}")
            destination = mapped_path(current, {}, reverse=reverse)
            if destination == state["document"]:
                continue
            if not (root / destination).is_file():
                raise ValueError(f"review document must exist before pointer normalization: {destination}")
            changes.append(target.isoformat())
            if apply:
                daily_review.save_review(directory, {**state, "document": destination})
    return {"review_pointers": len(changes), "dates": changes, "applied": apply, "reverse": reverse}


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--project-root", type=Path, default=Path.cwd())
    parser.add_argument("--map", type=Path, default=DEFAULT_MAP)
    parser.add_argument("--apply", action="store_true")
    parser.add_argument("--reverse", action="store_true")
    parser.add_argument("--review-pointers", action="store_true", help="after moving files, normalize mutable S3 handoffs under day locks")
    args = parser.parse_args()
    root = args.project_root.resolve()
    result = migrate(root, json.loads(args.map.read_text()), apply=args.apply, reverse=args.reverse)
    if args.review_pointers:
        result.update(normalize_review_documents(root, apply=args.apply, reverse=args.reverse))
    print(json.dumps(result, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
