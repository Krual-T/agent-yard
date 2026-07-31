#!/usr/bin/env python3
"""Validate the LifeKernel OKF bundle and its local provenance links."""

from __future__ import annotations

import argparse
import json
import re
from datetime import date
from pathlib import Path
from typing import Any, Iterable

from report_common import RESERVED_DIRECTORIES, RESERVED_MARKDOWN, parse_frontmatter


URL_RE = re.compile(r"^[a-z][a-z0-9+.-]*://", re.IGNORECASE)
FOOTNOTE_RE = re.compile(r"\[\^([^\]]+)\]")


def resolve_resource(document: Path, bundle: Path, resource: str) -> Path | None:
    if URL_RE.match(resource):
        return None
    if resource.startswith("/"):
        return bundle / resource.lstrip("/")
    return document.parent / resource


def validate_concept(path: Path, bundle: Path) -> tuple[list[str], list[str]]:
    errors: list[str] = []
    warnings: list[str] = []
    try:
        data, body = parse_frontmatter(path)
    except Exception as exc:
        return [str(exc)], warnings
    if not str(data.get("type", "")).strip():
        errors.append(f"missing type: {path}")
    generated = data.get("generated")
    if generated is not None and (
        not isinstance(generated, dict) or not generated.get("by") or not generated.get("at")
    ):
        errors.append(f"generated requires by and at: {path}")
    status = data.get("status", "stable")
    if status not in {"draft", "stable", "deprecated"}:
        errors.append(f"invalid status {status!r}: {path}")

    source_ids: set[str] = set()
    local_sources: list[Path] = []
    sources = data.get("sources", [])
    if sources and not isinstance(sources, list):
        errors.append(f"sources must be a list: {path}")
        sources = []
    for source in sources:
        if not isinstance(source, dict) or not source.get("resource"):
            errors.append(f"source requires resource: {path}")
            continue
        source_id = source.get("id")
        if source_id:
            if source_id in source_ids:
                errors.append(f"duplicate source id {source_id!r}: {path}")
            source_ids.add(str(source_id))
        target = resolve_resource(path, bundle, str(source["resource"]))
        if target is not None:
            target = target.resolve()
            local_sources.append(target)
            if not target.exists():
                errors.append(f"missing local source {source['resource']!r}: {path}")

    body_source_ids = set(FOOTNOTE_RE.findall(body))
    for source_id in sorted(body_source_ids - source_ids):
        errors.append(f"footnote {source_id!r} has no sources entry: {path}")
    for source_id in sorted(source_ids - set(FOOTNOTE_RE.findall(body))):
        warnings.append(f"source {source_id!r} is not cited in body: {path}")

    profile = data.get("x-lifekernel")
    if profile is not None:
        if not isinstance(profile, dict):
            errors.append(f"x-lifekernel must be a mapping: {path}")
        else:
            for key in ("period", "period_id", "start", "end", "coverage"):
                if not profile.get(key):
                    errors.append(f"x-lifekernel missing {key!r}: {path}")
            period = profile.get("period")
            expected_types = {
                "day": ("Daily Fact Record", "Daily Analysis"),
                "week": ("Weekly Fact Record", "Weekly Analysis"),
                "month": ("Monthly Fact Record", "Monthly Analysis"),
                "year": ("Yearly Fact Record", "Yearly Analysis"),
            }
            if period not in expected_types:
                errors.append(f"unsupported x-lifekernel period {period!r}: {path}")
            else:
                fact_type, analysis_type = expected_types[period]
                concept_type = str(data.get("type", ""))
                if concept_type == analysis_type:
                    expected_fact = path.with_name(path.name.replace("-analysis.md", "-facts.md")).resolve()
                    if len(sources) != 1 or len(local_sources) != 1 or local_sources[0] != expected_fact:
                        errors.append(f"analysis must cite only its matching facts concept: {path}")
                elif concept_type == fact_type:
                    source_root = None
                    if period in {"week", "month"}:
                        source_root = (bundle / "days").resolve()
                    elif period == "year":
                        source_root = (bundle / "months").resolve()
                    if source_root and any(
                        source_root not in source.parents or not source.name.endswith("-facts.md")
                        for source in local_sources
                    ):
                        errors.append(f"{period} facts contain a source from the wrong layer: {path}")
                    if period in {"week", "month", "year"}:
                        try:
                            expected_count = 12 if period == "year" else (
                                date.fromisoformat(str(profile["end"]))
                                - date.fromisoformat(str(profile["start"]))
                            ).days
                        except (KeyError, ValueError):
                            expected_count = -1
                        if len(set(local_sources)) != expected_count:
                            errors.append(
                                f"{period} facts must cite all {expected_count} lower-period inputs: {path}"
                            )
                else:
                    errors.append(f"type {concept_type!r} does not match period {period!r}: {path}")
    return errors, warnings


def validate_bundle(bundle: Path, selected: Iterable[Path] | None = None) -> tuple[list[str], list[str]]:
    errors: list[str] = []
    warnings: list[str] = []
    paths = list(selected) if selected is not None else [
        path
        for path in sorted(bundle.rglob("*.md"))
        if path.relative_to(bundle).parts[0] not in RESERVED_DIRECTORIES
    ]
    for path in paths:
        if path.name in RESERVED_MARKDOWN:
            continue
        concept_errors, concept_warnings = validate_concept(path, bundle)
        errors.extend(concept_errors)
        warnings.extend(concept_warnings)
    return errors, warnings


def main() -> int:
    parser = argparse.ArgumentParser(description="Validate the LifeKernel OKF bundle")
    parser.add_argument("--bundle", default="feishu/logs")
    parser.add_argument("--json", action="store_true")
    args = parser.parse_args()
    bundle = Path(args.bundle).resolve()
    errors, warnings = validate_bundle(bundle)
    result: dict[str, Any] = {
        "ok": not errors,
        "bundle": str(bundle),
        "errors": errors,
        "warnings": warnings,
    }
    if args.json:
        print(json.dumps(result, ensure_ascii=False, indent=2))
    else:
        print(f"OKF bundle: {bundle}")
        print(f"errors: {len(errors)}, warnings: {len(warnings)}")
        for message in errors:
            print(f"ERROR: {message}")
        for message in warnings:
            print(f"WARNING: {message}")
    return 0 if not errors else 1


if __name__ == "__main__":
    raise SystemExit(main())
