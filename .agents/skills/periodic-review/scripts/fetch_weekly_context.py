#!/usr/bin/env python3
"""
Fetch the fixed weekly context docs used for weekly reports.

Targets:
1. The fixed team weekly report entry document.
2. The current weekly Release document, discovered from Release/MMDD titles.
"""

import argparse
import html
import json
import os
import re
import shutil
import subprocess
import sys
from datetime import datetime, timedelta
from pathlib import Path


if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")
if hasattr(sys.stderr, "reconfigure"):
    sys.stderr.reconfigure(encoding="utf-8")


DEFAULT_WEEKLY_REPORT_DOC = "https://lawftech.feishu.cn/wiki/Qs76whHamiCi5vkCIe2cjG1Xnpb"
DEFAULT_RELEASE_QUERY = "intitle:【Release"
DEFAULT_RELEASE_KEYWORDS = "DeepAgent,AlgoRAG"


def parse_date(date_str: str) -> datetime:
    return datetime.strptime(date_str, "%Y-%m-%d")


def run_lark_cli(cmd: list[str]) -> dict:
    """Run lark-cli and parse its JSON output."""
    try:
        if cmd and cmd[0] == "lark-cli":
            cmd = list(cmd)
            cmd[0] = shutil.which("lark-cli") or cmd[0]
            profile = os.environ.get("LIFEKERNEL_LARK_PROFILE")
            if not profile:
                return {"ok": False, "_error": "未指定 LIFEKERNEL_LARK_PROFILE"}
            cmd[1:1] = ["--profile", profile]
            if "--as" not in cmd:
                cmd.extend(["--as", "user"])
        result = subprocess.run(
            cmd,
            capture_output=True,
            text=True,
            encoding="utf-8",
            check=False,
        )
    except Exception as e:
        return {"ok": False, "_error": str(e), "_cmd": " ".join(cmd)}

    stdout = result.stdout.strip()
    stderr = result.stderr.strip()
    if not stdout:
        return {
            "ok": False,
            "_error": stderr or f"lark-cli exited with {result.returncode}",
            "_cmd": " ".join(cmd),
            "_returncode": result.returncode,
        }

    try:
        data = json.loads(stdout)
    except json.JSONDecodeError:
        return {
            "ok": result.returncode == 0,
            "_raw": stdout,
            "_stderr": stderr,
            "_cmd": " ".join(cmd),
            "_returncode": result.returncode,
        }

    if stderr:
        data["_stderr"] = stderr
    if result.returncode != 0 and data.get("ok") is not False:
        data["ok"] = False
        data["_returncode"] = result.returncode
    return data


def strip_highlight(value: str) -> str:
    value = re.sub(r"</?h[b]?>", "", value or "", flags=re.IGNORECASE)
    value = re.sub(r"<[^>]+>", "", value)
    return html.unescape(value).strip()


def result_title(item: dict | None) -> str:
    if not item:
        return ""
    return strip_highlight(item.get("title_highlighted", "") or item.get("title", ""))


def result_time(item: dict, field: str) -> int:
    meta = item.get("result_meta", {}) if isinstance(item, dict) else {}
    value = meta.get(field)
    return value if isinstance(value, int) else 0


def search_drive(query: str, page_size: int = 20) -> dict:
    return run_lark_cli([
        "lark-cli", "drive", "+search",
        "--query", query,
        "--doc-types", "wiki,docx",
        "--sort", "edit_time",
        "--page-size", str(page_size),
        "--format", "json",
    ])


def fetch_doc(doc: str, doc_format: str = "markdown", scope: str = "") -> dict:
    cmd = [
        "lark-cli", "docs", "+fetch",
        "--api-version", "v2",
        "--doc", doc,
        "--format", "json",
    ]
    if doc_format:
        cmd.extend(["--doc-format", doc_format])
    if scope == "outline":
        cmd.extend(["--scope", "outline", "--max-depth", "3", "--detail", "with-ids"])
    return run_lark_cli(cmd)


def normalize_keywords(keywords: str) -> list[str]:
    return [part.strip().lower() for part in keywords.split(",") if part.strip()]


def release_mmdd_from_title(title: str) -> str:
    match = re.search(r"Release\s*/\s*(\d{4})", title, flags=re.IGNORECASE)
    return match.group(1) if match else ""


def parse_release_offsets(offsets: str) -> list[int]:
    values = []
    for part in offsets.split(","):
        part = part.strip()
        if not part:
            continue
        values.append(int(part))
    return values or [6, 4]


def release_score(item: dict, target_mmdds: list[str], keywords: list[str], week_start_dt: datetime) -> tuple[int, int, int]:
    title = result_title(item)
    title_lower = title.lower()
    meta = item.get("result_meta", {}) if isinstance(item, dict) else {}
    create_time = result_time(item, "create_time")
    create_dt = datetime.fromtimestamp(create_time) if create_time else None
    score = 0
    title_mmdd = release_mmdd_from_title(title)
    if title_mmdd in target_mmdds:
        score += 100 - (target_mmdds.index(title_mmdd) * 10)
    if create_dt and week_start_dt.date() <= create_dt.date() <= (week_start_dt + timedelta(days=6)).date():
        score += 40
    if "release" in title_lower:
        score += 20
    score += sum(5 for keyword in keywords if keyword in title_lower)
    if meta.get("doc_types") in {"DOCX", "docx"}:
        score += 1
    return (score, create_time, result_time(item, "update_time"))


