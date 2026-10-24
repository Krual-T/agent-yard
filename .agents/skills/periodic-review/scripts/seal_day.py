#!/usr/bin/env python3
"""Accept native extraction jobs and atomically seal a prepared day."""
from __future__ import annotations

import argparse
import json
from datetime import date
from pathlib import Path

from daily_storage import day_lock

from project_dialogues import coverage_matches, evidence_markdown, source_config, validate_events
from report_common import (daily_evidence_dir, day_output_paths, file_inventory, now_local, project_relative,
                           relative_resource, resolve_stored_path, unique_source_ids, write_json)


def load_context(path: Path) -> dict:
    context = json.loads(path.read_text())
    if Path(context["work_context"]).resolve() != path.resolve():
        raise ValueError("context path mismatch")
    staging = Path(context["staging"])
    if staging.name != f".incomplete-{context['run_id']}" or Path(context["run_id"]).name != context["run_id"]:
        raise ValueError("transaction id mismatch")
    if path.parent != staging.resolve() or not staging.name.startswith(".incomplete-"):
        raise ValueError("not an incomplete transaction")
    for job in context["extraction_jobs"]:
        for key in ("input_path", "output_path", *(key for key in (
                "checkpoint_path", "git_scope_path", "source_root", "source_plan_path",
                "git_scope_summary_path", "git_scope_archive_path") if key in job)):
            if not Path(job[key]).resolve().is_relative_to(staging.resolve()):
                raise ValueError("job escapes transaction")
    return context


def progress_path(context: dict, job: dict) -> Path:
    return Path(context["staging"]) / "project-dialogues" / job["source_id"] / "progress.json"


def accept_job(context: dict, job_id: str, failure: str | None = None) -> None:
    job = next(j for j in context["extraction_jobs"] if j["job_id"] == job_id)
    progress = progress_path(context, job)
    value = json.loads(progress.read_text())
    if job_id in value["jobs"]:
        if value["jobs"][job_id]["status"] == "complete":
            validate_events(job)
            return
        raise ValueError("failed job already finalized; recollect to retry")
    if failure is None:
        result = validate_events(job)
        value["jobs"][job_id] = {"status": "complete", "events": len(result["events"])}
    else:
        # Only controlled reason codes enter publishable metadata.
        if failure not in {"timeout", "invalid_output", "agent_unavailable", "agent_failed"}:
            raise ValueError("unsupported failure reason")
        value["jobs"][job_id] = {"status": "failed", "reason": failure}
    write_json(progress, value)


