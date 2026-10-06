#!/usr/bin/env python3
"""Frozen ResNet-18 + MLP, date-held-out development and deployable Top-1 routing."""
import argparse
import csv
import json
import random
import statistics
import time
from collections import Counter
from pathlib import Path

import albumentations as A
import cv2
import numpy as np
import torch
from torch import nn
from torch.nn import functional as F
from torch.utils.data import DataLoader, Dataset
from torchvision.models import resnet18

EXPERTS = ("dark_shadow", "low_contrast", "glare_wave")
COUNTS = ("tn", "fp", "fn", "tp")


def write_json(path, value):
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2, allow_nan=False) + "\n")


def seed_all(seed):
    random.seed(seed)
    np.random.seed(seed)
    torch.manual_seed(seed)
    torch.cuda.manual_seed_all(seed)


def roi_transform():
    return A.Compose([A.SmallestMaxSize(max_size=896), A.CenterCrop(height=896, width=896)])


def read_roi(path):
    rgb = cv2.imread(str(path))
    if rgb is None:
        raise FileNotFoundError(path)
    return roi_transform()(image=cv2.cvtColor(rgb, cv2.COLOR_BGR2RGB))["image"]


def router_tensor(roi):
    small = cv2.resize(roi, (224, 224), interpolation=cv2.INTER_AREA)
    image = torch.from_numpy(small.copy()).permute(2, 0, 1).float().div_(255)
    return (image - torch.tensor([.485, .456, .406])[:, None, None]) / torch.tensor([.229, .224, .225])[:, None, None]


class Images(Dataset):
    def __init__(self, rows, image_dir):
        self.rows, self.image_dir = rows, image_dir

    def __len__(self):
        return len(self.rows)

    def __getitem__(self, index):
        return router_tensor(read_roi(self.image_dir / self.rows[index]["image"]))


def backbone(weights):
    model = resnet18(weights=None)
    model.load_state_dict(torch.load(weights, map_location="cpu", weights_only=True))
    model.fc = nn.Identity()
    model.requires_grad_(False)
    return model.eval()


def head():
    return nn.Sequential(nn.Linear(512, 128), nn.ReLU(), nn.Dropout(.2), nn.Linear(128, 3))


def scores(counts):
    tn, fp, fn, tp = (counts[k] for k in COUNTS)
    fg = tp / (tp + fp + fn) if tp + fp + fn else 0.
    bg = tn / (tn + fp + fn) if tn + fp + fn else 0.
    return {"foreground_iou": fg, "background_iou": bg, "miou": (fg + bg) / 2}


def summarize(rows, choices):
    total = {k: sum(r["performance"][m]["confusion"][k] for r, m in zip(rows, choices)) for k in COUNTS}
    return {"views": len(rows), "confusion": total, **scores(total), "selection_counts": dict(Counter(choices))}


def global_oracle(rows):
    choices = [EXPERTS[0]] * len(rows)
    while True:
        c = summarize(rows, choices)["confusion"]
        n, d = c["tp"], c["tp"] + c["fp"] + c["fn"]
        if not d:
            raise ValueError("Oracle requires positive foreground union")
        choices = [max(EXPERTS, key=lambda m: r["performance"][m]["confusion"]["tp"] * d
                       - sum(r["performance"][m]["confusion"][k] for k in ("tp", "fp", "fn")) * n) for r in rows]
        nxt = summarize(rows, choices)["confusion"]
        residual = nxt["tp"] * d - (nxt["tp"] + nxt["fp"] + nxt["fn"]) * n
        if residual == 0:
            return choices
        if residual < 0:
            raise AssertionError("Oracle objective decreased")


def read_matrix(path, image_dir):
    rows = [json.loads(line) for line in path.read_text().splitlines() if line.strip()]
    if len(rows) != len({r["image"] for r in rows}):
        raise ValueError("Duplicate images")
    sources = {}
    for row in rows:
        if row["split"] != "validation" or row["scene"] not in EXPERTS:
            raise ValueError("Trial uses augmented validation only")
        if sources.setdefault(row["source_id"], row["date"]) != row["date"]:
            raise ValueError("Source spans dates")
        if not (image_dir / row["image"]).is_file():
            raise FileNotFoundError(row["image"])
    if len({r["date"] for r in rows}) != 6:
        raise ValueError("Expected six development dates")
    return rows


