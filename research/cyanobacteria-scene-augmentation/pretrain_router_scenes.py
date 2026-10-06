#!/usr/bin/env python3
"""V1-train-only SigLIP scene pretraining; downstream routers inherit only encoder."""
import argparse
import copy
import json
import math
import random
import sys
import time
from collections import Counter
from pathlib import Path

import cv2
import torch
from torch.nn import functional as F

from train_adapted_router import Encoder, extract, predictions, state_cpu, make_head, amp
from train_rgb_router import EXPERTS, seed_all, write_json


SCOPE = ("Scene representation pretraining on V1 train sources only; three held-out "
         "train dates select fine-tuning duration, then refit all 17 train dates. "
         "Original validation/test metadata are used only for disjointness checks; "
         "their images and router performance labels are never used. Downstream "
         "router initializes encoder only, with a fresh routing head; scene accuracy "
         "does not establish routing quality.")


def read_train_rows(dataset):
    """Read split metadata for isolation, but resolve/open only training images."""
    sources = {s: set() for s in ("train", "validation", "test")}
    dates = {s: set() for s in sources}
    source_dates, rows = {}, []
    with (dataset / "samples.jsonl").open() as stream:
        for line in stream:
            if not line.strip():
                continue
            sample = json.loads(line)
            split = sample["source_split"]
            if split not in sources:
                raise ValueError(f"Unknown source split: {split}")
            source_id = Path(sample["source_image"]).stem
            date = str(sample["source_date"])
            if source_dates.setdefault(source_id, date) != date:
                raise ValueError(f"Source spans dates: {source_id}")
            sources[split].add(source_id)
            dates[split].add(date)
            if split == "train":
                if sample["scene"] not in EXPERTS:
                    raise ValueError(f"Unexpected train scene: {sample['scene']}")
                rows.append({"image": sample["image"], "source_id": source_id,
                             "date": date, "scene": sample["scene"],
                             "level": sample["level"], "source_split": split})
    for split in ("validation", "test"):
        if not sources[split]:
            raise ValueError(f"Missing {split} metadata; cannot verify isolation")
        if sources["train"] & sources[split] or dates["train"] & dates[split]:
            raise ValueError(f"Training source/date overlaps {split}")
    if (len(rows), len(sources["train"]), len(dates["train"])) != (7389, 821, 17):
        raise ValueError("Expected 7389 train views / 821 sources / 17 dates")
    if len({r["image"] for r in rows}) != len(rows):
        raise ValueError("Duplicate train images")
    expected = {(source, scene, level): 1 for source in sources["train"]
                for scene in EXPERTS for level in ("weak", "medium", "strong")}
    if Counter((r["source_id"], r["scene"], r["level"]) for r in rows) != expected:
        raise ValueError("Each source must have exactly three scenes x three levels")
    for row in rows:
        if not (dataset / "images" / row["image"]).is_file():
            raise FileNotFoundError(dataset / "images" / row["image"])
    rows.sort(key=lambda r: r["image"])
    isolation = {s: {"sources": len(sources[s]), "dates": sorted(dates[s])} for s in sources}
    return rows, isolation


def metrics(encoder, head, prefix, pooled, labels, indices, adapted, batch_size):
    logits = predictions(encoder, head, prefix, pooled, indices, adapted, batch_size)
    target = labels[indices]
    ce = F.cross_entropy(logits, target).item()
    if not math.isfinite(ce):
        raise RuntimeError("Nonfinite scene evaluation CE")
    return {"views": len(indices), "accuracy": (logits.argmax(1) == target).float().mean().item(),
            "ce": ce}


