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
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/person-reid/model-and-training-discussion-20261109.md
  title: CLIP→Mamba ReID：模型、训练与基线讨论整理（重写前全文）
- resource: "conversation://codex/01a1ba67-426c-7a50-be1f-c39a3a1237a2"
  title: "CLIP→Mamba ReID：模型、训练与基线讨论整理 · original-research-request"
- resource: "https://arxiv.org/abs/2312.00752"
  title: "CLIP→Mamba ReID：模型、训练与基线讨论整理 · mamba"
- resource: "https://arxiv.org/abs/2401.09417"
  title: "CLIP→Mamba ReID：模型、训练与基线讨论整理 · vim"
- resource: "https://arxiv.org/abs/2401.10166"
  title: "CLIP→Mamba ReID：模型、训练与基线讨论整理 · vmamba"
- resource: "https://arxiv.org/abs/2405.14858"
  title: "CLIP→Mamba ReID：模型、训练与基线讨论整理 · mamba-r"
- resource: "https://arxiv.org/html/2511.07948v1"
  title: "CLIP→Mamba ReID：模型、训练与基线讨论整理 · reidmamba"
- resource: "https://arxiv.org/pdf/2211.13977"
  title: "CLIP→Mamba ReID：模型、训练与基线讨论整理 · clip-reid"
- resource: "https://arxiv.org/abs/1903.07071"
  title: "CLIP→Mamba ReID：模型、训练与基线讨论整理 · reid-strong-baseline"
- resource: "https://link.springer.com/article/10.1007/s11042-026-21882-7"
  title: "CLIP→Mamba ReID：模型、训练与基线讨论整理 · siglip-person-adaptation"
- resource: "https://github.com/AsuradaYuci/CLIMB-ReID"
  title: "CLIP→Mamba ReID：模型、训练与基线讨论整理 · CLIMB-ReID"
- resource: "https://github.com/wangf3014/Mamba-Reg"
  title: "官方仓库"
- resource: "https://huggingface.co/Wangf3014/Mamba-Reg"
  title: "作者的权重库"
- resource: "https://github.com/GuHY777/ReIDMamba/blob/ef1e900363ac617c6afb3bac047ffc5ee84e962b/model/mambar/__init__.py"
  title: "patch 展平、register 插入与层构造"
- resource: "https://github.com/GuHY777/ReIDMamba/blob/ef1e900363ac617c6afb3bac047ffc5ee84e962b/model/mambar/mambar_ssm.py"
  title: "双向 SSM 计算"
- resource: "https://github.com/Syliz517/CLIP-ReID/blob/master/configs/person/vit_base.yml"
  title: "纯视觉基线配置"
- resource: "https://github.com/Syliz517/CLIP-ReID/blob/master/configs/person/vit_clipreid.yml"
  title: "两阶段配置"
- resource: "https://github.com/Syliz517/CLIP-ReID/blob/master/model/make_model_clipreid.py"
  title: "特征头与推理拼接代码"
- resource: "https://huggingface.co/google/siglip-base-patch16-224"
  title: "CLIP→Mamba ReID：模型、训练与基线讨论整理 · Google `siglip-base-patch16-224`"
- resource: "https://arxiv.org/abs/2303.15343"
  title: "CLIP→Mamba ReID：模型、训练与基线讨论整理 · Sigmoid Loss for Language Image Pre-Training"
- resource: "https://github.com/AsuradaYuci/CLIMB-ReID/blob/main/AAAI-ID-1540-Yu.pdf"
  title: "CLIP→Mamba ReID：模型、训练与基线讨论整理 · CLIMB-ReID Table 2"
- resource: "https://arxiv.org/html/2503.00938v1"
  title: "CLIP→Mamba ReID：模型、训练与基线讨论整理 · Pose2ID Table 1"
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

[《CLIP→Mamba ReID：模型、训练与基线讨论整理》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/person-reid/model-and-training-discussion-20261109.md)
