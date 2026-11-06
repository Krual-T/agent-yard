#!/usr/bin/env python3
"""Classify a DSH-related path without modifying it."""

from __future__ import annotations

import argparse
import json
import subprocess
from pathlib import Path
from typing import Any


def read_json(path: Path) -> dict[str, Any] | None:
    try:
        value = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        return None
    return value if isinstance(value, dict) else None


def git_value(path: Path, *args: str) -> str | None:
    result = subprocess.run(
        ["git", "-C", str(path), *args],
        check=False,
        capture_output=True,
        text=True,
    )
    if result.returncode != 0:
        return None
    value = result.stdout.strip()
    return value or None


def has_node_modules_segment(path: Path) -> bool:
    return "node_modules" in path.parts


def classify(path: Path) -> dict[str, Any]:
    resolved = path.expanduser().resolve()
    package = read_json(resolved / "package.json") if resolved.is_dir() else None
    git_root_value = git_value(resolved, "rev-parse", "--show-toplevel") if resolved.exists() else None
    git_root = Path(git_root_value).resolve() if git_root_value else None
    repository = package.get("repository") if package else None
    repository_url = repository.get("url") if isinstance(repository, dict) else repository
    package_name = package.get("name") if package else None
    dsh_manifest = package.get("dsh") if package else None

    evidence: list[str] = []
    warnings: list[str] = []

    if not resolved.exists():
        kind = "missing"
        warnings.append("Path does not exist.")
    elif has_node_modules_segment(resolved):
        kind = "installed-artifact"
        evidence.append("Path is inside node_modules.")
        warnings.append("Inspect only: never edit node_modules as persistent source.")
    elif git_root is not None:
        root_package = read_json(git_root / "package.json") or {}
        root_repo = root_package.get("repository")
        root_repo_url = root_repo.get("url") if isinstance(root_repo, dict) else root_repo
        official_markers = [
            git_root / "pnpm-workspace.yaml",
            git_root / "docs" / "development.md",
            git_root / "packages" / "client",
        ]
        looks_harness = (
            isinstance(root_repo_url, str) and "deepseek-harness" in root_repo_url.lower()
        ) or sum(marker.exists() for marker in official_markers) >= 2
        if looks_harness:
            kind = "official-source-or-fork"
            evidence.append("Git worktree has DeepSeek Harness repository markers.")
        else:
            kind = "external-plugin-source"
            evidence.append("Path belongs to a Git worktree outside the official Harness layout.")
        if resolved != git_root:
            evidence.append(f"Git root: {git_root}")
    elif package is not None and (dsh_manifest is not None or package_name):
        kind = "unversioned-package-source"
        evidence.append("Package manifest exists but no Git worktree was detected.")
        warnings.append("Confirm that this is an intentional source directory before editing.")
    else:
        kind = "unknown"
        warnings.append("No package manifest or Git worktree identified.")

    profile_markers = [resolved / "cordis.patch.yml", resolved / "pnpm-workspace.yaml"]
    is_profile = package is not None and isinstance(package.get("dsh"), dict) and "profile" in package["dsh"]
    if is_profile or all(marker.exists() for marker in profile_markers):
        evidence.append("Path also resembles a DSH profile installation/configuration directory.")
        if kind == "unversioned-package-source":
            kind = "profile-installation"
            warnings.append("Treat installed dependencies as state; author plugins in a separate source repository.")

    return {
        "path": str(resolved),
        "kind": kind,
        "editable_source": kind in {"official-source-or-fork", "external-plugin-source", "unversioned-package-source"},
        "git_root": str(git_root) if git_root else None,
        "git_head": git_value(git_root, "rev-parse", "HEAD") if git_root else None,
        "git_branch": git_value(git_root, "branch", "--show-current") if git_root else None,
        "package_name": package_name,
        "package_version": package.get("version") if package else None,
        "repository": repository_url,
        "has_src": (resolved / "src").is_dir(),
        "has_lib": (resolved / "lib").is_dir(),
        "has_workspace_manifest": (resolved / "pnpm-workspace.yaml").exists()
        or (git_root / "pnpm-workspace.yaml").exists() if git_root else (resolved / "pnpm-workspace.yaml").exists(),
        "evidence": evidence,
        "warnings": warnings,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("path", nargs="?", default=".", help="Path to classify")
    parser.add_argument("--compact", action="store_true", help="Print compact JSON")
    args = parser.parse_args()
    result = classify(Path(args.path))
    print(json.dumps(result, ensure_ascii=False, indent=None if args.compact else 2, sort_keys=True))
    return 0 if result["kind"] != "missing" else 2


if __name__ == "__main__":
    raise SystemExit(main())
