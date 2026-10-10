#!/usr/bin/env python3
"""Maintain LifeKernel's bounded recent-memory cache and OKF Wiki indexes."""

from __future__ import annotations

import argparse
import os
import re
import sys
import tempfile
from dataclasses import dataclass, field
from datetime import datetime
from pathlib import Path
from typing import Any
from urllib.parse import unquote, urlsplit
from zoneinfo import ZoneInfo

import yaml


TIMEZONE = ZoneInfo("Asia/Shanghai")
MAX_ACTIVE = 5
MAX_FIXED = 2
MARKER_START = "<!-- memory-recent:start -->"
MARKER_END = "<!-- memory-recent:end -->"
FIXED_MARKER = "<!-- memory-recent:fixed -->"
LEGACY_MARKER_START = "<!-- continuity-cards:start -->"
LEGACY_MARKER_END = "<!-- continuity-cards:end -->"
EMPTY_RECENT = "_最近没有需要延续的主题。_"
RESERVED_MARKDOWN = {"index.md", "log.md"}
CACHE_LINE_RE = re.compile(
    r"^- \[(?P<title>[^\]\n]+)\]\((?P<link>[^)\n]+)\) — "
    r"(?P<description>.+?)(?: (?P<fixed><!-- memory-recent:fixed -->))?$"
)
LEGACY_ROUTE_RE = re.compile(r"^- 相关记忆：.*\((?P<link>[^)\n]+)\)\s*$", re.MULTILINE)


@dataclass(frozen=True)
class CacheEntry:
    """One Wiki route in AGENTS.md's bounded recent-memory cache."""

    wiki_path: str
    fixed: bool = False


@dataclass(frozen=True)
class FileSnapshot:
    content: bytes
    mode: int


@dataclass
class MaintenancePlan:
    writes: dict[Path, str]
    preconditions: dict[Path, FileSnapshot | None] = field(default_factory=dict)

    @property
    def deletes(self) -> set[Path]:
        """Compatibility shim: maintenance no longer deletes Wiki Markdown."""

        return set()

    @property
    def deleted_handoffs(self) -> list[Path]:
        """Compatibility shim for callers of the former eviction API."""

        return []


def now_local() -> datetime:
    return datetime.now(TIMEZONE)


def parse_datetime(value: Any) -> datetime:
    if isinstance(value, datetime):
        parsed = value
    else:
        text = str(value or "")
        if not text:
            raise ValueError("missing datetime")
        parsed = datetime.fromisoformat(text)
    if parsed.tzinfo is None:
        parsed = parsed.replace(tzinfo=TIMEZONE)
    return parsed


def parse_concept(path: Path) -> tuple[dict[str, Any], str]:
    text = path.read_text(encoding="utf-8")
    match = re.match(r"^---\s*\n(.*?)\n---\s*\n?", text, re.DOTALL)
    if not match:
        raise ValueError(f"missing YAML frontmatter: {path}")
    data = yaml.safe_load(match.group(1)) or {}
    if not isinstance(data, dict):
        raise ValueError(f"frontmatter must be a mapping: {path}")
    return data, text[match.end() :]


def write_concept(path: Path, frontmatter: dict[str, Any], body: str) -> None:
    rendered = yaml.safe_dump(
        frontmatter,
        allow_unicode=True,
        sort_keys=False,
        default_flow_style=False,
    ).rstrip()
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(f"---\n{rendered}\n---\n\n{body.lstrip()}", encoding="utf-8")


def _reference_target(raw: str) -> str:
    value = raw.strip()
    if value.startswith("<") and ">" in value:
        return value[1 : value.index(">")]
    return value.split(maxsplit=1)[0] if value else ""


def validate_wiki(wiki_root: Path) -> list[str]:
    """Check the page structure required to generate LifeKernel navigation.

    Canonical OKF conformance belongs to ``okf-retrieval sync``. Keeping this
    preflight deliberately narrow prevents the continuity layer from growing a
    second, drifting implementation of the OKF specification.
    """

    errors: list[str] = []
    for path in sorted(wiki_root.rglob("*.md")):
        if path.name in RESERVED_MARKDOWN:
            continue
        try:
            data, body = parse_concept(path)
        except (OSError, ValueError, yaml.YAMLError) as exc:
            errors.append(str(exc))
            continue
        concept_type = data.get("type")
        if not isinstance(concept_type, str) or not concept_type.strip():
            errors.append(f"type must be a non-empty string: {path}")
    return errors


