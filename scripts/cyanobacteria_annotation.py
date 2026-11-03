#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.11"
# dependencies = ["numpy==2.3.4", "pillow==12.0.0", "scipy==1.18.1", "scikit-image==0.26.0"]
# ///
"""Prepare numbered color regions for visual annotation; export reviewed labels.

No model calls or semantic class assignments are made by this program.
"""

import argparse
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy.cluster.vq import kmeans2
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
    bloom_mask = getattr(args, "bloom_mask", None)
    if bloom_mask:
        if getattr(args, "roi", None) or getattr(args, "water_mask", None):
            raise ValueError("--bloom-mask mode uses a full-size bloom mask; --roi and --water-mask are not applicable")
        prepare_masked_colors(args)
        return
    if not getattr(args, "centers", None):
        raise ValueError("--centers is required unless --bloom-mask is supplied")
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


def nearest_centers(points, centers):
    delta = points[:, None, :] - centers[None, :, :]
    return np.einsum("nkd,nkd->nk", delta, delta, optimize=True).argmin(axis=1)


def normalized_exg(rgb):
    pixels = rgb.astype(np.float32)
    red, green, blue = pixels[:, 0], pixels[:, 1], pixels[:, 2]
    denominator = red + green + blue
    return np.divide(2 * green - red - blue, denominator,
                     out=np.zeros_like(denominator), where=denominator > 0)


