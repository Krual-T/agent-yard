#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.11"
# dependencies = ["numpy==2.3.4", "pillow==12.0.0", "scipy==1.18.1", "scikit-image==0.26.0"]
# ///
"""Durable, two-role cyanobacteria preannotation with the existing Codex CLI.

SQLite owns job state. Models receive actual image attachments and frozen rules.
Masked-color jobs preserve both proposals and export 0/1/2 masks after human selection.
"""

import argparse
from concurrent.futures import ThreadPoolExecutor
from contextlib import contextmanager
from datetime import datetime, timezone
import json
import os
from pathlib import Path
import re
import shutil
import signal
import sqlite3
import subprocess
import sys
import tempfile
import threading
from types import SimpleNamespace

from PIL import Image

import cyanobacteria_annotation as annotation


AUDIT_SCHEMA = "cyanobacteria-audit/v1"
RULES = Path(__file__).with_name("cyanobacteria_annotation_rules.md")
RULES_VERSION = "cyanobacteria-visual-draft-20261102-r2"
MASKED_RULES = Path(__file__).with_name("cyanobacteria_masked_color_rules.md")
MASKED_RULES_VERSION = "cyanobacteria-masked-color-20261103-r4"
ACTIVE = ("pending", "annotating", "awaiting_review", "reviewing")
_SCHEMA_READY = set()
_SCHEMA_LOCK = threading.Lock()


def now():
    return datetime.now(timezone.utc).isoformat()


@contextmanager
def database(run):
    db = sqlite3.connect(run / "queue.sqlite3", timeout=30)
    db.row_factory = sqlite3.Row
    try:
        with db:
            yield db
    finally:
        db.close()


def dump(path, value):
    with tempfile.NamedTemporaryFile(mode="w", dir=path.parent, prefix=f".{path.name}-", delete=False,
                                     encoding="utf-8") as staging:
        json.dump(value, staging, ensure_ascii=False, indent=2)
        staging.write("\n")
        temporary = Path(staging.name)
    temporary.replace(path)


def ensure_schema(run):
    key = str(run.resolve())
    with _SCHEMA_LOCK:
        if key in _SCHEMA_READY:
            return
        with database(run) as db:
            db.execute("BEGIN IMMEDIATE")
            columns = {row[1] for row in db.execute("PRAGMA table_info(jobs)")}
            if "reviewer_labels" not in columns:
                db.execute("ALTER TABLE jobs ADD COLUMN reviewer_labels TEXT")
            db.execute("CREATE TABLE IF NOT EXISTS runtime_settings (key TEXT PRIMARY KEY,value TEXT NOT NULL)")
            db.execute("CREATE TABLE IF NOT EXISTS human_queue (job_id INTEGER PRIMARY KEY,status TEXT NOT NULL,"
                       "choice TEXT,note TEXT NOT NULL DEFAULT '',revision INTEGER NOT NULL DEFAULT 0,"
                       "updated_at TEXT NOT NULL,export_path TEXT)")
        _SCHEMA_READY.add(key)


def config(run):
    settings = annotation.read_json(run / "run.json")
    ensure_schema(run)
    with database(run) as db:
        settings.update({row[0]: json.loads(row[1]) for row in db.execute("SELECT key,value FROM runtime_settings")})
    return settings


def configure_workers(run, producer_workers=None, reviewer_workers=None):
    ensure_schema(run)
    proposed = {"producer_workers": producer_workers, "reviewer_workers": reviewer_workers}
    for value in proposed.values():
        if value is not None and (type(value) is not int or not 0 <= value <= 16):
            raise ValueError("Worker counts must be integers between 0 and 16")
    with database(run) as db:
        db.execute("BEGIN IMMEDIATE")
        settings = annotation.read_json(run / "run.json")
        settings.update({row[0]: json.loads(row[1]) for row in db.execute("SELECT key,value FROM runtime_settings")})
        for key, value in proposed.items():
            if value is not None:
                settings[key] = value
        settings["max_inflight"] = max(1, settings.get("producer_workers", 1) + settings.get("reviewer_workers", 1))
        for key in ("producer_workers", "reviewer_workers", "max_inflight"):
            db.execute("INSERT INTO runtime_settings(key,value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value",
                       (key, json.dumps(settings.get(key, 1))))
    return {key: settings[key] for key in ("producer_workers", "reviewer_workers", "max_inflight")}


