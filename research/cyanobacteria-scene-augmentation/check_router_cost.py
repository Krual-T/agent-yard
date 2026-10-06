#!/usr/bin/env python3
"""Check ranking supervision and effective-batch gradient accumulation."""
import copy

import torch

from train_adapted_router import pairwise_cost


def scale(q):
    return (q[:, [0, 0, 1]] - q[:, [1, 2, 2]]).abs().sum(1).mean()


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


if __name__ == "__main__":
    main()
