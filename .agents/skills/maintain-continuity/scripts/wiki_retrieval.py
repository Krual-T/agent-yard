#!/usr/bin/env python3
"""Build and query LifeKernel's read-only derived Wiki retrieval index."""

from __future__ import annotations

import argparse
import fcntl
import json
import os
import re
import sqlite3
import sys
import tempfile
from dataclasses import dataclass
from datetime import date, datetime
from pathlib import Path
from typing import Any
from zoneinfo import ZoneInfo

import yaml

from continuity import parse_concept, validate_wiki


SCHEMA_VERSION = "1"
TIMEZONE = ZoneInfo("Asia/Shanghai")
RESERVED_MARKDOWN = {"index.md", "log.md"}
DEFAULT_L1_LIMIT = 2400
SECTION_EXCERPT_LIMIT = 260
LATIN_RE = re.compile(r"[a-z0-9][a-z0-9._+:/-]*", re.IGNORECASE)
CJK_RE = re.compile(r"[\u3400-\u4dbf\u4e00-\u9fff]+")
HEADING_RE = re.compile(r"^(#{1,6})\s+(.+?)\s*$")
MARKDOWN_LINK_RE = re.compile(r"\[([^\]]+)\]\([^\)]+\)")
CODE_FENCE_RE = re.compile(r"```.*?```|~~~.*?~~~", re.DOTALL)
INLINE_CODE_RE = re.compile(r"`([^`]*)`")
WHITESPACE_RE = re.compile(r"\s+")
QUERY_STOP_TOKENS = {"那个", "什么", "怎么"}
QUERY_EXPANSIONS: dict[str, tuple[str, ...]] = {
    "提示词": ("prompt", "prompts"),
}


ROUTE_ALIASES: dict[str, tuple[str, ...]] = {
    "identity": ("身份", "本名", "名字", "姓名", "别名", "标识", "我是谁", "个人背景"),
    "people": ("人物", "关系", "同学", "朋友", "家人", "伴侣", "女朋友", "男朋友", "谁是"),
    "goals": ("目标", "长期目标", "计划", "想要", "方向"),
    "projects": ("项目", "定位", "lifekernel", "datgs", "openviking", "产品"),
    "decisions": ("决定", "为什么", "理由", "取舍", "选择", "批准", "边界", "原则"),
    "lessons": ("经验", "教训", "方法", "复盘", "学到", "规律"),
    "infrastructure": (
        "设备",
        "电脑",
        "服务器",
        "ssh",
        "tailscale",
        "网络",
        "gpu",
        "a100",
        "3090",
        "访问",
        "连接",
        "登录",
        "免密",
        "主机",
    ),
    "continuity": ("最近", "上次", "之前", "继续", "当前", "进展", "到哪", "状态", "正在"),
}


@dataclass(frozen=True)
class SourceFile:
    path: Path
    relative: str
    mtime_ns: int
    size: int


@dataclass
class Concept:
    source: SourceFile
    frontmatter: dict[str, Any]
    body: str
    branch: str
    title: str
    description: str
    tags: list[str]
    status: str
    verified: bool
    verified_by: str
    stale_after: str
    generated_by: str
    continuity_state: str
    last_engaged_at: str
    card_text: str
    headings: list[str]
    l0: str
    l1: str


class ClosingConnection(sqlite3.Connection):
    def __exit__(self, exc_type: Any, exc_value: Any, traceback: Any) -> bool:
        try:
            return bool(super().__exit__(exc_type, exc_value, traceback))
        finally:
            self.close()


def default_project_root() -> Path:
    return Path(__file__).resolve().parents[4]


def now_local() -> datetime:
    return datetime.now(TIMEZONE)


def serialize_scalar(value: Any) -> str:
    if value is None:
        return ""
    if isinstance(value, (datetime, date)):
        return value.isoformat()
    return str(value)


def normalize_space(text: str) -> str:
    return WHITESPACE_RE.sub(" ", text).strip()


def plain_markdown(text: str) -> str:
    text = CODE_FENCE_RE.sub(" ", text)
    text = INLINE_CODE_RE.sub(lambda match: match.group(1), text)
    text = MARKDOWN_LINK_RE.sub(lambda match: match.group(1), text)
    text = re.sub(r"^[ \t]*(?:[-*+] |\d+[.)] |>+\s*)", "", text, flags=re.MULTILINE)
    text = re.sub(r"[*_~]", "", text)
    return normalize_space(text)