def fit(x, target, train_idx, valid_idx, epochs, seed, patience):
    seed_all(seed)
    model = head().to(x.device)
    optim = torch.optim.AdamW(model.parameters(), lr=1e-3, weight_decay=1e-4)
    # Fixed schedule; inner selection and five-date refit use the same first N epochs.
    schedule = torch.optim.lr_scheduler.CosineAnnealingLR(optim, T_max=50)
    best_loss, best_epoch, stale, history = float("inf"), 0, 0, []
    train_idx = torch.tensor(train_idx, device=x.device)
    for epoch in range(1, epochs + 1):
        model.train()
        order = train_idx[torch.randperm(len(train_idx), device=x.device)]
        loss_sum = 0.
        for idx in order.split(64):
            optim.zero_grad(set_to_none=True)
            loss = F.kl_div(F.log_softmax(model(x[idx]), dim=1), target[idx], reduction="batchmean")
            loss.backward()
            optim.step()
            loss_sum += loss.item() * len(idx)
        schedule.step()
        model.eval()
        with torch.no_grad():
            val_loss = (F.kl_div(F.log_softmax(model(x[valid_idx]), dim=1), target[valid_idx], reduction="batchmean").item()
                        if valid_idx is not None else None)
        history.append({"epoch": epoch, "train_kl": loss_sum / len(train_idx), "validation_kl": val_loss})
        if valid_idx is not None:
            if val_loss < best_loss - 1e-7:
                best_loss, best_epoch, stale = val_loss, epoch, 0
            else:
                stale += 1
            if stale >= patience:
                break
    return model, best_epoch if valid_idx is not None else epochs, history


