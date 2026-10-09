"""Build report figures from archived test metrics, without training or inference.

Run: uv run --with matplotlib==3.10.9 python <path-to-this-file>
Writes PNG, SVG and a compact data export under images/ (ignored by Git).
Fixed experts and known-scene policy come from the low_lr test archive; final MAE
comes exclusively from the ties comparison. Both use the same frozen test matrix,
as implemented by train_utility_router.followup. Cross-check its control and
baseline confusion counts before combining the archives.
"""

import json
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib import font_manager
from matplotlib.colors import LinearSegmentedColormap
from matplotlib.patches import Rectangle
import numpy as np


HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
OUT = HERE / "images"
SCENES = ["dark_shadow", "low_contrast", "glare_wave"]
SCENE_LABELS = ["低照度", "藻水颜色接近", "水面反光"]
EXPERT_LABELS = ["低照度专家", "弱分离专家", "反光专家"]
MODEL_LABELS = ["Baseline（混合训练）", *EXPERT_LABELS, "MAE（自动选择）"]
COLORS = ["#8B97A2", "#486AA0", "#B28B40", "#92759B", "#24755D"]
INK = "#253A37"
SUB = "#60716D"
FINAL_KEY = "foreground_then_background"


def load(relative):
    return json.loads((ROOT / relative).read_text())


def verify_metrics(metric):
    c = metric["confusion"]
    fg = c["tp"] / (c["tp"] + c["fp"] + c["fn"])
    bg = c["tn"] / (c["tn"] + c["fp"] + c["fn"])
    assert abs(metric["miou"] - (fg + bg) / 2) < 1e-12
    assert sum(c.values()) == metric["views"] * 896 * 896


def prepare():
    final = load("results-router-ties-20261007/comparison.json")["splits"]["test"]
    fixed = load("results-router-diagnostic-20261007/low_lr/test/summary.json")
    assert fixed["split"] == "test"
    for a, b in [(final["overall"], fixed["overall"])] + [
        (final["by_scene"][s], fixed["by_scene"][s]) for s in SCENES
    ]:
        for ka, kb in [("pooled", "pooled"), ("foreground_iou_control", "performance_router")]:
            assert a[ka]["confusion"] == b[kb]["confusion"], (ka, kb)
            assert a[ka]["views"] == b[kb]["views"]

    values, counts = [], []
    for scene in SCENES:
        metrics = [fixed["by_scene"][scene][k] for k in ["pooled", *SCENES]]
        current = final["by_scene"][scene][FINAL_KEY]
        for metric in metrics + [current]:
            verify_metrics(metric)
            assert metric["views"] == 579
        values.append([100 * m["miou"] for m in metrics + [current]])
        counts.append([current["selection_counts"].get(e, 0) for e in SCENES])
    counts = np.array(counts)
    assert np.all(counts.sum(axis=1) == 579)
    expected = final["overall"][FINAL_KEY]["selection_counts"]
    assert list(counts.sum(axis=0)) == [expected[e] for e in SCENES]
    aggregate = [final["overall"]["pooled"], fixed["overall"]["known_scene"], final["overall"][FINAL_KEY]]
    for metric in aggregate:
        verify_metrics(metric)
        assert metric["views"] == 1737
    for key in ["tn", "fp", "fn", "tp"]:
        assert sum(fixed["by_scene"][s][s]["confusion"][key] for s in SCENES) == aggregate[1]["confusion"][key]
    return {
        "split": "test",
        "source_images": 193,
        "views": 1737,
        "views_per_scene": 579,
        "metric": "mIoU (%), computed from aggregate confusion counts per subset",
        "scene_labels": SCENE_LABELS,
        "model_labels": MODEL_LABELS,
        "scene_miou": values,
        "selection_counts": counts.tolist(),
        "selection_percent_by_row": (counts / 579 * 100).tolist(),
        "selection_total": counts.sum(axis=0).tolist(),
        "same_scene_selection_percent": 100 * np.trace(counts) / counts.sum(),
        "overall_labels": ["Baseline：一个模型学习全部场景", "按已知场景直接选同名专家", "MAE：看图片自动选择专家"],
        "overall_miou": [100 * m["miou"] for m in aggregate],
        "sources": [
            "../results-router-ties-20261007/comparison.json",
            "../results-router-diagnostic-20261007/low_lr/test/summary.json",
        ],
    }