def search_tokens(text: str) -> list[str]:
    lowered = text.lower()
    tokens: list[str] = []
    tokens.extend(match.group(0) for match in LATIN_RE.finditer(lowered))
    for match in CJK_RE.finditer(lowered):
        sequence = match.group(0)
        if len(sequence) == 1:
            tokens.append(sequence)
            continue
        if len(sequence) <= 8:
            tokens.append(sequence)
        tokens.extend(sequence[index : index + 2] for index in range(len(sequence) - 1))
        if len(sequence) >= 3:
            tokens.extend(sequence[index : index + 3] for index in range(len(sequence) - 2))
    return list(dict.fromkeys(token for token in tokens if token))


def search_document(text: str) -> str:
    return " ".join(search_tokens(text))


def query_tokens(text: str) -> list[str]:
    tokens = [
        token
        for token in search_tokens(text)
        if not any(stop_token in token for stop_token in QUERY_STOP_TOKENS)
    ]
    lowered = text.lower()
    for phrase, expansions in QUERY_EXPANSIONS.items():
        if phrase in lowered:
            tokens.extend(expansions)
    return list(dict.fromkeys(tokens))


def parse_headings(body: str) -> list[str]:
    headings: list[str] = []
    for line in body.splitlines():
        match = HEADING_RE.match(line)
        if match:
            headings.append(f"{'#' * len(match.group(1))} {plain_markdown(match.group(2))}")
    return headings


def split_sections(body: str) -> list[tuple[str, int, str]]:
    sections: list[tuple[str, int, str]] = []
    current_heading = "正文"
    current_level = 0
    current_lines: list[str] = []
    for line in body.splitlines():
        match = HEADING_RE.match(line)
        if match:
            content = "\n".join(current_lines).strip()
            if content:
                sections.append((current_heading, current_level, content))
            current_heading = plain_markdown(match.group(2))
            current_level = len(match.group(1))
            current_lines = []
        else:
            current_lines.append(line)
    content = "\n".join(current_lines).strip()
    if content:
        sections.append((current_heading, current_level, content))
    return sections


def first_excerpt(markdown: str, limit: int = SECTION_EXCERPT_LIMIT) -> str:
    blocks = re.split(r"\n\s*\n", markdown.strip())
    for block in blocks:
        cleaned = plain_markdown(block)
        if cleaned:
            return cleaned if len(cleaned) <= limit else cleaned[: limit - 1].rstrip() + "…"
    return ""


def build_l1(
    description: str,
    body: str,
    headings: list[str],
    card: dict[str, Any] | None,
    limit: int = DEFAULT_L1_LIMIT,
) -> str:
    parts: list[str] = []
    if description:
        parts.append(description)
    if card:
        for label, key in (("当前", "current"), ("决定", "decision"), ("下一步", "next")):
            value = normalize_space(str(card.get(key, "")))
            if value:
                parts.append(f"{label}：{value}")
    if headings:
        outline = "；".join(heading.lstrip("# ") for heading in headings[1:] or headings)
        if outline:
            parts.append(f"结构：{outline}")
    if not card:
        for heading, level, content in split_sections(body):
            if level not in {0, 2}:
                continue
            excerpt = first_excerpt(content)
            if excerpt:
                parts.append(f"{heading}：{excerpt}")
    rendered = "\n".join(parts).strip()
    if len(rendered) > limit:
        return rendered[: limit - 12].rstrip() + "\n[概览已截断]"
    return rendered


def branch_for(relative: str) -> str:
    parts = Path(relative).parts
    if len(parts) < 2 or parts[0] != "wiki":
        raise ValueError(f"Wiki concept path is outside the expected root: {relative}")
    return parts[1]


def make_l0(
    *,
    title: str,
    description: str,
    concept_type: str,
    branch: str,
    tags: list[str],
    status: str,
    verified: bool,
    continuity_state: str,
    last_engaged_at: str,
) -> str:
    lines = [
        f"标题：{title}",
        f"描述：{description}",
        f"类型：{concept_type}",
        f"分支：{branch}",
        f"标签：{', '.join(tags)}",
        f"状态：{status}",
        f"已验证：{'是' if verified else '否'}",
    ]
    if continuity_state:
        lines.append(f"工作状态：{continuity_state}")
    if last_engaged_at:
        lines.append(f"最近参与：{last_engaged_at}")
    return "\n".join(lines)


