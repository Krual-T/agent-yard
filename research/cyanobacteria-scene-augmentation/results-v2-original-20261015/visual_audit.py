#!/usr/bin/env python3
"""Review fixed MAE predictions against V2 labels with full source images."""
import json
import shutil
import sys
from pathlib import Path

import cv2
import numpy as np
import torch
import matplotlib
matplotlib.use("Agg")
from matplotlib import pyplot as plt, font_manager
from matplotlib.patches import Patch

ROOT = Path("/home/tsk/projects/cyanobacteria_mae")
RUN = ROOT / "experiments/mae-v2-original-test-20261015"
OUT = RUN / "visual_audit"
DATA = ROOT / "data/蓝藻-分割/v2/dataset"
OUT.mkdir(exist_ok=True)
(OUT / "originals").mkdir(exist_ok=True)
sys.path.insert(0, str(ROOT / "src"))
from cyanobacteria_mae.train_segmentation import (
    Config, CyanobacteriaSegDataset, TransformedSubset, build_transforms,
    DeepLabV3PlusMitNet, load_model_state,
)

font = "/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc"
font_manager.fontManager.addfont(font)
plt.rcParams.update({"font.family": font_manager.FontProperties(fname=font).get_name(), "axes.unicode_minus": False})
torch.set_num_threads(4)
cv2.setNumThreads(1)
torch.backends.cudnn.benchmark = True
rows = [json.loads(s) for s in (RUN / "performance_matrix.jsonl").read_text().splitlines()]
by_name = {r["image"]: r for r in rows}
existing = json.loads((RUN / "visual_examples/manifest.json").read_text())["examples"]
chosen = [(by_name[e["image"]], "用户确认的原样本") for e in existing]
dates = {r["date"] for r, _ in chosen}
# Fix selection before viewing any new source image or legacy prediction.
for key, reason in [("fn", "剩余日期中标注漏检像素最多"), ("fn", "剩余日期中标注漏检像素最多"),
                    ("fp", "剩余日期中标注误检像素最多"), ("fp", "剩余日期中标注误检像素最多"),
                    ("foreground_iou", "剩余日期中前景 IoU 最高"), ("foreground_iou", "剩余日期中前景 IoU 最高")]:
    eligible = []
    for r in rows:
        c = r["performance"][r["selected_expert"]]["confusion"]
        if not r["v1_date_splits"] and r["date"] not in dates and .05 < (c["tp"] + c["fn"]) / 896**2 < .95:
            eligible.append(r)
    def score(r):
        m = r["performance"][r["selected_expert"]]
        return m[key] if key == "foreground_iou" else m["confusion"][key]
    selected = max(eligible, key=score)
    chosen.append((selected, reason))
    dates.add(selected["date"])

ds = CyanobacteriaSegDataset(DATA, "images", "masks_v2")
index = {p.name: i for i, p in enumerate(ds.images)}
eval_names = (RUN / "evals/low_contrast/eval_list.txt").read_text().splitlines()
transform = build_transforms(Config(input_crop_size=896), training=False)
mae = DeepLabV3PlusMitNet("mit_b3", encoder_weights=None).cuda().eval()
legacy = DeepLabV3PlusMitNet("mit_b3", encoder_weights=None).cuda().eval()
legacy.load_state_dict(load_model_state(ROOT / "checkpoints/refine-v2/best.pt", torch.device("cuda")), strict=True)
loaded = None
CYAN = np.array([0, 190, 255])
ORANGE = np.array([255, 145, 0])
MAGENTA = np.array([239, 38, 158])

def paint(rgb, mask, color, alpha):
    out = rgb.astype(np.float32).copy()
    out[mask] = (1 - alpha) * out[mask] + alpha * color
    return np.rint(out).clip(0, 255).astype(np.uint8)