def train(args):
    args.output.mkdir(parents=True, exist_ok=False)
    seed_all(42)
    cv2.setNumThreads(1)
    torch.set_num_threads(4)
    rows = read_matrix(args.matrix, args.images)
    protocol = {"status": "extracting_features", "seed": 42, "expert_order": EXPERTS,
                "matrix": str(args.matrix), "images": str(args.images), "views": len(rows),
                "source_images": len({r["source_id"] for r in rows}),
                "dates": dict(sorted(Counter(r["date"] for r in rows).items())),
                "backbone": "torchvision ResNet18 IMAGENET1K_V1; frozen including batchnorm",
                "preprocessing": "RGB; SmallestMaxSize896 + CenterCrop896; area-resize224; ImageNet normalization",
                "head": "512 -> 128 ReLU Dropout0.2 -> 3", "loss": "KL(target || predicted); target = fgIoU / sum(fgIoU)",
                "zero_iou_target": "uniform if all three IoUs are zero", "optimizer": "AdamW lr1e-3 wd1e-4 batch64",
                "max_epochs": 50, "patience": 7, "scheduler": "cosine T_max50",
                "validation": "six outer dates; cyclic next date is inner validation; inner KL selects epoch; refit all five outer-train dates",
                "final_epochs": "rounded median of six inner-selected epochs; fit all development dates",
                "scope": "router development CV only; selected experts used this validation for checkpoint selection; not expert OOF; test unopened in this trial"}
    write_json(args.output / "protocol.json", protocol)
    encoder = backbone(args.weights).to(args.device)
    loader = DataLoader(Images(rows, args.images), batch_size=32, shuffle=False, num_workers=args.workers,
                        pin_memory=True)
    features, start = [], time.perf_counter()
    with torch.inference_mode():
        for i, batch in enumerate(loader):
            features.append(encoder(batch.to(args.device)).cpu())
            if i % 10 == 0:
                print(f"features {min((i+1)*32, len(rows))}/{len(rows)}", flush=True)
    torch.cuda.synchronize()
    x = torch.cat(features).to(args.device).clone()
    torch.save({"images": [r["image"] for r in rows], "features": x.cpu()}, args.output / "features.pt")
    protocol["feature_extraction_seconds"] = time.perf_counter() - start
    protocol["status"] = "training_cv"
    write_json(args.output / "protocol.json", protocol)
    quality = torch.tensor([[r["performance"][m]["foreground_iou"] for m in EXPERTS] for r in rows], device=args.device)
    sums = quality.sum(dim=1, keepdim=True)
    target = torch.where(sums > 0, quality / sums.clamp_min(1e-12), torch.full_like(quality, 1/3))
    dates = sorted({r["date"] for r in rows})
    predictions = np.zeros((len(rows), 3), dtype=np.float32)
    coverage = np.zeros(len(rows), dtype=np.int64)
    folds = []
    for f, held in enumerate(dates):
        inner = dates[(f + 1) % len(dates)]
        fit_idx = [i for i, r in enumerate(rows) if r["date"] not in (held, inner)]
        valid_idx = [i for i, r in enumerate(rows) if r["date"] == inner]
        outer_train = [i for i, r in enumerate(rows) if r["date"] != held]
        outer_test = [i for i, r in enumerate(rows) if r["date"] == held]
        _, best, inner_history = fit(x, target, fit_idx, valid_idx, 50, 42, 7)
        model, _, refit_history = fit(x, target, outer_train, None, best, 42, 7)
        with torch.no_grad():
            predictions[outer_test] = model(x[outer_test]).softmax(1).cpu().numpy()
        coverage[outer_test] += 1
        fold = {"outer_date": held, "inner_date": inner, "inner_train_views": len(fit_idx),
                "refit_views": len(outer_train), "heldout_views": len(outer_test), "best_epoch": best,
                "inner_history": inner_history, "refit_history": refit_history}
        folds.append(fold)
        torch.save({"head": model.cpu().state_dict(), "heldout_date": held, "best_epoch": best}, args.output / f"head_without_{held}.pt")
        print(f"fold {f+1}/6 held={held} inner={inner} epoch={best} complete", flush=True)
    if not np.all(coverage == 1):
        raise AssertionError("Each image must have exactly one outer-fold prediction")
    selected = [EXPERTS[i] for i in predictions.argmax(1)]
    q = quality.cpu().numpy()
    selections = {"pooled": ["pooled"] * len(rows), **{m: [m] * len(rows) for m in EXPERTS},
                  "same_scene": [r["scene"] for r in rows], "router_cv": selected,
                  "image_iou_oracle": [EXPERTS[i] for i in q.argmax(1)], "global_fg_oracle": global_oracle(rows)}
    report = {"scope": protocol["scope"], "overall": {}, "by_scene": {}, "by_date": {}, "folds": folds}
    for label, choices in selections.items():
        report["overall"][label] = summarize(rows, choices)
    for column, values, key in (("scene", EXPERTS, "by_scene"), ("date", dates, "by_date")):
        for val in values:
            idx = [i for i, r in enumerate(rows) if r[column] == val]
            report[key][val] = {label: summarize([rows[i] for i in idx], [choices[i] for i in idx])
                               for label, choices in selections.items()}
    picked_quality = np.array([r["performance"][m]["foreground_iou"] for r, m in zip(rows, selected)])
    regret = q.max(1) - picked_quality
    report["routing"] = {"winner_accuracy_fixed_ties": float((predictions.argmax(1) == q.argmax(1)).mean()),
                         "mean_per_image_fg_regret": float(regret.mean()), "regret_above_5pp": int((regret > .05).sum())}
    with (args.output / "cv_predictions.csv").open("w", newline="") as stream:
        writer = csv.DictWriter(stream, fieldnames=["image", "date", "scene", "selected", *EXPERTS, "regret"])
        writer.writeheader()
        for i, row in enumerate(rows):
            writer.writerow({"image": row["image"], "date": row["date"], "scene": row["scene"], "selected": selected[i],
                             **dict(zip(EXPERTS, map(float, predictions[i]))), "regret": float(regret[i])})
    final_epochs = max(1, int(statistics.median(f["best_epoch"] for f in folds) + .5))
    final_head, _, final_history = fit(x, target, list(range(len(rows))), None, final_epochs, 42, 7)
    torch.save({"backbone": encoder.cpu().state_dict(), "head": final_head.cpu().state_dict(),
                "expert_order": list(EXPERTS), "epochs": final_epochs, "protocol": protocol}, args.output / "router.pt")
    report["final_epochs"] = final_epochs
    report["final_history"] = final_history
    write_json(args.output / "summary.json", report)
    lines = ["# ResNet-18 三专家路由试运行", "", "固定专家条件下的六日期路由开发交叉验证；不是最终测试，也不是专家OOF。",
             "只训练512→128→3小头，冻结ImageNet ResNet-18；IoU直接归一化软标签＋KL；Top-1。",
             "外折不参与选轮次，内层留一个日期按KL早停，再用其余五日期重新拟合。", "",
             "| 方法 | 前景IoU | 背景IoU | mIoU |", "| --- | ---: | ---: | ---: |"]
    for label, result in report["overall"].items():
        lines.append(f"| {label} | {result['foreground_iou']*100:.2f}% | {result['background_iou']*100:.2f}% | {result['miou']*100:.2f}% |")
    lines += ["", "各子集指标均由所选专家的真实混淆计数重新汇总。Oracle为整体验证集合选出的策略，分场景列不重新优化。", "",
              "| 场景 | 混合 fg/bg/mIoU | 实际路由 fg/bg/mIoU | 前景差值(pp) |", "| --- | --- | --- | ---: |"]
    for scene in EXPERTS:
        result = report["by_scene"][scene]
        fmt = lambda v: "/".join(f"{v[k]*100:.2f}" for k in ("foreground_iou", "background_iou", "miou"))
        delta = (result["router_cv"]["foreground_iou"] - result["pooled"]["foreground_iou"]) * 100
        lines.append(f"| {scene} | {fmt(result['pooled'])} | {fmt(result['router_cv'])} | {delta:+.2f} |")
    lines += ["", f"最终头在全部开发集训练{final_epochs}轮，保存router.pt；本表成绩来自外折预测，不是最终头的训练集成绩。",
              "最终测试集未用于此次训练或选模；其源图的旧增强版本在历史实验中已分析。", ""]
    (args.output / "report.md").write_text("\n".join(lines))
    protocol.update(status="success", final_epochs=final_epochs, completed_at=time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()))
    write_json(args.output / "protocol.json", protocol)
    print("\n".join(lines), flush=True)


