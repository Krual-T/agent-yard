#!/usr/bin/env python3
"""Foreground IoU first, background IoU on exact ties; fixed five plus twelve epochs."""
import argparse
import contextlib
import json
import random
import sys
from pathlib import Path

import numpy as np
import train_router_diagnostic as d
from train_utility_router import followup, operating_metrics

s = d.s
SCOPE = ("V1 augmented data only, three fixed experts. Pairwise foreground IoU gaps; "
         "background IoU gaps only for exact foreground ties. Equivalent pairs have zero loss. "
         "Official SigLIP initialization, fresh head, unchanged foreground range curriculum, "
         "fixed five stage-one epochs then twelve low-LR stage-two epochs. Validation global "
         "fgIoU selects stage two, original fg-winner CE breaks checkpoint ties. "
         "Test after selection; test was previously used for exploratory error analysis.")


def background_scores(rows):
    scores = []
    for row in rows:
        values = []
        for expert in s.EXPERTS:
            c = row["performance"][expert]["confusion"]
            denominator = c["tn"] + c["fp"] + c["fn"]
            values.append(c["tn"] / denominator if denominator else 0.)
        scores.append(values)
    return np.asarray(scores, dtype=np.float64)


def save_supervision(output, rows, quality, background, indices):
    from train_adapted_router import pairwise_gaps
    q, b = quality[indices], background[indices]
    gap = pairwise_gaps(s.torch.from_numpy(q), s.torch.from_numpy(b)).numpy()
    left, right = [0, 0, 1], [1, 2, 2]
    fg_ties = q[:, left] == q[:, right]
    changed = fg_ties & (b[:, left] != b[:, right])
    best_fg = q == q.max(1, keepdims=True)
    eligible_bg = np.where(best_fg, b, -np.inf)
    winners = best_fg & (b == eligible_bg.max(1, keepdims=True))
    easy = q.max(1) - q.min(1) >= .05
    with output.open("x") as stream:
        for k, i in enumerate(indices):
            stream.write(json.dumps({"image": rows[i]["image"], "source_id": rows[i]["source_id"],
                "foreground_iou": dict(zip(s.EXPERTS, map(float, q[k]))),
                "background_iou": dict(zip(s.EXPERTS, map(float, b[k]))),
                "winners": [e for j,e in enumerate(s.EXPERTS) if winners[k,j]],
                "pair_gaps_01_02_12": gap[k].tolist(), "stage1_easy": bool(easy[k])}) + "\n")
    return {"views": len(indices), "foreground_tied_pairs": int(fg_ties.sum()),
            "background_resolved_pairs": int(changed.sum()),
            "views_with_resolved_pairs": int(changed.any(1).sum()),
            "stage1_easy_views": int(easy.sum()),
            "stage1_easy_views_with_resolved_pairs": int((easy & changed.any(1)).sum()),
            "old_fixed_argmax_no_longer_winner": int((~winners[np.arange(len(q)), q.argmax(1)]).sum()),
            "remaining_multiple_winners": int((winners.sum(1) > 1).sum())}


class TieObserver(d.Observer):
    def __init__(self, args, inputs, protocol, background):
        super().__init__(args, inputs, protocol, background_quality=background)
        self.meta["scope"] = SCOPE

    def metrics(self, indices, logits, normalizer, path):
        result = super().metrics(indices, logits, normalizer, path)
        choices = [s.EXPERTS[i] for i in logits.argmax(1).cpu().tolist()]
        result["operating"] = operating_metrics([self.rows[i] for i in indices], choices)
        return result


class StageOneMonitor:
    """Full monitoring without changing the fixed five-epoch stage-one duration."""
    def __init__(self, observer):
        self.observer, self.history = observer, []

    def __call__(self, **event):
        if event["stage"] != 1:
            return
        o = self.observer
        py_rng, np_rng = random.getstate(), np.random.get_state()
        try:
            with s.torch.random.fork_rng():
                path = o.args.output / "stage1" / f'epoch-{event["epoch"]:03d}'
                path.mkdir(parents=True)
                metrics = {}
                for label, indices in (("train", o.train_idx), ("validation", o.valid_idx)):
                    logits = s.predictions(event["encoder"], event["head"], o.prefix, o.pooled, indices, False, 8)
                    metrics[label] = o.metrics(indices, logits, event["normalizer"], path / (label + ".csv"))
                self.history.append({"epoch": event["epoch"], "normalizer": event["normalizer"], **metrics})
                s.write_json(o.args.output / "stage1_diagnostics.json", self.history)
                print(json.dumps({"stage1_full_monitor": event["epoch"],
                    "train_loss": metrics["train"]["objective_loss"],
                    "validation_loss": metrics["validation"]["objective_loss"],
                    "validation_fg": metrics["validation"]["foreground_iou"]}), flush=True)
        finally:
            random.setstate(py_rng)
            np.random.set_state(np_rng)


