#!/usr/bin/env python3
"""Measure expert redundancy from the completed V1 validation predictions."""
import argparse
import itertools
import json
import statistics
from pathlib import Path

from analyze_epoch_complementarity import global_foreground_oracle, metrics, totals
from summarize_experts import COUNTS, read_csv
from train_matched_scenes import MODELS


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input-dir", type=Path, required=True)
    parser.add_argument("--output-dir", type=Path, required=True)
    args = parser.parse_args()
    rows = {m: {n: {k: int(r[k]) for k in COUNTS}
                for n, r in read_csv(args.input_dir / f"{m}.csv", ("image", *COUNTS)).items()} for m in MODELS}
    names = sorted(rows["pooled"])
    if len(names) != 1674 or any(set(r) != set(names) for r in rows.values()):
        raise ValueError("Require the same 1674 augmented validation images")
    scores = {m: [metrics(rows[m][n])["foreground_iou"] for n in names] for m in MODELS}
    pools = {}
    for size in (2, 3, 4):
        for candidates in itertools.combinations(MODELS, size):
            selected, _ = global_foreground_oracle(rows, names, candidates)
            pools["+".join(candidates)] = metrics(totals(rows, selected))
    correlations = {}
    for a, b in itertools.combinations(MODELS[1:], 2):
        gain_a = [x - p for x, p in zip(scores[a], scores["pooled"])]
        gain_b = [x - p for x, p in zip(scores[b], scores["pooled"])]
        correlations[f"{a}+{b}"] = {
            "per_image_foreground_iou_correlation": statistics.correlation(scores[a], scores[b]),
            "gain_vs_pooled_correlation": statistics.correlation(gain_a, gain_b),
            "mean_absolute_foreground_iou_difference": statistics.mean(abs(x-y) for x, y in zip(scores[a], scores[b])),
        }
    ablations = {}
    for pool_name, candidates in (("three_experts", MODELS[1:]), ("four_models", MODELS)):
        full = pools["+".join(candidates)]["foreground_iou"]
        ablations[pool_name] = {m: full - pools["+".join(c for c in candidates if c != m)]["foreground_iou"]
                                for m in candidates}
    output = {"source": "v1-epoch-scenes-20261003/evals/*/per_image_metrics.csv", "image_count": len(names),
              "objective": "global foreground IoU oracle; background and mIoU evaluate the same selection",
              "caution": "Validation-only oracle ablation, not actual routing performance or pixel-mask agreement. No independent-seed controls.",
              "pools": pools, "removal_foreground_iou_drop": ablations, "score_correlations": correlations}
    labels = {"pooled": "混合", "dark_shadow": "暗光", "low_contrast": "低对比", "glare_wave": "反光"}
    lines = ["# 专家池删除对照", "", "沿用1674张增强validation上的固定预测，分别求每个候选池的全局前景IoU最优逐图路由。",
             "背景IoU、mIoU是同一选择对应的结果，并非分别优化的上界。删除损失不是实际路由收益；它还可能包含训练随机性和checkpoint差异，不能单独归因于场景增强。", ""]
    for title, candidates in (("仅三专家", MODELS[1:]), ("混合加三专家", MODELS)):
        lines += [f"## {title}", "", "| 候选池 | 前景 IoU | 背景 IoU | mIoU |", "| --- | ---: | ---: | ---: |"]
        for subset in (candidates, *(tuple(c for c in candidates if c != m) for m in candidates)):
            v = pools["+".join(subset)]
            lines.append("| " + "＋".join(labels[c] for c in subset) + f" | {v['foreground_iou']*100:.2f}% | {v['background_iou']*100:.2f}% | {v['miou']*100:.2f}% |")
        lines.append("")
    lines += ["## 逐图得分相关性", "", "| 专家对 | 前景IoU相关性 | 相对混合的收益相关性 |", "| --- | ---: | ---: |"]
    for pair, v in correlations.items():
        lines.append(f"| {pair} | {v['per_image_foreground_iou_correlation']:.3f} | {v['gain_vs_pooled_correlation']:.3f} |")
    lines += ["", "原始IoU相关性受图片共同难度影响；收益相关性扣除每张图混合模型的IoU，但仍不等同于像素错误位置重叠。", "",
              "暗光与低对比的原始得分相关性略高，但相对混合的收益相关性并非最高；仅凭得分相关性不足以确认两专家冗余。"]
    args.output_dir.mkdir(parents=True, exist_ok=True)
    (args.output_dir / "pool_ablation.json").write_text(json.dumps(output, ensure_ascii=False, indent=2) + "\n")
    (args.output_dir / "pool_ablation.md").write_text("\n".join(lines).rstrip() + "\n")
    print("\n".join(lines))


if __name__ == "__main__":
    main()
