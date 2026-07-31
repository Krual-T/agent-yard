#!/usr/bin/env python3
"""Collect one immutable day of Lark evidence and draft artifacts."""

from __future__ import annotations

import argparse
import json
import os
import shutil
import subprocess
import sys
from datetime import date, timedelta
from pathlib import Path

import yaml

from report_common import (
    day_output_paths,
    file_inventory,
    now_local,
    project_relative,
    relative_resource,
    unique_source_ids,
    write_json,
)


def raw_failures(raw_dir: Path) -> list[dict[str, str]]:
    failures = []
    for path in sorted(raw_dir.glob("*.json")):
        try:
            data = json.loads(path.read_text(encoding="utf-8"))
        except Exception as exc:
            failures.append({"path": path.name, "error": f"invalid JSON: {exc}"})
            continue
        if not isinstance(data, dict):
            continue
        error = data.get("_error")
        if data.get("ok") is False:
            error = error or data.get("error") or data.get("message") or "ok=false"
        if error:
            failures.append({"path": path.name, "error": str(error)})
    return failures


def run_checked(command: list[str]) -> None:
    result = subprocess.run(command, check=False, stdout=sys.stderr, stderr=sys.stderr)
    if result.returncode:
        raise RuntimeError(f"command failed ({result.returncode}): {' '.join(command)}")


def verify_lark_identity(accounts_path: Path, profile: str) -> dict[str, str]:
    accounts_data = yaml.safe_load(accounts_path.read_text(encoding="utf-8")) or {}
    matching = [
        (key, value)
        for key, value in (accounts_data.get("accounts") or {}).items()
        if isinstance(value, dict) and value.get("lark_profile") == profile
    ]
    if len(matching) != 1:
        raise RuntimeError(f"profile {profile!r} is not uniquely defined in {accounts_path}")
    account_key, expected = matching[0]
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
    parser.add_argument("--date", help="Natural day to collect, default yesterday in Asia/Shanghai")
    parser.add_argument("--report-root", default="feishu/logs")
    parser.add_argument("--config-dir", default="feishu")
    parser.add_argument("--lark-profile", default="work-report")
    parser.add_argument("--run-id")
    args = parser.parse_args()

    project_root = Path.cwd().resolve()
    report_root = (project_root / args.report_root).resolve()
    config_dir = (project_root / args.config_dir).resolve()
    now = now_local()
    target = now.date() - timedelta(days=1) if not args.date else date.fromisoformat(args.date)
    end = target + timedelta(days=1)
    run_id = args.run_id or now.strftime("%Y%m%dT%H%M%S%z")
    os.environ["LIFEKERNEL_LARK_PROFILE"] = args.lark_profile
    lark_account = verify_lark_identity(config_dir / "身份" / "accounts.yaml", args.lark_profile)

    day_root = report_root / "evidence" / "daily" / f"{target:%Y}" / f"{target:%m}" / target.isoformat()
    runs_dir = day_root / "runs"
    final_run = runs_dir / run_id
    staging = day_root / f".incomplete-{run_id}"
    if final_run.exists() or staging.exists():
        raise SystemExit(f"run already exists: {run_id}")

    raw_dir = staging / "raw"
    drafts_dir = staging / "drafts"
    raw_dir.mkdir(parents=True)
    script_dir = Path(__file__).resolve().parent
    started_at = now.isoformat()

    try:
        run_checked(
            [
                sys.executable,
                str(script_dir / "export_raw.py"),
                "--week-start",
                target.isoformat(),
                "--week-end",
                end.isoformat(),
                "--output-dir",
                str(raw_dir),
                "--config-dir",
                str(config_dir),
            ]
        )
        if target.weekday() == 4:
            run_checked(
                [
                    sys.executable,
                    str(script_dir / "fetch_weekly_context.py"),
                    "--week-start",
                    (target - timedelta(days=4)).isoformat(),
                    "--week-end",
                    end.isoformat(),
                    "--output-dir",
                    str(raw_dir),
                ]
            )
        run_checked(
            [
                sys.executable,
                str(script_dir / "extract_drafts.py"),
                "--raw-dir",
                str(raw_dir),
                "--output-dir",
                str(drafts_dir),
            ]
        )
    except Exception as exc:
        write_json(
            staging / "manifest.json",
            {
                "schema_version": 1,
                "kind": "daily-evidence",
                "status": "failed",
                "date": target.isoformat(),
                "run_id": run_id,
                "lark_profile": args.lark_profile,
                "lark_account": lark_account,
                "started_at": started_at,
                "failed_at": now_local().isoformat(),
                "error": str(exc),
            },
        )
        raise

    facts_output, analysis_output = day_output_paths(report_root, target)
    draft_paths = sorted(drafts_dir.glob("*.md"))
    failures = raw_failures(raw_dir)
    manifest = {
        "schema_version": 1,
        "kind": "daily-evidence",
        "status": "complete" if not failures else "partial",
        "coverage": "complete" if not failures else "partial",
        "date": target.isoformat(),
        "period": {"start": target.isoformat(), "end": end.isoformat()},
        "run_id": run_id,
        "lark_profile": args.lark_profile,
        "lark_account": lark_account,
        "started_at": started_at,
        "completed_at": now_local().isoformat(),
        "failures": failures,
        "files": file_inventory(staging),
        "facts_output": project_relative(facts_output, project_root),
        "analysis_output": project_relative(analysis_output, project_root),
        "draft_sources": [],
    }

    runs_dir.mkdir(parents=True, exist_ok=True)
    staging.rename(final_run)
    manifest_path = final_run / "manifest.json"
    for source_id, draft_path in unique_source_ids(draft_paths):
        final_draft = final_run / draft_path.relative_to(staging)
        manifest["draft_sources"].append(
            {
                "id": source_id,
                "path": project_relative(final_draft, project_root),
                "resource": relative_resource(final_draft, facts_output),
            }
        )
    write_json(manifest_path, manifest)
    write_json(
        day_root / "latest.json",
        {
            "run_id": run_id,
            "manifest": project_relative(manifest_path, project_root),
            "status": manifest["status"],
        },
    )
    print(
        json.dumps(
            {
                "status": manifest["status"],
                "date": target.isoformat(),
                "manifest": project_relative(manifest_path, project_root),
                "lark_profile": args.lark_profile,
                "lark_account": lark_account,
                "facts_output": manifest["facts_output"],
                "analysis_output": manifest["analysis_output"],
                "draft_sources": manifest["draft_sources"],
                "failures": failures,
            },
            ensure_ascii=False,
            indent=2,
        )
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
