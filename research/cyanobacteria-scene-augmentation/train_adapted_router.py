#!/usr/bin/env python3
"""SigLIP2 or domain MiT: easy head training, then partial backbone adaptation."""
import argparse
import copy
import csv
import json
import statistics
import sys
import time
from pathlib import Path

import cv2
import numpy as np
import torch
from PIL import Image
from torch import nn
from torch.nn import functional as F
from torch.utils.data import Dataset, DataLoader

from train_curriculum_router import BETA, supervision
from train_rgb_router import EXPERTS, global_oracle, read_matrix, read_roi, seed_all, summarize, write_json


def image_tensor(path, kind):
    roi = read_roi(path)
    rgb = np.array(Image.fromarray(roi).resize((384, 384), Image.Resampling.BICUBIC))
    x = torch.from_numpy(rgb.copy()).permute(2, 0, 1).float() / 255
    mean, std = (([.5] * 3, [.5] * 3) if kind == "siglip2" else
                 ([.485, .456, .406], [.229, .224, .225]))
    return (x - torch.tensor(mean)[:, None, None]) / torch.tensor(std)[:, None, None]


class Images(Dataset):
    def __init__(self, rows, directory, kind):
        self.rows, self.directory, self.kind = rows, directory, kind

    def __len__(self):
        return len(self.rows)

    def __getitem__(self, i):
        return image_tensor(self.directory / self.rows[i]["image"], self.kind)


class Encoder(nn.Module):
    def __init__(self, kind, weights=None):
        super().__init__()
        self.kind = kind
        if kind == "siglip2":
            import timm
            self.net = timm.create_model("vit_base_patch16_siglip_384", pretrained=False, num_classes=0)
            self.dim = 768
            if weights:
                # Official Google Big Vision NPZ; timm imports only params/img/.
                self.net.load_pretrained(str(weights))
        else:
            import segmentation_models_pytorch as smp
            self.net = smp.encoders.get_encoder("mit_b3", weights=None)
            self.dim = 512
            if weights:
                from cyanobacteria_mae.train_segmentation import load_model_state
                state = load_model_state(weights, torch.device("cpu"))
                state = {k.removeprefix("net.encoder."): v for k, v in state.items() if k.startswith("net.encoder.")}
                nn.Module.load_state_dict(self.net, state, strict=True)

    def prefix(self, x):
        n = self.net
        if self.kind == "siglip2":
            x = n.norm_pre(n.patch_drop(n._pos_embed(n.patch_embed(x))))
            return n.blocks[:-2](x)
        for stage in (1, 2, 3):
            x = getattr(n, f"patch_embed{stage}")(x)
            x = getattr(n, f"block{stage}")(x)
            x = getattr(n, f"norm{stage}")(x).contiguous()
        return x

    def tail(self, x):
        n = self.net
        if self.kind == "siglip2":
            return n.forward_head(n.norm(n.blocks[-2:](x)), pre_logits=True)
        x = n.norm4(n.block4(n.patch_embed4(x))).contiguous()
        return x.mean(dim=(2, 3))

    def forward(self, x):
        return self.tail(self.prefix(x))

    def tail_modules(self):
        n = self.net
        if self.kind == "siglip2":
            return [n.blocks[-2:], n.norm, n.attn_pool, n.fc_norm]
        return [n.patch_embed4, n.block4, n.norm4]

    def configure_tail(self, train):
        self.requires_grad_(False)
        self.eval()
        if train:
            for module in self.tail_modules():
                module.requires_grad_(True)
                module.train()


def make_head(dim):
    return nn.Sequential(nn.Linear(dim, 128), nn.ReLU(), nn.Dropout(.2), nn.Linear(128, 3))


def pairwise_gaps(quality, background_quality=None):
    """Foreground first; use background only for exact foreground ties."""
    left, right = [0, 0, 1], [1, 2, 2]
    gap = quality[:, left] - quality[:, right]
    if background_quality is not None:
        background_gap = background_quality[:, left] - background_quality[:, right]
        gap = torch.where(gap == 0, background_gap, gap)
    return gap


