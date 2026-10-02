#!/usr/bin/env python3
"""Compare a named baseline and repeated --eval NAME=CSV evaluations."""

import argparse
import csv
import json
import math
from pathlib import Path


COUNTS = ("tn", "fp", "fn", "tp")
PROXIES = (
    "review_candidate_low_contrast",
    "review_candidate_specular",
    "review_candidate_wave_texture",
)
PROXY_WARNING = "未经人工确认的代理 True 桶；不是真实场景标签，桶之间可重叠。"


def read_csv(path, required):
    """Keep exact image names: do not normalize paths, stems or extensions."""
    with path.open(encoding="utf-8-sig", newline="") as stream:
        reader = csv.DictReader(stream)
        fields = reader.fieldnames or []
        if len(fields) != len(set(fields)):
            raise ValueError(f"{path}: duplicate CSV columns")
        missing = set(required) - set(fields)
        if missing:
            raise ValueError(f"{path}: missing columns {sorted(missing)}")
        rows = {}
        for line, row in enumerate(reader, 2):
            if None in row or any(value is None for value in row.values()):
                raise ValueError(f"{path}:{line}: inconsistent CSV row width")
            name = row["image"]
            if not name or name != name.strip():
                raise ValueError(f"{path}:{line}: empty image or surrounding whitespace")
            if name in rows:
                raise ValueError(f"{path}:{line}: duplicate image {name!r}")
            rows[name] = row
    if not rows:
        raise ValueError(f"{path}: empty CSV")
    return rows


def read_scene_index(path):
    rows = read_csv(path, ("image", "split", "date", *PROXIES))
    validation = {}
    for name, row in rows.items():
        if row["split"] not in {"train", "validation", "test"}:
            raise ValueError(f"{path}: {name}: invalid split {row['split']!r}")
        if row["split"] != "validation":
            continue
        if not row["date"].strip():
            raise ValueError(f"{path}: {name}: missing date")
        for field in PROXIES:
            if row[field] not in {"True", "False"}:
                raise ValueError(f"{path}: {name}: {field} must be True or False")
        validation[name] = row
    if not validation:
        raise ValueError(f"{path}: no split=validation images")
    return validation


def read_metrics(path, expected):
    rows = read_csv(path, ("image", *COUNTS))
    missing, extra = set(expected) - rows.keys(), rows.keys() - set(expected)
    if missing or extra:
        raise ValueError(
            f"{path}: image set differs from scene_index split=validation; "
            f"missing={len(missing)} {sorted(missing)[:5]}, "
            f"extra={len(extra)} {sorted(extra)[:5]}"
        )
    result = {}
    for name, row in rows.items():
        values = {}
        for field in COUNTS:
            raw = row[field]
            if not raw.isascii() or not raw.isdecimal():
                raise ValueError(f"{path}: {name}: {field} must be a nonnegative integer")
            values[field] = int(raw)
        if not sum(values.values()):
            raise ValueError(f"{path}: {name}: no valid pixels")
        result[name] = values
    return result


def ratio(numerator, denominator):
    # Match the supplied E0 convention, including empty target + empty prediction.
    return numerator / denominator if denominator else 0.0


def foreground_metrics(counts):
    tp, fp, fn = (counts[key] for key in ("tp", "fp", "fn"))
    return {
        "foreground_iou": ratio(tp, tp + fp + fn),
        "foreground_precision": ratio(tp, tp + fp),
        "foreground_recall": ratio(tp, tp + fn),
        "foreground_dice": ratio(2 * tp, 2 * tp + fp + fn),
    }


