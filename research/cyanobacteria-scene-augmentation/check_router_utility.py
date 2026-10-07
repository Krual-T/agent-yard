#!/usr/bin/env python3
"""Targeted CPU checks for pixel utility, shared fit wiring and operating metrics.

Run with the existing router environment: python -B check_router_utility.py
No images, checkpoints, network, output files or CUDA operations are required.
"""
import contextlib
import io
import math
from types import SimpleNamespace
from unittest.mock import patch

import numpy as np
import torch
from torch.nn import functional as F

import train_adapted_router as router
from train_utility_router import operating_metrics, utility_quality


PIXELS = 896 * 896
EXPERTS = router.EXPERTS


def row(truth, pairs, area=PIXELS):
    """A common GT, with explicit (TP, FP) for each expert; never invent IoU labels."""
    performance = {}
    for expert, (tp, fp) in zip(EXPERTS, pairs):
        assert 0 <= tp <= truth and 0 <= fp <= area - truth
        c = {"tn": area - truth - fp, "fp": fp, "fn": truth - tp, "tp": tp}
        fg = tp / (truth + fp) if truth + fp else 0.0
        performance[expert] = {"confusion": c, "foreground_iou": fg}
    assert len(performance) == 3
    return {"performance": performance}


def foreground_quality(rows):
    return np.array([[r["performance"][e]["foreground_iou"] for e in EXPERTS] for r in rows])


def close(actual, expected):
    assert math.isclose(actual, expected, rel_tol=1e-6, abs_tol=1e-8), (actual, expected)


def check_negative_and_empty():
    rows = [row(0, [(0, 12000), (0, 2000), (0, 200)]),
            row(0, [(0, 0), (0, 2000), (0, 12000)])]
    q = torch.tensor(utility_quality(rows, .75), dtype=torch.float64)
    torch.testing.assert_close(q, torch.tensor([[-9000, -1500, -150], [0, -1500, -9000]],
                                               dtype=torch.float64) / PIXELS)
    assert (q[0] < 0).all() and np.equal(foreground_quality(rows), 0).all()
    logits = torch.zeros_like(q, requires_grad=True)
    loss = router.pairwise_cost(logits, q)
    loss.sum().backward()
    assert torch.isfinite(loss).all() and torch.isfinite(logits.grad).all()
    assert (loss > 0).all()
    # At tied logits, dL/dz_i = .5 * sum_j(q_j-q_i), even for negative rewards.
    torch.testing.assert_close(logits.grad, .5 * (q.sum(1, keepdim=True) - 3 * q))
    for i in range(len(rows)):
        best, worst = q[i].argmax(), q[i].argmin()
        assert logits.grad[i, best] < 0 < logits.grad[i, worst]
    assert torch.all(router.pairwise_cost(logits.detach() - logits.grad, q) < loss.detach())
    print("UTILITY_EMPTY_PASS: all-negative rewards, empty-GT FP ordering and analytic gradients")


def check_quality_direction():
    # More TP and a slightly higher per-image IoU can still be disastrous for FP utility.
    conflict = row(10000, [(9500, 640000), (140, 0), (0, 0)])
    q = utility_quality([conflict], .8)[0]
    np.testing.assert_allclose(q, np.array([-502500, 140, 0]) / PIXELS, rtol=0, atol=1e-15)
    assert foreground_quality([conflict]).argmax(1).item() == 0
    assert q.argmax() == 1 and q[0] < 0 < q[1]
    # Utility is not (TP+TN)/N: lambda=.8 can favor recall despite lower pixel accuracy.
    accuracy_conflict = row(100000, [(10000, 0), (90000, 90000), (0, 0)])
    q = utility_quality([accuracy_conflict], .8)[0]
    correct = [p["confusion"]["tp"] + p["confusion"]["tn"]
               for p in accuracy_conflict["performance"].values()]
    assert correct[0] > correct[1] and q[1] > q[0] > q[2]
    np.testing.assert_allclose(q, np.array([10000, 18000, 0]) / PIXELS, rtol=0, atol=1e-15)
    print("UTILITY_DIRECTION_PASS: TP/FP extreme, image-IoU conflict and pixel-accuracy conflict")