def init(args):
    bloom_masks = getattr(args, "bloom_masks", None)
    parallel_pairs = getattr(args, "parallel_pairs", 1)
    if parallel_pairs < 1:
        raise ValueError("--parallel-pairs must be positive")
    if bloom_masks and args.packs:
        raise ValueError("--bloom-masks requires --images; prepared packs already own their pixel scope")
    if args.packs:
        sources = [{"pack": str(p.resolve()), "image": annotation.read_json(p / "task.json")["image"]}
                   for p in sorted(args.packs.iterdir()) if (p / "task.json").is_file()]
    else:
        sources = [{"source": str(p.resolve()), "image": p.name}
                   for p in sorted(args.images.iterdir())
                   if p.is_file() and p.suffix.lower() in (".jpg", ".jpeg", ".png", ".webp")]
    if not sources:
        raise ValueError("No source images or prepared task packs found")
    modes = {annotation.read_json(Path(item["pack"]) / "task.json").get("annotation_mode", "spatial-regions")
             for item in sources if "pack" in item}
    if len(modes) > 1:
        raise ValueError("Prepared packs must use the same annotation mode")
    masked_mode = bool(bloom_masks) or modes == {"masked-color-groups"}
    worker_counts = {role: getattr(args, f"{role}_workers", None) for role in ("producer", "reviewer")}
    worker_counts = {role: parallel_pairs if value is None else value for role, value in worker_counts.items()}
    if any(type(value) is not int or not 0 <= value <= 16 for value in worker_counts.values()):
        raise ValueError("Worker counts must be integers between 0 and 16")
    if bloom_masks:
        for source in sources:
            mask = bloom_masks / (Path(source["image"]).stem + ".png")
            if not mask.is_file():
                raise ValueError(f"Missing legacy bloom mask: {mask}")
            source["bloom_mask"] = str(mask.resolve())
    source_document = annotation.read_json(args.source_manifest) if args.source_manifest else {}
    metadata = {item["image"]: item for item in source_document.get("items", [])}
    if args.splits:
        dates = {}
        split_names = set()
        for split in ("train", "val", "test"):
            for image in (args.splits / f"{split}.txt").read_text(encoding="utf-8").splitlines():
                if not image.strip():
                    continue
                image = image.strip()
                match = re.match(r"DJI_(\d{8})", image)
                date = match[1] if match else None
                if image in split_names or (date in dates and dates[date] != split):
                    raise ValueError("Duplicate image or date crosses the supplied splits")
                split_names.add(image)
                metadata.setdefault(image, {}).update({"image": image, "split": split, "date": date})
                if date:
                    dates[date] = split
        if split_names != {item["image"] for item in sources}:
            raise ValueError("Split lists and local image names must match exactly")
    if metadata and set(metadata) != {item["image"] for item in sources}:
        raise ValueError("Source manifest and local image names must match exactly")
    if not args.packs and not args.centers and not bloom_masks:
        raise ValueError("--centers is required for spatial regions; use --bloom-masks for three color groups")
    for path in args.reference:
        with Image.open(path) as im:
            im.verify()
    args.out.mkdir(parents=True, exist_ok=False)
    (args.out / "jobs").mkdir()
    shutil.copyfile(MASKED_RULES if masked_mode else RULES, args.out / "RULES.md")
    if args.splits:
        (args.out / "splits").mkdir()
        for split in ("train", "val", "test"):
            shutil.copyfile(args.splits / f"{split}.txt", args.out / "splits" / f"{split}.txt")
    if args.centers:
        shutil.copyfile(args.centers, args.out / "centers.json")
    references = []
    for index, path in enumerate(args.reference):
        name = f"reference-{index + 1:02d}{path.suffix.lower()}"
        shutil.copyfile(path, args.out / name)
        references.append(name)
    settings = {"schema": "cyanobacteria-pipeline/v1", "created_at": now(),
                "dataset": args.dataset, "model": "gpt-6-luna", "reasoning_effort": "medium", "rules_status": "draft",
                "rules_version": MASKED_RULES_VERSION if masked_mode else RULES_VERSION,
                "annotation_mode": "masked-color-groups" if masked_mode else "spatial-regions",
                "producer_output_format": "color_group_classes" if masked_mode else "region_assignments", "regions": 3 if masked_mode else args.regions,
                "reviewer_proposals": masked_mode, "human_review_required": masked_mode,
                "require_chinese_notes": masked_mode,
                "reevaluation_consumer_enabled": False,
                "producer_workers": worker_counts["producer"], "reviewer_workers": worker_counts["reviewer"],
                "max_inflight": max(1, sum(worker_counts.values())), "references": references, "source_manifest": source_document,
                "scope": "all listed images; both masked-color proposals require human selection before export"}
    dump(args.out / "run.json", settings)
    with database(args.out) as db:
        db.execute("CREATE TABLE jobs (id INTEGER PRIMARY KEY, item TEXT NOT NULL, status TEXT NOT NULL, "
                   "producer TEXT, reviewer TEXT, labels TEXT, audit TEXT, error TEXT, updated_at TEXT NOT NULL)")
        for index, source in enumerate(sources, 1):
            source = {**metadata.get(source["image"], {}), **source}
            db.execute("INSERT INTO jobs(id,item,status,updated_at) VALUES (?,?,?,?)",
                       (index, json.dumps(source, ensure_ascii=False), "pending", now()))
    report(SimpleNamespace(run=args.out))


def output_schema(role, task, *, reviewer_proposals=False):
    masked = task.get("annotation_mode") == "masked-color-groups"
    groups = [r["color_group"] for r in task["regions"]] if masked else None
    region_keys = [str(r["id"]) for r in task["regions"]]
    integer_ids = {"type": "array", "items": {"type": "integer", "enum": [r["id"] for r in task["regions"]]}}
    image_name = {"type": "string", "enum": [task["image"]]}
    if role == "producer":
        keys = groups if masked else region_keys
        choice = {"type": "integer", "enum": [0, 1, 2]} if masked else {
            "type": "string", "enum": [*annotation.CLASS_KEYS, "glare_background", "review"]}
        properties = {"image": image_name,
                      "assignments": {"type": "object", "additionalProperties": False,
                                      "properties": {key: choice for key in keys}, "required": keys},
                      "note": {"type": "string"}}
        if masked:
            properties["glare_background_groups"] = {"type": "array", "items": {"type": "string", "enum": groups}}
    else:
        issue_key = "groups" if masked else "regions"
        issue_ids = {"type": "array", "items": {"type": "string", "enum": groups}} if masked else integer_ids
        properties = {"schema": {"type": "string", "enum": [AUDIT_SCHEMA]},
                      "image": image_name, "verdict": {"type": "string", "enum": ["pass", "suspect"]},
                      "issues": {"type": "array", "items": {"type": "object", "additionalProperties": False,
                                 "properties": {issue_key: issue_ids, "reason": {"type": "string"}},
                                 "required": [issue_key, "reason"]}}, "note": {"type": "string"}}
        if masked and reviewer_proposals:
            proposal = output_schema("producer", task)
            proposal["properties"].pop("image")
            proposal["required"].remove("image")
            properties["proposal"] = proposal
    return {"type": "object", "additionalProperties": False, "properties": properties, "required": list(properties)}