def summarize_group(images, evaluations, matrix, baseline_name):
    experts = {}
    baseline = matrix[baseline_name]
    for name, rows in evaluations.items():
        totals = {key: sum(rows[image][key] for image in images) for key in COUNTS}
        scores = [matrix[name][image] for image in images]
        experts[name] = {
            "confusion": totals,
            "global": foreground_metrics(totals) if images else None,
            "per_image_foreground_iou_mean": math.fsum(scores) / len(images) if images else None,
            "vs_baseline": {
                "win": sum(matrix[name][image] > baseline[image] for image in images),
                "loss": sum(matrix[name][image] < baseline[image] for image in images),
                "tie": sum(matrix[name][image] == baseline[image] for image in images),
            },
        }
    reference = experts[baseline_name]
    for stats in experts.values():
        stats["vs_baseline"]["global_delta"] = {
            key: value - reference["global"][key] for key, value in stats["global"].items()
        } if images else None
        stats["vs_baseline"]["per_image_foreground_iou_mean_delta"] = (
            stats["per_image_foreground_iou_mean"] - reference["per_image_foreground_iou_mean"]
        ) if images else None
    complementarity = None
    if images:
        best_single = max(experts, key=lambda name: experts[name]["per_image_foreground_iou_mean"])
        single_mean = experts[best_single]["per_image_foreground_iou_mean"]
        oracle_mean = math.fsum(max(matrix[name][image] for name in experts) for image in images) / len(images)
        complementarity = {
            "best_single_expert": best_single,
            "best_single_per_image_foreground_iou_mean": single_mean,
            "oracle_per_image_foreground_iou_mean": oracle_mean,
            "oracle_gain_over_best_single_mean": oracle_mean - single_mean,
        }
    return {"image_count": len(images), "experts": experts, "complementarity": complementarity}


def build_summary(scene, evaluations, sources, baseline_name="E0"):
    for name, rows in evaluations.items():
        for image, counts in rows.items():
            reference = evaluations[baseline_name][image]
            if (counts["tp"] + counts["fn"], counts["tn"] + counts["fp"]) != (
                reference["tp"] + reference["fn"], reference["tn"] + reference["fp"]
            ):
                raise ValueError(f"{name}: {image}: ground-truth pixel counts differ from {baseline_name}")
    images = sorted(scene)
    matrix = {
        name: {image: foreground_metrics(rows[image])["foreground_iou"] for image in images}
        for name, rows in evaluations.items()
    }
    summary = {
        "baseline": baseline_name,
        "sources": sources,
        "metric_policy": {
            "source": "All metrics are recomputed from tn, fp, fn, tp; input metric columns are ignored.",
            "global": "Sum confusion counts first, then compute foreground IoU/Precision/Recall/Dice.",
            "per_image": "Unweighted mean of per-image foreground IoU; not global IoU.",
            "zero_denominator": "0.0, including empty target and empty prediction (matches supplied E0).",
            "empty_bucket": "image_count=0; metrics, deltas and complementarity=null; win/loss/tie=0.",
            "delta": f"Expert minus {baseline_name}, in absolute ratio units; win/loss/tie uses per-image IoU.",
            "oracle": "Exploration only: best per image using ground truth across all supplied models; not deployable routing or ensemble performance.",
        },
        "overall": summarize_group(images, evaluations, matrix, baseline_name),
        "by_date": {
            date: summarize_group([image for image in images if scene[image]["date"] == date], evaluations, matrix, baseline_name)
            for date in sorted({row["date"] for row in scene.values()})
        },
        "proxy_bucket_warning": PROXY_WARNING,
        "unconfirmed_proxy_true_buckets": {
            field: summarize_group([image for image in images if scene[image][field] == "True"], evaluations, matrix, baseline_name)
            for field in PROXIES
        },
    }
    return summary, matrix


