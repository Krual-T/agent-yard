#!/usr/bin/env python3
"""Re-infer up to eight selected cases and plot RGB, GT and expert error masks.

Run in the existing segmentation environment, alongside train_rgb_router.py.
Only --output (which must not exist) is written. No router is loaded: supplied
probabilities/choices are annotations, not newly computed or calibrated scores.
"""
from __future__ import annotations

import argparse
import json
import math
import os
from pathlib import Path
import sys
import textwrap
import warnings


EXPERTS = ("dark_shadow", "low_contrast", "glare_wave")
COUNTS = ("tn", "fp", "fn", "tp")
DATASET = Path("experiments/v1-mechanism-scenes-20261004/dataset")


def write_json(path, value):
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2, allow_nan=False) + "\n",
                    encoding="utf-8")


def scores(counts):
    tn, fp, fn, tp = (counts[k] for k in COUNTS)
    fg = tp / (tp + fp + fn) if tp + fp + fn else 0.0
    bg = tn / (tn + fp + fn) if tn + fp + fn else 0.0
    return {"foreground_iou": fg, "background_iou": bg, "miou": (fg + bg) / 2}


def load_cases(path):
    cases = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(cases, list) or not 1 <= len(cases) <= 8:
        raise ValueError("cases must be a JSON list containing 1 to 8 cases")
    for i, case in enumerate(cases):
        required = {"image", "source_id", "date", "scene", "level", "selected",
                    "performance", "probabilities", "global_choice", "purpose"}
        if not isinstance(case, dict) or required - case.keys():
            raise ValueError(f"Case {i}: missing required fields {sorted(required)}")
        # Dataset and matrix use flat augmented names, not arbitrary paths.
        name = case["image"]
        if not isinstance(name, str) or Path(name).name != name or name in ("", ".", ".."):
            raise ValueError(f"Case {i}: image must be a dataset filename")
        expected_stem = f"{case['source_id']}__{case['scene']}_{case['level']}"
        if Path(name).stem != expected_stem:
            raise ValueError(f"Case {i}: image/source/scene/level disagree")
        if case["scene"] not in EXPERTS or case["level"] not in ("weak", "medium", "strong"):
            raise ValueError(f"Case {i}: unknown scene or level")
        if case["selected"] not in EXPERTS or case["global_choice"] not in EXPERTS:
            raise ValueError(f"Case {i}: selected/global_choice must name a candidate expert")
        if not isinstance(case["purpose"], str):
            raise ValueError(f"Case {i}: purpose must be text")
        for expert in EXPERTS:
            perf = case["performance"][expert]
            c = perf["confusion"]
            if any(type(c[k]) is not int or c[k] < 0 for k in COUNTS):
                raise ValueError(f"Case {i}/{expert}: confusion counts must be nonnegative integers")
            if not sum(c[k] for k in COUNTS):
                raise ValueError(f"Case {i}/{expert}: empty confusion")
            for label, value in (("foreground_iou", perf["foreground_iou"]),
                                 ("probability", case["probabilities"][expert])):
                if not math.isfinite(float(value)) or not 0 <= float(value) <= 1:
                    raise ValueError(f"Case {i}/{expert}: {label} must be in [0,1]")
        if not math.isclose(sum(float(case["probabilities"][e]) for e in EXPERTS),
                            1.0, abs_tol=1e-5, rel_tol=0):
            raise ValueError(f"Case {i}: three probabilities must sum to one")
    return cases


def compare_performance(reference, observed):
    """Exact integer audit; tiny floating ratio rounding is checked separately."""
    computed = scores(observed)
    expected = reference["confusion"]
    delta = {k: observed[k] - expected[k] for k in COUNTS}
    supplied_fg = float(reference["foreground_iou"])
    counts_match = all(v == 0 for v in delta.values())
    iou_match = math.isclose(computed["foreground_iou"], supplied_fg,
                             rel_tol=0, abs_tol=1e-12)
    input_consistent = math.isclose(scores(expected)["foreground_iou"], supplied_fg,
                                   rel_tol=0, abs_tol=1e-12)
    return {
        "status": "exact_counts_and_iou_match" if counts_match and iou_match else "mismatch",
        "confusion_match": counts_match, "foreground_iou_match_at_1e_12": iou_match,
        "input_iou_consistent_with_input_counts": input_consistent,
        "expected": reference, "observed": {"confusion": observed, **computed},
        "confusion_delta_observed_minus_expected": delta,
        "foreground_iou_delta_pp": 100 * (computed["foreground_iou"] - supplied_fg),
        "gt_foreground_count_match": observed["tp"] + observed["fn"] == expected["tp"] + expected["fn"],
        "total_pixel_count_match": sum(observed.values()) == sum(expected[k] for k in COUNTS),
    }


