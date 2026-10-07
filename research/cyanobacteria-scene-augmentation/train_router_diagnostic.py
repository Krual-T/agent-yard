#!/usr/bin/env python3
"""Common stage-one checkpoint and three controlled stage-two diagnostic branches."""
import argparse
import contextlib
import csv
import json
import random
from pathlib import Path
from types import SimpleNamespace

import train_split_router as s

VARIANTS = {"frozen": (True, 0.), "original_lr": (False, 1e-5), "low_lr": (False, 1e-6)}
SCOPE = ("Diagnostic comparison, V1 augmented train/validation only. Fixed common stage-one "
         "weights, pairwise loss, range curriculum and full stage-two train. Twelve epochs "
         "without early stopping; validation aggregate foreground IoU selects, CE breaks ties. "
         "No test input. Train expert scores are in-sample. Every epoch evaluates all augmented train and validation views.")


def load_inputs(args):
    root = args.project / "experiments"
    images = root / "v1-mechanism-scenes-20261004/dataset/images"
    train = s.read_split_matrix(root / "router-split-20261007/train-matrix/performance_matrix.jsonl", images, "train")
    valid = s.read_split_matrix(root / "router-split-20261007/validation-matrix/performance_matrix.jsonl", images, "validation")
    s.require_disjoint(s.identity(train), s.identity(valid), "diagnostic train/validation")
    origin = json.loads((args.cache_run / "protocol.json").read_text())
    if origin["encoder_init"] is not None or origin["initialization"] != "official pretrained SigLIP2 vision tower":
        raise ValueError("Cache must come from the unchanged official SigLIP encoder")
    manifest = json.loads((args.cache_run / "cache_manifest.json").read_text())
    prefix, pooled = [], []
    for name, rows, metadata in zip(("train", "validation"), (train, valid), manifest):
        if metadata["split"] != name or metadata["images"] != [r["image"] for r in rows]:
            raise ValueError("Cache image order differs from matrix")
        # Copy-on-write mappings avoid writable shared cache pages across branches.
        p = s.np.load(args.cache_run / "cache" / f"{name}-prefix.npy", mmap_mode="c")
        f = s.np.load(args.cache_run / "cache" / f"{name}-pooled.npy", mmap_mode="c")
        if list(p.shape) != metadata["prefix_shape"] or len(p) != len(rows) or len(f) != len(rows) or p.dtype != s.np.float32 or f.shape != (len(rows), 768):
            raise ValueError("Unexpected cache shape or dtype")
        prefix.append(s.torch.from_numpy(p))
        pooled.append(s.torch.from_numpy(f))
    if len(manifest) != 2:
        raise ValueError("Expected train and validation cache shards")
    rows = train + valid
    quality = s.np.array([[r["performance"][e]["foreground_iou"] for e in s.EXPERTS] for r in rows])
    return rows, quality, list(range(len(train))), list(range(len(train), len(rows))), s.BatchCache(prefix, args.device), s.BatchCache(pooled, args.device)


def metadata(rows, train_idx, valid_idx):
    training = s.identity([rows[i] for i in train_idx])
    validation = s.identity([rows[i] for i in valid_idx])
    return {**training, "validation_source_ids": validation["source_ids"],
            "validation_source_dates": validation["source_dates"], "scope": SCOPE}


def options(args, **extra):
    return SimpleNamespace(device=args.device, batch_size=8, loss="pairwise_cost",
                           curriculum="quality_range", curriculum_gap=.05, **extra)