def load_concept(source: SourceFile) -> Concept:
    frontmatter, body = parse_concept(source.path)
    title = normalize_space(str(frontmatter.get("title") or source.path.stem))
    description = normalize_space(str(frontmatter.get("description") or ""))
    raw_tags = frontmatter.get("tags") or []
    tags = [normalize_space(str(tag)) for tag in raw_tags] if isinstance(raw_tags, list) else []
    status = normalize_space(str(frontmatter.get("status") or "stable"))
    verified = frontmatter.get("verified")
    verified_map = verified if isinstance(verified, dict) else {}
    generated = frontmatter.get("generated")
    generated_map = generated if isinstance(generated, dict) else {}
    continuity = frontmatter.get("x-lifekernel-continuity")
    continuity_map = continuity if isinstance(continuity, dict) else {}
    card = continuity_map.get("card")
    card_map = card if isinstance(card, dict) else {}
    card_text = "\n".join(normalize_space(str(card_map.get(key, ""))) for key in ("current", "decision", "next"))
    headings = parse_headings(body)
    branch = branch_for(source.relative)
    l0 = make_l0(
        title=title,
        description=description,
        concept_type=normalize_space(str(frontmatter.get("type") or "")),
        branch=branch,
        tags=tags,
        status=status,
        verified=bool(verified_map),
        continuity_state=normalize_space(str(continuity_map.get("state") or "")),
        last_engaged_at=serialize_scalar(continuity_map.get("last_engaged_at")),
    )
    return Concept(
        source=source,
        frontmatter=frontmatter,
        body=body,
        branch=branch,
        title=title,
        description=description,
        tags=tags,
        status=status,
        verified=bool(verified_map),
        verified_by=normalize_space(str(verified_map.get("by") or "")),
        stale_after=serialize_scalar(frontmatter.get("stale_after")),
        generated_by=normalize_space(str(generated_map.get("by") or "")),
        continuity_state=normalize_space(str(continuity_map.get("state") or "")),
        last_engaged_at=serialize_scalar(continuity_map.get("last_engaged_at")),
        card_text=card_text,
        headings=headings,
        l0=l0,
        l1=build_l1(description, body, headings, card_map or None),
    )


def ensure_within_wiki(path: Path, wiki_root: Path) -> Path:
    if path.is_symlink():
        raise ValueError(f"Wiki retrieval rejects symbolic links: {path}")
    resolved = path.resolve(strict=True)
    root = wiki_root.resolve(strict=True)
    try:
        resolved.relative_to(root)
    except ValueError as exc:
        raise ValueError(f"Path is outside wiki/: {path}") from exc
    if resolved.suffix.lower() != ".md":
        raise ValueError(f"Only Markdown Wiki concepts are supported: {path}")
    if resolved.name in RESERVED_MARKDOWN:
        raise ValueError(f"Generated navigation files are not retrieval concepts: {path}")
    return resolved


def discover_sources(project_root: Path) -> list[SourceFile]:
    wiki_root = project_root / "wiki"
    if not wiki_root.is_dir():
        raise ValueError(f"missing Wiki root: {wiki_root}")
    root = wiki_root.resolve()
    sources: list[SourceFile] = []
    for path in sorted(wiki_root.rglob("*.md")):
        if path.name in RESERVED_MARKDOWN:
            continue
        resolved = ensure_within_wiki(path, wiki_root)
        stat_result = resolved.stat()
        sources.append(
            SourceFile(
                path=resolved,
                relative=resolved.relative_to(project_root.resolve()).as_posix(),
                mtime_ns=stat_result.st_mtime_ns,
                size=stat_result.st_size,
            )
        )
    return sources


def runtime_paths(project_root: Path) -> tuple[Path, Path, Path]:
    runtime = project_root / ".lifekernel" / "wiki-retrieval"
    return runtime, runtime / "index.sqlite3", runtime / "build.lock"


def secure_runtime(runtime: Path) -> None:
    runtime.mkdir(parents=True, exist_ok=True, mode=0o700)
    runtime.chmod(0o700)


def connect(path: Path, *, read_only: bool = False) -> sqlite3.Connection:
    if read_only:
        connection = sqlite3.connect(
            f"file:{path}?mode=ro",
            uri=True,
            factory=ClosingConnection,
        )
    else:
        connection = sqlite3.connect(path, factory=ClosingConnection)
    connection.row_factory = sqlite3.Row
    return connection