def _marker_region(
    text: str,
    path: Path,
    *,
    allow_legacy: bool,
) -> tuple[int, int, str, str, str]:
    standard_counts = (text.count(MARKER_START), text.count(MARKER_END))
    legacy_counts = (text.count(LEGACY_MARKER_START), text.count(LEGACY_MARKER_END))
    if any(legacy_counts) and any(standard_counts):
        raise ValueError(f"standard and legacy recent memory markers coexist: {path}")
    if standard_counts == (1, 1):
        start_marker, end_marker = MARKER_START, MARKER_END
    elif allow_legacy and legacy_counts == (1, 1):
        start_marker, end_marker = LEGACY_MARKER_START, LEGACY_MARKER_END
    elif standard_counts == (0, 0) and legacy_counts == (0, 0):
        raise ValueError(f"recent memory markers are missing: {path}")
    else:
        raise ValueError(f"recent memory markers must form exactly one pair: {path}")
    start = text.index(start_marker)
    end_start = text.index(end_marker)
    if end_start < start:
        raise ValueError(f"recent memory markers are out of order: {path}")
    end = end_start + len(end_marker)
    return start, end, text[start:end], start_marker, end_marker


def _wiki_relative_from_link(link: str, project_root: Path) -> str:
    target = _reference_target(link)
    parsed = urlsplit(target)
    if parsed.scheme or parsed.netloc or not parsed.path:
        raise ValueError(f"recent memory route must be a local Wiki Markdown path: {link!r}")
    candidate = Path(unquote(parsed.path))
    if candidate.is_absolute() or ".." in candidate.parts:
        raise ValueError(f"recent memory route must be project-relative: {link!r}")
    parts = candidate.parts
    if not parts or parts[0] != "wiki" or candidate.suffix != ".md":
        raise ValueError(f"recent memory route must point to wiki/*.md: {link!r}")
    wiki_relative = Path(*parts[1:])
    if not wiki_relative.parts or wiki_relative.name in RESERVED_MARKDOWN:
        raise ValueError(f"recent memory route must point to an OKF page: {link!r}")
    resolved = (project_root / "wiki" / wiki_relative).resolve()
    if not resolved.is_relative_to((project_root / "wiki").resolve()):
        raise ValueError(f"recent memory route escapes the Wiki root: {link!r}")
    return wiki_relative.as_posix()


def _parse_canonical_cache(content: str, project_root: Path) -> list[CacheEntry] | None:
    lines = [line for line in content.splitlines() if line.strip()]
    if lines == [EMPTY_RECENT] or not lines:
        return []
    entries: list[CacheEntry] = []
    for line in lines:
        match = CACHE_LINE_RE.fullmatch(line)
        if not match:
            return None
        entries.append(
            CacheEntry(
                _wiki_relative_from_link(match.group("link"), project_root),
                match.group("fixed") is not None,
            )
        )
    return entries


def _parse_legacy_cache(content: str, project_root: Path) -> list[CacheEntry]:
    entries: list[CacheEntry] = []
    sections = re.split(r"(?=^### )", content, flags=re.MULTILINE)
    for section in sections:
        route = LEGACY_ROUTE_RE.search(section)
        if route:
            entries.append(
                CacheEntry(
                    _wiki_relative_from_link(route.group("link"), project_root),
                    "，保护" in section or "；保护" in section or "; protected" in section,
                )
            )
    if entries:
        return entries
    raise ValueError("recent memory cache has an unsupported format")


def parse_recent(
    text: str,
    project_root: Path,
    agents_path: Path,
    *,
    allow_legacy: bool,
) -> tuple[list[CacheEntry], str]:
    _, _, region, start_marker, end_marker = _marker_region(
        text,
        agents_path,
        allow_legacy=allow_legacy,
    )
    content = region[len(start_marker) : -len(end_marker)].strip("\n")
    entries = _parse_canonical_cache(content, project_root)
    if entries is None:
        if not allow_legacy:
            raise ValueError("recent memory cache is not in canonical one-line format")
        entries = _parse_legacy_cache(content, project_root)
    return entries, region


