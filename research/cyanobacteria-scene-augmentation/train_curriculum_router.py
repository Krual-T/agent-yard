#!/usr/bin/env python3
"""Three-expert router: easy-first curriculum and gain-weighted winner CE."""
import argparse
import copy
import csv
import math
import statistics
import time
from collections import Counter
from pathlib import Path

import numpy as np
import torch
from torch.nn import functional as F

from train_rgb_router import (
    EXPERTS, backbone, global_oracle, head, read_matrix, seed_all,
    summarize, write_json,
)

STAGES = ((15, 1e-3, 1e-4), (35, 1e-4, 1e-5))
BETA = 4.


def supervision(quality, train_idx):
    """Derive thresholds/scale only from this fit's training rows."""
    train_idx = np.asarray(train_idx, dtype=np.int64)
    q = quality[train_idx]
    winners = q.argmax(1)
    top = np.sort(q, axis=1)
    gaps = top[:, -1] - top[:, -2]
    scale = max(float(np.quantile(gaps, .95)), 1e-8)
    weights = 1 + BETA * np.clip(gaps / scale, 0, 1)
    easy_local = []
    for k in range(3):
        candidates = np.flatnonzero((winners == k) & (gaps > 0))
        ranked = candidates[np.argsort(-gaps[candidates], kind="stable")]
        easy_local.extend(ranked[:math.ceil(len(ranked) * .5)].tolist())
    if not easy_local:
        raise ValueError("No positive-margin examples for curriculum stage one")
    easy_local = np.asarray(sorted(easy_local), dtype=np.int64)
    info = {"train_views": len(train_idx), "easy_views": len(easy_local),
            "easy_winners": dict(Counter(EXPERTS[k] for k in winners[easy_local])),
            "all_winners": dict(Counter(EXPERTS[k] for k in winners)),
            "gap_p95": scale, "weight_mean": float(weights.mean()),
            "easy_min_gap_by_winner": {
                EXPERTS[k]: float(gaps[easy_local][winners[easy_local] == k].min())
                for k in range(3) if np.any(winners[easy_local] == k)}}
    return train_idx[easy_local], weights, info


def validation_metrics(model, x, quality, rows, indices):
    model.eval()
    with torch.no_grad():
        logits = model(x[indices])
        chosen = logits.argmax(1).cpu().numpy()
        labels = torch.as_tensor(quality[indices].argmax(1), device=x.device)
        ce = F.cross_entropy(logits, labels).item()
    result = summarize([rows[i] for i in indices], [EXPERTS[k] for k in chosen])
    return {k: result[k] for k in ("foreground_iou", "background_iou", "miou")} | {"ce": ce}


def fit(x, quality, rows, train_idx, valid_idx=None, durations=None, head_factory=head):
    """Inner fit selects each stage; refit repeats the selected durations."""
    seed_all(42)
    model = head_factory().to(x.device)
    easy_idx, fit_weights, info = supervision(quality, train_idx)
    labels = torch.as_tensor(quality.argmax(1), device=x.device)
    weights = torch.zeros(len(rows), device=x.device)
    weights[train_idx] = torch.as_tensor(fit_weights, dtype=x.dtype, device=x.device)
    selected_epochs, history = [], []
    for stage, (cap, lr, eta_min) in enumerate(STAGES):
        seed_all(42 + stage)
        optim = torch.optim.AdamW(model.parameters(), lr=lr, weight_decay=1e-4)
        scheduler = torch.optim.lr_scheduler.CosineAnnealingLR(optim, T_max=cap, eta_min=eta_min)
        indices = torch.as_tensor(easy_idx if stage == 0 else train_idx, device=x.device)
        # Dataset-wide normalization preserves relative sample costs across minibatches.
        weight_mean = weights[indices].mean()
        best_key, best_state, best_epoch, stale = (-float("inf"), -float("inf")), None, 0, 0
        limit = durations[stage] if durations is not None else cap
        stage_history = []
        if stage == 1 and valid_idx is not None:
            metrics = validation_metrics(model, x, quality, rows, valid_idx)
            best_key = (metrics["foreground_iou"], -metrics["ce"])
            best_state = copy.deepcopy(model.state_dict())
            stage_history.append({"epoch": 0, "train_weighted_ce": None, "validation": metrics})
        for epoch in range(1, limit + 1):
            model.train()
            order = indices[torch.randperm(len(indices), device=x.device)]
            total_loss = 0.
            used_lr = optim.param_groups[0]["lr"]
            for batch in order.split(64):
                optim.zero_grad(set_to_none=True)
                losses = F.cross_entropy(model(x[batch]), labels[batch], reduction="none")
                loss = (losses * weights[batch] / weight_mean).mean()
                loss.backward()
                optim.step()
                total_loss += loss.item() * len(batch)
            scheduler.step()
            entry = {"epoch": epoch, "lr": used_lr, "train_weighted_ce": total_loss / len(indices)}
            if valid_idx is not None:
                metrics = validation_metrics(model, x, quality, rows, valid_idx)
                entry["validation"] = metrics
                # Actual routed fgIoU is primary; unweighted CE only breaks exact ties.
                key = (metrics["foreground_iou"], -metrics["ce"])
                if key > best_key:
                    best_key, best_epoch, stale = key, epoch, 0
                    best_state = copy.deepcopy(model.state_dict())
                else:
                    stale += 1
            stage_history.append(entry)
            if valid_idx is not None and stale >= 8:
                break
        if valid_idx is not None:
            model.load_state_dict(best_state)
        selected_epochs.append(best_epoch if valid_idx is not None else limit)
        history.append({"stage": stage + 1, "views": len(indices),
                        "selected_epoch": selected_epochs[-1], "epochs": stage_history})
        # Stage two continues the selected first-stage weights, never a fresh head.
    model.eval()
    return model, selected_epochs, {"supervision": info, "stages": history}


