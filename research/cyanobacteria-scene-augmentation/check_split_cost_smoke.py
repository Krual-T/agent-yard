#!/usr/bin/env python3
"""Small real-RGB GPU check of both objectives, adaptation and saved inference."""
import argparse
import csv
import json
import tempfile
from pathlib import Path
from types import SimpleNamespace

import train_split_router as split


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--project", type=Path, required=True)
    args = parser.parse_args()
    split.load_runtime()
    split.torch.set_num_threads(4)
    split.cv2.setNumThreads(1)
    project = args.project
    matrices = project / "experiments/router-split-20261007"
    images = project / "experiments/v1-mechanism-scenes-20261004/dataset/images"
    weights = project / "experiments/router-backbones-code-20261006/siglip2_b16_384.npz"
    small = {}
    for name in ("train", "validation"):
        rows = split.read_split_matrix(matrices / f"{name}-matrix/performance_matrix.jsonl", images, name)
        # A complete source keeps all nine scene/strength views together.
        source = next(r["source_id"] for r in rows if max(
            r["performance"][e]["foreground_iou"] for e in split.EXPERTS
        ) - min(r["performance"][e]["foreground_iou"] for e in split.EXPERTS) >= .05)
        small[name] = [r for r in rows if r["source_id"] == source]
    split.require_disjoint(split.identity(small["train"]), split.identity(small["validation"]), "smoke")
    split.read_split_matrix = lambda path, images, expected_split=None: small[
        expected_split or ("validation" if "validation" in str(path) else "train")]
    original_fit = split.fit

    def short_fit(base, prefix, pooled, quality, rows, train_idx, valid_idx, durations, cfg, label):
        return original_fit(base, prefix, pooled, quality, rows, train_idx, valid_idx, (1, 1), cfg, label)

    split.fit = short_fit
    root = Path(tempfile.mkdtemp(prefix="router-cost-smoke-", dir=project / "experiments"))
    original_step = split.torch.optim.AdamW.step
    adapted_steps = []

    def checked_step(optimizer, *a, **kw):
        if len(optimizer.param_groups) == 2:
            params = optimizer.param_groups[1]["params"]
            assert any(p.grad is not None and p.grad.abs().max().item() > 0 for p in params)
            assert all(p.grad is None or split.torch.isfinite(p.grad).all() for p in params)
            adapted_steps.append(True)
        return original_step(optimizer, *a, **kw)

    split.torch.optim.AdamW.step = checked_step
    for objective in ("pairwise_cost", "cost_sensitive_ce"):
        split.seed_all(42)
        output = root / objective
        output.mkdir()
        cfg = SimpleNamespace(train_matrix=matrices / "train-matrix/performance_matrix.jsonl",
                              validation_matrix=matrices / "validation-matrix/performance_matrix.jsonl",
                              images=images, weights=weights, encoder_init=None, loss=objective,
                              curriculum="quality_range", curriculum_gap=.05,
                              output=output, device="cuda", batch_size=8)
        before = len(adapted_steps)
        split.train(cfg)
        assert len(adapted_steps) > before, "No actual encoder gradient step"
        history = json.loads((output / "history.json").read_text())
        assert history["stages"][1]["epochs"][0]["epoch"] == 0
        assert all(s["objective"] == objective for s in history["stages"])
        protocol = json.loads((output / "protocol.json").read_text())
        assert protocol["status"] == "success" and protocol["encoder_init"] is None
        inference = output / "streaming"
        inference.mkdir()
        split.evaluate(SimpleNamespace(matrix=cfg.validation_matrix, images=images,
                                       router=output / "router.pt", output=inference, device="cuda", batch_size=8))
        cached = json.loads((output / "summary.json").read_text())
        streamed = json.loads((inference / "summary.json").read_text())
        assert cached["overall"]["performance_router"] == streamed["overall"]["performance_router"]
        with (output / "predictions.csv").open() as a, (inference / "predictions.csv").open() as b:
            left, right = list(csv.DictReader(a)), list(csv.DictReader(b))
        assert [(r["image"], r["selected"]) for r in left] == [(r["image"], r["selected"]) for r in right]
        print(json.dumps({"smoke": objective, "status": "pass", "stage_epochs": protocol["stage_epochs"]}), flush=True)
    print(f"SPLIT_COST_SMOKE_PASS {root}", flush=True)


if __name__ == "__main__":
    main()
