#!/usr/bin/env python3
"""Three-expert SigLIP routing: train/validation selection, then streaming evaluation."""
import argparse
import bisect
import contextlib
import copy
import csv
import json
import math
import sys
from collections import Counter, defaultdict
from pathlib import Path


EXPERTS = ("dark_shadow", "low_contrast", "glare_wave")
LEVELS = ("weak", "medium", "strong")
COUNTS = ("tn", "fp", "fn", "tp")
EXPECTED = {"train": 7389, "validation": 1674, "test": 1737}
SCOPE = ("Standard augmented train/validation/test routing; no CV or refit. "
         "Train quality labels come from experts evaluated on their own training images "
         "(in-sample, potentially optimistic; not expert OOF). Only validation aggregate "
         "foreground IoU selects weights, CE breaks exact ties. Test is evaluation only "
         "and must not feed back into training or selection. Pooled is a report-only control.")


def load_runtime():
    # Keep CLI help and metadata checks usable without the GPU training environment.
    global torch, np, cv2, Encoder, Images, fit, predictions, checkpoint
    global make_head, amp, seed_all, write_json, summarize, global_oracle
    import torch
    import numpy as np
    import cv2
    from train_adapted_router import (
        Encoder, Images, fit, predictions, checkpoint, make_head, amp,
    )
    from train_rgb_router import seed_all, write_json, summarize, global_oracle


def identity(rows):
    return {"source_ids": sorted({r["source_id"] for r in rows}),
            "source_dates": sorted({r["date"] for r in rows})}


def require_disjoint(left, right, label):
    for field in ("source_ids", "source_dates"):
        overlap = set(left[field]) & set(right[field])
        if overlap:
            raise ValueError(f"{label}: overlapping {field}: {sorted(overlap)[:5]}")


def validate_rows(rows, expected_split=None, expected_count=None):
    if not rows:
        raise ValueError("Empty performance matrix")
    splits = {r["split"] for r in rows}
    if len(splits) != 1 or not splits <= set(EXPECTED):
        raise ValueError(f"Expected one known split, got {splits}")
    split = next(iter(splits))
    if expected_split is not None and split != expected_split:
        raise ValueError(f"Expected {expected_split} matrix, got {split}")
    if expected_count is not None and len(rows) != expected_count:
        raise ValueError(f"Expected {expected_count} {split} views, got {len(rows)}")
    if len({r["image"] for r in rows}) != len(rows):
        raise ValueError("Duplicate image names")
    source_dates, cells = {}, Counter()
    models = EXPERTS if split == "train" else (*EXPERTS, "pooled")
    for row in rows:
        row["date"], row["source_id"] = str(row["date"]), str(row["source_id"])
        if row["scene"] not in EXPERTS or row["level"] not in LEVELS:
            raise ValueError("Unexpected scene/level")
        if source_dates.setdefault(row["source_id"], row["date"]) != row["date"]:
            raise ValueError("One source spans dates")
        cells[row["source_id"], row["scene"], row["level"]] += 1
        truths = set()
        for model in models:
            result = row["performance"][model]
            counts = [result["confusion"][c] for c in COUNTS]
            if any(not isinstance(x, int) or x < 0 for x in counts) or not sum(counts):
                raise ValueError(f"Invalid confusion counts: {row['image']} / {model}")
            tn, fp, fn, tp = counts
            q = result["foreground_iou"]
            actual = tp / (tp + fp + fn) if tp + fp + fn else 0.
            if not math.isfinite(q) or not math.isclose(q, actual, rel_tol=0, abs_tol=1e-12):
                raise ValueError(f"IoU/count mismatch: {row['image']} / {model}")
            truths.add((tp + fn, tn + fp))
        if len(truths) != 1:
            raise ValueError("Experts disagree on ground-truth pixel totals")
    expected = {(s, c, level): 1 for s in source_dates for c in EXPERTS for level in LEVELS}
    if cells != expected:
        raise ValueError("Each source must contain exactly three scenes x three levels")
    return split


def read_split_matrix(path, images, expected_split=None):
    with path.open() as stream:
        rows = [json.loads(line) for line in stream if line.strip()]
    split = validate_rows(rows, expected_split)
    if len(rows) != EXPECTED[split]:
        raise ValueError(f"Expected {EXPECTED[split]} {split} views, got {len(rows)}")
    for row in rows:
        if not (images / row["image"]).is_file():
            raise FileNotFoundError(images / row["image"])
    return rows


