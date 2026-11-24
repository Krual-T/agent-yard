#!/usr/bin/env python3
"""Move report metadata into Wiki and copy the local evidence cache without deleting originals."""
from __future__ import annotations

import argparse
from datetime import date
import filecmp
import json
import os
from pathlib import Path
import re
import shutil
import subprocess

import yaml

from report_common import (daily_evidence_dir, now_local, reflection_path,
                           resolve_stored_path, write_json)

LINK = re.compile(r"(?P<open>\]\(<|\]\()(?P<path>[^\s<>)]*)(?P<close>>?\))")
RESOURCE = re.compile(r"(?m)^(?P<indent>\s*resource:\s*)(?P<path>[^\n]+)$")


def preserve_source_date_precision(text: str) -> str:
    """OKF last_modified is a timestamp; retain date-only sources as extra metadata."""
    frontmatter = re.match(r"\A---[^\S\n]*\n(?P<yaml>.*?)\n---(?:\n|$)", text, re.S)
    if not frontmatter:
        return text
    header = frontmatter["yaml"]
    document = yaml.compose(header)
    if not isinstance(document, yaml.MappingNode):
        return text
    replacements = []
    for key, value in document.value:
        if key.value != "sources" or not isinstance(value, yaml.SequenceNode):
            continue
        for source in value.value:
            if not isinstance(source, yaml.MappingNode):
                continue
            for name, value in source.value:
                if name.value == "last_modified" and re.fullmatch(r"\d{4}-\d{2}-\d{2}", value.value or ""):
                    if any(field.value == "last_modified_date" for field, _ in source.value):
                        raise ValueError("source already has last_modified_date; preserve both values explicitly")
                    replacements.append((name.start_mark.index, name.end_mark.index))
    for start, end in reversed(replacements):
        header = header[:start] + header[start:end].replace("last_modified", "last_modified_date") + header[end:]
    return text[:frontmatter.start("yaml")] + header + text[frontmatter.end("yaml"):]


def remap_link(value: str, source: Path, destination: Path, project: Path) -> str:
    raw = value.strip().strip('"\'')
    if not raw or re.match(r"^[A-Za-z][\w+.-]*:", raw) or raw.startswith("#"):
        return value
    path, separator, fragment = raw.partition("#")
    if path.startswith("/"):
        original = project / "feishu/logs" / path.lstrip("/")
    else:
        original = (source.parent / path).resolve()
    moved = resolve_stored_path(project, original)
    rendered = Path(os.path.relpath(moved, destination.parent)).as_posix()
    return rendered + (separator + fragment if separator else "")


def remap_markdown(text: str, source: Path, destination: Path, project: Path) -> str:
    text = preserve_source_date_precision(text)
    text = RESOURCE.sub(lambda m: m["indent"] + remap_link(m["path"], source, destination, project), text)
    # Source paths in reports are ordinary inline links. Fenced examples remain verbatim.
    chunks = re.split(r"(```[^\n]*\n.*?\n```|~~~[^\n]*\n.*?\n~~~|`[^`\n]*`)", text, flags=re.S)
    for index in range(0, len(chunks), 2):
        chunks[index] = LINK.sub(lambda m: m["open"] + remap_link(m["path"], source, destination, project) + m["close"], chunks[index])
    return "".join(chunks)


def mutable_paths(value, project: Path):
    if isinstance(value, dict):
        return {key: mutable_paths(item, project) for key, item in value.items()}
    if isinstance(value, list):
        return [mutable_paths(item, project) for item in value]
    if isinstance(value, str) and (value.startswith(("feishu/logs/", "wiki/journal/", "data/daily_log/"))
                                   or (value.startswith("/") and ("/feishu/logs/" in value or "/data/daily_log/" in value))):
        path = resolve_stored_path(project, value)
        return str(path) if value.startswith("/") else path.relative_to(project).as_posix()
    return value