def setup():
    font = Path("/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc")
    if font.exists():
        font_manager.fontManager.addfont(str(font))
        family = font_manager.FontProperties(fname=font).get_name()
    else:
        family = "sans-serif"
    plt.rcParams.update({
        "font.family": family, "font.size": 12, "text.color": INK,
        "axes.labelcolor": SUB, "xtick.color": SUB, "ytick.color": INK,
        "axes.unicode_minus": False, "figure.facecolor": "white",
        "axes.facecolor": "white", "svg.fonttype": "path",
    })
    OUT.mkdir(exist_ok=True)


def header(fig, title, subtitle):
    fig.text(.045, .95, title, fontsize=21, weight="bold", va="top")
    fig.text(.045, .882, subtitle, fontsize=11.5, color=SUB, va="top")


def save(fig, stem):
    for extension in ["png", "svg"]:
        fig.savefig(OUT / f"{stem}.{extension}", dpi=180, facecolor="white")
    plt.close(fig)


def scene_performance(data):
    fig, ax = plt.subplots(figsize=(11.8, 8.6))
    fig.subplots_adjust(left=.26, right=.94, top=.76, bottom=.22)
    header(fig, "各模型在三个场景上的分割表现",
           "同一增强测试集 · 每场景 579 张 · 大字为 mIoU（%），小字为相对 Baseline 的差值")
    values = np.asarray(data["scene_miou"]).T
    cmap = LinearSegmentedColormap.from_list("performance", ["#F3F6F3", "#BBDCCB", "#21664F"])
    mesh = ax.imshow(values, cmap=cmap, vmin=60, vmax=85, aspect="auto")
    ax.set_xticks(range(3), SCENE_LABELS, fontsize=13)
    ax.set_yticks(range(5), MODEL_LABELS, fontsize=12)
    ax.xaxis.tick_top()
    ax.tick_params(axis="both", length=0, pad=15)
    for spine in ax.spines.values():
        spine.set_visible(False)
    for row in range(5):
        for col in range(3):
            value = values[row, col]
            rgb = np.asarray(cmap(mesh.norm(value))[:3])
            linear = np.where(rgb <= .04045, rgb / 12.92, ((rgb + .055) / 1.055) ** 2.4)
            luminance = float(linear @ np.array([.2126, .7152, .0722]))
            color = "white" if luminance < .179 else "black"
            ax.text(col, row-.14, f"{value:.2f}", ha="center", va="center",
                    fontsize=21, weight="bold", color=color)
            delta = "Baseline" if row == 0 else f"{value-values[0,col]:+.2f} 个百分点"
            ax.text(col, row+.20, delta, ha="center", va="center", fontsize=11, color=color)
    for col in range(3):
        row = int(values[:, col].argmax())
        ax.add_patch(Rectangle((col-.47, row-.46), .94, .92,
                               fill=False, edgecolor="white", linewidth=2))
    cax = fig.add_axes([.50, .145, .30, .014])
    colorbar = fig.colorbar(mesh, cax=cax, orientation="horizontal", ticks=[60, 65, 70, 75, 80, 85])
    colorbar.outline.set_visible(False)
    colorbar.ax.tick_params(length=0, labelsize=10, pad=4)
    fig.text(.26, .149, "颜色越深，mIoU 越高", fontsize=10.5, color=SUB)
    fig.text(.045, .073, "白框标记每列最高分；差值以该列 Baseline 为参照。", fontsize=11.5)
    fig.text(.045, .03, "分数按各场景像素统计汇总。反光专家 81.36%，略高于 MAE 的 81.13%。", fontsize=10.5, color=SUB)
    save(fig, "01-model-scene-miou")


