#!/usr/bin/env python3
"""Evaluate whole-image routing oracles from existing V1 validation predictions."""
import argparse
import json
from collections import Counter
from pathlib import Path

from summarize_experts import COUNTS, foreground_metrics, ratio, read_csv
from train_matched_scenes import MODELS, group_name


def metrics(counts):
    result = foreground_metrics(counts)
    result["background_iou"] = ratio(counts["tn"], counts["tn"] + counts["fp"] + counts["fn"])
    result["miou"] = (result["foreground_iou"] + result["background_iou"]) / 2
    return result


def totals(rows, selected):
    return {k: sum(rows[m][name][k] for name, m in selected.items()) for k in COUNTS}


def global_foreground_oracle(rows, names, candidates):
    """Maximize sum(TP)/sum(TP+FP+FN) with exact integer ratio iteration.

    At ratio N/D, maximize sum(TP*D - union*N) independently per image.
    A zero maximum residual proves global optimality over whole-image choices.
    This objective is not the mean of per-image IoUs or the global two-class mIoU.
    """
    selected = dict.fromkeys(names, candidates[0])
    current = totals(rows, selected)
    numerator, denominator = current["tp"], current["tp"] + current["fp"] + current["fn"]
    if denominator == 0:
        raise ValueError("Global foreground oracle requires a positive union")
    iterations = 0
    while True:
        selected = {
            name: max(candidates, key=lambda m: rows[m][name]["tp"] * denominator
                      - sum(rows[m][name][k] for k in ("tp", "fp", "fn")) * numerator)
            for name in names
        }
        current = totals(rows, selected)
        new_n = current["tp"]
        new_d = sum(current[k] for k in ("tp", "fp", "fn"))
        residual = new_n * denominator - numerator * new_d
        iterations += 1
        if residual == 0:
            return selected, iterations
        if residual < 0:
            raise AssertionError("Oracle ratio must not decrease")
        numerator, denominator = new_n, new_d