def select_release(week_start: str, release_query: str, release_keywords: str, release_offset_days: str) -> dict:
    week_start_dt = parse_date(week_start)
    release_offsets = parse_release_offsets(release_offset_days)
    target_dates = [week_start_dt + timedelta(days=offset) for offset in release_offsets]
    target_mmdds = [target_date.strftime("%m%d") for target_date in target_dates]
    keywords = normalize_keywords(release_keywords)

    searches = []
    exact_queries = [f"intitle:Release/{target_mmdd}" for target_mmdd in target_mmdds]
    for query in [*exact_queries, release_query]:
        data = search_drive(query)
        searches.append({"query": query, "result": data})
        results = data.get("data", {}).get("results", []) if isinstance(data.get("data"), dict) else []
        if results and query in exact_queries:
            break

    candidates_by_url = {}
    for search in searches:
        data = search["result"]
        results = data.get("data", {}).get("results", []) if isinstance(data.get("data"), dict) else []
        for item in results:
            meta = item.get("result_meta", {}) if isinstance(item, dict) else {}
            url = meta.get("url") or meta.get("token") or result_title(item)
            candidates_by_url[url] = item

    candidates = list(candidates_by_url.values())
    filtered = [
        item for item in candidates
        if "release" in result_title(item).lower()
        and (not keywords or any(keyword in result_title(item).lower() for keyword in keywords))
    ]
    pool = filtered or candidates
    selected = max(pool, key=lambda item: release_score(item, target_mmdds, keywords, week_start_dt), default=None)

    return {
        "target_dates": [target_date.strftime("%Y-%m-%d") for target_date in target_dates],
        "target_mmdds": target_mmdds,
        "target_date": target_dates[0].strftime("%Y-%m-%d"),
        "target_mmdd": target_mmdds[0],
        "release_query": release_query,
        "release_keywords": keywords,
        "release_offsets": release_offsets,
        "searches": searches,
        "candidates": candidates,
        "selected": selected,
    }


def document_summary(fetch_result: dict) -> dict:
    doc = fetch_result.get("data", {}).get("document", {}) if isinstance(fetch_result.get("data"), dict) else {}
    return {
        "document_id": doc.get("document_id"),
        "revision_id": doc.get("revision_id"),
        "content": doc.get("content", ""),
    }


def save_json(data: dict, path: Path):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")


def main():
    parser = argparse.ArgumentParser(description="Fetch fixed weekly context docs")
    parser.add_argument("--week-start", required=True, help="Start date (YYYY-MM-DD)")
    parser.add_argument("--week-end", required=True, help="End date, exclusive (YYYY-MM-DD)")
    parser.add_argument("--output-dir", default="./raw", help="Output directory, default ./raw")
    parser.add_argument("--weekly-report-doc", default=DEFAULT_WEEKLY_REPORT_DOC, help="Fixed weekly report doc URL")
    parser.add_argument("--release-query", default=DEFAULT_RELEASE_QUERY, help="Fallback Release search query")
    parser.add_argument("--release-keywords", default=DEFAULT_RELEASE_KEYWORDS, help="Comma-separated Release title keywords")
    parser.add_argument("--release-offset-days", default="6,4", help="Comma-separated Release title date offsets from week-start, tried in order")
    args = parser.parse_args()

    output_dir = Path(args.output_dir)
    output_path = output_dir / "raw_weekly_context.json"
    warnings = []

    print("  Fetching fixed weekly report doc...")
    weekly_report_fetch = fetch_doc(args.weekly_report_doc, doc_format="markdown")
    if not weekly_report_fetch.get("ok"):
        warnings.append(f"weekly_report fetch failed: {weekly_report_fetch.get('_error') or weekly_report_fetch.get('error')}")

    print("  Searching current Release doc...")
    release = select_release(
        week_start=args.week_start,
        release_query=args.release_query,
        release_keywords=args.release_keywords,
        release_offset_days=args.release_offset_days,
    )

    release_fetch = {}
    release_outline = {}
    selected = release.get("selected")
    selected_url = ""
    if selected:
        selected_url = selected.get("result_meta", {}).get("url", "")
        print(f"    -> Release: {result_title(selected)}")
        release_fetch = fetch_doc(selected_url, doc_format="markdown")
        release_outline = fetch_doc(selected_url, doc_format="", scope="outline")
        if not release_fetch.get("ok"):
            warnings.append(f"release fetch failed: {release_fetch.get('_error') or release_fetch.get('error')}")
    else:
        warnings.append("release document not found")

    data = {
        "week_start": args.week_start,
        "week_end": args.week_end,
        "generated_at": datetime.now().isoformat(timespec="seconds"),
        "weekly_report": {
            "url": args.weekly_report_doc,
            "fetch": weekly_report_fetch,
            "document": document_summary(weekly_report_fetch),
        },
        "release": {
            "target_date": release.get("target_date"),
            "target_mmdd": release.get("target_mmdd"),
            "target_dates": release.get("target_dates", []),
            "target_mmdds": release.get("target_mmdds", []),
            "release_offsets": release.get("release_offsets", []),
            "selected_url": selected_url,
            "selected_title": result_title(selected),
            "selected": selected,
            "candidates": release.get("candidates", []),
            "searches": release.get("searches", []),
            "fetch": release_fetch,
            "outline": release_outline,
            "document": document_summary(release_fetch) if release_fetch else {},
        },
        "warnings": warnings,
    }

    save_json(data, output_path)
    print(f"  Saved: {output_path}")
    if warnings:
        print("  [warning] " + "; ".join(warnings))


if __name__ == "__main__":
    main()