def pairwise_cost(logits, quality, background_quality=None):
    """All three pairwise ordering losses, weighted by the supplied quality gap."""
    left, right = [0, 0, 1], [1, 2, 2]
    gap = pairwise_gaps(quality, background_quality).to(logits.dtype)
    margin = logits[:, left] - logits[:, right]
    return (gap.abs() * F.softplus(-gap.sign() * margin)).sum(1)


def cost_sensitive_ce(logits, quality):
    """Per-image CE with unnormalized rewards; exact ties have zero loss/gradient."""
    reward = quality - quality.min(dim=1, keepdim=True).values
    return -(reward * F.log_softmax(logits.float(), dim=1)).sum(1)


def cost_sensitive_normalizer(quality):
    """One scalar for the entire stage's training subset, never per-image/batch."""
    reward = quality - quality.min(dim=1, keepdim=True).values
    return reward.sum(1).mean().clamp_min(1e-8)


def routing_supervision(quality, train_idx, args):
    """Keep the legacy top2 curriculum unless quality_range is requested."""
    curriculum = getattr(args, "curriculum", "top2")
    if curriculum == "top2":
        return supervision(quality, train_idx)
    if curriculum != "quality_range":
        raise ValueError(f"Unknown curriculum: {curriculum}")
    threshold = float(getattr(args, "curriculum_gap", .05))
    if not np.isfinite(threshold) or not 0 <= threshold <= 1:
        raise ValueError("curriculum_gap must be a finite IoU gap in [0, 1]")
    train_idx = np.asarray(train_idx, dtype=np.int64)
    q = quality[train_idx]
    ranges = q.max(1) - q.min(1)
    easy_local = np.flatnonzero(ranges >= threshold)
    if not len(easy_local):
        raise ValueError(f"No training images with quality range >= {threshold}")
    # Preserve gain_ce weights when callers choose the new curriculum with that loss.
    top = np.sort(q, axis=1)
    gaps = top[:, -1] - top[:, -2]
    scale = max(float(np.quantile(gaps, .95)), 1e-8)
    weights = 1 + BETA * np.clip(gaps / scale, 0, 1)
    winners = q.argmax(1)
    info = {"curriculum": curriculum, "curriculum_gap": threshold,
            "train_views": len(train_idx), "easy_views": len(easy_local),
            "gap_p95": scale, "weight_mean": float(weights.mean()),
            "easy_winners": {e: int(np.sum(winners[easy_local] == k)) for k, e in enumerate(EXPERTS)},
            "all_winners": {e: int(np.sum(winners == k)) for k, e in enumerate(EXPERTS)}}
    return train_idx[easy_local], weights, info


def amp():
    return torch.autocast("cuda", dtype=torch.bfloat16)


def state_cpu(module):
    return {k: v.detach().cpu().clone() for k, v in module.state_dict().items()}


def trainable_state(encoder):
    names = {k for k, p in encoder.named_parameters() if p.requires_grad}
    return {k: v.detach().cpu().clone() for k, v in encoder.state_dict().items() if k in names}


def predictions(encoder, head, prefix, pooled, indices, adapted, batch_size):
    encoder.eval()
    head.eval()
    outputs = []
    with torch.no_grad():
        for batch in torch.as_tensor(indices, device=pooled.device).split(batch_size):
            if adapted:
                with amp():
                    logits = head(encoder.tail(prefix[batch]))
            else:
                logits = head(pooled[batch].float())
            outputs.append(logits.float())
    return torch.cat(outputs)