def prepare(args, inputs):
    rows, quality, train_idx, valid_idx, prefix, pooled = inputs
    weights = args.project / "experiments/router-backbones-code-20261006/siglip2_b16_384.npz"
    base = s.Encoder("siglip2", weights).eval()
    # Replay the already selected stage-one duration, not stage-two selected weights.
    encoder, head, epochs, history = s.fit(base, prefix, pooled, quality, rows, train_idx,
                                          None, [5, 0], options(args), "common_stage1_replay")
    logits = s.predictions(encoder, head, prefix, pooled, valid_idx, False, 8)
    choices = [s.EXPERTS[i] for i in logits.argmax(1).cpu().tolist()]
    scores = s.summarize([rows[i] for i in valid_idx], choices)
    original = json.loads((args.cache_run / "history.json").read_text())
    expected = next(e["validation"] for e in original["stages"][0]["epochs"] if e["epoch"] == 5)
    for key in ("foreground_iou", "background_iou", "miou"):
        if abs(scores[key] - expected[key]) > 1e-12:
            raise ValueError(f"Stage-one replay differs from original at {key}")
    ce = s.torch.nn.functional.cross_entropy(logits.float(), s.torch.tensor(quality[valid_idx].argmax(1), device=logits.device)).item()
    if abs(ce - expected["ce"]) > 1e-6:
        raise ValueError("Stage-one replay CE differs from original")
    protocol = {"status": "success", "scope": SCOPE, "stage_epochs": epochs,
                "cache_run": str(args.cache_run), "weights": str(weights),
                "stage1_validation": {**scores, "ce": ce}, "initialization": "official SigLIP + replayed selected stage-one head",
                "train_evaluation": "all 7389 augmented train views", "train_eval_views": len(train_idx)}
    s.checkpoint(args.output / "common.pt", encoder, head, protocol, **metadata(rows, train_idx, valid_idx))
    s.write_json(args.output / "history.json", history)
    s.write_json(args.output / "protocol.json", protocol)
    print(json.dumps({"common_stage1": "verified", "validation": scores}), flush=True)