def claim(run, role, worker):
    ensure_schema(run)
    source_state, active_state, owner = ("pending", "annotating", "producer") if role == "producer" else (
        "awaiting_review", "reviewing", "reviewer")
    with database(run) as db:
        db.execute("BEGIN IMMEDIATE")
        row = db.execute(f"SELECT * FROM jobs WHERE status=? AND {owner}=? ORDER BY id LIMIT 1",
                         (active_state, worker)).fetchone()
        if row is None:
            if role == "producer":
                inflight = db.execute("SELECT COUNT(*) FROM jobs WHERE status IN ('annotating','awaiting_review','reviewing')").fetchone()[0]
                if inflight >= config(run)["max_inflight"]:
                    return {"state": "wait"}
                row = db.execute("SELECT * FROM jobs WHERE status=? ORDER BY id LIMIT 1", (source_state,)).fetchone()
            else:
                row = db.execute("SELECT * FROM jobs WHERE status=? AND producer != ? ORDER BY id LIMIT 1",
                                 (source_state, worker)).fetchone()
            if row is None:
                placeholders = ",".join("?" for _ in ACTIVE)
                active = db.execute(f"SELECT COUNT(*) FROM jobs WHERE status IN ({placeholders})", ACTIVE).fetchone()[0]
                return {"state": "wait" if active else "done"}
            db.execute(f"UPDATE jobs SET status=?,{owner}=?,updated_at=? WHERE id=?",
                       (active_state, worker, now(), row["id"]))
        item, job_id = json.loads(row["item"]), row["id"]
    job = run / "jobs" / f"{job_id:06d}"
    job.mkdir(exist_ok=True)
    pack = Path(item["pack"]) if "pack" in item else job / "pack"
    if not pack.exists():
        with tempfile.TemporaryDirectory(dir=job, prefix="prepare-") as staging:
            prepared = Path(staging) / "pack"
            if "bloom_mask" in item:
                annotation.prepare_masked_colors(SimpleNamespace(image=Path(item["source"]),
                    bloom_mask=Path(item["bloom_mask"]), out=prepared))
            else:
                annotation.prepare(SimpleNamespace(image=Path(item["source"]), centers=run / "centers.json",
                                                   roi=None, water_mask=None, regions=config(run)["regions"], out=prepared))
            prepared.rename(pack)
    task = annotation.read_json(pack / "task.json")
    # Keep native pixel geometry in the pack; attach legible scene/context previews.
    with Image.open(pack / "image.png") as im:
        im.thumbnail((1600, 1200))
        im.convert("RGB").save(job / "scene.jpg", quality=95)
    images = [job / "scene.jpg"]
    previews = [task[k] for k in ("scope_preview", "group_overview") if k in task] or ["overview.jpg"]
    for name in previews:
        with Image.open(pack / name) as im:
            im.thumbnail((1920, 1440))
            im.save(job / name, quality=95)
        images.append(job / name)
    images.extend([*[pack / p for p in task["region_pages"]],
                   *[run / p for p in config(run)["references"]]])
    if role == "reviewer":
        images.append(job / "draft-overlay.png")
    masked = task.get("annotation_mode") == "masked-color-groups"
    keys = [r["color_group"] if masked else str(r["id"]) for r in task["regions"]]
    inputs = {"state": "ready", "job_id": job_id, "role": role, "image": task["image"],
              "pack": str(pack.resolve()), "metadata": item, "task": task,
              "images": [str(p.resolve()) for p in images], "rules": str((run / "RULES.md").resolve()),
              "template": {"image": task["image"],
                           "assignments": {key: 0 if masked else "review" for key in keys}, "note": ""}}
    inputs["reviewer_proposals"] = config(run).get("reviewer_proposals", False)
    if masked:
        inputs["template"]["glare_background_groups"] = []
        inputs["group_ids"] = {r["color_group"]: r["id"] for r in task["regions"]}
    if role == "reviewer":
        inputs.pop("template")
        inputs["producer_labels"] = json.loads(row["labels"])
    dump(job / f"{role}-input.json", inputs)
    return inputs


def owned_job(db, job_id, role, worker):
    row = db.execute("SELECT * FROM jobs WHERE id=?", (job_id,)).fetchone()
    state = "annotating" if role == "producer" else "reviewing"
    if row is None or row["status"] != state or row[role] != worker:
        raise ValueError(f"Job {job_id} is not claimed by this {role}")
    if role == "reviewer" and row["producer"] == worker:
        raise ValueError("Producer cannot review its own work")
    return row


def submit(run, job_id, worker, decision):
    if config(run).get("require_chinese_notes"):
        validate_chinese_notes(decision.get("note", ""))
    with database(run) as db:
        row = owned_job(db, job_id, "producer", worker)
        job = run / "jobs" / f"{job_id:06d}"
        inputs = annotation.read_json(job / "producer-input.json")
        annotation.validate_decisions(inputs["task"], decision, allow_review=True)
        annotation.preview_decisions(Path(inputs["pack"]), decision, job / "draft-overlay.png")
        dump(job / "producer.json", decision)
        db.execute("UPDATE jobs SET labels=?,status='awaiting_review',error=NULL,updated_at=? WHERE id=?",
                   (json.dumps(decision, ensure_ascii=False), now(), row["id"]))


