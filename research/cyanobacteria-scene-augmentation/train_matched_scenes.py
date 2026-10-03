#!/usr/bin/env python3
"""V1 retraining with equal training rounds and scene-specific validation."""
import argparse
import json
import random
import sys
from collections import defaultdict
from pathlib import Path

MODELS = ("pooled", "dark_shadow", "low_contrast", "glare_wave")
LEVELS = ("weak", "medium", "strong")
GROUPS = ("original", *(f"{scene}_{level}" for scene in MODELS[1:] for level in LEVELS))
ROUND_SAMPLES = 3264
ROUND_STEPS = 408


def group_name(filename):
    stem = Path(filename).stem
    return stem.rsplit("__", 1)[1] if "__" in stem else "original"


class BalancedRounds:
    """Cycle through shuffled groups without dropping their unused tail."""
    def __init__(self, names, model, seed=42):
        self.groups = defaultdict(list)
        for index, name in enumerate(names):
            self.groups[group_name(name)].append(index)
        self.quotas = {"original": 816}
        for scene in (MODELS[1:] if model == "pooled" else (model,)):
            for level in LEVELS:
                self.quotas[f"{scene}_{level}"] = 272 if model == "pooled" else 816
        if set(self.groups) != set(self.quotas) or any(len(v) != 821 for v in self.groups.values()):
            raise ValueError("Expected exactly 821 V1 files per sampling group")
        self.rngs = {g: random.Random(seed + 100003 * GROUPS.index(g)) for g in self.groups}
        self.pools = {g: [] for g in self.groups}
        self.order_rng = random.Random(seed + 999983)

    def __len__(self):
        return ROUND_SAMPLES

    def __iter__(self):
        selected = []
        for group, count in self.quotas.items():
            for _ in range(count):
                if not self.pools[group]:
                    self.pools[group] = self.groups[group].copy()
                    self.rngs[group].shuffle(self.pools[group])
                selected.append(self.pools[group].pop())
        self.order_rng.shuffle(selected)
        return iter(selected)


def prepare(args):
    from prototype import read_csv, validate_split
    project, experiment = args.project.resolve(), args.experiment.resolve()
    source = project / "data/scene-experts/nationalday-three-scenes-v1-pooled"
    held = project / "data/scene-experts/v1-heldout-scenes-20261003"
    splits = project / "splits/v1-date-group-s42"
    original = (project / "data/蓝藻-分割/v1/dataset").resolve()
    rows = read_csv(project / "docs/analysis/v1-scene-index/scene_index.csv")
    validate_split(rows, splits)
    for root in (source, held):
        meta = json.loads((root / "manifest.json").read_text())
        if meta["status"] != "complete" or Path(meta["source_dataset"]).resolve() != original:
            raise ValueError("Require completed V1 sources")
    samples = [json.loads(line) for line in (held / "samples.jsonl").read_text().splitlines()]
    validation = [r for r in samples if r["source_split"] == "validation" and r["scene"] != "original"]
    if len(validation) != 1674 or {r["source_image"] for r in validation} != set((splits / "val.txt").read_text().splitlines()):
        raise ValueError("Augmented validation source mismatch")
    if (experiment / "protocol.json").exists():
        raise FileExistsError("Experiment protocol already exists")
    data = experiment / "dataset"
    data.mkdir(parents=True, exist_ok=False)
    for folder in ("images", "masks", "splits"):
        (data / folder).mkdir()
    # Link existing pooled training data and original held-out names. No pixels copied.
    for folder in ("images", "masks"):
        for origin in (source / folder).iterdir():
            (data / folder / origin.name).symlink_to(origin.resolve(strict=True))
    for row in validation:
        for folder, key in (("images", "image"), ("masks", "mask")):
            (data / folder / row[key]).symlink_to((held / folder / row[key]).resolve(strict=True))
    (data / "splits/test.txt").symlink_to((splits / "test.txt").resolve())
    (data / "splits/validation-all.txt").write_text("\n".join(r["image"] for r in validation) + "\n")
    (experiment / "validation_samples.jsonl").write_text("".join(json.dumps(r) + "\n" for r in validation))
    models = {}
    for model in MODELS:
        old = source if model == "pooled" else project / "data/scene-experts/nationalday-three-scenes-v1" / model
        names = (old / "splits/train.txt").read_text().splitlines()
        sampler = BalancedRounds(names, model)
        # Check actual group allocation, deterministic replay, and cycling coverage.
        replay = BalancedRounds(names, model)
        seen = set()
        for _ in range(4):
            chosen = list(sampler)
            if chosen != list(replay) or len(chosen) != ROUND_SAMPLES:
                raise ValueError("Sampling replay or round size mismatch")
            counts = {g: sum(group_name(names[i]) == g for i in chosen) for g in sampler.quotas}
            if counts != sampler.quotas:
                raise ValueError("Sampling ratio mismatch")
            seen.update(chosen)
        if len(seen) != len(names):
            raise ValueError("Cycling sampler failed to cover all train files in four rounds")
        (data / "splits" / f"train-{model}.txt").write_text("\n".join(names) + "\n")
        val = [r["image"] for r in validation if model == "pooled" or r["scene"] == model]
        (data / "splits" / f"val-{model}.txt").write_text("\n".join(val) + "\n")
        models[model] = {"unique_train_files": len(names), "validation_views": len(val), "round_group_counts": sampler.quotas}
    protocol = {"version": "v1-matched-scenes-20261003", "status": "prepared", "models": models,
                "source_dataset": str(original), "dataset": str(data), "initialization": "same E0, fresh optimizer",
                "samples_per_round": ROUND_SAMPLES, "optimizer_steps_per_round": ROUND_STEPS,
                "max_rounds": 60, "max_optimizer_steps": 24480, "patience_rounds": 12,
                "warmup_steps": ROUND_STEPS, "effective_batch": 8, "original_fraction": .25,
                "checkpoint_selection": "foreground IoU on own augmented validation; pooled uses all three scenes",
                "test_policy": "previously inspected test is excluded from training, selection and automatic follow-up evaluation",
                "sampling": "deterministic shuffled cycles per original/scene/strength group; an epoch log means one equal-budget round"}
    (experiment / "protocol.json").write_text(json.dumps(protocol, ensure_ascii=False, indent=2) + "\n")
    sys.path.insert(0, str(project / "src"))
    import torch
    from cyanobacteria_mae import train_segmentation as training
    masks = [original / "masks" / r["mask"] for r in rows if r["split"] == "train"]
    weights = training.load_or_compute_class_weights(masks, experiment / "class_weights.json", torch.device("cpu"))
    protocol["class_weights"] = {"source": "821 original V1 train masks; shared by all models", "values": weights.tolist()}
    (experiment / "protocol.json").write_text(json.dumps(protocol, ensure_ascii=False, indent=2) + "\n")
    print(json.dumps(protocol, ensure_ascii=False), flush=True)


