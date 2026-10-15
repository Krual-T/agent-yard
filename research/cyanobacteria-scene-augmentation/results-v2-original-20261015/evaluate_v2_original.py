#!/usr/bin/env python3
"""Evaluate the fixed final MAE on original V2 test RGB and join expert counts."""
import argparse
import csv
import json
import sys
from collections import Counter
from pathlib import Path

ROOT = Path("/home/tsk/projects/cyanobacteria_mae")
CODE = ROOT / "experiments/router-ties-code-20261007"
OUT = ROOT / "experiments/mae-v2-original-test-20261015"
ROUTER = ROOT / "experiments/router-ties-20261007/router/router.pt"
DATA = ROOT / "data/蓝藻-分割/v2/dataset"
sys.path[:0] = [str(CODE), str(ROOT / "src")]
from train_rgb_router import EXPERTS, COUNTS, global_oracle, summarize, write_json

def names(split, version):
    return [Path(s).name for s in (ROOT / f"splits/{version}/{split}.txt").read_text().splitlines() if s.strip()]

def audit():
    v1 = {s: {Path(n).stem for n in names(s, "v1-date-group-s42")} for s in ("train", "val", "test")}
    dates = {s: {n[4:12] for n in ids} for s, ids in v1.items()}
    test = names("test", "v2-group-s42")
    assert len(test) == len(set(test)) == 502
    rows = []
    for n in test:
        stem, date = Path(n).stem, n[4:12]
        rows.append({"image": n, "date": date, "source_id": stem,
                     "v1_image_splits": [s for s, ids in v1.items() if stem in ids],
                     "v1_date_splits": [s for s, ds in dates.items() if date in ds]})
    audit_data = {
        "dataset": str(DATA.resolve()), "eval_list": str(ROOT / "splits/v2-group-s42/test.txt"),
        "images": len(rows), "dates": len({r["date"] for r in rows}),
        "v1_source_overlap": {s: sum(s in r["v1_image_splits"] for r in rows) for s in v1},
        "v1_date_overlap_images": {s: sum(s in r["v1_date_splits"] for r in rows) for s in v1},
        "unseen_train_validation_dates": sum(not ({"train", "val"} & set(r["v1_date_splits"])) for r in rows),
        "unseen_any_v1_dates": sum(not r["v1_date_splits"] for r in rows),
        "identity_method": "original source stems and DJI capture date; no byte-level deduplication",
        "router": str(ROUTER), "preprocessing": "unaugmented RGB; SmallestMaxSize(896), CenterCrop(896); router PIL bicubic 384, mean/std .5",
        "scope": "Fixed weights, no training or model selection. Full 502 are descriptive because of V1 overlap. 329 exclude V1 train/validation dates; 324 exclude all V1 dates, including previously examined V1 test.",
    }
    write_json(OUT / "audit.json", audit_data)
    return rows, v1

def predict():
    import cv2
    import numpy as np
    import torch
    from train_adapted_router import Encoder, Images, make_head, amp
    from train_rgb_router import seed_all, read_roi
    from cyanobacteria_mae.train_segmentation import Config, build_transforms
    torch.set_num_threads(4)
    cv2.setNumThreads(1)
    seed_all(42)
    rows, v1 = audit()
    payload = torch.load(ROUTER, map_location="cpu", weights_only=False)
    assert payload["kind"] == "siglip2" and tuple(payload["expert_order"]) == EXPERTS
    assert set(payload["source_ids"]) == v1["train"]
    assert set(payload["validation_source_ids"]) == v1["val"]
    for model in (*EXPERTS, "pooled"):
        manifest = json.loads((ROOT / f"checkpoints/exp-20261004-v1-mechanism-{model}/run_manifest.json").read_text())
        assert manifest["status"] == "success"
        for role, key in (("train", "train_images"), ("val", "val_images")):
            ids = {Path(n).stem.split("__")[0] for n in manifest["split"][key]}
            assert ids == v1[role], (model, role)
    # Verify that the independently reused router and segmentation paths see the same ROI.
    image = cv2.cvtColor(cv2.imread(str(DATA / "images" / rows[0]["image"])), cv2.COLOR_BGR2RGB)
    transformed = build_transforms(Config(input_crop_size=896), training=False)(
        image=image, mask=np.zeros(image.shape[:2], np.uint8))["image"]
    expected = read_roi(DATA / "images" / rows[0]["image"])
    denormalized = (transformed.numpy().transpose(1, 2, 0) * np.array([.229, .224, .225]) + np.array([.485, .456, .406])) * 255
    assert np.abs(denormalized - expected).max() < .001
    encoder = Encoder("siglip2")
    encoder.load_state_dict(payload["encoder"], strict=True)
    gate = make_head(encoder.dim)
    gate.load_state_dict(payload["head"], strict=True)
    del payload
    encoder, gate = encoder.cuda().eval(), gate.cuda().eval()
    loader = torch.utils.data.DataLoader(Images(rows, DATA / "images", "siglip2"),
                                         batch_size=8, num_workers=4, shuffle=False, pin_memory=True)
    probabilities = []
    with torch.inference_mode():
        for batch in loader:
            with amp():
                logits = gate(encoder(batch.cuda(non_blocking=True)))
            probs = logits.float().softmax(1)
            assert torch.isfinite(probs).all()
            probabilities.extend(probs.cpu().tolist())
    assert len(probabilities) == len(rows)
    predictions = [dict(r, selected_expert=EXPERTS[int(np.argmax(p))], probabilities=p)
                   for r, p in zip(rows, probabilities)]
    write_json(OUT / "predictions.json", predictions)
    write_json(OUT / "router_protocol.json", {
        "status": "success", "router": str(ROUTER), "images": len(rows), "stage_epochs": [5, 12],
        "inference": "full RGB SigLIP2 encoder/head, BF16, batch8, strict state loading",
        "expert_origin_checked": True, "router_segmentation_roi_match_checked": True,
        "selection_counts": dict(Counter(r["selected_expert"] for r in predictions))})
    print("ROUTER_PREDICTIONS_COMPLETE", len(rows), flush=True)

