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
    model_overall = [fixed["overall"][k] for k in ["pooled", *SCENES]] + [aggregate[2]]
    for metric in model_overall:
        verify_metrics(metric)
        assert metric["views"] == 1737
    return {
        "split": "test",
        "source_images": 193,
        "views": 1737,
        "views_per_scene": 579,
        "metric": "mIoU (%), computed from aggregate confusion counts per subset",
        "scene_labels": SCENE_LABELS,
        "model_labels": MODEL_LABELS,
        "scene_miou": values,
        "model_overall_miou": [100 * m["miou"] for m in model_overall],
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
    fig, axes = plt.subplots(1, 4, figsize=(14.8, 6.6), sharey=True)
    fig.subplots_adjust(left=.18, right=.98, top=.73, bottom=.15, wspace=.25)
    fig.text(.5, .95, "各模型的总体与分场景表现",
             ha="center", va="top", fontsize=21, weight="bold", color="#252B33")
    fig.text(.5, .86, "点越靠右，分数越高 · 虚线为该组 Baseline · 蓝色加粗标出每组最高分",
             ha="center", va="top", fontsize=11, color="#6B7280")
    groups = [data["model_overall_miou"], *data["scene_miou"]]
    for ax, label, group in zip(axes, ["总体", *SCENE_LABELS], groups):
        values = np.asarray(group)
        ax.set_xlim(58, 86)
        ax.set_ylim(4.5, -.7)
        ax.set_title(label, fontsize=14, weight="bold", color="#252B33", pad=18)
        ax.set_xticks([60, 70, 80, 85])
        ax.set_yticks(range(5), MODEL_LABELS, fontsize=12, color="#252B33")
        ax.tick_params(axis="both", length=0, pad=12, labelsize=11)
        ax.grid(axis="y", color="#EDF0F3", linewidth=.8)
        ax.axvline(values[0], color="#9BA3AD", linestyle=(0, (3, 4)), linewidth=1, zorder=1)
        for spine in ax.spines.values():
            spine.set_visible(False)
        for row, value in enumerate(values):
            best = value == values.max()
            color = "#234C74" if best else "#59616C"
            ax.plot([values[0], value], [row, row], color=color if best else "#B6BDC6",
                    linewidth=2, zorder=2)
            ax.scatter(value, row, s=75 if best else 45, color=color, zorder=3)
            ax.annotate(f"{value:.2f}", (value, row), xytext=(0, 10),
                        textcoords="offset points", ha="center", va="bottom",
                        fontsize=13, weight="bold" if best else "normal", color=color,
                        bbox={"facecolor": "white", "edgecolor": "none", "pad": .2}, zorder=4)
    fig.supxlabel("mIoU（%）", x=.58, y=.055, fontsize=11, color="#6B7280")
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
    fig, ax = plt.subplots(figsize=(10.8, 8.1))
    fig.subplots_adjust(left=.11, right=.95, top=.77, bottom=.32)
    fig.text(.5, .95, "整体收益：混合训练、按场景分工、自动选择",
             ha="center", va="top", fontsize=21, weight="bold")
    fig.text(.5, .88, "同一批 1,737 张增强测试图（193 张来源图 × 9 个版本）",
             ha="center", va="top", fontsize=11.5, color=SUB)
    values = data["overall_miou"]
    ax.bar(range(3), np.asarray(values)-75, bottom=75, width=.30,
           color=[COLORS[0], "#91A9BF", "#234C74"])
    ax.set_xticks(range(3), ["Baseline\n混合训练", "按已知场景\n直接选同名专家", "MAE\n看图片自动选择专家"], fontsize=12)
    ax.set_xlim(-.5, 2.5)
    ax.set_ylim(75, 83)
    ax.set_yticks(range(75, 84))
    ax.set_ylabel("mIoU（%）", fontsize=11)
    ax.tick_params(axis="both", length=0, pad=10)
    ax.grid(axis="y", color="#E8EDEB", linewidth=.8)
    ax.set_axisbelow(True)
    for spine in ax.spines.values():
        spine.set_visible(False)
    for i, value in enumerate(values):
        ax.text(i, value+.25, f"{value:.2f}%", ha="center", va="bottom",
                fontsize=15, weight="bold")
    fig.text(.045, .165, f"MAE 比 Baseline 高 {values[2]-values[0]:.2f} 点；比按已知场景直接选专家高 {values[2]-values[1]:.2f} 点。", fontsize=13)
    fig.text(.045, .102, "“按已知场景”直接使用增强类别，作为参照；MAE 只看输入图片，不使用场景标签。", fontsize=10.5, color=SUB)
    fig.text(.045, .047, "本图描述当前测试结果。测试集后期参与过错误分析；验证集上最终 MAE 尚未超过 Baseline。", fontsize=10, color=SUB)
    save(fig, "03-overall-miou-comparison")


def failure_examples():
    source = ROOT.parents[1] / "tmp/router-failures-20261007/visuals"
    cases = {c["case_id"]: c for c in load("results-router-failures-20261007/visual-audit.json")["cases"]}
    for case_id, title, stem in [
        ("case-02", "选错专家造成大片蓝藻漏检", "04-routing-failure"),
        ("case-04", "三个专家共同漏检", "05-shared-expert-failure"),
    ]:
        selected = cases[case_id]["input"]["selected"]
        fig, axes = plt.subplots(1, 5, figsize=(15, 4.4))
        fig.subplots_adjust(left=.025, right=.975, bottom=.045, top=.69, wspace=.06)
        fig.text(.5, .96, title, ha="center", va="top", fontsize=21, weight="bold")
        fig.text(.5, .85, "低学习率版本诊断 · 标注与预测图中，白色为蓝藻，黑色为背景",
                 ha="center", va="top", fontsize=11, color=SUB)
        files = ["rgb896.png", "gt.png", *[s + "_mask.png" for s in SCENES]]
        labels = ["输入图片", "人工标注", *EXPERT_LABELS]
        for i, (ax, filename, label) in enumerate(zip(axes, files, labels)):
            chosen = i >= 2 and SCENES[i-2] == selected
            ax.imshow(plt.imread(source / case_id / filename), cmap="gray", vmin=0, vmax=1)
            ax.set_title(label + ("（当时选中）" if chosen else ""), fontsize=12,
                         color="#234C74" if chosen else "#333A43",
                         weight="bold" if chosen else "normal", pad=10)
            ax.set_xticks([])
            ax.set_yticks([])
            for spine in ax.spines.values():
                spine.set_color("#CAD0D7")
                spine.set_linewidth(.6)
        save(fig, stem)


def project_timeline():
    # Approximate month positions read from Fig. 4.2-1 in the project-directory
    # implementation plan, not the older Documents/ draft. Bars show planned
    # windows only; status text records known scope as of 2026-10-09.
    tasks = [
        ("数据整理与标注质检", 0, 1.25, "分割数据完成；其余待核查", False),
        ("分类模型研发", 1.05, 3.30, "已有初版，下一阶段重点", False),
        ("分割基础模型研发", 1.05, 3.45, "本轮研发完成", True),
        ("面积换算算法研发", 1.05, 4.25, "已有成果，待复核接入", False),
        ("专家模型库研发", 2.15, 4.65, "三场景分割专家完成", True),
        ("MAE 动态选择方法研发", 4.10, 5.60, "分割路由本轮研发完成", True),
        ("系统集成与接口联调", 5.05, 6.35, "待本轮成果接入与联调", False),
        ("测试整改与验收归档", 5.75, 6.95, "待完成本轮测试与验收", False),
    ]
    fig, ax = plt.subplots(figsize=(15, 8.4))
    fig.subplots_adjust(left=.205, right=.74, top=.79, bottom=.12)
    fig.text(.5, .96, "项目计划与当前进度", ha="center", va="top", fontsize=22, weight="bold")
    fig.text(.5, .887, "2026 年 6—12 月 · 条形表示原计划时间窗口 · 右侧为 10 月 9 日完成状态",
             ha="center", va="top", fontsize=11.5, color=SUB)
    ax.set_xlim(0, 7)
    ax.set_ylim(7.6, -.6)
    ax.set_xticks(np.arange(7)+.5, [f"{m}月" for m in range(6, 13)], fontsize=12)
    ax.xaxis.tick_top()
    ax.set_yticks(range(8), [t[0] for t in tasks], fontsize=12)
    ax.tick_params(axis="both", length=0, pad=12)
    for edge in range(8):
        ax.axvline(edge, color="#E6EAEE", linewidth=.8, zorder=0)
    ax.axhspan(.5, 1.5, color="#EFF4F9", zorder=0)
    ax.text(1.03, 1.04, "当前状态", transform=ax.transAxes, fontsize=12, weight="bold")
    for row, (_, start, end, status, done) in enumerate(tasks):
        ax.barh(row, end-start, left=start, height=.30,
                color="#7193B3" if row == 1 else "#B6C0C9", zorder=2)
        color = "#234C74" if row == 1 else ("#24755D" if done else "#60716D")
        ax.text(1.03, row, status, transform=ax.get_yaxis_transform(), va="center",
                fontsize=11.5, color=color, weight="bold" if done or row == 1 else "normal")
    current = 4 + 8/31
    ax.axvline(current, color="#234C74", linestyle=(0, (4, 4)), linewidth=1.3, zorder=3)
    ax.text(current, -.055, "10/9 当前", transform=ax.get_xaxis_transform(),
            ha="center", va="top", fontsize=11, color="#234C74")
    for spine in ax.spines.values():
        spine.set_visible(False)
    fig.text(.205, .035, "时间窗口按实施方案原甘特图近似重绘；完成状态指本轮研发范围。",
             fontsize=10.5, color=SUB)
    save(fig, "06-project-timeline")


def main():
    setup()
    data = prepare()
    scene_performance(data)
    selection_heatmap(data)
    overall_comparison(data)
    failure_examples()
    project_timeline()
    (OUT / "chart-data.json").write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n")
    print(json.dumps({"output": str(OUT), "overall_miou": data["overall_miou"],
                      "selection_counts": data["selection_counts"],
                      "same_scene_percent": data["same_scene_selection_percent"]}, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
