#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.11"
# dependencies = ["numpy==2.3.4", "pillow==12.0.0", "scikit-image==0.26.0"]
# ///
"""Prepare numbered color regions for visual annotation; export reviewed labels.

No model calls or semantic class assignments are made by this program.
"""

import argparse
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy.ndimage import distance_transform_edt
from skimage.color import rgb2lab
from skimage.segmentation import find_boundaries, slic


SCHEMA = "cyanobacteria-regions/v1"
CLASS_KEYS = {"background": 0, "light": 1, "heavy": 2}
PALETTE = np.array([[70, 80, 90], [255, 196, 50], [226, 50, 90]], dtype=np.uint8)


def read_json(path):
    return json.loads(Path(path).read_text(encoding="utf-8"))


def write_json(path, value):
    Path(path).write_text(json.dumps(value, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def font(size):
    path = Path("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf")
    return ImageFont.truetype(str(path), size) if path.exists() else ImageFont.load_default(size=size)


def badge(draw, xy, label):
    x, y = xy
    face = font(15)
    box = draw.textbbox((x, y), label, font=face, anchor="mm")
    draw.rectangle((box[0] - 3, box[1] - 2, box[2] + 3, box[3] + 2), fill="black")
    draw.text((x, y), label, font=face, fill="white", anchor="mm")


def save_previews(out, rgb, region_map, regions):
    h, w = rgb.shape[:2]
    overlay = rgb.copy()
    overlay[find_boundaries(region_map, mode="inner")] = [255, 60, 120]
    numbered = Image.fromarray(overlay)
    draw = ImageDraw.Draw(numbered)
    cards = []
    for region in regions:
        rid = region["id"]
        x0, y0, x1, y1 = region["bbox_xyxy"]
        inside = region_map[y0:y1, x0:x1] == rid
        distance = distance_transform_edt(np.pad(inside, 1))[1:-1, 1:-1]
        cy, cx = np.unravel_index(np.argmax(distance), distance.shape)
        badge(draw, (x0 + int(cx), y0 + int(cy)), str(rid))
        # Each card provides both untouched RGB and a separate region outline.
        margin = 10
        left, top = max(0, x0 - margin), max(0, y0 - margin)
        right, bottom = min(w, x1 + margin), min(h, y1 + margin)
        crop = rgb[top:bottom, left:right].copy()
        chosen = region_map[top:bottom, left:right] == rid
        selected = (crop.astype(np.float32) * 0.25).astype(np.uint8)
        selected[chosen] = crop[chosen]
        selected[find_boundaries(chosen, mode="inner")] = [255, 60, 120]
        card = Image.new("RGB", (448, 220), "white")
        cd = ImageDraw.Draw(card)
        cd.text((8, 5), f"R{rid} / color {region['color_group']} / {region['area_percent']:.2f}%", font=font(16), fill="black")
        for column, pixels in enumerate((crop, selected)):
            im = Image.fromarray(pixels)
            im.thumbnail((214, 175))
            card.paste(im, (column * 224 + (224 - im.width) // 2, 32 + (175 - im.height) // 2))
        cards.append(card)
    sheet = Image.new("RGB", (w * 2, h + 34), "white")
    sd = ImageDraw.Draw(sheet)
    sd.text((8, 7), "Original RGB", font=font(17), fill="black")
    sd.text((w + 8, 7), "Candidate IDs (colors are not classes)", font=font(17), fill="black")
    sheet.paste(Image.fromarray(rgb), (0, 34))
    sheet.paste(numbered, (w, 34))
    sheet.save(out / "overview.jpg", quality=95)
    pages = []
    for start in range(0, len(cards), 12):
        page = Image.new("RGB", (448 * 3, 220 * 4), "#eeeeee")
        for j, card in enumerate(cards[start:start + 12]):
            page.paste(card, ((j % 3) * 448, (j // 3) * 220))
        name = f"regions-{start // 12 + 1:02d}.jpg"
        page.save(out / name, quality=95)
        pages.append(name)
    return pages


def prepare(args):
    centers_document = read_json(args.centers)
    centers = np.asarray(centers_document["shared_centers_ab"], dtype=float)
    if centers.shape != (3, 2) or not np.isfinite(centers).all():
        raise ValueError("Expected three finite Lab a*b* centers in shared_centers_ab")
    with Image.open(args.image) as source:
        if source.getexif().get(274, 1) != 1:
            raise ValueError("Normalize EXIF orientation before preparing image and water mask")
        im = source.convert("RGB")
    original_size = list(im.size)
    crop = [0, 0, im.width, im.height]
    if args.roi:
        crop = [int(x) for x in args.roi.split(",")]
        if len(crop) != 4 or not (0 <= crop[0] < crop[2] <= im.width and 0 <= crop[1] < crop[3] <= im.height):
            raise ValueError("ROI must be left,top,right,bottom inside the image")
        im = im.crop(tuple(crop))
    rgb = np.asarray(im)
    water = np.ones(rgb.shape[:2], dtype=bool)
    if args.water_mask:
        with Image.open(args.water_mask) as mask_image:
            if list(mask_image.size) != original_size:
                raise ValueError("Water mask must have the same size and orientation as the input")
            water = np.asarray(mask_image.convert("L").crop(tuple(crop))) > 0
    if not water.any():
        raise ValueError("Water mask contains no annotatable pixels")
    lab = rgb2lab(rgb)[..., 1:3]
    groups = ((lab[..., None, :] - centers) ** 2).sum(axis=-1).argmin(axis=-1)
    spatial = slic(rgb, n_segments=args.regions, compactness=5, sigma=0, start_label=1, mask=water)
    region_map = np.zeros(water.shape, dtype=np.uint16)
    regions = []
    for sid in np.unique(spatial[water]):
        for group in range(3):
            selected = water & (spatial == sid) & (groups == group)
            if not selected.any():
                continue
            rid = len(regions) + 1
            if rid > 65535:
                raise ValueError("Too many candidate regions for a 16-bit region map")
            ys, xs = np.where(selected)
            region_map[selected] = rid
            regions.append({"id": rid, "color_group": "ABC"[group], "pixels": int(selected.sum()),
                            "area_percent": round(float(selected.mean() * 100), 4),
                            "bbox_xyxy": [int(xs.min()), int(ys.min()), int(xs.max() + 1), int(ys.max() + 1)]})
    args.out.mkdir(parents=True, exist_ok=False)
    im.save(args.out / "image.png")
    Image.fromarray(region_map).save(args.out / "region-ids.png")
    pages = save_previews(args.out, rgb, region_map, regions)
    task = {"schema": SCHEMA, "image": args.image.name,
            "source_path": str(args.image.resolve()), "source_size_wh": original_size,
            "crop_xyxy_on_source": crop, "output_size_wh": list(im.size),
            "water_mask": str(args.water_mask.resolve()) if args.water_mask else None,
            "outside_water_class": 0, "shared_centers_ab": centers.tolist(),
            "centers_source": str(args.centers.resolve()),
            "method": "Fixed Lab a*b* groups intersected with local SLIC regions; region 0 is outside water",
            "region_pages": pages, "regions": regions}
    write_json(args.out / "task.json", task)
    decisions = {"schema": SCHEMA, "image": args.image.name,
                 "background": [], "light": [], "heavy": [], "glare_background": [],
                 "review": [r["id"] for r in regions], "note": "Template: move every review ID to one class after viewing RGB."}
    write_json(args.out / "labels.template.json", decisions)
    print(json.dumps({"pack": str(args.out), "regions": len(regions), "pages": len(pages)}))


def validate_decisions(task, decision, *, allow_review=False):
    if task.get("schema") != SCHEMA or decision.get("schema") != SCHEMA:
        raise ValueError("Unsupported task or decision schema")
    if decision.get("image") != task["image"]:
        raise ValueError("Decision image does not match the task")
    expected = {region["id"] for region in task["regions"]}
    seen = set()
    for key in (*CLASS_KEYS, "review"):
        values = decision.get(key)
        if not isinstance(values, list) or any(type(v) is not int for v in values):
            raise ValueError(f"{key} must be a list of integer region IDs")
        for rid in values:
            if rid not in expected or rid in seen:
                raise ValueError(f"Unknown or duplicated region ID: {rid}")
            seen.add(rid)
    if seen != expected:
        raise ValueError(f"Unassigned region IDs: {sorted(expected - seen)}")
    if decision["review"] and not allow_review:
        raise ValueError(f"Resolve review regions before export: {decision['review']}")
    glare = decision.get("glare_background")
    if not isinstance(glare, list) or any(type(v) is not int for v in glare):
        raise ValueError("glare_background must be a list of integer region IDs")
    if len(glare) != len(set(glare)) or not set(glare) <= set(decision["background"]):
        raise ValueError("glare_background IDs must be unique and assigned to background")


def preview_decisions(pack, decision, out):
    """Render pending regions in purple without exporting a training mask."""
    task = read_json(pack / "task.json")
    validate_decisions(task, decision, allow_review=True)
    with Image.open(pack / "region-ids.png") as source:
        ids = np.asarray(source).astype(np.uint16)
    with Image.open(pack / "image.png") as source:
        rgb = np.asarray(source.convert("RGB"))
    lookup = np.zeros(int(ids.max()) + 1, dtype=np.uint8)
    for key, value in CLASS_KEYS.items():
        lookup[decision[key]] = value
    lookup[decision["review"]] = 3
    palette = np.vstack((PALETTE, [170, 80, 230])).astype(np.uint8)
    pixels = (rgb.astype(float) * .65 + palette[lookup[ids]].astype(float) * .35).astype(np.uint8)
    im = Image.fromarray(pixels)
    im.thumbnail((1920, 1440))
    im.save(out)


def export(args):
    task = read_json(args.pack / "task.json")
    decision = read_json(args.labels)
    validate_decisions(task, decision)
    with Image.open(args.pack / "region-ids.png") as ids_image:
        ids = np.asarray(ids_image).astype(np.uint16)
    with Image.open(args.pack / "image.png") as rgb_image:
        rgb = np.asarray(rgb_image.convert("RGB"))
    expected = {r["id"] for r in task["regions"]}
    if ids.shape != rgb.shape[:2] or expected != set(np.unique(ids)) - {0}:
        raise ValueError("Region map does not match the prepared task or image")
    lookup = np.zeros(int(ids.max()) + 1, dtype=np.uint8)
    for key, value in CLASS_KEYS.items():
        lookup[decision[key]] = value
    mask = lookup[ids]
    glare = np.isin(ids, decision["glare_background"]).astype(np.uint8) * 255
    # A separate output directory preserves original annotations and failed drafts.
    args.out.mkdir(parents=True, exist_ok=False)
    Image.fromarray(mask).save(args.out / "mask.png")
    Image.fromarray(glare).save(args.out / "glare-background.png")
    preview = (rgb.astype(float) * .65 + PALETTE[mask].astype(float) * .35).astype(np.uint8)
    Image.fromarray(preview).save(args.out / "overlay.png")
    write_json(args.out / "labels.json", decision)
    write_json(args.out / "provenance.json", {
        "schema": SCHEMA, "status": "preannotation_pending_human_review",
        "task": str((args.pack / "task.json").resolve()),
        "classes": CLASS_KEYS, "output_size_wh": task["output_size_wh"],
        "crop_xyxy_on_source": task["crop_xyxy_on_source"],
        "class_pixels": {key: int((mask == value).sum()) for key, value in CLASS_KEYS.items()},
        "glare_background_pixels": int((glare > 0).sum()),
        "label_semantics": "Visual appearance grades; indiscernible glare is background by owner instruction"})
    print(json.dumps({"output": str(args.out), "shape_hw": list(mask.shape), "values": np.unique(mask).tolist()}))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="command", required=True)
    prep = commands.add_parser("prepare")
    prep.add_argument("--image", type=Path, required=True)
    prep.add_argument("--centers", type=Path, required=True, help="Frozen Lab color-probe manifest JSON")
    prep.add_argument("--water-mask", type=Path, help="Nonzero pixels denote water; same size as input")
    prep.add_argument("--roi", help="Optional crop on input image, in pixel coordinates")
    prep.add_argument("--regions", type=int, default=12, help="Approximate spatial regions before color intersection")
    prep.add_argument("--out", type=Path, required=True)
    prep.set_defaults(action=prepare)
    exp = commands.add_parser("export")
    exp.add_argument("--pack", type=Path, required=True)
    exp.add_argument("--labels", type=Path, required=True)
    exp.add_argument("--out", type=Path, required=True)
    exp.set_defaults(action=export)
    args = parser.parse_args()
    if args.command == "prepare" and args.regions < 1:
        parser.error("--regions must be positive")
    try:
        args.action(args)
    except (ValueError, FileExistsError) as error:
        parser.exit(2, f"{error}\n")


if __name__ == "__main__":
    main()