def save_masked_previews(out, rgb, bloom_mask, region_map, regions):
    h, w = rgb.shape[:2]
    dimmed = (rgb.astype(np.float32) * 0.28).astype(np.uint8)
    scope = dimmed.copy()
    range_color = np.array([55, 205, 125], dtype=np.float32)
    scope[bloom_mask] = (rgb[bloom_mask].astype(np.float32) * 0.55 + range_color * 0.45).astype(np.uint8)
    scope_sheet = Image.new("RGB", (w * 2, h + 34), "white")
    scope_draw = ImageDraw.Draw(scope_sheet)
    scope_draw.text((8, 7), "Original RGB", font=font(17), fill="black")
    scope_draw.text((w + 8, 7), "Old-mask candidate range", font=font(17), fill="black")
    scope_sheet.paste(Image.fromarray(rgb), (0, 34))
    scope_sheet.paste(Image.fromarray(scope), (w, 34))
    scope_sheet.save(out / "bloom-range.jpg", quality=95)

    group_colors = np.array([[42, 170, 105], [242, 190, 45], [220, 73, 76]], dtype=np.uint8)
    grouped = (rgb.astype(np.float32) * 0.30).astype(np.uint8)
    for region in regions:
        rid = region["id"]
        selected = region_map == rid
        color = group_colors[rid - 1].astype(np.float32)
        grouped[selected] = (rgb[selected].astype(np.float32) * 0.38 + color * 0.62).astype(np.uint8)
    grouped[find_boundaries(region_map, mode="inner")] = [255, 255, 255]
    group_image = Image.fromarray(grouped)
    draw = ImageDraw.Draw(group_image)
    label_font = font(max(52, min(w, h) // 20))
    for region in regions:
        selected = region_map == region["id"]
        distance = distance_transform_edt(selected)
        y, x = np.unravel_index(np.argmax(distance), distance.shape)
        draw.text((int(x), int(y)), region["label"], font=label_font, fill="white",
                  anchor="mm", stroke_width=5, stroke_fill="black")
    group_image.save(out / "groups.jpg", quality=95)

    card_w, card_h = 1280, 350
    page = Image.new("RGB", (card_w, card_h * len(regions)), "white")
    page_draw = ImageDraw.Draw(page)
    for index, region in enumerate(regions):
        y0 = index * card_h
        x0, y0_box, x1, y1 = region["bbox_xyxy"]
        crop = rgb[y0_box:y1, x0:x1].copy()
        chosen = region_map[y0_box:y1, x0:x1] == region["id"]
        highlighted = (crop.astype(np.float32) * 0.18).astype(np.uint8)
        highlighted[chosen] = crop[chosen]
        highlighted[find_boundaries(chosen, mode="inner")] = group_colors[region["id"] - 1]
        page_draw.text((18, y0 + 8), f"Group {region['label']} / {region['pixels']:,} pixels / "
                       f"{region['area_percent']:.2f}% of image", font=font(24), fill="black")
        for column, pixels in enumerate((crop, highlighted)):
            tile = Image.fromarray(pixels)
            tile.thumbnail((600, 285))
            left = 20 + column * 630
            top = y0 + 52 + (285 - tile.height) // 2
            page.paste(tile, (left + (600 - tile.width) // 2, top))
        page_draw.text((20, y0 + card_h - 28), "Original RGB", font=font(16), fill="#333333")
        page_draw.text((650, y0 + card_h - 28), "Group highlighted", font=font(16), fill="#333333")
    page.save(out / "regions-01.jpg", quality=95)


def prepare_masked_colors(args):
    image_path = Path(args.image)
    bloom_mask_path = Path(args.bloom_mask)
    out = Path(args.out)
    seed = getattr(args, "seed", 20261103)
    with Image.open(image_path) as source:
        if source.getexif().get(274, 1) != 1:
            raise ValueError("Normalize EXIF orientation before preparing image and bloom mask")
        image_size = source.size
        im = source.convert("RGB")
    with Image.open(bloom_mask_path) as mask_image:
        if mask_image.mode not in ("1", "L"):
            raise ValueError("Bloom mask must be a grayscale image in mode 1 or L")
        if mask_image.getexif().get(274, 1) != 1:
            raise ValueError("Bloom mask EXIF orientation must be 1")
        if mask_image.size != image_size:
            raise ValueError(f"Bloom mask size {mask_image.size} does not match image size {image_size}")
        mask_values = np.asarray(mask_image)
    unique_values = set(np.unique(mask_values).tolist())
    if not (unique_values <= {0, 1} or unique_values <= {0, 255}):
        raise ValueError("Bloom mask values must use only 0/1 or 0/255")
    bloom_mask = mask_values > 0
    foreground_count = int(bloom_mask.sum())
    if foreground_count == 0:
        raise ValueError("Bloom mask contains no foreground pixels")

    rgb = np.asarray(im)
    foreground_indices = np.flatnonzero(bloom_mask)
    rng = np.random.default_rng(seed)
    sample_count = min(60000, foreground_count)
    sample_indices = rng.choice(foreground_indices, size=sample_count, replace=False)
    sample_rgb = rgb.reshape(-1, 3)[sample_indices]
    sample_lab = rgb2lab(sample_rgb[np.newaxis, ...])[0]
    sample_ab = sample_lab[:, 1:3].astype(np.float32)
    distinct_sample_colors = int(np.unique(sample_ab, axis=0).shape[0])
    cluster_count = min(3, distinct_sample_colors)

    centers, _ = kmeans2(sample_ab, cluster_count, iter=30, minit="++", seed=rng)
    centers = np.asarray(centers, dtype=np.float32)
    sample_assignments = nearest_centers(sample_ab, centers)
    nonempty = np.unique(sample_assignments)
    centers = centers[nonempty]
    cluster_count = len(centers)

    height, width = bloom_mask.shape
    region_map = np.zeros((height, width), dtype=np.uint8)
    pixel_counts = np.zeros(cluster_count, dtype=np.int64)
    exg_sums = np.zeros(cluster_count, dtype=np.float64)
    boxes = [[width, height, -1, -1] for _ in range(cluster_count)]
    chunk_rows = 64
    for top in range(0, height, chunk_rows):
        bottom = min(top + chunk_rows, height)
        mask_chunk = bloom_mask[top:bottom]
        if not mask_chunk.any():
            continue
        lab_chunk = rgb2lab(rgb[top:bottom])
        points = lab_chunk[..., 1:3][mask_chunk].astype(np.float32)
        assignments = nearest_centers(points, centers)
        ys, xs = np.nonzero(mask_chunk)
        region_map_chunk = region_map[top:bottom]
        region_map_chunk[mask_chunk] = assignments + 1
        pixel_counts += np.bincount(assignments, minlength=cluster_count)
        selected_rgb = rgb[top:bottom][mask_chunk]
        exg = normalized_exg(selected_rgb)
        exg_sums += np.bincount(assignments, weights=exg, minlength=cluster_count)
        for cluster in range(cluster_count):
            selected = assignments == cluster
            if not selected.any():
                continue
            box = boxes[cluster]
            box[0] = min(box[0], int(xs[selected].min()))
            box[1] = min(box[1], top + int(ys[selected].min()))
            box[2] = max(box[2], int(xs[selected].max()) + 1)
            box[3] = max(box[3], top + int(ys[selected].max()) + 1)

    if np.any(pixel_counts == 0):
        keep = np.flatnonzero(pixel_counts)
        old_to_new = np.zeros(cluster_count + 1, dtype=np.uint8)
        for new_id, old_index in enumerate(keep, 1):
            old_to_new[old_index + 1] = new_id
        region_map = old_to_new[region_map]
        centers = centers[keep]
        exg_sums = exg_sums[keep]
        pixel_counts = pixel_counts[keep]
        boxes = [boxes[i] for i in keep]
        cluster_count = len(keep)

    exg_means = exg_sums / pixel_counts
    order = sorted(range(cluster_count), key=lambda i: (float(exg_means[i]), float(centers[i, 0]), float(centers[i, 1])))
    remap = np.zeros(cluster_count + 1, dtype=np.uint8)
    for group_id, old_index in enumerate(order, 1):
        remap[old_index + 1] = group_id
    region_map = remap[region_map]

    regions = []
    ordered_centers = []
    ordered_exg_means = {}
    for group_id, old_index in enumerate(order, 1):
        label = "ABC"[group_id - 1]
        ordered_centers.append([float(v) for v in centers[old_index]])
        ordered_exg_means[label] = float(exg_means[old_index])
        x0, y0, x1, y1 = boxes[old_index]
        regions.append({"id": group_id, "label": label, "color_group": label,
                        "pixels": int(pixel_counts[old_index]),
                        "area_percent": round(float(pixel_counts[old_index] / (height * width) * 100), 4),
                        "bbox_xyxy": [x0, y0, x1, y1],
                        "mean_normalized_exg": float(exg_means[old_index])})

    out.mkdir(parents=True, exist_ok=False)
    im.save(out / "image.png")
    Image.fromarray(region_map).save(out / "region-ids.png")
    save_masked_previews(out, rgb, bloom_mask, region_map, regions)
    final_sample_assignments = nearest_centers(sample_ab, centers)
    sample_residual = sample_ab - centers[final_sample_assignments]
    fit = {"method": "scipy.cluster.vq.kmeans2 on Lab a*b*",
           "seed": int(seed), "sample_method": "uniform foreground sampling without replacement",
           "sampled_pixels": int(sample_count), "sample_limit": 60000,
           "foreground_pixels": foreground_count, "distinct_sample_ab_colors": distinct_sample_colors,
           "requested_clusters": 3, "fitted_clusters": int(cluster_count), "iterations": 30,
           "sample_squared_error": float(np.square(sample_residual).sum()),
           "normalized_exg_means_by_label": ordered_exg_means}
    task = {"schema": SCHEMA, "image": image_path.name,
            "source_path": str(image_path.resolve()), "source_size_wh": list(image_size),
            "crop_xyxy_on_source": [0, 0, image_size[0], image_size[1]],
            "output_size_wh": list(image_size), "annotation_mode": "masked-color-groups",
            "bloom_mask": str(bloom_mask_path.resolve()), "outside_mask_class": 0,
            "shared_centers_ab": ordered_centers, "masked_color_centers_ab": ordered_centers,
            "masked_color_fit": fit,
            "method": "Foreground-only Lab a*b* K-means groups; group labels A/B/C are ordered by mean normalized ExG; outside old bloom mask is fixed background",
            "scope_preview": "bloom-range.jpg", "group_overview": "groups.jpg",
            "region_pages": ["regions-01.jpg"], "regions": regions}
    write_json(out / "task.json", task)
    decisions = {"schema": SCHEMA, "image": image_path.name,
                 "background": [], "light": [], "heavy": [], "glare_background": [],
                 "review": [region["id"] for region in regions],
                 "note": "Template: map each color group to a class after viewing RGB."}
    write_json(out / "labels.template.json", decisions)
    print(json.dumps({"pack": str(out), "groups": cluster_count, "pages": 1,
                      "foreground_pixels": foreground_count}))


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
    provenance = {
        "schema": SCHEMA, "status": "preannotation_pending_human_review",
        "task": str((args.pack / "task.json").resolve()),
        "classes": CLASS_KEYS, "output_size_wh": task["output_size_wh"],
        "crop_xyxy_on_source": task["crop_xyxy_on_source"],
        "class_pixels": {key: int((mask == value).sum()) for key, value in CLASS_KEYS.items()},
        "glare_background_pixels": int((glare > 0).sum()),
        "label_semantics": "Visual appearance grades; indiscernible glare is background by owner instruction"}
    if task.get("annotation_mode") == "masked-color-groups":
        provenance.update({"annotation_mode": task["annotation_mode"],
                           "bloom_mask": task["bloom_mask"],
                           "mask_rule": "Old binary mask defines candidate pixels only; pixels outside it are fixed background 0",
                           "outside_mask_class": 0,
                           "masked_color_centers_ab": task["masked_color_centers_ab"],
                           "masked_color_fit": task["masked_color_fit"]})
    write_json(args.out / "provenance.json", provenance)
    print(json.dumps({"output": str(args.out), "shape_hw": list(mask.shape), "values": np.unique(mask).tolist()}))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="command", required=True)
    prep = commands.add_parser("prepare")
    prep.add_argument("--image", type=Path, required=True)
    prep.add_argument("--centers", type=Path, help="Frozen Lab color-probe manifest JSON for the legacy SLIC mode")
    prep.add_argument("--bloom-mask", type=Path, help="Binary old mask defining candidate pixels for per-image Lab color groups")
    prep.add_argument("--seed", type=int, default=20261103, help="Random seed for masked color-group sampling and fitting")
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
    if args.command == "prepare":
        if args.regions < 1:
            parser.error("--regions must be positive")
        if not getattr(args, "bloom_mask", None) and not args.centers:
            parser.error("--centers is required unless --bloom-mask is supplied")
    try:
        args.action(args)
    except (ValueError, FileExistsError) as error:
        parser.exit(2, f"{error}\n")


if __name__ == "__main__":
    main()
