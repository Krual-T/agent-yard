#!/usr/bin/env python3
"""Diagnose existing routers without changing experts, weights, or the test set."""
import argparse
import csv
import json
import statistics
import random
from collections import Counter, defaultdict
from pathlib import Path

from diagnose_rgb_router import EXPERTS, metrics, quality


def save(path, value):
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2, allow_nan=False) + "\n")


def quantiles(values):
    v = sorted(values)
    return {"min": v[0], "median": statistics.median(v), "p90": v[int(.9 * (len(v)-1))], "max": v[-1]}


def selection_stats(rows, indices, choices):
    selected_rows = [rows[i] for i in indices]
    qs = [[quality(rows[i], m) for m in EXPERTS] for i in indices]
    regrets = [max(q)-q[EXPERTS.index(m)] for q, m in zip(qs, choices)]
    return {"views": len(indices), "sources": len({r["source_id"] for r in selected_rows}),
            **metrics(selected_rows, choices),
            "winner_accuracy_fixed_ties": sum(m == EXPERTS[max(range(3), key=lambda k: q[k])] for q, m in zip(qs, choices))/len(indices),
            "within_1pp_of_best": sum(g <= .01 for g in regrets)/len(indices),
            "mean_regret": statistics.mean(regrets), "regret_above_5pp": sum(g > .05 for g in regrets),
            "selections": dict(Counter(choices))}


def replay(args, rows):
    import sys
    sys.path.insert(0, str(args.project / "src"))
    import torch
    import numpy as np
    from train_adapted_router import Encoder, make_head, predictions
    torch.set_num_threads(4)
    cache = torch.load(args.run / "frozen_prefix.pt", map_location="cpu", weights_only=True)
    assert cache["images"] == [r["image"] for r in rows]
    prefix, pooled = cache["prefix"].to("cuda"), cache["pooled"].to("cuda")
    folds = []
    for date in sorted({r["date"] for r in rows}):
        payload = torch.load(args.run / f"router_without_{date}.pt", map_location="cpu", weights_only=True)
        encoder = Encoder(payload["kind"])
        encoder.load_state_dict(payload["encoder"], strict=True)
        head = make_head(encoder.dim)
        head.load_state_dict(payload["head"])
        encoder, head = encoder.cuda().eval(), head.cuda().eval()
        probs = predictions(encoder, head, prefix, pooled, list(range(len(rows))), True, 8).softmax(1).cpu().numpy()
        choices = [EXPERTS[i] for i in probs.argmax(1)]
        result = {"date": date, "epochs": payload["stage_epochs"]}
        for label, idx in (("train", [i for i, r in enumerate(rows) if r["date"] != date]),
                           ("held", [i for i, r in enumerate(rows) if r["date"] == date])):
            result[label] = selection_stats(rows, idx, [choices[i] for i in idx])
            result[label]["oracle"] = metrics([rows[i] for i in idx],
                 [max(EXPERTS, key=lambda m: quality(rows[i], m)) for i in idx])
        with (args.output / f"predictions_without_{date}.csv").open("w", newline="") as stream:
            writer = csv.DictWriter(stream, fieldnames=["image", "date", "selected", *EXPERTS])
            writer.writeheader()
            for i, r in enumerate(rows):
                writer.writerow({"image": r["image"], "date": r["date"], "selected": choices[i],
                                 **dict(zip(EXPERTS, map(float, probs[i])))})
        folds.append(result)
        print(json.dumps(result), flush=True)
        del payload, encoder, head
    with (args.run / "cv_predictions.csv").open() as stream:
        original = {r["image"]: r["selected"] for r in csv.DictReader(stream)}
    mismatches = 0
    for fold in folds:
        with (args.output / f"predictions_without_{fold['date']}.csv").open() as stream:
            mismatches += sum(r["selected"] != original[r["image"]] for r in csv.DictReader(stream) if r["date"] == fold["date"])
    save(args.output / "replay.json", {"kind": args.kind, "folds": folds,
        "held_prediction_mismatches_vs_saved": mismatches,
        "scope": "same trained checkpoint evaluated on its five training dates and one held date; no new training"})


