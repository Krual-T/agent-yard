#!/usr/bin/env python3
"""Summarize the common augmented validation after V1 scene retraining."""
import argparse
import json
from pathlib import Path

from summarize_experts import COUNTS, foreground_metrics, ratio, read_csv
from train_matched_scenes import MODELS


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--experiment", type=Path, required=True)
    args = parser.parse_args()
    root = args.experiment
    protocol = json.loads((root / "protocol.json").read_text())
    samples = [json.loads(line) for line in (root / "validation_samples.jsonl").read_text().splitlines()]
    metadata = {r["image"]: r for r in samples}
    evaluations = {}
    for model in MODELS:
        folder = root / "evals" / model
        manifest = json.loads((folder / "eval_manifest.json").read_text())
        if manifest["status"] != "success":
            raise ValueError(f"Evaluation incomplete: {model}")
        rows = read_csv(folder / "per_image_metrics.csv", ("image", *COUNTS))
        if set(rows) != set(metadata):
            raise ValueError(f"Validation names differ: {model}")
        evaluations[model] = {name: {k: int(row[k]) for k in COUNTS} for name, row in rows.items()}
    for name in metadata:
        base = evaluations["pooled"][name]
        for model in MODELS:
            counts = evaluations[model][name]
            if (counts["tp"] + counts["fn"], counts["tn"] + counts["fp"]) != (base["tp"] + base["fn"], base["tn"] + base["fp"]):
                raise ValueError(f"Ground truth differs: {model}/{name}")
    groups = {}
    for scene in (*MODELS[1:], "all"):
        names = [r["image"] for r in samples if scene == "all" or r["scene"] == scene]
        scores = {m: [foreground_metrics(evaluations[m][n])["foreground_iou"] for n in names] for m in MODELS}
        stats = {}
        for model in MODELS:
            counts = {k: sum(evaluations[model][n][k] for n in names) for k in COUNTS}
            stats[model] = {**foreground_metrics(counts), "per_image_iou_mean": sum(scores[model]) / len(names)}
            stats[model]["background_iou"] = ratio(counts["tn"], counts["tn"] + counts["fp"] + counts["fn"])
            stats[model]["miou"] = (stats[model]["foreground_iou"] + stats[model]["background_iou"]) / 2
        groups[scene] = {"image_count": len(names), "models": stats,
                         "oracle_mean": sum(max(scores[m][i] for m in MODELS) for i in range(len(names))) / len(names)}
    lines = ["# V1 四模型增强 validation 比较", "",
             protocol.get("training_description", "四模型同一初始化、原图采样比例、最大训练步数、学习率计划、验证间隔及早停耐心。实际停止步数可不同。"),
             "专家按对应增强 validation 选模，混合按三场景联合选模；此处统一在1674张增强 validation交叉比较。",
             "本表属于选模使用的validation结果，不是独立测试成绩；此次未重新评测test。", "",
             "各指标由对应集合的全局像素混淆计数计算；mIoU为前景与背景IoU的算术平均，不是逐图IoU平均。", ""]
    titles = protocol.get("scene_titles", {"dark_shadow": "暗光/阴影", "low_contrast": "低对比", "glare_wave": "反光/波纹"})
    header = "| 模型 | " + " | ".join(titles[s] for s in MODELS[1:]) + " | 增强整体 |"
    for metric, label in (("foreground_iou", "前景 IoU"), ("background_iou", "背景 IoU"), ("miou", "mIoU（前景＋背景）")):
        lines.extend([f"## {label}", "", header, "| --- | ---: | ---: | ---: | ---: |"])
        for model in MODELS:
            values = [groups[s]["models"][model][metric] * 100 for s in (*MODELS[1:], "all")]
            lines.append("| " + model + " | " + " | ".join(f"{v:.2f}%" for v in values) + " |")
        lines.append("")
    output = root / "comparison"
    output.mkdir(exist_ok=False)
    (output / "summary.json").write_text(json.dumps(groups, ensure_ascii=False, indent=2) + "\n")
    (output / "report.md").write_text("\n".join(lines) + "\n")
    print("\n".join(lines))


if __name__ == "__main__":
    main()