def fit(base, prefix, pooled, quality, rows, train_idx, valid_idx, durations, args, label):
    stage2_only = getattr(args, "stage2_only", False)
    initial_head_state = getattr(args, "initial_head_state", None)
    stage2_epochs = getattr(args, "stage2_epochs", 35)
    stage2_tail_lr = getattr(args, "stage2_tail_lr", 1e-5)
    freeze_tail = getattr(args, "freeze_tail", False)
    patience = getattr(args, "patience", 8)
    observer = getattr(args, "epoch_observer", None)
    seed_all(42)
    encoder = copy.deepcopy(base).to(args.device)
    classifier = make_head(encoder.dim).to(args.device)
    if initial_head_state is not None:
        classifier.load_state_dict(initial_head_state)
    if stage2_only:
        # No easy-subset requirement when stage one is skipped (including ties).
        train_q = quality[np.asarray(train_idx, dtype=np.int64)]
        top = np.sort(train_q, axis=1)
        gaps = top[:, -1] - top[:, -2]
        scale = max(float(np.quantile(gaps, .95)), 1e-8)
        fit_weights = 1 + BETA * np.clip(gaps / scale, 0, 1)
        easy = None
        sup = {"curriculum": "stage2_only", "train_views": len(train_idx),
               "gap_p95": scale, "weight_mean": float(fit_weights.mean())}
    else:
        easy, fit_weights, sup = routing_supervision(quality, train_idx, args)
    # Keep validation's original fg-IoU labels when only the training reward changes.
    labels = torch.as_tensor(quality.argmax(1), device=args.device)
    objective_quality = getattr(args, "objective_quality", None)
    background_quality = getattr(args, "background_quality", None)
    if background_quality is not None:
        if objective_quality is not None or getattr(args, "loss", None) != "pairwise_cost":
            raise ValueError("Background tie supervision requires foreground pairwise training")
        if background_quality.shape != quality.shape or not np.isfinite(background_quality).all():
            raise ValueError("Background quality must be finite and match foreground quality")
    if objective_quality is not None:
        if not stage2_only or getattr(args, "loss", None) != "pairwise_cost":
            raise ValueError("Objective quality override requires stage2-only pairwise training")
        if objective_quality.shape != quality.shape or not np.isfinite(objective_quality).all():
            raise ValueError("Objective quality must be finite and match the foreground quality matrix")
    # Test ties before FP32 rounding: nearby but unequal IoUs must keep their order.
    quality_dtype = torch.float64 if background_quality is not None else torch.float32
    quality_tensor = torch.as_tensor(quality if objective_quality is None else objective_quality,
                                     dtype=quality_dtype, device=args.device)
    background_tensor = (None if background_quality is None else
                         torch.as_tensor(background_quality, dtype=torch.float64, device=args.device))
    objective = getattr(args, "loss", "gain_ce")
    if objective not in ("gain_ce", "pairwise_cost", "cost_sensitive_ce"):
        raise ValueError(f"Unknown routing loss: {objective}")
    weights = torch.zeros(len(rows), device=args.device)
    weights[train_idx] = torch.as_tensor(fit_weights, dtype=torch.float32, device=args.device)
    epochs_selected, histories = [], []
    for stage, cap in enumerate((15, 35)):
        if stage2_only and stage == 0:
            continue
        seed_all(42 + stage)
        encoder.configure_tail(stage == 1)
        if stage == 1 and freeze_tail:
            encoder.requires_grad_(False)
        groups = [{"params": classifier.parameters(), "lr": 1e-3 if stage == 0 else 1e-4}]
        if stage == 1 and not freeze_tail:
            groups.append({"params": [p for p in encoder.parameters() if p.requires_grad], "lr": stage2_tail_lr})
        optimizer = torch.optim.AdamW(groups, weight_decay=1e-4)
        # Keep the original 35-epoch stage-two horizon even for a shorter run.
        scheduler = torch.optim.lr_scheduler.LambdaLR(optimizer, lambda e: .1 + .9 * (1 + np.cos(np.pi * e / cap)) / 2)
        indices = torch.as_tensor(easy if stage == 0 else train_idx, device=args.device)
        mean_weight = weights[indices].mean()
        if objective == "pairwise_cost":
            q = quality_tensor[indices]
            bg = None if background_tensor is None else background_tensor[indices]
            normalizer = pairwise_gaps(q, bg).float().abs().sum(1).mean().clamp_min(1e-8)
        elif objective == "cost_sensitive_ce":
            normalizer = cost_sensitive_normalizer(quality_tensor[indices])
        else:
            normalizer = mean_weight
        best_key, best_epoch, stale, best = (-float("inf"), -float("inf")), 0, 0, None
        history = []
        limit = durations[stage] if durations else (stage2_epochs if stage == 1 else cap)
        if stage == 1 and (valid_idx is not None or observer is not None):
            # Evaluate the inherited head through the same BF16 tail path as
            # subsequent epochs; a failed fine-tune must not displace it.
            validation_logits = None
            entry = {"epoch": 0, "train_loss": None, "lr": [g["lr"] for g in optimizer.param_groups]}
            if valid_idx is not None:
                validation_logits = predictions(encoder, classifier, prefix, pooled, valid_idx, True, args.batch_size)
                chosen = validation_logits.argmax(1).cpu().numpy()
                metrics = summarize([rows[i] for i in valid_idx], [EXPERTS[k] for k in chosen])
                ce = F.cross_entropy(validation_logits, labels[valid_idx]).item()
                best_key = (metrics["foreground_iou"], -ce)
                best = {"head": state_cpu(classifier), "tail": trainable_state(encoder)}
                entry["validation"] = {k: metrics[k] for k in ("foreground_iou", "background_iou", "miou")} | {"ce": ce}
            history.append(entry)
            if observer is not None:
                observer(stage=stage + 1, epoch=0, encoder=encoder, head=classifier, entry=entry,
                         normalizer=float(normalizer), validation_logits=validation_logits, selected_epoch=best_epoch)
        for epoch in range(1, limit + 1):
            start = time.perf_counter()
            actual_lr = [g["lr"] for g in optimizer.param_groups]
            encoder.configure_tail(stage == 1)
            if stage == 1 and freeze_tail:
                encoder.requires_grad_(False)
            classifier.train()
            order = indices[torch.randperm(len(indices), device=args.device)]
            loss_sum = 0.
            for group in order.split(64):
                optimizer.zero_grad(set_to_none=True)
                for batch in group.split(args.batch_size if stage == 1 else 64):
                    if stage == 1:
                        with amp():
                            logits = classifier(encoder.tail(prefix[batch]))
                    else:
                        logits = classifier(pooled[batch].float())
                    if objective == "pairwise_cost":
                        if background_tensor is None:
                            losses = pairwise_cost(logits.float(), quality_tensor[batch]) / normalizer
                        else:
                            losses = pairwise_cost(logits.float(), quality_tensor[batch], background_tensor[batch]) / normalizer
                    elif objective == "cost_sensitive_ce":
                        losses = cost_sensitive_ce(logits.float(), quality_tensor[batch]) / normalizer
                    else:
                        losses = F.cross_entropy(logits.float(), labels[batch], reduction="none") * weights[batch] / normalizer
                    loss = losses.sum() / len(group)
                    if not torch.isfinite(loss):
                        raise RuntimeError(f"Nonfinite loss {label} stage={stage+1} epoch={epoch}")
                    loss.backward()
                    loss_sum += loss.item() * len(group)
                optimizer.step()
            scheduler.step()
            entry = {"epoch": epoch, "train_loss": loss_sum / len(indices), "lr": actual_lr}
            validation_logits = None
            if valid_idx is not None:
                logits = predictions(encoder, classifier, prefix, pooled, valid_idx, stage == 1, args.batch_size)
                validation_logits = logits
                chosen = logits.argmax(1).cpu().numpy()
                metrics = summarize([rows[i] for i in valid_idx], [EXPERTS[k] for k in chosen])
                ce = F.cross_entropy(logits, labels[valid_idx]).item()
                entry["validation"] = {k: metrics[k] for k in ("foreground_iou", "background_iou", "miou")}
                entry["validation"]["ce"] = ce
                key = (metrics["foreground_iou"], -ce)
                if key > best_key:
                    best_key, best_epoch, stale = key, epoch, 0
                    best = {"head": state_cpu(classifier), "tail": trainable_state(encoder)}
                else:
                    stale += 1
            entry["seconds"] = time.perf_counter() - start
            history.append(entry)
            print(json.dumps({"fit": label, "stage": stage + 1, **entry}), flush=True)
            if observer is not None:
                # Observers own RNG preservation; restore train/eval modes next epoch.
                observer(stage=stage + 1, epoch=epoch, encoder=encoder, head=classifier, entry=entry,
                         normalizer=float(normalizer), validation_logits=validation_logits,
                         selected_epoch=best_epoch if valid_idx is not None else epoch)
            if valid_idx is not None and patience > 0 and stale >= patience:
                break
        if valid_idx is not None:
            classifier.load_state_dict(best["head"])
            encoder.load_state_dict(best["tail"], strict=False)
        epochs_selected.append(best_epoch if valid_idx is not None else limit)
        histories.append({"stage": stage + 1, "views": len(indices), "objective": objective,
                          "normalizer": float(normalizer),
                          "selected_epoch": epochs_selected[-1], "epochs": history})
    encoder.eval()
    classifier.eval()
    return encoder, classifier, epochs_selected, {"supervision": sup, "stages": histories}