def decode_assignments(task, answer):
    """One required key per region makes glare an exclusive, unambiguous choice."""
    if task.get("annotation_mode") == "masked-color-groups":
        by_group = {r["color_group"]: r["id"] for r in task["regions"]}
        assignments = answer.get("assignments")
        if not isinstance(assignments, dict) or set(assignments) != set(by_group):
            raise ValueError("Assignments must match all available A/B/C groups exactly")
        glare = answer.get("glare_background_groups")
        if not isinstance(glare, list) or len(glare) != len(set(glare)) or any(g not in by_group for g in glare):
            raise ValueError("Invalid glare_background_groups")
        labels = {"schema": annotation.SCHEMA, "image": answer.get("image"),
                  **{key: [] for key in (*annotation.CLASS_KEYS, "glare_background", "review")},
                  "group_assignments": assignments, "note": answer.get("note", "")}
        key_by_value = {value: key for key, value in annotation.CLASS_KEYS.items()}
        for group, value in assignments.items():
            if type(value) is not int or value not in key_by_value:
                raise ValueError(f"Group {group} requires class 0, 1, or 2")
            labels[key_by_value[value]].append(by_group[group])
        labels["glare_background"] = [by_group[group] for group in glare]
        annotation.validate_decisions(task, labels, allow_review=True)
        return labels
    assignments = answer.get("assignments")
    expected = {str(r["id"]) for r in task["regions"]}
    if not isinstance(assignments, dict) or set(assignments) != expected:
        raise ValueError("Assignment keys must match all task region IDs exactly")
    labels = {"schema": annotation.SCHEMA, "image": answer.get("image"),
              **{key: [] for key in (*annotation.CLASS_KEYS, "glare_background", "review")}, "note": answer.get("note", "")}
    for key, choice in assignments.items():
        if choice not in (*annotation.CLASS_KEYS, "glare_background", "review"):
            raise ValueError(f"Unknown class choice for region {key}")
        labels[choice].append(int(key))
        if choice == "glare_background":
            labels["background"].append(int(key))
    annotation.validate_decisions(task, labels, allow_review=True)
    return labels


def decode_group_audit(task, answer):
    """Preserve the model's group references while reusing queue/export validation."""
    by_group = {r["color_group"]: r["id"] for r in task["regions"]}
    issues = answer.get("issues")
    if not isinstance(issues, list):
        raise ValueError("Audit requires an issues list")
    converted = []
    for issue in issues:
        groups = issue.get("groups")
        if not isinstance(groups, list) or any(g not in by_group for g in groups):
            raise ValueError("Audit contains unknown A/B/C groups")
        converted.append({**issue, "regions": [by_group[g] for g in groups]})
    result = {**answer, "issues": converted}
    if "proposal" in answer:
        if not isinstance(answer["proposal"], dict):
            raise ValueError("Reviewer must provide a complete proposal")
        result["reviewer_labels"] = decode_assignments(task, {"image": task["image"], **answer["proposal"]})
    return result


def validate_audit(task, labels, audit):
    if audit.get("schema") != AUDIT_SCHEMA or audit.get("image") != task["image"]:
        raise ValueError("Audit schema or image does not match")
    verdict, issues = audit.get("verdict"), audit.get("issues")
    if verdict not in ("pass", "suspect") or not isinstance(issues, list):
        raise ValueError("Audit requires pass/suspect and an issues list")
    known = {r["id"] for r in task["regions"]}
    for issue in issues:
        ids = issue.get("regions")
        if not isinstance(ids, list) or any(type(i) is not int or i not in known for i in ids):
            raise ValueError("Audit issue contains unknown region IDs")
        if not isinstance(issue.get("reason"), str) or not issue["reason"].strip():
            raise ValueError("Audit issues require visible evidence/reason")
    if verdict == "pass":
        annotation.validate_decisions(task, labels)
        if issues:
            raise ValueError("Passing audit must have no unresolved issues")
    elif not issues:
        raise ValueError("Suspect audit requires at least one issue")


def validate_chinese_notes(*texts):
    for value in texts:
        if not isinstance(value, str) or (value.strip() and not re.search(r"[\u3400-\u9fff]", value)):
            raise ValueError("备注与审核理由必须使用中文")


def proposals_match(first, second):
    return all(set(first[key]) == set(second[key]) for key in (*annotation.CLASS_KEYS, "glare_background"))