def train(args):
    project, experiment = args.project.resolve(), args.experiment.resolve()
    protocol = json.loads((experiment / "protocol.json").read_text())
    sys.path.insert(0, str(project / "src"))
    import torch
    from cyanobacteria_mae import train_segmentation as training
    data = Path(protocol["dataset"])
    cfg = training.Config(dataset_root=data, image_dirname="images", mask_dirname="masks",
        encoder_name="mit_b3", encoder_weights=None, input_crop_size=896, resize_shorter_side=1536,
        batch_size=2, grad_accum_steps=4, num_workers=6, encoder_lr=3e-5, head_lr=3e-5,
        max_epochs=60, freeze_epochs=0, warmup_epochs=1, early_stop_patience=12,
        checkpoint_dir=project / "checkpoints" / f"exp-20261003-v1-matched-{args.model}",
        train_list=data / "splits" / f"train-{args.model}.txt", val_list=data / "splits" / f"val-{args.model}.txt",
        test_list=data / "splits/test.txt", seed=42, augmentation_profile="geometry",
        selection_metric="foreground_iou", export_onnx=False)
    base_loader, base_write = training.DataLoader, training.write_manifest

    def budget_loader(dataset, **kwargs):
        if kwargs.get("drop_last"):
            if kwargs.get("sampler") is not None:
                raise ValueError("This experiment requires one GPU per model")
            names = [dataset.base.images[i].name for i in dataset.indices]
            kwargs.update(shuffle=False, sampler=BalancedRounds(names, args.model, cfg.seed))
        loader = base_loader(dataset, **kwargs)
        if kwargs.get("drop_last") and len(loader) != ROUND_STEPS * cfg.grad_accum_steps:
            raise ValueError("Unexpected optimizer-step budget")
        return loader

    def shared_weights(mask_paths, cache_path, device, write_cache=True):
        values = protocol["class_weights"]["values"]
        if write_cache:
            cache_path.write_text(json.dumps(protocol["class_weights"], indent=2) + "\n")
        return torch.tensor(values, dtype=torch.float32, device=device)

    def write_manifest(path, manifest):
        manifest["matched_budget"] = {**protocol, "model": args.model,
            "completed_budget_steps": (manifest.get("last_epoch") or 0) * ROUND_STEPS,
            "best_budget_step": (manifest.get("best_epoch") or 0) * ROUND_STEPS}
        if "class_weights" in manifest:
            manifest["class_weights"].update(source="original_v1_train_shared", mask_count=821)
        base_write(path, manifest)

    # Process-local hooks reuse the project's full optimizer/loss/validation/checkpoint loop.
    training.DataLoader = budget_loader
    training.load_or_compute_class_weights = shared_weights
    training.write_manifest = write_manifest
    training.set_seed(cfg.seed)
    print(f"{args.model}: {ROUND_STEPS} updates/round; max 24480; early stop after 12 checks; validation={protocol['models'][args.model]['validation_views']}", flush=True)
    training.run_training(cfg, torch.device("cuda"), init_weights_path=project / "checkpoints/exp-20260828-v1-date-s42-gamma-r1/best.pt")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("mode", choices=("prepare", "train"))
    parser.add_argument("--project", type=Path, required=True)
    parser.add_argument("--experiment", type=Path, required=True)
    parser.add_argument("--model", choices=MODELS)
    args = parser.parse_args()
    if args.mode == "train" and args.model is None:
        parser.error("train requires --model")
    (prepare if args.mode == "prepare" else train)(args)


if __name__ == "__main__":
    main()
