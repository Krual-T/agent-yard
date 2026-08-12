#!/usr/bin/env python3
"""Maintain LifeKernel's bounded recent memory and OKF Wiki."""

from __future__ import annotations

import argparse
import re
import sys
from dataclasses import dataclass
from datetime import datetime
from pathlib import Path
from typing import Any
from zoneinfo import ZoneInfo

import yaml


TIMEZONE = ZoneInfo("Asia/Shanghai")
HANDOFF_TYPE = "Continuity Handoff"
MAX_ACTIVE = 5
MAX_PROTECTED = 2
MARKER_START = "<!-- memory-recent:start -->"
MARKER_END = "<!-- memory-recent:end -->"
LEGACY_MARKER_START = "<!-- continuity-cards:start -->"
LEGACY_MARKER_END = "<!-- continuity-cards:end -->"
RESERVED_MARKDOWN = {"index.md", "log.md"}
VALID_STATES = {"active", "waiting", "paused", "completed", "archived"}
VALID_VALUES = {"low", "medium", "high"}
STATE_EVICTION_ORDER = {"completed": 0, "paused": 1, "waiting": 2, "active": 3}
VALUE_EVICTION_ORDER = {"low": 0, "medium": 1, "high": 2}
REQUIRED_HEADINGS = (
    "## 前因",
    "## 用户意图",
    "## 关键演进",
    "## 已确认决定",
    "## 当前状态",
    "## 未决事项",
    "## 下一步",
    "## 深入资料",
)
FOOTNOTE_RE = re.compile(r"\[\^[^\]\n]+\]")
FENCED_CODE_RE = re.compile(r"```.*?```|~~~.*?~~~", re.DOTALL)
INLINE_CODE_RE = re.compile(r"`[^`\n]*`")


@dataclass
class Handoff:
    path: Path
    frontmatter: dict[str, Any]
    body: str

    @property
    def continuity(self) -> dict[str, Any]:
        value = self.frontmatter.get("x-lifekernel-continuity")
        return value if isinstance(value, dict) else {}

    @property
    def thread_key(self) -> str:
        return str(self.continuity.get("thread_key", ""))

    @property
    def state(self) -> str:
        return str(self.continuity.get("state", ""))

    @property
    def protected(self) -> bool:
        return self.continuity.get("protected") is True

    @property
    def last_engaged_at(self) -> datetime:
        return parse_datetime(self.continuity.get("last_engaged_at"))

    @property
    def continuity_value(self) -> str:
        value = self.continuity.get("value")
        return str(value.get("continuity", "")) if isinstance(value, dict) else ""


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


def markdown_without_code(text: str) -> str:
    return INLINE_CODE_RE.sub("", FENCED_CODE_RE.sub("", text))


def write_concept(path: Path, frontmatter: dict[str, Any], body: str) -> None:
    rendered = yaml.safe_dump(
        frontmatter,
        allow_unicode=True,
        sort_keys=False,
        default_flow_style=False,
    ).rstrip()
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(f"---\n{rendered}\n---\n\n{body.lstrip()}", encoding="utf-8")


def load_handoffs(active_root: Path) -> list[Handoff]:
    result = []
    for path in sorted(active_root.glob("*.md")):
        if path.name in RESERVED_MARKDOWN:
            continue
        frontmatter, body = parse_concept(path)
        result.append(Handoff(path, frontmatter, body))
    return result