def richer(rows, choices):
    result = summarize(rows, choices)
    c = result["confusion"]
    tp, fp, fn = c["tp"], c["fp"], c["fn"]
    result.update(foreground_precision=tp / max(1, tp + fp),
                  foreground_recall=tp / max(1, tp + fn),
                  foreground_dice=2 * tp / max(1, 2 * tp + fp + fn))
    return result

def report():
    predictions = json.loads((OUT / "predictions.json").read_text())
    rows, _ = audit()
    assert [r["image"] for r in predictions] == [r["image"] for r in rows]
    tables = {}
    for model in (*EXPERTS, "pooled"):
        folder = OUT / "evals" / model
        manifest = json.loads((folder / "eval_manifest.json").read_text())
        assert manifest["status"] == "success" and manifest["sample_count"] == 502
        with (folder / "per_image_metrics.csv").open() as f:
            records = list(csv.DictReader(f))
        tables[model] = {r["image"]: r for r in records}
        assert len(records) == len(tables[model]) == 502
        assert set(tables[model]) == {r["image"] for r in rows}
    for r, pred in zip(rows, predictions):
        r["selected_expert"] = pred["selected_expert"]
        r["performance"] = {}
        truths = set()
        for model, table in tables.items():
            item = table[r["image"]]
            assert item["group"] == r["date"]
            counts = {c: int(item[c]) for c in COUNTS}
            assert sum(counts.values()) == 896 * 896 and min(counts.values()) >= 0
            truths.add((counts["tp"] + counts["fn"], counts["tn"] + counts["fp"]))
            from train_rgb_router import scores
            r["performance"][model] = {"confusion": counts, **scores(counts)}
        assert len(truths) == 1
    groups = {
        "all_v2_test": rows,
        "unseen_train_validation_dates": [r for r in rows if not ({"train", "val"} & set(r["v1_date_splits"]))],
        "unseen_any_v1_dates": [r for r in rows if not r["v1_date_splits"]],
        "overlap_v1_train_dates": [r for r in rows if "train" in r["v1_date_splits"]],
        "overlap_v1_validation_dates": [r for r in rows if "val" in r["v1_date_splits"]],
        "overlap_v1_test_only_dates": [r for r in rows if r["v1_date_splits"] == ["test"]],
    }
    summary = {"scope": json.loads((OUT / "audit.json").read_text()), "groups": {}, "by_date": {}}
    def evaluate(group):
        choices = [r["selected_expert"] for r in group]
        models = {"mae": richer(group, choices)}
        for model in ("pooled", *EXPERTS):
            models[model] = richer(group, [model] * len(group))
        best_image = [max(EXPERTS, key=lambda m: (r["performance"][m]["foreground_iou"],
                                                r["performance"][m]["background_iou"])) for r in group]
        models["per_image_fg_then_bg_oracle"] = richer(group, best_image)
        models["global_fg_oracle"] = richer(group, global_oracle(group))
        return {"images": len(group), "dates": len({r["date"] for r in group}), "models": models,
                "mae_minus_pooled_fg_pp": 100 * (models["mae"]["foreground_iou"] - models["pooled"]["foreground_iou"]),
                "mae_minus_pooled_miou_pp": 100 * (models["mae"]["miou"] - models["pooled"]["miou"])}
    for label, group in groups.items():
        if group:
            summary["groups"][label] = evaluate(group)
    for date in sorted({r["date"] for r in rows}):
        summary["by_date"][date] = evaluate([r for r in rows if r["date"] == date])
    write_json(OUT / "summary.json", summary)
    with (OUT / "performance_matrix.jsonl").open("x") as f:
        for r in rows:
            f.write(json.dumps(r, ensure_ascii=False) + "\n")
    lines = ["# V2 原图固定测试集评测", "",
             "固定最终 5+12 轮 MAE 与三个专家/混合基线；没有重训。按累计像素混淆计数汇总。",
             "沿用 896 中心 ROI；分数不覆盖原始图片整幅范围。完整测试集含 V1 重叠。",
             "全局前景 oracle 的背景与 mIoU 仅为同次选择的附带分数。", ""]
    for label, group in summary["groups"].items():
        lines += [f"## {label}: {group['images']} 图 / {group['dates']} 日期", "",
                  "| 模型 | 前景 IoU | 背景 IoU | mIoU |", "| --- | ---: | ---: | ---: |"]
        for name, s in group["models"].items():
            lines.append(f"| {name} | {100*s['foreground_iou']:.4f}% | {100*s['background_iou']:.4f}% | {100*s['miou']:.4f}% |")
        lines += ["", f"MAE 选择分布：{group['models']['mae']['selection_counts']}", ""]
    (OUT / "report.md").write_text("\n".join(lines) + "\n")
    print(json.dumps(summary["groups"], ensure_ascii=False, indent=2), flush=True)

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("mode", choices=("predict", "report"))
    args = parser.parse_args()
    (predict if args.mode == "predict" else report)()
