---
type: Research Record
title: 官方 SigLIP 初始化的课程与代价对照
description: 官方 SigLIP 初始化配合新课程的两组路由均完成训练和测试。两两排序在测试集略优于代价敏感交叉熵，两组都超过混合模型，但均未超过上一版场景初始化路由。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/07/experiments/cyanobacteria/segmentation/ROUTER_COST_CURRICULUM_RUN_20261007.md
  title: 官方 SigLIP 初始化的课程与代价对照（重写前全文）
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/cyanobacteria-scene-augmentation/ROUTER_COST_CURRICULUM_RUN_20261007.md"
  title: "官方 SigLIP 初始化的课程与代价对照 · original-research-record"
- resource: "s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/archive.tar.zst?versionId=3189f980-1c81-4daf-b9aa-61929909ae95"
  title: "完整实验归档"
- resource: "s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/results-cost-curriculum-20261007/previous-test-summary.json?versionId=3a7e0662-b833-4ba8-94fc-0772ad63aae5"
  title: "官方 SigLIP 初始化的课程与代价对照 · previous-test-summary.json"
---

# 官方 SigLIP 初始化的课程与代价对照

少坤同意改进错选监督后，两组实验固定暗光、弱对比、反光三位专家，复用 V1 纯增强数据的性能矩阵。训练、验证、测试分别为 7,389、1,674、1,737 张，按拍摄日期隔离。混合模型 pooled 只作比较。

两组都从官方 SigLIP2 Base/16-384 和随机的 768→128→3 路由头开始，省去场景分类预训练。第一阶段冻结编码器，用三专家前景 IoU 首尾相差至少 5 个百分点的 3,378 张图训练头，其中包括旧课程遗漏的 313 张图。第二阶段用全部训练图，解冻最后两个 block、输出归一化和 attention pooling。头与编码器共同反传，学习率分别为 `1e-4` 和 `1e-5`。

唯一的组间差异是损失。90／89／80 在 pairwise 中对应三对权重 1、10、9，在 cost CE 中对应三个专家权重 10、9、0。两组都用阶段训练子集的平均权重和归一化。按验证集全局前景 IoU 选模，连续 8 轮未改善就停，允许保留解冻前权重。pairwise 实跑 13＋12 轮，选中 5＋4 轮，cost CE 实跑 15＋9 轮，选中 11＋1 轮。两组均完成完整 RGB 评测和单专家掩膜推理烟测。

| 方法 | 验证前景 IoU | 测试前景／背景／mIoU（%） |
|---|---:|---:|
| 上一版场景初始化＋旧课程 | 77.79% | 75.68／84.71／80.19 |
| pairwise | 77.60% | 75.38／84.52／79.95 |
| cost CE | 77.21% | 75.27／84.53／79.90 |
| pooled | 77.91% | 73.07／82.56／77.82 |
| 全局前景最优选择 | 80.77% | 80.96／88.53／84.75 |

测试集每场景 579 张。pairwise 前景比 pooled 高 2.30 点，比上一版低 0.31 点。暗光和反光略升，弱对比从 73.41% 降到 72.18%，拖累了总体表现。当时保留上一版作候选，优先检查弱对比错选。上一版同时采用不同初始化和课程，跨版本差异还无法拆开归因。

延伸阅读　[路由错选代价与课程学习核对](/episodic/2026/10/07/experiments/cyanobacteria/segmentation/ROUTER_COST_CURRICULUM_ANALYSIS_20261007.md)

[《官方 SigLIP 初始化的课程与代价对照》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/07/experiments/cyanobacteria/segmentation/ROUTER_COST_CURRICULUM_RUN_20261007.md)
