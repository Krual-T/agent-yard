#!/usr/bin/env python3
"""Train V1 pooled and expert models on augmented-only full-dataset epochs."""
import argparse
import json
import sys
from collections import Counter
from pathlib import Path

from train_matched_scenes import LEVELS, MODELS, group_name


class FullEpochBatches:
    """Batch shuffled indices in pairs, merging an odd tail into the last pair."""
    def __init__(self, sampler):
        self.sampler = sampler

    def __len__(self):
        return len(self.sampler) // 2

    def __iter__(self):
        pending = []
        for index in self.sampler:
            pending.append(index)
            if len(pending) == 4:
                yield pending[:2]
                pending = pending[2:]
        if pending:
            yield pending


def prepare(args):
    from prototype import read_csv, validate_split
    project, experiment = args.project.resolve(), args.experiment.resolve()
    pooled = project / "data/scene-experts/nationalday-three-scenes-v1-pooled"
    held = project / "data/scene-experts/v1-heldout-scenes-20261003"
    splits = project / "splits/v1-date-group-s42"
    original = (project / "data/蓝藻-分割/v1/dataset").resolve()
    rows = read_csv(project / "docs/analysis/v1-scene-index/scene_index.csv")
    validate_split(rows, splits)
    for root in (pooled, held):
        meta = json.loads((root / "manifest.json").read_text())
        if meta["status"] != "complete" or Path(meta["source_dataset"]).resolve() != original:
            raise ValueError("Require completed V1 sources")
    samples = [json.loads(line) for line in (held / "samples.jsonl").read_text().splitlines()]
    augmented = {}
    for split, filename, expected in (("validation", "val.txt", 1674), ("test", "test.txt", 1737)):
        selected = [r for r in samples if r["source_split"] == split and r["scene"] != "original"]
        sources = set((splits / filename).read_text().splitlines())
        counts = Counter((r["source_image"], group_name(r["image"])) for r in selected)
        expected_counts = {(name, f"{scene}_{level}"): 1 for name in sources for scene in MODELS[1:] for level in LEVELS}
        if len(selected) != expected or counts != expected_counts:
            raise ValueError(f"Augmented {split} source/scene/strength mismatch")
        augmented[split] = selected
    experiment.mkdir(parents=True, exist_ok=False)
    data = experiment / "dataset"
    for folder in ("images", "masks", "splits"):
        (data / folder).mkdir(parents=True)
    for folder in ("images", "masks"):
        for origin in (pooled / folder).iterdir():
            if group_name(origin.name) != "original":
                (data / folder / origin.name).symlink_to(origin.resolve(strict=True))
    for selected in augmented.values():
        for row in selected:
            for folder, key in (("images", "image"), ("masks", "mask")):
                (data / folder / row[key]).symlink_to((held / folder / row[key]).resolve(strict=True))
    for split, selected in augmented.items():
        (data / "splits" / f"{split}-all.txt").write_text("\n".join(r["image"] for r in selected) + "\n")
        (experiment / f"{split}_samples.jsonl").write_text("".join(json.dumps(r) + "\n" for r in selected))
    models = {}
    for model in MODELS:
        source = pooled if model == "pooled" else project / "data/scene-experts/nationalday-three-scenes-v1" / model
        names = [name for name in (source / "splits/train.txt").read_text().splitlines()
                 if group_name(name) != "original"]
        scenes = MODELS[1:] if model == "pooled" else (model,)
        expected_counts = {f"{s}_{level}": 821 for s in scenes for level in LEVELS}
        if len(names) != len(set(names)) or Counter(map(group_name, names)) != expected_counts:
            raise ValueError(f"Unexpected training files: {model}")
        (data / "splits" / f"train-{model}.txt").write_text("\n".join(names) + "\n")
        counts = {}
        for split, selected in augmented.items():
            subset = [r["image"] for r in selected if model == "pooled" or r["scene"] == model]
            if set(names) & set(subset):
                raise ValueError("Train/held-out filename overlap")
            (data / "splits" / f"{split}-{model}.txt").write_text("\n".join(subset) + "\n")
            counts[f"{split}_views"] = len(subset)
        models[model] = {"unique_train_files": len(names), "train_batches_per_epoch": len(names) // 2,
                         "original_fraction": 0, **counts}
    sys.path.insert(0, str(project / "src"))
    import torch
    from cyanobacteria_mae import train_segmentation as training
    masks = [original / "masks" / r["mask"] for r in rows if r["split"] == "train"]
    weights = training.load_or_compute_class_weights(masks, experiment / "class_weights.json", torch.device("cpu"))
    protocol = {
        "version": "v1-epoch-scenes-20261003", "status": "prepared", "models": models,
        "source_dataset": str(original), "dataset": str(data), "initialization": "same E0, fresh optimizer",
        "epoch_definition": "one shuffled pass over every training file, no replacement or custom sampler",
        "training_drop_last": False,
        "final_training_batch_size": 3,
        "max_epochs": 60, "early_stop_patience_epochs": 12, "validation_every_epochs": 1,
        "warmup_epochs": 1, "batch_size": 2, "grad_accum_steps": 4,
        "checkpoint_selection": "foreground IoU on own augmented validation; pooled uses the union of three scenes",
        "test_policy": "augmented test lists prepared; no test inference during training or automatic validation comparison",
        "class_weights": {"source": "821 original V1 train masks; shared by all models", "values": weights.tolist()},
        "training_description": "四模型只用V1增强图，混合每轮7389张、专家每轮2463张；每轮完整遍历、最多60轮，每轮验证、连续12轮未改善早停。不对齐训练步数，也不宣称系统总计算量相等。",
    }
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
        batch_size=protocol["batch_size"], grad_accum_steps=protocol["grad_accum_steps"], num_workers=6,
        encoder_lr=3e-5, head_lr=3e-5, max_epochs=protocol["max_epochs"], freeze_epochs=0,
        warmup_epochs=protocol["warmup_epochs"], early_stop_patience=protocol["early_stop_patience_epochs"],
        checkpoint_dir=project / "checkpoints" / f"{protocol.get('checkpoint_prefix', 'exp-20261003-v1-epoch')}-{args.model}",
        train_list=data / "splits" / f"train-{args.model}.txt",
        val_list=data / "splits" / f"validation-{args.model}.txt",
        test_list=data / "splits" / f"test-{args.model}.txt", seed=42, augmentation_profile="geometry",
        selection_metric="foreground_iou", export_onnx=False)
    base_loader, base_write = training.DataLoader, training.write_manifest

    def full_epoch_loader(dataset, **kwargs):
        if kwargs.get("drop_last"):
            # ASPP BatchNorm cannot train on one image; keep all images by merging the tail.
            if kwargs.get("sampler") is not None or kwargs["batch_size"] != 2:
                raise ValueError("This experiment requires one GPU per model and paired batches")
            sampler = torch.utils.data.RandomSampler(dataset, generator=kwargs["generator"])
            for key in ("sampler", "shuffle", "batch_size", "drop_last"):
                kwargs.pop(key)
            kwargs["batch_sampler"] = FullEpochBatches(sampler)
        return base_loader(dataset, **kwargs)

    def shared_weights(mask_paths, cache_path, device, write_cache=True):
        if write_cache:
            cache_path.write_text(json.dumps(protocol["class_weights"], indent=2) + "\n")
        return torch.tensor(protocol["class_weights"]["values"], dtype=torch.float32, device=device)

    def write_manifest(path, manifest):
        manifest["epoch_training"] = {**protocol, "model": args.model}
        manifest["training_drop_last"] = False
        if "class_weights" in manifest:
            manifest["class_weights"].update(source="original_v1_train_shared", mask_count=821)
        base_write(path, manifest)

    # Keep the original shuffle and full-epoch loop, including every training image.
    training.DataLoader = full_epoch_loader
    training.load_or_compute_class_weights = shared_weights
    training.write_manifest = write_manifest
    training.set_seed(cfg.seed)
    print(f"{args.model}: full epochs; {protocol['models'][args.model]}; max_epochs={cfg.max_epochs}; patience={cfg.early_stop_patience}", flush=True)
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
