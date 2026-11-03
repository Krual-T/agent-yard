---
type: Research Record
title: 蓝藻三类标注：Luna 前置准备与操作指令
description: V1全部1200张原图使用双Luna生产者消费者预标注；完整场景识别干扰，串行审核通过或存疑，轻重标准仍为草案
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
  - id: v1-inventory
    resource: file:///home/Shaokun.Tang/.codex/visualizations/2026/11/02/01a19b00-3b0e-76c3-ae9f-fb7a0ba34790/v1-annotation-source.json
    author: process:codex-gpt-6-luna
  - id: v1-runtime
    resource: file:///home/Shaokun.Tang/.codex/visualizations/2026/11/02/01a19b00-3b0e-76c3-ae9f-fb7a0ba34790/v1-dual-luna/
    author: process:codex
  - id: dual-agent-method
    resource: https://docs.cvat.ai/docs/qa-analytics/manual-qa/
    author: CVAT
---

# 蓝藻三类标注：Luna 前置准备与操作指令

2026-11-02，汤少坤希望使用 **GPT-6 Luna（`gpt-6-luna`）**，沿颜色分区的方法辅助标注，前置准备应让它通过简单操作完成识别。本人明确：**反光区域如果无法识别，可以归背景类。** 这条规则已确定；下述轻重外观标准和示例由 Jarvis 提议，等待本人确认。

## V1 全量双 Luna 流程

同日，本人进一步要求双子智能体串行审核，结果为“通过／存疑”，采用生产者—消费者流程处理全量，并明确数据范围为 **V1**。本次批次保留原始分辨率、完整场景与既有划分；此前 8 张 V2 水面裁图保留为方法开发历史。

入口：[cyanobacteria_pipeline.py](../../../scripts/cyanobacteria_pipeline.py)。完整标注与审核口径统一保存到 [cyanobacteria_annotation_rules.md](../../../scripts/cyanobacteria_annotation_rules.md)，复制为批次 `RULES.md`，当前版本为 `cyanobacteria-visual-draft-20261102-r2`。r2 使用逐编号固定字段表，轻重语义标准沿用；初跑规则保留为批次 `RULES.20261102-r1.md`，实际请求各自记录使用版本。

V1 只读实查为 **1200 张、6,217,809,920 字节**，原目录 `/data1/tsk/cyanobacteria_mae/蓝藻-分割/v1/dataset/images`。固定 `splits/v1-date-group-s42` 的 train／val／test 为 821／186／193，原清单无重复、漏分及日期泄漏。远端图像与旧标签保持原样；本次工作副本与生成结果放在会话产物目录，均不进入 Git。

```text
V1 完整原图 → 编号任务包 → Luna 标注员 → 待审核队列 → Luna 审核员
                                                        ├─ pass → 原尺寸 0/1/2 掩膜
                                                        └─ suspect → 原稿、编号、依据与建议
```

两个角色均固定为 `gpt-6-luna`，每张图使用独立的 Codex CLI 上下文，实际附上图片内容并要求结构化 JSON。标注员给每个编号的固定字段选择背景／轻度／重度／不可辨反光／存疑，所有字段均为输出 schema 的必填项；程序据此生成标准类别与反光列表。同图先标后审，跨图可重叠执行；在途上限为两张。SQLite 保存领取、原稿、审核结论和错误，后台 supervisor 持续消费直至任务耗尽。模型调用失败会留下错误并停止领取，便于修复后续跑；语义存疑会正常分流并继续下一张。

审核员拥有原始图片与独立角色指令，先自行判断，再比较原稿。相同模型的两次判断可能共享偏差，结果保留为预标注。通过后的来源说明仍明确 `human_review=pending`、`rules_status=draft`。

### 每名 Luna 实际收到的内容

| 输入 | 标注员 | 审核员 |
| --- | --- | --- |
| 完整 RGB 场景预览 `scene.jpg`，最长边不超过 1600，保留岸上与所有干扰 | 附图 | 附图 |
| 带区域编号总览 `overview.jpg`，最长边不超过 1920 | 附图 | 附图 |
| `task.json` 列出的全部 `regions-XX.jpg`，每页 12 个区域、原色和高亮并排 | 附图 | 附图 |
| 同批冻结的参考样例提案 | 附图 | 附图 |
| 标注叠加图：背景灰、轻度黄、重度红、存疑紫 | — | 附图 |
| 完整 `RULES.md`、区域清单、原图名、范围和模板 | 提示词正文 | 提示词正文 |
| 标注员的结构化 JSON 原稿 | — | 提示词正文 |

工作包的 `image.png` 与 `region-ids.png` 保留输入原像素尺寸，模型接收上表所列的可读预览与卡片，最终掩膜回填到这些既定像素区域。旧掩膜不作为新类别依据。首次 V1 实测有 38 个候选编号、4 页区域卡片，标注员实际附 7 张图，审核员附 8 张。精确图片路径、规则版本和模型配置保存为 `*-request.json`，输入元数据保存为 `producer-input.json`／`reviewer-input.json`。

