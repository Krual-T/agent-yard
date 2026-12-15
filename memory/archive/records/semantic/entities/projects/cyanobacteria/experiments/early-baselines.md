---
type: Note
title: "蓝藻与水葫芦 MAE 的早期基线"
description: "2026 年 8 月的数据隔离、迁移失败、E0 选择及可部署路由限制"
status: stable
generated:
  by: agent:jarvis
  at: "2026-12-15T20:04:12+08:00"
sources:
  - id: mae-server-audit
    resource: command://ssh/hhu-lab-3090-tsk/2026-08-27-mae-audit
    author: lifekernel-agent
  - id: cyanobacteria-gpu-training-strategy
    resource: conversation://lifekernel/2026-08-27-cyanobacteria-gpu-training-strategy
    author: human:tang-shaokun
  - id: cyanobacteria-v1-augmentation-audit
    resource: command://ssh/hhu-lab-3090-tsk/2026-08-28-v1-augmentation-audit
    author: lifekernel-agent
  - id: cyanobacteria-v1-date-s42-augmentation-r1
    resource: command://ssh/hhu-lab-3090-tsk/2026-08-28-v1-date-s42-augmentation-r1
    author: lifekernel-agent
  - id: cyanobacteria-v1-complementary-expert-priority
    resource: conversation://lifekernel/2026-08-28-cyanobacteria-v1-complementary-expert-priority
    author: human:tang-shaokun
  - id: cyanobacteria-v1-scene-and-e0-error-audit
    resource: command://ssh/hhu-lab-3090-tsk/2026-08-28-v1-scene-and-e0-error-audit
    author: lifekernel-agent
  - resource: git://lifekernel/263ccb9/wiki/projects/hhu-masters-research-planning.md
    author: process:codex
---

# 蓝藻与水葫芦 MAE 的早期基线

这些结果来自 2026-08-27—31 的审查与实验，解释后续路线的起点；“当时缺少 MAE／分组划分”等状态已被后续[场景专家](/semantic/entities/projects/cyanobacteria/experiments/segmentation-experts-v1.md)与[路由实验](/semantic/entities/projects/cyanobacteria/experiments/segmentation-routing-v1.md)推进替代，最新项目以[项目页](/semantic/entities/projects/cyanobacteria-water-bloom-vision.md)为准。

## 水葫芦 MAE 审查

3090 服务器 `/home/tsk/projects/water_hyacinth_mae` 已有五专家、性能矩阵、切分、特征、MLP/XGBoost 及 routed/best single/oracle 评估闭环。956 图中 Mask2Former 赢 768 图，约 80.3%，单强专家主导。