def create_schema(connection: sqlite3.Connection) -> None:
    connection.executescript(
        """
        PRAGMA foreign_keys = ON;
        CREATE TABLE IF NOT EXISTS metadata (
            key TEXT PRIMARY KEY,
            value TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS documents (
            id INTEGER PRIMARY KEY,
            path TEXT NOT NULL UNIQUE,
            branch TEXT NOT NULL,
            concept_type TEXT NOT NULL,
            title TEXT NOT NULL,
            description TEXT NOT NULL,
            tags_json TEXT NOT NULL,
            status TEXT NOT NULL,
            verified INTEGER NOT NULL,
            verified_by TEXT NOT NULL,
            stale_after TEXT NOT NULL,
            generated_by TEXT NOT NULL,
            continuity_state TEXT NOT NULL,
            last_engaged_at TEXT NOT NULL,
            mtime_ns INTEGER NOT NULL,
            size INTEGER NOT NULL,
            l0 TEXT NOT NULL,
            l1 TEXT NOT NULL,
            headings_json TEXT NOT NULL,
            card_text TEXT NOT NULL,
            body_text TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS sections (
            id INTEGER PRIMARY KEY,
            document_id INTEGER NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
            ordinal INTEGER NOT NULL,
            heading TEXT NOT NULL,
            level INTEGER NOT NULL,
            content TEXT NOT NULL,
            UNIQUE(document_id, ordinal)
        );
        CREATE VIRTUAL TABLE IF NOT EXISTS search USING fts5(
            document_id UNINDEXED,
            title,
            tags,
            description,
            card,
            headings,
            body,
            path,
            tokenize='unicode61'
        );
        """
    )


def metadata(connection: sqlite3.Connection) -> dict[str, str]:
    return {row["key"]: row["value"] for row in connection.execute("SELECT key, value FROM metadata")}


def db_is_usable(path: Path) -> bool:
    if not path.exists():
        return False
    try:
        with connect(path, read_only=True) as connection:
            if connection.execute("PRAGMA quick_check").fetchone()[0] != "ok":
                return False
            return metadata(connection).get("schema_version") == SCHEMA_VERSION
    except sqlite3.Error:
        return False


def source_snapshot(connection: sqlite3.Connection) -> dict[str, tuple[int, int]]:
    return {
        row["path"]: (int(row["mtime_ns"]), int(row["size"]))
        for row in connection.execute("SELECT path, mtime_ns, size FROM documents")
    }


def sources_fresh(path: Path, sources: list[SourceFile]) -> bool:
    if not db_is_usable(path):
        return False
    wanted = {source.relative: (source.mtime_ns, source.size) for source in sources}
    try:
        with connect(path, read_only=True) as connection:
            return source_snapshot(connection) == wanted
    except sqlite3.Error:
        return False


def upsert_concept(connection: sqlite3.Connection, concept: Concept) -> None:
    existing = connection.execute("SELECT id FROM documents WHERE path = ?", (concept.source.relative,)).fetchone()
    if existing:
        document_id = int(existing["id"])
        connection.execute("DELETE FROM sections WHERE document_id = ?", (document_id,))
        connection.execute("DELETE FROM search WHERE rowid = ?", (document_id,))
        connection.execute(
            """
            UPDATE documents SET
                branch=?, concept_type=?, title=?, description=?, tags_json=?, status=?, verified=?,
                verified_by=?, stale_after=?, generated_by=?, continuity_state=?, last_engaged_at=?,
                mtime_ns=?, size=?, l0=?, l1=?, headings_json=?, card_text=?, body_text=?
            WHERE id=?
            """,
            (
                concept.branch,
                str(concept.frontmatter.get("type") or ""),
                concept.title,
                concept.description,
                json.dumps(concept.tags, ensure_ascii=False),
                concept.status,
                int(concept.verified),
                concept.verified_by,
                concept.stale_after,
                concept.generated_by,
                concept.continuity_state,
                concept.last_engaged_at,
                concept.source.mtime_ns,
                concept.source.size,
                concept.l0,
                concept.l1,
                json.dumps(concept.headings, ensure_ascii=False),
                concept.card_text,
                concept.body,
                document_id,
            ),
        )
    else:
        cursor = connection.execute(
            """
            INSERT INTO documents(
                path, branch, concept_type, title, description, tags_json, status, verified,
                verified_by, stale_after, generated_by, continuity_state, last_engaged_at,
                mtime_ns, size, l0, l1, headings_json, card_text, body_text
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                concept.source.relative,
                concept.branch,
                str(concept.frontmatter.get("type") or ""),
                concept.title,
                concept.description,
                json.dumps(concept.tags, ensure_ascii=False),
                concept.status,
                int(concept.verified),
                concept.verified_by,
                concept.stale_after,
                concept.generated_by,
                concept.continuity_state,
                concept.last_engaged_at,
                concept.source.mtime_ns,
                concept.source.size,
                concept.l0,
                concept.l1,
                json.dumps(concept.headings, ensure_ascii=False),
                concept.card_text,
                concept.body,
            ),
        )
        document_id = int(cursor.lastrowid)
    sections = split_sections(concept.body)
    connection.executemany(
        "INSERT INTO sections(document_id, ordinal, heading, level, content) VALUES (?, ?, ?, ?, ?)",
        [
            (document_id, ordinal, heading, level, content)
            for ordinal, (heading, level, content) in enumerate(sections)
        ],
    )
    connection.execute(
        """
        INSERT INTO search(
            rowid, document_id, title, tags, description, card, headings, body, path
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            document_id,
            document_id,
            search_document(concept.title),
            search_document(" ".join(concept.tags)),
            search_document(concept.description),
            search_document(concept.card_text),
            search_document(" ".join(concept.headings)),
            search_document(concept.body),
            search_document(concept.source.relative),
        ),
    )


