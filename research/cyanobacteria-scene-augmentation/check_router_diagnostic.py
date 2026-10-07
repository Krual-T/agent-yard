#!/usr/bin/env python3
"""Run all diagnostic branches on two train sources and one validation source."""
import argparse
import csv
import json
import tempfile
from pathlib import Path
from types import SimpleNamespace

import train_router_diagnostic as d


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--project", type=Path, required=True)
    parser.add_argument("--common", type=Path, required=True)
    args = parser.parse_args()
    s = d.s
    s.load_runtime()
    # Isolate observer effects from nondeterministic fused BF16 attention backward.
    # Production keeps its original attention path; this smoke checks exact trajectories.
    s.torch.use_deterministic_algorithms(True)
    s.torch.backends.cuda.enable_flash_sdp(False)
    s.torch.backends.cuda.enable_mem_efficient_sdp(False)
    s.torch.backends.cuda.enable_math_sdp(True)
    s.torch.set_num_threads(4)
    s.cv2.setNumThreads(1)
    root = Path(tempfile.mkdtemp(prefix="router-diagnostic-smoke-", dir=args.project / "experiments"))
    cfg = SimpleNamespace(project=args.project, cache_run=args.project / "experiments/router-cost-curriculum-20261007/pairwise/router", device="cuda")
    rows, quality, train_idx, valid_idx, prefix, pooled = d.load_inputs(cfg)
    train_sources = []
    for i in train_idx:
        if quality[i].max() - quality[i].min() >= .05 and rows[i]["source_id"] not in train_sources:
            train_sources.append(rows[i]["source_id"])
        if len(train_sources) == 2:
            break
    valid_source = rows[valid_idx[0]]["source_id"]
    small_train = [i for i in train_idx if rows[i]["source_id"] in train_sources]
    small_valid = [i for i in valid_idx if rows[i]["source_id"] == valid_source]
    indices = small_train + small_valid
    small_rows, small_q = [rows[i] for i in indices], quality[indices]
    ti, vi = list(range(len(small_train))), list(range(len(small_train), len(indices)))
    p = s.BatchCache([prefix[indices].cpu()], "cuda")
    f = s.BatchCache([pooled[indices].cpu()], "cuda")
    inputs = (small_rows, small_q, ti, vi, p, f)
    initial = s.torch.load(args.common, map_location="cpu", weights_only=True)
    initial.update(d.metadata(small_rows, ti, vi))
    common = root / "common.pt"
    s.torch.save(initial, common)
    del initial
    first_rows = None
    for variant in d.VARIANTS:
        out = root / variant
        out.mkdir()
        branch_args = SimpleNamespace(**vars(cfg), variant=variant, output=out, epochs=2, common=common)
        d.branch(branch_args, inputs)
        records = json.loads((out / "diagnostics.json").read_text())
        assert [r["epoch"] for r in records] == [0, 1, 2]
        assert records[0]["normalizer"] == records[1]["normalizer"]
        assert records[0]["train_diagnostic"]["views"] == len(ti)
        change = records[1]["tail_epoch_relative_update"]
        assert change == 0 if variant == "frozen" else change > 0
        for name in ("epoch0.pt", "router.pt", "last.pt"):
            assert (out / name).is_file()
        with (out / "epochs/epoch-000/validation.csv").open() as stream:
            entries = list(csv.DictReader(stream))
        if first_rows is None:
            first_rows = entries
        else:
            assert entries == first_rows, "Branches do not start identically"
        # Observer must leave both the selected trajectory and RNG stream unchanged.
        payload = s.torch.load(common, map_location="cpu", weights_only=True)
        base = s.Encoder("siglip2").eval()
        base.load_state_dict(payload["encoder"])
        frozen, lr = d.VARIANTS[variant]
        opts = d.options(branch_args, stage2_only=True, initial_head_state=payload["head"],
                         stage2_epochs=2, stage2_tail_lr=lr, freeze_tail=frozen, patience=0)
        plain_encoder, plain_head, selected, _ = s.fit(base, p, f, small_q, small_rows, ti, None, None, opts, "without_observer")
        saved = s.torch.load(out / "last.pt", map_location="cpu", weights_only=True)
        for k, value in plain_encoder.state_dict().items():
            s.torch.testing.assert_close(value.cpu(), saved["encoder"][k], rtol=0, atol=0)
        for k, value in plain_head.state_dict().items():
            s.torch.testing.assert_close(value.cpu(), saved["head"][k], rtol=0, atol=0)
        assert selected[0] == saved["stage_epochs"][1]
        del payload, base, plain_encoder, plain_head, saved
        print(json.dumps({"smoke": variant, "tail_update": change, "observer_invariant": True}), flush=True)
    print(f"ROUTER_DIAGNOSTIC_SMOKE_PASS {root}", flush=True)


if __name__ == "__main__":
    main()