def validate_handoff(handoff: Handoff, *, archived: bool = False) -> list[str]:
    errors: list[str] = []
    data = handoff.frontmatter
    continuity = handoff.continuity
    label = str(handoff.path)

    if data.get("type") != HANDOFF_TYPE:
        errors.append(f"handoff type must be {HANDOFF_TYPE!r}: {label}")
    for key in ("title", "description"):
        if not str(data.get(key, "")).strip():
            errors.append(f"missing {key}: {label}")
    generated = data.get("generated")
    if not isinstance(generated, dict) or not generated.get("by") or not generated.get("at"):
        errors.append(f"generated requires by and at: {label}")
    if not continuity:
        errors.append(f"missing x-lifekernel-continuity: {label}")
        return errors
    if not handoff.thread_key:
        errors.append(f"missing thread_key: {label}")
    if handoff.state not in VALID_STATES:
        errors.append(f"invalid state {handoff.state!r}: {label}")
    if archived and handoff.state != "archived":
        errors.append(f"archived handoff must have state 'archived': {label}")
    if not archived and handoff.state == "archived":
        errors.append(f"active directory cannot contain archived handoff: {label}")
    if not isinstance(continuity.get("protected"), bool):
        errors.append(f"protected must be boolean: {label}")
    try:
        handoff.last_engaged_at
    except ValueError as exc:
        errors.append(f"invalid last_engaged_at ({exc}): {label}")

    value = continuity.get("value")
    if not isinstance(value, dict):
        errors.append(f"value must be a mapping: {label}")
    else:
        for key in ("continuity", "durable"):
            if value.get(key) not in VALID_VALUES:
                errors.append(f"value.{key} must be low, medium, or high: {label}")
        if not str(value.get("rationale", "")).strip():
            errors.append(f"value.rationale is required: {label}")

    card = continuity.get("card")
    if not isinstance(card, dict):
        errors.append(f"card must be a mapping: {label}")
    else:
        for key in ("current", "decision", "next"):
            if not str(card.get(key, "")).strip():
                errors.append(f"card.{key} is required: {label}")

    for heading in REQUIRED_HEADINGS:
        if heading not in handoff.body:
            errors.append(f"missing handoff section {heading!r}: {label}")
    return errors


def validate_wiki(wiki_root: Path) -> list[str]:
    errors: list[str] = []
    for path in sorted(wiki_root.rglob("*.md")):
        if path.name in RESERVED_MARKDOWN:
            continue
        try:
            data, body = parse_concept(path)
        except ValueError as exc:
            errors.append(str(exc))
            continue
        if not str(data.get("type", "")).strip():
            errors.append(f"missing type: {path}")
        status = data.get("status", "stable")
        if status not in {"draft", "stable", "deprecated"}:
            errors.append(f"invalid status {status!r}: {path}")
        generated = data.get("generated")
        if generated is not None and (
            not isinstance(generated, dict) or not generated.get("by") or not generated.get("at")
        ):
            errors.append(f"generated requires by and at: {path}")
        sources = data.get("sources", [])
        if sources and not isinstance(sources, list):
            errors.append(f"sources must be a list: {path}")
        elif isinstance(sources, list):
            for source in sources:
                if not isinstance(source, dict) or not source.get("resource"):
                    errors.append(f"source requires resource: {path}")
        if FOOTNOTE_RE.search(markdown_without_code(body)):
            errors.append(f"unsupported Markdown footnote syntax: {path}")
    return errors


def eviction_key(handoff: Handoff) -> tuple[int, int, datetime, str]:
    return (
        STATE_EVICTION_ORDER.get(handoff.state, 4),
        VALUE_EVICTION_ORDER.get(handoff.continuity_value, 3),
        handoff.last_engaged_at,
        handoff.thread_key,
    )


def archive_handoff(handoff: Handoff, archive_root: Path, archived_at: datetime) -> Path:
    continuity = handoff.continuity
    continuity["state"] = "archived"
    continuity["protected"] = False
    continuity["archived_at"] = archived_at.isoformat()
    continuity["eviction_reason"] = "working-set-capacity"
    destination = archive_root / f"{archived_at:%Y}" / f"{archived_at:%m}" / handoff.path.name
    if destination.exists():
        raise ValueError(f"archive destination already exists: {destination}")
    write_concept(destination, handoff.frontmatter, handoff.body)
    handoff.path.unlink()
    return destination