def validate_sources(project_root: Path) -> None:
    errors = validate_wiki(project_root / "wiki")
    if errors:
        raise ValueError("Wiki validation failed:\n" + "\n".join(errors))


def sync_index(project_root: Path) -> dict[str, Any]:
    project_root = project_root.resolve()
    sources = discover_sources(project_root)
    runtime, db_path, lock_path = runtime_paths(project_root)
    secure_runtime(runtime)
    with lock_path.open("a+", encoding="utf-8") as lock_handle:
        os.chmod(lock_path, 0o600)
        fcntl.flock(lock_handle.fileno(), fcntl.LOCK_EX)
        sources = discover_sources(project_root)
        if sources_fresh(db_path, sources):
            return index_state(project_root, fresh=True, changed=0, removed=0)
        validate_sources(project_root)
        existing_snapshot: dict[str, tuple[int, int]] = {}
        reusable = db_is_usable(db_path)
        if reusable:
            with connect(db_path, read_only=True) as existing:
                existing_snapshot = source_snapshot(existing)
        with tempfile.NamedTemporaryFile(prefix="index-", suffix=".sqlite3", dir=runtime, delete=False) as handle:
            temp_path = Path(handle.name)
        try:
            if reusable:
                with connect(db_path, read_only=True) as source_connection, connect(temp_path) as target_connection:
                    source_connection.backup(target_connection)
            with connect(temp_path) as connection:
                create_schema(connection)
                wanted = {source.relative: (source.mtime_ns, source.size) for source in sources}
                removed = sorted(set(existing_snapshot) - set(wanted))
                for relative in removed:
                    row = connection.execute("SELECT id FROM documents WHERE path = ?", (relative,)).fetchone()
                    if row:
                        connection.execute("DELETE FROM search WHERE rowid = ?", (int(row["id"]),))
                        connection.execute("DELETE FROM documents WHERE id = ?", (int(row["id"]),))
                changed_sources = [
                    source
                    for source in sources
                    if existing_snapshot.get(source.relative) != (source.mtime_ns, source.size)
                ]
                for source in changed_sources:
                    upsert_concept(connection, load_concept(source))
                built_at = now_local().isoformat(timespec="seconds")
                connection.executemany(
                    "INSERT OR REPLACE INTO metadata(key, value) VALUES (?, ?)",
                    (
                        ("schema_version", SCHEMA_VERSION),
                        ("built_at", built_at),
                        ("project_root", str(project_root)),
                    ),
                )
                connection.commit()
                if connection.execute("PRAGMA integrity_check").fetchone()[0] != "ok":
                    raise ValueError("new Wiki retrieval index failed SQLite integrity_check")
            os.chmod(temp_path, 0o600)
            os.replace(temp_path, db_path)
            os.chmod(db_path, 0o600)
        finally:
            if temp_path.exists():
                temp_path.unlink()
        return index_state(
            project_root,
            fresh=True,
            changed=len(changed_sources),
            removed=len(removed),
        )


def index_state(
    project_root: Path,
    *,
    fresh: bool | None = None,
    changed: int | None = None,
    removed: int | None = None,
) -> dict[str, Any]:
    sources = discover_sources(project_root)
    _, db_path, _ = runtime_paths(project_root)
    state: dict[str, Any] = {
        "path": str(db_path),
        "exists": db_path.exists(),
        "fresh": False,
        "schema_version": None,
        "built_at": None,
        "documents": 0,
        "source_documents": len(sources),
    }
    if db_is_usable(db_path):
        with connect(db_path, read_only=True) as connection:
            values = metadata(connection)
            state.update(
                {
                    "schema_version": values.get("schema_version"),
                    "built_at": values.get("built_at"),
                    "documents": int(connection.execute("SELECT COUNT(*) FROM documents").fetchone()[0]),
                }
            )
        state["fresh"] = sources_fresh(db_path, sources) if fresh is None else fresh
    if changed is not None:
        state["changed"] = changed
    if removed is not None:
        state["removed"] = removed
    return state