def selection_heatmap(data):
    fig, ax = plt.subplots(figsize=(10.8, 7.5))
    fig.subplots_adjust(left=.22, right=.94, top=.75, bottom=.25)
    header(fig, "测试集专家选择分布",
           "最终 MAE · 行是输入场景，列是选中的专家 · 格内为图片数和行内占比")
    percent = np.array(data["selection_percent_by_row"])
    counts = np.array(data["selection_counts"])
    cmap = LinearSegmentedColormap.from_list("choice", ["#F1F5F2", "#ABD3BF", "#24755D"])
    ax.imshow(percent, cmap=cmap, vmin=0, vmax=100, aspect="auto")
    ax.set_xticks(range(3), EXPERT_LABELS)
    ax.set_yticks(range(3), [s + "\n579 张" for s in SCENE_LABELS])
    ax.xaxis.tick_top()
    ax.tick_params(axis="both", length=0, pad=13)
    for spine in ax.spines.values():
        spine.set_visible(False)
    for i in range(3):
        for j in range(3):
            ax.text(j, i, f"{counts[i,j]} 张\n{percent[i,j]:.1f}%", ha="center", va="center",
                    fontsize=17, linespacing=1.6, color="white" if percent[i,j] > 60 else INK)
    total = data["selection_total"]
    fig.text(.045, .16, f"总计选择：低照度专家 {total[0]} 张   |   弱分离专家 {total[1]} 张   |   反光专家 {total[2]} 张", fontsize=12)
    fig.text(.045, .103, f"{data['same_scene_selection_percent']:.2f}% 的图片交给同名场景专家，其余交给其他专家。", fontsize=12)
    fig.text(.045, .046, "颜色越深，选择占比越高（0–100%）；这是选择分布，不代表选对专家的准确率。", fontsize=10.5, color=SUB)
    save(fig, "02-expert-selection-heatmap")


def overall_comparison(data):
    fig, ax = plt.subplots(figsize=(12.5, 6.2))
    fig.subplots_adjust(left=.35, right=.94, top=.73, bottom=.30)
    header(fig, "整体收益：混合训练、按场景分工、自动选择",
           "同一批 1,737 张增强测试图（193 张来源图 × 9 个版本）· mIoU（%）")
    values = data["overall_miou"]
    ax.barh(range(3), values, height=.52, color=[COLORS[0], "#6DAA94", COLORS[4]])
    ax.set_yticks(range(3), data["overall_labels"], fontsize=12)
    ax.invert_yaxis()
    ax.set_xlim(0, 100)
    ax.set_xticks([0, 20, 40, 60, 80, 100])
    ax.set_xlabel("mIoU（%）", fontsize=11)
    ax.tick_params(axis="both", length=0, pad=10)
    ax.grid(axis="x", color="#E8EDEB", linewidth=.8)
    ax.set_axisbelow(True)
    for spine in ax.spines.values():
        spine.set_visible(False)
    for i, value in enumerate(values):
        ax.text(value+1.5, i, f"{value:.2f}%", va="center", fontsize=14, weight="bold")
    fig.text(.045, .165, f"MAE 比 Baseline 高 {values[2]-values[0]:.2f} 点；比按已知场景直接选专家高 {values[2]-values[1]:.2f} 点。", fontsize=13)
    fig.text(.045, .102, "“按已知场景”直接使用增强类别，作为参照；MAE 只看输入图片，不使用场景标签。", fontsize=10.5, color=SUB)
    fig.text(.045, .047, "本图描述当前测试结果。测试集后期参与过错误分析；验证集上最终 MAE 尚未超过 Baseline。", fontsize=10, color=SUB)
    save(fig, "03-overall-miou-comparison")


def main():
    setup()
    data = prepare()
    scene_performance(data)
    selection_heatmap(data)
    overall_comparison(data)
    (OUT / "chart-data.json").write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n")
    print(json.dumps({"output": str(OUT), "overall_miou": data["overall_miou"],
                      "selection_counts": data["selection_counts"],
                      "same_scene_percent": data["same_scene_selection_percent"]}, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
