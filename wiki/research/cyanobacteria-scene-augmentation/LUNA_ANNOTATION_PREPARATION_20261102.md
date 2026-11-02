---
type: Research Record
title: 蓝藻三类标注：Luna 前置准备与操作指令
description: 用固定颜色候选区域降低 Luna 的标注操作量；不可辨认反光归背景已由本人确定，轻重外观标准及示例待本人确认
status: draft
tags: [cyanobacteria, annotation, segmentation, luna, color-clustering]
sources:
  - id: owner-request-20261102
    resource: conversation://codex/01a19b00-3b0e-76c3-ae9f-fb7a0ba34790
    author: human:tang-shaokun
  - id: previous-probe
    resource: COLOR_PARTITION_PROBE_20261030.md
    author: process:codex
  - id: openai-luna
    resource: https://developers.openai.com/api/docs/models/gpt-6-luna
    author: OpenAI
  - id: openai-vision
    resource: https://developers.openai.com/api/docs/guides/images-vision
    author: OpenAI
  - id: slic
    resource: https://www.epfl.ch/labs/ivrl/research/slic-superpixels/
    author: EPFL
  - id: luna-draft-pilot
    resource: file:///home/Shaokun.Tang/.codex/visualizations/2026/11/02/01a19b00-3b0e-76c3-ae9f-fb7a0ba34790/luna-annotation/pilot-luna/
    author: process:codex-gpt-6-luna
---

# 蓝藻三类标注：Luna 前置准备与操作指令

2026-11-02，汤少坤希望使用 **GPT-6 Luna（`gpt-6-luna`）**，沿颜色分区的方法辅助标注，前置准备应让它通过简单操作完成识别。本人明确：**反光区域如果无法识别，可以归背景类。** 这条规则已确定；下述轻重外观标准和示例由 Jarvis 提议，等待本人确认。

## 标注目标与当前标准

每个像素最终使用 `0 / 1 / 2` 三类。任务按 RGB 图像中的可见外观划级，后续训练也按此解释标签。当前没有浓度、生物量或叶绿素实测标定。

| 值 | 名称 | 操作标准 | 状态 |
| --- | --- | --- | --- |
| 0 | 背景 | 已确认的普通水面、陆地、岸边植被、设施；反光使藻体不可辨认的像素也归此类 | 不可辨认反光归 0 已由本人确定；其余沿背景类用途 |
| 1 | 轻度可见蓝藻 | 可辨认的稀疏颗粒、薄层或较淡藻丝，水面底色仍明显透出；使用同一组跨图参考样例 | Jarvis 提议，待确认 |
| 2 | 重度可见蓝藻 | 较致密、连续、明显的绿色藻带、藻膜或聚积斑，符合参考样例 | Jarvis 提议，待确认 |

有反光但藻体仍清楚的局部，照常判 1 或 2。均匀泛绿且缺少可辨认藻体、或者轻重边界拿不准时放入 `review`，由本人统一口径。`review` 是工作状态，训练掩膜仍只有三类。

在当前约定下，背景类包含不可辨认的反光水面。面积统计应同时报告这一规则及对应像素比例。程序额外导出 `glare-background.png` 保存这些位置，供复核使用，主掩膜中的值保持 0。

## 程序先准备什么

实现入口：[cyanobacteria_annotation.py](../../../scripts/cyanobacteria_annotation.py)。脚本通过 `uv run --script` 使用独立依赖，不调用模型。

1. **水面范围。** 优先提供与原图同尺寸的水域掩膜；水域外按背景处理。现有演示使用 10 月 30 日已经裁好的水面矩形图，设施等残留仍需判背景。正式数据的水域掩膜须先复核；旧的蓝藻二值掩膜不能代替水域掩膜。
2. **颜色候选。** 冻结上次水面小试的三个 Lab `a*b*` 中心，交接包保存原数值。新图直接分配到这些颜色中心，保持跨图一致。A/B/C 仅是颜色组，语义类别由看图决定。
3. **局部编号。** 将颜色组与 SLIC 局部分区取交集，生成区域编号。一个编号可能含若干颜色相近的小片，须查看全部高亮位置。区域 0 表示水域外。
4. **阅读材料。** 每张图提供完整 RGB、带编号总览、每页 12 个区域的放大卡片、区域清单，以及待填写 JSON。卡片左边保留原色，右边压暗区域外的内容。

每张图默认约 12 个空间分区，和颜色分组相交后最多约三倍数量。混合区域进入 `review`；准备方对该图增加分区数量、复核新编号图后再交给 Luna。新增区域的语义仍需看 RGB 判断。

## 给 Luna 的直接指令

以下指令用于标注口径和示例确认后的执行。启动时附上当前任务包路径；各包 `task.json`、`overview.jpg`、`region_pages` 与模板均已准备好。

