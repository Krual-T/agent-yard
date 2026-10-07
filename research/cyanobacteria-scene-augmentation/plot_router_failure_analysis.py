#!/usr/bin/env python3
"""Plot fixed-checkpoint objective mismatch and exact global gap attribution."""
import argparse
import json
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--analysis", required=True, type=Path)
    parser.add_argument("--output", required=True, type=Path)
    args = parser.parse_args()
    results = json.loads(args.analysis.read_text())["splits"]
    fig, axes = plt.subplots(1, 3, figsize=(15, 4.8), layout="constrained")
    x = np.arange(2)
    for offset, key, label, color in [(-.25,"actual","Actual router","#2878a0"),
                                     (0,"per_image_fg_oracle_best_ties","Per-image best + optimal ties","#f2ad43"),
                                     (.25,"global_fg_oracle","Global IoU best","#389774")]:
        bars = axes[0].bar(x+offset,[results[s][key]["foreground_iou"]*100 for s in ("validation","test")],.24,label=label,color=color)
        axes[0].bar_label(bars, fmt="%.2f", fontsize=9)
    axes[0].set(xticks=x,xticklabels=["Validation","Test"],ylim=(72,84),ylabel="Global foreground IoU (%)",title="Perfect per-image choice is a different target")
    axes[0].legend(fontsize=8,loc="upper left")
    bins=("empty","0-1%","1-10%","10-50%","50-100%")
    values=[results["test"]["by_foreground_coverage"][k]["global_gap_contribution_pp"] for k in bins]
    bars=axes[1].bar(bins,values,color=["#afc6cf","#afc6cf","#c96344","#afc6cf","#afc6cf"])
    axes[1].bar_label(bars,fmt="%.2f")
    axes[1].set(ylabel="Contribution to 5.24 pp test gap",xlabel="Ground-truth bloom coverage",title="Sparse-bloom images account for half the gap",ylim=(0,3.2))
    scenes=("dark_shadow","low_contrast","glare_wave")
    bars=axes[2].bar(["Dark","Low contrast","Glare"],[results["test"]["by_scene"][s]["global_gap_contribution_pp"] for s in scenes],color="#2878a0")
    axes[2].bar_label(bars,fmt="%.2f")
    axes[2].set(ylabel="Contribution to 5.24 pp test gap",title="Dark and low contrast both need attention",ylim=(0,3.2))
    for ax in axes:
        ax.grid(axis="y",alpha=.15)
        ax.set_axisbelow(True)
    fig.suptitle("Low-LR router failure analysis | fixed experts, augmented images only")
    fig.savefig(args.output,dpi=170)


if __name__ == "__main__":
    main()
