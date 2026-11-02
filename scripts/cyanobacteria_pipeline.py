#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.11"
# dependencies = ["numpy==2.3.4", "pillow==12.0.0", "scikit-image==0.26.0"]
# ///
"""Durable, two-role cyanobacteria preannotation with the existing Codex CLI.

SQLite owns job state. Models receive actual image attachments and frozen rules.
Only agent-approved jobs export 0/1/2 masks; suspect jobs preserve their drafts.
"""

import argparse
from concurrent.futures import ThreadPoolExecutor
from contextlib import contextmanager
from datetime import datetime, timezone
import json
from pathlib import Path
import re
import shutil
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
ACTIVE = ("pending", "annotating", "awaiting_review", "reviewing")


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


def config(run):
    return annotation.read_json(run / "run.json")


def init(args):
    if args.packs:
        sources = [{"pack": str(p.resolve()), "image": annotation.read_json(p / "task.json")["image"]}
                   for p in sorted(args.packs.iterdir()) if (p / "task.json").is_file()]
    else:
        sources = [{"source": str(p.resolve()), "image": p.name}
                   for p in sorted(args.images.iterdir())
                   if p.is_file() and p.suffix.lower() in (".jpg", ".jpeg", ".png", ".webp")]
    if not sources:
        raise ValueError("No source images or prepared task packs found")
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
    if not args.packs and not args.centers:
        raise ValueError("--centers is required when preparing source images")
    for path in args.reference:
        with Image.open(path) as im:
            im.verify()
    args.out.mkdir(parents=True, exist_ok=False)
    (args.out / "jobs").mkdir()
    shutil.copyfile(RULES, args.out / "RULES.md")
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
                "rules_version": RULES_VERSION, "producer_output_format": "region_assignments", "regions": args.regions,
                "max_inflight": 2, "references": references, "source_manifest": source_document,
                "scope": "all listed images; agent-approved preannotations pending human standards review"}
    dump(args.out / "run.json", settings)
    with database(args.out) as db:
        db.execute("CREATE TABLE jobs (id INTEGER PRIMARY KEY, item TEXT NOT NULL, status TEXT NOT NULL, "
                   "producer TEXT, reviewer TEXT, labels TEXT, audit TEXT, error TEXT, updated_at TEXT NOT NULL)")
        for index, source in enumerate(sources, 1):
            source = {**metadata.get(source["image"], {}), **source}
            db.execute("INSERT INTO jobs(id,item,status,updated_at) VALUES (?,?,?,?)",
                       (index, json.dumps(source, ensure_ascii=False), "pending", now()))
    report(SimpleNamespace(run=args.out))


def output_schema(role, task):
    region_keys = [str(r["id"]) for r in task["regions"]]
    integer_ids = {"type": "array", "items": {"type": "integer", "enum": [r["id"] for r in task["regions"]]}}
    image_name = {"type": "string", "enum": [task["image"]]}
    if role == "producer":
        choice = {"type": "string", "enum": [*annotation.CLASS_KEYS, "glare_background", "review"]}
        properties = {"image": image_name,
                      "assignments": {"type": "object", "additionalProperties": False,
                                      "properties": {key: choice for key in region_keys}, "required": region_keys},
                      "note": {"type": "string"}}
    else:
        properties = {"schema": {"type": "string", "enum": [AUDIT_SCHEMA]},
                      "image": image_name, "verdict": {"type": "string", "enum": ["pass", "suspect"]},
                      "issues": {"type": "array", "items": {"type": "object", "additionalProperties": False,
                                 "properties": {"regions": integer_ids, "reason": {"type": "string"}},
                                 "required": ["regions", "reason"]}}, "note": {"type": "string"}}
    return {"type": "object", "additionalProperties": False, "properties": properties, "required": list(properties)}


def claim(run, role, worker):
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
            annotation.prepare(SimpleNamespace(image=Path(item["source"]), centers=run / "centers.json",
                                               roi=None, water_mask=None, regions=config(run)["regions"], out=prepared))
            prepared.rename(pack)
    task = annotation.read_json(pack / "task.json")
    # Keep native pixel geometry in the pack; attach legible scene/context previews.
    with Image.open(pack / "image.png") as im:
        im.thumbnail((1600, 1200))
        im.convert("RGB").save(job / "scene.jpg", quality=95)
    with Image.open(pack / "overview.jpg") as im:
        im.thumbnail((1920, 1440))
        im.save(job / "overview.jpg", quality=95)
    images = [job / "scene.jpg", job / "overview.jpg", *[pack / p for p in task["region_pages"]],
              *[run / p for p in config(run)["references"]]]
    if role == "reviewer":
        images.append(job / "draft-overlay.png")
    inputs = {"state": "ready", "job_id": job_id, "role": role, "image": task["image"],
              "pack": str(pack.resolve()), "metadata": item, "task": task,
              "images": [str(p.resolve()) for p in images], "rules": str((run / "RULES.md").resolve()),
              "template": {"image": task["image"],
                           "assignments": {str(r["id"]): "review" for r in task["regions"]}, "note": ""}}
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


