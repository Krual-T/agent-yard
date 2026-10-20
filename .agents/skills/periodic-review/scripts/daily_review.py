#!/usr/bin/env python3
"""Persist the handoff from collected evidence to a user-led daily reflection."""
from __future__ import annotations

import argparse
from contextlib import contextmanager
from datetime import date
import json
from pathlib import Path
import subprocess
from urllib.parse import parse_qs, urlsplit

from daily_storage import (day_lock, delete_brief, metadata_key, read_bytes, read_metadata,
                           save_bytes, save_metadata)

from report_common import (DAILY_REVIEW_START_DATE, archived_resource, day_output_paths, day_window,
                           daily_evidence_dir, load_evidence_manifest, now_local, project_relative, reflection_path,
                           relative_resource, relocated_evidence, resolve_stored_path,
                           select_latest, stat_archived_resources)


def review_dir(bundle: Path, target: date) -> Path:
    return daily_evidence_dir(bundle, target) / "review"


def read_review(bundle: Path, target: date) -> dict | None:
    path = review_dir(bundle, target) / "manifest.json"
    return read_metadata(path, required=False, local=False)


@contextmanager
def locked_review(bundle: Path, target: date):
    directory = review_dir(bundle, target)
    with day_lock(directory.parent):
        yield directory


def save_review(directory: Path, state: dict) -> None:
    save_metadata(directory / "manifest.json", state)


def read_brief(directory: Path, state: dict) -> bytes:
    version = parse_qs(urlsplit(state.get("brief", "")).query).get("versionId", [None])[0]
    content = read_bytes(directory / "brief.md", local=False, version=version)
    if not content or not content.strip():
        raise ValueError("review brief is missing or empty")
    return content


def clear_brief_input(directory: Path, content: bytes) -> None:
    path = directory / "brief.md"
    if metadata_key(path) is not None and path.is_file() and path.read_bytes() == content:
        path.unlink()


def load_evidence(project: Path, bundle: Path, target: date, manifest: Path) -> dict:
    manifest = resolve_stored_path(project, manifest).resolve()
    day_root = review_dir(bundle, target).parent.resolve()
    if (manifest.name != "manifest.json" or manifest.parent.parent != day_root / "runs"
            or manifest.parent.name in {".", ".."}):
        raise ValueError("review evidence must be a run in this report day")
    evidence = load_evidence_manifest(project, manifest)
    start, end = day_window(target)
    expected = {"start": start.isoformat(), "end": end.isoformat()}
    run_id = evidence.get("run_id", "")
    if (not run_id or Path(run_id).name != run_id
            or manifest.resolve() != (day_root / "runs" / run_id / "manifest.json").resolve()
            or evidence.get("date") != target.isoformat()
            or evidence.get("period") != expected
            or evidence.get("status") not in {"complete", "partial"}):
        raise ValueError("review requires sealed evidence for the exact daily window")
    archived_manifest = archived_resource(project, manifest)
    resources = {archived_manifest: None} if archived_manifest else {}
    inventory = {item["path"]: item["size"] for item in evidence.get("files", [])}
    if not archived_manifest:
        for relative, size in inventory.items():
            path = manifest.parent / relative
            if (not path.resolve().is_relative_to(manifest.parent) or not path.is_file()
                    or path.stat().st_size != size):
                raise ValueError(f"unarchived sealed file is missing or incomplete: {relative}")
    for source in evidence.get("draft_sources", []):
        path = resolve_stored_path(project, source["path"]).resolve()
        if not (path.is_relative_to(manifest.parent) or path.is_relative_to(day_root / "supplements")):
            raise ValueError("collected source must belong to this run or this day's supplements")
        resource = archived_resource(project, path)
        if resource:
            relative = path.relative_to(manifest.parent).as_posix() if path.is_relative_to(manifest.parent) else None
            resources[resource] = inventory.get(relative)
        elif archived_manifest and path.is_relative_to(manifest.parent):
            raise ValueError(f"source is not in the archived run inventory: {path}")
        elif not path.is_file():
            raise ValueError(f"collected source is missing and has no archive receipt: {path}")
    stat_archived_resources(project, resources)
    return relocated_evidence(evidence, project, bundle)