def route_query(query: str) -> tuple[dict[str, float], list[dict[str, Any]]]:
    lowered = query.lower()
    scores: dict[str, float] = {}
    trace: list[dict[str, Any]] = []
    for branch, aliases in ROUTE_ALIASES.items():
        matched = [alias for alias in aliases if alias.lower() in lowered]
        if matched:
            scores[branch] = min(1.0, 0.45 + 0.15 * (len(matched) - 1))
            trace.append({"branch": branch, "matched": matched, "score": scores[branch]})
    return scores, trace


def fts_expression(tokens: list[str]) -> str:
    escaped = [f'"{token.replace(chr(34), chr(34) * 2)}"' for token in tokens]
    return " OR ".join(escaped)


def is_stale(stale_after: str, at: datetime | None = None) -> bool:
    if not stale_after:
        return False
    at = at or now_local()
    try:
        parsed = datetime.fromisoformat(stale_after)
        if parsed.tzinfo is None:
            parsed = parsed.replace(tzinfo=TIMEZONE)
        return parsed < at
    except ValueError:
        try:
            return date.fromisoformat(stale_after) < at.date()
        except ValueError:
            return True


def field_terms(row: sqlite3.Row) -> dict[str, set[str]]:
    tags = " ".join(json.loads(row["tags_json"]))
    headings = " ".join(json.loads(row["headings_json"]))
    return {
        "title": set(search_tokens(row["title"])),
        "tags": set(search_tokens(tags)),
        "description": set(search_tokens(row["description"])),
        "card": set(search_tokens(row["card_text"])),
        "headings": set(search_tokens(headings)),
        "body": set(search_tokens(row["body_text"])),
        "path": set(search_tokens(row["path"])),
    }


def lexical_score(row: sqlite3.Row, query: str, tokens: list[str]) -> tuple[float, list[str]]:
    weights = {
        "title": 0.50,
        "tags": 0.38,
        "description": 0.30,
        "card": 0.30,
        "headings": 0.20,
        "body": 0.10,
        "path": 0.07,
    }
    token_set = set(tokens)
    fields = field_terms(row)
    reasons: list[str] = []
    score = 0.0
    covered: set[str] = set()
    for field, weight in weights.items():
        matched = token_set & fields[field]
        if not matched:
            continue
        newly_covered = matched - covered
        coverage = len(newly_covered) / max(1, len(token_set))
        score += weight * min(1.0, coverage * 2.0)
        covered.update(matched)
        reasons.append(field)
    title_matches = token_set & fields["title"]
    if len(title_matches) >= 2:
        score += min(0.16, 0.04 * len(title_matches))
    lowered = query.lower().strip()
    raw_values = {
        "title": row["title"].lower(),
        "tags": " ".join(json.loads(row["tags_json"])).lower(),
        "description": row["description"].lower(),
        "card": row["card_text"].lower(),
        "headings": " ".join(json.loads(row["headings_json"])).lower(),
        "body": row["body_text"].lower(),
        "path": row["path"].lower(),
    }
    if lowered:
        for field in ("title", "tags", "description", "card", "headings", "body"):
            if lowered in raw_values[field]:
                score += 0.25 if field in {"title", "tags"} else 0.12
                reasons.append(f"{field}:exact")
                break
    score += 0.20 * (len(covered) / max(1, len(token_set)))
    return min(1.0, score), list(dict.fromkeys(reasons))


def has_sufficient_evidence(
    row: sqlite3.Row,
    tokens: list[str],
    match_reasons: list[str],
    route: float,
) -> bool:
    strong_fields = {"title", "tags", "description", "card", "headings"}
    exact_match = any(reason.endswith(":exact") for reason in match_reasons)
    if strong_fields.intersection(match_reasons) or exact_match or route > 0:
        return True
    body_matches = set(tokens) & field_terms(row)["body"]
    return len(body_matches) >= 2


def governance_score(row: sqlite3.Row, current_intent: bool) -> tuple[float, list[str], list[str]]:
    score = 0.0
    reasons: list[str] = []
    warnings: list[str] = []
    status = row["status"]
    if status == "stable":
        score += 0.10
        reasons.append("status:stable")
    elif status == "draft":
        score -= 0.15
        reasons.append("status:draft")
        warnings.append("draft concept")
    elif status == "deprecated":
        score -= 0.40
        reasons.append("status:deprecated")
        warnings.append("deprecated concept")
    stale = is_stale(row["stale_after"])
    if stale:
        score -= 0.20
        reasons.append("stale")
        warnings.append(f"stale_after={row['stale_after']}")
    formal = row["branch"] != "continuity"
    if formal and bool(row["verified"]):
        score += 0.08
        reasons.append("verified")
    if current_intent and row["branch"] == "continuity":
        score += 0.18
        reasons.append("current-intent")
    elif not current_intent and formal:
        score += 0.05
        reasons.append("formal-knowledge")
    return score, reasons, warnings