def validate_cache_entries(entries: list[CacheEntry], project_root: Path) -> list[str]:
    errors: list[str] = []
    if len(entries) > MAX_ACTIVE:
        errors.append(f"recent memory cache exceeds capacity {MAX_ACTIVE}: {len(entries)}")
    fixed_count = sum(entry.fixed for entry in entries)
    if fixed_count > MAX_FIXED:
        errors.append(f"fixed recent memory routes exceed capacity {MAX_FIXED}: {fixed_count}")
    paths = [entry.wiki_path for entry in entries]
    if len(paths) != len(set(paths)):
        errors.append("recent memory cache contains duplicate Wiki routes")
    wiki_root = project_root / "wiki"
    for entry in entries:
        page = wiki_root / entry.wiki_path
        if not page.is_file():
            errors.append(f"recent memory route does not exist: {page}")
            continue
        try:
            data, _ = parse_concept(page)
        except (OSError, ValueError, yaml.YAMLError) as exc:
            errors.append(str(exc))
            continue
        for field in ("title", "description"):
            value = str(data.get(field, "")).strip()
            if not value:
                errors.append(f"recent memory page is missing {field}: {page}")
            elif "\n" in value or "\r" in value:
                errors.append(f"recent memory page {field} must fit on one line: {page}")
        title = str(data.get("title", ""))
        description = str(data.get("description", ""))
        if "]" in title:
            errors.append(f"recent memory page title contains unsupported ']': {page}")
        if FIXED_MARKER in description:
            errors.append(f"recent memory page description contains the fixed marker: {page}")
    return errors


def _render_cache_line(entry: CacheEntry, project_root: Path) -> str:
    page = project_root / "wiki" / entry.wiki_path
    data, _ = parse_concept(page)
    title = str(data.get("title", "")).strip()
    description = str(data.get("description", "")).strip()
    suffix = f" {FIXED_MARKER}" if entry.fixed else ""
    return f"- [{title}](wiki/{entry.wiki_path}) — {description}{suffix}"


def render_recent(entries: list[CacheEntry], project_root: Path) -> str:
    lines = [MARKER_START]
    if entries:
        lines.extend(_render_cache_line(entry, project_root) for entry in entries)
    else:
        lines.append(EMPTY_RECENT)
    lines.append(MARKER_END)
    return "\n".join(lines)


def render_replaced_recent(text: str, recent: str, agents_path: Path) -> str:
    start, end, _, _, _ = _marker_region(text, agents_path, allow_legacy=True)
    return text[:start] + recent + text[end:]


def normalize_touch_path(touch: str, project_root: Path) -> str:
    candidate = Path(touch)
    if candidate.is_absolute() or ".." in candidate.parts or candidate.suffix != ".md":
        raise ValueError(f"--touch must be a Wiki-root-relative Markdown path: {touch!r}")
    if not candidate.parts or candidate.name in RESERVED_MARKDOWN:
        raise ValueError(f"--touch must point to an OKF page: {touch!r}")
    wiki_root = (project_root / "wiki").resolve()
    resolved = (wiki_root / candidate).resolve()
    if not resolved.is_relative_to(wiki_root):
        raise ValueError(f"--touch escapes the Wiki root: {touch!r}")
    if not resolved.is_file():
        raise ValueError(f"--touch page does not exist: {resolved}")
    return candidate.as_posix()


def touch_cache(entries: list[CacheEntry], wiki_path: str) -> list[CacheEntry]:
    existing = next((entry for entry in entries if entry.wiki_path == wiki_path), None)
    updated = [entry for entry in entries if entry.wiki_path != wiki_path]
    updated.insert(0, existing or CacheEntry(wiki_path))
    while len(updated) > MAX_ACTIVE:
        victim = next((index for index in range(len(updated) - 1, -1, -1) if not updated[index].fixed), None)
        if victim is None:
            raise ValueError(f"cannot reduce recent memory cache to capacity {MAX_ACTIVE}")
        updated.pop(victim)
    return updated


def render_indexes(wiki_root: Path) -> dict[Path, str]:
    concept_paths = [
        path for path in wiki_root.rglob("*.md") if path.name not in RESERVED_MARKDOWN
    ]
    content_directories = {
        parent
        for path in concept_paths
        for parent in path.parents
        if parent == wiki_root or parent.is_relative_to(wiki_root)
    }
    indexed_directories = {
        path.parent for path in wiki_root.rglob("index.md") if path.parent != wiki_root / ".okf"
    }
    directories = {wiki_root} | content_directories | indexed_directories
    writes: dict[Path, str] = {}
    for directory in sorted(directories, key=lambda item: (len(item.parts), item.as_posix()), reverse=True):
        concepts = []
        for path in sorted(directory.glob("*.md")):
            if path.name in RESERVED_MARKDOWN:
                continue
            data, _ = parse_concept(path)
            concepts.append(
                (
                    path.name,
                    str(data.get("title") or path.stem),
                    str(data.get("description") or ""),
                )
            )
        children = [
            child
            for child in sorted(directory.iterdir())
            if child.is_dir() and child in content_directories
        ]
        index_path = directory / "index.md"
        if directory == wiki_root:
            lines = ["---", 'okf_version: "0.2"', "---", "", "# LifeKernel LLM Wiki", ""]
        else:
            lines = [f"# {directory.name}", ""]
        if children:
            lines.extend(["## 目录", ""])
            for child in children:
                lines.append(f"* [{child.name}]({child.name}/)")
            lines.append("")
        if concepts:
            lines.extend(["## 文档", ""])
            for filename, title, description in concepts:
                suffix = f" - {description}" if description else ""
                lines.append(f"* [{title}]({filename}){suffix}")
            lines.append("")
        writes[index_path] = "\n".join(lines).rstrip() + "\n"
    return writes