def extract(base, rows, args):
    encoder = copy.deepcopy(base).to(args.device).eval()
    encoder.requires_grad_(False)
    loader = DataLoader(Images(rows, args.images, args.kind), batch_size=args.batch_size, shuffle=False,
                        num_workers=4, pin_memory=True)
    prefix, pooled = None, None
    offset = 0
    checked = False
    start = time.perf_counter()
    with torch.no_grad():
        for i, x in enumerate(loader):
            x = x.to(args.device)
            with amp():
                p = encoder.prefix(x)
                f = encoder.tail(p)
                if not checked:
                    original = (encoder.net(x) if args.kind == "siglip2" else
                                encoder.net(x)[-1].mean(dim=(2, 3)))
                    torch.testing.assert_close(f, original, rtol=0, atol=0)
                    checked = True
            if not torch.isfinite(p).all() or not torch.isfinite(f).all():
                raise RuntimeError("Nonfinite pretrained features")
            if prefix is None:
                # Allocate once: the 7389-view pretraining cache is about 13 GB;
                # retaining batch parts plus torch.cat would double peak RAM.
                prefix = torch.empty((len(rows), *p.shape[1:]), dtype=p.dtype)
                pooled = torch.empty((len(rows), *f.shape[1:]), dtype=torch.float32)
            prefix[offset:offset + len(x)].copy_(p.cpu())
            pooled[offset:offset + len(x)].copy_(f.float().cpu())
            offset += len(x)
            if i % 20 == 0:
                print(f"prefix {min((i+1)*args.batch_size,len(rows))}/{len(rows)}", flush=True)
    torch.save({"images": [r["image"] for r in rows], "prefix": prefix, "pooled": pooled,
                "kind": args.kind}, args.output / "frozen_prefix.pt")
    print(f"prefix extraction {time.perf_counter()-start:.1f}s; shape={list(prefix.shape)}", flush=True)
    return prefix.to(args.device), pooled.to(args.device)


