---
type: Research Record
title: "蓝藻场景增强原型"
description: "研究记录：蓝藻场景增强原型；适用日期与验证范围见正文"
status: draft
sources:
  - id: original-research-record
    resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/cyanobacteria-scene-augmentation/README.md"
    author: project:lifekernel
generated:
  by: agent:jarvis
  at: "2026-12-15T20:22:14+08:00"
---

# 蓝藻场景增强原型

## 目的与边界

2026-10-04，当前执行为[成像机制增强与专家训练](/episodic/2026/10/04/experiments/cyanobacteria/segmentation/MECHANISM_SCENES_V1.md)：低照度／噪声、弱藻水分离、镜面反光三种机制，V1纯增强数据、完整epoch、三专家加混合基线。已完成同图预览并启动完整构建→训练→交叉评测流水线。方法依据见[调研复核](/episodic/2026/10/04/experiments/cyanobacteria/segmentation/EVIDENCE_REVIEW_20261004.md)。

2026-10-02，汤少坤明确国庆目标：通过场景定向增强构造数据集，训练多个专家模型。首轮完整数据与训练见[三场景完整数据集与训练](/episodic/2026/10/02/experiments/cyanobacteria/segmentation/THREE_SCENES_V1.md)。此前小试队列已停止，已有权重保留；以下预览和 8-epoch 记录属于历史，不作为当前工作前置。

`prototype.py` 复用 V1 的日期隔离划分、场景索引与 E0 已保存的 validation 指标。它只读取训练样本及少量未经增强的 validation 参考图，不打开 test 图像或掩膜，不修改原始数据、既有训练代码或 checkpoint，不运行模型训练或推理。

原型仅输出最长边 896 像素的预览，**不是**既有训练入口的 `resize_shorter_side=1536 + 896 crop` 数据面，不能直接拿来替代正式训练数据。

## 当前三种视觉假设

| 假设 | 弱 / 中 / 强参数 | 实现 | 主要限制 |
| --- | --- | --- | --- |
| 暗光与局部阴影 | EV `-0.3/-0.6/-1.0`；阴影系数 `0.15/0.30/0.45` | sRGB 转线性光后降低曝光，叠加平滑空间衰减 | 未标定相机响应、噪声或真实阴影分布；不能据此证明是真实暗光场景 |
| 低对比 | 对线性 RGB 通道均值的偏离缩放为 `0.85/0.65/0.45` | 全图对比压缩，不读取掩膜决定变换 | 不等于真实浑浊、薄层水华或生态密度变化；同时影响陆地背景 |
| 局部高光代理 | 最大混合不透明度 `0.15/0.30/0.50` | 平滑椭圆包络与程序纹理混合白光 | 未约束水面区域，不是水面反射物理模型；可能覆盖设施、陆地或目标证据，**仅供审核** |

三档使用同一张原图、同一 seed 和同一空间场，只改变强度，便于判断变化来源。增强函数不接收掩膜；掩膜仅用于叠加、几何对齐和审核诊断。目标语义没有因“文件位置不变”自动获得保真保证。

## 样本与参考

- 从 authoritative train 名单选 20 张：按日期轮转、前景占比候选档位和拍摄段去重选择；前景占比只用于离线覆盖性抽样，不是部署特征。
- 生成 `20 × 3 场景 × 3 强度 = 180` 张原型变体，各变体在 manifest 中指回原图、共享预览掩膜、参数与 seed。
- 从全部 186 张 validation 的既有指标中，按未确认代理字段和 E0 前景 IoU 选择少量代表参考图。代理标签不能当真实场景标签，也不能把审核参考样本当作无偏性能估计集。
- 所有预览的 `training_approved` 都为 `false`。
- 原始图像、掩膜、CSV 快照、图片和运行 manifest 留在忽略的 `tmp/`，不进入 LifeKernel Git；本目录只跟踪代码和可审计的结论。

## 复现

在 HHU 3090 项目的现有 Python 环境运行，不需要安装依赖。以下命令的 `--output` 必须是不存在的新目录，以免覆盖旧结果。

```bash
/home/tsk/projects/cyanobacteria_mae/.venv/bin/python prototype.py --self-test

/home/tsk/projects/cyanobacteria_mae/.venv/bin/python prototype.py \
  --dataset-root /home/tsk/projects/cyanobacteria_mae/data/蓝藻-分割/v1/dataset \
  --scene-index /home/tsk/projects/cyanobacteria_mae/docs/analysis/v1-scene-index/scene_index.csv \
  --split-dir /home/tsk/projects/cyanobacteria_mae/splits/v1-date-group-s42 \
  --eval-csv /home/tsk/projects/cyanobacteria_mae/docs/analysis/v1-date-s42-augmentation-evals/gamma/per_image_metrics.csv \
  --output /tmp/cyanobacteria-scene-prototype-new \
  --count 20 --max-side 896 --seed 42
```

