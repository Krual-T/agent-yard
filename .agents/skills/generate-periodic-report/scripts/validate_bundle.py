#!/usr/bin/env python3
"""Validate the LifeKernel OKF bundle and its local provenance links."""

from __future__ import annotations

import argparse
import json
import re
from datetime import date, timedelta
from pathlib import Path
from typing import Any, Iterable

from report_common import RESERVED_DIRECTORIES, RESERVED_MARKDOWN, parse_frontmatter


URL_RE = re.compile(r"^[a-z][a-z0-9+.-]*://", re.IGNORECASE)
NON_COMMONMARK_CITATION_RE = re.compile(r"\[\*?\^[^\]]+\*?\]")
INLINE_LINK_RE = re.compile(
    r"(?<!!)\[([^\]\n]+)\]\((?:<([^>\n]+)>|([^\s)\n]+))"
    r"(?:\s+(?:\"[^\"\n]*\"|'[^'\n]*'|\([^)]*\)))?\)"
)

ANALYSIS_HEADINGS = {
    "day": (
        "## 总览",
        "## 今日结果",
        "## 关键决定与判断",
        "## 风险与未闭环",
        "## 明日接续",
        "## 协作观察",
        "## 数据覆盖与限制",
    ),
    "week": (
        "## 总览",
        "## 主题分析",
        "## 个人投入与关键判断",
        "## 协作与沟通观察",
        "## 跨主题风险与优先级",
        "## 下一周计划",
        "## 数据覆盖与限制",
    ),
    "month": (
        "## 总览",
        "## 主题演进",
        "## 结果与投入结构",
        "## 反复问题与系统性模式",
        "## 重要决定与调整",
        "## 协作关系观察",
        "## 下月重点与停止清单",
        "## 数据覆盖与限制",
    ),
    "year": (
        "## 年度总览",
        "## 目标与项目轨迹",
        "## 重大成果与转折",
        "## 决定、调整与放弃",
        "## 能力与工作方式变化",
        "## 关系与协作变化",
        "## 经验与长期知识候选",
        "## 下一年度主题与约束",
        "## 数据覆盖与限制",
    ),
}

WEEKLY_TOPIC_DIMENSIONS = (
    "相关人物与角色:",
    "事实依据:",
    "行动过程:",
    "产出与影响:",
    "当前状态:",
    "风险与阻塞:",
    "下一周期行动:",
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
        start = date.fromisoformat(str(profile["start"]))
        if period == "week":
            previous = start - timedelta(days=7)
            iso_year, iso_week, _ = previous.isocalendar()
            return (
                bundle / "weeks" / str(iso_year) / f"{iso_year}-W{iso_week:02d}" / "facts.md"
            ).resolve()
        if period == "month":
            previous = start - timedelta(days=1)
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
        for heading in ("## 遗留事项状态", "## 数据覆盖与缺口"):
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

    positions = []
    for heading in ANALYSIS_HEADINGS.get(period, ()):
        match = re.search(rf"(?m)^{re.escape(heading)}\s*$", body)
        if not match:
            errors.append(f"v2 analysis missing heading {heading!r}: {path}")
        else:
            positions.append((heading, match.start()))
    if positions and [position for _, position in positions] != sorted(
        position for _, position in positions
    ):
        errors.append(f"v2 analysis headings are out of order: {path}")

    if period == "week" and has_heading(body, "## 主题分析"):
        match = re.search(r"(?ms)^## 主题分析\s*$\n(.*?)(?=^##\s|\Z)", body)
        topic_body = match.group(1) if match else ""
        topics = re.findall(r"(?ms)^###\s+(.+?)\s*$\n(.*?)(?=^###\s|\Z)", topic_body)
        if not topics:
            errors.append(f"v2 weekly analysis requires topic subsections: {path}")
        for title, content in topics:
            for dimension in WEEKLY_TOPIC_DIMENSIONS:
                if dimension not in content:
                    errors.append(
                        f"v2 weekly topic {title!r} missing dimension {dimension!r}: {path}"
                    )
    return errors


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

    if NON_COMMONMARK_CITATION_RE.search(body):
        errors.append(f"footnote-like citations are not CommonMark; use inline links: {path}")

    source_ids: set[str] = set()
    local_sources: list[Path] = []
    source_records: list[tuple[dict[str, Any], Path | str]] = []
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

    inline_links = INLINE_LINK_RE.findall(body)
    cited_resources = {
        angle_destination or plain_destination
        for _, angle_destination, plain_destination in inline_links
    }
    for source, destination in source_records:
        if str(source["resource"]) not in cited_resources:
            warnings.append(f"source {source.get('id')!r} is not linked in body: {path}")

    profile = data.get("x-lifekernel")
    if profile is not None:
        if not isinstance(profile, dict):
            errors.append(f"x-lifekernel must be a mapping: {path}")
        else:
            for key in ("period", "period_id", "start", "end", "coverage"):
                if not profile.get(key):
                    errors.append(f"x-lifekernel missing {key!r}: {path}")
            period = profile.get("period")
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
                            try:
                                expected_count = 12 if period == "year" else (
                                    date.fromisoformat(str(profile["end"]))
                                    - date.fromisoformat(str(profile["start"]))
                                ).days
                            except (KeyError, ValueError):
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