CE／Focal 的平均正增益约为 +0.0098／+0.0108。这两组实验使用真实专家 IoU 作为特征，属于部署不可得的答案泄漏；可部署手工特征增益为 0，SigLIP 代表实验约 -0.0029。8 月 27 日 SigLIP＋regret 的 146 图测试全部选 Mask2Former，增益为零。扩大光度增强差异后约 +0.0656 的路由收益仍使用真值输入，且最佳专家降至约 0.4186，混入从头短训与增强过强，不能证明部署价值。回退阈值曾用测试集选择，正式实验应在 validation 确定。[当时审查](command://ssh/hhu-lab-3090-tsk/2026-08-27-mae-audit)

## 数据与评测底座

V1 为 1,200 对、29 日期，V2 为 3,200 对、81 日期，二者有 1,186 个同名图像且掩膜口径不同；不能把 V1 视为 V2 独立外部测试。旧 V1 960/240 逐图划分的 28 个 validation 日期全部出现在 train，确有日期泄漏；后续建立 V1 日期级 821/186/193、17/6/6 日期划分。[数据审查](command://ssh/hhu-lab-3090-tsk/2026-08-28-v1-augmentation-audit)

8 月 27 日 V2 日期级划分为 train 2247/44 日期、validation 451/18、test 502/19，记录于 `splits/v2-group-s42/`。旧随机划分 checkpoint 在该 test 的 mIoU 0.9219 仅用于探索画像，因为已见过大部分图像或日期。8 月 28 日本人先收缩到 V1 增强研究；后续是否重新使用 V2 以项目最新决定为准。[底座与探索](command://ssh/hhu-lab-3090-tsk/2026-08-27-v2-grouped-split-and-evaluation)

当时还发现分类资产为 ConvNeXtV2 五类，和旧文档四类口径存在冲突；分类训练源码未在该项目目录找到。此为历史资产审查，不代替现在核对。已有分类目录的形态标签没有人工核验，不能直接充当场景或生态真值。[MAE 审查](command://ssh/hhu-lab-3090-tsk/2026-08-27-mae-audit)

## RecepNet 迁移与 GPU 使用决定

RecepNet → V1 的验证 mIoU 0.8803、Macro Dice 0.9361，低于历史 V1 ImageNet 初始化的 0.8987、0.9465；代码细节有差异，不能严谨归因。本人决定不补跑统一代码基线，结束该支线。[比较与决定](conversation://lifekernel/2026-08-27-cyanobacteria-switch-to-v2-multiscene)

两张 3090 跨 NUMA、无 NVLink，DDP 约为历史单卡 1.33 倍吞吐。本人决定默认一张 GPU 跑一个独立实验，两张卡并行不同实验；单卡 batch 2 × accumulate 4 保持有效 batch 8，有依赖的实验顺序执行。仅在单卡容量或实测收益支持时再用 DDP。新专家用独立优化器和 epoch 1 初始化，区别于仅载权重的近似断点恢复。[GPU 策略](conversation://lifekernel/2026-08-27-cyanobacteria-gpu-training-strategy)

## 8 月 28 日基础增强与 E0

四组使用同一 V1 日期隔离、seed42、ImageNet 初始化、MiT-B3 DeepLabV3+、896 输入和训练口径，仅 validation 186 图，未用 test。

| 配方 | 核心训练增强 | best / last epoch | mIoU | 前景 IoU | 前景 Dice | 前景 Precision | 前景 Recall |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| `resize_only` | resize + center crop，不做随机增强 | 34 / 49 | 0.81896 | 0.77619 | 0.87399 | 0.86580 | 0.88235 |
| `geometry` | 轻度随机裁剪缩放 `scale 0.85—1.0`、`ratio 0.9—1.1`，水平翻转 `p=0.5` | 65 / 80 | 0.82174 | 0.78044 | 0.87668 | 0.86247 | 0.89137 |
| `brightness_contrast` | geometry + 亮度/对比度 `±0.15, p=0.5` | 68 / 83 | 0.82320 | 0.77755 | 0.87486 | 0.89484 | 0.85575 |
| `gamma` | geometry + Gamma `85—115, p=0.5` | 65 / 80 | **0.82609** | **0.78466** | **0.87934** | 0.87248 | 0.88630 |

`gamma` 冻结为 E0，路径 `checkpoints/exp-20260828-v1-date-s42-gamma-r1/best.pt`，用途是统一后续起点。仅一个 seed、六个 validation 日期，bootstrap 区间跨零；不能宣称通用稳定优越。四配方最差日期 IoU 约 0.296—0.436，暴露跨日期稳定性问题。本人结束通用配方排行榜，优先形成真实、稳定、绝对精度可接受的互补专家池，不自动补 seed43/44。[基础消融](command://ssh/hhu-lab-3090-tsk/2026-08-28-v1-date-s42-augmentation-r1) [本人决定](conversation://lifekernel/2026-08-28-cyanobacteria-v1-complementary-expert-priority)

## 场景审查的保留结论

V1 场景索引覆盖 1,200 图；统计代理只用于排序，不等于真实场景标签。已有 1,186 图形态标签中存在“无蓝藻”与大面积前景掩膜冲突。错误常见于稀疏／窄带／低对比水华、反光波纹、岸线设施与植被，相同光学条件可能产生 FP 或 FN，应结合可见条件与错误位置理解。产物在 `docs/analysis/v1-e0-gamma-error-review/`。[场景审查](command://ssh/hhu-lab-3090-tsk/2026-08-28-v1-scene-and-e0-error-audit)

本人只复核可见条件和代表错误组，生态语义由领域人员确认，详见[领域边界](/semantic/entities/projects/cyanobacteria/severity-research.md)。8 月曾提出先人工场景复核、逐个训练 E1/E2 的候选方案；10 月本人改为直接构建三个完整场景并推进专家训练，早期建议不作为当前待办。
