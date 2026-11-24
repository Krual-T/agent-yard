#!/usr/bin/env python3
"""Collect one immutable day of Lark evidence and draft artifacts."""

from __future__ import annotations

import argparse
import json
import os
import shutil
import subprocess
import sys
from datetime import date, datetime, timedelta
from pathlib import Path

import yaml

from daily_storage import day_lock, read_metadata
import daily_storage

from report_common import (
    archived_resource,
    archived_source_path,
    daily_evidence_dir,
    day_window,
    day_output_paths,
    file_inventory,
    latest_completed_day,
    load_evidence_manifest,
    now_local,
    parse_frontmatter,
    project_relative,
    relative_resource,
    relocated_evidence,
    resolve_stored_path,
    select_latest,
    sha256_file,
    stat_archived_resources,
    unique_source_ids,
    write_json,
)


def inspect_daily_baseline(
    report_root: Path,
    project_root: Path,
    target: date,
) -> tuple[dict[str, str] | None, str, str]:
    baseline_path = day_output_paths(report_root, target - timedelta(days=1))[0]
    if not baseline_path.exists():
        return None, "missing", ""
    try:
        frontmatter, _ = parse_frontmatter(baseline_path)
        profile = frontmatter.get("x-lifekernel") or {}
        if frontmatter.get("type") != "Daily Fact Record":
            raise ValueError("baseline is not a Daily Fact Record")
        if profile.get("coverage") != "complete" or frontmatter.get("status") != "stable":
            raise ValueError("baseline is not stable with complete coverage")
        return (
            {
                "path": project_relative(baseline_path, project_root),
                "resource": relative_resource(baseline_path, day_output_paths(report_root, target)[0]),
                "title": str(frontmatter.get("title") or baseline_path.stem),
                "status": "stable",
            },
            "available",
            "",
        )
    except Exception as exc:
        return None, "invalid", str(exc)


def raw_failures(raw_dir: Path) -> list[dict[str, str]]:
    failures = []
    reported_outputs = set()
    for path in sorted(raw_dir.glob("*.json")):
        try:
            data = json.loads(path.read_text(encoding="utf-8"))
        except Exception as exc:
            failures.append({"path": path.name, "error": f"invalid JSON: {exc}"})
            continue
        if not isinstance(data, dict):
            continue
        if path.name == "_meta.json":
            reported_outputs.update(name for name in data.get("failed_outputs", []) if isinstance(name, str))
        error = data.get("_error")
        if data.get("ok") is False:
            error = error or data.get("error") or data.get("message") or "ok=false"
        if error:
            failures.append({"path": path.name, "error": str(error)})
        if path.name == "raw_weekly_context.json":
            release = data.get("release", {})
            release_fetch = release.get("fetch", {}) if isinstance(release, dict) else {}
            release_doc = release.get("document", {}) if isinstance(release, dict) else {}
            release_content = release_doc.get("content", "") if isinstance(release_doc, dict) else ""
            if release_fetch.get("ok") is False or not str(release_content).strip():
                release_error = (
                    release_fetch.get("_error")
                    or release_fetch.get("error")
                    or "release document has no readable content"
                )
                failures.append({"path": path.name, "error": str(release_error)})
    known_outputs = {failure["path"] for failure in failures}
    failures.extend({"path": name, "error": "source reader reported incomplete output"}
                    for name in sorted(reported_outputs - known_outputs))
    return failures


def weekly_context_gaps(raw_dir: Path) -> list[str]:
    """Report supplemental Friday context gaps without hiding a usable Release."""
    path = raw_dir / "raw_weekly_context.json"
    if not path.exists():
        return []
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except Exception:
        return ["raw_weekly_context.json could not be parsed"]

    gaps = [str(item) for item in data.get("warnings", []) if item]
    weekly = data.get("weekly_report", {})
    document = weekly.get("document", {}) if isinstance(weekly, dict) else {}
    content = str(document.get("content") or "") if isinstance(document, dict) else ""
    normalized = content.strip().lstrip("#").strip().lower()
    if not normalized or normalized == "release":
        gaps.append("固定周报入口只有标题，未获取到可用正文")
    return list(dict.fromkeys(gaps))


