#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.11"
# dependencies = ["boto3>=1.40,<2", "PyYAML>=6.0.2"]
# ///
"""Replace Wiki references to existing archived objects; leave code and unarchived files in place."""
import argparse
import json
from pathlib import Path
import re
import subprocess
import sys
from urllib.parse import unquote, urlsplit

import yaml
import object_store

PROJECT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(PROJECT / ".agents/skills/memory-pack/periodic-review/scripts"))
from report_common import archived_resource, resolve_stored_path
from daily_storage import metadata_key
import daily_storage

LINK = re.compile(r"(?P<open>\]\(<|\]\()(?P<path>[^\s<>)]*)(?P<close>>?\))")
RESOURCE = re.compile(r"(?m)^(?P<indent>\s*resource:\s*)(?P<path>[^\n]+)$")
FENCE = re.compile(r"(```[^\n]*\n.*?\n```|~~~[^\n]*\n.*?\n~~~)", re.S)
CODE = re.compile(r"`([^`\n]+)`")


def rewrite(text, document, project, bucket, objects, tracked):
    replacements = {}
    pending = set()

    def target(value):
        raw = value.strip()
        parsed = urlsplit(raw)
        if parsed.scheme == "s3":
            if parsed.netloc != bucket:
                return raw
            key, _ = object_store.key_path(raw, bucket)
            if not key.startswith("data/daily_log/") or key not in objects:
                return raw
            uri = archived_resource(project, project / key)
            if not uri:
                return raw
            if parsed.fragment:
                uri += "#" + parsed.fragment
            if uri != raw:
                replacements[raw] = uri
            return uri
        if parsed.scheme or raw.startswith("#"):
            return raw
        local = unquote(parsed.path)
        if local.startswith("data/"):
            path = project / local
        elif local.startswith("/"):
            path = Path(local) if local.startswith(str(project) + "/") else project / "wiki" / local.lstrip("/")
        else:
            path = document.parent / local
        try:
            path = resolve_stored_path(project, path.resolve())
        except ValueError:
            return raw  # Directory-layout examples contain date placeholders.
        if not path.is_relative_to(project):
            return raw
        try:
            key = metadata_key(path) or path.relative_to(project).as_posix()
        except ValueError:
            return raw  # Directory and date-placeholder examples are not objects.
        if not key.startswith(("data/daily_log/", "data/legacy/weekly_log/", "data/favorites/", "data/wiki/")):
            return raw
        if key in tracked:
            return raw
        if key not in objects:
            pending.add(key)
            return raw
        uri = archived_resource(project, path) if key.startswith("data/daily_log/") else None
        if key.startswith("data/daily_log/") and uri is None:
            pending.add(key)
            return raw
        uri = uri or object_store.object_uri(bucket, key)
        if parsed.fragment:
            uri += "#" + parsed.fragment
        replacements[raw] = uri
        return uri

    header = re.match(r"\A---\n(.*?)\n---(?:\n|$)", text, re.S)
    if header:
        original = header[1]
        def resource(match):
            raw = str(yaml.safe_load(match["path"]))
            uri = target(raw)
            return match["indent"] + uri if uri != raw else match[0]
        updated = RESOURCE.sub(resource, original)
        text = text[:header.start(1)] + updated + text[header.end(1):]

    chunks = FENCE.split(text)
    for index in range(0, len(chunks), 2):
        # Historical weekly reports cite some original files as inline code.
        def code(match):
            raw = match[1]
            uri = target(raw)
            return f"[{Path(raw).name}]({uri})" if uri != raw else match[0]
        chunks[index] = CODE.sub(code, chunks[index])
        chunks[index] = LINK.sub(lambda m: m["open"] + target(m["path"]) + m["close"], chunks[index])
    return "".join(chunks), replacements, pending


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--project-root", type=Path, default=PROJECT)
    parser.add_argument("--config", type=Path, default=Path("~/.config/lifekernel/object-storage.json"))
    parser.add_argument("--apply", action="store_true")
    args = parser.parse_args()
    project = args.project_root.resolve()
    daily_storage.CONFIG = args.config
    s3, bucket = object_store.client(args.config)
    objects = {item["Key"] for item in object_store.objects(s3, bucket, "data/")}
    tracked = set(subprocess.check_output(["git", "ls-files", "-z"], cwd=project).decode().split("\0"))
    changed = []
    pending = set()
    count = 0
    for document in sorted((project / "wiki").rglob("*.md")):
        if document.name in {"index.md", "log.md", "AGENTS.md"}:
            continue
        if document.relative_to(project).as_posix() == "wiki/projects/private-favorites-library.md":
            continue  # Maintained alongside its direct-read CLI.
        original = document.read_text()
        updated, replacements, unresolved = rewrite(original, document, project, bucket, objects, tracked)
        pending.update(unresolved)
        if updated != original:
            changed.append(document.relative_to(project).as_posix())
            count += len(replacements)
            if args.apply:
                document.write_text(updated)
    print(json.dumps({"applied": args.apply, "documents": len(changed), "references": count,
                      "paths": changed, "unarchived_references": sorted(pending)}, ensure_ascii=False))


if __name__ == "__main__":
    main()
