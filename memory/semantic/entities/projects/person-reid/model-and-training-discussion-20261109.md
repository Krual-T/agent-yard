---
type: Research Note
title: CLIP→Mamba ReID：模型、训练与基线讨论整理
description: 2026-11-09 讨论快照，梳理 Mamba 名称、全局特征与扫描方式、CLIP／SigLIP 适配及首轮实验的比较边界
tags: [person-reid, persona-reid, CLIP, SigLIP, Mamba, ReIDMamba, knowledge-distillation]
status: draft
generated:
  by: agent:jarvis
  at: 2026-11-09T11:47:29+08:00
sources:
  - id: original-research-request
    resource: conversation://codex/01a1ba67-426c-7a50-be1f-c39a3a1237a2
    author: human:tang-shaokun
  - id: mamba
    resource: https://arxiv.org/abs/2312.00752
  - id: vim
    resource: https://arxiv.org/abs/2401.09417
  - id: vmamba
    resource: https://arxiv.org/abs/2401.10166
  - id: mamba-r
    resource: https://arxiv.org/abs/2405.14858
  - id: reidmamba
    resource: https://arxiv.org/html/2511.07948v1
  - id: clip-reid
    resource: https://arxiv.org/pdf/2211.13977
  - id: reid-strong-baseline
    resource: https://arxiv.org/abs/1903.07071
  - id: siglip-person-adaptation
    resource: https://link.springer.com/article/10.1007/s11042-026-21882-7
---

# CLIP→Mamba ReID：模型、训练与基线讨论整理

整理日期：2026-11-09。本文汇总本次讨论，记录 2026-11-08 至 11-09 首轮实验的配置、结果和方法判断，方便独立阅读。后续运行状态与结果以[项目页](/semantic/entities/projects/person-reid.md)为准，持续更新的论文调研与研究假设见 [ideas](/semantic/entities/projects/person-reid/ideas.md)。

## 1. 研究路线与首轮实现

已确认的路线是：**先用经过 ReID 适配的 CLIP 教师指导 Mamba 学生，分别验证特征蒸馏、关系蒸馏及两者组合，再比较 SigLIP。**

首轮已经完成 7 个条件：CLIP 教师适配、Mamba 无蒸馏基线、三种 CLIP 蒸馏、SigLIP 教师适配和 SigLIP 组合蒸馏。该轮采用以下具体实现：

| 角色 | 首轮采用的模型 | ReID 训练方式 |
| --- | --- | --- |
| CLIP 教师 | OpenAI CLIP ViT-B/16 视觉编码器 | 全局特征＋BNNeck＋身份分类／triplet 监督微调 |
| Mamba 学生 | Mamba-Reg Small，使用作者的 ImageNet 预训练权重 | 全局特征＋BNNeck＋身份分类／triplet；按条件加入蒸馏 |
| SigLIP 教师 | Google `siglip-base-patch16-224` 视觉编码器 | 全局特征＋BNNeck＋身份分类／triplet 监督微调 |

**完整 CLIP-ReID 的两阶段提示学习、完整 ReIDMamba 的 MGFE／RATR 均未纳入这轮实验。** 本轮结果用于观察简化配置下的蒸馏收益，后续需要补充官方强基线对照。

## 2. 涉及的 Mamba 名称分别指什么

这些名字对应基础模型、视觉骨干和完整 ReID 方法等不同层次。