def supplemental_drafts(day_root: Path) -> list[Path]:
    """Return user-supplied Markdown evidence recorded before collection."""
    supplements_dir = day_root / "supplements"
    if not supplements_dir.exists():
        return []
    return sorted(path for path in supplements_dir.rglob("*.md") if path.is_file())


def stage_supplements(project: Path, day_root: Path, staging: Path, reused_manifest: Path | None = None) -> list[Path]:
    """Freeze local or previously archived user supplements into a new transaction."""
    origins = [reused_manifest.parents[2]] if reused_manifest is not None else []
    origins.append(day_root)
    sources: dict[Path, Path | str] = {}
    for origin in dict.fromkeys(origins):
        receipt = read_metadata(origin / "archive.json", required=False, local=False)
        if receipt:
            for record in receipt.get("supplements", []):
                if not resolve_stored_path(project, record["key"]).resolve().is_relative_to((origin / "supplements").resolve()):
                    continue  # Historical receipts can repeat a run's own immutable supplements.
                path = archived_source_path(project, record["uri"])
                if path.suffix == ".md":
                    sources[path.relative_to((origin / "supplements").resolve())] = record["uri"]
        selected_manifest = reused_manifest if reused_manifest is not None and reused_manifest.parents[2] == origin else None
        if selected_manifest is None:
            latest = select_latest(project, origin)
            if latest:
                selected_manifest = resolve_stored_path(project, latest["manifest"])
        if selected_manifest is not None:
            selected_manifest = selected_manifest.resolve()
            if selected_manifest.parent.parent != (origin / "runs").resolve():
                raise ValueError("supplement source run belongs to a different day")
            supplement_root = selected_manifest.parent / "supplements"
            for source in load_evidence_manifest(project, selected_manifest).get("draft_sources", []):
                path = resolve_stored_path(project, source["path"]).resolve()
                if path.is_relative_to(supplement_root) and path.suffix == ".md":
                    sources[path.relative_to(supplement_root)] = archived_resource(project, path) or path
        for path in supplemental_drafts(origin):
            sources[path.relative_to(origin / "supplements")] = path
    result = []
    for relative, source in sorted(sources.items()):
        destination = staging / "supplements" / relative
        if isinstance(source, Path):
            destination.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(source, destination)
        else:
            run_checked(["uv", "run", str(project / "scripts/object_store.py"),
                         "--config", str(daily_storage.CONFIG), "get", source, str(destination)])
        result.append(destination)
    return result


def resumable_context(
    day_root: Path,
    project_root: Path,
    target: date,
    start: datetime,
    end: datetime,
    expected_account_key: str,
    expected_account: dict,
) -> dict[str, object] | None:
    latest = select_latest(project_root, day_root)
    if latest is None:
        return None
    try:
        manifest_path = resolve_stored_path(project_root, str(latest["manifest"]))
        manifest = load_evidence_manifest(project_root, manifest_path)
    except (KeyError, OSError, ValueError):
        return None
    if manifest.get("status") not in {"complete", "partial"}:
        return None
    if manifest.get("date") != target.isoformat():
        return None
    if manifest.get("period") != {"start": start.isoformat(), "end": end.isoformat()}:
        return None
    facts_output = resolve_stored_path(project_root, str(manifest.get("facts_output") or ""))
    analysis_output = resolve_stored_path(project_root, str(manifest.get("analysis_output") or ""))
    if facts_output.is_file() or analysis_output.is_file():
        if manifest.get("schema_version", 2) < 3:
            return None
        if facts_output.is_file():
            published, _ = parse_frontmatter(facts_output)
            if (published.get("x-lifekernel") or {}).get("evidence_run") == manifest.get("run_id"):
                return None
    account = manifest.get("lark_account")
    if (
        manifest.get("lark_profile") != expected_account["lark_profile"]
        or not isinstance(account, dict)
        or account.get("key") != expected_account_key
        or any(account.get(field) != expected_account[field] for field in ("app_id", "open_id"))
    ):
        raise RuntimeError(f"resume evidence identity mismatch: {manifest_path}")
    manifest = relocated_evidence(manifest, project_root, facts_output.parents[4])
    resources = {source["path"]: None for source in manifest.get("draft_sources", [])
                 if source["path"].startswith("s3://")}
    archived_manifest = archived_resource(project_root, manifest_path)
    if archived_manifest:
        resources[archived_manifest] = None
    stat_archived_resources(project_root, resources)
    return {
        "phase": "sealed",
        "run_id": manifest.get("run_id"),
        "source_status": manifest.get("source_status", {}),
        "status": manifest["status"],
        "date": target.isoformat(),
        "period": manifest["period"],
        "manifest": archived_manifest or project_relative(manifest_path, project_root),
        "lark_profile": manifest.get("lark_profile", ""),
        "lark_account": manifest.get("lark_account"),
        "facts_output": manifest.get("facts_output"),
        "analysis_output": manifest.get("analysis_output"),
        "baseline": manifest.get("baseline"),
        "baseline_status": manifest.get("baseline_status", "missing"),
        "baseline_error": manifest.get("baseline_error", ""),
        "draft_sources": manifest.get("draft_sources", []),
        "failures": manifest.get("failures", []),
        "context_gaps": manifest.get("context_gaps", []),
        "precision_limits": manifest.get("precision_limits", []),
        "resumed": True,
    }