def migrate_metadata(project: Path, source_root: Path) -> dict:
    tracked = subprocess.run(["git", "ls-files", "-z", "--", "feishu/logs"], cwd=project,
                             capture_output=True, check=True).stdout.decode().split("\0")
    moved = []
    for relative in filter(None, tracked):
        if any(part.startswith(".incomplete-") for part in Path(relative).parts):
            continue  # Frozen transactions keep their original paths until seal.
        source = project / relative
        if not source.is_file():
            continue
        if relative.startswith("feishu/logs/evidence/") and "/evidence/daily/" not in relative:
            continue
        if source.name == "index.md":
            source.unlink()  # Generated navigation is rebuilt by wiki-index.
            continue
        destination = resolve_stored_path(project, relative)
        destination.parent.mkdir(parents=True, exist_ok=True)
        if source.suffix == ".md" and source.name != "AGENTS.md":
            content = remap_markdown(source.read_text(), source, destination, project)
            if destination.exists() and destination.read_text() != content:
                raise ValueError(f"destination differs: {destination}")
            destination.write_text(content)
            source.unlink()
        elif source.name == "latest.json" or relative.endswith("/review/manifest.json"):
            content = mutable_paths(json.loads(source.read_text()), project)
            if destination.exists() and json.loads(destination.read_text()) != content:
                raise ValueError(f"destination differs: {destination}")
            write_json(destination, content)
            source.unlink()
        else:
            if destination.exists():
                if not filecmp.cmp(source, destination, shallow=False):
                    raise ValueError(f"destination differs: {destination}")
                source.unlink()
            else:
                source.rename(destination)
        moved.append(relative)

    reflections = []
    for original in sorted((source_root / "feishu/logs/evidence/daily").glob("*/*/*/review/reflection.md")):
        target = date.fromisoformat(original.parents[1].name)
        state_path = original.with_name("manifest.json")
        if not state_path.exists():
            raise ValueError(f"reflection has no lifecycle state: {original}")
        state = json.loads(state_path.read_text())
        if state.get("state") not in {"ready_to_write", "completed"}:
            continue  # Never turn an unfinished dialogue into a closed reflection.
        conversation = state.get("conversation")
        if not conversation or conversation not in original.read_text():
            raise ValueError(f"reflection has no verifiable conversation source: {original}")
        destination = reflection_path(project / "wiki/journal", target)
        old_location = project / original.relative_to(source_root)
        body = remap_markdown(original.read_text(), old_location, destination, project)
        if not body.startswith("---\n"):
            metadata = {"type": "Note", "title": f"{target.isoformat()} 本人复盘补充",
                        "description": "本人对这一天的回述、纠正、感受与收尾来源，保留实际陈述时间",
                        "tags": ["daily-review", "personal-reflection"], "status": "draft",
                        "generated": {"by": "lifekernel-storage-migration/1", "at": now_local().isoformat()},
                        "sources": [{"id": "closing-conversation", "resource": conversation,
                                     "author": "human:tang-shaokun"}]}
            body = "---\n" + yaml.safe_dump(metadata, allow_unicode=True, sort_keys=False) + "---\n\n" + body
            # Existing source text is unchanged; add a clickable citation for the metadata source.
            body = body.rstrip() + f"\n\n[收尾对话]({conversation})。\n"
        if not destination.exists():
            destination.parent.mkdir(parents=True, exist_ok=True)
            destination.write_text(body)
        reflections.append(destination.relative_to(project).as_posix())
    return {"moved_metadata": len(moved), "reflections": reflections}


def copy_local_data(project: Path, source_root: Path) -> dict:
    copied = skipped = 0
    for original_day in sorted((source_root / "feishu/logs/evidence/daily").glob("*/*/*")):
        if not original_day.is_dir():
            continue
        target = date.fromisoformat(original_day.name)
        destination_day = daily_evidence_dir(project / "wiki/journal", target)
        for source in sorted(original_day.rglob("*")):
            if not source.is_file() or source.is_symlink():
                continue
            relative = source.relative_to(original_day)
            if relative.parts[0].startswith(".incomplete-"):
                continue  # Frozen source plans keep their original paths until seal.
            if relative.as_posix() == "review/reflection.md":
                continue  # Wiki is authoritative; the original remains untouched for rollback.
            destination = destination_day / relative
            destination.parent.mkdir(parents=True, exist_ok=True)
            mutable = relative.as_posix() in {"latest.json", "review/manifest.json"}
            if mutable:
                value = mutable_paths(json.loads(source.read_text()), project)
                if destination.exists():
                    if json.loads(destination.read_text()) != value:
                        raise ValueError(f"mutable state differs: {destination}")
                    skipped += 1
                else:
                    write_json(destination, value)
                    copied += 1
            elif destination.exists():
                if not filecmp.cmp(source, destination, shallow=False):
                    raise ValueError(f"cache destination differs: {destination}")
                skipped += 1
            else:
                shutil.copy2(source, destination)
                copied += 1
    return {"copied_files": copied, "already_equal": skipped, "originals_retained": True}


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--project-root", type=Path, default=Path.cwd())
    parser.add_argument("--source-root", type=Path, help="Read local reflections/evidence from this checkout")
    parser.add_argument("--local-data", action="store_true", help="Copy caches only, preserving all source files")
    args = parser.parse_args()
    project = args.project_root.resolve()
    source = (args.source_root or project).resolve()
    result = copy_local_data(project, source) if args.local_data else migrate_metadata(project, source)
    print(json.dumps(result, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
