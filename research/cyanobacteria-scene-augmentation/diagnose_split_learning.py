#!/usr/bin/env python3
"""Describe saved train/validation routing and plot existing histories; never fit/test."""
import argparse
import csv
import json
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np

EXPERTS = ("dark_shadow", "low_contrast", "glare_wave")
MODELS = {"previous": "router-split-20261007/router",
          "pairwise": "router-cost-curriculum-20261007/pairwise/router",
          "cost_ce": "router-cost-curriculum-20261007/cost_ce/router"}


def read_json(path):
    return json.loads(path.read_text())


def describe(rows, probability, selected, normalizer, objective):
    q = np.array([[r["performance"][e]["foreground_iou"] for e in EXPERTS] for r in rows])
    chosen = np.array([EXPERTS.index(e) for e in selected])
    regret = q.max(1) - q[np.arange(len(rows)), chosen]
    lp = np.log(np.maximum(probability, 1e-30))
    if objective == "pairwise":
        gap = q[:, [0, 0, 1]] - q[:, [1, 2, 2]]
        loss = (abs(gap) * np.logaddexp(0, -np.sign(gap) * (lp[:, [0, 0, 1]] - lp[:, [1, 2, 2]]))).sum(1)
    else:
        loss = -((q - q.min(1, keepdims=True)) * lp).sum(1)
    scenes = np.array([EXPERTS.index(r["scene"]) for r in rows])
    # Ties are treated as correct at the maximum; no arbitrary argmax winner penalty.
    winners = q.max(1)
    def group(indices):
        values = regret[indices]
        conf = {k: sum(rows[i]["performance"][selected[i]]["confusion"][k] for i in indices)
                for k in ("tn", "fp", "fn", "tp")}
        tn, fp, fn, tp = (conf[k] for k in ("tn", "fp", "fn", "tp"))
        return {"views": len(indices), "regret_pp": float(values.mean() * 100),
                "regret_over_5pp": int((values > .05).sum()),
                "fg_iou": tp / (tp + fp + fn) if tp + fp + fn else 0.,
                "bg_iou": tn / (tn + fp + fn) if tn + fp + fn else 0.,
                "foreground_pixels": tp + fn, "background_pixels": tn + fp}
    result = group(list(range(len(rows))))
    nonempty = np.array([r["performance"][EXPERTS[0]]["confusion"]["tp"] +
                         r["performance"][EXPERTS[0]]["confusion"]["fn"] > 0 for r in rows])
    empty_indices = np.flatnonzero(~nonempty)
    excess_fp = sum(rows[i]["performance"][selected[i]]["confusion"]["fp"] -
                    min(rows[i]["performance"][e]["confusion"]["fp"] for e in EXPERTS)
                    for i in empty_indices)
    total_tp = sum(r["performance"][e]["confusion"]["tp"] for r, e in zip(rows, selected))
    total_union = sum(sum(r["performance"][e]["confusion"][k] for k in ("tp", "fp", "fn"))
                      for r, e in zip(rows, selected))
    result["empty_foreground"] = {"views": int((~nonempty).sum()),
        "expert_fp_differ_views": sum(len({rows[i]["performance"][e]["confusion"]["fp"] for e in EXPERTS}) > 1 for i in empty_indices),
        "selected_excess_fp_over_best": int(excess_fp),
        "fg_iou_if_only_empty_images_fixed": total_tp / (total_union - excess_fp)}
    result["own_scene_best_nonempty_fraction"] = float((q[np.arange(len(q)), scenes][nonempty] >= winners[nonempty] - 1e-12).mean())
    result.update(objective_mean=float(loss.mean() / normalizer),
                  near_tie_top2_fraction=float((np.sort(q, axis=1)[:, -1] - np.sort(q, axis=1)[:, -2] < .01).mean()),
                  mean_quality_range_pp=float(np.ptp(q, axis=1).mean() * 100),
                  own_scene_is_best_fraction=float((q[np.arange(len(q)), scenes] >= winners - 1e-12).mean()),
                  route_matches_scene_fraction=float((chosen == scenes).mean()),
                  chosen_is_best_fraction=float((regret <= 1e-12).mean()),
                  loss_probability_floor_count=int((probability < 1e-30).sum()),
                  expert_mean_fg={e: float(q[:, i].mean()) for i, e in enumerate(EXPERTS)})
    for field in ("scene", "date", "level"):
        result["by_" + field] = {v: group([i for i, r in enumerate(rows) if r[field] == v])
                                 for v in sorted({r[field] for r in rows})}
    # Concrete validation error audit input, one entry per source to avoid nine near-duplicates.
    seen, examples = set(), []
    for i in np.argsort(-regret, kind="stable"):
        row = rows[i]
        if row["source_id"] in seen:
            continue
        seen.add(row["source_id"])
        examples.append({k: row[k] for k in ("image", "source_id", "date", "scene", "level")} |
                        {"quality": dict(zip(EXPERTS, map(float, q[i]))), "selected": selected[i],
                         "regret_pp": float(regret[i] * 100)})
        if len(examples) == 12:
            break
    result["largest_errors_unique_sources"] = examples
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--project", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=False)
    experiments = args.project / "experiments"
    rows = {s: [json.loads(line) for line in (experiments / f"router-split-20261007/{s}-matrix/performance_matrix.jsonl").read_text().splitlines()]
            for s in ("train", "validation")}
    q = np.array([[r["performance"][e]["foreground_iou"] for e in EXPERTS] for r in rows["train"]])
    scales = {"pairwise": np.abs(q[:, [0, 0, 1]] - q[:, [1, 2, 2]]).sum(1).mean(),
              "cost_ce": (q - q.min(1, keepdims=True)).sum(1).mean()}
    results = {"scope": "Saved selected checkpoints, train and validation only; no retraining. "
                       "Costs reconstructed from saved softmax; stage2 train normalizer for both splits. "
                       "Training scores are in-sample for experts. Curves are online train loss, not same-checkpoint eval loss.",
               "models": {}}
    fig, axes = plt.subplots(2, 3, figsize=(13, 7), sharex="col", layout="constrained")
    titles = {"previous": "Previous: scene init + old curriculum", "pairwise": "Official init + range + pairwise",
              "cost_ce": "Official init + range + cost CE"}
    for col, (name, directory) in enumerate(MODELS.items()):
        run = experiments / directory
        history = read_json(run / "history.json")
        second = history["stages"][1]
        entries = second["epochs"]
        xs = [e["epoch"] for e in entries]
        losses = [e["train_loss"] for e in entries if e["epoch"] > 0]
        fg = [100 * e["validation"]["foreground_iou"] for e in entries]
        axes[0, col].plot(xs[1:], losses, "o-", color="#3777ac", markersize=4)
        axes[0, col].set(title=titles[name], ylabel="Train routing loss (within-run scale)")
        axes[1, col].plot(xs, fg, "o-", color="#c26322", markersize=4)
        axes[1, col].axhline(77.913451, color="#777777", linestyle=":", label="Pooled validation")
        axes[1, col].set(xlabel="Fine-tuning epoch (0 = inherited head)", ylabel="Validation foreground IoU (%)", ylim=(75.5, 78.15))
        for ax in axes[:, col]:
            ax.axvline(second["selected_epoch"], color="#318453", linestyle="--", label="Selected epoch")
            ax.grid(alpha=.2)
        axes[1, col].legend(fontsize=8, loc="lower left")
        summary = {"selected_epochs": [s["selected_epoch"] for s in history["stages"]],
                   "completed_epochs": [max(e["epoch"] for e in s["epochs"]) for s in history["stages"]],
                   "last_stage2_lr_fraction": float(.1 + .9 * (1 + np.cos(np.pi * (xs[-1] - 1) / 35)) / 2),
                   "stage2_first_loss": losses[0], "stage2_last_loss": losses[-1],
                   "stage2_first_fg": fg[0], "stage2_best_fg": max(fg), "stage2_last_fg": fg[-1]}
        objective = "cost_ce" if name == "cost_ce" else "pairwise"
        for split in ("train", "validation"):
            path = run / ("train-diagnostic/predictions.csv" if split == "train" else "predictions.csv")
            with path.open() as f:
                saved = list(csv.DictReader(f))
            indexed = {r["image"]: r for r in saved}
            assert len(indexed) == len(saved) == len(rows[split])
            ordered = [indexed[r["image"]] for r in rows[split]]
            probabilities = np.array([[float(r[e]) for e in EXPERTS] for r in ordered])
            chosen = [r["selected"] for r in ordered]
            assert [EXPERTS[i] for i in probabilities.argmax(1)] == chosen
            summary[split] = describe(rows[split], probabilities, chosen, scales[objective], objective)
        results["models"][name] = summary
    fig.suptitle("Training keeps improving; validation gains saturate early", fontsize=15)
    fig.savefig(args.output / "learning_curves.png", dpi=160)
    plt.close(fig)
    fig, axes = plt.subplots(1, 2, figsize=(11, 4), layout="constrained")
    x = np.arange(3)
    for split, offset, color in (("train", -.18, "#3777ac"), ("validation", .18, "#c26322")):
        values = [results["models"][n][split]["regret_pp"] for n in MODELS]
        bars = axes[0].bar(x + offset, values, .36, label=split, color=color)
        axes[0].bar_label(bars, fmt="%.2f")
    axes[0].set(xticks=x, xticklabels=list(MODELS), ylabel="Mean per-image missed IoU (pp)", title="Selected checkpoints: train / validation gap")
    axes[0].legend()
    matrix = np.array([[results["models"][n]["validation"]["by_scene"][s]["regret_pp"] for s in EXPERTS] for n in MODELS])
    im = axes[1].imshow(matrix, cmap="YlOrRd", vmin=0)
    for i in range(3):
        for j in range(3):
            axes[1].text(j, i, f"{matrix[i,j]:.2f}", ha="center", va="center")
    axes[1].set(xticks=x, xticklabels=["Dark", "Low contrast", "Glare"], yticks=x, yticklabels=list(MODELS), title="Validation mean missed IoU (pp)")
    fig.colorbar(im, ax=axes[1])
    fig.savefig(args.output / "routing_gap.png", dpi=160)
    (args.output / "diagnosis.json").write_text(json.dumps(results, indent=2, allow_nan=False) + "\n")
    print(json.dumps({n: {k: v for k, v in d.items() if k not in ("train", "validation")} |
                     {s: {k: d[s][k] for k in ("objective_mean", "regret_pp", "regret_over_5pp", "own_scene_is_best_fraction", "route_matches_scene_fraction", "chosen_is_best_fraction", "loss_probability_floor_count")} for s in ("train", "validation")}
                     for n, d in results["models"].items()}), flush=True)


if __name__ == "__main__":
    main()