def render_log_entry(text: str, message: str, at: datetime) -> str:
    if not message:
        return text
    heading = f"## {at.date().isoformat()}"
    entry = f"* **Update**: {message}"
    if heading in text:
        before, after = text.split(heading, 1)
        text = before + heading + "\n" + entry + after
    else:
        first, _, rest = text.partition("\n")
        text = first + "\n\n" + heading + "\n" + entry + "\n\n" + rest.lstrip()
    return text.rstrip() + "\n"


def atomic_write_text(path: Path, text: str, mode: int | None = None) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    descriptor, temporary_name = tempfile.mkstemp(prefix=f".{path.name}.", dir=path.parent)
    temporary_path = Path(temporary_name)
    try:
        with os.fdopen(descriptor, "wb") as handle:
            handle.write(text.encode("utf-8"))
            handle.flush()
            os.fsync(handle.fileno())
        target_mode = mode
        if target_mode is None:
            target_mode = path.stat().st_mode & 0o7777 if path.exists() else 0o644
        os.chmod(temporary_path, target_mode)
        os.replace(temporary_path, path)
    except BaseException:
        temporary_path.unlink(missing_ok=True)
        raise


def capture_files(paths: set[Path]) -> dict[Path, FileSnapshot | None]:
    snapshots: dict[Path, FileSnapshot | None] = {}
    for path in paths:
        if path.exists():
            snapshots[path] = FileSnapshot(path.read_bytes(), path.stat().st_mode & 0o7777)
        else:
            snapshots[path] = None
    return snapshots


def restore_files(snapshots: dict[Path, FileSnapshot | None]) -> list[str]:
    errors: list[str] = []
    for path in sorted(snapshots):
        snapshot = snapshots[path]
        try:
            if snapshot is None:
                path.unlink(missing_ok=True)
            else:
                atomic_write_text(path, snapshot.content.decode("utf-8"), snapshot.mode)
        except (OSError, UnicodeError) as exc:
            errors.append(f"{path}: {exc}")
    return errors


def apply_plan(plan: MaintenancePlan) -> None:
    if plan.preconditions:
        current = capture_files(set(plan.preconditions))
        changed = [path for path, expected in plan.preconditions.items() if current[path] != expected]
        if changed:
            labels = ", ".join(str(path) for path in sorted(changed))
            raise RuntimeError(f"maintenance inputs changed after planning: {labels}")
    snapshots = capture_files(set(plan.writes))
    try:
        for path, content in sorted(plan.writes.items()):
            atomic_write_text(path, content)
    except BaseException as exc:
        rollback_errors = restore_files(snapshots)
        if rollback_errors:
            details = "; ".join(rollback_errors)
            raise RuntimeError(f"maintenance failed ({exc}); rollback incomplete: {details}") from exc
        raise


def _load_and_validate_cache(
    project_root: Path,
    *,
    allow_legacy: bool,
    drop: list[str] | None = None,
) -> tuple[Path, str, list[CacheEntry], str]:
    agents_path = project_root / "AGENTS.md"
    agents_text = agents_path.read_text(encoding="utf-8")
    entries, region = parse_recent(
        agents_text,
        project_root,
        agents_path,
        allow_legacy=allow_legacy,
    )
    for path in drop or []:
        if Path(path).is_absolute() or ".." in Path(path).parts:
            raise ValueError(f"--drop must be a Wiki-root-relative Markdown path: {path!r}")
        wiki_path = _wiki_relative_from_link(f"wiki/{path}", project_root)
        entries = [entry for entry in entries if entry.wiki_path != wiki_path]
    errors = validate_cache_entries(entries, project_root)
    if errors:
        raise ValueError("\n".join(errors))
    return agents_path, agents_text, entries, region