def row_governance(row: sqlite3.Row) -> dict[str, Any]:
    return {
        "status": row["status"],
        "verified": bool(row["verified"]),
        "verified_by": row["verified_by"] or None,
        "stale": is_stale(row["stale_after"]),
        "stale_after": row["stale_after"] or None,
        "continuity_state": row["continuity_state"] or None,
        "last_engaged_at": row["last_engaged_at"] or None,
    }


def query_index(
    project_root: Path,
    query: str,
    *,
    limit: int = 5,
    branch: str | None = None,
    concept_type: str | None = None,
    include_draft: bool = False,
    include_deprecated: bool = False,
    trace_level: str = "summary",
) -> dict[str, Any]:
    query = normalize_space(query)
    if not query:
        raise ValueError("query must not be empty")
    if limit < 1 or limit > 50:
        raise ValueError("limit must be between 1 and 50")
    state = sync_index(project_root)
    _, db_path, _ = runtime_paths(project_root)
    tokens = query_tokens(query)
    if not tokens:
        raise ValueError("query did not contain searchable text")
    routes, route_trace = route_query(query)
    current_intent = routes.get("continuity", 0.0) > 0
    where = ["1=1"]
    parameters: list[Any] = []
    if not include_draft:
        where.append("d.status != 'draft'")
    if not include_deprecated:
        where.append("d.status != 'deprecated'")
    if branch:
        where.append("d.branch = ?")
        parameters.append(branch)
    if concept_type:
        where.append("d.concept_type = ?")
        parameters.append(concept_type)
    expression = fts_expression(tokens)
    sql = f"""
        SELECT d.*, bm25(search, 0.0, 12.0, 9.0, 8.0, 8.0, 5.0, 2.0, 1.0) AS bm25_score
        FROM search
        JOIN documents d ON d.id = search.rowid
        WHERE search MATCH ? AND {' AND '.join(where)}
        ORDER BY bm25_score ASC
        LIMIT 200
    """
    with connect(db_path, read_only=True) as connection:
        rows = list(connection.execute(sql, [expression, *parameters]))
    ranked: list[dict[str, Any]] = []
    full_trace: list[dict[str, Any]] = []
    for row in rows:
        lexical, match_reasons = lexical_score(row, query, tokens)
        route = routes.get(row["branch"], 0.0)
        governance, governance_reasons, result_warnings = governance_score(row, current_intent)
        total = lexical + 0.25 * route + governance
        included = has_sufficient_evidence(row, tokens, match_reasons, route)
        result = {
            "path": row["path"],
            "title": row["title"],
            "type": row["concept_type"],
            "branch": row["branch"],
            "recommended_level": "l2",
            "preview": row["l1"],
            "governance": row_governance(row),
            "match_reasons": match_reasons + governance_reasons,
            "scores": {
                "route": round(route, 4),
                "lexical": round(lexical, 4),
                "governance": round(governance, 4),
                "semantic": None,
                "total": round(total, 4),
            },
            "warnings": result_warnings,
        }
        if included:
            ranked.append(result)
        if trace_level == "full":
            full_trace.append(
                {
                    "path": row["path"],
                    "bm25": round(float(row["bm25_score"]), 6),
                    "match_reasons": match_reasons,
                    "governance_reasons": governance_reasons,
                    "warnings": result_warnings,
                    "total": round(total, 4),
                    "included": included,
                    "excluded_reason": None if included else "insufficient lexical evidence",
                }
            )
    ranked.sort(
        key=lambda item: (
            item["scores"]["total"],
            item["governance"]["verified"],
            item["title"],
        ),
        reverse=True,
    )
    results = ranked[:limit]
    for rank, result in enumerate(results, 1):
        result["rank"] = rank
        result["recommended_level"] = "l2" if rank <= 3 else "l1"
    warnings = [
        f"{result['path']}: {warning}"
        for result in results
        for warning in result["warnings"]
    ]
    if not results:
        warnings.append("no sufficiently relevant Wiki document found")
    trace: list[dict[str, Any]] = [
        {
            "stage": "scope",
            "included": "wiki concepts and active handoffs",
            "excluded": ["index.md", "log.md", "feishu/logs", "evidence", "non-wiki files"],
        },
        {"stage": "route", "routes": route_trace},
        {"stage": "lexical", "tokens": tokens, "candidates": len(rows)},
        {
            "stage": "governance",
            "include_draft": include_draft,
            "include_deprecated": include_deprecated,
            "current_intent": current_intent,
        },
        {"stage": "rank", "returned": len(results), "semantic_backend": None},
    ]
    if full_trace:
        trace.append({"stage": "candidates", "items": full_trace})
    return {
        "schema_version": SCHEMA_VERSION,
        "query": query,
        "index_state": state,
        "results": results,
        "trace": trace,
        "warnings": warnings,
    }