def render_recent(handoffs: list[Handoff], project_root: Path) -> str:
    lines = [MARKER_START]
    if not handoffs:
        lines.append("_最近没有需要延续的主题。_")
    for handoff in sorted(handoffs, key=lambda item: item.last_engaged_at, reverse=True):
        continuity = handoff.continuity
        card = continuity["card"]
        relative = handoff.path.relative_to(project_root).as_posix()
        protected = "，保护" if handoff.protected else ""
        lines.extend(
            [
                "",
                f"### {handoff.frontmatter['title']}",
                f"- 主题：`{handoff.thread_key}`；状态：`{handoff.state}`{protected}；最近有效参与：`{handoff.last_engaged_at.date().isoformat()}`",
                f"- 最近：{card['current']}",
                f"- 已经确定：{card['decision']}",
                f"- 接下来：{card['next']}",
                f"- 相关记忆：[`{relative}`]({relative})",
            ]
        )
    lines.extend(["", MARKER_END])
    return "\n".join(lines)


def replace_recent(agents_path: Path, recent: str) -> None:
    text = agents_path.read_text(encoding="utf-8")
    marker_pairs = (
        (MARKER_START, MARKER_END),
        (LEGACY_MARKER_START, LEGACY_MARKER_END),
    )
    for start, end in marker_pairs:
        pattern = re.compile(re.escape(start) + r".*?" + re.escape(end), re.DOTALL)
        if pattern.search(text):
            agents_path.write_text(pattern.sub(recent, text), encoding="utf-8")
            return
    raise ValueError(f"recent memory markers are missing: {agents_path}")


def directory_has_content(path: Path) -> bool:
    return any(item.name not in RESERVED_MARKDOWN for item in path.rglob("*.md"))


def rebuild_indexes(wiki_root: Path) -> None:
    directories = {wiki_root}
    directories.update(path for path in wiki_root.rglob("*") if path.is_dir())
    for directory in sorted(directories, key=lambda item: len(item.parts), reverse=True):
        concepts = []
        for path in sorted(directory.glob("*.md")):
            if path.name in RESERVED_MARKDOWN:
                continue
            data, _ = parse_concept(path)
            concepts.append((path.name, str(data.get("title") or path.stem), str(data.get("description") or "")))
        children = [child for child in sorted(directory.iterdir()) if child.is_dir() and directory_has_content(child)]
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
        (directory / "index.md").write_text("\n".join(lines).rstrip() + "\n", encoding="utf-8")


def add_log_entry(wiki_root: Path, message: str, at: datetime) -> None:
    if not message:
        return
    log_path = wiki_root / "log.md"
    heading = f"## {at.date().isoformat()}"
    entry = f"* **Update**: {message}"
    text = log_path.read_text(encoding="utf-8") if log_path.exists() else "# LifeKernel Wiki Update Log\n"
    if heading in text:
        before, after = text.split(heading, 1)
        text = before + heading + "\n" + entry + after
    else:
        first, _, rest = text.partition("\n")
        text = first + "\n\n" + heading + "\n" + entry + "\n\n" + rest.lstrip()
    log_path.write_text(text.rstrip() + "\n", encoding="utf-8")


def expected_recent(active: list[Handoff], project_root: Path) -> str:
    return render_recent(active, project_root)


