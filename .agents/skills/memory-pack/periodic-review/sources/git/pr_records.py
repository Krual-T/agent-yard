"""Read one final PR patch per repository/PR/version through the local yx CLI."""
from datetime import datetime, timezone
import argparse
import json
import subprocess
import sys
import time

from git_records import _safe, _time


def read_pr_records(source, start, end):
    start, end = _time(start), _time(end)
    settings = source["git"]
    org, repo = str(settings["organization_id"]), str(settings["repository_id"])
    observed = datetime.now(timezone.utc).isoformat()
    scope = {"collection_mode": "pull_requests", "observed_at": observed,
             "organization_id": org, "repository_id": repo,
             "time_basis": "PR activity and patchset creation time", "complete": False,
             "status": "partial", "limitations": [
                 "Only PRs in the configured repository; unsubmitted local changes are excluded.",
                 "One merge-base-to-source patch at the last version before the window end, all authors.",
                 "PR metadata is observed at collection time; later states are not historical states.",
                 "Binary bodies are excluded; missing text patches are reported as partial."]}
    result = {"records": [], "failures": [], "context_gaps": [], "scope": scope}
    deadline = time.monotonic() + 150

    def request(*args):
        remaining = deadline - time.monotonic()
        if remaining <= 0:
            raise TimeoutError("pr_collection_budget_exhausted")
        call = subprocess.run(["yx", *args, "--json"],
                              capture_output=True, text=True, timeout=min(30, remaining))
        if call.returncode:
            # CLI errors can contain private request data. Keep a controlled code.
            raise RuntimeError("yx_request_failed")
        return json.loads(call.stdout)

    def yx(*args):
        return request("pr", *args, "--org", org)

    def fail(code, pr=None):
        result["failures"].append({"code": code, **({"pr": pr} if pr is not None else {})})

    candidates, seen = [], set()
    page = 1
    try:
        while True:
            rows = yx("list", "--repo", repo, "--page", str(page), "--per-page", "100",
                      "--order-by", "updated_at", "--sort", "desc")
            if not isinstance(rows, list):
                raise ValueError("invalid_pr_list")
            if not rows:
                break
            new = 0
            for row in rows:
                number = row["localId"]
                if str(row["projectId"]) != repo:
                    raise ValueError("pr_repository_mismatch")
                if number in seen:
                    continue
                seen.add(number)
                new += 1
                if _time(row["createdAt"]) < end and _time(row["updatedAt"]) >= start:
                    candidates.append(row)
            if len(rows) < 100 or all(_time(row["updatedAt"]) < start for row in rows):
                break
            if not new:
                raise ValueError("pr_pagination_not_advancing")
            page += 1
    except (OSError, RuntimeError, TimeoutError, ValueError, KeyError, subprocess.TimeoutExpired) as exc:
        fail(str(exc) if isinstance(exc, (ValueError, RuntimeError, TimeoutError)) else type(exc).__name__)

    for row in candidates:
        number = row["localId"]
        try:
            versions = yx("patchsets", repo, str(number))["patchsets"]
            before_end = [v for v in versions if v.get("createdAt") and _time(v["createdAt"]) < end]
            heads = [v for v in before_end if v["type"] == "merge_source"]
            if not heads:
                raise ValueError("no_source_patchset_before_window_end")
            head = max(heads, key=lambda v: (v["version"], _time(v["createdAt"])))
            bases = [v for v in before_end if v["type"] == "merge_target" and v["version"] <= head["version"]]
            if not bases:
                raise ValueError("no_target_patchset_before_window_end")
            base = max(bases, key=lambda v: (v["version"], _time(v["createdAt"])))
            activity = [stamp for stamp in (row["createdAt"], row["updatedAt"], head["createdAt"])
                        if start <= _time(stamp) < end]
            if not activity:
                continue
            detail = yx("view", repo, str(number))
            diff = yx("diff", repo, str(number), "--from", base["id"], "--to", head["id"],
                      "--limit", "100000")
            # yx pr diff --patch currently uses straight=true, which also shows
            # reversals of target-only changes when the branches diverge.
            compare = request("api", "get",
                f"/oapi/v1/codeup/organizations/{org}/repositories/{repo}/compares",
                "--query", f"from={base['commitId']}", "--query", f"to={head['commitId']}",
                "--query", "straight=false")
            files = diff.get("files", [])
            patches = [{"path": item.get("newPath") or item["oldPath"], "patch": item["diff"]}
                       for item in compare.get("diffs", []) if item.get("diff")]
            paths = {p["path"] for p in patches}
            extra = sorted(paths - {f["path"] for f in files})
            missing = [f["path"] for f in files if not f.get("binary") and f["path"] not in paths
                       and (f.get("additions", 0) or f.get("deletions", 0))]
            by_path = {p["path"]: p["patch"].splitlines() for p in patches}
            for file in files:
                if file.get("binary") or file["path"] not in by_path:
                    continue
                lines = by_path[file["path"]]
                body_start = next((i for i, line in enumerate(lines) if line.startswith("@@")), len(lines))
                added = sum(line.startswith("+") for line in lines[body_start:])
                deleted = sum(line.startswith("-") for line in lines[body_start:])
                if added != file.get("additions", 0) or deleted != file.get("deletions", 0):
                    missing.append(file["path"])
            complete = ("diffs" in compare and not compare.get("messages")
                        and not diff.get("truncated") and not diff.get("warning")
                        and not missing and not extra)
            if not complete:
                fail("incomplete_pr_text_patch", number)
            known_state = row["state"] if _time(row["updatedAt"]) < end else None
            metadata = {"repository_id": repo, "local_id": number, "url": row["detailUrl"],
                        "title": detail["title"], "author": row.get("author"),
                        "source_branch": row["sourceBranch"], "target_branch": row["targetBranch"],
                        "created_at": row["createdAt"], "updated_at": row["updatedAt"],
                        "observed_at": observed, "observed_state": row["state"],
                        "state_at_window_end": known_state,
                        "base_patchset": base, "source_patchset": head,
                        "comparison": "merge_base_to_source",
                        "patch_complete": complete, "binary_payloads_included": False,
                        "files": files, "missing_text_paths": missing, "extra_text_paths": extra}
            lines = [json.dumps(metadata, ensure_ascii=False), "",
                     "PR description (participant statement, observed at collection time):",
                     detail.get("description") or "", "", "Final merge-base-to-source text diff:"]
            for patch in patches:
                lines.extend(["", f"diff --git a/{patch['path']} b/{patch['path']}", patch["patch"]])
            result["records"].append({
                "record_id": f"{source['id']}:pr:{number}:{head['id']}",
                "thread_id": f"pr:{repo}:{number}", "parent_thread_id": None,
                "timestamp": max(activity, key=_time), "role": "tool", "kind": "git_pull_request",
                "call_id": None, "text": "\n".join(lines), "git": metadata,
                "origin": {"source_id": source["id"], "file": row["detailUrl"], "line": 1}})
        except (OSError, RuntimeError, TimeoutError, ValueError, KeyError, subprocess.TimeoutExpired) as exc:
            fail(str(exc) if isinstance(exc, (ValueError, RuntimeError, TimeoutError)) else type(exc).__name__, number)
    result["records"].sort(key=lambda r: (_time(r["timestamp"]), r["record_id"]))
    scope["candidate_count"] = len(candidates)
    scope["record_count"] = len(result["records"])
    scope["text_bytes"] = sum(len(r["text"].encode("utf-8")) for r in result["records"])
    scope["complete"] = not result["failures"]
    scope["status"] = "complete" if scope["complete"] else "partial"
    return _safe(result)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source-json", required=True)
    parser.add_argument("--start", required=True)
    parser.add_argument("--end", required=True)
    args = parser.parse_args()
    result = read_pr_records(json.loads(args.source_json), args.start, args.end)
    print(json.dumps(result, ensure_ascii=False))
    sys.exit(0 if result["scope"]["complete"] else 1)