def audit_job(run, job_id, worker, audit):
    with database(run) as db:
        row = owned_job(db, job_id, "reviewer", worker)
        job = run / "jobs" / f"{job_id:06d}"
        inputs = annotation.read_json(job / "reviewer-input.json")
        labels = json.loads(row["labels"])
        validate_audit(inputs["task"], labels, audit)
        dump(job / "reviewer.json", audit)
        db.execute("UPDATE jobs SET audit=?,status=?,error=NULL,updated_at=? WHERE id=?",
                   (json.dumps(audit, ensure_ascii=False), audit["verdict"], now(), job_id))
    if audit["verdict"] == "pass":
        publish(run, job_id)


def publish(run, job_id):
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
    with database(args.run) as db:
        rows = [dict(row) for row in db.execute("SELECT * FROM jobs ORDER BY id")]
    counts = {}
    manifest = []
    for row in rows:
        counts[row["status"]] = counts.get(row["status"], 0) + 1
        item = json.loads(row["item"])
        job = args.run / "jobs" / f"{row['id']:06d}"
        pack = Path(item["pack"]) if "pack" in item else job / "pack"
        export_ready = row["status"] == "pass" and (job / "accepted" / "mask.png").is_file()
        manifest.append({"job_id": row["id"], "image": item["image"], "split": item.get("split"),
                         "image_path": str((pack / "image.png").resolve()), "export_ready": export_ready,
                         "status": row["status"], "source": item,
                         "mask": str((job / "accepted" / "mask.png").resolve()) if export_ready else None,
                         "labels": json.loads(row["labels"]) if row["labels"] else None,
                         "audit": json.loads(row["audit"]) if row["audit"] else None, "error": row["error"]})
    summary = {"total": len(rows), "counts": counts, "finished": not any(k in ACTIVE for k in counts),
               "all_reviewed": counts.get("pass", 0) + counts.get("suspect", 0) == len(rows),
               "pending_exports": sum(r["status"] == "pass" and not r["export_ready"] for r in manifest),
               "rules_status": config(args.run)["rules_status"], "updated_at": now()}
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
    total = sum(counts.values())
    summary = {"total": total, "counts": counts, "finished": not any(k in ACTIVE for k in counts),
               "all_reviewed": counts.get("pass", 0) + counts.get("suspect", 0) == total,
               "rules_status": config(run)["rules_status"], "updated_at": now()}
    dump(run / "summary.json", summary)


def invoke_model(run, inputs, role, executable, timeout):
    job = run / "jobs" / f"{inputs['job_id']:06d}"
    attempt = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%S%f")
    result = job / f"{role}-{attempt}.json"
    schema_file = job / f"{role}.schema.json"
    dump(schema_file, output_schema(role, inputs["task"]))
    rules = (run / "RULES.md").read_text(encoding="utf-8")
    prompt = (f"你是独立的蓝藻图像{'标注员' if role == 'producer' else '审核员'}。"
              "本次实际附上 input.images 中按顺序列出的全部图片。逐张查看图片，依照下列规则完成一个任务。"
              "仅返回符合输出 schema 的 JSON。任务材料已经齐全，直接分析图片并完成输出。\n\n"
              + rules + "\n\n任务材料：\n" + json.dumps(inputs, ensure_ascii=False))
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
        process = subprocess.run(command, input=prompt, text=True, stdout=events, stderr=errors, timeout=timeout)
    if process.returncode:
        raise RuntimeError(f"Codex {role} exited {process.returncode}; see {job / f'{role}-{attempt}.stderr.log'}")
    answer = annotation.read_json(result)
    return decode_assignments(inputs["task"], answer) if role == "producer" else answer


def run_workers(args):
    if args.detach:
        command = [sys.executable, str(Path(__file__).resolve()), "run", "--run", str(args.run.resolve()),
                   "--codex", args.codex, "--timeout", str(args.timeout)]
        with (args.run / "runner.log").open("a") as log:
            process = subprocess.Popen(command, stdin=subprocess.DEVNULL, stdout=log, stderr=log, start_new_session=True)
        dump(args.run / "runner.json", {"pid": process.pid, "started_at": now(), "command": command})
        print(json.dumps({"pid": process.pid, "log": str(args.run / "runner.log")}))
        return
    # A single supervisor per run; two model roles overlap across different images.
    import fcntl
    with (args.run / "runner.lock").open("a") as lock:
        try:
            fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError as error:
            raise ValueError("This run already has an active supervisor") from error
        (args.run / "STOP").unlink(missing_ok=True)
        with database(args.run) as db:
            passed = [row[0] for row in db.execute("SELECT id FROM jobs WHERE status='pass'")]
        for job_id in passed:
            publish(args.run, job_id)
        stop = threading.Event()

        def worker(role):
            worker_id = f"luna-{role}"
            while not stop.is_set():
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
                    if isinstance(error, (RuntimeError, OSError, subprocess.TimeoutExpired)):
                        stop.set()

        with ThreadPoolExecutor(max_workers=2) as pool:
            futures = [pool.submit(worker, role) for role in ("producer", "reviewer")]
            try:
                for future in futures:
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
    initialize.add_argument("--source-manifest", type=Path)
    initialize.add_argument("--splits", type=Path, help="Existing train.txt, val.txt and test.txt; preserved without repartitioning")
    initialize.add_argument("--dataset", default="development")
    initialize.add_argument("--reference", action="append", type=Path, default=[])
    initialize.add_argument("--regions", type=int, default=24)
    initialize.add_argument("--out", type=Path, required=True)
    initialize.set_defaults(action=init)
    for name in ("next", "submit", "audit", "status", "retry", "stop", "run"):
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
