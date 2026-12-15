---
type: Research Record
title: 路由错选代价与课程学习核对
description: 90／89／80 的例子揭示了旧课程遗漏的一类训练图。前两名难分高下时，路由仍能从明显落后的第三名学到应避开的选择。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/07/experiments/cyanobacteria/segmentation/ROUTER_COST_CURRICULUM_ANALYSIS_20261007.md
  title: 路由错选代价与课程学习核对（重写前全文）
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/cyanobacteria-scene-augmentation/ROUTER_COST_CURRICULUM_ANALYSIS_20261007.md"
  title: "路由错选代价与课程学习核对 · original-research-record"
- resource: "https://proceedings.mlr.press/v119/mozannar20b.html"
  title: "官方论文"
- resource: "https://proceedings.mlr.press/v119/mozannar20b/mozannar20b.pdf"
  title: "PDF第3页"
- resource: "https://proceedings.neurips.cc/paper_files/paper/2023/file/0b17d256cf1fe1cc084922a8c6b565b7-Supplemental-Conference.pdf"
  title: "Two-Stage Learning to Defer with Multiple Experts，NeurIPS 2023全文"
---

# 路由错选代价与课程学习核对

少坤问，三位专家前景 IoU 分别为 90、89、80 时，训练能否对选到 80 施加更重的惩罚？核对代码后，问题分成了损失怎么计算，以及哪些图能进入第一阶段。

早期 `gain_ce` 用前两名差距给整张图的赢家交叉熵加权。后来使用的 `train_adapted_router.pairwise_cost` 已逐对比较专家。设 `q` 为逐图前景 IoU，`z` 为路由分数，损失为 `sum_{a<b} |q_a-q_b| * softplus(-sign(q_a-q_b)*(z_a-z_b)) / D`。例子中三对权重为 1、10、9，最差专家排到前面会受到重罚，实际损失还取决于模型输出。

旧课程仍按第一名减第二名的差距，在各赢家组内取正差距最大的前 50%。正式矩阵里，前两名差不到 1 个百分点、首尾却相差至少 5 点的图，训练集有 313／7,389 张，验证集有 105／1,674 张。313 张训练图全部落在第一阶段之外。由此提出改用首尾差至少 5 点筛图，保留三个分数，第二阶段再用全部训练图。这个阈值衡量错选代价，图像本身是否容易辨识还要靠实验判断。

另一组损失借鉴 Mozannar 和 Sontag 在 ICML 2020 发表的 *Consistent Estimators for Learning to Defer to an Expert* 第 3 式，令 `c_j=max(q)-q_j`，得到 `L_cost_ce=-sum_j (q_j-min(q))*log p_j / D`。例子中正向权重为 10、9、0。两种损失的 `D` 都取当前阶段训练子集的平均权重和，保留图与图之间的代价差。三专家全并列时梯度为零。直接最小化期望错选代价容易在高置信选错时出现梯度饱和，未列为首选。

少坤随后同意实施对照。两组共用官方 SigLIP 初始化、新课程和先训头再解冻的安排，分别使用两种损失，按验证集累计前景 IoU 选模。已有训练结果中，实际路由累计前景 IoU 为 94.0069%，逐图选赢家反而只有 93.8566%，全局最优为 94.3623%。这也是保留全局指标的直接理由。

延伸阅读　[官方 SigLIP 初始化的课程与代价对照](/episodic/2026/10/07/experiments/cyanobacteria/segmentation/ROUTER_COST_CURRICULUM_RUN_20261007.md)

[《路由错选代价与课程学习核对》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/07/experiments/cyanobacteria/segmentation/ROUTER_COST_CURRICULUM_ANALYSIS_20261007.md)
