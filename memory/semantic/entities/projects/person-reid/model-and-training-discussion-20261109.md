---
type: Research Note
title: CLIP→Mamba ReID：模型、训练与基线讨论整理
description: Market-1501 首轮实验中，Mamba-Reg Small 经 CLIP 组合蒸馏后从 78.05% 提升到 81.24% mAP，单图提取特征却比 CLIP 慢。师生的结构和训练条件都与论文有明显差异，扫描顺序的影响仍待单独验证。
tags:
- person-reid
- persona-reid
- CLIP
- SigLIP
- Mamba
- ReIDMamba
- knowledge-distillation
status: draft
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/semantic/entities/projects/person-reid/model-and-training-discussion-20261109.md
  title: CLIP→Mamba ReID：模型、训练与基线讨论整理（重写前全文）
---

# CLIP→Mamba ReID：模型、训练与基线讨论整理

## 首轮比较了什么

为先看清不同监督的作用，我给三种骨干都接上 BNNeck 和身份分类器，用身份交叉熵与 batch-hard triplet 一起微调。教师分别取 OpenAI CLIP ViT-B/16 的 512 维投影和 Google `siglip-base-patch16-224` 的 768 维池化输出，均用 224×224 输入，训练 30 轮。SigLIP 沿用视觉身份监督，没用文本分支。

Market-1501 的 751 个训练身份中留出 75 个验证，其余 676 人、11582 张图用于训练。`seed=42`，`split_seed=2026`，BF16，每批 16 人各 4 张。按验证 mAP 选模，用 3368 个 query 和 15913 张 gallery 图做归一化余弦检索，过滤同身份同相机匹配，无测试翻转或重排序。

|条件|mAP／Rank-1（%）|
|---|---|
|CLIP 教师|84.90／93.82|
|SigLIP 教师|85.02／93.74|
|Mamba 无蒸馏|78.05／91.48|
|CLIP 特征|80.84／92.67|
|CLIP 关系|78.22／92.01|
|CLIP 组合|81.24／92.70|
|SigLIP 组合|81.11／92.81|

## 学生怎样看图

Mamba-R 在作者代码中叫 Mamba-Reg。Small 学生将 256×128 图像切成 16×8 个 patch，按行展开，前 108 个每隔 9 个插入一个 register。24 层都沿同一条 140 项序列正反扫描，反向结果翻回后与正向取平均。12 个 register 各降至 192 维，拼成 2304 维整图向量，推理移除教师和蒸馏投影头。同张 3090 上，CLIP 与组合学生单图提取分别约 8.99 和 34.07 ms。

论文纯视觉 CLIP、两阶段 CLIP-ReID 的 mAP 为 86.4%、89.6%，官方用完整训练集、256×128 输入和 1280 维拼接特征。学生首轮用 AdamW 训 60 轮，完整 ReIDMamba 用 SGD 训 160 轮，另有 MGFE、RATR、随机擦除和测试翻转。先对齐全局强基线，才能分辨纵向相邻 patch 相隔 8 位对检索的影响。

延伸阅读　[person-reid 研究 ideas：CLIP／SigLIP 教师指导 Mamba 学生](/semantic/entities/projects/person-reid/ideas.md) · [person-reid 行人重识别项目](/semantic/entities/projects/person-reid.md)

[《CLIP→Mamba ReID：模型、训练与基线讨论整理》的完整记录和引用](/archive/records/semantic/entities/projects/person-reid/model-and-training-discussion-20261109.md)
