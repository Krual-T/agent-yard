#!/usr/bin/env python3
"""Link the existing V1 scene datasets into a deduplicated pooled dataset."""
import argparse
import json
from datetime import datetime, timezone
from pathlib import Path


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    source = args.source.resolve()
    metadata = json.loads((source / "manifest.json").read_text())
    if metadata["status"] != "complete" or Path(metadata["source_dataset"]).parts[-2:] != ("v1", "dataset"):
        raise ValueError("Require completed V1 augmentation dataset")
    split_dir = Path(metadata["source_split_dir"])
    train = set()
    for scene in metadata["scenes"]:
        train.update((source / scene / "splits/train.txt").read_text().splitlines())
    expected = metadata["train_sources"] + metadata["total_augmented"]
    held_out = set()
    for filename in ("val.txt", "test.txt"):
        held_out.update((split_dir / filename).read_text().splitlines())
    if len(train) != expected or train & held_out:
        raise ValueError("Unexpected pooled train membership")
    output = args.output.resolve()
    output.mkdir(parents=True, exist_ok=False)
    for folder in ("images", "masks", "splits"):
        (output / folder).mkdir()
    for scene in metadata["scenes"]:
        for folder in ("images", "masks"):
            for origin in sorted((source / scene / folder).iterdir()):
                target = output / folder / origin.name
                resolved = origin.resolve(strict=True)
                if target.is_symlink():
                    if target.resolve() != resolved:
                        raise ValueError(f"Different sources share filename: {target}")
                else:
                    target.symlink_to(resolved)
    (output / "splits/train.txt").write_text("\n".join(sorted(train)) + "\n")
    for filename in ("val.txt", "test.txt"):
        (output / "splits" / filename).symlink_to((split_dir / filename).resolve())
    manifest = {
        "status": "complete", "created_at": datetime.now(timezone.utc).isoformat(),
        "source_augmentation": str(source), "source_dataset": metadata["source_dataset"],
        "source_split_dir": str(split_dir), "train_count": len(train),
        "original_count": metadata["train_sources"], "augmented_count": metadata["total_augmented"],
        "validation": metadata["validation"], "test": metadata["test"],
        "sampling": "Uniform over unique train files: original 10%, each scene 30%",
        "pixel_policy": "Links only; no image or mask pixels opened; V2 not used",
    }
    (output / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n")
    print(json.dumps(manifest, ensure_ascii=False), flush=True)


if __name__ == "__main__":
    main()