def confusion_counts(target, prediction):
    import numpy as np
    if target.shape != prediction.shape or target.ndim != 2:
        raise ValueError("Prediction and GT must be aligned two-dimensional masks")
    if not np.isin(target, (0, 1)).all() or not np.isin(prediction, (0, 1)).all():
        raise ValueError("Expected binary masks")
    counts = np.bincount((target.astype(np.uint8) * 2 + prediction).ravel(), minlength=4)
    return dict(zip(COUNTS, map(int, counts)))


def load_view(project, case):
    import cv2
    import numpy as np
    from PIL import Image
    from train_rgb_router import read_roi, roi_transform

    image_path = project / DATASET / "images" / case["image"]
    mask_path = project / DATASET / "masks" / (Path(case["image"]).stem + ".png")
    # Same decoding and threshold as CyanobacteriaSegDataset/TransformedSubset.
    with Image.open(image_path) as stream:
        rgb = np.asarray(stream.convert("RGB"))
    with Image.open(mask_path) as stream:
        raw_mask = np.asarray(stream.convert("L"))
    if rgb.shape[:2] != raw_mask.shape:
        raise ValueError(f"RGB/GT geometry differs: {case['image']}")
    transform = roi_transform()
    for step in transform.transforms:
        if getattr(step, "mask_interpolation", cv2.INTER_NEAREST) != cv2.INTER_NEAREST:
            raise ValueError("roi_transform no longer uses nearest-neighbor mask interpolation")
    pair = transform(image=rgb, mask=raw_mask)
    roi, raw_gt = pair["image"], pair["mask"]
    threshold = 127 if raw_gt.max() > 1 else 0.5
    gt = (raw_gt > threshold).astype(np.uint8)
    if roi.shape != (896, 896, 3) or gt.shape != (896, 896):
        raise ValueError("Expected the fixed 896x896 expert ROI")
    # Router training uses OpenCV JPEG decoding, not the PIL evaluation reader.
    router_roi = read_roi(image_path)
    router_rgb = np.asarray(Image.fromarray(router_roi).resize((384, 384), Image.Resampling.BICUBIC))
    reader_delta = np.abs(roi.astype(np.int16) - router_roi.astype(np.int16))
    return {"roi": roi, "gt": gt, "router_rgb": router_rgb, "predictions": {},
            "audit": {"image_path": str(image_path), "mask_path": str(mask_path),
                      "original_shape": list(rgb.shape), "roi_shape": list(roi.shape),
                      "mask_threshold_after_crop": threshold,
                      "gt_foreground_pixels": int(gt.sum()),
                      "pil_vs_router_cv2_roi": {
                          "different_pixels": int(np.any(reader_delta != 0, axis=2).sum()),
                          "max_channel_difference": int(reader_delta.max())}}}


def configure_font(font_path):
    from matplotlib import font_manager, rcParams
    if font_path:
        font_manager.fontManager.addfont(str(font_path))
        name = font_manager.FontProperties(fname=str(font_path)).get_name()
    else:
        available = {f.name for f in font_manager.fontManager.ttflist}
        name = next((n for n in ("Noto Sans CJK SC", "Noto Sans CJK JP", "Source Han Sans SC",
                                  "WenQuanYi Zen Hei", "WenQuanYi Micro Hei", "SimHei",
                                  "Microsoft YaHei", "Arial Unicode MS") if n in available), "DejaVu Sans")
    rcParams["font.family"] = [name, "DejaVu Sans"]
    rcParams["axes.unicode_minus"] = False
    return name


