#!/usr/bin/env python3
"""Evaluate frozen models and summarize the V1 held-out model-by-scene matrix."""
import argparse
import csv
import json
import subprocess
import sys
from datetime import datetime, timezone
from pathlib import Path

from summarize_experts import COUNTS, foreground_metrics, read_csv

MODELS = ("pooled", "dark_shadow", "low_contrast", "glare_wave")
SCENES = ("original", "dark_shadow", "low_contrast", "glare_wave")


def evaluate(args, manifest):
    for name in args.models:
        frozen = manifest["checkpoints"][name]
        checkpoint = Path(frozen["path"])
        run = json.loads((checkpoint.parent / "run_manifest.json").read_text())
        if (run["status"], run["best_epoch"], run["end_time"]) != ("success", frozen["best_epoch"], frozen["training_end"]):
            raise ValueError(f"Frozen training identity changed: {name}")
        print(f"Evaluating {name}: 186 validation + 193 test sources, 10 views each", flush=True)
        subprocess.run([
            sys.executable, "-B", "-u", str(args.project / "scripts/evaluate_segmentation.py"),
            "--dataset-root", str(args.data), "--image-dir", "images", "--mask-dir", "masks",
            "--checkpoint", str(checkpoint), "--eval-list", str(args.data / "splits/all.txt"),
            "--output-dir", str(args.output / name), "--batch-size", "2", "--workers", "6",
            "--device", "cuda", "--split-role", "exploratory", "--checkpoint-role", f"frozen {name} best",
            "--evaluation-role", "fixed V1 validation/test scene transformations; separated in matrix report",
            "--scientific-note", "Derived-image names differ from original training manifest, so stock evaluator uses exploratory mode. "
            "Source split/date isolation and checkpoint training identities verified by build_scene_evaluation; "
            "validation and test reported separately. Same frozen recipes and weights, no reselection."
        ], check=True)