def check_scene_origin(payload, train_rows, validation_rows):
    origin, training = {k: payload[k] for k in ("source_ids", "source_dates")}, identity(train_rows)
    if payload["kind"] != "siglip2" or tuple(payload["scene_order"]) != EXPERTS:
        raise ValueError("Expected a SigLIP scene checkpoint with the fixed scene order")
    for field in origin:
        if not origin[field] or not set(origin[field]) <= set(training[field]):
            raise ValueError(f"Scene initialization must use train-only {field}")
    require_disjoint(origin, identity(validation_rows), "Scene init / validation")


def check_evaluation_origin(payload, rows):
    split = rows[0]["split"]
    if split not in ("validation", "test"):
        raise ValueError("evaluate accepts validation or test only")
    if payload["kind"] != "siglip2":
        raise ValueError("Expected SigLIP checkpoint")
    is_performance = "expert_order" in payload
    order = payload["expert_order"] if is_performance else payload["scene_order"]
    if tuple(order) != EXPERTS:
        raise ValueError("Checkpoint class/expert order mismatch")
    origin = {k: payload[k] for k in ("source_ids", "source_dates")}
    if not all(origin.values()):
        raise ValueError("Checkpoint lacks training provenance")
    require_disjoint(origin, identity(rows), "Checkpoint training / evaluation")
    if is_performance:
        validation = {"source_ids": payload["validation_source_ids"],
                      "source_dates": payload["validation_source_dates"]}
        require_disjoint(origin, validation, "Checkpoint train / validation")
        if split == "test":
            require_disjoint(validation, identity(rows), "Checkpoint validation / test")
        elif identity(rows) != {k: sorted(v) for k, v in validation.items()}:
            raise ValueError("Validation matrix does not match the checkpoint selection split")
    return "performance_router" if is_performance else "scene_router"


def batch_locations(lengths, indices):
    """Map global indices to shards while retaining duplicates and caller order."""
    ends, total = [], 0
    for length in lengths:
        total += length
        ends.append(total)
    groups = defaultdict(lambda: ([], []))
    for position, index in enumerate(indices):
        if not 0 <= index < total:
            raise IndexError(index)
        shard = bisect.bisect_right(ends, index)
        positions, local = groups[shard]
        positions.append(position)
        local.append(index - (ends[shard - 1] if shard else 0))
    return groups


class BatchCache:
    """CPU mmap storage, GPU batch output; matches fit/predictions indexing API."""
    def __init__(self, tensors, device):
        self.tensors = tensors
        self.lengths = [len(t) for t in tensors]
        self.device = torch.device(device)
        self.shape = (sum(self.lengths), *tensors[0].shape[1:])
        self.dtype = tensors[0].dtype
        if any(t.device.type != "cpu" or t.dtype != self.dtype or t.shape[1:] != self.shape[1:]
               for t in tensors):
            raise ValueError("Inconsistent CPU cache shards")

    def __getitem__(self, indices):
        if isinstance(indices, slice):
            indices = list(range(*indices.indices(self.shape[0])))
        elif isinstance(indices, torch.Tensor):
            indices = indices.detach().cpu().tolist()
        batch = torch.empty((len(indices), *self.shape[1:]), dtype=self.dtype)
        for shard, (positions, local) in batch_locations(self.lengths, indices).items():
            batch[positions] = self.tensors[shard][local]
        return batch.to(self.device)


