#!/usr/bin/env python3
"""Advisory static validation for a persistent DSH plugin package."""

from __future__ import annotations

import argparse
import json
import sys
from dataclasses import dataclass
from pathlib import Path
from typing import Any


@dataclass(frozen=True)
class Finding:
    level: str
    code: str
    message: str


def load_manifest(path: Path) -> dict[str, Any]:
    try:
        value = json.loads(path.read_text(encoding="utf-8"))
    except FileNotFoundError as exc:
        raise ValueError("package.json is missing") from exc
    except json.JSONDecodeError as exc:
        raise ValueError(f"package.json is invalid JSON: {exc}") from exc
    if not isinstance(value, dict):
        raise ValueError("package.json root must be an object")
    return value


def export_target(exports: Any, key: str) -> str | None:
    if not isinstance(exports, dict):
        return None
    value = exports.get(key)
    if isinstance(value, str):
        return value
    if isinstance(value, dict):
        target = value.get("default")
        return target if isinstance(target, str) else None
    return None


def normalize_target(package_dir: Path, target: str) -> Path:
    return package_dir / target.removeprefix("./")


def files_cover_target(entries: list[str], target: str) -> bool:
    normalized = target.removeprefix("./")
    for entry in entries:
        clean = entry.removeprefix("./").rstrip("/")
        prefix = clean.split("*", 1)[0].rstrip("/")
        if clean == normalized or (prefix and (normalized == prefix or normalized.startswith(prefix + "/"))):
            return True
    return False


def iter_source_files(source_root: Path):
    if not source_root.is_dir():
        return
    for pattern in ("*.ts", "*.tsx", "*.js", "*.jsx"):
        yield from source_root.rglob(pattern)