def prepare_review(project: Path, bundle: Path, target: date, thread_id: str | None = None) -> dict:
    if target < DAILY_REVIEW_START_DATE or day_window(target)[1] > now_local():
        raise ValueError("review target must be a closed evening-review window")
    with locked_review(bundle, target) as directory:
        existing = read_review(bundle, target)
        if existing:
            if existing.get("brief") and (directory / "brief.md").is_file():
                clear_brief_input(directory, read_brief(directory, existing))
            return existing
        brief = directory / "brief.md"
        content = read_bytes(brief, required=False)
        if not content or not content.strip():
            raise ValueError("read all collected sources and write review/brief.md first")
        latest = select_latest(project, directory.parent)
        if latest is None:
            raise ValueError("no sealed evidence is available for this review")
        evidence_path = resolve_stored_path(project, latest["manifest"]).resolve()
        evidence = load_evidence(project, bundle, target, evidence_path)
        if metadata_key(evidence_path) and not archived_resource(project, evidence_path):
            raise ValueError("archive this evidence run before preparing a persistent review")
        brief_uri = save_bytes(brief, content)
        state = {"schema_version": 1, "kind": "daily-review", "date": target.isoformat(),
                 "state": "awaiting_user", "period": evidence["period"],
                 "evidence_run": evidence["run_id"], "evidence_manifest": metadata_key(evidence_path) or project_relative(evidence_path, project),
                 "coverage": evidence["status"], "prepared_at": now_local().isoformat(),
                 "brief": brief_uri if metadata_key(brief) else project_relative(brief, project), "thread_id": thread_id,
                 "notification": None}
        save_review(directory, state)
        clear_brief_input(directory, content)
        return state


def review_plan(bundle: Path, current=None) -> dict:
    from list_due_periods import due_days
    current = current or now_local()
    due = due_days(bundle, current)
    result = {"prepare": [], "awaiting_user": [], "ready_to_write": [], "legacy_targets": []}
    for value in due["targets"]:
        target = date.fromisoformat(value)
        if target < DAILY_REVIEW_START_DATE:
            result["legacy_targets"].append(value)
            continue
        state = read_review(bundle, target)
        if state is None:
            result["prepare"].append(value)
        elif state["state"] == "awaiting_user":
            result["awaiting_user"].append({"date": value, "notified": bool(state.get("notification"))})
        elif state["state"] == "ready_to_write":
            result["ready_to_write"].append(value)
        elif state["state"] == "completed":
            # Repair evidence explicitly, preserving the already closed dialogue.
            result.setdefault("partial_reports", []).append(value)
        else:
            raise ValueError(f"unknown review state for {value}")
    return result


def notification_text(state: dict) -> str:
    target = date.fromisoformat(state["date"])
    coverage = "部分材料未取得，聊天时我会说明缺口。\n" if state["coverage"] == "partial" else ""
    return (f"{target:%m月%d日}的复盘材料已准备好。\n{coverage}"
            f"打开 Codex 的 LifeKernel 对话，告诉我“开始 {target.isoformat()} 的复盘”就能接上。\n"
            "我们先聊聊今天，等你说聊完了，我再写日报。今晚没空也可以之后再聊。")


def notify_review(project: Path, bundle: Path, target: date, *, dry_run=False) -> dict:
    from collect_day import periodic_report_account, verify_lark_identity
    with locked_review(bundle, target) as directory:
        state = read_review(bundle, target)
        if not state or state["state"] != "awaiting_user":
            raise ValueError("only a prepared review awaiting its user can send an invitation")
        if state.get("notification"):
            return {"already_sent": True, **state["notification"]}
        load_evidence(project, bundle, target, resolve_stored_path(project, state["evidence_manifest"]))
        read_brief(directory, state)
        account_key, account = periodic_report_account(project / "feishu/身份/accounts.yaml", None)
        command = ["lark-cli", "--profile", account["lark_profile"], "im", "+messages-send",
                   "--as", "bot", "--user-id", account["open_id"],
                   "--text", notification_text(state), "--idempotency-key", f"lk-review-{target.isoformat()}",
                   "--format", "json"]
        if dry_run:
            return {"command": command, "recipient": account["display_name"], "sent": False}
        verify_lark_identity(project / "feishu/身份/accounts.yaml", account["lark_profile"])
        response = subprocess.run(command, capture_output=True, text=True, timeout=60)
        if response.returncode:
            raise ValueError(f"Feishu invitation failed (exit {response.returncode}); notification remains unsent")
        payload = json.loads(response.stdout)
        if payload.get("ok") is False or payload.get("code", 0) != 0:
            raise ValueError("Feishu invitation failed; notification remains unsent")
        data = payload.get("data", payload)
        message_id = data.get("message_id")
        if not message_id:
            raise ValueError("Feishu response lacks message_id; retry with the same idempotency key")
        state["notification"] = {"sent_at": now_local().isoformat(), "message_id": message_id,
                                 "profile": account["lark_profile"], "recipient": account["open_id"], "as": "bot"}
        save_review(directory, state)
        return state["notification"]