def reference_pairwise(logits, q):
    """Independent winner/loser enumeration, used only as a test oracle."""
    values = []
    for z, quality in zip(logits, q):
        value = z.sum() * 0
        for a, b in ((0, 1), (0, 2), (1, 2)):
            winner, loser = (a, b) if quality[a] >= quality[b] else (b, a)
            value = value + (quality[winner] - quality[loser]) * torch.logaddexp(
                z.new_zeros(()), z[loser] - z[winner])
        values.append(value)
    return torch.stack(values)


def check_fit_override():
    class TinyEncoder(torch.nn.Module):
        dim = 4

        def __init__(self):
            super().__init__()
            self.layer = torch.nn.Linear(4, 4)
            with torch.no_grad():
                self.layer.weight.copy_(torch.eye(4))
                self.layer.bias.zero_()

        def tail(self, x):
            return self.layer(x)

        def configure_tail(self, train):
            self.requires_grad_(train)
            self.train(train)

    rows = [row(10000, [(9500, 640000), (140, 0), (0, 0)]),
            row(10000, [(9000, 600000), (10, 0), (0, 0)]),
            row(20000, [(18000, 100000), (1000, 0), (0, 0)]),
            row(10000, [(8000, 550000), (10, 0), (0, 0)]),
            row(5000, [(4000, 100000), (100, 0), (0, 0)]),
            row(10000, [(8500, 500000), (10, 0), (0, 0)])]
    train_idx, valid_idx = [4, 0, 2], [5, 1, 3]  # Interleaved, deliberately unsorted.
    fg = foreground_quality(rows)
    utility = utility_quality(rows, .8)
    assert (fg.argmax(1) == 0).all() and (utility.argmax(1) == 1).all()
    q = torch.tensor(utility, dtype=torch.float32)
    # For three ordered scalars, the sum of all pair distances is twice the range.
    normalizer = (2 * (q[train_idx].max(1).values - q[train_idx].min(1).values)).mean()
    leaked_normalizer = (2 * (q.max(1).values - q.min(1).values)).mean()
    assert not torch.isclose(normalizer, leaked_normalizer)
    base = TinyEncoder().eval()
    prefix = torch.arange(len(rows) * 4, dtype=torch.float32).reshape(len(rows), 4) / 24
    pooled = base.tail(prefix).detach()
    initial = torch.nn.Linear(4, 3)
    with torch.no_grad():
        initial.weight.zero_()
        initial.bias.copy_(torch.tensor([1.4, -.6, .2]))
    with torch.no_grad():
        start_logits = initial(pooled[train_idx])
        expected_loss = (reference_pairwise(start_logits, q[train_idx]) / normalizer).mean().item()
        wrong_loss = (reference_pairwise(start_logits, torch.tensor(fg[train_idx], dtype=torch.float32))
                      / normalizer).mean().item()
    assert not math.isclose(expected_loss, wrong_loss, rel_tol=1e-3)
    calls, observations = [], []
    original_pairwise = router.pairwise_cost

    def capture_loss(logits, quality):
        logits.retain_grad()
        calls.append((logits, quality.detach().clone()))
        return original_pairwise(logits, quality)

    def observe(**kwargs):
        logits = kwargs["validation_logits"].detach().clone()
        entry = kwargs["entry"]
        expected_ce = F.cross_entropy(logits, torch.tensor(fg[valid_idx].argmax(1))).item()
        wrong_ce = F.cross_entropy(logits, q[valid_idx].argmax(1)).item()
        close(entry["validation"]["ce"], expected_ce)
        assert abs(expected_ce - wrong_ce) > .1
        close(kwargs["normalizer"], normalizer.item())
        # Actual validation aggregation still comes from fg confusion counts.
        metrics = router.summarize([rows[i] for i in valid_idx],
                                   [EXPERTS[i] for i in logits.argmax(1).tolist()])
        for key in ("foreground_iou", "background_iou", "miou"):
            close(entry["validation"][key], metrics[key])
        observations.append((kwargs["epoch"], entry["validation"].copy()))

    args = SimpleNamespace(device="cpu", batch_size=2, loss="pairwise_cost", stage2_only=True,
                           initial_head_state=initial.state_dict(), stage2_epochs=1,
                           stage2_tail_lr=1e-6, patience=0, objective_quality=utility,
                           epoch_observer=observe)
    # Production fit/predictions/optimizer/loss remain active. Only the backbone,
    # head dimensions, CUDA autocast and seed helper are replaced for CPU tensors.
    with patch.object(router, "make_head", side_effect=lambda dim: torch.nn.Linear(dim, 3)), \
         patch.object(router, "amp", contextlib.nullcontext), \
         patch.object(router, "seed_all", side_effect=lambda seed: torch.random.default_generator.manual_seed(seed)), \
         patch.object(router, "pairwise_cost", side_effect=capture_loss), \
         contextlib.redirect_stdout(io.StringIO()):
        _, _, selected, history = router.fit(base, prefix, pooled, fg, rows, train_idx, valid_idx,
                                             None, args, "cpu_utility_check")
    assert len(calls) == 2  # Three train images: microbatches of 2 and 1.
    actual_q = torch.cat([quality for _, quality in calls]).tolist()
    assert sorted(map(tuple, actual_q)) == sorted(map(tuple, q[train_idx].tolist()))
    for logits, quality in calls:
        reference_logits = logits.detach().clone().requires_grad_(True)
        reference_loss = reference_pairwise(reference_logits, quality).sum() / normalizer / len(train_idx)
        reference_loss.backward()
        assert logits.grad is not None and torch.isfinite(logits.grad).all()
        assert logits.grad.abs().sum() > 0
        torch.testing.assert_close(logits.grad, reference_logits.grad, rtol=1e-5, atol=1e-7)
    stage = history["stages"][0]
    assert len(history["stages"]) == 1 and stage["stage"] == 2 and stage["views"] == 3
    close(stage["normalizer"], normalizer.item())
    close(stage["epochs"][1]["train_loss"], expected_loss)
    assert [epoch for epoch, _ in observations] == [0, 1]
    # Argmax stays fixed; utility pushes away from fg label 0, so the original CE
    # must prefer epoch zero on this exact aggregate-fgIoU tie.
    zero, one = (metrics for _, metrics in observations)
    assert zero["foreground_iou"] == one["foreground_iou"]
    assert zero["ce"] < one["ce"] and selected == [0]
    print("UTILITY_FIT_PASS: real one-epoch fit, override loss/gradients, train-only scale, original-fg validation CE/tie selection")