def markdown_report(summary):
    def fmt(value):
        return "N/A" if value is None else f"{value:.6f}"

    def cell(value):
        return str(value).replace("|", "\\|").replace("\r", " ").replace("\n", " ")

    baseline_name = cell(summary["baseline"])
    lines = [
        "# 专家评测报告", "",
        f"仅使用 scene_index 的完整 validation 集合，基线为 {baseline_name}。所有指标从 tn/fp/fn/tp 重算。", "",
        "全局指标先汇总混淆计数再求比值；逐图 IoU mean 为等权均值，两者不可混用。",
        f"Δ 为 expert − {baseline_name} 的绝对比值差；胜/负/平按逐图前景 IoU 比较，使用未舍入值。",
        "分母为零时记 0（包括预测和真值均无前景，与给定 E0 一致）；空桶指标记 N/A。", "",
        "Oracle 在全部输入模型中，借助真值逐图选最优；仅用于互补性探索。",
        "Oracle gain = 逐图 best 的均值 − best-single 的逐图均值，不代表可部署路由或集成效果。", "",
        "## 输入", "",
    ]
    lines.append(f"- scene_index: {cell(summary['sources']['scene_index'])}")
    lines.extend(f"- {cell(name)}: {cell(path)}" for name, path in summary["sources"]["evaluations"].items())

    def section(title, group):
        lines.extend(["", f"## {title}", "", f"图像数：{group['image_count']}", "",
                      f"| Expert | 全局 IoU | Precision | Recall | Dice | Δ全局 IoU | 逐图 IoU mean | Δ逐图 mean | 胜/负/平 vs {baseline_name} |",
                      "| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |"])
        for name, stats in group["experts"].items():
            metrics, comparison = stats["global"] or {}, stats["vs_baseline"]
            values = [fmt(metrics.get(key)) for key in (
                "foreground_iou", "foreground_precision", "foreground_recall", "foreground_dice")]
            values.extend([
                fmt((comparison["global_delta"] or {}).get("foreground_iou")),
                fmt(stats["per_image_foreground_iou_mean"]),
                fmt(comparison["per_image_foreground_iou_mean_delta"]),
                f"{comparison['win']}/{comparison['loss']}/{comparison['tie']}",
            ])
            lines.append("| " + " | ".join([cell(name), *values]) + " |")
        oracle = group["complementarity"]
        if oracle:
            lines.extend(["", f"互补性探索（逐图 mean）：best-single={cell(oracle['best_single_expert'])} "
                          f"({fmt(oracle['best_single_per_image_foreground_iou_mean'])})；"
                          f"oracle={fmt(oracle['oracle_per_image_foreground_iou_mean'])}；"
                          f"gain={fmt(oracle['oracle_gain_over_best_single_mean'])}。"])

    section("完整 validation", summary["overall"])
    for date, group in summary["by_date"].items():
        section(f"日期 {cell(date)}", group)
    lines.extend(["", f"**{PROXY_WARNING}**"])
    for field, group in summary["unconfirmed_proxy_true_buckets"].items():
        section(f"未经人工确认代理：{field}=True（非真实场景）", group)
    return "\n".join(lines) + "\n"


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--scene-index", type=Path, required=True)
    parser.add_argument("--baseline", type=Path, required=True, help="Baseline per_image_metrics.csv")
    parser.add_argument("--baseline-name", default="E0", help="Name of the reference model")
    parser.add_argument("--eval", action="append", default=[], metavar="NAME=PATH", help="Repeat for other models; baseline name is reserved")
    parser.add_argument("--output", type=Path, required=True, help="New, nonexistent output directory")
    args = parser.parse_args(argv)
    try:
        if not args.baseline_name.strip() or args.baseline_name != args.baseline_name.strip():
            raise ValueError("Invalid baseline name")
        paths = {args.baseline_name: args.baseline}
        for spec in args.eval:
            name, separator, path = spec.partition("=")
            if not separator or not name.strip() or name != name.strip() or not path.strip():
                raise ValueError(f"invalid --eval {spec!r}; expected NAME=PATH")
            if name in paths:
                raise ValueError(f"duplicate or reserved expert name {name!r}")
            paths[name] = Path(path)
        if args.output.exists() or args.output.is_symlink():
            raise ValueError(f"output already exists: {args.output}")
        scene = read_scene_index(args.scene_index)
        evaluations = {name: read_metrics(path, scene) for name, path in paths.items()}
        summary, matrix = build_summary(scene, evaluations, {
            "scene_index": str(args.scene_index.resolve()),
            "evaluations": {name: str(path.resolve()) for name, path in paths.items()},
        }, baseline_name=args.baseline_name)
        report = markdown_report(summary)
        serialized = json.dumps(summary, ensure_ascii=False, indent=2, allow_nan=False) + "\n"
        # Validate everything before reserving a fresh directory; never overwrite.
        args.output.mkdir(parents=True, exist_ok=False)
        (args.output / "summary.json").write_text(serialized, encoding="utf-8")
        (args.output / "report.md").write_text(report, encoding="utf-8")
        with (args.output / "per_image_expert_matrix.csv").open("x", encoding="utf-8", newline="") as stream:
            writer = csv.writer(stream)
            writer.writerow(["image", "date", *PROXIES, *(f"{name}.foreground_iou" for name in matrix)])
            for image in sorted(scene):
                writer.writerow([image, scene[image]["date"], *(scene[image][field] for field in PROXIES),
                                 *(matrix[name][image] for name in matrix)])
    except (OSError, ValueError, csv.Error) as exc:
        parser.error(str(exc))
    print(f"Wrote {len(scene)} validation images / {len(evaluations)} models to {args.output}")


if __name__ == "__main__":
    main()