def has_partial_source_result(command: list[str]) -> bool:
    """Only known readers may return 1 with completed, usable partial output."""
    reader = Path(command[1]).name if len(command) > 1 else ""
    filename = {"export_raw.py": "_meta.json", "fetch_weekly_context.py": "raw_weekly_context.json"}.get(reader)
    if filename is None or "--output-dir" not in command:
        return False
    try:
        output = Path(command[command.index("--output-dir") + 1])
        value = json.loads((output / filename).read_text(encoding="utf-8"))
        if reader == "export_raw.py":
            if not value.get("failed_outputs") or not value.get("current_user", {}).get("open_id"):
                return False
            # Derived document wrappers can be ok=true even after every search failed.
            derived = {"raw_doc_contents.json", "raw_doc_comments.json", "raw_doc_versions.json"}
            for path in output.glob("raw*.json"):
                if path.name in derived:
                    continue
                record = json.loads(path.read_text(encoding="utf-8"))
                if (record.get("ok") is True and not record.get("_error")) or record.get("tasks") or record.get("messages"):
                    return True
            return False
        if not value.get("warnings"):
            return False
        responses = [value.get(section, {}).get("fetch", {}) for section in ("weekly_report", "release")]
        responses.extend(search.get("result", {}) for search in value.get("release", {}).get("searches", []))
        return any(response.get("ok") is True and not response.get("_error") for response in responses)
    except (OSError, ValueError, TypeError, AttributeError, IndexError):
        return False


def run_checked(command: list[str]) -> None:
    result = subprocess.run(command, check=False, stdout=sys.stderr, stderr=sys.stderr)
    if result.returncode == 1 and has_partial_source_result(command):
        return
    if result.returncode:
        raise RuntimeError(f"command failed ({result.returncode}): {' '.join(command)}")


def copy_reused_feishu(project: Path, manifest_path: Path, manifest: dict, staging: Path) -> None:
    """Reuse only the original Feishu snapshot in the new collection transaction."""
    if not archived_resource(project, manifest_path):
        for name in ("raw", "drafts"):
            origin = manifest_path.parent / name
            if not origin.is_dir():
                raise RuntimeError(f"reused snapshot missing {name}")
            shutil.copytree(origin, staging / name, dirs_exist_ok=True)
        return
    records = [item for item in manifest.get("files", []) if Path(item["path"]).parts[0] in {"raw", "drafts"}]
    if not all(any(Path(item["path"]).parts[0] == name for item in records) for name in ("raw", "drafts")):
        raise RuntimeError("reused snapshot has no complete Feishu inventory")
    for item in records:
        relative = Path(item["path"])
        if ".." in relative.parts or relative.is_absolute():
            raise ValueError("invalid reused Feishu inventory path")
        resource = archived_resource(project, manifest_path.parent / relative)
        if not resource:
            raise ValueError(f"reused Feishu object has no archive receipt: {relative}")
        destination = staging / relative
        run_checked(["uv", "run", str(project / "scripts/object_store.py"),
                     "--config", str(daily_storage.CONFIG), "get", resource, str(destination)])
        if destination.stat().st_size != item["size"] or sha256_file(destination) != item["sha256"]:
            raise ValueError(f"reused Feishu object differs from sealed inventory: {relative}")