def predict(args):
    """Run the RGB gate and only the chosen frozen segmentation expert."""
    import sys
    from PIL import Image
    sys.path.insert(0, str(args.project / "src"))
    from cyanobacteria_mae.train_segmentation import DeepLabV3PlusMitNet, load_model_state, set_seed
    set_seed(42)
    payload = torch.load(args.router, map_location="cpu", weights_only=True)
    encoder = resnet18(weights=None)
    encoder.fc = nn.Identity()
    encoder.load_state_dict(payload["backbone"])
    encoder = encoder.eval().to(args.device)
    gate = head()
    gate.load_state_dict(payload["head"])
    gate = gate.eval().to(args.device)
    roi = read_roi(args.image)
    with torch.inference_mode():
        probabilities = gate(encoder(router_tensor(roi)[None].to(args.device))).softmax(1)[0].cpu()
    chosen = payload["expert_order"][int(probabilities.argmax())]
    checkpoint = args.project / "checkpoints" / f"exp-20261004-v1-mechanism-{chosen}" / "best.pt"
    model = DeepLabV3PlusMitNet("mit_b3", encoder_weights=None).to(args.device)
    model.load_state_dict(load_model_state(checkpoint, torch.device(args.device)), strict=True)
    model.eval()
    normalized = A.Normalize()(image=roi)["image"]
    tensor = torch.from_numpy(normalized).permute(2, 0, 1)[None].to(args.device)
    with torch.inference_mode(), torch.autocast("cuda", dtype=torch.float16, enabled=args.device.startswith("cuda")):
        prediction = model(tensor).argmax(1)[0].cpu().numpy().astype(np.uint8)
    args.output.mkdir(parents=True, exist_ok=False)
    Image.fromarray(roi).save(args.output / "visible_crop.png")
    Image.fromarray(prediction * 255).save(args.output / "mask.png")
    result = {"image": str(args.image), "chosen_expert": chosen, "checkpoint": str(checkpoint),
              "weights": dict(zip(payload["expert_order"], map(float, probabilities))),
              "mask_scope": "896x896 center crop after shortest-side resize, not original full-image coordinates",
              "executed_segmentation_experts": 1}
    write_json(args.output / "prediction.json", result)
    print(json.dumps(result, ensure_ascii=False), flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    subs = parser.add_subparsers(dest="mode", required=True)
    p = subs.add_parser("train")
    p.add_argument("--matrix", type=Path, required=True)
    p.add_argument("--images", type=Path, required=True)
    p.add_argument("--weights", type=Path, required=True)
    p.add_argument("--workers", type=int, default=4)
    p = subs.add_parser("predict")
    p.add_argument("--router", type=Path, required=True)
    p.add_argument("--project", type=Path, required=True)
    p.add_argument("--image", type=Path, required=True)
    for p in subs.choices.values():
        p.add_argument("--output", type=Path, required=True)
        p.add_argument("--device", default="cuda")
    args = parser.parse_args()
    (train if args.mode == "train" else predict)(args)


if __name__ == "__main__":
    main()