def check_state(project_root: Path) -> list[str]:
    wiki_root = project_root / "wiki"
    active_root = wiki_root / "continuity" / "handoffs" / "active"
    archive_root = wiki_root / "continuity" / "handoffs" / "archive"
    agents_path = project_root / "AGENTS.md"
    errors = validate_wiki(wiki_root)
    active = load_handoffs(active_root)
    archived = []
    for path in sorted(archive_root.rglob("*.md")):
        if path.name in RESERVED_MARKDOWN:
            continue
        data, body = parse_concept(path)
        archived.append(Handoff(path, data, body))
    for handoff in active:
        errors.extend(validate_handoff(handoff))
    for handoff in archived:
        errors.extend(validate_handoff(handoff, archived=True))
    keys = [handoff.thread_key for handoff in active]
    if len(keys) != len(set(keys)):
        errors.append("active handoffs contain duplicate thread_key values")
    if len(active) > MAX_ACTIVE:
        errors.append(f"active handoffs exceed capacity {MAX_ACTIVE}: {len(active)}")
    protected = sum(handoff.protected for handoff in active)
    if protected > MAX_PROTECTED:
        errors.append(f"protected handoffs exceed capacity {MAX_PROTECTED}: {protected}")
    if agents_path.exists():
        text = agents_path.read_text(encoding="utf-8")
        recent = expected_recent(active, project_root)
        if recent not in text:
            errors.append('AGENTS.md "最近" is not synchronized')
    else:
        errors.append(f"missing {agents_path}")
    return errors


def maintain(project_root: Path, at: datetime, note: str) -> list[Path]:
    wiki_root = project_root / "wiki"
    active_root = wiki_root / "continuity" / "handoffs" / "active"
    archive_root = wiki_root / "continuity" / "handoffs" / "archive"
    agents_path = project_root / "AGENTS.md"
    active = load_handoffs(active_root)
    errors: list[str] = []
    for handoff in active:
        errors.extend(validate_handoff(handoff))
    keys = [handoff.thread_key for handoff in active]
    if len(keys) != len(set(keys)):
        errors.append("active handoffs contain duplicate thread_key values; update the existing file instead")
    protected = sum(handoff.protected for handoff in active)
    if protected > MAX_PROTECTED:
        errors.append(f"protected handoffs exceed capacity {MAX_PROTECTED}: {protected}")
    if errors:
        raise ValueError("\n".join(errors))

    archived_paths = []
    while len(active) > MAX_ACTIVE:
        candidates = [handoff for handoff in active if not handoff.protected]
        if not candidates:
            raise ValueError("no evictable handoff remains")
        victim = min(candidates, key=eviction_key)
        archived_paths.append(archive_handoff(victim, archive_root, at))
        active.remove(victim)

    rebuild_indexes(wiki_root)
    log_parts = []
    if note:
        log_parts.append(note.rstrip("."))
    if archived_paths:
        archived_names = ", ".join(path.stem for path in archived_paths)
        log_parts.append(f"Archived continuity handoff(s): {archived_names}")
    add_log_entry(wiki_root, "; ".join(log_parts) + ("." if log_parts else ""), at)
    replace_recent(agents_path, expected_recent(active, project_root))
    return archived_paths


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("command", choices=("maintain", "check", "rebuild"))
    parser.add_argument("--project-root", default=".")
    parser.add_argument("--at", help="Override current ISO 8601 datetime for deterministic runs")
    parser.add_argument("--note", default="", help="Optional Wiki log entry for a meaningful update")
    return parser.parse_args()


def main() -> int:
    args = parse_args()
    project_root = Path(args.project_root).resolve()
    at = parse_datetime(args.at) if args.at else now_local()
    try:
        if args.command == "maintain":
            archived = maintain(project_root, at, args.note)
            print(f"recent memory maintained; archived={len(archived)}")
        elif args.command == "rebuild":
            wiki_root = project_root / "wiki"
            active = load_handoffs(wiki_root / "continuity" / "handoffs" / "active")
            rebuild_indexes(wiki_root)
            replace_recent(project_root / "AGENTS.md", expected_recent(active, project_root))
            print('Wiki indexes and AGENTS.md "最近" rebuilt')
        else:
            errors = check_state(project_root)
            if errors:
                for error in errors:
                    print(f"ERROR: {error}")
                return 1
            print("continuity check passed")
    except (OSError, ValueError, yaml.YAMLError) as exc:
        print(f"ERROR: {exc}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
