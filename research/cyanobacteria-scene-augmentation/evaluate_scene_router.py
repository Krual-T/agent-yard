#!/usr/bin/env python3
"""Evaluate the V1-train scene classifier as a direct three-expert routing control."""
import argparse
import csv
import json
from pathlib import Path

import numpy as np
import torch

from train_adapted_router import Encoder, make_head, predictions, evaluate
from train_rgb_router import EXPERTS, write_json


def main(args):
    args.output.mkdir(parents=True, exist_ok=False)
    torch.set_num_threads(4)
    rows = [json.loads(line) for line in args.matrix.read_text().splitlines() if line.strip()]
    payload = torch.load(args.checkpoint, map_location="cpu", weights_only=True)
    if set(payload["source_dates"]) & {r["date"] for r in rows}:
        raise ValueError("Scene training dates overlap evaluated dates")
    if set(payload["source_ids"]) & {r["source_id"] for r in rows}:
        raise ValueError("Scene training sources overlap evaluated sources")
    encoder, head = Encoder(payload["kind"]), make_head(768)
    encoder.load_state_dict(payload["encoder"], strict=True)
    head.load_state_dict(payload["head"], strict=True)
    del payload
    cache = torch.load(args.cache, map_location="cpu", weights_only=True)
    if cache["images"] != [r["image"] for r in rows] or cache["kind"] != "siglip2":
        raise ValueError("Expected the aligned fixed SigLIP prefix cache")
    prefix, pooled = cache["prefix"].cuda(), cache["pooled"].cuda()
    encoder, head = encoder.cuda().eval(), head.cuda().eval()
    probs = predictions(encoder, head, prefix, pooled, list(range(len(rows))), True, 8).softmax(1).cpu().numpy()
    report, choices, regret = evaluate(rows, probs, args.previous_predictions)
    report["scope"] = "Direct learned scene-to-expert control; V1 train only scene labels; evaluated on all router development dates, never used for scene training or selection; not final test"
    report["scene_accuracy"] = float(np.mean([m == r["scene"] for m, r in zip(choices, rows)]))
    report["checkpoint"] = str(args.checkpoint)
    with (args.output / "cv_predictions.csv").open("w", newline="") as stream:
        writer = csv.DictWriter(stream, fieldnames=["image", "date", "scene", "selected", *EXPERTS, "regret"])
        writer.writeheader()
        for i, row in enumerate(rows):
            writer.writerow({"image": row["image"], "date": row["date"], "scene": row["scene"],
                             "selected": choices[i], **dict(zip(EXPERTS, map(float, probs[i]))),
                             "regret": float(regret[i])})
    write_json(args.output / "summary.json", report)
    print(json.dumps({"scene_accuracy": report["scene_accuracy"],
                      "routed_metrics": report["overall"]["adapted_cv"], "routing": report["routing"]}), flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    for name in ("checkpoint", "cache", "matrix", "previous-predictions", "output"):
        parser.add_argument("--" + name, type=Path, required=True)
    main(parser.parse_args())