def fit(base, prefix, pooled, labels, train_idx, valid_idx, fine_epochs, args, emit, name):
    """Each call starts from original pretrained weights; only stage two selects."""
    seed_all(42)
    encoder = copy.deepcopy(base).to(args.device)
    head = make_head(encoder.dim).to(args.device)
    indices = torch.as_tensor(train_idx, device=args.device)
    histories = []
    selected_fine = fine_epochs
    for stage, cap in enumerate((3, 12)):
        seed_all(42 + stage)
        adapted = stage == 1
        encoder.configure_tail(adapted)
        groups = [{"params": head.parameters(), "lr": 1e-4 if adapted else 1e-3}]
        if adapted:
            groups.append({"params": [p for p in encoder.parameters() if p.requires_grad], "lr": 1e-5})
        optimizer = torch.optim.AdamW(groups, weight_decay=1e-4)
        # The refit uses the same first N learning rates, not a shortened cosine.
        scheduler = torch.optim.lr_scheduler.LambdaLR(
            optimizer, lambda e: .1 + .9 * (1 + math.cos(math.pi * e / cap)) / 2)
        limit = fine_epochs if adapted else 3
        best_key, best_epoch, best, stale = None, 0, None, 0
        history = []
        if adapted:
            entry = {"epoch": 0, "optimization_ce": None,
                     "train": metrics(encoder, head, prefix, pooled, labels, train_idx,
                                      True, args.batch_size)}
            if valid_idx is not None:
                entry["validation"] = metrics(encoder, head, prefix, pooled, labels, valid_idx,
                                              True, args.batch_size)
                best_key = (entry["validation"]["accuracy"], -entry["validation"]["ce"])
                best = {"encoder": state_cpu(encoder), "head": state_cpu(head)}
            history.append(entry)
            emit({"fit": name, "stage": stage + 1, **entry})
        for epoch in range(1, limit + 1):
            start = time.perf_counter()
            encoder.configure_tail(adapted)
            head.train()
            order = indices[torch.randperm(len(indices), device=args.device)]
            learning_rates = [g["lr"] for g in optimizer.param_groups]
            total_ce, updates = 0., 0
            for group in order.split(64):
                optimizer.zero_grad(set_to_none=True)
                for batch in group.split(args.batch_size):
                    if adapted:
                        with amp():
                            logits = head(encoder.tail(prefix[batch]))
                    else:
                        logits = head(pooled[batch].float())
                    loss = F.cross_entropy(logits.float(), labels[batch], reduction="sum") / len(group)
                    if not torch.isfinite(loss):
                        raise RuntimeError(f"Nonfinite loss: {name} stage={stage + 1} epoch={epoch}")
                    loss.backward()
                    total_ce += loss.item() * len(group)
                optimizer.step()
                updates += 1
            scheduler.step()
            entry = {"epoch": epoch, "optimization_ce": total_ce / len(indices),
                     "learning_rates_head_then_encoder": learning_rates, "updates": updates,
                     "train": metrics(encoder, head, prefix, pooled, labels, train_idx,
                                      adapted, args.batch_size)}
            if valid_idx is not None:
                entry["validation"] = metrics(encoder, head, prefix, pooled, labels, valid_idx,
                                              adapted, args.batch_size)
                if adapted:
                    key = (entry["validation"]["accuracy"], -entry["validation"]["ce"])
                    if key > best_key:
                        best_key, best_epoch, stale = key, epoch, 0
                        best = {"encoder": state_cpu(encoder), "head": state_cpu(head)}
                    else:
                        stale += 1
            entry["seconds"] = time.perf_counter() - start
            history.append(entry)
            emit({"fit": name, "stage": stage + 1, **entry})
            if adapted and valid_idx is not None and stale >= 3:
                break
        if adapted and valid_idx is not None:
            encoder.load_state_dict(best["encoder"], strict=True)
            head.load_state_dict(best["head"], strict=True)
            selected_fine = best_epoch
        histories.append({"stage": stage + 1, "selected_epoch": selected_fine if adapted else 3,
                          "epochs": history})
    encoder.configure_tail(False)
    head.eval()
    return encoder, head, selected_fine, histories