def audit_job(run, job_id, worker, audit):
    settings = config(run)
    reviewer_labels = audit.get("reviewer_labels")
    with database(run) as db:
        row = owned_job(db, job_id, "reviewer", worker)
        job = run / "jobs" / f"{job_id:06d}"
        inputs = annotation.read_json(job / "reviewer-input.json")
        labels = json.loads(row["labels"])
        validate_audit(inputs["task"], labels, audit)
        if settings.get("reviewer_proposals"):
            if reviewer_labels is None:
                raise ValueError("Reviewer must provide a complete proposal, including for suspect images")
            annotation.validate_decisions(inputs["task"], reviewer_labels)
            if audit["verdict"] == "pass" and not proposals_match(labels, reviewer_labels):
                raise ValueError("审核通过时两份方案的类别与反光列表必须一致；需要修改时应判存疑")
            if settings.get("require_chinese_notes"):
                validate_chinese_notes(audit.get("note", ""), reviewer_labels.get("note", ""),
                                       *(issue["reason"] for issue in audit["issues"]))
            dump(job / "reviewer-proposal.json", reviewer_labels)
            annotation.preview_decisions(Path(inputs["pack"]), reviewer_labels, job / "reviewer-overlay.png")
        saved_audit = {key: value for key, value in audit.items() if key != "reviewer_labels"}
        dump(job / "reviewer.json", saved_audit)
        db.execute("UPDATE jobs SET audit=?,reviewer_labels=?,status=?,error=NULL,updated_at=? WHERE id=?",
                   (json.dumps(saved_audit, ensure_ascii=False), json.dumps(reviewer_labels, ensure_ascii=False) if reviewer_labels else None,
                    audit["verdict"], now(), job_id))
        if settings.get("human_review_required"):
            db.execute("INSERT OR IGNORE INTO human_queue(job_id,status,updated_at) VALUES (?,'pending',?)", (job_id, now()))
    if audit["verdict"] == "pass" and not settings.get("human_review_required"):
        publish(run, job_id)


def runner_active(run):
    import fcntl
    path = run / "runner.lock"
    if not path.exists():
        return False
    with path.open() as lock:
        try:
            fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError:
            return True
        fcntl.flock(lock, fcntl.LOCK_UN)
    return False


def human_status(run):
    settings = config(run)
    with database(run) as db:
        counts = dict(db.execute("SELECT status,COUNT(*) FROM human_queue GROUP BY status"))
        machine_counts = dict(db.execute("SELECT status,COUNT(*) FROM jobs GROUP BY status"))
    return {"counts": {key: counts.get(key, 0) for key in ("pending", "accepted", "re_evaluate")},
            "machine_counts": machine_counts, "total": sum(machine_counts.values()),
            "settings": {key: settings.get(key, 1) for key in ("producer_workers", "reviewer_workers", "max_inflight")},
            "model": settings["model"], "rules_version": settings["rules_version"],
            "reevaluation_consumer_enabled": False, "runner_active": runner_active(run)}


def proposal_for_human(task, labels):
    by_id = {r["id"]: r["color_group"] for r in task["regions"]}
    return {"assignments": labels.get("group_assignments") or {by_id[rid]: value
                for key, value in annotation.CLASS_KEYS.items() for rid in labels[key]},
            "glare_background_groups": [by_id[rid] for rid in labels["glare_background"]],
            "note": labels.get("note_zh") or labels.get("note", "")}


def human_next(run):
    ensure_schema(run)
    with database(run) as db:
        row = db.execute("SELECT j.*,h.revision FROM human_queue h JOIN jobs j ON j.id=h.job_id "
                         "WHERE h.status='pending' AND j.status IN ('pass','suspect') "
                         "AND j.reviewer_labels IS NOT NULL ORDER BY j.id LIMIT 1").fetchone()
    if row is None:
        return None
    job = run / "jobs" / f"{row['id']:06d}"
    inputs = annotation.read_json(job / "reviewer-input.json")
    pack, task = Path(inputs["pack"]), inputs["task"]
    audit = json.loads(row["audit"])
    item = json.loads(row["item"])
    producer, reviewer = json.loads(row["labels"]), json.loads(row["reviewer_labels"])
    return {"job_id": row["id"], "revision": row["revision"], "image": item["image"], "split": item.get("split"),
            "verdict": audit["verdict"], "issues": audit["issues"], "note": audit.get("note", ""),
            "proposals_agree": proposals_match(producer, reviewer),
            "producer": proposal_for_human(task, producer),
            "reviewer": proposal_for_human(task, reviewer),
            "assets": {"original": str((pack / "image.png").resolve()), "scene": str((job / "scene.jpg").resolve()),
                       "groups": str((job / task["group_overview"]).resolve()),
                       "scope": str((job / task["scope_preview"]).resolve()),
                       "proposal_a": str((job / "draft-overlay.png").resolve()),
                       "proposal_b": str((job / "reviewer-overlay.png").resolve()),
                       "cards": [str((pack / name).resolve()) for name in task["region_pages"]]}}


def human_decide(run, job_id, choice, note="", revision=0):
    if choice not in ("producer", "reviewer", "re_evaluate") or not isinstance(note, str) or len(note) > 4000:
        raise ValueError("Choose producer, reviewer, or re_evaluate and provide a note of at most 4000 characters")
    ensure_schema(run)
    settings = config(run)
    with database(run) as db:
        db.execute("BEGIN IMMEDIATE")
        row = db.execute("SELECT j.*,h.status AS human_status,h.revision FROM jobs j "
                         "JOIN human_queue h ON h.job_id=j.id WHERE j.id=?", (job_id,)).fetchone()
        if row is None or row["human_status"] != "pending" or row["revision"] != revision:
            raise ValueError("This image was already reviewed or its revision changed; refresh the page")
        export_path = None
        if choice != "re_evaluate":
            job = run / "jobs" / f"{job_id:06d}"
            inputs = annotation.read_json(job / "reviewer-input.json")
            decision = json.loads(row["labels"] if choice == "producer" else row["reviewer_labels"])
            with tempfile.TemporaryDirectory(dir=job, prefix="human-export-") as staging:
                out = Path(staging) / "accepted"
                labels_path = Path(staging) / "labels.json"
                dump(labels_path, decision)
                annotation.export(SimpleNamespace(pack=Path(inputs["pack"]), labels=labels_path, out=out))
                provenance = annotation.read_json(out / "provenance.json")
                provenance.update({"status": "human_accepted", "human_review": "accepted_by_operator", "selected_proposal": choice,
                                   "human_note": note, "human_decision_at": now(), "dataset": settings["dataset"],
                                   "rules_status": settings["rules_status"], "rules_version": settings["rules_version"],
                                   "source_metadata": json.loads(row["item"]), "producer": row["producer"],
                                   "reviewer": row["reviewer"], "agent_review": row["status"]})
                dump(out / "provenance.json", provenance)
                target = job / "human-accepted"
                out.rename(target)
                export_path = str(target.resolve())
        status = "re_evaluate" if choice == "re_evaluate" else "accepted"
        db.execute("UPDATE human_queue SET status=?,choice=?,note=?,revision=revision+1,updated_at=?,export_path=? WHERE job_id=?",
                   (status, choice, note, now(), export_path, job_id))
    report(SimpleNamespace(run=run))
    return {"job_id": job_id, "status": status, "choice": choice, "revision": revision + 1,
            "export_ready": export_path is not None}


