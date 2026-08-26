#!/usr/bin/env python3
"""Maintain LifeKernel's bounded recent memory and OKF Wiki."""

from __future__ import annotations

import argparse
import os
import re
import sys
import tempfile
from dataclasses import dataclass
from datetime import date, datetime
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
VALID_STATES = {"active", "waiting", "paused", "completed"}
VALID_VALUES = {"low", "medium", "high"}
VALID_PROMOTION_STATES = {"pending", "resolved"}
VALID_TEMPORAL_KINDS = {"enduring", "current", "interval", "mixed"}
TEMPORAL_FIELDS = {"kind", "valid_from", "valid_until", "current_as_of"}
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

    @property
    def promotion_status(self) -> str:
        promotion = self.continuity.get("promotion")
        return str(promotion.get("status", "")) if isinstance(promotion, dict) else ""


@dataclass(frozen=True)
class FileSnapshot:
    content: bytes
    mode: int


@dataclass
class MaintenancePlan:
    writes: dict[Path, str]
    deletes: set[Path]
    deleted_handoffs: list[Path]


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


def parse_date(value: Any) -> date:
    if isinstance(value, datetime):
        raise ValueError("datetime is not a YYYY-MM-DD date")
    if isinstance(value, date):
        return value
    text = str(value or "")
    if not text:
        raise ValueError("missing date")
    parsed = date.fromisoformat(text)
    if parsed.isoformat() != text:
        raise ValueError("date must use YYYY-MM-DD")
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


def validate_promotion(handoff: Handoff, wiki_root: Path) -> list[str]:
    errors: list[str] = []
    promotion = handoff.continuity.get("promotion")
    label = str(handoff.path)
    if not isinstance(promotion, dict):
        return [f"promotion must be a mapping: {label}"]

    status = promotion.get("status")
    if status not in VALID_PROMOTION_STATES:
        errors.append(f"promotion.status must be pending or resolved: {label}")
    targets = promotion.get("targets")
    if not isinstance(targets, list):
        errors.append(f"promotion.targets must be a list: {label}")
        targets = []
    if not str(promotion.get("rationale", "")).strip():
        errors.append(f"promotion.rationale is required: {label}")

    normalized_targets: list[str] = []
    wiki_resolved = wiki_root.resolve()
    for target in targets:
        if not isinstance(target, str) or not target.strip():
            errors.append(f"promotion.targets entries must be non-empty strings: {label}")
            continue
        target_path = Path(target)
        if target_path.is_absolute() or ".." in target_path.parts:
            errors.append(f"promotion target must be relative to the Wiki root: {target!r}: {label}")
            continue
        if target_path.suffix != ".md" or not target_path.parts:
            errors.append(f"promotion target must be a Markdown document: {target!r}: {label}")
            continue
        if target_path.name in RESERVED_MARKDOWN:
            errors.append(f"promotion target must not be a generated Wiki file: {target!r}: {label}")
            continue
        if target_path.parts[0] == "continuity":
            errors.append(f"promotion target must be formal Wiki knowledge, not continuity: {target!r}: {label}")
            continue
        resolved = (wiki_root / target_path).resolve()
        if not resolved.is_relative_to(wiki_resolved):
            errors.append(f"promotion target escapes the Wiki root: {target!r}: {label}")
            continue
        normalized = target_path.as_posix()
        normalized_targets.append(normalized)
        if status == "resolved" and not resolved.is_file():
            errors.append(f"resolved promotion target does not exist: {target!r}: {label}")
    if len(normalized_targets) != len(set(normalized_targets)):
        errors.append(f"promotion.targets contains duplicates: {label}")
    return errors


def validate_temporal(data: dict[str, Any], path: Path) -> list[str]:
    errors: list[str] = []
    extension = data.get("x-lifekernel")
    if extension is None:
        return errors
    if not isinstance(extension, dict):
        return [f"x-lifekernel must be a mapping: {path}"]
    temporal = extension.get("temporal")
    if temporal is None:
        return errors
    if not isinstance(temporal, dict):
        return [f"x-lifekernel.temporal must be a mapping: {path}"]

    unknown = sorted(set(temporal) - TEMPORAL_FIELDS)
    if unknown:
        errors.append(f"unsupported x-lifekernel.temporal field(s) {', '.join(unknown)}: {path}")
    kind = temporal.get("kind")
    if kind not in VALID_TEMPORAL_KINDS:
        errors.append(
            f"x-lifekernel.temporal.kind must be enduring, current, interval, or mixed: {path}"
        )

    dates: dict[str, date] = {}
    for field in ("valid_from", "valid_until", "current_as_of"):
        if field not in temporal:
            continue
        try:
            dates[field] = parse_date(temporal[field])
        except (TypeError, ValueError) as exc:
            errors.append(f"x-lifekernel.temporal.{field} is invalid ({exc}): {path}")

    if kind in {"current", "mixed"} and "current_as_of" not in temporal:
        errors.append(f"x-lifekernel.temporal.current_as_of is required for {kind}: {path}")
    if kind == "interval":
        for field in ("valid_from", "valid_until"):
            if field not in temporal:
                errors.append(f"x-lifekernel.temporal.{field} is required for interval: {path}")

    valid_from = dates.get("valid_from")
    valid_until = dates.get("valid_until")
    current_as_of = dates.get("current_as_of")
    if valid_from and valid_until and valid_until < valid_from:
        errors.append(f"x-lifekernel.temporal.valid_until precedes valid_from: {path}")
    if (
        valid_from
        and valid_until
        and current_as_of
        and not valid_from <= current_as_of <= valid_until
    ):
        errors.append(f"x-lifekernel.temporal.current_as_of is outside the validity interval: {path}")
    return errors