def plot_case(case, view, audit, output, pdf):
    import matplotlib.pyplot as plt
    from matplotlib.colors import ListedColormap
    from matplotlib.patches import Patch
    from PIL import Image

    folder = output / audit["case_id"]
    folder.mkdir()
    Image.fromarray(view["roi"]).save(folder / "rgb896.png")
    Image.fromarray(view["router_rgb"]).save(folder / "router384.png")
    Image.fromarray(view["gt"] * 255).save(folder / "gt.png")
    fig, axes = plt.subplots(1, 6, figsize=(22, 6.2))
    fig.subplots_adjust(left=.01, right=.99, bottom=.16, top=.70, wspace=.05)
    axes[0].imshow(view["roi"])
    axes[0].set_title("RGB expert ROI (896 x 896)", fontsize=11)
    axes[1].imshow(view["router_rgb"], interpolation="nearest")
    axes[1].set_title("Router RGB (384 x 384)\nBefore normalization", fontsize=11)
    axes[2].imshow(view["gt"], cmap="gray", vmin=0, vmax=1, interpolation="nearest")
    axes[2].set_title("Ground truth\nWhite = foreground", fontsize=11)
    colors = ["#181818", "#e53935", "#2474e8", "#22b45a"]  # TN, FP, FN, TP
    for axis, expert in zip(axes[3:], EXPERTS):
        prediction = view["predictions"][expert]
        Image.fromarray(prediction * 255).save(folder / f"{expert}_mask.png")
        encoded = view["gt"] * 2 + prediction
        axis.imshow(encoded, cmap=ListedColormap(colors), vmin=0, vmax=3, interpolation="nearest")
        item = audit["experts"][expert]
        tags = []
        if expert == case["selected"]:
            tags.append("ROUTER")
        if expert == case["global_choice"]:
            tags.append("GLOBAL ORACLE")
        if expert in audit["input_per_image_best_experts"]:
            tags.append("IMAGE BEST")
        title = (f"{expert}\nfgIoU {100 * item['observed']['foreground_iou']:.4f}% "
                 f"(input {100 * float(case['performance'][expert]['foreground_iou']):.4f}%)\n"
                 + (" / ".join(tags) or " "))
        axis.set_title(title, fontsize=10, color="#a02323" if item["status"] == "mismatch" else "black")
        c = item["observed"]["confusion"]
        axis.set_xlabel(f"TP {c['tp']:,} | FP {c['fp']:,} | FN {c['fn']:,}", fontsize=9)
    for axis in axes:
        axis.set_xticks([])
        axis.set_yticks([])
    probabilities = " | ".join(f"{e}: {float(case['probabilities'][e]):.4f}" for e in EXPERTS)
    purpose = textwrap.fill(case["purpose"], width=125)
    header = (f"{audit['case_id']} | {case['source_id']} | split={case.get('split', 'unspecified')} | date={case['date']} | "
              f"{case['scene']} / {case['level']}\n"
              f"Purpose: {purpose}\nRouter weights (supplied, not accuracy): {probabilities}")
    fig.text(.015, .97, header, va="top", fontsize=11, linespacing=1.5)
    fig.legend(handles=[Patch(color=c, label=t) for c, t in zip(colors, ("TN", "FP", "FN", "TP"))],
               loc="lower center", bbox_to_anchor=(.5, .095), ncol=4, frameon=False)
    fig.text(.5, .067, "Expert panels: predicted foreground = green + red; GT foreground = green + blue.",
             ha="center", fontsize=10)
    status = "MATCH: all confusion counts and fgIoU" if audit["matches_input"] else "MISMATCH: see audit.json for signed count / IoU differences"
    fig.text(.5, .033, status + ". Global oracle is the supplied aggregate-IoU reference, not a deployable choice.",
             ha="center", fontsize=10, color="black" if audit["matches_input"] else "#a02323")
    fig.savefig(folder / "panel.png", dpi=220)
    pdf.savefig(fig)
    plt.close(fig)
    audit["artifacts"] = {"panel": f"{audit['case_id']}/panel.png",
                          "raw_masks": [f"{audit['case_id']}/{e}_mask.png" for e in EXPERTS]}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--project", type=Path, required=True, help="Segmentation project root on this machine")
    parser.add_argument("--cases", type=Path, required=True, help="JSON list, maximum eight images")
    parser.add_argument("--output", type=Path, required=True, help="New output directory; never overwrite")
    parser.add_argument("--device", default="cuda", help="CUDA device for FP16 evaluation, e.g. cuda:0")
    parser.add_argument("--font", type=Path, help="Optional existing CJK TTF/OTF for Chinese purpose text")
    args = parser.parse_args()
    cases = load_cases(args.cases)
    args.project = args.project.resolve()
    if args.output.exists():
        raise FileExistsError(f"Output must be a new directory: {args.output}")
    checkpoints = {e: args.project / "checkpoints" / f"exp-20261004-v1-mechanism-{e}" / "best.pt"
                   for e in EXPERTS}
    for path in checkpoints.values():
        if not path.is_file():
            raise FileNotFoundError(path)
    os.environ.setdefault("NO_ALBUMENTATIONS_UPDATE", "1")
    os.environ.setdefault("HF_HUB_OFFLINE", "1")
    import albumentations as A
    import cv2
    import matplotlib
    matplotlib.use("Agg")
    import numpy as np
    import torch
    from matplotlib.backends.backend_pdf import PdfPages
    sys.path.insert(0, str(args.project / "src"))
    from cyanobacteria_mae.train_segmentation import DeepLabV3PlusMitNet, load_model_state, set_seed

    device = torch.device(args.device)
    if device.type != "cuda" or not torch.cuda.is_available():
        raise ValueError("This audit requires CUDA FP16, matching expert evaluation")
    set_seed(42)
    cv2.setNumThreads(1)
    torch.set_num_threads(4)
    views = [load_view(args.project, case) for case in cases]
    font = configure_font(args.font)
    if font == "DejaVu Sans" and any(any(ord(c) > 127 for c in r["purpose"]) for r in cases):
        warnings.warn("No CJK font found; pass --font with an existing CJK font if purpose glyphs are missing")
    args.output.mkdir(parents=True, exist_ok=False)
    report = {
        "status": "running", "project": str(args.project), "cases_file": str(args.cases.resolve()),
        "expert_order": list(EXPERTS), "checkpoints": {e: str(p) for e, p in checkpoints.items()},
        "device": str(device), "precision": "FP16 autocast, FP32 model weights, batch size 1",
        "preprocessing": {
            "expert": "PIL RGB/L; shared train_rgb_router.roi_transform; nearest GT; A.Normalize defaults",
            "mask": "same stem .png; threshold AFTER crop: max>1 -> >127, otherwise >0.5",
            "router": "train_rgb_router.read_roi (OpenCV RGB); PIL BICUBIC 384; display before normalization",
            "padding": "none: 896 is divisible by 16", "roi": "896x896, not the full source image"},
        "versions": {"torch": torch.__version__, "numpy": np.__version__, "albumentations": A.__version__,
                     "opencv": cv2.__version__, "matplotlib": matplotlib.__version__},
        "font": font,
        "audit_note": "Integer counts must match exactly; fgIoU tolerance is 1e-12. Batch/FP16 effects may differ "
                      "from original evaluation, but no mismatch is excused or attributed without evidence.",
        "probability_note": "Supplied routing weights; not measured accuracy or calibrated confidence. Router not re-inferred.",
        "oracle_note": "global_choice supplied by caller, not recomputed on these selected cases. IMAGE BEST uses input per-image fgIoU.",
        "cases": [],
    }
    for i, (case, view) in enumerate(zip(cases, views), 1):
        best = max(float(case["performance"][e]["foreground_iou"]) for e in EXPERTS)
        report["cases"].append({"case_id": f"case-{i:02d}", "input": case, **view["audit"], "experts": {},
                                "input_per_image_best_experts": [e for e in EXPERTS
                                    if float(case["performance"][e]["foreground_iou"]) == best]})
    audit_path = args.output / "audit.json"
    write_json(audit_path, report)
    try:
        normalize = A.Normalize()
        # One loaded expert at a time; one image per inference, never a training call.
        for expert, path in checkpoints.items():
            model = DeepLabV3PlusMitNet("mit_b3", encoder_weights=None).to(device)
            model.load_state_dict(load_model_state(path, torch.device("cpu")), strict=True)
            model.eval().requires_grad_(False)
            with torch.inference_mode():
                for case, view, audit in zip(cases, views, report["cases"]):
                    tensor = torch.from_numpy(normalize(image=view["roi"])["image"]).permute(2, 0, 1)[None].to(device)
                    with torch.autocast("cuda", dtype=torch.float16):
                        logits = model(tensor)
                    prediction = logits.argmax(1)[0].cpu().numpy().astype(np.uint8)
                    view["predictions"][expert] = prediction
                    audit["experts"][expert] = compare_performance(case["performance"][expert],
                                                                  confusion_counts(view["gt"], prediction))
                    print(f"{audit['case_id']} {expert}: {audit['experts'][expert]['status']}", flush=True)
                    del logits, tensor
            del model
            write_json(audit_path, report)
        with PdfPages(args.output / "failures.pdf") as pdf, warnings.catch_warnings(record=True) as captured:
            warnings.simplefilter("always", UserWarning)
            for case, view, audit in zip(cases, views, report["cases"]):
                audit["matches_input"] = all(v["status"] == "exact_counts_and_iou_match" for v in audit["experts"].values())
                plot_case(case, view, audit, args.output, pdf)
            report["plot_warnings"] = sorted({str(w.message) for w in captured})
        report["all_cases_match"] = all(c["matches_input"] for c in report["cases"])
        report["status"] = "completed_match" if report["all_cases_match"] else "completed_with_mismatches"
        write_json(audit_path, report)
    except Exception as exc:
        report["status"] = "failed"
        report["error"] = f"{type(exc).__name__}: {exc}"
        write_json(audit_path, report)
        raise
    print(f"{report['status']}: {audit_path} (see plot_warnings for rendering issues)", flush=True)


if __name__ == "__main__":
    main()