自测针对仍影响本次实验的不确定性：形状与类型、可复现性、源数组不被修改、色彩空间往返、低对比强度次序，以及非训练样本不会进入增强抽样。正式运行额外检查索引与三个名单一致、日期和图像不跨集合、E0 指标恰好覆盖 validation，以及打开的图像与掩膜尺寸一致。读取 test 的名单与已有元数据只为确认隔离，不读取 test 像素或表现。

## 下一步判断

以下是首轮预览阶段的建议；当前行动以[三场景完整数据集与训练](/episodic/2026/10/02/experiments/cyanobacteria/segmentation/THREE_SCENES_V1.md)为准。

先审核真实参考和弱、中、强样图，删除不合理场景与强度；再确定专家训练集的构造和取样比例。最终应在预先定义的真实 validation 场景子集上比较 E0 与所有专家，并同时报告全局代价。仅在合成扰动上有提升，不足以声称真实场景专长。

## 2026-10-02 首轮实跑结果

- 在现有 HHU 3090 Python 环境通过自测并完成原型运行，无额外依赖安装。
- 既有日期隔离划分为 train 821 / validation 186 / test 193；索引与名单、图像与日期隔离检查通过。
- 20 张训练样本覆盖 17 个日期和 20 个拍摄段，原始前景占比范围为 `0—0.8947`；生成 180 张预览和 15 张训练对照页。
- 读取全部 186 张 validation 的已保存指标，并打开 24 条参考记录对应的 18 张独立 validation 图像；生成 4 张参考页。未打开 test 图像或掩膜。
- 错误指标仍来自 2026-08-28 的 E0 评测，本次未重新运行推理。

以下是未经人工确认的候选统计，集合可重叠，不是场景支持量或因果归因：

| 代理候选 | validation 张数 / 日期数 | 其中 E0 前景 IoU < 0.5 的张数 |
| --- | --- | --- |
| 较暗图像 | 49 / 6 | 14 |
| 低对比 | 15 / 3 | 8 |
| 高光／反光 | 20 / 4 | 6 |
| 波纹纹理 | 82 / 5 | 27 |
| 稀疏前景 | 35 / 6 | 28 |
| 复杂边界 | 60 / 6 | 31 |

Jarvis 对部分代表页的初审判断（不是用户已批准的训练决定）：

1. **低对比原型保留为候选**。弱、中档可进入后续试验讨论，强档仍需检查目标可辨性；全图对比压缩不等于已经模拟了真实浑浊机制。
2. **降曝光／阴影原型保留为合成鲁棒性候选**。代表参考中的“较暗”代理包含正常白天的绿色水面，不能据此认定已存在 49 张真实低照场景，更不能把低亮度当成模型失败原因。
3. **当前高光原型不建议用于训练**。预览中出现整齐人工条纹，且纹理可能跨越水面和设施；与真实反光参考不匹配。需要改造或替换配方，不能只是提高强度。
4. 波纹、岸线和稀疏前景仍是值得关注的真实失败条件，但本轮没有为它们生成获准训练的数据。

本地预览、原型变体和运行 manifest 保存在 `/home/Shaokun.Tang/Projects/LifeKernel/tmp/cyanobacteria-scenes-20261002-wAQq7f/`。远端隔离运行目录为 `/tmp/cyanobacteria-scenes-20261002-EpK0gD/`，不作为长期唯一副本。源训练项目没有被修改。

## 2026-10-02 真实水华斑块合成小试

