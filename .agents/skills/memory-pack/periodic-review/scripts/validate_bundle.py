#!/usr/bin/env python3
"""Validate the LifeKernel OKF bundle and its local or archived provenance links."""

from __future__ import annotations

import argparse
import json
import re
from datetime import date, timedelta
from pathlib import Path
from typing import Any, Iterable

from daily_storage import StorageError

from report_common import (
    RESERVED_DIRECTORIES,
    RESERVED_MARKDOWN,
    archived_source_path,
    _object_reference,
    daily_evidence_dir,
    load_evidence_manifest,
    parse_frontmatter,
    parse_timestamp,
    period_window_for_id,
    resolve_stored_path,
    stat_archived_resources,
    WINDOW_CONTRACT_EFFECTIVE_AT,
)


URL_RE = re.compile(r"^[a-z][a-z0-9+.-]*://", re.IGNORECASE)
NON_COMMONMARK_CITATION_RE = re.compile(r"\[\*?\^[^\]]+\*?\]")
INLINE_LINK_RE = re.compile(
    r"(?<!!)\[([^\]\n]+)\]\((?:<([^>\n]+)>|([^\s)\n]+))"
    r"(?:\s+(?:\"[^\"\n]*\"|'[^'\n]*'|\([^)]*\)))?\)"
)

LEGACY_IMPORT_PROFILE = "legacy-import/v1"


def resolve_resource(document: Path, bundle: Path, resource: str) -> Path | None:
    if URL_RE.match(resource):
        return None
    if resource.startswith("/"):
        return bundle / resource.lstrip("/")
    return document.parent / resource


def has_heading(body: str, heading: str) -> bool:
    return re.search(rf"(?m)^{re.escape(heading)}\s*$", body) is not None


def expected_baseline_path(bundle: Path, period: str, profile: dict[str, Any]) -> Path | None:
    try:
        if period == "week":
            match = re.fullmatch(r"(\d{4})-W(\d{2})", str(profile["period_id"]))
            if not match:
                return None
            current = date.fromisocalendar(int(match.group(1)), int(match.group(2)), 1)
            previous = current - timedelta(days=7)
            iso_year, iso_week, _ = previous.isocalendar()
            return (
                bundle / "weeks" / str(iso_year) / f"{iso_year}-W{iso_week:02d}" / "facts.md"
            ).resolve()
        if period == "month":
            current = date.fromisoformat(f"{profile['period_id']}-01")
            previous = current - timedelta(days=1)
            return (
                bundle / "months" / str(previous.year) / f"{previous:%Y-%m}" / "facts.md"
            ).resolve()
        if period == "year":
            return (bundle / "years" / str(int(profile["period_id"]) - 1) / "facts.md").resolve()
    except (KeyError, TypeError, ValueError):
        return None
    return None


def expected_concept_path(
    bundle: Path,
    period: str,
    period_id: str,
    filename: str,
) -> Path | None:
    try:
        if period == "day":
            target = date.fromisoformat(period_id)
            return (
                bundle
                / "days"
                / str(target.year)
                / f"{target.month:02d}"
                / period_id
                / filename
            ).resolve()
        if period == "week":
            match = re.fullmatch(r"(\d{4})-W\d{2}", period_id)
            if not match:
                return None
            return (bundle / "weeks" / match.group(1) / period_id / filename).resolve()
        if period == "month":
            match = re.fullmatch(r"(\d{4})-\d{2}", period_id)
            if not match:
                return None
            return (bundle / "months" / match.group(1) / period_id / filename).resolve()
        if period == "year" and re.fullmatch(r"\d{4}", period_id):
            return (bundle / "years" / period_id / filename).resolve()
    except ValueError:
        return None
    return None


def validate_v2_body(path: Path, period: str, concept_type: str, body: str) -> list[str]:
    errors = []
    if concept_type.endswith("Fact Record"):
        required_headings = ("## 数据覆盖与缺口",) if period == "day" else (
            "## 遗留事项状态", "## 数据覆盖与缺口"
        )
        for heading in required_headings:
            if not has_heading(body, heading):
                errors.append(f"v2 facts missing heading {heading!r}: {path}")
        topics = list(re.finditer(r"(?m)^## 主题:\s*(\S.*?)\s*$", body))
        if not topics:
            errors.append(f"v2 facts require at least one topic section: {path}")
        for topic in topics:
            next_heading = re.search(r"(?m)^##\s", body[topic.end() :])
            end = topic.end() + next_heading.start() if next_heading else len(body)
            content = body[topic.end() : end]
            for heading in ("### 时间线", "### 当前状态"):
                if not has_heading(content, heading):
                    errors.append(
                        f"v2 facts topic {topic.group(1)!r} missing heading {heading!r}: {path}"
                    )
        return errors

    if not body.strip():
        errors.append(f"v2 analysis body is empty: {path}")
    return errors