def publish(run, job_id):
    if config(run).get("human_review_required"):
        raise ValueError("Human selection is required; use the human review queue to export a proposal")
    job = run / "jobs" / f"{job_id:06d}"
    with database(run) as db:
        row = db.execute("SELECT * FROM jobs WHERE id=?", (job_id,)).fetchone()
    if row["status"] != "pass":
        raise ValueError("Only passed jobs can be exported")
    try:
        if not (job / "accepted").exists():
            inputs = annotation.read_json(job / "reviewer-input.json")
            with tempfile.TemporaryDirectory(dir=job, prefix="export-") as staging:
                out = Path(staging) / "accepted"
                annotation.export(SimpleNamespace(pack=Path(inputs["pack"]), labels=job / "producer.json", out=out))
                provenance = annotation.read_json(out / "provenance.json")
                provenance.update({"agent_review": "pass", "rules_status": config(run)["rules_status"],
                                   "rules_version": config(run)["rules_version"],
                                   "dataset": config(run)["dataset"], "source_metadata": json.loads(row["item"]),
                                   "producer": row["producer"], "reviewer": row["reviewer"], "human_review": "pending"})
                dump(out / "provenance.json", provenance)
                out.rename(job / "accepted")
    except Exception as error:
        with database(run) as db:
            db.execute("UPDATE jobs SET error=?,updated_at=? WHERE id=?", (f"Export failed: {error}", now(), job_id))
        raise
    with database(run) as db:
        db.execute("UPDATE jobs SET error=NULL,updated_at=? WHERE id=?", (now(), job_id))


def report(args):
    settings = config(args.run)
    with database(args.run) as db:
        rows = [dict(row) for row in db.execute("SELECT * FROM jobs ORDER BY id")]
        human = {row["job_id"]: dict(row) for row in db.execute("SELECT * FROM human_queue")}
    counts = {}
    manifest = []
    for row in rows:
        counts[row["status"]] = counts.get(row["status"], 0) + 1
        item = json.loads(row["item"])
        job = args.run / "jobs" / f"{row['id']:06d}"
        pack = Path(item["pack"]) if "pack" in item else job / "pack"
        human_row = human.get(row["id"], {})
        output = Path(human_row["export_path"]) if human_row.get("export_path") else job / "accepted"
        export_ready = (human_row.get("status") == "accepted" if settings.get("human_review_required") else row["status"] == "pass") and (output / "mask.png").is_file()
        manifest.append({"job_id": row["id"], "image": item["image"], "split": item.get("split"),
                         "image_path": str((pack / "image.png").resolve()), "export_ready": export_ready,
                         "status": row["status"], "source": item,
                         "mask": str((output / "mask.png").resolve()) if export_ready else None,
                         "human_status": human_row.get("status"), "human_choice": human_row.get("choice"),
                         "human_note": human_row.get("note"),
                         "selected_labels": json.loads(row["reviewer_labels"] if human_row.get("choice") == "reviewer" else row["labels"])
                                            if human_row.get("status") == "accepted" else None,
                         "labels": json.loads(row["labels"]) if row["labels"] else None,
                         "reviewer_labels": json.loads(row["reviewer_labels"]) if row["reviewer_labels"] else None,
                         "audit": json.loads(row["audit"]) if row["audit"] else None, "error": row["error"]})
    summary = {"total": len(rows), "counts": counts, "finished": not any(k in ACTIVE for k in counts),
               "all_reviewed": counts.get("pass", 0) + counts.get("suspect", 0) == len(rows),
               "pending_exports": sum((r["human_status"] == "accepted" if settings.get("human_review_required") else r["status"] == "pass")
                                      and not r["export_ready"] for r in manifest),
               "human_counts": {key: sum(row["status"] == key for row in human.values()) for key in ("pending", "accepted", "re_evaluate")},
               "reevaluation_consumer_enabled": False, "rules_status": settings["rules_status"], "updated_at": now()}
    dump(args.run / "summary.json", summary)
    for name, selected in (("manifest", manifest), ("accepted", [r for r in manifest if r["export_ready"]]),
                           ("suspect", [r for r in manifest if r["status"] == "suspect"])):
        (args.run / f"{name}.jsonl").write_text(
            "".join(json.dumps(item, ensure_ascii=False) + "\n" for item in selected), encoding="utf-8")
    print(json.dumps(summary, ensure_ascii=False), flush=True)
    return summary