def validate_handoff(handoff: Handoff, wiki_root: Path | None = None) -> list[str]:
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

    if wiki_root is not None:
        errors.extend(validate_promotion(handoff, wiki_root))
    elif not isinstance(continuity.get("promotion"), dict):
        errors.append(f"promotion must be a mapping: {label}")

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
        errors.extend(validate_temporal(data, path))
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


def render_replaced_recent(text: str, recent: str, agents_path: Path) -> str:
    marker_pairs = (
        (MARKER_START, MARKER_END),
        (LEGACY_MARKER_START, LEGACY_MARKER_END),
    )
    for start, end in marker_pairs:
        pattern = re.compile(re.escape(start) + r".*?" + re.escape(end), re.DOTALL)
        if pattern.search(text):
            return pattern.sub(recent, text)
    raise ValueError(f"recent memory markers are missing: {agents_path}")


def render_indexes(
    wiki_root: Path,
    excluded_paths: set[Path] | None = None,
) -> tuple[dict[Path, str], set[Path]]:
    excluded = {path.resolve() for path in (excluded_paths or set())}
    directories = {wiki_root}
    directories.update(path for path in wiki_root.rglob("*") if path.is_dir())
    concept_paths = [
        path
        for path in wiki_root.rglob("*.md")
        if path.name not in RESERVED_MARKDOWN and path.resolve() not in excluded
    ]
    content_directories = {
        parent
        for path in concept_paths
        for parent in path.parents
        if parent == wiki_root or parent.is_relative_to(wiki_root)
    }
    writes: dict[Path, str] = {}
    deletes: set[Path] = set()
    for directory in sorted(directories, key=lambda item: len(item.parts), reverse=True):
        concepts = []
        for path in sorted(directory.glob("*.md")):
            if path.name in RESERVED_MARKDOWN or path.resolve() in excluded:
                continue
            data, _ = parse_concept(path)
            concepts.append((path.name, str(data.get("title") or path.stem), str(data.get("description") or "")))
        children = [
            child
            for child in sorted(directory.iterdir())
            if child.is_dir() and child in content_directories
        ]
        index_path = directory / "index.md"
        if directory != wiki_root and not children and not concepts:
            if index_path.exists():
                deletes.add(index_path)
            continue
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
    return writes, deletes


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
    affected = set(plan.writes) | plan.deletes
    snapshots = capture_files(affected)
    try:
        for path, content in sorted(plan.writes.items()):
            atomic_write_text(path, content)
        for path in sorted(plan.deletes):
            path.unlink(missing_ok=True)
    except BaseException as exc:
        rollback_errors = restore_files(snapshots)
        if rollback_errors:
            details = "; ".join(rollback_errors)
            raise RuntimeError(f"maintenance failed ({exc}); rollback incomplete: {details}") from exc
        raise


def expected_recent(active: list[Handoff], project_root: Path) -> str:
    return render_recent(active, project_root)


def validate_active_handoffs(active: list[Handoff], wiki_root: Path) -> list[str]:
    errors: list[str] = []
    for handoff in active:
        errors.extend(validate_handoff(handoff, wiki_root))
    keys = [handoff.thread_key for handoff in active]
    if len(keys) != len(set(keys)):
        errors.append("active handoffs contain duplicate thread_key values; update the existing file instead")
    protected = sum(handoff.protected for handoff in active)
    if protected > MAX_PROTECTED:
        errors.append(f"protected handoffs exceed capacity {MAX_PROTECTED}: {protected}")
    return errors