```text
你负责蓝藻 RGB 图像的三类预标注。每次只处理一个任务包。

先读 task.json，再实际查看 image.png、overview.jpg 和 task.json 中列出的全部区域卡片。
使用任务附带、经本人确认的参考样例判断：
0 背景；1 稀疏、较淡但可辨认的蓝藻；2 较致密、连续、明显的藻带或聚积。
反光处无法辨认藻体，标 0，并把对应编号加入 glare_background。
反光处能清楚看见的藻体，仍照常判 1 或 2。

把每个候选编号恰好分到 background、light、heavy 或 review 的一个列表。
glare_background 是 background 的子集，用于保存判背景的反光位置。
按原图、参考样例和区域内全部高亮像素判断，A/B/C 颜色组编号仅供辅助。
同一编号同时覆盖可见藻体和不可辨反光、包含不同等级，或普通水色与藻色难区分时，放 review。

沿用 labels.template.json 的 schema 和 image，填写 labels.json。只输出 JSON；
note 用一句话说明待复核原因；没有问题写空字符串。
本轮只做预标注，原图、旧掩膜和模型权重保持原样。
```

如果通过 Codex 文件工具执行，Luna 的操作就是读任务、看图、填 JSON。通过 API 执行时，调用方实际附上图片内容；本地路径字符串本身不会传入图像。

输出结构如下；编号仅演示格式，执行时使用任务包真实编号：

```json
{
  "schema": "cyanobacteria-regions/v1",
  "image": "05-original.png",
  "background": [1, 2],
  "light": [3],
  "heavy": [4],
  "glare_background": [2],
  "review": [],
  "note": ""
}
```

## 执行命令

在 LifeKernel 仓库根运行。下列 `/绝对路径/` 是需要替换的参数，输出目录须为新目录。

```bash
uv run --script scripts/cyanobacteria_annotation.py prepare \
  --image /绝对路径/原图.png \
  --water-mask /绝对路径/水域掩膜.png \
  --centers /绝对路径/冻结颜色中心.json \
  --out /绝对路径/任务包
```

输入已经是检查过的水面裁图时，可以省略 `--water-mask`。`--roi 左,上,右,下` 可裁取输入的局部；导出尺寸为该裁图尺寸。脚本保留输入像素网格，预览图另行排版。输出尺寸、原图尺寸及裁剪位置都写入 `task.json`。

Luna 填好 JSON 且 `review` 清空后：

```bash
uv run --script scripts/cyanobacteria_annotation.py export \
  --pack /绝对路径/任务包 \
  --labels /绝对路径/labels.json \
  --out /绝对路径/预标注结果
```

程序检查编号覆盖、重复与未知编号、图片对应关系、反光子集及待复核状态；通过后输出灰度 `mask.png`（值 0/1/2）、`overlay.png`、`glare-background.png`、标注决策和来源说明。结果状态标为 `preannotation_pending_human_review`。

## 本次交接范围

产物位于 `/home/Shaokun.Tang/.codex/visualizations/2026/11/02/01a19b00-3b0e-76c3-ae9f-fb7a0ba34790/luna-annotation/`。包含上次 8 张水面裁图的任务包、冻结颜色中心、参考样例提案和启动文件。

这些图源自已经用于诊断的 V2 test，本轮沿用为开发与标注校准材料。裁图最大边约 960 像素，掩膜也只覆盖该裁图网格。正式原图需要重新按原分辨率准备；裁图外的水域仍需标注。

本轮完成准备材料，并使用用户指定的 GPT-6 Luna 对第 5、6、7 张做了草稿试标。执行者实际读取图片与区域卡片，产物位于 `pilot-luna/labels-05.json`、`labels-06.json`、`labels-07.json`。主控核对区域覆盖及反光子集；第 7 张的掩膜已导出，第 5、6 张保留待复核项。

| 样例 | 背景编号数 | 轻度编号数 | 重度编号数 | 待复核编号数 | 背景中另记反光的编号数 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 05 | 4 | 9 | 2 | 8 | 0 |
| 06 | 9 | 1 | 1 | 10 | 2 |
| 07 | 11 | 0 | 0 | 0 | 0 |

这些数量按候选编号计。编号大小不同，数量比例不代表像素面积或准确率。主要待复核原因是同一编号内的藻体、水色及反光混合，以及少数极小碎片；候选分区与当前外观标准仍需调整，现阶段保留为预标注。轻重样例尚待本人确认，未做人工金标准对照或全量标注。

技术验证已覆盖三类像素映射、反光位置记录、漏标／重复／未知编号／图片错配／反光不属于背景／待复核项的拒绝，以及水域掩膜、裁剪坐标、输出像素尺寸与水域外背景。后续先处理这组真实待复核区域；确认标准后，再选按日期隔离的正式训练数据，并保留独立评测数据。

## 方法依据

[OpenAI Docs 的 Luna 模型页](https://developers.openai.com/api/docs/models/gpt-6-luna)列明其支持图像输入；[图像使用文档](https://developers.openai.com/api/docs/guides/images-vision)提示精确空间定位有局限。本方案由程序提供像素区域，Luna 输出编号与类别，程序据此生成掩膜。

[SLIC 原作者页面](https://www.epfl.ch/labs/ivrl/research/slic-superpixels/)介绍了颜色与空间联合分区；实现使用 [scikit-image 的 SLIC 接口](https://scikit-image.org/docs/stable/api/skimage.segmentation.html#skimage.segmentation.slic)。固定颜色中心来自[已有颜色小试](COLOR_PARTITION_PROBE_20261030.md)，适用性仍须结合新图复核。