def finish_review(project: Path, bundle: Path, target: date, conversation: str) -> dict:
    if not conversation.startswith("conversation://"):
        raise ValueError("a conversation:// source identifying the user's closing conversation is required")
    with locked_review(bundle, target) as directory:
        state = read_review(bundle, target)
        if not state:
            raise ValueError("prepare this review before closing it")
        if state["state"] in {"ready_to_write", "completed"}:
            return state
        reflection = reflection_path(bundle, target)
        if not reflection.is_file() or conversation not in reflection.read_text():
            raise ValueError("write the daily Wiki reflection.md with the user's statements and conversation source first")
        state.update(state="ready_to_write", closed_at=now_local().isoformat(),
                     conversation=conversation, reflection=project_relative(reflection, project))
        save_review(directory, state)
        return state


def compilation_context(project: Path, bundle: Path, target: date) -> dict:
    state = read_review(bundle, target)
    if not state:
        raise ValueError("no prepared review for this date")
    evidence = load_evidence(project, bundle, target, resolve_stored_path(project, state["evidence_manifest"]))
    result = {**evidence, "phase": state["state"], "review": dict(state)}
    if state["state"] == "awaiting_user":
        result["review"]["brief_text"] = read_brief(review_dir(bundle, target), state).decode("utf-8")
        if reflection_path(bundle, target).is_file():
            result["review"]["reflection"] = project_relative(reflection_path(bundle, target), project)
    if state["state"] in {"ready_to_write", "completed"}:
        path = reflection_path(bundle, target)
        if not path.is_file():
            raise ValueError("closed reflection source is missing")
        facts, _ = day_output_paths(bundle, target)
        result["draft_sources"] = [*evidence["draft_sources"],
                                   {"id": "personal-reflection", "path": project_relative(path, project),
                                    "resource": relative_resource(path, facts)}]
    return result


def refresh_evidence(project: Path, bundle: Path, target: date) -> dict:
    """Update a waiting review or repair a closed partial without losing dialogue."""
    from project_dialogues import coverage_matches, source_config

    with locked_review(bundle, target) as directory:
        state = read_review(bundle, target)
        if not state or state["state"] not in {"awaiting_user", "ready_to_write", "completed"}:
            raise ValueError("evidence refresh requires a prepared reflection")
        waiting = state["state"] == "awaiting_user"
        original = load_evidence(project, bundle, target, resolve_stored_path(project, state["evidence_manifest"]))
        required = source_config(target)
        if not waiting and state["coverage"] != "partial" and all(
            coverage_matches(original.get("source_status", {}).get(source["id"], {}), source, complete=True)
            for source in required
        ):
            raise ValueError("only a partial reflection needs evidence repair")
        latest = select_latest(project, directory.parent)
        if latest is None:
            raise ValueError("no sealed evidence is available for this review")
        manifest_path = resolve_stored_path(project, latest["manifest"]).resolve()
        evidence = load_evidence(project, bundle, target, manifest_path)
        if evidence["run_id"] == state["evidence_run"] or evidence["status"] != "complete" or any(
            not coverage_matches(evidence.get("source_status", {}).get(source["id"], {}), source, complete=True)
            for source in required
        ):
            raise ValueError("repair requires a new, complete sealed evidence run")
        if any(evidence.get(key) != original.get(key) for key in ("lark_profile", "lark_account")):
            raise ValueError("refreshed evidence must preserve the collection identity")
        original_sources = {source["id"] for source in original["draft_sources"]}
        if not original_sources.issubset({source["id"] for source in evidence["draft_sources"]}):
            raise ValueError("refreshed evidence must preserve existing sources")
        if not waiting and not reflection_path(bundle, target).is_file():
            raise ValueError("cannot repair without preserving the user's reflection")
        if metadata_key(manifest_path) and not archived_resource(project, manifest_path):
            raise ValueError("archive this evidence run before refreshing a persistent review")
        content = None
        if waiting:
            content = read_bytes(directory / "brief.md")
            if not content or not content.strip():
                raise ValueError("write the updated review/brief.md before refreshing evidence")
            brief_uri = save_bytes(directory / "brief.md", content)
            state["brief"] = brief_uri if metadata_key(directory / "brief.md") else state["brief"]
        state.update(state="awaiting_user" if waiting else "ready_to_write",
                     evidence_run=evidence["run_id"], coverage="complete",
                     evidence_manifest=metadata_key(manifest_path) or project_relative(manifest_path, project), refreshed_at=now_local().isoformat())
        state.pop("published_at", None)
        save_review(directory, state)
        if content is not None:
            clear_brief_input(directory, content)
        return state