def validate_concept(path: Path, bundle: Path, *, check_objects: bool = True) -> tuple[list[str], list[str]]:
    errors: list[str] = []
    warnings: list[str] = []
    try:
        data, body = parse_frontmatter(path)
    except Exception as exc:
        return [str(exc)], warnings
    if not str(data.get("type", "")).strip():
        errors.append(f"missing type: {path}")
    profile = data.get("x-lifekernel")
    generated = data.get("generated")
    if generated is not None and (
        not isinstance(generated, dict) or not generated.get("by")
        or (profile is not None and not generated.get("at"))
    ):
        required = "by and at" if profile is not None else "by"
        errors.append(f"generated requires {required}: {path}")
    status = data.get("status", "stable")
    if status not in {"draft", "stable", "deprecated"}:
        errors.append(f"invalid status {status!r}: {path}")

    if NON_COMMONMARK_CITATION_RE.search(body):
        errors.append(f"footnote-like citations are not CommonMark; use inline links: {path}")

    generic_objects: dict[str, int | None] = {}
    source_ids: set[str] = set()
    local_sources: list[Path] = []
    source_records: list[tuple[dict[str, Any], Path | str]] = []
    archived_sources: list[Path] = []
    project = bundle.parent.parent if bundle.name == "logs" and bundle.parent.name == "wiki" else bundle.parent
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
            if str(source["resource"]).startswith("/"):
                errors.append(f"local source paths must be relative: {path}")
            target = target.resolve()
            local_sources.append(target)
            source_records.append((source, target))
            if not target.exists():
                errors.append(f"missing local source {source['resource']!r}: {path}")
        else:
            source_records.append((source, str(source["resource"])))
            if str(source["resource"]).startswith("s3://"):
                try:
                    resource = str(source["resource"])
                    _object_reference(resource)
                    if profile is not None:
                        archived_sources.append(archived_source_path(project, resource))
                    else:
                        generic_objects[resource] = None
                except (OSError, ValueError, KeyError, TypeError) as exc:
                    errors.append(f"invalid archived source ({exc}): {path}")

    inline_links = INLINE_LINK_RE.findall(body)
    cited_resources = {
        angle_destination or plain_destination
        for _, angle_destination, plain_destination in inline_links
    }
    for source, destination in source_records:
        if str(source["resource"]) not in cited_resources:
            warnings.append(f"source {source.get('id')!r} is not linked in body: {path}")

    if check_objects and generic_objects:
        try:
            stat_archived_resources(project, generic_objects)
        except (OSError, ValueError, KeyError, TypeError, StorageError) as exc:
            errors.append(f"source object unavailable ({exc}): {path}")
    if profile is not None:
        if not isinstance(profile, dict):
            errors.append(f"x-lifekernel must be a mapping: {path}")
        else:
            for key in ("period", "period_id", "start", "end", "coverage"):
                if not profile.get(key):
                    errors.append(f"x-lifekernel missing {key!r}: {path}")
            period = profile.get("period")
            try:
                period_start = parse_timestamp(str(profile["start"]))
                period_end = parse_timestamp(str(profile["end"]))
                if period_end <= period_start:
                    errors.append(f"x-lifekernel end must be later than start: {path}")
            except (KeyError, TypeError, ValueError):
                period_start = None
                period_end = None
                errors.append(f"x-lifekernel start/end must be ISO date or datetime: {path}")
            if period in {"day", "week", "month", "year"}:
                try:
                    expected_start, expected_end = period_window_for_id(
                        str(period), str(profile["period_id"])
                    )
                    if expected_start >= WINDOW_CONTRACT_EFFECTIVE_AT and (
                        period_start,
                        period_end,
                    ) != (expected_start, expected_end):
                        errors.append(
                            "x-lifekernel window does not match the schedule contract: "
                            f"{path}"
                        )
                except (KeyError, TypeError, ValueError):
                    pass
            legacy_import = profile.get("profile") == LEGACY_IMPORT_PROFILE
            if legacy_import:
                if period != "week":
                    errors.append(f"legacy import profile only supports week concepts: {path}")
                if not str(profile.get("migrated_from", "")).strip():
                    errors.append(f"legacy import missing 'migrated_from': {path}")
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
                if period == "day":
                    from daily_review import publication_errors
                    try:
                        review_errors = publication_errors(
                            bundle, date.fromisoformat(str(profile["period_id"])), profile, sources,
                            facts=concept_type == fact_type,
                        )
                        errors.extend(f"{message}: {path}" for message in review_errors)
                    except (KeyError, ValueError, TypeError):
                        errors.append(f"invalid daily review date: {path}")
                expected_filename = {
                    fact_type: "facts.md",
                    analysis_type: "analysis.md",
                    "Weekly Brief": "brief.md",
                }.get(concept_type)
                expected_path = (
                    expected_concept_path(
                        bundle,
                        str(period),
                        str(profile.get("period_id", "")),
                        expected_filename,
                    )
                    if expected_filename
                    else None
                )
                if expected_path is not None and path.resolve() != expected_path:
                    errors.append(f"concept is outside its period directory: {path}")
                if concept_type == analysis_type:
                    expected_fact = path.with_name("facts.md").resolve()
                    if len(sources) != 1 or len(local_sources) != 1 or local_sources[0] != expected_fact:
                        errors.append(f"analysis must cite only its matching facts concept: {path}")
                elif concept_type == fact_type:
                    if period == "day" and (profile.get("evidence_run") is not None or archived_sources):
                        try:
                            target = date.fromisoformat(str(profile["period_id"]))
                            day_root = daily_evidence_dir(bundle, target).resolve()
                            if any(not source.is_relative_to(day_root) for source in archived_sources):
                                raise ValueError("archived source belongs to a different day")
                            referenced_runs = {source.relative_to(day_root).parts[1] for source in archived_sources
                                               if source.relative_to(day_root).parts[0] == "runs"}
                            run_id = str(profile.get("evidence_run") or next(iter(referenced_runs), ""))
                            if not run_id or Path(run_id).name != run_id or run_id in {".", ".."}:
                                raise ValueError("invalid run id")
                            if referenced_runs - {run_id}:
                                raise ValueError("archived source belongs to a different evidence run")
                            manifest_path = day_root / "runs" / run_id / "manifest.json"
                            manifest = load_evidence_manifest(project, manifest_path)
                            if archived_sources and (manifest.get("run_id") != run_id
                                                     or manifest.get("date") != target.isoformat()):
                                raise ValueError("archive does not match this daily evidence run")
                            # YAML may decode historical unquoted dates/timestamps as objects;
                            # compare their original windows, without imposing a newer boundary.
                            evidence_period = manifest.get("period") or {}
                            if (parse_timestamp(str(evidence_period["start"])),
                                parse_timestamp(str(evidence_period["end"]))) != (period_start, period_end):
                                raise ValueError("evidence window mismatch")
                            if manifest.get("status") != profile.get("coverage"):
                                raise ValueError("evidence coverage mismatch")
                            draft_paths = {resolve_stored_path(project, source["path"]).resolve()
                                           for source in manifest.get("draft_sources", [])}
                            if any(source.is_relative_to(day_root / "supplements") and source not in draft_paths
                                   for source in archived_sources):
                                raise ValueError("supplement is not a source of this evidence run")
                            from project_dialogues import source_config
                            # Sealed evidence retains its collection contract across rollout.
                            # The due-period scanner separately checks today's required coverage.
                            registered = set(manifest.get("source_status", {}))
                            required = set(manifest.get("required_sources", registered))
                            allowed = {s["id"] for s in source_config(target, include_pending=True)}
                            if registered != required or not required.issubset(allowed):
                                raise ValueError("missing required sources")
                        except (OSError, ValueError, KeyError, TypeError) as exc:
                            errors.append(f"invalid daily evidence binding ({exc}): {path}")
                    if legacy_import:
                        resources = [
                            str(source.get("resource", ""))
                            for source in sources
                            if isinstance(source, dict)
                        ]
                        if (
                            len(sources) != 1
                            or local_sources
                            or not resources
                            or not resources[0].startswith("legacy://")
                        ):
                            errors.append(
                                f"legacy facts must cite exactly one legacy:// origin: {path}"
                            )
                    else:
                        source_root = None
                        if period in {"week", "month"}:
                            source_root = (bundle / "days").resolve()
                        elif period == "year":
                            source_root = (bundle / "months").resolve()
                        baseline_path = expected_baseline_path(bundle, period, profile)
                        baseline_sources = [source for source in local_sources if source == baseline_path]
                        lower_sources = [source for source in local_sources if source != baseline_path]
                        if len(baseline_sources) > 1:
                            errors.append(f"{period} facts cite the prior-period baseline more than once: {path}")
                        if baseline_sources and profile.get("profile") == "periodic-review/v2":
                            baseline_ids = []
                            for source in sources:
                                if not isinstance(source, dict) or not source.get("resource"):
                                    continue
                                resolved = resolve_resource(path, bundle, str(source["resource"]))
                                if resolved is not None and resolved.resolve() == baseline_path:
                                    baseline_ids.append(source.get("id"))
                            if baseline_ids != ["period-baseline"]:
                                errors.append(
                                    f"v2 {period} baseline source id must be 'period-baseline': {path}"
                                )
                        if source_root and any(
                            source_root not in source.parents or source.name != "facts.md"
                            for source in lower_sources
                        ):
                            errors.append(f"{period} facts contain a source from the wrong layer: {path}")
                        if period in {"week", "month", "year"}:
                            from report_common import build_period_spec, now_local
                            try:
                                if period == "year":
                                    expected_count = 12
                                elif period_start is not None and period_end is not None and period_start < WINDOW_CONTRACT_EFFECTIVE_AT:
                                    expected_count = (period_end - period_start).days
                                else:
                                    expected_count = len(build_period_spec(
                                        bundle, str(period), str(profile["period_id"]), now_local()
                                    ).input_paths)
                            except (KeyError, ValueError, TypeError):
                                expected_count = -1
                            if len(set(lower_sources)) != expected_count:
                                errors.append(
                                    f"{period} facts must cite all {expected_count} lower-period inputs: {path}"
                                )
                elif legacy_import and period == "week" and concept_type == "Weekly Brief":
                    expected_fact = path.with_name("facts.md").resolve()
                    if len(sources) != 1 or len(local_sources) != 1 or local_sources[0] != expected_fact:
                        errors.append(f"weekly brief must cite only its matching facts concept: {path}")
                else:
                    errors.append(f"type {concept_type!r} does not match period {period!r}: {path}")
                if profile.get("profile") == "periodic-review/v2":
                    errors.extend(validate_v2_body(path, str(period), concept_type, body))
    return errors, warnings