def progress(run):
    """Refresh the small progress file after each review; full manifests on request/end."""
    with database(run) as db:
        counts = dict(db.execute("SELECT status,COUNT(*) FROM jobs GROUP BY status"))
        human_counts = dict(db.execute("SELECT status,COUNT(*) FROM human_queue GROUP BY status"))
    total = sum(counts.values())
    summary = {"total": total, "counts": counts, "finished": not any(k in ACTIVE for k in counts),
               "all_reviewed": counts.get("pass", 0) + counts.get("suspect", 0) == total,
               "human_counts": {key: human_counts.get(key, 0) for key in ("pending", "accepted", "re_evaluate")},
               "reevaluation_consumer_enabled": False,
               "rules_status": config(run)["rules_status"], "updated_at": now()}
    dump(run / "summary.json", summary)


def run_model_process(command, prompt, events, errors, timeout):
    # Codex can be a Node wrapper with a native child; terminate the whole call.
    with subprocess.Popen(command, stdin=subprocess.PIPE, stdout=events, stderr=errors,
                          text=True, start_new_session=True) as process:
        try:
            process.communicate(prompt, timeout=timeout)
        except subprocess.TimeoutExpired:
            try:
                os.killpg(process.pid, signal.SIGKILL)
            except ProcessLookupError:
                pass
            process.communicate()
            raise
        return process.returncode


def invoke_model(run, inputs, role, executable, timeout):
    job = run / "jobs" / f"{inputs['job_id']:06d}"
    attempt = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%S%f")
    result = job / f"{role}-{attempt}.json"
    schema_file = job / f"{role}.schema.json"
    dump(schema_file, output_schema(role, inputs["task"], reviewer_proposals=inputs.get("reviewer_proposals", False)))
    rules = (run / "RULES.md").read_text(encoding="utf-8")
    model_inputs = {key: value for key, value in inputs.items() if key != "template"}
    prompt = (f"你是独立的蓝藻图像{'标注员' if role == 'producer' else '审核员'}。"
              "本次实际附上 input.images 中按顺序列出的全部图片。逐张查看图片，依照下列规则完成一个任务。"
              "仅返回符合输出 schema 的 JSON。任务材料已经齐全，直接分析图片并完成输出。\n\n"
              + rules + "\n\n任务材料：\n" + json.dumps(model_inputs, ensure_ascii=False))
    command = [executable, "exec", "--model", "gpt-6-luna", "--sandbox", "read-only", "--ephemeral",
               "-c", 'model_reasoning_effort="medium"', "--disable", "apps",
               "-c", "mcp_servers.node_repl.enabled=false", "-c", "mcp_servers.cua_repl.enabled=false",
               "-c", "mcp_servers.codex_app.enabled=false",
               "--skip-git-repo-check", "--cd", str(job.resolve()), "--color", "never", "--json",
               "--output-schema", str(schema_file.resolve()),
               "--output-last-message", str(result.resolve())]
    for path in inputs["images"]:
        command.extend(["--image", path])
    command.append("-")
    dump(job / f"{role}-{attempt}-request.json", {"model": "gpt-6-luna", "role": role,
         "reasoning_effort": "medium", "images": inputs["images"],
         "rules_version": config(run)["rules_version"], "output_schema": str(schema_file.resolve()), "started_at": now()})
    with (job / f"{role}-{attempt}.events.jsonl").open("w") as events, (job / f"{role}-{attempt}.stderr.log").open("w") as errors:
        returncode = run_model_process(command, prompt, events, errors, timeout)
    if returncode:
        raise RuntimeError(f"Codex {role} exited {returncode}; see {job / f'{role}-{attempt}.stderr.log'}")
    answer = annotation.read_json(result)
    if role == "producer":
        return decode_assignments(inputs["task"], answer)
    return decode_group_audit(inputs["task"], answer) if inputs["task"].get("annotation_mode") == "masked-color-groups" else answer