| 名字 | 所属层次 | 主要含义 | 与本项目的关系 |
| --- | --- | --- | --- |
| [Mamba](https://arxiv.org/abs/2312.00752) | 基础序列模型 | 用选择性状态空间模型处理 token 序列 | 底层技术基础 |
| [Vision Mamba，简称 Vim](https://arxiv.org/abs/2401.09417) | 视觉骨干 | 将图片变成 patch 序列，用双向 Mamba 建模 | 当前学生所属的技术路线 |
| [VMamba](https://arxiv.org/abs/2401.10166) | 另一类视觉骨干 | SS2D 沿按行、按列及其反向四条路径扫描 | 调研候选，首轮未使用 |
| [Mamba-R／Mamba-Reg](https://arxiv.org/abs/2405.14858) | 视觉骨干 | 在 Vision Mamba 基础上加入 register tokens，并利用它们汇总信息 | 首轮实际使用的骨干，规格为 Small |
| [ReIDMamba](https://arxiv.org/html/2511.07948v1) | 完整 ReID 方法 | 基于 Mamba-R 构造 ReID strong baseline，再加入 MGFE 和 RATR | 首轮从其仓库加载骨干；完整方法未复现 |
| [CLIMB-ReID](https://github.com/AsuradaYuci/CLIMB-ReID) | CLIP＋Mamba 混合 ReID 方法 | 将 CLIP 与 Mamba 组合用于特征提取和上下文建模 | 相关论文对照，首轮未实现 |

下图表示技术基础与改进关系，箭头不表示软件版本升级：

```mermaid
flowchart TD
    A["Mamba：序列建模基础"] -->|用于视觉序列| B["Vim：视觉双向建模"]
    A -->|用于二维视觉建模| C["VMamba：SS2D 四方向扫描"]
    B -->|加入 register tokens| D["Mamba-R / Mamba-Reg"]
    D -->|添加全局 ReID 特征头| E["首轮学生：Mamba-Reg Small 全局 ReID 基线"]
    D -->|构建完整 ReID 方法| F["ReIDMamba：ReID 特征头＋MGFE＋RATR"]
```

其中，**Mamba-R 是论文模型名称，Mamba-Reg 是作者代码仓库名称**。作者在[官方仓库](https://github.com/wangf3014/Mamba-Reg)发布了 Small、Base、Large 等容量规格及对应权重。首轮加载的是 `mambar_small_patch16_224.pth`，来源为[作者的权重库](https://huggingface.co/Wangf3014/Mamba-Reg)。

## 3. “全局训练”准确是什么意思

更准确的说法是：**用全局图像特征进行 ReID 训练。** 一张行人图片经过骨干后汇总成一个向量，训练以这个向量代表整张图像，并学习跨摄像头的身份判别。

| 概念 | 描述的问题 | 首轮做法 |
| --- | --- | --- |
| 全局特征 | 模型输出怎样代表一张图片 | 将 register 输出拼接成一个整图检索向量 |
| 全量微调 | 哪些参数参与更新 | 骨干和新增 ReID 头一起更新 |
| 无蒸馏基线 | 训练时使用什么监督 | 身份分类＋triplet，不引入教师信号 |
| 蒸馏学生 | 怎样增加教师监督 | 在相同学生结构上增加特征／关系损失 |

首轮 Mamba 的特征与损失路径如下：

```text
256×128 行人图片
    ↓
128 个 patch tokens＋12 个 register tokens
    ↓
Mamba-Reg Small：24 层双向建模
    ↓
12 个 register 输出分别降至 192 维
    ↓
拼接成 2304 维全局特征 h
    ├─→ batch-hard triplet loss
    └─→ BNNeck → 身份分类器 → ID cross-entropy loss
```

patch 仍然携带局部图像信息，“全局”指最终检索表示汇总了整张图像。完整 ReIDMamba 的 MGFE 进一步组织多个粒度／分支的特征，RATR 对多分支表示施加排序与多样性约束。论文的全局 strong baseline 另有特征头和训练配置，复现时需单独标记。

## 4. 首轮 Mamba 如何扫描图片

首轮输入为 **256×128**，patch 大小和 stride 均为 **16×16**，形成 **16 行×8 列，共 128 个 patch**。图像 patch 按行展开：每行从左到右，行序从上到下。

```text
  0 →   1 → … →   7
  8 →   9 → … →  15
            …
120 → 121 → … → 127
```

序列中还插入 12 个可学习 register：前 108 个 patch 每 9 个插入一个，末尾保留 patch 108–127。因此总序列长度为 **140**：

```text
P0…P8, R0, P9…P17, R1, …, P99…P107, R11, P108…P127
```

register 的零起始位置是 `9,19,…,119`。这些位置按序列规则分配，未预先指定“头部”“上衣”“鞋”等人体语义。

**24 层均开启双向扫描。** 每层对上述序列执行正向 SSM，对整条反转序列执行另一组参数的反向 SSM，再把反向输出翻回原序，与正向输出取平均，最后做输出投影。24 层使用相同的空间排列，首轮未启用纵向扫描分支。

因此，首轮学生采用的是 **Vim 路线的按行序列双向建模，加 register tokens**。VMamba 则通过 SS2D 组织横向、纵向及其反向四条扫描路径。

实际实现依据为固定官方源码中的 [patch 展平、register 插入与层构造](https://github.com/GuHY777/ReIDMamba/blob/ef1e900363ac617c6afb3bac047ffc5ee84e962b/model/mambar/__init__.py)和[双向 SSM 计算](https://github.com/GuHY777/ReIDMamba/blob/ef1e900363ac617c6afb3bac047ffc5ee84e962b/model/mambar/mambar_ssm.py)。

## 5. CLIP 官方权重、纯视觉微调与完整 CLIP-ReID

### 5.1 三种使用方式

| 方式 | 是否在 ReID 数据上训练 | 使用的监督 |
| --- | --- | --- |
| 冻结官方 CLIP，直接做图像检索 | 否 | 沿用通用预训练表示 |
| CLIP 纯视觉 ReID 微调 | 是 | 身份分类、triplet 等视觉监督 |
| 完整 CLIP-ReID | 是 | 两阶段身份提示学习，以及图文／身份／triplet 监督 |

**原论文中 86.4% mAP 的 CLIP ViT 纯视觉基线经过了 ReID 微调。** 其路径是“CLIP 官方预训练权重 → ReID 视觉监督训练 → 特征检索”。[CLIP-ReID 原论文](https://arxiv.org/pdf/2211.13977)

### 5.2 完整 CLIP-ReID 的两阶段训练

第一阶段冻结图像编码器和文本编码器，为每个训练身份学习可训练的文本提示 tokens。第二阶段固定文本侧，利用身份文本特征提供图文约束，并结合 ReID 损失微调图像编码器。推理时使用视觉表示完成检索。

首轮 CLIP 教师直接采用视觉监督适配，未执行身份文本提示学习。与官方方法的具体差异包括：

| 项目 | 首轮 CLIP 教师 | 官方 CLIP-ReID 视觉适配设置 |
| --- | --- | --- |
| 输入尺寸 | 224×224 | 256×128 |
| 检索特征 | 投影后 512 维 | 投影前 768 维＋投影后 512 维，拼接为 1280 维 |
| 训练目标 | ID CE＋triplet | 完整方法增加身份提示与图文监督，并有多层特征约束 |
| 视觉训练轮数 | 30 | 60，完整方法另有提示学习阶段 |
| 优化器／骨干学习率 | AdamW／1e-5 | Adam／5e-6 |
| 学习率策略 | 5 轮 warmup＋cosine | 10 轮 warmup，30／50 轮衰减 |
| 随机擦除 | 未使用 | 使用 |
| 训练身份 | 留出 75 个身份，实际训练 676 个 | 使用完整训练身份 |

官方依据：[纯视觉基线配置](https://github.com/Syliz517/CLIP-ReID/blob/master/configs/person/vit_base.yml)、[两阶段配置](https://github.com/Syliz517/CLIP-ReID/blob/master/configs/person/vit_clipreid.yml)、[特征头与推理拼接代码](https://github.com/Syliz517/CLIP-ReID/blob/master/model/make_model_clipreid.py)。这些差异已核对，影响大小需通过受控实验测量。

## 6. Mamba 无蒸馏基线与完整 ReIDMamba

首轮 Mamba 无蒸馏基线是**经过本项目 ReID 监督训练后得到的模型**。初始化来自作者的 ImageNet 权重，移除原分类头后加入 BNNeck 和身份分类器，在 Market-1501 训练 60 轮，最终测试为 **78.05% mAP／91.48% Rank-1**。

完整 ReIDMamba 包含多粒度特征提取器 **MGFE（Multi-Granularity Feature Extractor）**和排序感知 triplet 正则 **RATR（Ranking-aware Triplet Regularization）**。其默认训练采用 SGD、初始学习率 0.008、160 轮、随机擦除和测试翻转；首轮使用 AdamW、骨干学习率 1e-4、60 轮，未使用随机擦除与测试翻转。[ReIDMamba 方法与设置](https://arxiv.org/html/2511.07948v1)

首轮 CLIP 蒸馏的四组学生共享同一结构与初始化，差别在于训练监督：

| 实验 | 监督信号 | 推理使用的模型 |
| --- | --- | --- |
| 无蒸馏基线 | ID CE＋triplet | Mamba-Reg Small 全局 ReID 学生 |
| 特征蒸馏 | 基础监督＋师生特征对齐 | 同一学生结构 |
| 关系蒸馏 | 基础监督＋batch 内样本关系对齐 | 同一学生结构 |
| 组合蒸馏 | 基础监督＋上述两类蒸馏 | 同一学生结构 |

特征蒸馏使用训练用投影头，将学生特征映射到教师维度后进行归一化余弦对齐；关系蒸馏约束排除自身匹配后的 batch 内相似度分布。教师在学生训练时冻结；推理保留学生原始全局特征，辅助投影头退出推理路径。

## 7. SigLIP 的 ReID 适配方法与参考依据

### 7.1 首轮实际训练

使用 [Google `siglip-base-patch16-224`](https://huggingface.co/google/siglip-base-patch16-224) 的官方预训练权重，取视觉编码器的 768 维池化输出，加入 BNNeck 和身份分类器。视觉编码器与新增 ReID 头一起训练：

```text
行人图片 → SigLIP 视觉编码器 → 768 维全局特征
                                 ├─→ triplet loss
                                 └─→ BNNeck → 身份分类器 → ID CE
```

训练损失为：

$$
L = L_{\mathrm{ID\ CE}} + L_{\mathrm{batch\text{-}hard\ triplet}}.
$$

| 配置 | 首轮取值 |
| --- | --- |
| 输入／采样 | 224×224；每 batch 16 个身份、每身份 4 张图，batch=64 |
| 数据 | 与 CLIP 和学生相同的 676 个训练身份及 75 个验证身份 |
| 损失参数 | ID label smoothing=0.1；triplet margin=0.3 |
| 优化器 | AdamW；骨干学习率 1e-5，分类器学习率 1e-3 |
| 训练预算 | 30 轮，5 轮 warmup＋cosine，BF16 |
| 选模 | 按验证 mAP 选择 checkpoint |
| 测试成绩 | 85.02% mAP／93.74% Rank-1 |

适配完成后，冻结选出的 SigLIP 教师来训练学生。首轮采用视觉身份监督，未使用文本分支，也未继续优化 SigLIP 的图文 sigmoid 预训练损失。

### 7.2 论文依据的适用范围

**该具体配方由本项目组合实现，尚未复现一篇专门的 SigLIP 图像到图像 ReID 方法。** 其方法与相关工作可以分别追溯到：

- [Bag of Tricks and a Strong Baseline for Deep Person Re-Identification](https://arxiv.org/abs/1903.07071)：提供 BNNeck、身份监督、triplet 及训练技巧的通用 ReID 依据；首轮仅复用了其中部分构件。
- [Sigmoid Loss for Language Image Pre-Training](https://arxiv.org/abs/2303.15343)：提供 SigLIP 预训练方法依据。
- [A scalable and semantic pipeline for efficient video indexing and person retrieval](https://link.springer.com/article/10.1007/s11042-026-21882-7)：在人像图文数据上微调 SigLIP 2，并评测 RSTPReid 文本搜人任务，可作为后续图文适配参考。

最后一项使用 SigLIP 2、图文配对训练和文本检索协议，与首轮 SigLIP Base 的视觉身份监督配置分别比较。相同训练预算下的教师比较，也需要结合各模型单独调优后的表现继续验证。

## 8. 首轮实验协议与结果

本节固定记录已经讨论的首轮运行，后续成绩仍从项目页读取。

- 数据集为 **Market-1501**。从 751 个训练身份中留出 75 个验证身份，实际训练为 **676 个身份、11582 张图**。本轮未在 MSMT17 上训练。
- 训练 `seed=42`，划分 `split_seed=2026`；P=16、K=4、batch=64、BF16。教师 30 轮，学生 60 轮。
- 按身份互斥的验证集 mAP 选模；官方测试使用 3368 个 query、15913 张 gallery 图像。
- 检索采用原始编码器输出的 L2 归一化特征与余弦距离，过滤同 ID 同相机匹配；无测试翻转、无 re-ranking。

| 条件 | 训练轮数 | 测试 mAP | 测试 Rank-1 |
| --- | --- | --- | --- |
| CLIP 视觉监督适配教师 | 30 | 84.90% | 93.82% |
| Mamba-Reg Small 全局 ReID 无蒸馏基线 | 60 | 78.05% | 91.48% |
| Mamba-Reg Small＋CLIP 特征蒸馏 | 60 | 80.84% | 92.67% |
| Mamba-Reg Small＋CLIP 关系蒸馏 | 60 | 78.22% | 92.01% |
| Mamba-Reg Small＋CLIP 组合蒸馏 | 60 | 81.24% | 92.70% |
| SigLIP 视觉监督适配教师 | 30 | 85.02% | 93.74% |
| Mamba-Reg Small＋SigLIP 组合蒸馏 | 60 | 81.11% | 92.81% |

CLIP 特征、关系、组合蒸馏较无蒸馏基线的 mAP 分别增加 **2.79、0.17、3.19 个百分点**。CLIP 组合比 SigLIP 组合高 0.13 个百分点。这是当前单种子、固定简化配置下的观察，后续用强基线和多种子检查稳定性。

首轮嵌入提取计时中，CLIP 单图约 8.99 ms，CLIP 组合蒸馏学生约 34.07 ms，均为同张 3090 上的 BF16、各自实际输入尺寸。当前实现的推理成本需继续分析，比较时同时保留分辨率、batch 和计时范围。

结果来源与完整复现入口见[首轮完整结果](/semantic/entities/projects/person-reid.md#首轮完整结果2026-11-09-核对)。

## 9. 论文成绩参照与差距

以下成绩对应各论文自己的训练与测试条件，均为无 re-ranking 项。Pose2ID 的成绩包含额外生成和测试时邻居特征处理，本表用于建立参照尺度。

| 方法 | Market-1501 mAP／Rank-1 | MSMT17 mAP／Rank-1 | 主要条件 |
| --- | --- | --- | --- |
| CLIP ViT 纯视觉微调基线 | 86.4／93.3 | 66.1／84.4 | CLIP-ReID 原论文的视觉监督基线 |
| 完整 CLIP-ReID，ViT | 89.6／95.5 | 73.4／88.7 | 两阶段身份提示适配 |
| CLIP-ReID＋SIE＋OLP | 90.5／95.4 | 75.8／89.7 | 相机侧信息＋重叠 patch |
| CLIMB-ReID | 92.6／96.8 | 77.8／90.5 | CLIP＋Mamba 混合框架 |
| ReIDMamba 默认项 | 89.1／95.3 | 66.4／83.9 | 完整多粒度方法，256×128，测试翻转 |
| CLIP-ReID＋Pose2ID，CNN 项 | 94.9／97.3 | — | 姿态图像生成＋邻居特征聚合；ViT 项为 94.0／96.4 |

来源：[CLIP-ReID Table 2](https://arxiv.org/pdf/2211.13977)、[CLIMB-ReID Table 2](https://github.com/AsuradaYuci/CLIMB-ReID/blob/main/AAAI-ID-1540-Yu.pdf)、[ReIDMamba Table I](https://arxiv.org/html/2511.07948v1)、[Pose2ID Table 1](https://arxiv.org/html/2503.00938v1)。90.5% 是原版 CLIP-ReID 增强设置的成绩；94.9% 是此次核到的后续 CLIP 路线高分参照，最新排名还需按任务与评测协议核对。

首轮 CLIP 教师的 84.90% mAP，距论文视觉基线为 **1.50 个百分点**，距完整 CLIP-ReID 为 **4.70 个百分点**，距增强项为 **5.60 个百分点**。已确认的方法、数据、输入、特征和训练差异见前文；各项在本项目中造成的独立影响仍待受控对照测量。

学生侧也同时存在结构和训练差异。因此，扫描顺序保留为后续研究变量，现阶段先补齐强基线更有助于定位问题。

## 10. 为什么首轮采用简化方案，后续优先做什么

首轮简化由 Jarvis 做出，目的是先跑通教师适配与三种蒸馏，并在统一学生结构下观察监督信号。完整方法的提示学习、多分支和相应训练设置被留到后续。这使首轮实验能够较快完成，但教师质量和学生基线都需要更早补入官方对照。

本次讨论形成的建议是：

1. **校验教师与评测链路。** 使用官方 CLIP-ReID 已发布的对应数据集权重复核检索结果，再对齐其教师适配方法与评测配置。
2. **训强学生全局基线。** 对齐 ReIDMamba 论文中全局 strong baseline 的特征头和训练设置，并将完整 ReIDMamba 纳入强对照。
3. **重跑蒸馏消融。** 固定教师、学生、划分与预算，重新比较无蒸馏、特征、关系和组合；用多个种子检查增益。
4. **验证教师选择。** 固定学生与蒸馏方法，比较 CLIP 与 SigLIP，并分别检查教师调优与适配方式。
5. **开展机制实验。** 基线对齐后，比较横向双向、纵向双向及四方向扫描；结合错误样本和实际延迟判断价值。
6. **扩大报告范围。** 固定方法后进行全训练集重训和正式报告，再扩展 MSMT17 V1。

以上是研究建议，具体执行状态由项目页维护。

## 11. 后续统一使用的名字

| 建议名称 | 对应对象 |
| --- | --- |
| CLIP 视觉监督适配教师 | 首轮 ID／triplet 微调的 CLIP 视觉编码器 |
| 完整 CLIP-ReID 教师 | 包含两阶段身份提示学习的对应方法 |
| Mamba-Reg Small 全局 ReID 基线 | 首轮无蒸馏学生 |
| Mamba-Reg Small＋CLIP 特征／关系／组合蒸馏 | 同一学生结构下的三种 CLIP 监督条件 |
| 完整 ReIDMamba | 对应论文的 ReID 特征头、MGFE 和 RATR 方法 |
| SigLIP 视觉监督适配教师 | 首轮通用 ReID 监督微调的 SigLIP Base 视觉编码器 |

“Small”表示骨干容量，“全局”表示特征组织，“无蒸馏／蒸馏”表示监督条件，“CLIP-ReID／ReIDMamba”表示相应论文方法。后续实验据此命名，保留每项具体配置。