def publication_errors(bundle: Path, target: date, profile: dict, sources: list, *, facts: bool) -> list[str]:
    if target < DAILY_REVIEW_START_DATE:
        return []
    try:
        state = read_review(bundle, target)
        if not state or state["state"] not in {"ready_to_write", "completed"}:
            return ["daily reflection must be closed by the user before publishing a report"]
        if state["period"] != {"start": profile["start"], "end": profile["end"]}:
            return ["daily reflection window does not match the report"]
        reflection = reflection_path(bundle, target)
        if not reflection.is_file() or not state.get("closed_at") or not state.get("conversation"):
            return ["daily reflection closure or source is missing"]
        if facts:
            if profile.get("evidence_run") != state["evidence_run"]:
                return ["daily report must use the evidence prepared for this reflection"]
            output, _ = day_output_paths(bundle, target)
            if not any(source.get("id") == "personal-reflection"
                       and source.get("resource") == relative_resource(reflection, output) for source in sources):
                return ["daily facts must cite the user's personal-reflection source"]
    except (OSError, ValueError, KeyError, TypeError):
        return ["invalid daily reflection handoff"]
    return []


def mark_completed(bundle: Path, target: date) -> None:
    if target < DAILY_REVIEW_START_DATE:
        return
    with locked_review(bundle, target) as directory:
        state = read_review(bundle, target)
        if not state or state["state"] not in {"ready_to_write", "completed"}:
            raise ValueError("cannot complete a report before the user closes the reflection")
        if state["state"] != "completed":
            state.update(state="completed", published_at=now_local().isoformat())
            save_review(directory, state)
        if state.get("brief"):
            delete_brief(directory / "brief.md")
            state.pop("brief")
            save_review(directory, state)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action", choices=["plan", "ready", "show", "notify", "finish", "refresh-evidence"])
    parser.add_argument("--date", type=date.fromisoformat)
    parser.add_argument("--bundle", type=Path, default=Path("wiki/logs"))
    parser.add_argument("--thread-id")
    parser.add_argument("--conversation")
    parser.add_argument("--closed-by-user", action="store_true")
    parser.add_argument("--dry-run", action="store_true")
    args = parser.parse_args()
    project, bundle = Path.cwd(), args.bundle.resolve()
    if args.action != "plan" and args.date is None:
        parser.error("--date is required")
    if args.action == "plan":
        result = review_plan(bundle)
    elif args.action == "ready":
        result = prepare_review(project, bundle, args.date, args.thread_id)
    elif args.action == "show":
        result = compilation_context(project, bundle, args.date)
    elif args.action == "notify":
        result = notify_review(project, bundle, args.date, dry_run=args.dry_run)
    elif args.action == "refresh-evidence":
        result = refresh_evidence(project, bundle, args.date)
    else:
        if not args.closed_by_user or not args.conversation:
            parser.error("finish requires --closed-by-user and --conversation after an actual user closing turn")
        result = finish_review(project, bundle, args.date, args.conversation)
    print(json.dumps(result, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
