#!/usr/bin/env python3
"""Fetch actual V1 training files and arrange unretouched comparison sheets."""
import argparse
import csv
import json
import subprocess
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont, ImageOps


SAMPLES = [
    ("DJI_20250408140917_0091_V", "① 稀薄水华、弱边界"),
    ("DJI_20250417153430_0098_V", "② 岸边藻带"),
    ("DJI_20250915110257_0028_V", "③ 原图自带明显反光"),
    ("DJI_20250918144210_0030_V", "④ 大片绿色藻带"),
]
SCENES = [("dark_shadow", "暗光／阴影"), ("low_contrast", "低对比"), ("glare_wave", "反光／波纹")]
LEVELS = [("weak", "弱"), ("medium", "中"), ("strong", "强")]
PARAMS = {
    "dark_shadow": ["EV −0.5；阴影 0.15", "EV −1.0；阴影 0.30", "EV −1.5；阴影 0.45"],
    "low_contrast": ["对比系数 0.8", "对比系数 0.6", "对比系数 0.4"],
    "glare_wave": ["反光系数 0.12", "反光系数 0.25", "反光系数 0.40"],
}
FONT = "/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc"


def sheet(rows, title, output):
    width, height, gap, margin = 440, 330, 12, 20
    header, row_height = 94, 392
    canvas = Image.new("RGB", (4 * width + 3 * gap + 2 * margin, header + len(rows) * row_height + 20), "#f3f5f7")
    draw = ImageDraw.Draw(canvas)
    font = ImageFont.truetype(FONT, 22)
    small = ImageFont.truetype(FONT, 17)
    draw.text((margin, 12), title, font=ImageFont.truetype(FONT, 30), fill="#182534")
    draw.text((margin, 58), "V1 训练集实际文件｜只缩放排版，不调色、不重新生成增强｜原图仅作参考", font=small, fill="#536170")
    for row_index, row in enumerate(rows):
        y = header + row_index * row_height
        for col, (path, label, detail) in enumerate(row):
            x = margin + col * (width + gap)
            draw.text((x, y), label, font=font, fill="#182534")
            with Image.open(path) as source:
                # Preserve aspect ratio; no crop, normalization or photometric edit.
                tile = ImageOps.contain(source.convert("RGB"), (width, height), Image.Resampling.LANCZOS)
                canvas.paste(tile, (x + (width - tile.width) // 2, y + 34 + (height - tile.height) // 2))
            draw.text((x, y + 366), detail, font=small, fill="#536170")
    canvas.save(output, quality=95, subsampling=0)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", required=True, type=Path)
    parser.add_argument("--host", default="hhu-lab-3090-tsk")
    parser.add_argument("--project", default="/home/tsk/projects/cyanobacteria_mae")
    parser.add_argument("--scene-index", required=True, type=Path)
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    files = args.output / "files"
    files.mkdir(exist_ok=True)
    with args.scene_index.open(newline="") as stream:
        index = {r["image_id"]: r for r in csv.DictReader(stream)}
    project = Path(args.project)
    dataset = project / "data/scene-experts/nationalday-three-scenes-v1"
    # Read provenance and actual epoch training membership from the server.
    remote_manifest = subprocess.check_output(["ssh", args.host, "cat", str(dataset / "samples.jsonl")], text=True)
    manifest = [json.loads(line) for line in remote_manifest.splitlines()]
    selected = [r for r in manifest if Path(r["source_image"]).stem in dict(SAMPLES)]
    training_list = subprocess.check_output([
        "ssh", args.host, "cat", str(project / "experiments/v1-epoch-scenes-20261003/dataset/splits/train-pooled.txt")
    ], text=True).splitlines()
    if len(selected) != len(SAMPLES) * 9 or any(r["source_split"] != "train" for r in selected):
        raise ValueError("Expected nine actual training variants per source")
    if any(r["image"] not in training_list for r in selected):
        raise ValueError("Variant missing from the completed epoch experiment")
    paths = []
    for stem, _ in SAMPLES:
        row = index[stem]
        if row["split"] != "train":
            raise ValueError("Only training sources may be selected")
        paths.append(project / "data/蓝藻-分割/v1/dataset/images" / row["image"])
    paths += [dataset / r["scene"] / "images" / r["image"] for r in selected]
    subprocess.run(["scp", "-q", *[f"{args.host}:{p}" for p in paths], str(files)], check=True)
    (args.output / "provenance.json").write_text(json.dumps({
        "source_host": args.host, "source_project": args.project,
        "selection": "Four illustrative train photos selected to show weak boundaries, shoreline, existing glare and dense bloom; not a random sample",
        "display": "Aspect-preserving resize only; existing augmentation JPEGs, no regeneration or color adjustment",
        "samples": selected,
    }, ensure_ascii=False, indent=2) + "\n")
    overview = []
    for stem, description in SAMPLES:
        source = files / index[stem]["image"]
        date = index[stem]["date"]
        overview.append([(source, description + "｜原图", f"拍摄日期 {date}")] + [
            (files / f"{stem}__{scene}_medium.jpg", title + "｜中档", PARAMS[scene][1])
            for scene, title in SCENES
        ])
        rows = []
        for i, (level, label) in enumerate(LEVELS):
            rows.append([(source, "原图（同一张）", f"本行增强强度：{label}")] + [
                (files / f"{stem}__{scene}_{level}.jpg", title + "｜" + label, PARAMS[scene][i])
                for scene, title in SCENES
            ])
        sheet(rows, description + "：弱／中／强逐行比较", args.output / f"{stem}-levels.jpg")
    sheet(overview, "原图与三个增强场景｜四张训练图，中档强度", args.output / "overview-medium.jpg")
    print(args.output / "overview-medium.jpg")


if __name__ == "__main__":
    main()