def check_operating_metrics():
    # Small areas make the hand arithmetic explicit; utility itself separately
    # enforces 896-square. Each choice picks a different expert to test indexing.
    rows = [row(10, [(6, 2), (0, 0), (0, 0)], area=100),
            row(5, [(0, 0), (1, 9), (0, 0)], area=100),
            row(0, [(0, 0), (0, 0), (0, 5)], area=100),
            row(0, [(0, 0), (0, 0), (0, 0)], area=100),
            row(20, [(0, 0), (10, 0), (0, 0)], area=100)]
    choices = [EXPERTS[i] for i in (0, 1, 2, 0, 1)]
    result = operating_metrics(rows, choices)
    for label, views, tp, fp, fn, mae, bias in (
        ("all", 5, 17, 16, 18, 4.4, -.4),
        ("sparse_0_to_10pct", 2, 7, 11, 8, 3.5, 1.5),
        ("empty", 2, 0, 5, 0, 2.5, 2.5),
    ):
        group = result[label]
        assert (group["views"], group["tp"], group["fp"], group["fn"]) == (views, tp, fp, fn)
        close(group["area_mae_pp"], mae)
        close(group["area_bias_pp"], bias)
        if tp + fn:
            close(group["foreground_recall"], tp / (tp + fn))
        else:
            assert group["foreground_recall"] is None
        close(group["foreground_precision"], tp / (tp + fp))
    # Sparse recall must be pooled 7/15, not mean(6/10, 1/5)=.4.
    assert not math.isclose(result["sparse_0_to_10pct"]["foreground_recall"], .4)
    dense = operating_metrics(rows[-1:], choices[-1:])
    assert dense["sparse_0_to_10pct"] == {"views": 0} and dense["empty"] == {"views": 0}
    no_prediction = operating_metrics(rows[3:4], choices[3:4])
    assert no_prediction["empty"]["foreground_precision"] is None
    print("UTILITY_OPERATING_PASS: sparse boundary/pooled recall, empty GT, per-view area MAE and signed bias")


def main():
    torch.set_num_threads(1)
    torch.random.default_generator.manual_seed(42)
    check_negative_and_empty()
    check_quality_direction()
    check_fit_override()
    check_operating_metrics()
    print("ROUTER_UTILITY_CPU_PASS")


if __name__ == "__main__":
    main()