def seal(context: dict) -> dict:
    from collect_day import inspect_daily_baseline, periodic_report_account, raw_failures, weekly_context_gaps
    from source_day import validate_source_plan

    staging = Path(context["staging"])
    project = Path(context["project_root"])
    report = resolve_stored_path(project, context["report_root"] + "/").resolve()
    target = date.fromisoformat(context["date"])
    account_key, account = periodic_report_account(Path(context["accounts_path"]), context["lark_profile"])
    if context["lark_account"].get("key") != account_key or any(
        context["lark_account"].get(k) != account[k] for k in ("app_id", "open_id")
    ):
        raise ValueError("prepared transaction identity mismatch")
    expected_sources = source_config(target, include_pending=context.get("manual_dialogue_snapshot", False))
    if set(context["source_status"]) != {s["id"] for s in expected_sources} or any(
        not coverage_matches(context["source_status"].get(s["id"], {}), s, current_contract=True) for s in expected_sources
    ):
        raise ValueError("prepared sources no longer match contract")
    for source in expected_sources:
        source_jobs = [j for j in context["extraction_jobs"] if j["source_id"] == source["id"]]
        validate_source_plan(staging / "project-dialogues" / source["id"], source_jobs)
    failures = raw_failures(staging / "raw")
    gaps = weekly_context_gaps(staging / "raw")
    paths = sorted((staging / "drafts").glob("*.md")) + sorted((staging / "supplements").rglob("*.md"))
    statuses = context["source_status"]
    for source, status in statuses.items():
        for name, component in status.get("components", {}).items():
            component["status"] = "partial" if component["failures"] else "complete"
            component["collection_status"] = component["status"]
            for error in component["failures"]:
                failure = f"{name}: {error}"
                if failure not in status["failures"]:
                    status["failures"].append(failure)
        failures.extend({"source": source, "error": str(e)} for e in status["failures"])
        gaps.extend(status["context_gaps"])
        status["status"] = "partial" if status["failures"] else "complete"
    # Check all jobs before writing any final evidence.
    accepted = []
    for job in context["extraction_jobs"]:
        progress = json.loads(progress_path(context, job).read_text())["jobs"].get(job["job_id"])
        if not progress:
            raise ValueError(f"job not accepted or explicitly failed: {job['job_id']}")
        if progress["status"] == "failed":
            statuses[job["source_id"]]["status"] = "partial"
            component = "codex" if job.get("component") == "dialogue" else job.get("component")
            components = statuses[job["source_id"]].get("components", {})
            if component in components:
                components[component]["status"] = "partial"
                components[component]["extraction_status"] = "partial"
            else:
                # A frozen old unsplit DATGS job cannot localize a failure.
                for entry in components.values():
                    entry["extraction_status"] = "partial"
            failures.append({"source": job["source_id"], "job_id": job["job_id"], "error": progress["reason"]})
        else:
            accepted.append((job, validate_events(job)))
    for source_status in statuses.values():
        for component in source_status.get("components", {}).values():
            component.setdefault("extraction_status", "complete")
    for job, result in accepted:
        draft = staging / "project-dialogues" / job["source_id"] / "drafts" / f"{job['job_id']}.md"
        draft.parent.mkdir(parents=True, exist_ok=True)
        draft.write_text(evidence_markdown(job, result, draft_dir=draft.parent), encoding="utf-8")
        paths.append(draft)
        gaps.extend(result["context_gaps"])
    facts, analysis = day_output_paths(report, target)
    baseline, baseline_status, baseline_error = inspect_daily_baseline(report, project, target)
    final_run = daily_evidence_dir(report, target) / "runs" / context["run_id"]
    if final_run.exists():
        raise ValueError("final transaction already exists")
    status = "partial" if failures else "complete"
    manifest = {"schema_version": 3, "kind": "daily-evidence", "status": status, "coverage": status,
                "date": target.isoformat(), "period": context["period"], "run_id": context["run_id"],
                "lark_profile": context["lark_profile"], "lark_account": context["lark_account"],
                "started_at": context["started_at"], "completed_at": now_local().isoformat(),
                "manual_dialogue_snapshot": context.get("manual_dialogue_snapshot", False),
                "required_sources": [source["id"] for source in expected_sources],
                "source_status": statuses, "failures": failures, "context_gaps": list(dict.fromkeys(gaps)),
                "precision_limits": context.get("precision_limits", []),
                "facts_output": project_relative(facts, project), "analysis_output": project_relative(analysis, project),
                "baseline": baseline, "baseline_status": baseline_status, "baseline_error": baseline_error,
                "draft_sources": []}
    if context.get("reused_feishu_manifest"):
        manifest["reused_feishu_manifest"] = context["reused_feishu_manifest"]
    for source_id, path in unique_source_ids(paths):
        final_path = final_run / path.relative_to(staging)
        manifest["draft_sources"].append({"id": source_id, "path": project_relative(final_path, project),
                                           "resource": relative_resource(final_path, facts)})
    manifest["files"] = file_inventory(staging)
    write_json(staging / "manifest.json", manifest)
    manifest_path = final_run / "manifest.json"
    pointer = final_run.parent.parent / "latest.json"
    with day_lock(final_run.parent.parent):
        if final_run.exists():
            raise ValueError("final transaction already exists")
        final_run.parent.mkdir(parents=True, exist_ok=True)
        staging.resolve().rename(final_run)
        if staging.is_symlink():
            staging.unlink()
        temporary = pointer.with_name(".latest.json.tmp")
        write_json(temporary, {"run_id": context["run_id"], "status": status,
                              "manifest": project_relative(manifest_path, project)})
        temporary.replace(pointer)
    return {**manifest, "manifest": project_relative(manifest_path, project), "phase": "sealed"}


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--context", required=True, type=Path)
    group = parser.add_mutually_exclusive_group()
    group.add_argument("--accept-job")
    group.add_argument("--fail-job")
    parser.add_argument("--reason", choices=["timeout", "invalid_output", "agent_unavailable", "agent_failed"])
    args = parser.parse_args()
    context = load_context(args.context.resolve())
    if args.accept_job or args.fail_job:
        if args.fail_job and not args.reason:
            parser.error("--fail-job requires --reason")
        accept_job(context, args.accept_job or args.fail_job, args.reason if args.fail_job else None)
        print(json.dumps({"accepted": args.accept_job or args.fail_job}))
    else:
        print(json.dumps(seal(context), ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