def train(args):
    args.output.mkdir(parents=True, exist_ok=False)
    torch.set_num_threads(4)
    rows = read_matrix(args.matrix, args.images)
    cached = torch.load(args.features, map_location="cpu", weights_only=True)
    if cached["images"] != [r["image"] for r in rows]:
        raise ValueError("Feature order does not match the performance matrix")
    x = cached["features"].to(args.device)
    if tuple(x.shape) != (len(rows), 512) or not torch.isfinite(x).all():
        raise ValueError("Invalid cached features")
    quality = np.asarray([[r["performance"][m]["foreground_iou"] for m in EXPERTS] for r in rows])
    protocol = {"status": "training_cv", "seed": 42, "expert_order": list(EXPERTS),
                "matrix": str(args.matrix), "features": str(args.features),
                "views": len(rows), "source_images": len({r["source_id"] for r in rows}),
                "backbone": "frozen ImageNet1K V1 ResNet18 including BatchNorm; same cached features as KL trial",
                "preprocessing": "RGB SmallestMaxSize896 CenterCrop896 areaResize224 ImageNetNormalize",
                "head": "512 -> 128 ReLU Dropout0.2 -> 3",
                "easy_rule": "top half (ceil) positive top2 gaps within each winner class, training rows only; clarity proxy, not measured visual difficulty",
                "loss": "winner CE weighted by 1 + 4*clip(top2_gap/train_gap_p95,0,1); divided by stage training mean weight",
                "tie_rule": "argmax fixed expert order; zero-gap examples excluded only from stage one",
                "stages": [{"max_epochs": n, "lr": lr, "min_lr": end} for n, lr, end in STAGES],
                "optimizer": "AdamW wd1e-4 batch64; cosine per stage; reset optimizer at stage transition, retain head weights",
                "selection": "inner routed aggregate fgIoU, exact ties by CE; patience8; stage2 includes restored stage-one checkpoint as epoch0 and may select zero epochs",
                "validation": "same six outer dates and cyclic next inner date as KL trial; four dates inner fit, five dates refit",
                "final_epochs": "rounded per-stage medians across folds; refit all development rows",
                "scope": "router development CV, not expert OOF or final test; experts previously selected on this validation; outer dates reused for method development; test not opened",
                "pooled": "comparison only; never router candidate"}
    write_json(args.output / "protocol.json", protocol)
    dates = sorted({r["date"] for r in rows})
    predictions = np.zeros((len(rows), 3), dtype=np.float32)
    coverage = np.zeros(len(rows), dtype=np.int64)
    folds = []
    for f, held in enumerate(dates):
        inner = dates[(f + 1) % len(dates)]
        train_idx = [i for i, r in enumerate(rows) if r["date"] not in (held, inner)]
        valid_idx = [i for i, r in enumerate(rows) if r["date"] == inner]
        refit_idx = [i for i, r in enumerate(rows) if r["date"] != held]
        test_idx = [i for i, r in enumerate(rows) if r["date"] == held]
        _, epochs, inner_history = fit(x, quality, rows, train_idx, valid_idx)
        model, _, refit_history = fit(x, quality, rows, refit_idx, durations=epochs)
        with torch.no_grad():
            predictions[test_idx] = model(x[test_idx]).softmax(1).cpu().numpy()
        coverage[test_idx] += 1
        fold = {"outer_date": held, "inner_date": inner, "stage_epochs": epochs,
                "inner_history": inner_history, "refit_history": refit_history}
        folds.append(fold)
        torch.save({"head": model.cpu().state_dict(), "heldout_date": held, "stage_epochs": epochs},
                   args.output / f"head_without_{held}.pt")
        write_json(args.output / "folds.json", folds)
        print(f"fold {f+1}/6 held={held} stage_epochs={epochs} easy={refit_history['supervision']['easy_views']}/{len(refit_idx)}", flush=True)
    assert np.all(coverage == 1), "Every view needs exactly one held-out prediction"
    selected = [EXPERTS[k] for k in predictions.argmax(1)]
    selections = {"pooled": ["pooled"] * len(rows), **{m: [m] * len(rows) for m in EXPERTS},
                  "same_scene": [r["scene"] for r in rows], "curriculum_cv": selected,
                  "image_iou_oracle": [EXPERTS[k] for k in quality.argmax(1)], "global_fg_oracle": global_oracle(rows)}
    with args.previous_predictions.open() as stream:
        previous = {r["image"]: r["selected"] for r in csv.DictReader(stream)}
    selections["previous_kl_cv"] = [previous[r["image"]] for r in rows]
    report = {"scope": protocol["scope"], "overall": {}, "by_scene": {}, "by_date": {}, "folds": folds}
    report["overall"] = {label: summarize(rows, choices) for label, choices in selections.items()}
    for column, values, key in (("scene", EXPERTS, "by_scene"), ("date", dates, "by_date")):
        for value in values:
            idx = [i for i, r in enumerate(rows) if r[column] == value]
            report[key][value] = {label: summarize([rows[i] for i in idx], [choices[i] for i in idx])
                                 for label, choices in selections.items()}
    regret = quality.max(1) - quality[np.arange(len(rows)), predictions.argmax(1)]
    report["routing"] = {"winner_accuracy_fixed_ties": float((predictions.argmax(1) == quality.argmax(1)).mean()),
                         "mean_per_image_fg_regret": float(regret.mean()), "regret_above_5pp": int((regret > .05).sum())}
    with (args.output / "cv_predictions.csv").open("w", newline="") as stream:
        writer = csv.DictWriter(stream, fieldnames=["image", "date", "scene", "selected", *EXPERTS, "regret"])
        writer.writeheader()
        for i, row in enumerate(rows):
            writer.writerow({"image": row["image"], "date": row["date"], "scene": row["scene"], "selected": selected[i],
                             **dict(zip(EXPERTS, map(float, predictions[i]))), "regret": float(regret[i])})
    final_epochs = [max(1 if s == 0 else 0, int(statistics.median(f["stage_epochs"][s] for f in folds) + .5)) for s in range(2)]
    final_head, _, final_history = fit(x, quality, rows, list(range(len(rows))), durations=final_epochs)
    encoder = backbone(args.weights)
    protocol.update(status="success", final_stage_epochs=final_epochs,
                    completed_at=time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()))
    torch.save({"backbone": encoder.state_dict(), "head": final_head.cpu().state_dict(),
                "expert_order": list(EXPERTS), "stage_epochs": final_epochs, "protocol": protocol}, args.output / "router.pt")
    report.update(final_stage_epochs=final_epochs, final_history=final_history)
    write_json(args.output / "summary.json", report)
    write_json(args.output / "protocol.json", protocol)
    lines = ["# 两阶段课程学习＋收益加权路由", "", protocol["scope"], "",
             "| 方法 | 前景IoU | 背景IoU | mIoU |", "| --- | ---: | ---: | ---: |"]
    for label, result in report["overall"].items():
        lines.append(f"| {label} | {result['foreground_iou']*100:.2f}% | {result['background_iou']*100:.2f}% | {result['miou']*100:.2f}% |")
    lines += ["", "| 场景 | 原KL fg/bg/mIoU | 课程路由 fg/bg/mIoU | pooled fg/bg/mIoU |", "| --- | --- | --- | --- |"]
    def fmt(v):
        return "/".join(f"{v[k]*100:.2f}" for k in ("foreground_iou", "background_iou", "miou"))
    for scene, result in report["by_scene"].items():
        lines.append(f"| {scene} | {fmt(result['previous_kl_cv'])} | {fmt(result['curriculum_cv'])} | {fmt(result['pooled'])} |")
    lines += ["", f"最终头阶段轮次：{final_epochs}。以上为六日期折外预测，非最终头训练集成绩。", ""]
    (args.output / "report.md").write_text("\n".join(lines))
    print("\n".join(lines), flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    for name in ("matrix", "images", "features", "weights", "previous-predictions", "output"):
        parser.add_argument("--" + name, type=Path, required=True)
    parser.add_argument("--device", default="cuda")
    train(parser.parse_args())