def train(args, inputs, run_root):
    rows, quality, ti, vi, prefix, pooled = inputs
    background = background_scores(rows)
    counts = {split: save_supervision(run_root / f"supervision-{split}.jsonl", rows, quality, background, indices)
              for split, indices in (("train", ti), ("validation", vi))}
    s.write_json(run_root / "supervision_stats.json", counts)
    print(json.dumps({"supervision": counts}), flush=True)
    weights = args.project / "experiments/router-backbones-code-20261006/siglip2_b16_384.npz"
    protocol = {"status": "training", "scope": SCOPE, "variant": args.variant, "smoke": args.smoke,
        "weights": str(weights), "cache_run": str(args.cache_run), "train_views": len(ti),
        "validation_views": len(vi), "stage1_epochs": args.stage1_epochs, "stage2_epochs": args.epochs,
        "tail_lr": 1e-6, "stage1_head_lr": 1e-3, "stage2_head_lr": 1e-4,
        "stage1_seed": 42, "stage2_seed": 43, "effective_batch": 64, "microbatch": 8,
        "scheduler": "original 15/35-epoch cosine horizons", "patience": 0,
        "supervision": counts, "selection": "validation global fgIoU, original fg-winner CE ties",
        "test_used_for_selection": False}
    s.write_json(args.output / "protocol.json", protocol)
    observer = TieObserver(args, inputs, protocol, background)
    base = s.Encoder("siglip2", weights).eval()
    options = d.options(args, background_quality=background, patience=0, epoch_observer=StageOneMonitor(observer))
    encoder, head, _, stage1 = s.fit(base, prefix, pooled, quality, rows, ti, None,
                                    [args.stage1_epochs, 0], options, "ties_stage1")
    meta = {**d.metadata(rows, ti, vi), "scope": SCOPE}
    s.checkpoint(args.output / "stage1.pt", encoder, head, protocol, **meta,
                 stage_epochs=[args.stage1_epochs, 0])
    s.write_json(args.output / "stage1_history.json", stage1)
    options = d.options(args, background_quality=background, stage2_only=True,
        initial_head_state=head.state_dict(), stage2_epochs=args.epochs,
        stage2_tail_lr=1e-6, freeze_tail=False, patience=0, epoch_observer=observer)
    del base
    encoder, head, selected, history = s.fit(encoder, prefix, pooled, quality, rows, ti, vi,
                                            None, options, "foreground_then_background")
    protocol.update(status="success", stage_epochs=[args.stage1_epochs, selected[0]])
    s.checkpoint(args.output / "router.pt", encoder, head, protocol, **meta, stage_epochs=protocol["stage_epochs"])
    s.write_json(args.output / "history.json", history)
    s.write_json(args.output / "protocol.json", protocol)
    s.write_report([rows[i] for i in vi], observer.best_logits.softmax(1).numpy(), args.output,
                   "performance_router", SCOPE, stage_epochs=protocol["stage_epochs"])
    if args.smoke:
        assert observer.history[-1]["tail_epoch_relative_update"] > 0
        print("TIES_GPU_SMOKE_PASS", flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--project", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--smoke", action="store_true")
    args = parser.parse_args()
    run_root = args.output
    run_root.mkdir(parents=True, exist_ok=False)
    args.output = run_root / "router"
    args.output.mkdir()
    args.cache_run = args.project / "experiments/router-cost-curriculum-20261007/pairwise/router"
    args.control = args.project / "experiments/router-diagnostic-full-20261007/low_lr"
    args.device, args.variant = "cuda", "foreground_then_background"
    args.stage1_epochs, args.epochs = (1, 1) if args.smoke else (5, 12)
    s.load_runtime()
    s.torch.set_num_threads(4)
    s.cv2.setNumThreads(1)
    with (run_root / "run.log").open("x") as log, contextlib.redirect_stdout(s.Tee(sys.stdout, log)):
        try:
            inputs = d.load_inputs(args)
            if args.smoke:
                rows, quality, ti, vi, prefix, pooled = inputs
                easy = np.flatnonzero(quality[ti].max(1) - quality[ti].min(1) >= .05)
                ix = list(dict.fromkeys([ti[int(easy[0])], *ti[:17]]))
                pick = ix + list(vi[:16])
                inputs = ([rows[i] for i in pick], quality[pick], list(range(len(ix))),
                          list(range(len(ix), len(pick))), s.BatchCache([prefix[pick].cpu()], args.device),
                          s.BatchCache([pooled[pick].cpu()], args.device))
            train(args, inputs, run_root)
            if not args.smoke:
                del inputs
                followup(args, run_root, method=args.variant, scope=SCOPE, display="Foreground, then background ties")
            s.write_json(run_root / "pipeline.json", {"status": "success", "smoke": args.smoke,
                "scope": SCOPE, "test_evaluated": not args.smoke})
            print("TIES_ROUTER_COMPLETE", flush=True)
        except Exception as exc:
            s.write_json(run_root / "pipeline.json", {"status": "failed", "error": str(exc), "scope": SCOPE})
            print("TIES_ROUTER_FAILED", flush=True)
            raise


if __name__ == "__main__":
    main()
