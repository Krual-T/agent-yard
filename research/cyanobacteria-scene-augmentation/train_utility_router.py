#!/usr/bin/env python3
"""Stage-two-only pixel-utility comparison with the fixed low-LR IoU control."""
import argparse
import contextlib
import csv
import json
import sys
from pathlib import Path
from types import SimpleNamespace

import numpy as np
import train_router_diagnostic as d

s = d.s
SCOPE = ("V1 augmented data only. Same common stage-one checkpoint and low-LR 12-epoch stage two; "
         "only pairwise quality changes from per-image fgIoU to (TP-lambda*FP)/802816. "
         "Lambda is fixed from the previous low_lr selected checkpoint's train predictions. "
         "Validation global fgIoU selects, original fg-winner CE breaks ties. Test only after selection.")


def utility_quality(rows, coefficient):
    if not np.isfinite(coefficient) or not 0 <= coefficient <= 1:
        raise ValueError("Expected a finite train-IoU coefficient")
    result = []
    for row in rows:
        values = []
        for expert in s.EXPERTS:
            c = row["performance"][expert]["confusion"]
            if sum(c.values()) != 896 * 896:
                raise ValueError("Pixel utility comparison assumes the existing 896-square ROI")
            values.append((c["tp"] - coefficient * c["fp"]) / (896 * 896))
        result.append(values)
    return np.asarray(result, dtype=np.float64)


def saved_predictions(path, rows):
    with path.open() as stream:
        entries = list(csv.DictReader(stream))
    indexed = {r["image"]: r for r in entries}
    if len(indexed) != len(entries) or set(indexed) != {r["image"] for r in rows}:
        raise ValueError(f"Incomplete or duplicate predictions in {path}")
    return [indexed[r["image"]] for r in rows]


def train_coefficient(args, rows):
    protocol = json.loads((args.control / "protocol.json").read_text())
    if protocol["status"] != "success" or protocol["variant"] != "low_lr":
        raise ValueError("Expected completed low_lr control")
    if Path(protocol["common"]).resolve() != args.common.resolve():
        raise ValueError("Control and new branch must share the same common checkpoint")
    epoch = protocol["stage_epochs"][1]
    path = args.control / "epochs" / f"epoch-{epoch:03d}" / "train.csv"
    choices = [r["selected"] for r in saved_predictions(path, rows)]
    scores = s.summarize(rows, choices)
    return scores["foreground_iou"], {"control": str(args.control), "selected_epoch": epoch,
                                       "predictions": str(path), "train_metrics": scores}


def operating_metrics(rows, choices):
    """Area errors concern ROI pixel fractions, not georeferenced physical area."""
    counts = np.array([[r["performance"][e]["confusion"][k] for k in s.COUNTS]
                       for r, e in zip(rows, choices)], dtype=np.float64)
    tn, fp, fn, tp = counts.T
    area, truth, predicted = counts.sum(1), tp + fn, tp + fp
    def group(mask):
        if not mask.any():
            return {"views": 0}
        t, f, missed = tp[mask].sum(), fp[mask].sum(), fn[mask].sum()
        return {"views": int(mask.sum()), "tp": int(t), "fp": int(f), "fn": int(missed),
                "foreground_recall": float(t / (t + missed)) if t + missed else None,
                "foreground_precision": float(t / (t + f)) if t + f else None,
                "area_mae_pp": float((np.abs(predicted[mask] - truth[mask]) / area[mask]).mean() * 100),
                "area_bias_pp": float(((predicted[mask] - truth[mask]) / area[mask]).mean() * 100)}
    return {"all": group(np.ones(len(rows), bool)),
            "sparse_0_to_10pct": group((truth > 0) & (truth / area <= .1)),
            "empty": group(truth == 0)}


class UtilityObserver(d.Observer):
    def __init__(self, args, inputs, protocol, utility):
        super().__init__(args, inputs, protocol, objective_quality=utility)
        self.meta["scope"] = SCOPE

    def metrics(self, indices, logits, normalizer, path):
        result = super().metrics(indices, logits, normalizer, path)
        rows = [self.rows[i] for i in indices]
        chosen = logits.argmax(1).detach().cpu().numpy()
        choices = [s.EXPERTS[i] for i in chosen]
        result["operating"] = operating_metrics(rows, choices)
        q = self.objective_quality[indices]
        result["mean_utility_regret"] = float((q.max(1) - q[np.arange(len(q)), chosen]).mean())
        return result

    def __call__(self, **kwargs):
        if kwargs["epoch"] == 0:
            with (self.args.control / "epochs/epoch-000/validation.csv").open() as stream:
                reference = {r["image"]: r for r in csv.DictReader(stream)}
            expected = np.array([[float(reference[self.rows[i]["image"]]["logit_" + e])
                                  for e in s.EXPERTS] for i in self.valid_idx], dtype=np.float32)
            np.testing.assert_array_equal(kwargs["validation_logits"].detach().float().cpu().numpy(), expected)
            print("UTILITY_COMMON_EPOCH0_MATCH", flush=True)
        return super().__call__(**kwargs)


