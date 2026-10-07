#!/usr/bin/env python3
"""CPU checks for routing costs, curricula and effective-batch gradients; no image training."""
import contextlib
import copy
import io
import json
from types import SimpleNamespace
from unittest.mock import patch

import numpy as np
import torch

import train_adapted_router as router
from train_adapted_router import (
    cost_sensitive_ce, cost_sensitive_normalizer, pairwise_cost, routing_supervision,
)


def scale(q):
    return (q[:, [0, 0, 1]] - q[:, [1, 2, 2]]).abs().sum(1).mean()


def check_cost_sensitive():
    q = torch.tensor([[.90, .89, .80], [.5, .5, .5]], dtype=torch.float64)
    z = torch.zeros_like(q, requires_grad=True)
    losses = cost_sensitive_ce(z, q)
    losses.sum().backward()
    reward = torch.tensor([.10, .09, 0.], dtype=q.dtype)
    torch.testing.assert_close(losses[0], reward.sum() * torch.log(torch.tensor(3., dtype=q.dtype)))
    torch.testing.assert_close(z.grad[0], reward.sum() / 3 - reward)
    assert z.grad[0, 0] < 0 and z.grad[0, 1] < 0 and z.grad[0, 2] > 0
    assert losses[1] == 0 and torch.equal(z.grad[1], torch.zeros(3, dtype=q.dtype))
    tied = torch.randn(4, 3, dtype=q.dtype, requires_grad=True)
    tied_q = torch.full_like(tied, .75)
    zero = cost_sensitive_ce(tied, tied_q) / cost_sensitive_normalizer(tied_q)
    zero.sum().backward()
    assert torch.equal(zero, torch.zeros_like(zero))
    assert torch.equal(tied.grad, torch.zeros_like(tied))

    # Identical logits, 10x quality spread: both loss and gradient must remain 10x.
    q = torch.tensor([[.90, .89, .80], [.810, .809, .80]], dtype=torch.float64)
    z = torch.tensor([[.3, -.1, -.2]] * 2, dtype=q.dtype, requires_grad=True)
    normalizer = cost_sensitive_normalizer(q)
    torch.testing.assert_close(normalizer, torch.tensor(.1045, dtype=q.dtype))
    losses = cost_sensitive_ce(z, q) / normalizer
    losses.sum().backward()
    torch.testing.assert_close(losses[0], 10 * losses[1])
    torch.testing.assert_close(z.grad[0], 10 * z.grad[1])
    torch.testing.assert_close(cost_sensitive_ce(z.detach(), q + .07), cost_sensitive_ce(z.detach(), q))
    torch.testing.assert_close(cost_sensitive_ce(z.detach(), q * 100) / cost_sensitive_normalizer(q * 100), losses)

    # 13 is not divisible by microbatch 5; normalize by the stage, not each slice.
    x, q = torch.randn(13, 4), torch.rand(13, 3)
    q[3] = .2
    full = torch.nn.Linear(4, 3)
    micro = copy.deepcopy(full)
    normalizer = cost_sensitive_normalizer(q)
    (cost_sensitive_ce(full(x), q).sum() / len(x) / normalizer).backward()
    for idx in torch.arange(len(x)).split(5):
        (cost_sensitive_ce(micro(x[idx]), q[idx]).sum() / len(x) / normalizer).backward()
    for p, r in zip(full.parameters(), micro.parameters()):
        torch.testing.assert_close(p.grad, r.grad, rtol=1e-5, atol=1e-7)
    print("COST_SENSITIVE_CE_PASS: 90/89/80, ties, cross-image scale, stage scale, microbatch gradients")


def check_curriculum():
    q = np.asarray([[.90, .89, .80], [.9, .9, .8], [.2, .2, .2],
                    [.04, .03, 0], [.05, .04, 0], [1., 0., 0.]])
    train_idx = [4, 3, 2, 1, 0]  # Deliberately unsorted; final high-range image is held out.
    args = SimpleNamespace(curriculum="quality_range", curriculum_gap=.05)
    with patch.object(router, "supervision", side_effect=AssertionError("range must not call top2 supervision")):
        easy, weights, info = routing_supervision(q, train_idx, args)
        np.testing.assert_array_equal(easy, [4, 1, 0])
        assert len(weights) == 5 and info["easy_views"] == 3
        # Every winner is tied, but max-min is large: this must work independently.
        easy, _, _ = routing_supervision(np.asarray([[.9, .9, .8]]), [0], args)
        np.testing.assert_array_equal(easy, [0])
    old_easy, old_weights, old_info = router.supervision(q, train_idx)
    for options in (SimpleNamespace(), SimpleNamespace(curriculum="top2")):
        easy, weights, info = routing_supervision(q, train_idx, options)
        np.testing.assert_array_equal(easy, old_easy)
        np.testing.assert_array_equal(weights, old_weights)
        assert info == old_info
    print("CURRICULUM_PASS: top1 ties, range boundary, train-only indices, legacy defaults")


