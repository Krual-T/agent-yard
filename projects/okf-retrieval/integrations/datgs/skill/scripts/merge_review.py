#!/usr/bin/env python3
from __future__ import annotations

import argparse
import json
import subprocess
import sys
from pathlib import Path
from typing import Any

import yaml


CORE_PREFIXES = ("server/agent_runtime/", "server/agent_sessions/")
MODULE_MARKERS = ("agent_runtime", "agent_sessions", "server/agent_runtime", "server/agent_sessions")


def run(command: list[str], cwd: Path, *, check: bool = True) -> subprocess.CompletedProcess[str]:
    return subprocess.run(command, cwd=cwd, text=True, capture_output=True, check=check)


def git(root: Path, *args: str, check: bool = True) -> str:
    return run(["git", *args], root, check=check).stdout.strip()


def require_repository(root: Path) -> None:
    if not root.is_dir() or git(root, "rev-parse", "--is-inside-work-tree") != "true":
        raise ValueError(f"not a Git repository: {root}")


def prepare_datgs(datgs_root: Path, mode: str) -> str:
    require_repository(datgs_root)
    if mode == "review":
        run(["git", "fetch", "origin", "develop"], datgs_root)
    elif mode == "update-review":
        branch = git(datgs_root, "branch", "--show-current")
        if branch != "develop":
            raise ValueError(f"update-review requires develop, found {branch or 'detached HEAD'}")
        if git(datgs_root, "status", "--porcelain"):
            raise ValueError("update-review requires a clean DATGS worktree")
        run(["git", "pull", "--ff-only", "origin", "develop"], datgs_root)
    else:
        raise ValueError(f"unsupported mode: {mode}")
    return git(datgs_root, "rev-parse", "origin/develop")


def load_cursor(wiki_root: Path) -> dict[str, Any]:
    path = wiki_root / "maintenance" / "merge-cursor.yaml"
    if not path.is_file():
        raise ValueError(f"missing merge cursor: {path}")
    loaded = yaml.safe_load(path.read_text(encoding="utf-8")) or {}
    if not isinstance(loaded, dict):
        raise ValueError("merge cursor must be a mapping")
    cursor = str(loaded.get("last_reviewed_merge") or "").strip()
    if not cursor:
        raise ValueError("merge cursor lacks last_reviewed_merge")
    return loaded


def enumerate_merges(datgs_root: Path, cursor: str, target: str) -> list[str]:
    ancestor = run(["git", "merge-base", "--is-ancestor", cursor, target], datgs_root, check=False)
    if ancestor.returncode != 0:
        raise ValueError(f"cursor {cursor} is not an ancestor of {target}")
    output = git(datgs_root, "rev-list", "--first-parent", "--merges", "--reverse", f"{cursor}..{target}")
    return output.splitlines() if output else []


def changed_files(datgs_root: Path, merge: str) -> list[str]:
    output = git(datgs_root, "diff", "--name-only", f"{merge}^1", merge)
    return output.splitlines() if output else []


def relevant_files(datgs_root: Path, merge: str, paths: list[str] | None = None) -> list[str]:
    selected: list[str] = []
    for path in paths or changed_files(datgs_root, merge):
        if path.startswith(CORE_PREFIXES):
            selected.append(path)
            continue
        lowered = path.lower()
        if lowered.startswith(("tests/", "test/")) and any(marker in lowered for marker in MODULE_MARKERS):
            selected.append(path)
            continue
        if lowered.startswith("docs/"):
            diff = git(datgs_root, "diff", f"{merge}^1", merge, "--", path).lower()
            if any(marker in diff for marker in MODULE_MARKERS):
                selected.append(path)
    return selected