def analyze(args, rows):
    indices = list(range(len(rows)))
    qs = [[quality(r, m) for m in EXPERTS] for r in rows]
    winners = [max(range(3), key=lambda k: q[k]) for q in qs]
    gap = [sorted(q)[-1]-sorted(q)[-2] for q in qs]
    spread = [max(q)-min(q) for q in qs]
    gt_areas = [sum(rows[i]["performance"][EXPERTS[0]]["confusion"][k] for k in ("tp", "fn")) for i in indices]
    matrix = {"views": len(rows), "sources": len({r["source_id"] for r in rows}),
              "top2_gap": quantiles(gap), "ties": sum(g == 0 for g in gap),
              "gap_below_1pp": sum(g < .01 for g in gap),
              "top2_close_but_third_bad": sum(g < .01 and s > .05 for g, s in zip(gap, spread)),
              "zero_foreground_views": sum(a == 0 for a in gt_areas), "by_date": {}}
    for date in sorted({r["date"] for r in rows}):
        idx = [i for i in indices if rows[i]["date"] == date]
        counts = Counter(EXPERTS[winners[i]] for i in idx)
        matrix["by_date"][date] = {"views": len(idx), "sources": len({rows[i]["source_id"] for i in idx}),
                                  "winners": dict(counts), "source_foreground_fraction": quantiles([gt_areas[i]/(896*896) for i in idx])}
    result = {"matrix": matrix, "routers": {}}
    for label, path in (("siglip2", args.siglip), ("mit", args.mit), ("resnet", args.resnet)):
        with path.open() as stream:
            records = {r["image"]: r for r in csv.DictReader(stream)}
        assert set(records) == {r["image"] for r in rows}
        choices = [records[r["image"]]["selected"] for r in rows]
        probs = [[float(records[r["image"]][m]) for m in EXPERTS] for r in rows]
        picked = [EXPERTS.index(m) for m in choices]
        regrets = [max(q)-q[k] for q, k in zip(qs, picked)]
        summary = selection_stats(rows, indices, choices)
        summary.update(severe_errors_top2_gap_below_1pp=sum(g < .01 and e > .05 for g, e in zip(gap, regrets)),
                       confident_above_80pct=sum(max(p) >= .8 for p in probs),
                       confident_severe_errors=sum(max(p) >= .8 and e > .05 for p, e in zip(probs, regrets)))
        summary["gap_bins"] = {}
        for name, lo, hi in (("under_1pp", 0, .01), ("1_to_5pp", .01, .05), ("at_least_5pp", .05, 2)):
            idx = [i for i in indices if lo <= gap[i] < hi]
            summary["gap_bins"][name] = selection_stats(rows, idx, [choices[i] for i in idx])
        # Largest exact deficit contributions relative to globally optimal fg routing.
        from math import isclose
        oracle = [EXPERTS[k] for k in winners]
        while True:
            rho = metrics(rows, oracle)["foreground_iou"]
            def utility(i, m):
                c = rows[i]["performance"][m]["confusion"]
                return c["tp"]-rho*(c["tp"]+c["fp"]+c["fn"])
            nxt = [max(EXPERTS, key=lambda m: utility(i, m)) for i in indices]
            if isclose(metrics(rows, nxt)["foreground_iou"], rho, abs_tol=1e-14):
                oracle = nxt
                break
            oracle = nxt
        deficits = [utility(i, oracle[i])-utility(i, choices[i]) for i in indices]
        assert min(deficits) > -1e-6
        ranked = sorted(indices, key=lambda i: deficits[i], reverse=True)
        union = sum(summary["confusion"][k] for k in ("tp", "fp", "fn"))
        assert abs(sum(deficits)/union-(rho-summary["foreground_iou"])) < 1e-10
        summary["oracle_deficit_concentration"] = {}
        for n in (10, 30, 50, 100):
            corrected = list(choices)
            for i in ranked[:n]:
                corrected[i] = oracle[i]
            summary["oracle_deficit_concentration"][str(n)] = {
                "deficit_fraction": sum(deficits[i] for i in ranked[:n])/sum(deficits),
                "corrected_metrics": metrics(rows, corrected)}
        by_source = defaultdict(float)
        for i, deficit in enumerate(deficits):
            by_source[rows[i]["source_id"]] += deficit
        summary["top10_source_deficit_fraction"] = sum(sorted(by_source.values(), reverse=True)[:10])/sum(deficits)
        summary["worst_cases"] = [{"image": rows[i]["image"], "source": rows[i]["source_id"], "date": rows[i]["date"],
                                    "scene": rows[i]["scene"], "selected": choices[i], "winner": EXPERTS[winners[i]],
                                    "quality": dict(zip(EXPERTS, qs[i])), "gap": gap[i], "regret": regrets[i],
                                    "probabilities": dict(zip(EXPERTS, probs[i])), "global_deficit": deficits[i],
                                    "foreground_fraction": gt_areas[i]/(896*896)} for i in ranked[:30]]
        result["routers"][label] = summary
    save(args.output / "diagnosis.json", result)
    print(json.dumps({"matrix": matrix, "routers": {k: {a: b for a, b in v.items() if a != "worst_cases"} for k, v in result["routers"].items()}}, indent=2), flush=True)