def plan_evictions(active: list[Handoff]) -> tuple[list[Handoff], list[Handoff]]:
    survivors = list(active)
    victims: list[Handoff] = []
    while len(survivors) > MAX_ACTIVE:
        candidates = [
            handoff
            for handoff in survivors
            if not handoff.protected and handoff.promotion_status == "resolved"
        ]
        if not candidates:
            pending = sorted(
                handoff.thread_key for handoff in survivors if handoff.promotion_status == "pending"
            )
            protected = sorted(handoff.thread_key for handoff in survivors if handoff.protected)
            details = []
            if pending:
                details.append(f"pending promotion: {', '.join(pending)}")
            if protected:
                details.append(f"protected: {', '.join(protected)}")
            suffix = f" ({'; '.join(details)})" if details else ""
            raise ValueError(
                f"cannot reduce active handoffs to capacity {MAX_ACTIVE}; "
                f"need {len(survivors) - MAX_ACTIVE} more evictable handoff(s){suffix}"
            )
        victim = min(candidates, key=eviction_key)
        victims.append(victim)
        survivors.remove(victim)
    return survivors, victims


def plan_rebuild(project_root: Path) -> MaintenancePlan:
    wiki_root = project_root / "wiki"
    active_root = wiki_root / "continuity" / "handoffs" / "active"
    agents_path = project_root / "AGENTS.md"
    active = load_handoffs(active_root)
    errors = validate_wiki(wiki_root) + validate_active_handoffs(active, wiki_root)
    if errors:
        raise ValueError("\n".join(errors))
    index_writes, index_deletes = render_indexes(wiki_root)
    agents_text = agents_path.read_text(encoding="utf-8")
    recent_text = render_replaced_recent(
        agents_text,
        expected_recent(active, project_root),
        agents_path,
    )
    return MaintenancePlan(
        writes={**index_writes, agents_path: recent_text},
        deletes=index_deletes,
        deleted_handoffs=[],
    )


def check_state(project_root: Path) -> list[str]:
    wiki_root = project_root / "wiki"
    active_root = wiki_root / "continuity" / "handoffs" / "active"
    agents_path = project_root / "AGENTS.md"
    errors = validate_wiki(wiki_root)
    active = load_handoffs(active_root)
    errors.extend(validate_active_handoffs(active, wiki_root))
    if len(active) > MAX_ACTIVE:
        errors.append(f"active handoffs exceed capacity {MAX_ACTIVE}: {len(active)}")
    index_writes, index_deletes = render_indexes(wiki_root)
    for path, expected in sorted(index_writes.items()):
        if not path.exists() or path.read_text(encoding="utf-8") != expected:
            errors.append(f"Wiki index is not synchronized: {path}")
    for path in sorted(index_deletes):
        errors.append(f"empty Wiki directory retains a stale index: {path}")
    if agents_path.exists():
        text = agents_path.read_text(encoding="utf-8")
        recent = expected_recent(active, project_root)
        if recent not in text:
            errors.append('AGENTS.md "最近" is not synchronized')
    else:
        errors.append(f"missing {agents_path}")
    return errors


def plan_maintenance(project_root: Path, at: datetime, note: str) -> MaintenancePlan:
    wiki_root = project_root / "wiki"
    active_root = wiki_root / "continuity" / "handoffs" / "active"
    agents_path = project_root / "AGENTS.md"
    active = load_handoffs(active_root)
    errors = validate_wiki(wiki_root) + validate_active_handoffs(active, wiki_root)
    if errors:
        raise ValueError("\n".join(errors))

    survivors, victims = plan_evictions(active)
    deleted_paths = [handoff.path for handoff in victims]
    index_writes, index_deletes = render_indexes(wiki_root, set(deleted_paths))
    log_parts = []
    if note:
        log_parts.append(note.rstrip("."))
    if deleted_paths:
        deleted_names = ", ".join(path.stem for path in deleted_paths)
        log_parts.append(f"Deleted expired continuity handoff(s): {deleted_names}")
    writes = dict(index_writes)
    message = "; ".join(log_parts) + ("." if log_parts else "")
    if message:
        log_path = wiki_root / "log.md"
        old_log = (
            log_path.read_text(encoding="utf-8")
            if log_path.exists()
            else "# LifeKernel Wiki Update Log\n"
        )
        writes[log_path] = render_log_entry(old_log, message, at)
    agents_text = agents_path.read_text(encoding="utf-8")
    writes[agents_path] = render_replaced_recent(
        agents_text,
        expected_recent(survivors, project_root),
        agents_path,
    )
    return MaintenancePlan(
        writes=writes,
        deletes=index_deletes | set(deleted_paths),
        deleted_handoffs=deleted_paths,
    )


def maintain(project_root: Path, at: datetime, note: str) -> list[Path]:
    plan = plan_maintenance(project_root, at, note)
    apply_plan(plan)
    return plan.deleted_handoffs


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
            deleted = maintain(project_root, at, args.note)
            print(f"recent memory maintained; deleted={len(deleted)}")
        elif args.command == "rebuild":
            apply_plan(plan_rebuild(project_root))
            print('Wiki indexes and AGENTS.md "最近" rebuilt')
        else:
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