class Observer:
    def __init__(self, args, inputs, protocol, objective_quality=None, background_quality=None):
        self.args, self.protocol = args, protocol
        self.rows, self.quality, train_idx, self.valid_idx, self.prefix, self.pooled = inputs
        self.train_idx = train_idx
        self.objective_quality = self.quality if objective_quality is None else objective_quality
        self.background_quality = background_quality
        self.meta = metadata(self.rows, train_idx, self.valid_idx)
        self.history = []
        self.best_key = (-float("inf"), -float("inf"))
        self.best_logits = None
        self.previous_tail = None

    def metrics(self, indices, logits, normalizer, path):
        from train_adapted_router import pairwise_cost
        rows = [self.rows[i] for i in indices]
        q = s.torch.tensor(self.quality[indices], dtype=s.torch.float32)
        logits = logits.detach().float().cpu()
        probability = logits.softmax(1)
        chosen = logits.argmax(1)
        labels = [s.EXPERTS[i] for i in chosen.tolist()]
        regret = q.max(1).values - q[s.torch.arange(len(q)), chosen]
        objective_q = s.torch.tensor(self.objective_quality[indices], dtype=(s.torch.float64
                                     if self.background_quality is not None else s.torch.float32))
        background_q = (None if self.background_quality is None else
                        s.torch.tensor(self.background_quality[indices], dtype=s.torch.float64))
        costs = pairwise_cost(logits, objective_q, background_q) / normalizer
        def group(ids):
            scores = s.summarize([rows[i] for i in ids], [labels[i] for i in ids])
            empty = [i for i in ids if rows[i]["performance"][s.EXPERTS[0]]["confusion"]["tp"] +
                     rows[i]["performance"][s.EXPERTS[0]]["confusion"]["fn"] == 0]
            return {**scores, "objective_loss": float(costs[ids].mean()),
                    "mean_regret_pp": float(regret[ids].mean() * 100),
                    "regret_over_5pp": int((regret[ids] > .05).sum()),
                    "empty_foreground_views": len(empty),
                    "empty_foreground_fp": sum(rows[i]["performance"][labels[i]]["confusion"]["fp"] for i in empty)}
        result = group(list(range(len(rows))))
        for field in ("scene", "date"):
            result["by_" + field] = {value: group([i for i, r in enumerate(rows) if r[field] == value])
                                    for value in sorted({r[field] for r in rows})}
        cells = sorted({(r["date"], r["scene"]) for r in rows})
        result["by_date_scene"] = {f"{d}/{scene}": group([i for i,r in enumerate(rows) if r["date"] == d and r["scene"] == scene]) for d,scene in cells}
        fields = ["image", "source_id", "date", "scene", "level", "selected", "regret_pp", "objective_loss"]
        fields += [f"logit_{e}" for e in s.EXPERTS] + [f"prob_{e}" for e in s.EXPERTS]
        with path.open("x", newline="") as stream:
            writer = csv.DictWriter(stream, fieldnames=fields)
            writer.writeheader()
            for i, row in enumerate(rows):
                writer.writerow({**{k: row[k] for k in fields[:5]}, "selected": labels[i],
                                 "regret_pp": float(regret[i] * 100), "objective_loss": float(costs[i]),
                                 **{f"logit_{e}": float(logits[i,j]) for j,e in enumerate(s.EXPERTS)},
                                 **{f"prob_{e}": float(probability[i,j]) for j,e in enumerate(s.EXPERTS)}})
        return result

    def __call__(self, *, stage, epoch, encoder, head, entry, normalizer, validation_logits, selected_epoch):
        # Extra evaluation and saving must not change the branch's subsequent RNG stream.
        python_rng, numpy_rng = random.getstate(), s.np.random.get_state()
        try:
            with s.torch.random.fork_rng():
                path = self.args.output / "epochs" / f"epoch-{epoch:03d}"
                path.mkdir(parents=True, exist_ok=False)
                train_logits = s.predictions(encoder, head, self.prefix, self.pooled, self.train_idx, True, 8)
                train = self.metrics(self.train_idx, train_logits, normalizer, path / "train.csv")
                valid = self.metrics(self.valid_idx, validation_logits, normalizer, path / "validation.csv")
                names = {id(p) for module in encoder.tail_modules() for p in module.parameters()}
                current = {k: p.detach().float().cpu().clone() for k,p in encoder.named_parameters() if id(p) in names}
                update = None
                if self.previous_tail is not None:
                    numerator = sum(float((v - self.previous_tail[k]).square().sum()) for k,v in current.items())
                    denominator = sum(float(v.square().sum()) for v in self.previous_tail.values())
                    update = (numerator / max(denominator, 1e-30)) ** .5
                self.previous_tail = current
                result = {"epoch": epoch, "lr": entry["lr"], "normalizer": normalizer,
                          "online_train_loss": entry["train_loss"], "tail_epoch_relative_update": update,
                          "train_diagnostic": train, "validation": valid, "selected_epoch_so_far": selected_epoch}
                s.write_json(path / "metrics.json", result)
                self.history.append(result)
                s.write_json(self.args.output / "diagnostics.json", self.history)
                key = (valid["foreground_iou"], -entry["validation"]["ce"])
                snapshot_meta = {**self.meta, "stage_epochs": [self.protocol.get("stage1_epochs", 5), epoch]}
                if epoch == 0:
                    s.checkpoint(self.args.output / "epoch0.pt", encoder, head, self.protocol, **snapshot_meta)
                if key > self.best_key:
                    self.best_key, self.best_logits = key, validation_logits.detach().float().cpu().clone()
                    s.checkpoint(self.args.output / "router.pt", encoder, head, self.protocol, **snapshot_meta)
                if epoch == self.args.epochs:
                    s.checkpoint(self.args.output / "last.pt", encoder, head, self.protocol, **snapshot_meta)
                print(json.dumps({"diagnostic": self.args.variant, "epoch": epoch,
                                  "train_loss_eval": train["objective_loss"], "validation_loss_eval": valid["objective_loss"],
                                  "train_regret_pp": train["mean_regret_pp"], "validation_regret_pp": valid["mean_regret_pp"],
                                  "validation_fg": valid["foreground_iou"], "tail_relative_update": update}), flush=True)
        finally:
            random.setstate(python_rng)
            s.np.random.set_state(numpy_rng)