def train(args, inputs, coefficient, source):
    rows, quality, ti, vi, prefix, pooled = inputs
    initial = s.torch.load(args.common, map_location="cpu", weights_only=True)
    expected_meta = {**d.metadata(rows, ti, vi), "scope": SCOPE}
    if args.smoke:
        initial.update(expected_meta)
    s.check_evaluation_origin(initial, [rows[i] for i in vi])
    if any(initial[k] != expected_meta[k] for k in ("source_ids", "source_dates")):
        raise ValueError("Common training provenance differs")
    if Path(initial["protocol"]["cache_run"]).resolve() != args.cache_run.resolve():
        raise ValueError("Common/cache mismatch")
    utility = utility_quality(rows, coefficient)
    protocol = {"status": "training", "scope": SCOPE, "variant": "pixel_utility", "smoke": args.smoke,
                "common": str(args.common), "cache_run": str(args.cache_run), "coefficient": coefficient,
                "coefficient_source": source, "quality": "(TP-lambda*FP)/802816", "loss": "pairwise_cost",
                "stage2_epochs": args.epochs, "tail_lr": 1e-6, "head_lr": 1e-4, "weight_decay": 1e-4,
                "scheduler": "original 35-epoch cosine", "patience": 0, "effective_batch": 64,
                "microbatch": 8, "stage2_seed": 43, "train_views": len(ti), "validation_views": len(vi),
                "train_eval_views": len(ti), "selection": "validation fgIoU, original foreground-winner CE ties",
                "test_used_for_selection": False}
    s.write_json(args.output / "protocol.json", protocol)
    observer = UtilityObserver(args, inputs, protocol, utility)
    base = s.Encoder("siglip2").eval()
    base.load_state_dict(initial["encoder"], strict=True)
    options = d.options(args, stage2_only=True, initial_head_state=initial["head"],
                        stage2_epochs=args.epochs, stage2_tail_lr=1e-6, freeze_tail=False,
                        patience=0, epoch_observer=observer, objective_quality=utility)
    del initial
    encoder, head, selected, history = s.fit(base, prefix, pooled, quality, rows, ti, vi, None, options, "pixel_utility")
    protocol.update(status="success", stage_epochs=[5, selected[0]])
    s.checkpoint(args.output / "router.pt", encoder, head, protocol, **expected_meta, stage_epochs=[5, selected[0]])
    s.write_json(args.output / "protocol.json", protocol)
    s.write_json(args.output / "history.json", history)
    s.write_report([rows[i] for i in vi], observer.best_logits.softmax(1).numpy(), args.output,
                   "performance_router", SCOPE, stage_epochs=protocol["stage_epochs"])
    if args.smoke:
        assert observer.history[-1]["tail_epoch_relative_update"] > 0
        assert len(observer.history) == args.epochs + 1
        print("UTILITY_GPU_SMOKE_PASS", flush=True)