def run_workers(args):
    if args.detach:
        command = [sys.executable, str(Path(__file__).resolve()), "run", "--run", str(args.run.resolve()),
                   "--codex", args.codex, "--timeout", str(args.timeout)]
        with (args.run / "runner.log").open("a") as log:
            process = subprocess.Popen(command, stdin=subprocess.DEVNULL, stdout=log, stderr=log, start_new_session=True)
        dump(args.run / "runner.json", {"pid": process.pid, "started_at": now(), "command": command})
        print(json.dumps({"pid": process.pid, "log": str(args.run / "runner.log")}))
        return
    # A single supervisor per run; each image keeps its producer -> reviewer order.
    import fcntl
    with (args.run / "runner.lock").open("a") as lock:
        try:
            fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError as error:
            raise ValueError("This run already has an active supervisor") from error
        (args.run / "STOP").unlink(missing_ok=True)
        settings = config(args.run)
        with database(args.run) as db:
            passed = [row[0] for row in db.execute("SELECT id FROM jobs WHERE status='pass'")]
        if not settings.get("human_review_required"):
            for job_id in passed:
                publish(args.run, job_id)
        stop = threading.Event()

        def worker(role, index):
            # Keep the original first-worker name so older interrupted queues resume.
            worker_id = f"luna-{role}" if index == 1 else f"luna-{role}-{index}"
            while not stop.is_set():
                if index > config(args.run).get(f"{role}_workers", 1):
                    return
                if (args.run / "STOP").exists():
                    stop.set()
                    return
                job_id = None
                try:
                    inputs = claim(args.run, role, worker_id)
                    if inputs["state"] == "done":
                        return
                    if inputs["state"] == "wait":
                        stop.wait(2)
                        continue
                    job_id = inputs["job_id"]
                    answer = invoke_model(args.run, inputs, role, args.codex, args.timeout)
                    if role == "producer":
                        submit(args.run, job_id, worker_id, answer)
                    else:
                        audit_job(args.run, job_id, worker_id, answer)
                        progress(args.run)
                    print(json.dumps({"job": job_id, "role": role, "at": now()}), flush=True)
                except Exception as error:
                    # Preparation can fail after claiming but before returning inputs.
                    with database(args.run) as db:
                        state = "annotating" if role == "producer" else "reviewing"
                        db.execute(f"UPDATE jobs SET status=?,error=?,updated_at=? WHERE status=? AND {role}=?",
                                   (f"error_{role}", str(error), now(), state, worker_id))
                    print(json.dumps({"job": job_id, "role": role, "error": str(error)}), flush=True)
                    # An image timeout stays retryable while other images continue.
                    if isinstance(error, (RuntimeError, OSError)):
                        stop.set()

        with ThreadPoolExecutor(max_workers=32) as pool:
            futures = {}
            try:
                while not stop.is_set():
                    if (args.run / "STOP").exists():
                        stop.set()
                        break
                    with database(args.run) as db:
                        active = db.execute("SELECT COUNT(*) FROM jobs WHERE status IN ('pending','annotating','awaiting_review','reviewing')").fetchone()[0]
                    if not active:
                        stop.set()
                        break
                    settings = config(args.run)
                    for key, future in list(futures.items()):
                        if future.done():
                            future.result()
                            del futures[key]
                    for role in ("producer", "reviewer"):
                        for index in range(1, settings.get(f"{role}_workers", 1) + 1):
                            key = (role, index)
                            if key not in futures:
                                futures[key] = pool.submit(worker, role, index)
                    stop.wait(.25)
                for future in futures.values():
                    future.result()
            except KeyboardInterrupt:
                stop.set()
                raise
        report(SimpleNamespace(run=args.run))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="command", required=True)
    initialize = commands.add_parser("init")
    source = initialize.add_mutually_exclusive_group(required=True)
    source.add_argument("--packs", type=Path)
    source.add_argument("--images", type=Path)
    initialize.add_argument("--centers", type=Path)
    initialize.add_argument("--bloom-masks", type=Path, help="Legacy binary PNG masks; fit only three color groups inside nonzero pixels")
    initialize.add_argument("--source-manifest", type=Path)
    initialize.add_argument("--splits", type=Path, help="Existing train.txt, val.txt and test.txt; preserved without repartitioning")
    initialize.add_argument("--dataset", default="development")
    initialize.add_argument("--reference", action="append", type=Path, default=[])
    initialize.add_argument("--regions", type=int, default=24)
    initialize.add_argument("--parallel-pairs", type=int, default=1,
                            help="Producer and reviewer workers per role; 2 allows up to 4 concurrent model calls")
    initialize.add_argument("--producer-workers", type=int, help="Annotation concurrency, 0 pauses new claims")
    initialize.add_argument("--reviewer-workers", type=int, help="Review concurrency, 0 pauses new claims")
    initialize.add_argument("--out", type=Path, required=True)
    initialize.set_defaults(action=init)
    for name in ("next", "submit", "audit", "status", "retry", "stop", "run", "configure"):
        command = commands.add_parser(name)
        command.add_argument("--run", type=Path, required=True)
        if name in ("next", "submit", "audit"):
            command.add_argument("--worker", required=True)
        if name == "next":
            command.add_argument("--role", choices=("producer", "reviewer"), required=True)
        if name in ("submit", "audit", "retry"):
            command.add_argument("--job", type=int, required=True)
        if name in ("submit", "audit"):
            command.add_argument("--result", type=Path, required=True)
        if name == "run":
            command.add_argument("--codex", default="codex")
            command.add_argument("--timeout", type=int, default=300)
            command.add_argument("--detach", action="store_true")
        if name == "configure":
            command.add_argument("--producer-workers", type=int)
            command.add_argument("--reviewer-workers", type=int)
    args = parser.parse_args()
    if args.command == "init" and args.regions < 1:
        parser.error("--regions must be positive")
    try:
        if args.command == "init":
            init(args)
        elif args.command == "next":
            print(json.dumps(claim(args.run, args.role, args.worker), ensure_ascii=False))
        elif args.command in ("submit", "audit"):
            action = submit if args.command == "submit" else audit_job
            action(args.run, args.job, args.worker, annotation.read_json(args.result))
        elif args.command == "status":
            report(args)
        elif args.command == "configure":
            print(json.dumps(configure_workers(args.run, args.producer_workers, args.reviewer_workers)))
        elif args.command == "stop":
            dump(args.run / "STOP", {"requested_at": now(), "behavior": "finish current calls, then stop claiming"})
            print("Stop requested; current image calls will finish before workers exit")
        elif args.command == "retry":
            with database(args.run) as db:
                row = db.execute("SELECT status FROM jobs WHERE id=?", (args.job,)).fetchone()
                if row is None or row[0] not in ("error_producer", "error_reviewer"):
                    raise ValueError("Retry only accepts failed jobs; completed reviews remain immutable")
                state = "pending" if row[0] == "error_producer" else "awaiting_review"
                db.execute("UPDATE jobs SET status=?,error=NULL,updated_at=? WHERE id=?", (state, now(), args.job))
        else:
            run_workers(args)
    except (ValueError, FileExistsError) as error:
        parser.exit(2, f"{error}\n")


if __name__ == "__main__":
    main()