def split_probe(args, rows):
    """Same frozen features and training; change only source-group partition."""
    import torch
    import numpy as np
    from train_curriculum_router import fit
    from train_adapted_router import make_head
    torch.set_num_threads(4)
    cache = torch.load(args.run / "frozen_prefix.pt", map_location="cpu", weights_only=True)
    assert cache["images"] == [r["image"] for r in rows]
    x = cache["pooled"].float().cuda()
    del cache
    q = np.asarray([[quality(r, m) for m in EXPERTS] for r in rows])
    dates = sorted({r["date"] for r in rows})
    n_sources = [len({r["source_id"] for r in rows if r["date"] == d}) for d in dates]
    sources = sorted({r["source_id"] for r in rows})
    random.Random(42).shuffle(sources)
    random_groups, start = {}, 0
    for f, n in enumerate(n_sources):
        random_groups.update({s: f for s in sources[start:start+n]})
        start += n
    result = {"scope": "diagnostic only; same frozen SigLIP features, curriculum, head, and nested protocol; source-group mixed-date split is not unseen-date evaluation", "protocols": {}}
    for name, groups in (("date", [dates.index(r["date"]) for r in rows]),
                         ("mixed_date_source_groups", [random_groups[r["source_id"]] for r in rows])):
        choices = [None] * len(rows)
        folds = []
        for f in range(6):
            inner = (f+1) % 6
            tr = [i for i, g in enumerate(groups) if g not in (f, inner)]
            va = [i for i, g in enumerate(groups) if g == inner]
            refit = [i for i, g in enumerate(groups) if g != f]
            held = [i for i, g in enumerate(groups) if g == f]
            assert not {rows[i]['source_id'] for i in refit} & {rows[i]['source_id'] for i in held}
            _, epochs, _ = fit(x, q, rows, tr, va, head_factory=lambda: make_head(x.shape[1]))
            model, _, _ = fit(x, q, rows, refit, durations=epochs, head_factory=lambda: make_head(x.shape[1]))
            with torch.no_grad():
                pred = model(x[held]).argmax(1).cpu().numpy()
            for i, k in zip(held, pred):
                choices[i] = EXPERTS[k]
            folds.append({"fold": f, "stage_epochs": epochs, "held_views": len(held)})
        result["protocols"][name] = {"metrics": selection_stats(rows, list(range(len(rows))), choices), "folds": folds}
        print(name, result["protocols"][name], flush=True)
    save(args.output / "split_probe.json", result)


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("mode", choices=("analyze", "replay", "split-probe"))
    p.add_argument("--matrix", type=Path, required=True)
    p.add_argument("--output", type=Path, required=True)
    for name in ("siglip", "mit", "resnet", "run", "project"):
        p.add_argument("--"+name, type=Path)
    p.add_argument("--kind")
    args = p.parse_args()
    args.output.mkdir(parents=True, exist_ok=False)
    rows = [json.loads(line) for line in args.matrix.read_text().splitlines() if line.strip()]
    {"analyze": analyze, "replay": replay, "split-probe": split_probe}[args.mode](args, rows)