def validate_bundle(bundle: Path, selected: Iterable[Path] | None = None) -> tuple[list[str], list[str]]:
    errors: list[str] = []
    warnings: list[str] = []
    archived_resources: dict[str, int | None] = {}
    paths = list(selected) if selected is not None else [
        path
        for path in sorted(bundle.rglob("*.md"))
        if path.relative_to(bundle).parts[0] not in RESERVED_DIRECTORIES
    ]
    for path in paths:
        if path.name in RESERVED_MARKDOWN:
            continue
        try:
            concept_errors, concept_warnings = validate_concept(path, bundle, check_objects=False)
        except StorageError as exc:
            errors.append(str(exc))
            break
        errors.extend(concept_errors)
        warnings.extend(concept_warnings)
        if not concept_errors:
            metadata, _ = parse_frontmatter(path)
            for source in metadata.get("sources", []):
                resource = str(source.get("resource", ""))
                if resource.startswith("s3://"):
                    archived_resources[resource] = None
    if not errors and archived_resources:
        project = bundle.parent.parent if bundle.name == "logs" and bundle.parent.name == "wiki" else bundle.parent
        try:
            stat_archived_resources(project, archived_resources)
        except (OSError, ValueError, KeyError, TypeError, StorageError) as exc:
            errors.append(str(exc))
    return errors, warnings


def main() -> int:
    parser = argparse.ArgumentParser(description="Validate the LifeKernel OKF bundle")
    parser.add_argument("--bundle", default="wiki/logs")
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
