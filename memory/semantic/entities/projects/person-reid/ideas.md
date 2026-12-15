---
type: Research Ideas
title: person-reid 研究 ideas：CLIP／SigLIP 教师指导 Mamba 学生
description: 少坤提出用经过行人重识别适配的 CLIP 或 SigLIP 指导 Mamba，让学生独立完成检索。首轮特征蒸馏收益最明显，值得进一步研究教师何时会把穿着相似的不同身份排在同一人的跨相机照片之前。
aliases:
- persona-reid
- persona-reid ideas
tags:
- person-reid
- persona-reid
- research
- ideas
- CLIP
- SigLIP
- Mamba
- knowledge-distillation
status: draft
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/semantic/entities/projects/person-reid/ideas.md
  title: person-reid 研究 ideas：CLIP／SigLIP 教师指导 Mamba 学生（重写前全文）
---

# person-reid 研究 ideas：CLIP／SigLIP 教师指导 Mamba 学生

## 教师退出后，学生学到了什么

少坤在实验室 3090 上推进 `person-reid`（也称 `persona-reid`）时，选定了有身份标签的单图 RGB 检索任务。先让适配过的 CLIP 教 Mamba，分开测特征、关系和组合蒸馏，再换 SigLIP。Market-1501 首轮七组实验已完成。首轮只用了一个随机种子。CLIP 的特征蒸馏和组合蒸馏都比单用关系蒸馏更有希望，后续值得在完整训练集上比较两种教师。

首轮师生都用了简化配置。少坤随后要求用全部训练身份分别复现官方纯视觉 CLIP 和两阶段 CLIP-ReID，共用一组无蒸馏学生，每位教师各做三组蒸馏，固定学生设置，报告最后一轮。该套件当时已启动，尚缺结果。

## 哪些关系值得迁移

训练和测试身份互斥，样本间的远近与排序可以跨身份迁移。首轮用投影头做全局余弦对齐，关系项则在各自的嵌入空间中排除自身匹配，用 KL 对齐批内相似度分布。单张 24GB 3090 已跑通共享几何增强、在线教师、batch=64。梯度累积不会扩大每个微批里可见的难负样本集合。

我建议先检查相似衣着、跨相机、遮挡和低清样本，用训练标签找出教师错排，再比较均匀蒸馏与按正负样本间隔筛选或加权的效果。若错误减少且至少三个种子的收益稳定，再扩展到 MSMT17 V1。教师自身的域内、跨域 mAP 和学生增益要分别比较。

CLIMB-ReID 推理仍需 CLIP，ALADIN 已有属性与局部蒸馏后只留学生的先例。研究贡献要落到具体错误及改善机制上。若错位集中在身体部位，可先去掉 register、还原 16×8 网格，对齐水平区域，再比较横向、纵向和四方向扫描的精度与延迟。若用 CLIP-ReID 的身份文本原型，视觉侧应取与文本同空间的投影分支。SigLIP 2 和更大的 DFN2B-CLIP ViT-L/14-39B 当时都只是候选。

延伸阅读　[person-reid 行人重识别项目](/semantic/entities/projects/person-reid.md) · [视觉知识蒸馏与CLIP→Mamba：方法地图和直接相关工作](/semantic/concepts/computer-vision/knowledge-distillation.md) · [设备与访问](/semantic/entities/infrastructure/devices-and-access.md)

[《person-reid 研究 ideas：CLIP／SigLIP 教师指导 Mamba 学生》的完整记录和引用](/archive/records/semantic/entities/projects/person-reid/ideas.md)