def build_caches(base, train_rows, validation_rows, args):
    """Mirror shared extract's forwards, but write directly into CPU file mappings.

    Shared extract returns its entire cache on GPU, so it cannot be used here.
    Only the current image/prefix batch ever resides on GPU during extraction.
    """
    prefix, pooled, manifest = [], [], []
    encoder = copy.deepcopy(base).to(args.device).eval()
    encoder.requires_grad_(False)
    directory = args.output / "cache"
    directory.mkdir(exist_ok=False)
    for split, rows in (("train", train_rows), ("validation", validation_rows)):
        loader = torch.utils.data.DataLoader(Images(rows, args.images, "siglip2"),
                                             batch_size=args.batch_size, shuffle=False,
                                             num_workers=4, pin_memory=True)
        offset, prefix_map, pooled_map = 0, None, None
        prefix_path, pooled_path = directory / f"{split}-prefix.npy", directory / f"{split}-pooled.npy"
        with torch.no_grad():
            for images in loader:
                images = images.to(args.device)
                with amp():
                    p = encoder.prefix(images)
                    f = encoder.tail(p)
                    if offset == 0:
                        torch.testing.assert_close(f, encoder.net(images), rtol=0, atol=0)
                if not torch.isfinite(p).all() or not torch.isfinite(f).all():
                    raise RuntimeError("Nonfinite pretrained features")
                # The fixed SigLIP prefix is FP32; no cache precision conversion.
                if p.dtype != torch.float32:
                    raise ValueError(f"Expected unchanged SigLIP FP32 prefix, got {p.dtype}")
                if prefix_map is None:
                    prefix_map = np.lib.format.open_memmap(prefix_path, mode="w+", dtype=np.float32,
                                                          shape=(len(rows), *p.shape[1:]))
                    pooled_map = np.lib.format.open_memmap(pooled_path, mode="w+", dtype=np.float32,
                                                          shape=(len(rows), *f.shape[1:]))
                end = offset + len(images)
                prefix_map[offset:end] = p.cpu().numpy()
                pooled_map[offset:end] = f.float().cpu().numpy()
                offset = end
                if offset % (20 * args.batch_size) == 0 or offset == len(rows):
                    print(json.dumps({"extract": split, "views": offset, "total": len(rows)}), flush=True)
        if offset != len(rows):
            raise AssertionError("Incomplete prefix extraction")
        prefix_map.flush()
        pooled_map.flush()
        prefix.append(torch.from_numpy(prefix_map))
        pooled.append(torch.from_numpy(pooled_map))
        manifest.append({"split": split, "images": [r["image"] for r in rows],
                         "prefix_path": str(prefix_path), "pooled_path": str(pooled_path),
                         "prefix_shape": list(prefix_map.shape), "prefix_dtype": "float32"})
    write_json(args.output / "cache_manifest.json", manifest)
    return BatchCache(prefix, args.device), BatchCache(pooled, args.device)


def write_report(rows, probabilities, output, label, scope, **metadata):
    quality = np.asarray([[r["performance"][e]["foreground_iou"] for e in EXPERTS] for r in rows])
    chosen = probabilities.argmax(1)
    selected = [EXPERTS[k] for k in chosen]
    regret = quality.max(1) - quality[np.arange(len(rows)), chosen]
    policies = {label: selected, **{e: [e] * len(rows) for e in EXPERTS},
                "known_scene": [r["scene"] for r in rows],
                "image_iou_oracle": [EXPERTS[k] for k in quality.argmax(1)],
                "global_fg_oracle": global_oracle(rows)}
    if all("pooled" in r["performance"] for r in rows):
        policies["pooled"] = ["pooled"] * len(rows)
    report = {"scope": scope, "split": rows[0]["split"], "candidate_experts": list(EXPERTS),
              "overall": {name: summarize(rows, choices) for name, choices in policies.items()},
              "by_scene": {}, "by_date": {}, **metadata}
    for field, key in (("scene", "by_scene"), ("date", "by_date")):
        for value in sorted({r[field] for r in rows}):
            idx = [i for i, r in enumerate(rows) if r[field] == value]
            report[key][value] = {name: summarize([rows[i] for i in idx], [choices[i] for i in idx])
                                  for name, choices in policies.items()}
    report["routing"] = {"winner_accuracy_fixed_ties": float((chosen == quality.argmax(1)).mean()),
                         "mean_per_image_fg_regret": float(regret.mean()),
                         "regret_above_5pp": int((regret > .05).sum()),
                         "scene_accuracy": float(np.mean([s == r["scene"] for s, r in zip(selected, rows)]))}
    with (output / "predictions.csv").open("x", newline="") as stream:
        writer = csv.DictWriter(stream, fieldnames=["image", "date", "source_id", "scene", "level",
                                                    "selected", *EXPERTS, "regret"])
        writer.writeheader()
        for i, row in enumerate(rows):
            writer.writerow({**{k: row[k] for k in ("image", "date", "source_id", "scene", "level")},
                             "selected": selected[i], **dict(zip(EXPERTS, map(float, probabilities[i]))),
                             "regret": float(regret[i])})
    write_json(output / "summary.json", report)
    lines = ["# Split router evaluation", "", scope, "", "| Policy | fgIoU | bgIoU | mIoU |",
             "| --- | ---: | ---: | ---: |"]
    primary = (label, "pooled", "global_fg_oracle")
    for name in primary:
        if name not in report["overall"]:
            continue
        values = report["overall"][name]
        lines.append(f"| {name} | " + " | ".join(f"{values[k] * 100:.2f}%" for k in
                                                ("foreground_iou", "background_iou", "miou")) + " |")
    lines += ["", "| Scene | Policy | fgIoU | bgIoU | mIoU |", "| --- | --- | ---: | ---: | ---: |"]
    for scene, policies in report["by_scene"].items():
        for name in primary:
            if name not in policies:
                continue
            values = policies[name]
            lines.append(f"| {scene} | {name} | " + " | ".join(f"{values[k] * 100:.2f}%" for k in
                                                            ("foreground_iou", "background_iou", "miou")) + " |")
    lines += ["", "Oracle maximizes aggregate foreground IoU over this split; its scene rows, "
              "background IoU and mIoU use that same selection, not separate optima. "
              "Additional single-expert controls remain in summary.json."]
    (output / "report.md").write_text("\n".join(lines) + "\n")
    return report


