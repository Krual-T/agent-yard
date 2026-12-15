---
type: Research Record
title: 场景预训练及路由完整结果
description: 场景预训练让六日期开发集上的性能路由前景 IoU 提高 0.96 个百分点，但直接按场景选专家仍更好。条件置乱显示，模型尚未学出可靠的同场景逐图选择优势。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/07/experiments/cyanobacteria/segmentation/ROUTER_SCENE_PRETRAIN_RESULTS_20261007.md
  title: 场景预训练及路由完整结果（重写前全文）
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/cyanobacteria-scene-augmentation/ROUTER_SCENE_PRETRAIN_RESULTS_20261007.md"
  title: "场景预训练及路由完整结果 · original-research-record"
- resource: "s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/results-scene-pretrain-20261007/summary.json?versionId=a58112f4-98e9-40cf-b792-134ce33bddd4"
  title: "场景预训练"
- resource: "s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/results-siglip2-scene-pairwise-20261007/report.md?versionId=7332b2d7-af6d-44a7-8357-87ce4e21c786"
  title: "性能路由"
- resource: "s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/results-scene-direct-20261007/summary.json?versionId=e8b11a85-449f-464a-b13c-fd2406b4205a"
  title: "直接场景路由"
- resource: "s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/results-selection-20261007/scene-pairwise/selection_analysis.md?versionId=012dc621-15a3-4573-9539-5caf7a8662de"
  title: "性能路由选择统计"
- resource: "s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/results-selection-20261007/scene-direct/selection_analysis.md?versionId=57519f67-bf1c-4434-b615-31d64294e1e3"
  title: "场景路由选择统计"
---

# 场景预训练及路由完整结果

恢复运行后，场景预训练、六日期性能路由、直接场景路由和两组各 1,000 次条件置乱都顺利完成。两条路由也都跑通了 RGB 输入、选择一位专家、输出 896×896 掩膜的流程。这轮保持专家权重与 V1 划分不变，尚未使用机制增强测试集。

场景分类器使用训练集 17 个拍摄日期的 821 个来源、7,389 张增强图。先按 14 个日期训练、3 个日期验证，选出固定编码器训头 3 轮、联合微调 2 轮的安排，内部验证准确率 98.37%。用全部 17 个日期重拟合后，训练准确率 99.40%。在未参与场景训练和选模的 186 个开发来源上，场景准确率为 96.77%。

同一个编码器有两种用法。保留场景头可直接选同名专家，换上随机性能头则按原六日期内外折和三对 IoU 差加权的 pairwise 训练。六折都保留了第二阶段起点，最终采用 6＋0 轮，编码器此前已接受过两轮场景微调。

| 开发集方法 | 前景／背景／mIoU（%） |
|---|---:|
| 未做场景预训练的性能路由 | 76.25／85.67／80.96 |
| 场景预训练＋性能路由 | 77.21／86.32／81.76 |
| 直接按预测场景路由 | 77.79／86.70／82.24 |
| 混合模型 | 77.91／86.77／82.34 |
| 已知真实增强场景选同名专家 | 77.96／86.79／82.37 |
| 三专家全局前景最优选择 | 80.77／88.62／84.70 |

每个来源的九个视图都会选到至少两位专家。为检查选择是否真的匹配具体图像，实验在同一日期内整组交换九视图预测，保留场景、强度和选择频次。性能路由置乱前景均值为 77.27%，直接场景路由为 77.88%，都略高于实际成绩。当时直接场景路由适合作工程比较，只有 186 个来源的性能监督尚未显示额外收益。按日期训练临时专家生成折外监督曾被提出，这轮没有启动。

[《场景预训练及路由完整结果》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/07/experiments/cyanobacteria/segmentation/ROUTER_SCENE_PRETRAIN_RESULTS_20261007.md)