def outline(rgb, mask):
    out = rgb.copy()
    edge = mask & ~cv2.erode(mask.astype(np.uint8), np.ones((3, 3), np.uint8), borderType=cv2.BORDER_CONSTANT, borderValue=0).astype(bool)
    out[edge] = CYAN
    return out

def metrics(gt, pred):
    tn, fp, fn, tp = [int(m.sum()) for m in (~gt & ~pred, ~gt & pred, gt & ~pred, gt & pred)]
    fg, bg = tp / max(1, tp + fn + fp), tn / max(1, tn + fn + fp)
    return {"confusion": dict(tn=tn, fp=fp, fn=fn, tp=tp), "foreground_iou": fg, "background_iou": bg,
            "miou": (fg + bg) / 2, "foreground_fraction": float(pred.mean())}

def save_image(path, rgb):
    assert cv2.imwrite(str(path), cv2.cvtColor(rgb, cv2.COLOR_RGB2BGR))

records = []
for number, (r, reason) in enumerate(chosen, 1):
    name, expert = r["image"], r["selected_expert"]
    position = eval_names.index(name)
    start = position // 2 * 2
    names = eval_names[start:start + 2]
    subset = TransformedSubset(ds, [index[n] for n in names], transform)
    batch = [subset[i] for i in range(len(subset))]
    j = position - start
    item = batch[j]
    gt = item["mask"].numpy().astype(bool)
    rgb = np.clip(np.rint((item["image"].numpy().transpose(1, 2, 0) * np.array([.229, .224, .225]) + np.array([.485, .456, .406])) * 255), 0, 255).astype(np.uint8)
    if number <= 4:
        saved = np.load(RUN / f"overlay_examples/{number:02d}-masks.npz")
        assert np.array_equal(gt, saved["gt"])
        pred, old = saved["mae"], saved["legacy"]
    else:
        if loaded != expert:
            mae.load_state_dict(load_model_state(ROOT / f"checkpoints/exp-20261004-v1-mechanism-{expert}/best.pt", torch.device("cuda")), strict=True)
            loaded = expert
        tensor = torch.stack([b["image"] for b in batch]).cuda()
        with torch.inference_mode(), torch.autocast("cuda", dtype=torch.float16):
            pred = mae(tensor).argmax(1)[j].cpu().numpy().astype(bool)
            old = legacy(tensor).argmax(1)[j].cpu().numpy().astype(bool)
    m, lm = metrics(gt, pred), metrics(gt, old)
    assert abs(m["foreground_iou"] - r["performance"][expert]["foreground_iou"]) < .001
    original = cv2.cvtColor(cv2.imread(str(DATA / "images" / name)), cv2.COLOR_BGR2RGB)
    h, w = original.shape[:2]
    resized = transform.transforms[0](image=original)["image"]
    rh, rw = resized.shape[:2]
    x, y = (rw - 896) // 2, (rh - 896) // 2
    assert np.max(np.abs(resized[y:y + 896, x:x + 896].astype(int) - rgb.astype(int))) <= 1
    roi = [x / rw * w, y / rh * h, (x + 896) / rw * w, (y + 896) / rh * h]
    shutil.copy2(DATA / "images" / name, OUT / "originals" / name)
    scale = 1600 / max(h, w)
    preview = cv2.resize(original, (round(w * scale), round(h * scale)), interpolation=cv2.INTER_AREA)
    save_image(OUT / f"{number:02d}-full.jpg", preview)
    context = preview.copy()
    rx1, ry1, rx2, ry2 = [round(v * scale) for v in roi]
    cv2.rectangle(context, (rx1, ry1), (rx2, ry2), (255, 100, 0), 3)
    save_image(OUT / f"{number:02d}-roi-location.jpg", context)
    errors = paint(rgb, gt & pred, CYAN, .22)
    errors = paint(errors, gt & ~pred, ORANGE, .65)
    errors = paint(errors, ~gt & pred, MAGENTA, .75)
    panels = [rgb, outline(rgb, gt), outline(rgb, pred), outline(rgb, old), errors]
    titles = ["① 原图：实际评测的中心区域", "② V2 标注轮廓（无颜色填充）",
              f"③ MAE 轮廓｜前景 IoU {100*m['foreground_iou']:.2f}%",
              f"④ 旧 V2 模型轮廓｜前景 IoU {100*lm['foreground_iou']:.2f}%", "⑤ MAE 与 V2 标注的分歧"]
    fig = plt.figure(figsize=(15, 10.6), facecolor="white")
    grid = fig.add_gridspec(2, 6, left=.012, right=.988, bottom=.095, top=.925, wspace=.10, hspace=.20)
    locations = [grid[0, 0:2], grid[0, 2:4], grid[0, 4:6], grid[1, 1:3], grid[1, 3:5]]
    for location, panel, title in zip(locations, panels, titles):
        ax = fig.add_subplot(location)
        ax.imshow(panel); ax.axis("off"); ax.set_title(title, fontsize=12, pad=8)
    fig.suptitle(f"样本 {number} · {name}", fontsize=16, y=.985)
    fig.legend(handles=[Patch(color=CYAN/255, label="青：轮廓；差异图中为共同前景"),
                        Patch(color=ORANGE/255, label="橙：V2 标注有、MAE 无"),
                        Patch(color=MAGENTA/255, label="紫红：MAE 有、V2 标注无")],
               loc="lower center", bbox_to_anchor=(.5, .037), ncol=3, frameon=False, fontsize=11)
    fig.text(.5, .016, "颜色表示标注与预测是否一致，不自动判定生态语义对错；旧模型在 V2 上训练过。", ha="center", fontsize=10, color="#555555")
    fig.savefig(OUT / f"{number:02d}-comparison.png", dpi=140); plt.close(fig)
    for k, panel in enumerate(panels, 1):
        save_image(OUT / f"{number:02d}-panel-{k}.png", panel)
    np.savez_compressed(OUT / f"{number:02d}-masks.npz", gt=gt, mae=pred, legacy=old)
    label = json.loads((DATA / "labels_v2" / (Path(name).stem + ".json")).read_text())
    objects = label.get("objects", [])
    annotations = [{"category": o["category"], "vertices": len(o["segmentation"]), "area": o["area"]}
                   for o in sorted(objects, key=lambda o: o.get("area", 0), reverse=True)[:5]]
    record = {"sample": number, "image": name, "date": r["date"], "selection_reason": reason,
              "v1_date_splits": r["v1_date_splits"], "source_path": str(DATA / "images" / name),
              "native_width": w, "native_height": h, "roi_in_native_pixels": roi,
              "annotation_foreground_fraction": float(gt.mean()), "selected_expert": expert,
              "mae": m, "legacy": lm, "saved_mae": r["performance"][expert],
              "annotation_largest_objects": annotations, "source_note": label.get("info", {}).get("note", ""),
              "original": f"originals/{name}", "preview": f"{number:02d}-full.jpg", "comparison": f"{number:02d}-comparison.png"}
    records.append(record)
    print(json.dumps({k: record[k] for k in ("sample", "image", "selection_reason", "annotation_foreground_fraction", "mae", "legacy")}, ensure_ascii=False), flush=True)

manifest = {"selection": "Keep original 4; add 2 max-FN, 2 max-FP, 2 highest-fgIoU sequentially over remaining dates, GT fraction (5%,95%), excluding all V1 dates. Deterministic diagnostic sample, not random; do not infer population frequency.",
            "preprocessing": "SmallestMaxSize896 + CenterCrop896; ImageNet normalize, FP16, exact original batch2 companion. Full image previews are not full-image predictions.",
            "legacy_checkpoint": "checkpoints/refine-v2/best.pt", "source_images": "Exact copies; previews resize only, no color enhancement.", "samples": records}
(OUT / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n")