def periodic_report_account(accounts_path: Path, profile: str | None = None) -> tuple[str, dict]:
    """Resolve the sole permitted report identity without any external calls."""
    accounts_data = yaml.safe_load(accounts_path.read_text(encoding="utf-8")) or {}
    if not isinstance(accounts_data, dict):
        raise RuntimeError("accounts.yaml must be a mapping")
    defaults = accounts_data.get("defaults") or {}
    accounts = accounts_data.get("accounts") or {}
    if not isinstance(defaults, dict) or not isinstance(accounts, dict):
        raise RuntimeError("accounts.yaml defaults and accounts must be mappings")
    account_key = defaults.get("periodic_report")
    expected = accounts.get(account_key) if isinstance(account_key, str) else None
    if not isinstance(expected, dict) or not all(
        isinstance(expected.get(field), str) and expected[field].strip()
        for field in ("lark_profile", "app_id", "open_id")
    ):
        raise RuntimeError("defaults.periodic_report must select a fully defined account")
    allowed_profile = expected["lark_profile"]
    if profile is not None and profile != allowed_profile:
        raise RuntimeError(f"periodic report profile must be {allowed_profile!r}, got {profile!r}")
    matching = [
        (key, value)
        for key, value in accounts.items()
        if isinstance(value, dict) and value.get("lark_profile") == allowed_profile
    ]
    if len(matching) != 1:
        raise RuntimeError(f"profile {allowed_profile!r} is not uniquely defined in {accounts_path}")
    return account_key, expected