def resolve_get_path(project_root: Path, requested: str) -> Path:
    wiki_root = project_root / "wiki"
    candidate = Path(requested)
    if candidate.is_absolute():
        path = candidate
    elif candidate.parts and candidate.parts[0] == "wiki":
        path = project_root / candidate
    else:
        path = wiki_root / candidate
    return ensure_within_wiki(path, wiki_root)


def get_concept(project_root: Path, requested: str, level: str) -> dict[str, Any]:
    state = sync_index(project_root)
    path = resolve_get_path(project_root, requested)
    relative = path.relative_to(project_root.resolve()).as_posix()
    _, db_path, _ = runtime_paths(project_root)
    with connect(db_path, read_only=True) as connection:
        row = connection.execute("SELECT * FROM documents WHERE path = ?", (relative,)).fetchone()
    if row is None:
        raise ValueError(f"Wiki concept is not indexed: {relative}")
    if level == "l2":
        content = path.read_text(encoding="utf-8")
    else:
        content = row[level]
    return {
        "schema_version": SCHEMA_VERSION,
        "path": relative,
        "level": level,
        "content": content,
        "governance": row_governance(row),
        "index_state": state,
    }


def render_text(payload: dict[str, Any]) -> str:
    if "results" in payload:
        lines = [f"Query: {payload['query']}"]
        for result in payload["results"]:
            lines.extend(
                [
                    "",
                    f"{result['rank']}. {result['title']} ({result['path']})",
                    f"   type={result['type']} branch={result['branch']} level={result['recommended_level']}",
                    f"   score={result['scores']['total']} reasons={', '.join(result['match_reasons'])}",
                    f"   {normalize_space(result['preview'])}",
                ]
            )
        if payload["warnings"]:
            lines.extend(["", "Warnings:", *[f"- {warning}" for warning in payload["warnings"]]])
        return "\n".join(lines)
    if "content" in payload:
        return f"{payload['path']} [{payload['level']}]\n\n{payload['content']}"
    return "\n".join(f"{key}: {value}" for key, value in payload.items())


def emit(payload: dict[str, Any], output_format: str) -> None:
    if output_format == "json":
        print(json.dumps(payload, ensure_ascii=False, indent=2))
    else:
        print(render_text(payload))


def common_options(parser: argparse.ArgumentParser) -> None:
    parser.add_argument("--project-root", default=str(default_project_root()))
    parser.add_argument("--format", choices=("json", "text"), default="json")


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    subparsers = parser.add_subparsers(dest="command", required=True)
    sync_parser = subparsers.add_parser("sync", help="Incrementally synchronize the derived index")
    common_options(sync_parser)
    status_parser = subparsers.add_parser("status", help="Report index freshness without rebuilding")
    common_options(status_parser)
    query_parser = subparsers.add_parser("query", help="Search Wiki concepts")
    common_options(query_parser)
    query_parser.add_argument("query")
    query_parser.add_argument("--limit", type=int, default=5)
    query_parser.add_argument("--branch")
    query_parser.add_argument("--type", dest="concept_type")
    query_parser.add_argument("--include-draft", action="store_true")
    query_parser.add_argument("--include-deprecated", action="store_true")
    query_parser.add_argument("--trace", choices=("summary", "full"), default="summary")
    get_parser = subparsers.add_parser("get", help="Read a concept at L0, L1, or L2")
    common_options(get_parser)
    get_parser.add_argument("path")
    get_parser.add_argument("--level", choices=("l0", "l1", "l2"), required=True)
    return parser.parse_args()


def main() -> int:
    args = parse_args()
    project_root = Path(args.project_root).resolve()
    try:
        if args.command == "sync":
            payload = sync_index(project_root)
        elif args.command == "status":
            payload = index_state(project_root)
        elif args.command == "query":
            payload = query_index(
                project_root,
                args.query,
                limit=args.limit,
                branch=args.branch,
                concept_type=args.concept_type,
                include_draft=args.include_draft,
                include_deprecated=args.include_deprecated,
                trace_level=args.trace,
            )
        else:
            payload = get_concept(project_root, args.path, args.level)
        emit(payload, args.format)
        return 0
    except (OSError, ValueError, sqlite3.Error, yaml.YAMLError) as exc:
        error = {"schema_version": SCHEMA_VERSION, "error": str(exc), "command": args.command}
        if args.format == "json":
            print(json.dumps(error, ensure_ascii=False, indent=2), file=sys.stderr)
        else:
            print(f"ERROR: {exc}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