def branch(args, inputs):
    rows, quality, train_idx, valid_idx, prefix, pooled = inputs
    initial = s.torch.load(args.common, map_location="cpu", weights_only=True)
    s.check_evaluation_origin(initial, [rows[i] for i in valid_idx])
    expected_meta = metadata(rows, train_idx, valid_idx)
    if any(initial[k] != expected_meta[k] for k in ("source_ids", "source_dates")):
        raise ValueError("Common checkpoint training provenance differs")
    if Path(initial["protocol"]["cache_run"]).resolve() != args.cache_run.resolve():
        raise ValueError("Common checkpoint/cache mismatch")
    base = s.Encoder("siglip2").eval()
    base.load_state_dict(initial["encoder"], strict=True)
    frozen, lr = VARIANTS[args.variant]
    protocol = {"status": "training", "scope": SCOPE, "variant": args.variant, "common": str(args.common),
                "cache_run": str(args.cache_run), "stage2_epochs": args.epochs, "tail_lr": lr,
                "head_lr": 1e-4, "scheduler": "original 35-epoch cosine", "patience": 0,
                "loss": "pairwise_cost", "train_views": len(train_idx), "validation_views": len(valid_idx),
                "train_eval_views": len(train_idx), "train_evaluation": "all augmented train views",
                "effective_batch": 64, "microbatch": 8, "stage2_seed": 43, "test_used": False}
    s.write_json(args.output / "protocol.json", protocol)
    observer = Observer(args, inputs, protocol)
    cfg = options(args, stage2_only=True, initial_head_state=initial["head"], stage2_epochs=args.epochs,
                  stage2_tail_lr=lr, freeze_tail=frozen, patience=0, epoch_observer=observer)
    del initial
    encoder, head, selected, history = s.fit(base, prefix, pooled, quality, rows, train_idx, valid_idx,
                                           None, cfg, args.variant)
    s.write_json(args.output / "history.json", history)
    protocol.update(status="success", stage_epochs=[5, selected[0]])
    # Refresh saved best checkpoint protocol after selection, retaining the selected weights.
    s.checkpoint(args.output / "router.pt", encoder, head, protocol, **expected_meta, stage_epochs=[5, selected[0]])
    s.write_report([rows[i] for i in valid_idx], observer.best_logits.softmax(1).numpy(), args.output,
                   "performance_router", SCOPE, stage_epochs=[5, selected[0]])
    s.write_json(args.output / "protocol.json", protocol)
    print(json.dumps({"complete": args.variant, "selected_epochs": protocol["stage_epochs"]}), flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("command", choices=("prepare", "branch"))
    parser.add_argument("--project", type=Path, required=True)
    parser.add_argument("--cache-run", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--common", type=Path)
    parser.add_argument("--variant", choices=tuple(VARIANTS))
    parser.add_argument("--epochs", type=int, default=12)
    parser.add_argument("--device", default="cuda")
    args = parser.parse_args()
    if args.command == "branch" and (not args.common or not args.variant):
        parser.error("branch requires --common and --variant")
    if not 1 <= args.epochs <= 35:
        parser.error("epochs must be in [1,35]")
    s.load_runtime()
    s.torch.set_num_threads(4)
    s.cv2.setNumThreads(1)
    s.seed_all(42)
    args.output.mkdir(parents=True, exist_ok=False)
    with (args.output / "run.log").open("x") as log:
        with contextlib.redirect_stdout(s.Tee(__import__("sys").stdout, log)):
            try:
                inputs = load_inputs(args)
                (prepare if args.command == "prepare" else branch)(args, inputs)
            except Exception as exc:
                s.write_json(args.output / "failure.json", {"status": "failed", "error": str(exc)})
                path = args.output / "protocol.json"
                protocol = json.loads(path.read_text()) if path.exists() else {"scope": SCOPE}
                protocol.update(status="failed", error=str(exc))
                s.write_json(path, protocol)
                raise


if __name__ == "__main__":
    main()
