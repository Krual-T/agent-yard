#!/usr/bin/env python3
"""CPU checks for exact foreground ties resolved by background IoU.

Run with the existing router environment: python -B check_router_ties.py
Uses actual shared fit for one epoch per stage; no data files, CUDA or writes.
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


PAIRS = ((0, 1), (0, 2), (1, 2))


def reference_gaps(fg, bg):
    """Scalar double comparison before any training-precision conversion."""
    return np.array([[float(f[a]) - float(f[b]) if float(f[a]) != float(f[b])
                      else float(g[a]) - float(g[b]) for a, b in PAIRS]
                     for f, g in zip(fg, bg)], dtype=np.float64)


def reference_loss(logits, gaps):
    values = []
    for z, row_gaps in zip(logits, gaps):
        value = z.sum() * 0
        for (a, b), gap in zip(PAIRS, row_gaps):
            if gap == 0:
                continue
            winner, loser = (a, b) if gap > 0 else (b, a)
            value = value + abs(float(gap)) * torch.logaddexp(z.new_zeros(()), z[loser] - z[winner])
        values.append(value)
    return torch.stack(values)


def close(actual, expected):
    assert math.isclose(actual, expected, rel_tol=1e-6, abs_tol=1e-8), (actual, expected)


def check_gap_rules():
    fg = torch.tensor([[.8, .8, .2], [0., 0., 0.], [.4, .4, .4], [.8, .4, .4]], dtype=torch.float64)
    bg = torch.tensor([[.1, .9, 1.], [.2, .9, .5], [.3, .3, .3], [0., .1, .9]], dtype=torch.float64)
    expected = torch.tensor([[-.8, .6, .6], [-.7, -.3, .4], [0., 0., 0.], [.4, .4, -.8]], dtype=torch.float64)
    gaps = router.pairwise_gaps(fg, bg)
    torch.testing.assert_close(gaps, expected, rtol=0, atol=2e-16)
    torch.testing.assert_close(router.pairwise_gaps(fg), fg[:, [0, 0, 1]] - fg[:, [1, 2, 2]], rtol=0, atol=0)
    logits = torch.zeros_like(fg, requires_grad=True)
    losses = router.pairwise_cost(logits, fg, bg)
    losses.sum().backward()
    expected_gradient = torch.stack((-(expected[:, 0] + expected[:, 1]),
                                     expected[:, 0] - expected[:, 2],
                                     expected[:, 1] + expected[:, 2]), dim=1) / 2
    torch.testing.assert_close(logits.grad, expected_gradient, rtol=0, atol=2e-16)
    assert losses[2] == 0 and torch.equal(logits.grad[2], torch.zeros(3, dtype=torch.float64))
    # Completely tied qualities must also give exact zero with nonuniform logits.
    uneven = torch.tensor([[2., -.5, .7]], requires_grad=True)
    tied = router.pairwise_cost(uneven, fg[2:3], bg[2:3])
    tied.sum().backward()
    assert tied.item() == 0 and torch.equal(uneven.grad, torch.zeros_like(uneven))
    assert logits.grad[1, 1] < 0 < logits.grad[1, 0]  # Empty GT: prefer higher background IoU.
    print("TIES_GAPS_PASS: exact top/lower ties, empty foreground, original gaps, full-tie zero gradients")


def check_legacy_and_double_precision():
    for dtype in (torch.float32, torch.float64):
        fg = torch.tensor([[.9, .8, .2], [.1, .4, .7]], dtype=dtype)
        bg = 1 - fg  # Deliberately opposite ranking; no foreground ties.
        z = torch.tensor([[.3, -.2, .8], [-.6, .9, .1]], dtype=dtype, requires_grad=True)
        old_z = z.detach().clone().requires_grad_(True)
        gaps = fg[:, [0, 0, 1]] - fg[:, [1, 2, 2]]
        margins = old_z[:, [0, 0, 1]] - old_z[:, [1, 2, 2]]
        old_loss = (gaps.abs() * F.softplus(-gaps.sign() * margins)).sum(1)
        new_loss = router.pairwise_cost(z, fg, bg)
        new_loss.sum().backward()
        old_loss.sum().backward()
        assert torch.equal(new_loss, old_loss) and torch.equal(z.grad, old_z.grad)
        assert torch.equal(router.pairwise_cost(z.detach(), fg), old_loss.detach())

    fg = torch.tensor([[.5 + 1e-10, .5, .5]], dtype=torch.float64)
    bg = torch.tensor([[0., 1., 1.]], dtype=torch.float64)
    assert fg[0, 0] != fg[0, 1] and torch.equal(fg.float(), torch.full((1, 3), .5))
    gaps = router.pairwise_gaps(fg, bg)
    delta = fg[0, 0] - fg[0, 1]
    assert gaps[0, 0] == delta and gaps[0, 1] == delta and gaps[0, 2] == 0
    z = torch.zeros(1, 3, dtype=torch.float32, requires_grad=True)
    loss = router.pairwise_cost(z, fg, bg)
    loss.sum().backward()
    assert 0 < loss.item() < 1e-8
    expected_grad = torch.tensor([[-delta.item(), delta.item() / 2, delta.item() / 2]], dtype=torch.float32)
    torch.testing.assert_close(z.grad, expected_grad, rtol=1e-6, atol=0)
    assert z.grad[0, 0] < 0 < z.grad[0, 1]
    print("TIES_PRECISION_PASS: unchanged non-tie loss/gradients; double-only differences survive FP32 logits")


def make_row(truth, pairs, area=200):
    performance = {}
    for expert, (tp, fp) in zip(router.EXPERTS, pairs):
        assert 0 <= tp <= truth and 0 <= fp <= area - truth
        tn, fn = area - truth - fp, truth - tp
        fg = tp / (tp + fp + fn) if tp + fp + fn else 0.
        bg = tn / (tn + fp + fn) if tn + fp + fn else 0.
        performance[expert] = {"confusion": {"tn": tn, "fp": fp, "fn": fn, "tp": tp},
                               "foreground_iou": fg, "background_iou": bg}
    return {"performance": performance}


def check_fit_two_stages():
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

    tied_top = lambda: make_row(100, [(100, 100), (50, 0), (0, 0)])
    rows = [tied_top(), tied_top(), make_row(0, [(0, 100), (0, 0), (0, 20)]), tied_top(),
            # Large synthetic counts yield distinct float64 IoUs that round to .5 in FP32.
            make_row(500000000, [(400000001, 300000000), (250000000, 0), (50000000, 0)], area=1000000000),
            tied_top(), make_row(100, [(20, 0)] * 3)]
    fg, bg = (np.array([[r["performance"][e][key] for e in router.EXPERTS] for r in rows], dtype=np.float64)
              for key in ("foreground_iou", "background_iou"))
    train_idx, valid_idx = [4, 0, 6, 2], [5, 1, 3]
    assert fg[4, 0] > fg[4, 1] and np.float32(fg[4, 0]) == np.float32(fg[4, 1])
    assert bg[4, 0] < bg[4, 1]  # Mistaken tie detection would reverse this pair.
    args = SimpleNamespace(device="cpu", batch_size=3, loss="pairwise_cost", curriculum="quality_range",
                           curriculum_gap=.05, background_quality=bg, patience=0)
    easy, weights, info = router.routing_supervision(fg, train_idx, args)
    np.testing.assert_array_equal(easy, [4, 0])  # Empty fg row 2 remains outside the old foreground curriculum.
    plain = SimpleNamespace(curriculum="quality_range", curriculum_gap=.05)
    plain_easy, plain_weights, plain_info = router.routing_supervision(fg, train_idx, plain)
    np.testing.assert_array_equal(easy, plain_easy)
    np.testing.assert_array_equal(weights, plain_weights)
    assert info == plain_info
    # Legacy default top2 also remains entirely foreground-based.
    old_easy, old_weights, old_info = router.supervision(fg, train_idx)
    default_easy, default_weights, default_info = router.routing_supervision(
        fg, train_idx, SimpleNamespace(background_quality=bg))
    np.testing.assert_array_equal(old_easy, default_easy)
    np.testing.assert_array_equal(old_weights, default_weights)
    assert old_info == default_info

    gaps = reference_gaps(fg, bg)
    scales = [float(np.abs(gaps[idx].astype(np.float32)).sum(1).mean()) for idx in (easy, train_idx)]
    leaked = float(np.abs(gaps.astype(np.float32)).sum(1).mean())
    assert all(not math.isclose(scale, leaked, rel_tol=1e-4) for scale in scales)
    assert not math.isclose(*scales, rel_tol=1e-4)
    foreground_only = np.abs(fg[:, [0, 0, 1]] - fg[:, [1, 2, 2]])
    assert all(not math.isclose(scale, float(foreground_only[idx].sum(1).mean()), rel_tol=1e-4)
               for idx, scale in zip((easy, train_idx), scales))
    base = TinyEncoder().eval()
    prefix = torch.arange(len(rows) * 4, dtype=torch.float32).reshape(len(rows), 4) / 28
    pooled = base.tail(prefix).detach()
    initial = torch.nn.Linear(4, 3)
    with torch.no_grad():
        initial.weight.zero_()
        initial.bias.copy_(torch.tensor([1.4, -.6, .2]))
    args.initial_head_state = initial.state_dict()
    loss_calls, validation_logits = [], []
    real_cost, real_predictions = router.pairwise_cost, router.predictions

    def capture_loss(logits, quality, background_quality=None):
        assert background_quality is not None, "fit dropped background supervision"
        assert quality.dtype == background_quality.dtype == torch.float64
        logits.retain_grad()
        loss_calls.append((logits, quality.detach().clone(), background_quality.detach().clone()))
        return real_cost(logits, quality, background_quality)

    def capture_predictions(*positional, **keyword):
        logits = real_predictions(*positional, **keyword)
        validation_logits.append(logits.detach().clone())
        return logits

    with patch.object(router, "make_head", side_effect=lambda dim: torch.nn.Linear(dim, 3)), \
         patch.object(router, "amp", contextlib.nullcontext), \
         patch.object(router, "seed_all", side_effect=lambda seed: torch.random.default_generator.manual_seed(seed)), \
         patch.object(router, "pairwise_cost", side_effect=capture_loss), \
         patch.object(router, "predictions", side_effect=capture_predictions), \
         contextlib.redirect_stdout(io.StringIO()):
        _, _, selected, history = router.fit(base, prefix, pooled, fg, rows, train_idx, valid_idx,
                                             [1, 1], args, "cpu_ties_check")
    assert len(loss_calls) == 3  # Stage1: 2; stage2: 3+1, one optimizer step per stage.
    assert len(validation_logits) == 3  # Stage1 epoch1; stage2 epoch0 and epoch1.
    assert history["supervision"] == info
    for stage, idx, scale, calls in zip(history["stages"], (easy, train_idx), scales,
                                       (loss_calls[:1], loss_calls[1:])):
        assert stage["views"] == len(idx) and stage["objective"] == "pairwise_cost"
        close(stage["normalizer"], scale)
        actual_pairs = [tuple(f.tolist() + b.tolist()) for _, q, background in calls for f, b in zip(q, background)]
        expected_pairs = [tuple(fg[i].tolist() + bg[i].tolist()) for i in idx]
        assert sorted(actual_pairs) == sorted(expected_pairs), "Wrong training subset or fg/bg row alignment"
        total = 0.
        for logits, q, background in calls:
            reference_z = logits.detach().clone().requires_grad_(True)
            expected_gaps = reference_gaps(q.numpy(), background.numpy()).astype(np.float32)
            expected = reference_loss(reference_z, expected_gaps) / scale
            (expected.sum() / len(idx)).backward()
            assert logits.grad is not None and torch.isfinite(logits.grad).all()
            torch.testing.assert_close(logits.grad, reference_z.grad, rtol=1e-5, atol=1e-7)
            total += expected.detach().sum().item()
        close(stage["epochs"][-1]["train_loss"], total / len(idx))

    entries = [history["stages"][0]["epochs"][0], *history["stages"][1]["epochs"]]
    original_labels = torch.tensor(fg[valid_idx].argmax(1))
    bg_labels = torch.tensor(bg[valid_idx].argmax(1))
    assert (original_labels == 0).all() and (bg_labels == 1).all()
    for entry, logits in zip(entries, validation_logits):
        original_ce = F.cross_entropy(logits, original_labels).item()
        altered_ce = F.cross_entropy(logits, bg_labels).item()
        close(entry["validation"]["ce"], original_ce)
        assert abs(original_ce - altered_ce) > .1
        actual = router.summarize([rows[i] for i in valid_idx],
                                  [router.EXPERTS[i] for i in logits.argmax(1).tolist()])
        for key in ("foreground_iou", "background_iou", "miou"):
            close(entry["validation"][key], actual[key])
    zero, one = (entry["validation"] for entry in entries[1:])
    assert zero["foreground_iou"] == one["foreground_iou"]
    assert zero["ce"] < one["ce"] and selected == [1, 0]
    print("TIES_FIT_PASS: both stages receive double fg/bg, exact gaps/loss/gradients, train-only scales, unchanged curriculum/fg CE selection")


def main():
    torch.set_num_threads(1)
    torch.random.default_generator.manual_seed(42)
    check_gap_rules()
    check_legacy_and_double_precision()
    check_fit_two_stages()
    print("ROUTER_TIES_CPU_PASS")


if __name__ == "__main__":
    main()