def train(args):
    train_rows = read_split_matrix(args.train_matrix, args.images, "train")
    validation_rows = read_split_matrix(args.validation_matrix, args.images, "validation")
    training, validation = identity(train_rows), identity(validation_rows)
    require_disjoint(training, validation, "Router train / validation")
    if {r["image"] for r in train_rows} & {r["image"] for r in validation_rows}:
        raise ValueError("Train/validation image overlap")
    base = Encoder("siglip2", args.weights).eval()
    if args.encoder_init is not None:
        initial = torch.load(args.encoder_init, map_location="cpu", weights_only=True)
        check_scene_origin(initial, train_rows, validation_rows)
        base.load_state_dict(initial["encoder"], strict=True)
        del initial
    base.configure_tail(False)
    protocol = {"status": "extracting_prefix", "scope": SCOPE, "kind": "siglip2",
                "train_matrix": str(args.train_matrix), "validation_matrix": str(args.validation_matrix),
                "images": str(args.images), "weights": str(args.weights),
                "encoder_init": str(args.encoder_init) if args.encoder_init else None,
                "initialization": "scene encoder" if args.encoder_init else "official pretrained SigLIP2 vision tower",
                "candidate_experts": list(EXPERTS), "train_views": len(train_rows),
                "validation_views": len(validation_rows), "train": training, "validation": validation,
                "loss": args.loss,
                "loss_normalization": "stage training subset mean of " + (
                    "sum of three absolute pair gaps" if args.loss == "pairwise_cost" else
                    "sum of q - min(q); no per-image normalization"),
                "curriculum": {"kind": args.curriculum, "gap": args.curriculum_gap,
                               "stage2": "all training views"},
                "selection": "validation aggregate fgIoU; CE tie-break; patience8; stage2 BF16 epoch0",
                "stage_caps": [15, 35], "seed": 42, "effective_batch": 64, "microbatch": args.batch_size,
                "cache": "CPU mmap shards; only indexed batches on GPU; unchanged prefix dtype",
                "head": "random 768->128->3; no scene classification objective",
                "optimization": "shared fit: AdamW wd1e-4; stage1 head1e-3; stage2 head1e-4/tail1e-5; cosine"}
    write_json(args.output / "protocol.json", protocol)
    prefix, pooled = build_caches(base, train_rows, validation_rows, args)
    rows = train_rows + validation_rows
    quality = np.asarray([[r["performance"][e]["foreground_iou"] for e in EXPERTS] for r in rows])
    train_idx = list(range(len(train_rows)))
    valid_idx = list(range(len(train_rows), len(rows)))
    protocol["status"] = "training"
    write_json(args.output / "protocol.json", protocol)
    encoder, head, epochs, history = fit(base, prefix, pooled, quality, rows, train_idx, valid_idx,
                                        None, args, "train_validation")
    write_json(args.output / "history.json", history)
    protocol.update(status="selected", stage_epochs=epochs)
    checkpoint(args.output / "router.pt", encoder, head, protocol, **training,
               validation_source_ids=validation["source_ids"], validation_source_dates=validation["source_dates"],
               stage_epochs=epochs, scope=SCOPE)
    # Diagnostics run only AFTER selection/checkpointing and never change weights.
    diagnostic = args.output / "train-diagnostic"
    diagnostic.mkdir(exist_ok=False)
    train_logits = predictions(encoder, head, prefix, pooled, train_idx, True, args.batch_size)
    write_report(train_rows, train_logits.softmax(1).cpu().numpy(), diagnostic,
                 "performance_router", SCOPE + " In-sample train diagnostic only; never used for selection.",
                 stage_epochs=epochs, inference="cached fixed prefix + selected tail/head")
    del train_logits
    logits = predictions(encoder, head, prefix, pooled, valid_idx, True, args.batch_size)
    report = write_report(validation_rows, logits.softmax(1).cpu().numpy(), args.output,
                          "performance_router", SCOPE + " This report is selected validation, not test.",
                          stage_epochs=epochs, inference="cached fixed prefix + selected tail/head")
    protocol["status"] = "success"
    write_json(args.output / "protocol.json", protocol)
    print(json.dumps({"stage_epochs": epochs, "validation": report["overall"]["performance_router"]}), flush=True)