用户在文献比较后要求“做一下看看效果”。`copy_paste_preview.py` 动态导入服务器已有 `scripts/build_barrientos_composites.py` 的提取、几何变换、位置选择和融合函数，在隔离目录完成可视预览；没有修改服务器源脚本、正式数据或模型。论文证据与适用限制见 [Wiki 文献比较](/semantic/concepts/computer-vision/bloom-vision-literature.md#2026-10-02-场景增强原文核查)。这不是论文完整复现，也不是精度实验。

输入复用上一轮的 20 张 train 预览及掩膜（最长边 896）。重新核验原始 train 清单、场景索引和日期隔离；清单文件名在本次入口通过 `Path(name).stem` 规范化，不调用旧脚本有扩展名问题的清单读取函数。未打开 validation/test 像素。本次检查出 69 个完整、尺寸适中的连通域候选，剔除接触画面边缘或过大的域，避免将大水华强行缩成小目标。

对四张有散射反光、设施、波纹或亮反光背景的训练图逐张进行视觉检查并划定保守的水面多边形；这只是 Agent 审核的放置范围，不是人工生态真值。排除原有蓝藻掩膜并留出间隔，每张背景试三个不同来源的斑块，形成 **12 组几何配对 × 3 种融合 = 36 张**。各配方保持同一斑块、旋转、缩放和位置：

| 配方 | 前景权重 | 羽化半径 | Lab 颜色匹配强度 |
| --- | --- | --- | --- |
| A：直接 alpha 混合 | 0.85 | 0 | 0 |
| B：轻羽化 | 0.85 | 2 | 0 |
| C：已有脚本融合默认项 | 0.85 | 9 | 0.65 |

前景旋转在 ±20°、缩放在 0.8–1.2 内，允许水平翻转；这是像素尺度控制，没有标定拍摄高度或真实空间尺度。三组都沿用同一来源掩膜，不因颜色变淡而自动删改标签。每张图实跑检查通过：新增前景全在 ROI 内、不重叠原有前景、合并标签为两者并集、图像和掩膜尺寸一致、新增前景以外 RGB 完全不变。最后一项也意味着这里**没有模拟斑块与背景水面反光之间的物理作用**。

### 视觉审核结论

Jarvis 已检查全部 12 组轻羽化总览、四张水面 ROI，以及每种背景第一组的 A/B/C 细节对照。未逐张深审全部 36 张，未获得用户或蓝藻领域人员批准。

- `b1_s1`：来源与背景都在 2025-04-08，水色较接近，细长斑块在 B 下相对自然，保留为视觉候选；单个例子不能证明同日期匹配普遍有效。
- `b2_s1`、`b3_s1`、`b4_s1` 等跨场景配对呈现明显的实色块／贴纸感；尤其在波纹与亮反光中，斑块会压掉原有局部水面纹理。轻微羽化无法修复成像不一致。拒绝将本批未经筛选地整体投入训练。
- C 能淡化边界，但也削弱目标证据。`b1_s1` 新增区域相对原背景的平均 RGB 绝对变化从 B 的 7.72 降至 C 的 3.31（0–255 通道值）；这是可见性诊断，不是模型精度、生态密度或客观质量分。
- 当前结论收窄：论文支持这一方法值得试，不代表在本项目上任意跨场景粘贴就成立。下一步建议优先约束来源／背景的水色、波纹和光照相似度，并保留自然边界附近的上下文；不要依靠更强颜色匹配把接缝“抹掉”。该方案尚未实现或冻结。
- 本轮没有训练、推理或 IoU 对照，不能声称专家性能提升。

### 查看与复现

本地完整结果：`/home/Shaokun.Tang/Projects/LifeKernel/tmp/cyanobacteria-copy-paste-20261002-BJzSen/`。

- `sheets/representatives.jpg`：四类背景，每行原图／B 合成／标签叠加；粉色为新增标签，橙色为原有标签。
- `sheets/overview-01.jpg` 至 `overview-04.jpg`：全部 12 组 B 合成。
- `sheets/water_rois.jpg`：四张明确放置区域。
- `samples/<id>/comparison.jpg`：原图、合成、标签与 A/B/C 局部对照。
- 每组另存三个无叠加 PNG、来源斑块、独立新增掩膜与合并掩膜；`manifest.json` 保存 train 来源、变换、ROI、检查和诊断；`engine_snapshot.py` 为本次实际导入的旧脚本快照。原始派生材料不进入 Git。

远端运行目录为 `/tmp/cyanobacteria-copy-paste-20261002-PYeB66/`。将本目录的 `copy_paste_preview.py` 和 `prototype.py` 复制到同一隔离目录，使用现有环境运行；`--output` 必须是尚不存在的目录：

```bash
/home/tsk/projects/cyanobacteria_mae/.venv/bin/python -B copy_paste_preview.py \
  --engine /home/tsk/projects/cyanobacteria_mae/scripts/build_barrientos_composites.py \
  --previews /tmp/cyanobacteria-scenes-20261002-EpK0gD/output \
  --split-dir /home/tsk/projects/cyanobacteria_mae/splits/v1-date-group-s42 \
  --scene-index /home/tsk/projects/cyanobacteria_mae/docs/analysis/v1-scene-index/scene_index.csv \
  --output /tmp/cyanobacteria-copy-paste-new-output
```

## 国庆专家首轮训练

此 8-epoch 小试已被用户后续要求取代并停止，保留已有权重和运行记录。当前直接推进三场景全量数据集与完整训练。

用户在预览后明确要求不要因外观不完美偏离主线。因此先保留伪影作为实验变量，推进“增强 → 候选专家训练 → 真实 validation 比较”，不再以合成图逼真或额外视觉审核作为训练前置。前一节的“不直接整体投入训练”是当时的建议，已由本轮有对照的小试取代；数据隔离与图像／标签对齐仍保留。

入口 `expert_pilot.py` 复用既有训练器、E0、分割损失、几何变换和评测，不改服务器原有训练源码；`run_expert_pilot.sh` 安排两条单卡队列并在全部结束后自动汇总。新增脚本和运行产物保存在服务器 `experiments/nationalday-20261002-r1/`；该目录不属于 Git 仓库。主机现有环境已具备依赖，不安装软件。

| 运行 | 从 E0 出发的变化 | GPU 队列 |
| --- | --- | --- |
| `control` | 保留 E0 Gamma 配方，等预算续训 | GPU 0，第一项 |
| `lowcontrast` | Gamma 几何／光度底座之后，50% 概率在线线性 RGB 对比压缩，系数 0.65–0.85 | GPU 0，第二项 |
| `waterpatch` | 在候选波纹／反光背景上生成斑块合成；对应训练样本以 80% 概率换成其合成版本，其余保留原图 | GPU 1 |

三组共同口径：V1 日期隔离 train 821 / val 186 / test 193；从 E0 best 权重初始化、重新创建优化器，从 epoch 1 开始；MiT-B3 DeepLabV3+，896 crop，单卡 batch 2 × accumulate 4 = 8，seed 42，各 8 epochs。全模型可训练，head LR 3e-5；现有训练器对解冻 encoder 使用配置 LR 3e-5 × 0.2，即有效起始 LR 6e-6，warmup 1 epoch，cosine 衰减。各组保留完整 train 抽样，按真实 validation 前景 IoU 选 best。class weights 复用原 train 的既有缓存，三组一致。没有读取 test 像素，也不运行 Router。

斑块数据生成使用原始 train 图像，而不是把上一轮 896 预览直接拿来训练；统一到已有训练几何变换的最长边 1996 平面（`int(1536 * 1.3)`）。来源沿用已检查的 20 张 train 图，提取完整连通域。目标背景来自 `review_candidate_specular OR review_candidate_wave_texture` 且前景占比 < 0.7 的 train 候选，按日期轮转抽样，计划最多 256 张。水面范围复用已有启发式估计，排除原有前景，斑块采用 alpha 0.85、羽化 2、无颜色匹配；场景与水面均不是人工真值。离线保存无损图像和更新后的掩膜及每张来源／参数，以便后续复用和审查。未获得可放置区域的图像记录后跳过。

运行不改变每个 epoch 的训练样本数。`waterpatch` 对有合成版本的原样本进行概率替换，不追加样本或靠更长 epoch 增加训练预算；若生成满 256 张，期望约 25% 的训练输入被替换。目标专家是否成立仍取决于真实评测结果，而非增强配方名字。

`summarize_experts.py` 使用原 E0 与三个新 best 的 186 张逐图混淆计数，输出全局指标、逐图 IoU 矩阵、日期结果、未经人工确认的场景代理桶及 oracle 互补性上限。输入必须严格对应同一 validation 集合和每张图的真值像素计数，避免把不同评测裁剪口径混在一起。E0 自对照检查已通过，所有差值与 oracle gain 为 0。低对比桶仅 15 张、反光桶 20 张、波纹桶 82 张，结果只能作为首轮探索；test 继续封存。

### 首轮启动记录

- 2026-10-02 实际完成 **138 张**合成图，覆盖 **16 个 train 日期**；候选共 159 张，21 张因启发式区域不足／无有效放置位置跳过，没有为了凑满 256 张重试外观方案。实际预期合成输入比例为 `138 / 821 × 0.8 ≈ 13.4%`。
- 三组入口的实际样本变换、变换序列记录，以及 train 替换／val 不替换边界检查通过；不生成多余的新模型来做 smoke。
- 主控 PID `396236` 已启动；GPU 0 的 control 与 GPU 1 的 waterpatch 均实际进入训练，核查时各使用约 14.2 GiB 显存，lowcontrast 排在 control 的训练与正式评测之后。
- 结果目录为运行根下 `evals/{control,lowcontrast,waterpatch}/` 和 `comparison/`；主控任何训练／评测失败都会报告非零状态，不把部分结果写成全组成功。
- 本地数据来源清单快照：`/home/Shaokun.Tang/Projects/LifeKernel/tmp/cyanobacteria-expert-pilot-20261002-ow5ePx/dataset_manifest.json`。核查时本轮尚未结束，不能声称专家有效或无效。