def verify_lark_identity(accounts_path: Path, profile: str | None = None) -> dict[str, str]:
    account_key, expected = periodic_report_account(accounts_path, profile)
    profile = expected["lark_profile"]
    command = [
        shutil.which("lark-cli") or "lark-cli",
        "--profile",
        profile,
        "auth",
        "status",
        "--json",
        "--verify",
    ]
    result = subprocess.run(command, capture_output=True, text=True, encoding="utf-8", check=False)
    if result.returncode:
        raise RuntimeError(result.stderr.strip() or result.stdout.strip() or "lark auth check failed")
    status = json.loads(result.stdout)
    user = (status.get("identities") or {}).get("user") or {}
    actual = (status.get("appId"), user.get("openId"))
    wanted = (expected.get("app_id"), expected.get("open_id"))
    user_status = user.get("status")
    refreshable = (
        user_status == "needs_refresh"
        and status.get("verified") is True
        and user.get("verified") is True
        and user.get("available") is True
    )
    if (user_status != "ready" and not refreshable) or actual != wanted:
        raise RuntimeError(
            f"lark identity mismatch for {profile!r}: expected {wanted}, got {actual}, "
            f"status={user_status!r}"
        )
    return {
        "key": account_key,
        "display_name": str(expected.get("display_name") or ""),
        "app_id": str(actual[0]),
        "open_id": str(actual[1]),
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="Collect one day of LifeKernel report evidence")
    parser.add_argument(
        "--date",
        help="Report cycle label (YYYY-MM-DD); the exact window comes from the schedule contract",
    )
    parser.add_argument("--report-root", default="wiki/journal")
    parser.add_argument("--config-dir", default="feishu")
    parser.add_argument("--lark-profile", help="Must match accounts.yaml defaults.periodic_report")
    parser.add_argument("--run-id")
    parser.add_argument("--prepare", action="store_true", help="Prepare native dialogue extraction jobs before sealing")
    parser.add_argument("--project-input-bytes", type=int, default=None,
                        help="Mandatory input byte budget per project extraction job; defaults to 96KiB")
    parser.add_argument("--recollect", action="store_true", help="Start a new transaction instead of resuming")
    parser.add_argument("--exclude-thread", action="append", default=[])
    parser.add_argument("--dialogue-snapshot", type=Path, help="Reuse a bounded dialogue snapshot for manual backfill")
    parser.add_argument("--reuse-feishu-manifest",
                        help="Explicitly reuse an immutable, identity/window-matched historical Feishu snapshot")
    parser.add_argument(
        "--resume-only",
        action="store_true",
        help="Return an existing compatible evidence transaction without collecting",
    )
    args = parser.parse_args()
    if args.project_input_bytes is not None and args.project_input_bytes <= 0:
        parser.error("--project-input-bytes must be positive")
    if args.resume_only and args.recollect:
        parser.error("--resume-only and --recollect are mutually exclusive")

    project_root = Path.cwd().resolve()
    report_root = (project_root / args.report_root).resolve()
    config_dir = (project_root / args.config_dir).resolve()
    accounts_path = config_dir / "身份" / "accounts.yaml"
    expected_account_key, expected_account = periodic_report_account(accounts_path, args.lark_profile)
    args.lark_profile = expected_account["lark_profile"]
    now = now_local()
    target = latest_completed_day(now) if not args.date else date.fromisoformat(args.date)
    start, end = day_window(target)
    run_id = args.run_id or now.strftime("%Y%m%dT%H%M%S%z")
    if not run_id or Path(run_id).name != run_id or run_id in {".", ".."}:
        parser.error("--run-id must be a single directory name")

    day_root = daily_evidence_dir(report_root, target)
    from project_dialogues import coverage_matches, source_config
    required_sources = source_config(target, include_pending=args.dialogue_snapshot is not None)
    needs_dialogues = bool(required_sources)
    if not args.recollect:
        candidates = sorted(day_root.glob(".incomplete-*/work_context.json"))
        legacy_day = project_root / "feishu/logs/evidence/daily" / f"{target:%Y/%m}" / target.isoformat()
        if report_root == project_root / "wiki/journal" and legacy_day != day_root:
            candidates += sorted(legacy_day.glob(".incomplete-*/work_context.json"))
        candidates = sorted({path.resolve() for path in candidates})
        if len(candidates) > 1:
            raise RuntimeError("multiple incomplete transactions; resolve explicitly before resuming")
        if candidates:
            from seal_day import load_context
            work = load_context(candidates[0].resolve())
            if any(job.get("kind") != "source-day" for job in work["extraction_jobs"]):
                raise RuntimeError("legacy batch preparation: use --recollect to prepare source-day jobs; old evidence is preserved")
            if any(not (Path(work["staging"]) / "project-dialogues" / job["source_id"] / "source-plan.json").is_file()
                   for job in work["extraction_jobs"]):
                raise RuntimeError("unplanned source-day preparation: use --recollect to prepare bounded jobs; old evidence is preserved")
            identity = work["lark_account"]
            if work["period"] != {"start": start.isoformat(), "end": end.isoformat()} or (
                identity.get("key") != expected_account_key or any(identity.get(k) != expected_account[k] for k in ("app_id", "open_id"))
            ):
                raise RuntimeError("prepared evidence identity/window mismatch")
            work_sources = source_config(target, include_pending=work.get("manual_dialogue_snapshot", False))
            if set(work["source_status"]) != {s["id"] for s in work_sources} or any(
                not coverage_matches(work["source_status"].get(s["id"], {}), s, current_contract=True) for s in work_sources
            ):
                raise RuntimeError("prepared evidence source contract changed; use --recollect; old evidence is preserved")
            print(json.dumps(work, ensure_ascii=False, indent=2))
            return 0
    existing = None if args.recollect else resumable_context(
        day_root, project_root, target, start, end, expected_account_key, expected_account
    )
    if existing:
        saved = load_evidence_manifest(project_root, resolve_stored_path(project_root, existing["manifest"]))
        saved_sources = source_config(target, include_pending=(args.dialogue_snapshot is not None
                                                              or saved.get("manual_dialogue_snapshot", False)))
        if set(saved.get("source_status", {})) != {s["id"] for s in saved_sources} or any(
            not coverage_matches(saved.get("source_status", {}).get(s["id"], {}), s) for s in saved_sources
        ):
            existing = None
    if existing is not None:
        print(json.dumps(existing, ensure_ascii=False, indent=2))
        return 0
    if args.resume_only:
        return 3

    os.environ["LIFEKERNEL_LARK_PROFILE"] = args.lark_profile
    reused = None
    if args.reuse_feishu_manifest:
        reuse_path = resolve_stored_path(project_root, args.reuse_feishu_manifest).resolve()
        official_runs = daily_evidence_dir(project_root / "wiki/journal", target) / "runs"
        if not any(reuse_path.is_relative_to(root.resolve()) for root in (day_root / "runs", official_runs)):
            raise RuntimeError("reuse must reference this day's immutable evidence run")
        reused = load_evidence_manifest(project_root, reuse_path)
        lark_account = reused.get("lark_account", {})
        if reused.get("period") != {"start": start.isoformat(), "end": end.isoformat()} or (
            lark_account.get("key") != expected_account_key or any(lark_account.get(k) != expected_account[k] for k in ("app_id", "open_id"))
        ):
            raise RuntimeError("reused evidence identity/window mismatch")
    else:
        lark_account = verify_lark_identity(accounts_path, args.lark_profile)

    runs_dir = day_root / "runs"
    final_run = runs_dir / run_id
    staging = day_root / f".incomplete-{run_id}"
    if final_run.exists() or staging.exists():
        raise SystemExit(f"run already exists: {run_id}")

    raw_dir = staging / "raw"
    drafts_dir = staging / "drafts"
    raw_dir.mkdir(parents=True)
    feishu_sources = Path(__file__).resolve().parents[1] / "sources/feishu"
    started_at = now.isoformat()

    try:
        if reused is not None:
            copy_reused_feishu(project_root, reuse_path, reused, staging)
        else:
            run_checked(
                [
                    sys.executable, str(feishu_sources / "export_raw.py"),
                    "--profile", args.lark_profile,
                    "--timezone", "Asia/Shanghai",
                    *[argument for kind in ("groups", "contacts", "docs", "tasks", "calendar", "meetings", "minutes")
                      for argument in ("--include", kind)],
                    "--start", start.isoformat(), "--end", end.isoformat(),
                    "--output-dir", str(raw_dir), "--config-dir", str(config_dir),
                ]
            )
        if reused is None and target.weekday() == 4:
            weekly_context = json.loads((feishu_sources / "weekly-context.json").read_text(encoding="utf-8"))
            run_checked(
                [
                    sys.executable,
                    str(feishu_sources / "fetch_weekly_context.py"),
                    "--profile", args.lark_profile,
                    "--weekly-report-doc", weekly_context["weekly_report_doc"],
                    "--release-query", weekly_context["release_query"],
                    "--release-keywords", weekly_context["release_keywords"],
                    "--release-offset-days", weekly_context["release_offset_days"],
                    "--week-start",
                    (target - timedelta(days=4)).isoformat(),
                    "--week-end",
                    (target + timedelta(days=1)).isoformat(),
                    "--output-dir",
                    str(raw_dir),
                ]
            )
        if reused is None:
            run_checked(
                [
                    sys.executable, str(feishu_sources / "extract_drafts.py"),
                    "--raw-dir", str(raw_dir), "--output-dir", str(drafts_dir),
                ]
            )
        supplemental_paths = stage_supplements(project_root, day_root, staging,
                                               reuse_path if reused is not None else None)
    except Exception as exc:
        write_json(
            staging / "manifest.json",
            {
                "schema_version": 2,
                "kind": "daily-evidence",
                "status": "failed",
                "date": target.isoformat(),
                "period": {"start": start.isoformat(), "end": end.isoformat()},
                "run_id": run_id,
                "lark_profile": args.lark_profile,
                "lark_account": lark_account,
                "started_at": started_at,
                "failed_at": now_local().isoformat(),
                "error": str(exc),
            },
        )
        raise

    if args.prepare or needs_dialogues:
        from project_dialogues import prepare_sources
        period = {"start": start.isoformat(), "end": end.isoformat()}
        registry = project_root / ".agents/skills/memory-pack/periodic-review/sources/codex/excluded-threads.json"
        excluded = set(args.exclude_thread)
        if registry.exists():
            excluded.update(json.loads(registry.read_text()).get("thread_ids", []))
        if os.environ.get("CODEX_THREAD_ID"):
            excluded.add(os.environ["CODEX_THREAD_ID"])
        write_json(registry, {"thread_ids": sorted(excluded)})
        budget = {"max_input_bytes": args.project_input_bytes} if args.project_input_bytes is not None else {}
        jobs, source_status = prepare_sources(staging, target, period, sorted(excluded), args.dialogue_snapshot, **budget)
        work_path = staging / "work_context.json"
        work = {"phase": "prepared", "date": target.isoformat(), "period": period, "run_id": run_id,
                "staging": str(staging), "work_context": str(work_path), "project_root": str(project_root),
                "report_root": str(report_root), "accounts_path": str(accounts_path), "started_at": started_at,
                "manual_dialogue_snapshot": args.dialogue_snapshot is not None,
                "lark_profile": args.lark_profile, "lark_account": lark_account,
                "extraction_jobs": jobs, "source_status": source_status,
                "facts_output": project_relative(day_output_paths(report_root, target)[0], project_root),
                "analysis_output": project_relative(day_output_paths(report_root, target)[1], project_root),
                "precision_limits": reused.get("precision_limits", []) if reused else [
                    "Drive filters are hour-aggregated; sub-hour boundaries may include adjacent activity."]}
        if reused:
            work["reused_feishu_manifest"] = project_relative(reuse_path, project_root)
        write_json(work_path, work)
        print(json.dumps(work, ensure_ascii=False, indent=2))
        return 0

    facts_output, analysis_output = day_output_paths(report_root, target)
    baseline, baseline_status, baseline_error = inspect_daily_baseline(
        report_root,
        project_root,
        target,
    )
    draft_paths = sorted(drafts_dir.glob("*.md"))
    failures = raw_failures(raw_dir)
    context_gaps = weekly_context_gaps(raw_dir)
    manifest = {
        "schema_version": 2,
        "kind": "daily-evidence",
        "status": "complete" if not failures else "partial",
        "coverage": "complete" if not failures else "partial",
        "date": target.isoformat(),
        "period": {"start": start.isoformat(), "end": end.isoformat()},
        "run_id": run_id,
        "lark_profile": args.lark_profile,
        "lark_account": lark_account,
        "started_at": started_at,
        "completed_at": now_local().isoformat(),
        "failures": failures,
        "context_gaps": context_gaps,
        "precision_limits": [
            "Drive edit/comment filters are hour-aggregated by the upstream service; "
            "sub-hour boundaries may include adjacent document activity.",
        ],
        "files": file_inventory(staging),
        "facts_output": project_relative(facts_output, project_root),
        "analysis_output": project_relative(analysis_output, project_root),
        "baseline": baseline,
        "baseline_status": baseline_status,
        "baseline_error": baseline_error,
        "draft_sources": [],
    }

    manifest_path = final_run / "manifest.json"
    for source_id, draft_path in unique_source_ids([*draft_paths, *supplemental_paths]):
        final_draft = (
            final_run / draft_path.relative_to(staging)
            if draft_path.is_relative_to(staging)
            else draft_path
        )
        manifest["draft_sources"].append(
            {
                "id": source_id,
                "path": project_relative(final_draft, project_root),
                "resource": relative_resource(final_draft, facts_output),
            }
        )
    with day_lock(day_root):
        runs_dir.mkdir(parents=True, exist_ok=True)
        write_json(staging / "manifest.json", manifest)
        staging.rename(final_run)
        pointer = day_root / "latest.json"
        temporary = pointer.with_name(".latest.json.tmp")
        write_json(temporary, {"run_id": run_id, "manifest": project_relative(manifest_path, project_root),
                               "status": manifest["status"]})
        temporary.replace(pointer)
    print(
        json.dumps(
            {
                "phase": "sealed",
                "run_id": run_id,
                "status": manifest["status"],
                "date": target.isoformat(),
                "period": manifest["period"],
                "manifest": project_relative(manifest_path, project_root),
                "lark_profile": args.lark_profile,
                "lark_account": lark_account,
                "facts_output": manifest["facts_output"],
                "analysis_output": manifest["analysis_output"],
                "baseline": baseline,
                "baseline_status": baseline_status,
                "baseline_error": baseline_error,
                "draft_sources": manifest["draft_sources"],
                "failures": failures,
                "context_gaps": context_gaps,
                "precision_limits": manifest["precision_limits"],
            },
            ensure_ascii=False,
            indent=2,
        )
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