def evaluate(rows, probs, previous_path):
    quality = np.asarray([[r["performance"][m]["foreground_iou"] for m in EXPERTS] for r in rows])
    selected = [EXPERTS[k] for k in probs.argmax(1)]
    with previous_path.open() as stream:
        previous = {r["image"]: r["selected"] for r in csv.DictReader(stream)}
    selections = {"adapted_cv": selected, "resnet_curriculum_cv": [previous[r["image"]] for r in rows],
                  "pooled": ["pooled"] * len(rows), **{m: [m] * len(rows) for m in EXPERTS},
                  "same_scene": [r["scene"] for r in rows],
                  "image_iou_oracle": [EXPERTS[k] for k in quality.argmax(1)], "global_fg_oracle": global_oracle(rows)}
    report = {"overall": {k: summarize(rows, v) for k, v in selections.items()}, "by_scene": {}, "by_date": {}}
    for col, key in (("scene", "by_scene"), ("date", "by_date")):
        for value in sorted({r[col] for r in rows}):
            idx = [i for i, r in enumerate(rows) if r[col] == value]
            report[key][value] = {k: summarize([rows[i] for i in idx], [v[i] for i in idx]) for k, v in selections.items()}
    regret = quality.max(1) - quality[np.arange(len(rows)), probs.argmax(1)]
    report["routing"] = {"winner_accuracy_fixed_ties": float((quality.argmax(1) == probs.argmax(1)).mean()),
                         "mean_per_image_fg_regret": float(regret.mean()), "regret_above_5pp": int((regret > .05).sum())}
    return report, selected, regret