def verify(package_dir: Path, require_built: bool) -> tuple[dict[str, Any], list[Finding]]:
    package_dir = package_dir.expanduser().resolve()
    findings: list[Finding] = []

    if "node_modules" in package_dir.parts:
        findings.append(Finding("error", "installed-artifact", "Package is inside node_modules; do not edit or validate it as authoring source."))

    try:
        manifest = load_manifest(package_dir / "package.json")
    except ValueError as exc:
        findings.append(Finding("error", "manifest", str(exc)))
        return {"path": str(package_dir), "kind": "unknown"}, findings

    name = manifest.get("name")
    if not isinstance(name, str) or not name.strip():
        findings.append(Finding("error", "package-name", "package.json must contain a non-empty name."))

    source_root = package_dir / "src"
    lib_root = package_dir / "lib"
    if not source_root.is_dir():
        findings.append(Finding("warning", "missing-src", "No src/ directory found; confirm the repository's documented source-of-truth convention."))

    exports = manifest.get("exports")
    root_target = export_target(exports, ".") or (manifest.get("main") if isinstance(manifest.get("main"), str) else None)
    client_target = export_target(exports, "./client")
    dsh = manifest.get("dsh")
    client_manifest = dsh.get("client") if isinstance(dsh, dict) else None
    has_client = client_target is not None or isinstance(client_manifest, dict) or (source_root / "client").is_dir()

    if root_target is None:
        findings.append(Finding("warning", "root-export", "No root runtime export/main was found. Loader-managed Client packages normally retain a Node root half."))
    elif require_built and not normalize_target(package_dir, root_target).is_file():
        findings.append(Finding("error", "root-artifact", f"Root runtime artifact does not exist: {root_target}"))

    if has_client:
        if client_target is None:
            findings.append(Finding("error", "client-export", "Client source/metadata exists but exports['./client'] has no default runtime target."))
        elif require_built and not normalize_target(package_dir, client_target).is_file():
            findings.append(Finding("error", "client-artifact", f"Client runtime artifact does not exist: {client_target}"))

        if not isinstance(client_manifest, dict):
            findings.append(Finding("error", "client-manifest", "Client package must declare package.json#dsh.client."))
        else:
            if client_manifest.get("platform") != "web":
                findings.append(Finding("error", "client-platform", "dsh.client.platform must be 'web' for a Web Client plugin."))
            inject = client_manifest.get("inject")
            if not isinstance(inject, list) or any(not isinstance(item, str) or not item for item in inject):
                findings.append(Finding("error", "client-inject", "dsh.client.inject must be an array of non-empty package names."))
            elif len(inject) != len(set(inject)):
                findings.append(Finding("warning", "client-inject-duplicate", "dsh.client.inject contains duplicate entries."))

        client_source = source_root / "client"
        if not client_source.is_dir():
            findings.append(Finding("warning", "client-source", "No src/client directory found; confirm the repository's Client source convention."))

    files = manifest.get("files")
    if files is not None and not isinstance(files, list):
        findings.append(Finding("error", "files", "package.json#files must be an array when present."))
    elif isinstance(files, list) and has_client:
        file_entries = [item for item in files if isinstance(item, str)]
        text = "\n".join(file_entries)
        if client_target is not None and not files_cover_target(file_entries, client_target):
            findings.append(Finding("warning", "files-client", "files does not cover the exported Client runtime artifact."))
        if "types" not in text and ".d.ts" not in text:
            findings.append(Finding("warning", "files-types", "files does not visibly include generated declarations."))

    scripts = manifest.get("scripts")
    if not isinstance(scripts, dict) or not any(key in scripts for key in ("build", "bundle", "prepare")):
        findings.append(Finding("warning", "build-script", "No build/bundle/prepare script is declared; confirm that a repository-root aggregate owns generation."))

    if source_root.is_dir():
        risky_tokens = {
            "node_modules": "source references node_modules directly",
            "../lib/": "source imports generated lib output",
        }
        for source in iter_source_files(source_root):
            try:
                content = source.read_text(encoding="utf-8")
            except (OSError, UnicodeDecodeError):
                continue
            for directive in ("@ts-nocheck", "@ts-ignore"):
                if directive in content:
                    findings.append(Finding(
                        "error",
                        "typescript-suppression",
                        f"{source.relative_to(package_dir)} uses {directive}; persistent source must be typed instead of disabling checks.",
                    ))
            for token, message in risky_tokens.items():
                if token in content:
                    findings.append(Finding("warning", "source-boundary", f"{source.relative_to(package_dir)}: {message}."))

    if lib_root.is_dir() and not source_root.is_dir():
        findings.append(Finding("warning", "generated-only", "lib/ exists without src/; this resembles a published artifact, not a maintainable source package."))

    summary = {
        "path": str(package_dir),
        "package": name,
        "version": manifest.get("version"),
        "kind": "dual-face-or-client" if has_client else "host-only-or-library",
        "has_src": source_root.is_dir(),
        "has_lib": lib_root.is_dir(),
        "root_target": root_target,
        "client_target": client_target,
        "require_built": require_built,
    }
    return summary, findings


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("package_dir", nargs="?", default=".")
    parser.add_argument("--require-built", action="store_true", help="Require exported runtime artifacts to exist")
    parser.add_argument("--json", action="store_true", help="Emit machine-readable JSON")
    args = parser.parse_args()

    summary, findings = verify(Path(args.package_dir), args.require_built)
    errors = [finding for finding in findings if finding.level == "error"]

    if args.json:
        print(json.dumps({"summary": summary, "findings": [finding.__dict__ for finding in findings]}, ensure_ascii=False, indent=2, sort_keys=True))
    else:
        print(f"DSH plugin advisory check: {summary.get('path')}")
        print(f"Kind: {summary.get('kind')} | package: {summary.get('package')}")
        if not findings:
            print("PASS: no advisory findings")
        for finding in findings:
            print(f"{finding.level.upper()} [{finding.code}] {finding.message}")
        print("Note: this check does not replace build, tests, Client purity, Loader, GUI, disposal, or cold-restart validation.")

    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main())