def followup(args, run_root, *, method="pixel_utility", scope=SCOPE, display="Pixel utility"):
    result = {"scope": scope, "splits": {}}
    for split in ("validation", "test"):
        target = run_root / (split + "-rgb")
        target.mkdir()
        matrix = args.project / f"experiments/router-split-20261007/{split}-matrix/performance_matrix.jsonl"
        images = args.project / "experiments/v1-mechanism-scenes-20261004/dataset/images"
        s.seed_all(42)
        s.evaluate(SimpleNamespace(matrix=matrix, images=images, router=args.output / "router.pt",
                                   output=target, device=args.device, batch_size=8))
        rows = s.read_split_matrix(matrix, images, split)
        new = saved_predictions(target / "predictions.csv", rows)
        if split == "validation":
            cached = saved_predictions(args.output / "predictions.csv", rows)
            assert [r["selected"] for r in new] == [r["selected"] for r in cached]
        control_dir = args.control / (split + "-rgb")
        old = saved_predictions(control_dir / "predictions.csv", rows)
        summary = json.loads((target / "summary.json").read_text())
        policies = {method: [r["selected"] for r in new],
                    "foreground_iou_control": [r["selected"] for r in old], "pooled": ["pooled"] * len(rows)}
        result["splits"][split] = {"overall": {name: {**s.summarize(rows, choices), "operating": operating_metrics(rows, choices)}
                                                 for name, choices in policies.items()},
                                   "global_fg_oracle": summary["overall"]["global_fg_oracle"],
                                   "by_scene": {}}
        for scene in s.EXPERTS:
            ix = [i for i,r in enumerate(rows) if r["scene"] == scene]
            result["splits"][split]["by_scene"][scene] = {
                name: {**s.summarize([rows[i] for i in ix], [choices[i] for i in ix]),
                       "operating": operating_metrics([rows[i] for i in ix], [choices[i] for i in ix])}
                for name, choices in policies.items()}
        s.write_json(run_root / "comparison.json", result)
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    history = json.loads((args.output / "diagnostics.json").read_text())
    control = json.loads((args.control / "diagnostics.json").read_text())
    fig, axes = plt.subplots(1, 2, figsize=(11, 4), layout="constrained")
    for entries, name in ((history, display), (control, "Per-image fgIoU")):
        axes[0].plot([e["epoch"] for e in entries], [100*e["validation"]["foreground_iou"] for e in entries], "o-", label=name)
    axes[0].set(xlabel="Stage-two epoch", ylabel="Validation foreground IoU (%)", title="Validation selection across stage two")
    for split, color in (("train_diagnostic", "#2878a0"), ("validation", "#c96344")):
        axes[1].plot([e["epoch"] for e in history], [e[split]["objective_loss"] for e in history], label=split, color=color)
    axes[1].set(xlabel="Stage-two epoch", ylabel="Same normalized objective loss", title="New objective: full train / validation")
    for ax in axes:
        ax.legend()
        ax.grid(alpha=.2)
    fig.savefig(run_root / "learning_curves.png", dpi=170)
    plt.close(fig)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--project", required=True, type=Path)
    parser.add_argument("--output", required=True, type=Path)
    parser.add_argument("--smoke", action="store_true")
    args = parser.parse_args()
    run_root = args.output
    args.cache_run = args.project / "experiments/router-cost-curriculum-20261007/pairwise/router"
    args.control = args.project / "experiments/router-diagnostic-full-20261007/low_lr"
    args.common = args.control.parent / "common/common.pt"
    args.device, args.variant, args.epochs = "cuda", "pixel_utility", 1 if args.smoke else 12
    run_root.mkdir(parents=True, exist_ok=False)
    args.output = run_root / "router"
    args.output.mkdir()
    s.load_runtime()
    s.torch.set_num_threads(4)
    s.cv2.setNumThreads(1)
    with (run_root / "run.log").open("x") as log, contextlib.redirect_stdout(s.Tee(sys.stdout, log)):
        try:
            inputs = d.load_inputs(args)
            coefficient, source = train_coefficient(args, [inputs[0][i] for i in inputs[2]])
            if args.smoke:
                rows, quality, ti, vi, prefix, pooled = inputs
                sources = list(dict.fromkeys(rows[i]["source_id"] for i in ti))[:2]
                ix = [i for i in ti if rows[i]["source_id"] in sources]
                jx = list(vi[:16])  # Preserve the control's batch-eight BF16 evaluation shapes.
                pick = ix + jx
                inputs = ([rows[i] for i in pick], quality[pick], list(range(len(ix))), list(range(len(ix), len(pick))),
                          s.BatchCache([prefix[pick].cpu()], args.device), s.BatchCache([pooled[pick].cpu()], args.device))
            train(args, inputs, coefficient, source)
            if not args.smoke:
                del inputs
                followup(args, run_root)
            s.write_json(run_root / "pipeline.json", {"status": "success", "smoke": args.smoke,
                "scope": SCOPE, "test_evaluated": not args.smoke, "coefficient": coefficient})
            print("UTILITY_ROUTER_COMPLETE", flush=True)
        except Exception as exc:
            s.write_json(run_root / "pipeline.json", {"status": "failed", "error": str(exc), "scope": SCOPE})
            print("UTILITY_ROUTER_FAILED", flush=True)
            raise


if __name__ == "__main__":
    main()