def checkpoint(path, encoder, classifier, protocol, **metadata):
    torch.save({"kind": encoder.kind, "encoder": state_cpu(encoder), "head": state_cpu(classifier),
                "expert_order": list(EXPERTS), "protocol": protocol, **metadata}, path)


def train(args):
    args.output.mkdir(parents=True, exist_ok=False)
    sys.path.insert(0, str(args.project / "src"))
    torch.set_num_threads(4)
    cv2.setNumThreads(1)
    seed_all(42)
    rows = read_matrix(args.matrix, args.images)
    quality = np.asarray([[r["performance"][m]["foreground_iou"] for m in EXPERTS] for r in rows])
    base = Encoder(args.kind, args.weights).eval()
    if args.encoder_init:
        initial = torch.load(args.encoder_init, map_location="cpu", weights_only=True)
        if initial["kind"] != args.kind:
            raise ValueError("Scene-pretrained encoder kind differs from router")
        if set(initial["source_dates"]) & {r["date"] for r in rows}:
            raise ValueError("Scene pretraining overlaps router development dates")
        if set(initial["source_ids"]) & {r["source_id"] for r in rows}:
            raise ValueError("Scene pretraining overlaps router development sources")
        base.load_state_dict(initial["encoder"], strict=True)
        del initial
    base.configure_tail(True)
    protocol = {"status": "extracting_prefix", "kind": args.kind, "weights": str(args.weights),
                "encoder_init": str(args.encoder_init) if args.encoder_init else None,
                "views": len(rows), "source_images": len({r["source_id"] for r in rows}),
                "trainable_encoder_parameters": sum(p.numel() for p in base.parameters() if p.requires_grad),
                "trainable_encoder_names": [k for k, p in base.named_parameters() if p.requires_grad],
                "preprocessing": "same 896 center ROI, PIL bicubic384, SigLIP mean/std0.5 or MiT ImageNet",
                "head": f"{base.dim}->128 ReLU Dropout0.2->3", "seed": 42,
                "candidate_experts": list(EXPERTS), "pooled": "baseline only; MiT initialization donor only",
                "curriculum": "positive top2 gap upper half per winner within current training subset; stage1 simple, stage2 all",
                "objective": args.loss,
                "loss": ("all 3 pairs: abs(q_i-q_j)*softplus(-sign(q_i-q_j)*(z_i-z_j)); divide by mean sum of pair gaps in current training stage; ties contribute zero"
                         if args.loss == "pairwise_cost" else
                         "winner CE times 1+4*clip(gap/train_gap_p95,0,1); stage mean-weight normalization"),
                "stage1": "frozen encoder, head lr1e-3, max15 epochs",
                "stage2": "SigLIP last2blocks+output norm+attention pooling or MiT stage4; encoder lr1e-5 head lr1e-4 max35",
                "optimizer": "AdamW wd1e-4, effective batch64, epoch cosine to 0.1 initial lr, patience8",
                "microbatch": args.batch_size, "precision": "bfloat16 autocast, FP32 weights and loss",
                "selection": "inner aggregate routed fgIoU, exact tie by CE; stage2 includes inherited epoch0 via identical BF16 tail path; may select zero fine-tuning epochs",
                "split": "six outer dates; cyclic next inner date; four-date inner training then five-date refit",
                "initialization": "independent pretrained encoder and seed42 head for every fit; only stage2 inherits stage1",
                "cache": "only fixed eval-mode prefix shared across folds; trained tail reset every fit",
                "scope": "development CV; segmentation checkpoint selection and earlier method development used these dates; not final test; test unopened"}
    write_json(args.output / "protocol.json", protocol)
    prefix, pooled = extract(base, rows, args)
    base.configure_tail(False)
    protocol["status"] = "training_cv"
    write_json(args.output / "protocol.json", protocol)
    dates = sorted({r["date"] for r in rows})
    probabilities = np.zeros((len(rows), 3), dtype=np.float32)
    coverage = np.zeros(len(rows), dtype=np.int64)
    folds = []
    for f, held in enumerate(dates):
        inner = dates[(f+1) % len(dates)]
        train_idx = [i for i, r in enumerate(rows) if r["date"] not in (held, inner)]
        valid_idx = [i for i, r in enumerate(rows) if r["date"] == inner]
        refit_idx = [i for i, r in enumerate(rows) if r["date"] != held]
        outer_idx = [i for i, r in enumerate(rows) if r["date"] == held]
        enc, gate, epochs, inner_history = fit(base, prefix, pooled, quality, rows, train_idx, valid_idx, None, args, f"fold{f+1}_inner")
        del enc, gate
        enc, gate, _, refit_history = fit(base, prefix, pooled, quality, rows, refit_idx, None, epochs, args, f"fold{f+1}_refit")
        probabilities[outer_idx] = predictions(enc, gate, prefix, pooled, outer_idx, True, args.batch_size).softmax(1).cpu().numpy()
        coverage[outer_idx] += 1
        checkpoint(args.output / f"router_without_{held}.pt", enc, gate, protocol, heldout_date=held, stage_epochs=epochs)
        folds.append({"outer_date": held, "inner_date": inner, "stage_epochs": epochs,
                      "inner_history": inner_history, "refit_history": refit_history})
        write_json(args.output / "folds.json", folds)
        np.save(args.output / "partial_probabilities.npy", probabilities)
        print(f"FOLD_COMPLETE {f+1}/6 held={held} stage_epochs={epochs}", flush=True)
        del enc, gate
    assert np.all(coverage == 1)
    report, selected, regret = evaluate(rows, probabilities, args.previous_predictions)
    report.update(scope=protocol["scope"], folds=folds)
    with (args.output / "cv_predictions.csv").open("w", newline="") as stream:
        writer = csv.DictWriter(stream, fieldnames=["image", "date", "scene", "selected", *EXPERTS, "regret"])
        writer.writeheader()
        for i, row in enumerate(rows):
            writer.writerow({"image": row["image"], "date": row["date"], "scene": row["scene"], "selected": selected[i],
                             **dict(zip(EXPERTS, map(float, probabilities[i]))), "regret": float(regret[i])})
    write_json(args.output / "summary.json", report)
    final_epochs = [max(1 if s == 0 else 0, int(statistics.median(f["stage_epochs"][s] for f in folds) + .5)) for s in range(2)]
    enc, gate, _, final_history = fit(base, prefix, pooled, quality, rows, list(range(len(rows))), None, final_epochs, args, "final")
    # Deployment parity and compute-only batch-one route latency, excluding image I/O.
    x = image_tensor(args.images / rows[0]["image"], args.kind)[None].to(args.device)
    enc.eval()
    gate.eval()
    with torch.no_grad(), amp():
        from_image = gate(enc(x)).float()
        from_cache = gate(enc.tail(prefix[:1])).float()
        torch.testing.assert_close(from_image, from_cache, rtol=.025, atol=.025)
        for _ in range(5):
            gate(enc(x))
        torch.cuda.synchronize()
        times = []
        for _ in range(20):
            start = time.perf_counter()
            gate(enc(x))
            torch.cuda.synchronize()
            times.append((time.perf_counter()-start)*1000)
    report.update(final_stage_epochs=final_epochs, final_history=final_history,
                  deployment={"cache_vs_image_max_logit_error": float((from_image-from_cache).abs().max()),
                              "batch1_gpu_route_median_ms": statistics.median(times),
                              "latency_scope": "preprocessed RGB tensor through full encoder and head; no segmentation or I/O"})
    protocol.update(status="success", final_stage_epochs=final_epochs,
                    completed_at=time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()))
    checkpoint(args.output / "router.pt", enc, gate, protocol, stage_epochs=final_epochs)
    write_json(args.output / "summary.json", report)
    write_json(args.output / "protocol.json", protocol)
    lines = [f"# {args.kind} 部分解冻路由", "", protocol["scope"], "",
             "| 方法 | 前景IoU | 背景IoU | mIoU |", "| --- | ---: | ---: | ---: |"]
    for label, v in report["overall"].items():
        lines.append(f"| {label} | {v['foreground_iou']*100:.2f}% | {v['background_iou']*100:.2f}% | {v['miou']*100:.2f}% |")
    lines += ["", "| 场景 | 前景IoU | 背景IoU | mIoU |", "| --- | ---: | ---: | ---: |"]
    for scene, vals in report["by_scene"].items():
        v = vals["adapted_cv"]
        lines.append(f"| {scene} | {v['foreground_iou']*100:.2f}% | {v['background_iou']*100:.2f}% | {v['miou']*100:.2f}% |")
    lines += ["", f"最终阶段轮数{final_epochs}；单张GPU路由中位耗时{statistics.median(times):.2f}ms。", ""]
    (args.output / "report.md").write_text("\n".join(lines))
    print("\n".join(lines), flush=True)


