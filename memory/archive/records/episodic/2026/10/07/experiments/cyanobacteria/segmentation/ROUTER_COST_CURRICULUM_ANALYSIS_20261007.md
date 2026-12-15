---
type: Research Record
title: "路由错选代价与课程学习核对"
description: "研究记录：路由错选代价与课程学习核对；适用日期与验证范围见正文"
status: draft
sources:
  - id: original-research-record
    resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/cyanobacteria-scene-augmentation/ROUTER_COST_CURRICULUM_ANALYSIS_20261007.md"
    author: project:lifekernel
---

# 路由错选代价与课程学习核对

2026-10-07，针对用户提出的专家前景IoU为90/89/80时应区别惩罚，以及课程是否仍按IoU差距组织，核对现有代码、实际train/validation矩阵和公开论文。此页保留分析依据；随后用户“改善修改一下”已授权实施，当前协议和运行状态见[两组对照记录](/episodic/2026/10/07/experiments/cyanobacteria/segmentation/ROUTER_COST_CURRICULUM_RUN_20261007.md)。

## 现有实现

`train_curriculum_router.supervision`按每张图的第一名减第二名前景IoU得到gap，在各winner组内保留正gap最大的前50%作为第一阶段easy图；第二阶段使用全部训练图。冻结头训练／解冻编码器是另一项优化策略，现有代码恰好把这两项安排在同一阶段边界，概念上不相同。

早期gain_ce只用top2 gap调整整张图的winner CE权重，不能充分表达具体错选到哪个专家的代价。当前已切换为`train_adapted_router.pairwise_cost`：

`sum_{a<b} |q_a-q_b| * softplus(-sign(q_a-q_b)*(z_a-z_b)) / D`

其中q为逐图前景IoU，D为当前阶段训练子集每图三对绝对gap之和的均值，不能额外按图归一化抵消样本间代价差。90/89/80对应三对权重1/10/9，当前损失已经重罚最差专家排在好专家前面的行为。整个代理损失不等于部署时实际损失，不能声称每次选80的神经网络loss必定精确为选89的10倍。

## 当前课程的实际遗漏

对正式矩阵只读重算，条件为top2 gap<0.01且max(q)-min(q)>=0.05：

| 集合 | 总视图 | 满足条件的视图 | 比例 |
| --- | ---: | ---: | ---: |
| train | 7389 | 313 | 4.24% |
| validation | 1674 | 105 | 6.27% |

313张train图全部未进入现有第一阶段easy集合。这类图的唯一最佳专家不易区分，但存在明确应避开的差专家。仅据top2 gap把整张图标为hard，会丢掉第一阶段可用的强代价监督。IoU差距反映监督区分程度，不自动证明这一关系从RGB中容易学习。

## 可借鉴的损失

Mozannar和Sontag，ICML 2020，*Consistent Estimators for Learning to Defer to an Expert*，原文第3式给出一般代价敏感分类代理：

`L = -sum_j (max_k c_k - c_j) * log p_j`。

本文第3式与Proposition 1已核对；在其可测函数总体风险设定下，最优决策对应最小条件期望代价，不是对我们的有限数据SigLIP性能保证。[官方论文](https://proceedings.mlr.press/v119/mozannar20b.html) [PDF第3页](https://proceedings.mlr.press/v119/mozannar20b/mozannar20b.pdf)

迁移到三专家路由是本项目建议：设`c_j=max(q)-q_j`，则`max(c)-c_j=q_j-min(q)`，得到：

`L_cost_ce = -sum_j (q_j-min(q))*log p_j / D`。

D只取训练集或当前阶段训练子集的固定平均权重和。90/89/80产生10:9:0的正向监督权重；两个好专家均有较高权重，给最差专家更多softmax概率会挤占好专家概率而提高loss。等效软目标的样本权重和必须保留，不能逐图归一化后把所有图同等加权，否则改变跨样本代价目标。三个IoU完全相同时该图为0损失。

另一种直接目标是`sum_j p_j*(max(q)-q_j)`，即softmax随机选择下的期望regret。它最直观，但对已高置信选错的softmax有梯度饱和问题；不优先将它单独作为唯一loss，更不无依据地与多个loss叠加。

多专家L2D也允许按样本和专家定义代价；本文研究设定与本项目的三专家纯路由不完全相同，借鉴的是代价建模与代理损失分析，而非引入额外基模型回退。[Two-Stage Learning to Defer with Multiple Experts，NeurIPS 2023全文](https://proceedings.neurips.cc/paper_files/paper/2023/file/0b17d256cf1fe1cc084922a8c6b565b7-Supplemental-Conference.pdf)

## 建议的下一轮

共同协议：官方SigLIP预训练权重＋随机性能头，不额外做场景分类预训练；固定专家与既有V1纯增强train/validation/test；先冻结编码器训练头，再解冻末端由同一路由loss联合更新。

课程改为先学习可避免的大损失：第一阶段纳入`max(q)-min(q)>=0.05`的训练图，5个百分点作为与既有高代价错选口径一致的初值；第二阶段纳入全部图。第一阶段也保留完整三专家分数，不把90/89强行变成同等严重的一对错选。验证集只用于选模，不参与课程阈值统计。

在相同初始化、样本课程和优化协议下做两组明确对照：A沿用三对差距加权pairwise；B用上述cost-sensitive CE替换它，不叠加两种loss。这样直接判断哪种代理更能把专家代价转化成实际路由收益。该方案随后已获用户授权实施。

## 尚不能归因给损失的因素

已完成标准split路由：训练集逐图平均regret0.4202个百分点，validation2.6496个百分点；路由输出与同名场景专家一致率分别96.44%与94.92%。这些是描述性结果，不能单独证明场景初始化导致退化。训练图专家表现偏乐观、跨日期变化和特征泛化仍会影响结果；新loss不能自动消除这些差异。

逐图IoU代价与全数据像素汇总IoU不完全一致。现有train上实际路由全局fg94.0069%，逐图fg赢家策略93.8566%，全局fg oracle94.3623%；实际路由可以高于逐图赢家策略的全局fg，后者不应叫全局fg上限。下一轮仍按validation实际聚合fg选模，同时报告距全局oracle的差距；不要用winner准确率替代最终分割收益。

证据：远端`experiments/router-split-20261007/{train-matrix,validation-matrix}/performance_matrix.jsonl`、`router/train-diagnostic/summary.json`、`router/summary.json`；现有代码`train_curriculum_router.py`和`train_adapted_router.py`。本轮分析未查询新test成绩，也未依据test修改建议。
