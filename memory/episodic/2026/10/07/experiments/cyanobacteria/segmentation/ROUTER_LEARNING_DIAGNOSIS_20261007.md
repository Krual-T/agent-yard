---
type: Research Record
title: 路由为何很早达到最好成绩
description: 路由很早选出最好权重，主要现象是训练拟合持续加强，验证分割效果却不再改善。早停计数正常，后续诊断需要统一训练与验证的损失口径，并检查场景内专家优势为何随数据划分改变。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/07/experiments/cyanobacteria/segmentation/ROUTER_LEARNING_DIAGNOSIS_20261007.md
  title: 路由为何很早达到最好成绩（重写前全文）
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/cyanobacteria-scene-augmentation/ROUTER_LEARNING_DIAGNOSIS_20261007.md"
  title: "路由为何很早达到最好成绩 · original-research-record"
- resource: "s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/results-learning-diagnosis-20261007/diagnosis.json?versionId=1e25863c-03ad-4faa-8754-096dc03a0602"
  title: "路由为何很早达到最好成绩 · diagnosis.json"
- resource: "https://cs231n.github.io/neural-networks-3/"
  title: "路由为何很早达到最好成绩 · Stanford CS231n — Babysitting the learning process"
- resource: "https://keras.io/api/callbacks/early_stopping/"
  title: "路由为何很早达到最好成绩 · Keras EarlyStopping"
---

# 路由为何很早达到最好成绩

少坤追问“上一版”究竟指什么。这里指 `experiments/router-split-20261007/router/router.pt`。它先用增强训练集微调 SigLIP 做场景分类，再丢弃分类头，随机初始化性能路由头。旧课程按前两名差距选出 3,027 张图，第二阶段扩至 7,389 张，两阶段都用 pairwise。最终选中 12＋0 轮，编码器保留了场景预训练的结果。新两组改用官方初始化和 3,378 张图的首尾差课程，组间只换损失。

## 最好轮次与实际训练时长

早停看验证集累计前景 IoU，完全同分才比较 CE，连续 8 轮无改善即停。旧版第二阶段跑了 8 轮，选中第 0 轮。新 pairwise 跑了 12 轮，选中第 4 轮，cost CE 跑了 9 轮，选中第 1 轮。三组结束时学习率仍有初始值的 91.4%、79.8%、88.9%，35 轮 cosine 调度还没进入低学习率区间。

pairwise 训练损失从 0.16126 降到 0.01529，验证前景 IoU 却从峰值 77.60270% 回落到 77.15804%。cost CE 也从峰值 77.21291% 降至 76.85063%。历史训练损失随批次更新权重，验证 CE 只看赢家，两列直接相减会混淆目标。固定最好权重重新评估，新 pairwise 同目标损失为训练 0.06692、验证 0.72952，逐图平均错选代价分别为 0.2476、2.7106 点。

## 训练图上学到的场景规律能否迁移

有藻图里，同名场景专家属于最优的比例从训练集 76.76% 降到验证集 53.11%，新 pairwise 在全部验证图中仍有 92.77% 选同名专家。专家见过训练图和拍摄日期分布变化都可能影响排名。弱对比验证图平均错选 3.32 点，值得配合正确样本看图。

空前景图上三专家分数全零，误报差异没有进入监督。即使把验证集 36 张空图都改选为误报最少的专家，也只提高约 0.234 点。为继续区分原因，当晚启动同一起点的冻结及两档解冻对照，逐轮保存全量训练、验证指标与逐图选择。

延伸阅读　[SigLIP路由解冻对照](/episodic/2026/10/07/experiments/cyanobacteria/segmentation/ROUTER_DIAGNOSTIC_TRAINING_20261007.md)

[《路由为何很早达到最好成绩》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/07/experiments/cyanobacteria/segmentation/ROUTER_LEARNING_DIAGNOSIS_20261007.md)