def predict(args):
    sys.path.insert(0, str(args.project / "src"))
    from cyanobacteria_mae.train_segmentation import DeepLabV3PlusMitNet, load_model_state, set_seed
    import albumentations as A
    set_seed(42)
    torch.set_num_threads(4)
    payload = torch.load(args.router, map_location="cpu", weights_only=True)
    enc = Encoder(payload["kind"])
    enc.load_state_dict(payload["encoder"], strict=True)
    gate = make_head(enc.dim)
    gate.load_state_dict(payload["head"], strict=True)
    enc, gate = enc.to(args.device).eval(), gate.to(args.device).eval()
    x = image_tensor(args.image, payload["kind"])[None].to(args.device)
    with torch.no_grad(), amp():
        probabilities = gate(enc(x)).float().softmax(1)[0].cpu()
    chosen = EXPERTS[int(probabilities.argmax())]
    checkpoint_path = args.project / "checkpoints" / f"exp-20261004-v1-mechanism-{chosen}" / "best.pt"
    expert = DeepLabV3PlusMitNet("mit_b3", encoder_weights=None).to(args.device)
    expert.load_state_dict(load_model_state(checkpoint_path, torch.device(args.device)), strict=True)
    expert.eval()
    roi = read_roi(args.image)
    tensor = torch.from_numpy(A.Normalize()(image=roi)["image"]).permute(2, 0, 1)[None].to(args.device)
    with torch.no_grad(), torch.autocast("cuda", dtype=torch.float16):
        mask = expert(tensor).argmax(1)[0].cpu().numpy().astype(np.uint8)
    args.output.mkdir(parents=True, exist_ok=False)
    Image.fromarray(roi).save(args.output / "visible_crop.png")
    Image.fromarray(mask * 255).save(args.output / "mask.png")
    result = {"kind": payload["kind"], "chosen_expert": chosen,
              "weights": dict(zip(EXPERTS, map(float, probabilities))), "executed_segmentation_experts": 1,
              "mask_scope": "896x896 center ROI; not full-image area"}
    write_json(args.output / "prediction.json", result)
    print(json.dumps(result), flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    subs = parser.add_subparsers(dest="mode", required=True)
    p = subs.add_parser("train")
    p.add_argument("--kind", choices=("siglip2", "mit_b3"), required=True)
    for name in ("matrix", "images", "weights", "previous-predictions"):
        p.add_argument("--" + name, type=Path, required=True)
    p.add_argument("--batch-size", type=int, default=8)
    p.add_argument("--loss", choices=("gain_ce", "pairwise_cost"), default="gain_ce")
    p.add_argument("--encoder-init", type=Path, help="V1-train-only scene-pretrained encoder; head is reset")
    p = subs.add_parser("predict")
    p.add_argument("--router", type=Path, required=True)
    p.add_argument("--image", type=Path, required=True)
    for p in subs.choices.values():
        p.add_argument("--project", type=Path, required=True)
        p.add_argument("--output", type=Path, required=True)
        p.add_argument("--device", default="cuda")
    args = parser.parse_args()
    (train if args.mode == "train" else predict)(args)
