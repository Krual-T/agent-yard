---
type: Note
title: 蓝藻二值分割 V1：路由目标与泛化结论
description: 10月5—7日二值分割路由对照、oracle口径及已完成的失败诊断
status: stable
generated:
  by: agent:jarvis
  at: "2026-12-15T19:39:11+08:00"
sources:
  - resource: git://lifekernel/263ccb9/wiki/projects/hhu-masters-research-planning.md
    author: process:codex
---

# 蓝藻二值分割 V1：路由目标与泛化结论

截至 2026-10-07 的这些路由对照均已完成；10 月 9 日后转入分割成果整理，后续项目进展见[项目页](/semantic/entities/projects/cyanobacteria-water-bloom-vision.md)。本页保留结果与失败原因，旧“已启动／待恢复／未测 test”不作为现在的执行状态。

## 训练和评测口径

只在三个已冻结专家中选择，pooled 为外部系统对照。早期六折仅用增强 validation 186 源图／1674 视图学习路由；本人随后明确使用增强 train7389／validation1674／test1737 标准划分，取代旧六折流程。各集合都只有增强实例，“源图数”指独立来源数量，不表示混入原图。

本人指出编码器应提取路由所需特征，编码器和路由头由一致目标反传，场景分类预训练不是必要条件。后来对照统一官方 SigLIP 初始化和新头，用阶段一与阶段二训练，选模允许保留 epoch0；此修复避免所有微调退化时仍强制选择新 epoch。

## 已完成对照

| 对照 | 结果与判断 | 详细依据 |
| --- | --- | --- |
| 早期 ResNet、SigLIP／MiT 与课程学习 | 原六折实验的日期内置乱未显示稳定逐图选择优势；拟合强、折外弱，不能仅凭随机或场景关联获得的增益宣称学会逐图收益 | [研究与实验目录](/semantic/entities/projects/cyanobacteria/index.md) |
| 官方 SigLIP、新课程、pairwise 与 cost-sensitive CE | 两组训练和后评估完成；课程由 top2 差改看最大最小差，解决漏掉“前两名接近但第三名很差”的样本。pairwise 本已按三对错选代价加权，不能把瓶颈全归为缺少代价 | [课程对照](/episodic/2026/10/07/experiments/cyanobacteria/segmentation/ROUTER_COST_CURRICULUM_RUN_20261007.md) |
| 冻结／原 lr／低 lr | test 前景／背景／mIoU 分别 75.47249/84.58570/80.02909、75.35845/84.51539/79.93692、75.71949/84.76899/80.24424%。低 lr 比 pooled 前景高约 2.64 点，但比上一版仅高 0.0364 点，未形成明确突破 | [解冻诊断与 test 补评](/episodic/2026/10/07/experiments/cyanobacteria/segmentation/ROUTER_DIAGNOSTIC_TRAINING_20261007.md) |
| 像素收益监督 | 仅替换阶段二目标，12 轮均未超过公共起点，选回阶段一；test 前景 75.32296%，低于旧 low_lr 75.71949%，不替换旧模型 | [收益监督](/episodic/2026/10/07/experiments/cyanobacteria/segmentation/ROUTER_UTILITY_20261007.md) |
| 前景并列补背景监督 | 非并列保留原前景差，精确并列才用背景差。test 前景 75.73078%、背景84.78083%、mIoU80.25580%，仅比旧 low_lr 前景高 0.01129 点；只15图改变选择，基本持平 | [并列监督](/episodic/2026/10/07/experiments/cyanobacteria/segmentation/ROUTER_TIES_20261007.md) |

## 目标差异与泛化问题

逐图前景 IoU 排名与汇总像素的全局前景 IoU 最优不是同一目标。固定 argmax 并列规则的 76.34265% 不是严格上限；每图只选最高 IoU、并列允许全局最优时为 78.22305%，全局前景 oracle 为 80.96183%。按 train 固定 λ=.940567 的 TP−λFP 真值选择可到 80.95784%，只说明目标对齐，不是学到的成绩。

low_lr 距逐图同口径上限的 2.50356 点中，严格排名错选贡献 2.44370 点、仅并列处理贡献 .05986 点；609/1737 图严格选错，191 图差大于5点，其中90图路由权重至少.9。两段 oracle 缺口不能说成两笔独立可兑现收益。

距全局 oracle 的 5.24234 点中，1—10% 藻体覆盖的378图贡献2.69483点；暗光／低对比／反光分别贡献2.20837/1.97334/1.06063点。test 91.02% 按同名场景路由，但有前景图同名专家最佳仅55.48%，train为76.76%。这些结果支持场景关联泛化不足的判断。专家对训练数据的拟合和日期分布差异分别起了多大作用，目前还无法确定。

真实 RGB/GT/专家 mask 同时发现水面误报、水华漏检、有好专家却选错和所有专家都差。少量重推理像素不完全一致，旧矩阵仍是成绩依据，不称逐像素复现。[失败分析](/episodic/2026/10/07/experiments/cyanobacteria/segmentation/ROUTER_FAILURE_ANALYSIS_20261007.md)

## 后续建议的状态

“先做 TP−λFP 单变量对照”已完成且无收益；“补前景并列背景监督”已完成且基本持平，因此不再作为未执行建议。固定专家、仅从现有 train 配方重新采样增强以增加同场景异赢家的建议，在当时尚未生成或训练；val/test 不用于构建训练样本，也不恢复旧队列或自动启动新实验。

本人要求先解释失败，保持方案简单，避免不断叠加并列规则。后续是否继续实验由项目目标与最新决定确定；test 已用于探索分析，相关开发结论保留这一边界。