def _plan(
    project_root: Path,
    at: datetime,
    note: str,
    touch: str | None,
    drop: list[str] | None = None,
) -> MaintenancePlan:
    wiki_root = project_root / "wiki"
    errors = validate_wiki(wiki_root)
    if errors:
        raise ValueError("\n".join(errors))
    agents_path, agents_text, entries, _ = _load_and_validate_cache(
        project_root,
        allow_legacy=True,
        drop=drop,
    )
    if touch is not None:
        entries = touch_cache(entries, normalize_touch_path(touch, project_root))
        cache_errors = validate_cache_entries(entries, project_root)
        if cache_errors:
            raise ValueError("\n".join(cache_errors))
    writes = render_indexes(wiki_root)
    writes[agents_path] = render_replaced_recent(
        agents_text,
        render_recent(entries, project_root),
        agents_path,
    )
    if note:
        log_path = wiki_root / "log.md"
        old_log = (
            log_path.read_text(encoding="utf-8")
            if log_path.exists()
            else "# LifeKernel Wiki Update Log\n"
        )
        writes[log_path] = render_log_entry(old_log, note, at)
    observed_paths = {agents_path, *wiki_root.rglob("*.md"), *writes}
    return MaintenancePlan(writes=writes, preconditions=capture_files(observed_paths))


def plan_rebuild(project_root: Path) -> MaintenancePlan:
    return _plan(project_root, now_local(), "", None)


def plan_maintenance(
    project_root: Path,
    at: datetime,
    note: str,
    touch: str | None = None,
    drop: list[str] | None = None,
) -> MaintenancePlan:
    return _plan(project_root, at, note, touch, drop)


def maintain(
    project_root: Path,
    at: datetime,
    note: str,
    touch: str | None = None,
    drop: list[str] | None = None,
) -> list[Path]:
    plan = plan_maintenance(project_root, at, note, touch, drop)
    apply_plan(plan)
    return []


def check_state(project_root: Path) -> list[str]:
    wiki_root = project_root / "wiki"
    agents_path = project_root / "AGENTS.md"
    errors = validate_wiki(wiki_root)
    if not agents_path.exists():
        errors.append(f"missing {agents_path}")
    else:
        text = agents_path.read_text(encoding="utf-8")
        if LEGACY_MARKER_START in text or LEGACY_MARKER_END in text:
            errors.append("AGENTS.md contains legacy recent memory markers")
        try:
            entries, region = parse_recent(
                text,
                project_root,
                agents_path,
                allow_legacy=False,
            )
            cache_errors = validate_cache_entries(entries, project_root)
            errors.extend(cache_errors)
            if not cache_errors:
                try:
                    expected = render_recent(entries, project_root)
                    if region != expected:
                        errors.append('AGENTS.md "最近" is not synchronized')
                except (OSError, ValueError, yaml.YAMLError) as exc:
                    errors.append(str(exc))
        except (OSError, ValueError, yaml.YAMLError) as exc:
            errors.append(str(exc))
    try:
        index_writes = render_indexes(wiki_root)
    except (OSError, ValueError, yaml.YAMLError) as exc:
        errors.append(str(exc))
    else:
        for path, expected in sorted(index_writes.items()):
            if not path.exists() or path.read_text(encoding="utf-8") != expected:
                errors.append(f"Wiki index is not synchronized: {path}")
    return errors


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("command", choices=("maintain", "check", "rebuild"))
    parser.add_argument("--project-root", default=".")
    parser.add_argument("--at", help="Override current ISO 8601 datetime for deterministic runs")
    parser.add_argument("--note", default="", help="Optional Wiki log entry for a meaningful update")
    parser.add_argument(
        "--touch",
        help="Wiki-root-relative Markdown page to move to the top of the recent-memory cache",
    )
    parser.add_argument(
        "--drop",
        action="append",
        help="Remove a Wiki-root-relative route from the recent index without deleting its page; repeatable",
    )
    return parser.parse_args()


def main() -> int:
    args = parse_args()
    project_root = Path(args.project_root).resolve()
    at = parse_datetime(args.at) if args.at else now_local()
    try:
        if args.command == "maintain":
            deleted = maintain(project_root, at, args.note, args.touch, args.drop)
            print(f"recent memory maintained; deleted={len(deleted)}")
        elif args.command == "rebuild":
            if args.touch or args.drop:
                raise ValueError("--touch and --drop are only valid with the maintain command")
            apply_plan(plan_rebuild(project_root))
            print('Wiki indexes and AGENTS.md "最近" rebuilt')
        else:
            if args.touch or args.drop:
                raise ValueError("--touch and --drop are only valid with the maintain command")
            errors = check_state(project_root)
            if errors:
                for error in errors:
                    print(f"ERROR: {error}")
                return 1
            print("continuity check passed")
    except (OSError, RuntimeError, ValueError, yaml.YAMLError) as exc:
        print(f"ERROR: {exc}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