def check_fit_wiring():
    """Exercise actual shared fit on tiny CPU tensors, with no pretrained models/GPU."""
    class TinyEncoder(torch.nn.Module):
        dim = 4

        def __init__(self):
            super().__init__()
            self.layer = torch.nn.Linear(4, 4)

        def tail(self, x):
            return self.layer(x)

        def configure_tail(self, train):
            self.requires_grad_(train)
            self.train(train)

    q = np.asarray([[.90, .89, .80], [.9, .9, .8], [.1, .1, .1],
                    [.8, .79, .78], [.6, .55, .4], [.7, .6, .65], [1., 0., 0.]])
    train_idx = [4, 2, 0, 5, 1, 3]
    args = SimpleNamespace(device="cpu", batch_size=3, loss="cost_sensitive_ce",
                           curriculum="quality_range", curriculum_gap=.05)
    base = TinyEncoder().eval()
    prefix = torch.randn(len(q), 4)
    with torch.no_grad():
        pooled = base.tail(prefix)
    captured = io.StringIO()
    with patch.object(router, "make_head", side_effect=lambda dim: torch.nn.Linear(dim, 3)), \
         patch.object(router, "amp", contextlib.nullcontext), \
         patch.object(router, "seed_all", side_effect=torch.manual_seed), \
         patch.object(router, "cost_sensitive_ce", wraps=cost_sensitive_ce) as cost, \
         patch.object(router, "pairwise_cost", side_effect=AssertionError("losses must be mutually exclusive")), \
         contextlib.redirect_stdout(captured):
        _, _, epochs, history = router.fit(base, prefix, pooled, q, [{} for _ in q], train_idx, None,
                                          [2, 2], args, "cpu_cost_check")
    assert epochs == [2, 2] and cost.call_count == 6
    easy, _, _ = routing_supervision(q, train_idx, args)
    for entry, idx in zip(history["stages"], (easy, train_idx)):
        assert entry["views"] == len(idx) and entry["objective"] == "cost_sensitive_ce"
        expected = cost_sensitive_normalizer(torch.tensor(q[idx], dtype=torch.float32)).item()
        assert entry["normalizer"] == expected
    entries = [json.loads(line) for line in captured.getvalue().splitlines()]
    assert [(r["stage"], r["epoch"]) for r in entries] == [(1, 1), (1, 2), (2, 1), (2, 2)]
    print("FIT_WIRING_PASS: both stages use cost CE, independent train-only stage scales, every-epoch logs")


def main():
    torch.manual_seed(42)
    q = torch.tensor([[.9787, .9683, .3897], [.2, .2, .2]])
    z = torch.zeros(2, 3, requires_grad=True)
    loss = pairwise_cost(z, q)
    loss.sum().backward()
    assert torch.isfinite(loss).all()
    assert z.grad[0, 2] > z.grad[0, 0] and z.grad[0, 2] > z.grad[0, 1]
    assert torch.equal(z.grad[1], torch.zeros(3)) and loss[1] == 0
    torch.testing.assert_close(pairwise_cost(z.detach() + 4, q), loss)
    perm = [2, 0, 1]
    torch.testing.assert_close(pairwise_cost(z.detach()[:, perm], q[:, perm]), loss)
    good, bad = torch.tensor([[3., 2., -3.]]), torch.tensor([[3., -3., 2.]])
    assert pairwise_cost(good, q[:1]) < pairwise_cost(bad, q[:1])
    torch.testing.assert_close(pairwise_cost(good, q[:1] * 100) / scale(q[:1] * 100),
                               pairwise_cost(good, q[:1]) / scale(q[:1]))

    # Thirteen samples leave an uneven final microbatch; all share stage scale.
    x, q = torch.randn(13, 4), torch.rand(13, 3)
    full = torch.nn.Linear(4, 3)
    micro = copy.deepcopy(full)
    (pairwise_cost(full(x), q).mean() / scale(q)).backward()
    for idx in torch.arange(len(x)).split(5):
        (pairwise_cost(micro(x[idx]), q[idx]).sum() / len(x) / scale(q)).backward()
    for p, r in zip(full.parameters(), micro.parameters()):
        torch.testing.assert_close(p.grad, r.grad, rtol=1e-5, atol=1e-7)
    print("PAIRWISE_COST_PASS: ties, ordering, translation, permutation, scale, microbatch gradients")
    check_cost_sensitive()
    check_curriculum()
    check_fit_wiring()


if __name__ == "__main__":
    main()