def summarize(args, manifest):
    samples = [json.loads(line) for line in (args.data / "samples.jsonl").read_text().splitlines()]
    index = {r["image"]: r for r in samples}
    evaluations = {}
    for model in MODELS:
        folder = args.output / model
        run = json.loads((folder / "eval_manifest.json").read_text())
        if run["status"] != "success":
            raise ValueError(f"Unfinished evaluation: {model}")
        rows = read_csv(folder / "per_image_metrics.csv", ("image", *COUNTS))
        if set(rows) != set(index):
            raise ValueError(f"Incomplete evaluation: {model}")
        evaluations[model] = {n: {k: int(r[k]) for k in COUNTS} for n, r in rows.items()}
    for name in index:
        ref = evaluations["pooled"][name]
        for model in MODELS:
            counts = evaluations[model][name]
            if (counts["tp"] + counts["fn"], counts["tn"] + counts["fp"]) != (ref["tp"] + ref["fn"], ref["tn"] + ref["fp"]):
                raise ValueError(f"Ground-truth pixel disagreement: {model}/{name}")
    results = []
    for split in ("validation", "test"):
        for scene in (*SCENES, "all"):
            levels = ("all",) if scene in ("original", "all") else ("all", "weak", "medium", "strong")
            for level in levels:
                names = [r["image"] for r in samples if r["source_split"] == split
                         and (scene == "all" or r["scene"] == scene)
                         and (level == "all" or r["level"] == level)]
                for model in MODELS:
                    totals = {k: sum(evaluations[model][n][k] for n in names) for k in COUNTS}
                    empty = [n for n in names if evaluations[model][n]["tp"] + evaluations[model][n]["fn"] == 0]
                    empty_fp = sum(evaluations[model][n]["fp"] for n in empty)
                    empty_bg = sum(evaluations[model][n]["tn"] + evaluations[model][n]["fp"] for n in empty)
                    scores = [foreground_metrics(evaluations[model][n])["foreground_iou"] for n in names]
                    results.append({"split": split, "scene": scene, "level": level, "model": model,
                                    "image_count": len(names), "source_count": len({index[n]["source_image"] for n in names}),
                                    **totals, **foreground_metrics(totals),
                                    "per_image_iou_mean": sum(scores) / len(scores), "empty_view_count": len(empty),
                                    "empty_background_false_positive_rate": empty_fp / empty_bg if empty_bg else None})
    reference = {(r["split"], r["scene"], r["level"]): r for r in results if r["model"] == "pooled"}
    for row in results:
        base = reference[row["split"], row["scene"], row["level"]]
        row["iou_delta_vs_pooled"] = row["foreground_iou"] - base["foreground_iou"]
    report = ["# V1 固定场景评测", "",
              "比较混合通用模型与三专家既有 best 权重；不重新训练、不按本次结果重选权重。",
              "每个原图生成三场景各三档；validation 186 个来源/1860 个视图，test 193 个来源/1930 个视图。",
              "表格为汇总混淆计数后的前景 IoU（%）；各场景列含弱、中、强三档，不混入原图。",
              "整体含原图 10%、每种增强 30%。增强视图不是新增独立采集样本。",
              "原图沿用原评测中心裁剪；增强先按训练配方缩放至最长边1996、JPEG95，再走相同评测变换。",
              "结论针对固定合成场景；训练与评测使用相同增强配方，不等于真实天气场景泛化。",
              "本次已打开 test，后续按结果调参不能继续称其为未见测试集。", ""]
    labels = {"pooled": "混合通用模型", "dark_shadow": "暗光专家", "low_contrast": "低对比专家", "glare_wave": "反光专家"}
    for split in ("validation", "test"):
        report += [f"## {split}", "", "| 模型 | 原图 | 暗光/阴影 | 低对比 | 反光/波纹 | 整体 |",
                   "| --- | ---: | ---: | ---: | ---: | ---: |"]
        for model in MODELS:
            values = [next(r["foreground_iou"] for r in results if r["split"] == split and r["scene"] == scene and r["level"] == "all" and r["model"] == model) for scene in (*SCENES, "all")]
            report.append("| " + labels[model] + " | " + " | ".join(f"{v*100:.2f}" for v in values) + " |")
        report += ["", "| 场景 | 强度 | 混合通用 | 对应专家 | 专家−混合（百分点） |",
                   "| --- | --- | ---: | ---: | ---: |"]
        for scene in SCENES[1:]:
            for level in ("weak", "medium", "strong"):
                base = reference[split, scene, level]
                expert = next(r for r in results if (r["split"], r["scene"], r["level"], r["model"]) == (split, scene, level, scene))
                report.append(f"| {scene} | {level} | {base['foreground_iou']*100:.2f} | {expert['foreground_iou']*100:.2f} | {expert['iou_delta_vs_pooled']*100:+.2f} |")
        report.append("")
    result_dir = args.output / "comparison"
    result_dir.mkdir(exist_ok=False)
    (result_dir / "summary.json").write_text(json.dumps({"created_at": datetime.now(timezone.utc).isoformat(), "data_manifest": manifest, "results": results}, ensure_ascii=False, indent=2) + "\n")
    with (result_dir / "matrix.csv").open("w", newline="") as stream:
        writer = csv.DictWriter(stream, fieldnames=list(results[0]), lineterminator="\n")
        writer.writeheader()
        writer.writerows(results)
    (result_dir / "report.md").write_text("\n".join(report).rstrip() + "\n")
    print("\n".join(report), flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("mode", choices=("evaluate", "summarize"))
    parser.add_argument("--project", type=Path, required=True)
    parser.add_argument("--data", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--models", nargs="+", choices=MODELS, default=list(MODELS))
    args = parser.parse_args()
    manifest = json.loads((args.data / "manifest.json").read_text())
    if manifest["status"] != "complete":
        raise ValueError("Dataset not complete")
    (evaluate if args.mode == "evaluate" else summarize)(args, manifest)


if __name__ == "__main__":
    main()
