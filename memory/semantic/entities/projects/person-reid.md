---
type: Research Project
title: person-reid 行人重识别项目
description: person-reid 是邓采方的行人重识别项目，少坤希望帮她快速起步并持续跟进。Market-1501 上，完整 CLIP-ReID 教师让 60 轮学生的组合蒸馏 mAP 提高 2.86 个百分点，换用 160 轮强基线后，首个完成的纯视觉特征蒸馏对照提高了 0.25 个百分点。
tags:
- person-reid
- research
- pytorch
- uv
- hhu-lab-3090
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/semantic/entities/projects/person-reid.md
  title: person-reid 行人重识别项目（重写前全文）
---

# person-reid 行人重识别项目

少坤说 ReID 是 dcf（邓采方）的项目，他会持续跟进全过程，具体分工尚未说明。工程建在 `hhu-lab-3090-tsk` 的 R740，主仓库为 `/home/tsk/projects/person-reid`，用 `uv` 和 `uv.lock` 管理环境。研究问题是 CLIP 或 SigLIP 的视觉知识能给 Mamba 学生带来多少检索收益，以及推理成本如何变化。

## 三轮实验如何比较

首轮从 Market-1501 的 751 个训练身份中留出 75 个，按验证 mAP 选权重。60 轮 Mamba-Reg 基线测试 mAP 为 78.05%，CLIP 特征、关系、组合蒸馏分别为 80.84%、78.22%、81.24%。组合在验证集上表现最好，SigLIP 沿用该目标得到 81.11%。同张 3090 上 BF16 单图嵌入提取，CLIP 约 8.99 ms，Mamba 约 34.0–39.8 ms，两者输入尺寸与输出维数不同。

少坤随后要求按官方方法复现教师。第二轮使用全部 12,936 张训练图，固定最后一轮权重，测试 3,368 个 query、15,913 张 gallery，无翻转、无重排序。9 个条件全部完成。纯视觉 CLIP 与完整两阶段 CLIP-ReID 的 mAP 为 86.46%、89.67%。60 轮学生基线为 79.65%，完整教师的特征、关系、组合蒸馏分别为 82.28%、80.31%、82.51%。

第三轮采用 `ReIDMamba@ef1e900` 单分支全局模型，启用相机 SIE，SGD、学习率 0.008、160 轮、seed 777。核查时完成 2/7 组，翻转评测的基线与纯视觉特征蒸馏 mAP 为 89.13%、89.38%，Rank-1 为 95.49%、95.87%。关系蒸馏进行到第 100 轮。接续时查看 `logs/reidmamba-strong-20261109-seed777/` 的 `suite.json` 和 `comparison.json`。

## 蒸馏收益取决于学生强度

强基线师生共享 256×128 增强图像。特征损失把学生 1152 维投影到教师 1280 维后比较余弦距离。关系损失比较批内各图对其余 63 张图的相似度分布，温度 0.1。学生同时接受身份分类与 triplet 监督，推理时移除教师和投影。

统一无翻转口径后，强学生 mAP 为 88.69%，纯视觉教师低 2.23 个百分点，完整教师高 0.98 个百分点。我倾向先检查教师排对、学生排错的样本能否传递有效监督，再考虑更强教师和多种子复验。384×128 也有待实测，原图均为高 128、宽 64，改尺寸还需同步调整位置编码、patch 网格与 register 插入位置。

[ReIDMamba论文Table I及IV-A/B的256×128与384×128配置和结果](https://arxiv.org/html/2511.07948v1) · [对话《少坤说明ReID是dcf的项目，帮助她快速启动并会持续跟进整个过程》](conversation://codex/01a1bbc8-287a-7193-b635-68be1353986c)

延伸阅读　[person-reid 研究 ideas：CLIP／SigLIP 教师指导 Mamba 学生](/semantic/entities/projects/person-reid/ideas.md) · [蓝藻 PyTorch 工程性审查与模板迁移（2026-11-06）](/semantic/entities/projects/cyanobacteria/engineering.md) · [邓采方](/semantic/entities/people/deng-caifang.md) · [设备与访问](/semantic/entities/infrastructure/devices-and-access.md)

[《person-reid 行人重识别项目》的完整记录和引用](/archive/records/semantic/entities/projects/person-reid.md)
