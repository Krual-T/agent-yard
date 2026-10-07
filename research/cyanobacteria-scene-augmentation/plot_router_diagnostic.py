#!/usr/bin/env python3
"""Plot the same eval objective and regret across controlled diagnostic branches."""
import argparse
import csv
import json
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--run", type=Path, required=True)
    args = parser.parse_args()
    names = ("frozen", "original_lr", "low_lr")
    fig, axes = plt.subplots(3, 3, figsize=(14, 10), layout="constrained")
    summary, epoch0 = {}, None
    for col, name in enumerate(names):
        root = args.run / name
        protocol = json.loads((root / "protocol.json").read_text())
        if protocol["status"] != "success":
            raise ValueError(f"Unfinished branch {name}")
        history = json.loads((root / "diagnostics.json").read_text())
        with (root / "epochs/epoch-000/validation.csv").open() as f:
            initial = list(csv.DictReader(f))
        if epoch0 is None:
            epoch0 = initial
        elif initial != epoch0:
            raise ValueError("Branch epoch0 predictions differ")
        with (root / "predictions.csv").open() as a, (root / "validation-rgb/predictions.csv").open() as b:
            cached, rgb = list(csv.DictReader(a)), list(csv.DictReader(b))
        if [(r["image"], r["selected"]) for r in cached] != [(r["image"], r["selected"]) for r in rgb]:
            raise ValueError(f"Selected checkpoint RGB predictions differ: {name}")
        epochs = [e["epoch"] for e in history]
        selected = protocol["stage_epochs"][1]
        for split, label, style in (("train_diagnostic", "Full augmented train", "--"), ("validation", "Validation", "-")):
            axes[0, col].plot(epochs, [e[split]["objective_loss"] for e in history], style, label=label)
            axes[1, col].plot(epochs, [e[split]["mean_regret_pp"] for e in history], style, label=label)
        axes[2, col].plot(epochs, [100 * e["validation"]["foreground_iou"] for e in history], "o-", label="Validation fgIoU")
        axes[2, col].axhline(77.913451, color="gray", linestyle=":", label="Pooled")
        axes[0, col].set_title(name)
        for row, ylabel in enumerate(("Same eval pairwise loss", "Mean missed IoU (pp)", "Foreground IoU (%)")):
            ax = axes[row, col]
            ax.axvline(selected, color="green", linestyle="--", alpha=.6)
            ax.set(xlabel="Stage-two epoch", ylabel=ylabel)
            ax.grid(alpha=.2)
            ax.legend(fontsize=8)
        best = next(e for e in history if e["epoch"] == selected)
        summary[name] = {"selected_epoch": selected, "validation": best["validation"],
                         "train_diagnostic": best["train_diagnostic"], "last": history[-1]["validation"]}
    fig.suptitle("Frozen vs original/low tail learning rate: same start, same 12 epochs")
    fig.savefig(args.run / "diagnostic_curves.png", dpi=160)
    (args.run / "comparison.json").write_text(json.dumps(summary, indent=2, allow_nan=False) + "\n")
    print("DIAGNOSTIC_COMPARISON_COMPLETE", flush=True)


if __name__ == "__main__":
    main()