def evaluate(args):
    rows = read_split_matrix(args.matrix, args.images)
    payload = torch.load(args.router, map_location="cpu", weights_only=True)
    label = check_evaluation_origin(payload, rows)
    encoder, head = Encoder("siglip2"), make_head(768)
    encoder.load_state_dict(payload["encoder"], strict=True)
    head.load_state_dict(payload["head"], strict=True)
    del payload
    encoder, head = encoder.to(args.device).eval(), head.to(args.device).eval()
    loader = torch.utils.data.DataLoader(Images(rows, args.images, "siglip2"), batch_size=args.batch_size,
                                         shuffle=False, num_workers=4, pin_memory=True)
    probabilities = np.empty((len(rows), 3), dtype=np.float32)
    offset = 0
    with torch.no_grad():
        for images in loader:
            with amp():
                logits = head(encoder(images.to(args.device)))
            probs = logits.float().softmax(1)
            if not torch.isfinite(probs).all():
                raise RuntimeError("Nonfinite streaming predictions")
            probabilities[offset:offset + len(images)] = probs.cpu().numpy()
            offset += len(images)
    if offset != len(rows):
        raise AssertionError("Incomplete streaming evaluation")
    scope = (SCOPE + " Streaming RGB evaluation, no test prefix cache. "
             + ("Validation may have selected the performance checkpoint."
                if rows[0]["split"] == "validation" else "Final test result; no feedback to model selection."))
    report = write_report(rows, probabilities, args.output, label, scope,
                          router=str(args.router), inference="streaming full RGB encoder/head")
    write_json(args.output / "protocol.json", {"status": "success", "scope": scope,
               "matrix": str(args.matrix), "router": str(args.router), "split": rows[0]["split"],
               "checkpoint_role": label, "batch_size": args.batch_size})
    print(json.dumps({"checkpoint_role": label, "metrics": report["overall"][label]}), flush=True)


class Tee:
    def __init__(self, stream, log):
        self.stream, self.log = stream, log

    def write(self, text):
        self.stream.write(text)
        return self.log.write(text)

    def flush(self):
        self.stream.flush()
        self.log.flush()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest="command", required=True)
    training = sub.add_parser("train")
    for name in ("train-matrix", "validation-matrix", "weights"):
        training.add_argument("--" + name, type=Path, required=True)
    training.add_argument("--encoder-init", type=Path, help="optional train-only scene checkpoint; default official weights")
    training.add_argument("--loss", choices=("pairwise_cost", "cost_sensitive_ce"), default="pairwise_cost")
    training.add_argument("--curriculum", choices=("quality_range", "top2"), default="quality_range")
    training.add_argument("--curriculum-gap", type=float, default=.05, help="minimum stage1 max-min foreground IoU gap")
    evaluation = sub.add_parser("evaluate")
    for name in ("matrix", "router"):
        evaluation.add_argument("--" + name, type=Path, required=True)
    for command in (training, evaluation):
        command.add_argument("--images", type=Path, required=True)
        command.add_argument("--output", type=Path, required=True)
        command.add_argument("--project", type=Path, help="optional project/src import root")
        command.add_argument("--device", default="cuda")
        command.add_argument("--batch-size", type=int, default=8)
    args = parser.parse_args()
    if not 1 <= args.batch_size <= 64:
        parser.error("--batch-size must be in [1,64]")
    if args.command == "train" and not 0 <= args.curriculum_gap <= 1:
        parser.error("--curriculum-gap must be in [0,1]")
    if args.project:
        sys.path.insert(0, str(args.project / "src"))
    load_runtime()
    if torch.device(args.device).type != "cuda":
        parser.error("The shared BF16 path requires --device cuda or cuda:N")
    torch.set_num_threads(4)
    cv2.setNumThreads(1)
    seed_all(42)
    args.output.mkdir(parents=True, exist_ok=False)
    with (args.output / f"{args.command}.log").open("x") as log:
        with contextlib.redirect_stdout(Tee(sys.stdout, log)):
            try:
                (train if args.command == "train" else evaluate)(args)
            except (Exception, KeyboardInterrupt) as exc:
                path = args.output / "protocol.json"
                protocol = json.loads(path.read_text()) if path.exists() else {"scope": SCOPE}
                protocol.update(status="failed", error=f"{type(exc).__name__}: {exc}")
                write_json(path, protocol)
                print(json.dumps({"status": "failed", "error": protocol["error"]}), flush=True)
                raise


if __name__ == "__main__":
    main()