def train(args):
    if torch.device(args.device).type != "cuda":
        raise ValueError("The shared BF16 encoder path requires a CUDA device")
    if not 1 <= args.batch_size <= 64:
        raise ValueError("Microbatch size must be in [1, 64]")
    if not args.weights.is_file():
        raise FileNotFoundError(args.weights)
    args.output.mkdir(parents=True, exist_ok=False)
    sys.path.insert(0, str(args.project / "src"))
    args.kind, args.images = "siglip2", args.dataset / "images"
    protocol = {"status": "checking_data", "kind": args.kind, "scope": SCOPE,
                "project": str(args.project), "dataset": str(args.dataset), "weights": str(args.weights),
                "scene_order": list(EXPERTS), "seed": 42, "stage_seeds": [42, 43],
                "stage1": "fixed 3 epochs, frozen encoder, head CE lr1e-3",
                "stage2": "max12 epochs, last2blocks/norm/pool lr1e-5, head lr1e-4",
                "optimizer": "AdamW wd1e-4; each stage cosine to .1; refit keeps original schedule horizon",
                "effective_batch": 64, "microbatch": args.batch_size,
                "selection": "scene accuracy, exact tie by lower CE; stage2 BF16 epoch0; patience3",
                "cache": "shared extract/Images: fixed eval prefix through first10 blocks, train images only",
                "preprocessing": "shared 896 center ROI -> PIL bicubic384, mean/std .5",
                "refit": "original SigLIP and fresh scene head; all17 train dates; 3+selected epochs"}
    write_json(args.output / "protocol.json", protocol)
    with (args.output / "train.log").open("x") as log:
        def emit(record):
            line = json.dumps(record, ensure_ascii=False, allow_nan=False)
            log.write(line + "\n")
            log.flush()
            print(line, flush=True)

        try:
            rows, isolation = read_train_rows(args.dataset)
            dates = sorted({r["date"] for r in rows})
            shuffled_dates = dates.copy()
            random.Random(42).shuffle(shuffled_dates)
            valid_dates = sorted(shuffled_dates[:3])
            train_dates = sorted(shuffled_dates[3:])
            train_idx = [i for i, r in enumerate(rows) if r["date"] in train_dates]
            valid_idx = [i for i, r in enumerate(rows) if r["date"] in valid_dates]
            if {rows[i]["source_id"] for i in train_idx} & {rows[i]["source_id"] for i in valid_idx}:
                raise ValueError("Scene internal split shares source images")
            protocol.update(status="extracting_prefix", views=len(rows), sources=821,
                            source_dates=dates, isolation=isolation,
                            internal_train_dates=train_dates, internal_validation_dates=valid_dates,
                            internal_train_views=len(train_idx), internal_validation_views=len(valid_idx))
            write_json(args.output / "protocol.json", protocol)
            emit({"event": "split", "train_dates": train_dates, "validation_dates": valid_dates,
                  "train_views": len(train_idx), "validation_views": len(valid_idx)})
            torch.set_num_threads(4)
            cv2.setNumThreads(1)
            seed_all(42)
            base = Encoder(args.kind, args.weights).eval()
            base.configure_tail(False)
            # extract uses the shared Images class and reads only these train rows.
            prefix, pooled = extract(base, rows, args)
            labels = torch.tensor([EXPERTS.index(r["scene"]) for r in rows],
                                  dtype=torch.long, device=args.device)
            protocol["status"] = "selecting_duration"
            write_json(args.output / "protocol.json", protocol)
            encoder, head, fine_epochs, inner_history = fit(
                base, prefix, pooled, labels, train_idx, valid_idx, 12, args, emit, "inner")
            selected_metrics = {"train": metrics(encoder, head, prefix, pooled, labels, train_idx,
                                                 True, args.batch_size),
                                "validation": metrics(encoder, head, prefix, pooled, labels, valid_idx,
                                                      True, args.batch_size)}
            write_json(args.output / "history.json", {"inner": inner_history})
            del encoder, head
            protocol.update(status="refitting_all_train", stage_epochs=[3, fine_epochs])
            write_json(args.output / "protocol.json", protocol)
            emit({"event": "selected", "stage_epochs": [3, fine_epochs], **selected_metrics})
            encoder, head, _, refit_history = fit(
                base, prefix, pooled, labels, list(range(len(rows))), None, fine_epochs, args, emit, "refit")
            # Full state preserves the original fixed prefix for RGB deployment.
            base.configure_tail(True)
            prefix_names = {k for k, p in base.named_parameters() if not p.requires_grad}
            base.configure_tail(False)
            encoder_state = state_cpu(encoder)
            if any(not torch.equal(encoder_state[k], p.detach().cpu())
                   for k, p in base.named_parameters() if k in prefix_names):
                raise AssertionError("Frozen prefix changed during scene pretraining")
            final_metrics = metrics(encoder, head, prefix, pooled, labels, list(range(len(rows))),
                                    True, args.batch_size)
            torch.save({"kind": "siglip2", "encoder": encoder_state, "head": state_cpu(head),
                        "source_dates": dates, "source_ids": sorted({r["source_id"] for r in rows}),
                        "scope": SCOPE, "stage_epochs": [3, fine_epochs],
                        "scene_order": list(EXPERTS), "downstream": "load encoder only; reset routing head"},
                       args.output / "scene_encoder.pt")
            write_json(args.output / "history.json", {"inner": inner_history, "refit": refit_history})
            summary = {"scope": SCOPE, "views": len(rows), "sources": 821,
                       "source_dates": dates, "internal_train_dates": train_dates,
                       "internal_validation_dates": valid_dates, "stage_epochs": [3, fine_epochs],
                       "selected_internal_metrics": selected_metrics, "refit_train_metrics": final_metrics,
                       "frozen_prefix_unchanged": True, "inner_history": inner_history,
                       "refit_history": refit_history}
            write_json(args.output / "summary.json", summary)
            protocol.update(status="success", completed_at=time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()))
            write_json(args.output / "protocol.json", protocol)
            emit({"event": "complete", "stage_epochs": [3, fine_epochs], "refit_train": final_metrics})
        except Exception as exc:
            protocol.update(status="failed", error=f"{type(exc).__name__}: {exc}")
            write_json(args.output / "protocol.json", protocol)
            emit({"event": "failed", "error": protocol["error"]})
            raise


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    for name in ("project", "dataset", "weights", "output"):
        parser.add_argument("--" + name, type=Path, required=True)
    parser.add_argument("--device", default="cuda")
    parser.add_argument("--batch-size", type=int, default=8, help="microbatch; effective batch remains 64")
    train(parser.parse_args())
