#!/usr/bin/env python3
from __future__ import annotations

import argparse
import json
import subprocess
import sys
from pathlib import Path
from typing import Any

import yaml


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
    cursor_commit(loaded)
    return loaded


def cursor_commit(cursor_data: dict[str, Any]) -> str:
    cursor = str(
        cursor_data.get("last_reviewed_commit")
        or cursor_data.get("last_reviewed_merge")
        or ""
    ).strip()
    if not cursor:
        raise ValueError("merge cursor lacks last_reviewed_commit")
    return cursor


def enumerate_commits(datgs_root: Path, cursor: str, target: str) -> list[str]:
    ancestor = run(["git", "merge-base", "--is-ancestor", cursor, target], datgs_root, check=False)
    if ancestor.returncode != 0:
        raise ValueError(f"cursor {cursor} is not an ancestor of {target}")
    output = git(datgs_root, "rev-list", "--first-parent", "--reverse", f"{cursor}..{target}")
    return output.splitlines() if output else []


def changed_entries(datgs_root: Path, commit: str) -> list[dict[str, str]]:
    output = git(
        datgs_root,
        "diff",
        "--name-status",
        "-z",
        "--find-renames",
        f"{commit}^1",
        commit,
    )
    entries: list[dict[str, str]] = []
    fields = output.split("\0")
    if fields and fields[-1] == "":
        fields.pop()
    index = 0
    while index < len(fields):
        status = fields[index]
        index += 1
        if status.startswith(("R", "C")):
            if index + 1 >= len(fields):
                raise ValueError(f"incomplete rename/copy record for {commit}")
            entries.append({"status": status, "old_path": fields[index], "path": fields[index + 1]})
            index += 2
        else:
            if index >= len(fields):
                raise ValueError(f"incomplete changed-path record for {commit}")
            entries.append({"status": status, "path": fields[index]})
            index += 1
    return entries


def parse_query_check(value: str) -> tuple[str, str]:
    expected_path, separator, query = value.partition("::")
    if not separator or not expected_path.strip() or not query.strip():
        raise ValueError("query check must use '<expected-path>::<query>'")
    return expected_path.strip(), query.strip()


def commit_record(datgs_root: Path, commit: str) -> dict[str, Any]:
    parents = git(datgs_root, "show", "-s", "--format=%P", commit).split()
    if not parents:
        raise ValueError(f"expected a non-root commit, found {commit}")
    entries = changed_entries(datgs_root, commit)
    branch_commits: list[str] = []
    if len(parents) >= 2:
        output = git(datgs_root, "rev-list", "--reverse", f"{parents[0]}..{parents[1]}")
        branch_commits = output.splitlines() if output else []
    return {
        "sha": commit,
        "short_sha": commit[:12],
        "kind": "merge" if len(parents) >= 2 else "direct",
        "subject": git(datgs_root, "show", "-s", "--format=%s", commit),
        "authored_at": git(datgs_root, "show", "-s", "--format=%aI", commit),
        "parents": parents,
        "branch_commits": branch_commits,
        "changed_entries": entries,
        "changed_files": [entry["path"] for entry in entries],
        "renames": [entry for entry in entries if entry["status"].startswith("R")],
        "deletions": [entry["path"] for entry in entries if entry["status"].startswith("D")],
        "diff_stat": git(datgs_root, "diff", "--stat", f"{commit}^1", commit),
    }


def collect(datgs_root: Path, wiki_root: Path, mode: str) -> dict[str, Any]:
    target = prepare_datgs(datgs_root, mode)
    cursor_data = load_cursor(wiki_root)
    cursor = cursor_commit(cursor_data)
    commits = enumerate_commits(datgs_root, cursor, target)
    records = [commit_record(datgs_root, commit) for commit in commits]
    return {
        "schema_version": 2,
        "mode": mode,
        "datgs_root": str(datgs_root),
        "wiki_root": str(wiki_root),
        "cursor": cursor,
        "target": target,
        "commits": records,
        "merge_commits": [record["sha"] for record in records if record["kind"] == "merge"],
        "direct_commits": [record["sha"] for record in records if record["kind"] == "direct"],
    }


def apply_candidate(
    wiki_root: Path,
    expected_head: str,
    patch: Path,
    message: str,
    queries: list[str] | None = None,
    query_checks: list[str] | None = None,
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
        run(["wiki-retrieval", "validate", "--wiki-root", str(wiki_root)], wiki_root)
        run(["wiki-retrieval", "sync", "--wiki-root", str(wiki_root)], wiki_root)
        for query in queries or []:
            run(["wiki-retrieval", "query", query, "--wiki-root", str(wiki_root), "--limit", "1"], wiki_root)
        checked_queries: list[dict[str, str]] = []
        for raw_check in query_checks or []:
            expected_path, query = parse_query_check(raw_check)
            result = run(
                [
                    "wiki-retrieval",
                    "query",
                    query,
                    "--wiki-root",
                    str(wiki_root),
                    "--limit",
                    "1",
                    "--format",
                    "json",
                ],
                wiki_root,
            )
            payload = json.loads(result.stdout)
            results = payload.get("results") or []
            actual_path = str(results[0].get("path") or "") if results else ""
            if actual_path != expected_path:
                raise ValueError(
                    f"query regression for {query!r}: expected {expected_path}, found {actual_path or 'no result'}"
                )
            checked_queries.append({"query": query, "path": actual_path})
        run(["git", "add", "--", "."], wiki_root)
        run(["git", "commit", "-m", message], wiki_root)
    except Exception as exc:
        raise RuntimeError(
            "candidate application or validation failed; inspect the Wiki worktree and do not advance the cursor"
        ) from exc
    return {
        "schema_version": 2,
        "head": git(wiki_root, "rev-parse", "HEAD"),
        "message": message,
        "query_checks": checked_queries,
    }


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
    apply_parser.add_argument("--query-check", action="append", default=[])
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
                args.query_check,
            )
        print(json.dumps(payload, ensure_ascii=False, indent=2))
        return 0
    except (OSError, subprocess.CalledProcessError, ValueError, RuntimeError) as exc:
        print(f"merge_review: {exc}", file=sys.stderr)
        return 2


if __name__ == "__main__":
    raise SystemExit(main())