岸上植被、建筑、船只、设施、明确倒影等归背景。难分的浮草、藻体、水色或阴影进入存疑；编号同时跨岸线与水面、同时含藻体与背景或不同等级时，也进入存疑。不可辨反光依本人规则归背景，另存反光位置。完整细则以批次规则文件为准。

### 启动、进度与续跑

```bash
uv run --script scripts/cyanobacteria_pipeline.py init \
  --images /绝对路径/V1原图目录 --splits /绝对路径/原始划分目录 \
  --centers /绝对路径/冻结颜色中心.json --reference /绝对路径/参考图.jpg \
  --dataset V1 --out /绝对路径/新批次
uv run --script scripts/cyanobacteria_pipeline.py run --run /绝对路径/新批次 --detach
uv run --script scripts/cyanobacteria_pipeline.py status --run /绝对路径/新批次
```

`stop --run 批次` 在当前调用完成后停止领取；再次 `run` 继续原队列。模型调用失败的任务先用 `retry --run 批次 --job 编号` 恢复，再运行。审核已通过而导出中断时，重启自动补导出，失败原因保存在任务中。已完成的通过与存疑结论保持原样。

`summary.json` 随每次审核更新；`status` 或批次结束时生成完整 `manifest.jsonl`、`accepted.jsonl` 和 `suspect.jsonl`。通过清单只包含已经导出掩膜的记录，保留原 train／val／test 归属；存疑清单保存原稿、具体编号与理由。`all_reviewed=true` 表示全部图已得到通过或存疑结论；完整 `status` 中的 `pending_exports=0` 表示通过项导出齐备。人工确认口径和抽查在正式训练发布前完成。

本批次位于 `/home/Shaokun.Tang/.codex/visualizations/2026/11/02/01a19b00-3b0e-76c3-ae9f-fb7a0ba34790/v1-dual-luna/`。执行快照保存在其 `tool/`，供长任务运行。已创建 1200 张队列并启动后台；运行情况以实时队列及汇总为准。

首张 V1 原图已完成两次真实 Luna 调用：标注员将 31/38 个编号保留复核，审核员判 `suspect`。主要依据是均匀泛绿但缺少稳定可辨藻体，以及近岸设施、阴影和反光混合；该图没有导出可用掩膜。该结果验证了存疑分流。全量初跑中出现漏填编号与反光字段冲突，当前 r2 使用每个编号一个必填字段、五选一的格式；程序生成互斥类别及反光子集，旧请求和回复保持原样。针对性工程验证共 11 项，覆盖并发领取、在途上限、领取恢复、禁止自审、未解决项阻止通过、通过后原尺寸掩膜、导出中断恢复、导出错误持久化、来源清单与既有划分并存、固定编号表转换及漏填／未知选择拒绝。

### 2026-11-03 运行复查

北京时间 09:21 实查 SQLite：1200 张中 **386 张完成双角色审核（32.2%）**，其中通过 7、存疑 379；另有 5 张待审或正在审核、809 张尚未开始。原 supervisor 在 08:14 因第 390 张审核调用超过 300 秒而退出；此前第 98、196、215 张出现审核结论与字段矛盾，均被程序拒绝。09:20 已将这四项重新入审核队列并恢复后台，将本次调用超时上限改为 600 秒，保留已有通过和存疑结果。

上述 7 张通过项均已导出，类别全部为背景，尚无通过审核的轻度或重度样本。379 张存疑中，333 张在标注阶段已有 `review` 编号；审核记录反复出现岸线／反光混合、均匀泛绿水面缺少可辨藻体、轻重难以确定，也存在审核员对规则或叠加图的解释矛盾。当前流程能积累待复核证据，可用三类标注的产出仍很低；后续处理须结合分区细化、口径确认和人工抽查。该快照来自批次队列、逐图原稿及审核记录；后续数量以实时队列为准。

**09:25，汤少坤明确要求暂停。** 已通过 `stop` 写入批次 `STOP`，停止领取新任务；09:26 实查已有 391 张完成审核（通过 8、存疑 383），第 392 张标注仍在收尾，另 808 张尚未开始。当前调用完成后 supervisor 自动退出，所有原稿和审核结果保留。本人明确要求继续前，不重新启动批次。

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

单张准备命令默认约 12 个空间分区，全量 pipeline 默认约 24 个，和颜色分组相交后最多约三倍数量。混合区域进入 `review`；后续可对存疑图增加分区数量、复核新编号图后重新标注。新增区域的语义仍需看 RGB 判断。

## 给 Luna 的直接指令

全量批次使用上方链接的完整规则文件。下列是早期单张交接的简版示例，补齐干扰物细则时以完整规则文件为准。各包 `task.json`、`overview.jpg`、`region_pages` 与模板均已准备好。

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