def merge_record(datgs_root: Path, merge: str) -> dict[str, Any]:
    parents = git(datgs_root, "show", "-s", "--format=%P", merge).split()
    if len(parents) < 2:
        raise ValueError(f"expected merge commit, found {merge}")
    files = relevant_files(datgs_root, merge)
    branch_commits_output = git(datgs_root, "rev-list", "--reverse", f"{parents[0]}..{parents[1]}")
    diff = git(datgs_root, "diff", f"{merge}^1", merge, "--", *files) if files else ""
    return {
        "sha": merge,
        "short_sha": merge[:12],
        "subject": git(datgs_root, "show", "-s", "--format=%s", merge),
        "authored_at": git(datgs_root, "show", "-s", "--format=%aI", merge),
        "parents": parents,
        "branch_commits": branch_commits_output.splitlines() if branch_commits_output else [],
        "relevant_files": files,
        "diff": diff,
    }


def collect(datgs_root: Path, wiki_root: Path, mode: str) -> dict[str, Any]:
    target = prepare_datgs(datgs_root, mode)
    cursor_data = load_cursor(wiki_root)
    cursor = str(cursor_data["last_reviewed_merge"])
    merges = enumerate_merges(datgs_root, cursor, target)
    records = [merge_record(datgs_root, merge) for merge in merges]
    return {
        "schema_version": 1,
        "mode": mode,
        "datgs_root": str(datgs_root),
        "wiki_root": str(wiki_root),
        "cursor": cursor,
        "target": target,
        "merges": records,
        "relevant_merges": [record["sha"] for record in records if record["relevant_files"]],
    }


def apply_candidate(
    wiki_root: Path,
    expected_head: str,
    patch: Path,
    message: str,
    queries: list[str] | None = None,
) -> dict[str, Any]:
    require_repository(wiki_root)
    if git(wiki_root, "status", "--porcelain"):
        raise ValueError("real Wiki worktree must be clean before applying a candidate")
    actual_head = git(wiki_root, "rev-parse", "HEAD")
    if actual_head != expected_head:
        raise ValueError(f"Wiki HEAD changed: expected {expected_head}, found {actual_head}")
    if not patch.is_file():
        raise ValueError(f"candidate patch does not exist: {patch}")
    run(["git", "apply", "--check", str(patch)], wiki_root)
    run(["git", "apply", str(patch)], wiki_root)
    try:
        run(["okf-retrieval", "validate", "--wiki-root", str(wiki_root)], wiki_root)
        run(["okf-retrieval", "sync", "--wiki-root", str(wiki_root)], wiki_root)
        for query in queries or []:
            run(["okf-retrieval", "query", query, "--wiki-root", str(wiki_root), "--limit", "1"], wiki_root)
        run(["git", "add", "--", "."], wiki_root)
        run(["git", "commit", "-m", message], wiki_root)
    except Exception as exc:
        raise RuntimeError(
            "candidate application or validation failed; inspect the Wiki worktree and do not advance the cursor"
        ) from exc
    return {"schema_version": 1, "head": git(wiki_root, "rev-parse", "HEAD"), "message": message}


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser()
    subparsers = parser.add_subparsers(dest="command", required=True)
    collect_parser = subparsers.add_parser("collect")
    collect_parser.add_argument("--mode", choices=("review", "update-review"), required=True)
    collect_parser.add_argument("--datgs-root", type=Path, required=True)
    collect_parser.add_argument("--wiki-root", type=Path, required=True)
    apply_parser = subparsers.add_parser("apply-candidate")
    apply_parser.add_argument("--wiki-root", type=Path, required=True)
    apply_parser.add_argument("--expected-head", required=True)
    apply_parser.add_argument("--patch", type=Path, required=True)
    apply_parser.add_argument("--message", required=True)
    apply_parser.add_argument("--query", action="append", default=[])
    return parser


def main(argv: list[str] | None = None) -> int:
    args = build_parser().parse_args(argv)
    try:
        if args.command == "collect":
            payload = collect(args.datgs_root.resolve(), args.wiki_root.resolve(), args.mode)
        else:
            payload = apply_candidate(
                args.wiki_root.resolve(),
                args.expected_head,
                args.patch.resolve(),
                args.message,
                args.query,
            )
        print(json.dumps(payload, ensure_ascii=False, indent=2))
        return 0
    except (OSError, subprocess.CalledProcessError, ValueError, RuntimeError) as exc:
        print(f"merge_review: {exc}", file=sys.stderr)
        return 2


if __name__ == "__main__":
    raise SystemExit(main())