def summarize(rows, per_image, selected):
    global_counts = totals(rows, selected)
    return {
        "global": metrics(global_counts), "confusion": global_counts,
        "per_image_mean": {k: sum(per_image[m][n][k] for n, m in selected.items()) / len(selected)
                           for k in ("foreground_iou", "background_iou", "miou")},
        "selection_counts": dict(Counter(selected.values())),
        "selection_by_scene": {s: dict(Counter(m for n, m in selected.items() if group_name(n).rsplit("_", 1)[0] == s))
                               for s in MODELS[1:]},
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input-dir", type=Path, required=True, help="pooled.csv and three named expert CSVs")
    parser.add_argument("--output-dir", type=Path, required=True)
    parser.add_argument("--source", default="v1-epoch-scenes-20261003/evals/*/per_image_metrics.csv")
    args = parser.parse_args()
    rows = {}
    for model in MODELS:
        raw = read_csv(args.input_dir / f"{model}.csv", ("image", *COUNTS))
        rows[model] = {n: {k: int(r[k]) for k in COUNTS} for n, r in raw.items()}
    names = sorted(rows["pooled"])
    if len(names) != 1674 or any(set(r) != set(names) for r in rows.values()):
        raise ValueError("Expected the same 1674 augmented validation views for all models")
    for name in names:
        truth = {(r[name]["tp"] + r[name]["fn"], r[name]["tn"] + r[name]["fp"]) for r in rows.values()}
        if len(truth) != 1:
            raise ValueError(f"Different ground-truth counts: {name}")
    scenes = {n: group_name(n).rsplit("_", 1)[0] for n in names}
    if Counter(scenes.values()) != {s: 558 for s in MODELS[1:]}:
        raise ValueError("Require three equally sized augmented scene subsets")
    per_image = {m: {n: metrics(r) for n, r in rs.items()} for m, rs in rows.items()}
    selections = {"pooled": dict.fromkeys(names, "pooled"), "same_scene_experts": scenes,
                  "pooled_except_glare": {n: "glare_wave" if scenes[n] == "glare_wave" else "pooled" for n in names}}
    iterations = {}
    for pool_name, candidates in (("three_experts", MODELS[1:]), ("four_models", MODELS)):
        for metric in ("foreground_iou", "miou"):
            selections[f"{pool_name}_image_{metric}_oracle"] = {
                n: max(candidates, key=lambda m: per_image[m][n][metric]) for n in names}
        key = f"{pool_name}_global_foreground_oracle"
        selections[key], iterations[key] = global_foreground_oracle(rows, names, candidates)
    results = {k: summarize(rows, per_image, selected) for k, selected in selections.items()}
    wins = {m: sum(per_image[m][n]["foreground_iou"] > per_image["pooled"][n]["foreground_iou"] + 1e-12
                   for n in names) for m in MODELS[1:]}
    wins["any_expert"] = sum(any(per_image[m][n]["foreground_iou"] > per_image["pooled"][n]["foreground_iou"] + 1e-12
                                 for m in MODELS[1:]) for n in names)
    output = {"image_count": len(names), "source": args.source,
              "scope": "augmented validation only; select one whole model prediction per image, no pixel fusion",
              "warning": "Oracles use ground truth. Global foreground-optimal selection does not claim global mIoU optimality. Per-image means are separate objectives.",
              "tie_break": "candidate order: pooled first when available, then dark/low/glare",
              "global_oracle_iterations": iterations, "expert_image_wins_over_pooled": wins, "results": results}
    lines = ["# V1 纯增强混合验证集：专家互补与理想路由", "",
             "仅使用本轮既有预测的1674张增强validation，每场景558张；不重训、不推理test。",
             "每张图选择一个完整模型输出，不做像素级拼接。所有oracle都使用真值，是当前固定候选模型池在此验证集上的理想选择，实际路由尚未训练。", "",
             "## 与既有报告一致的全局像素指标", "",
             "全局前景oracle直接最大化汇总TP/汇总(TP+FP+FN)，以整数比值迭代求解；零残差证明该候选池的全局前景IoU最优。",
             "背景IoU及mIoU由同一次选择计算，不声称mIoU也被最大化。场景路由使用已知增强场景标签，不是部署时的实际路由。", "",
             "| 策略 | 前景 IoU | 背景 IoU | mIoU |", "| --- | ---: | ---: | ---: |"]
    labels = (("pooled", "混合通用模型"), ("same_scene_experts", "按场景选同名专家"),
              ("pooled_except_glare", "反光用反光专家，其余用混合"),
              ("three_experts_global_foreground_oracle", "仅三专家：全局前景最优oracle"),
              ("four_models_global_foreground_oracle", "混合＋三专家：全局前景最优oracle"))
    for key, label in labels:
        v = results[key]["global"]
        lines.append(f"| {label} | {v['foreground_iou']*100:.2f}% | {v['background_iou']*100:.2f}% | {v['miou']*100:.2f}% |")
    lines += ["", "## 逐图平均指标（不能与上表数值混比）", "",
              "下面前景列逐图选前景IoU最佳，mIoU列另行逐图选mIoU最佳；两列各自为对应均值的上界，可能选中不同模型。", "",
              "| 候选池 | 逐图前景 IoU 均值上限 | 逐图 mIoU 均值上限 |", "| --- | ---: | ---: |"]
    for pool, label in (("pooled", "混合固定模型"), ("three_experts", "仅三专家"), ("four_models", "混合＋三专家")):
        fg_key = "pooled" if pool == "pooled" else f"{pool}_image_foreground_iou_oracle"
        miou_key = "pooled" if pool == "pooled" else f"{pool}_image_miou_oracle"
        lines.append(f"| {label} | {results[fg_key]['per_image_mean']['foreground_iou']*100:.2f}% | {results[miou_key]['per_image_mean']['miou']*100:.2f}% |")
    lines += ["", "## 逐图互补证据", "", f"以逐图前景IoU严格超过混合为准，至少一个专家胜出的图数：{wins['any_expert']}/{len(names)}。", ""]
    for model in MODELS[1:]:
        lines.append(f"- {model}：{wins[model]}张；各专家胜出集合可重叠。")
    args.output_dir.mkdir(parents=True, exist_ok=True)
    (args.output_dir / "complementarity.json").write_text(json.dumps(output, ensure_ascii=False, indent=2) + "\n")
    (args.output_dir / "complementarity.md").write_text("\n".join(lines).rstrip() + "\n")
    print("\n".join(lines))


if __name__ == "__main__":
    main()
