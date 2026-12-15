---
type: Research Record
title: 前景IoU并列时使用背景IoU的最小对照
description: 蓝藻分割路由增加了前景 IoU 精确并列时的背景监督。两阶段训练后，测试集前景 IoU 比旧模型高 0.01129 个百分点，真正需要区分并列冠军的样本上，选对数量没有变化。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/07/experiments/cyanobacteria/segmentation/ROUTER_TIES_20261007.md
  title: 前景IoU并列时使用背景IoU的最小对照（重写前全文）
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/cyanobacteria-scene-augmentation/ROUTER_TIES_20261007.md"
  title: "前景IoU并列时使用背景IoU的最小对照 · original-research-record"
---

# 前景IoU并列时使用背景IoU的最小对照

少坤发现，三位专家的前景 IoU 相同时，原有真值矩阵可能遗漏有用的排序信息。我们采用了最小改动。前景 IoU 有差异就沿用原差值，精确相等时才比较背景 IoU，两项都相等则允许多个冠军，惩罚为零。没有引入近似并列阈值、额外损失或权重。

背景 IoU 用已有混淆计数计算为 `TN/(TN+FP+FN)`，分母为零时记零。先用原始 float64 判断相等，再把差值转为训练用的 FP32，避免精度截断制造并列。两个阶段都用这套规则，各自根据训练子集的三对差值绝对值之和的均值归一化。课程划分仍用前景 IoU 极差≥0.05。

V1 纯增强数据按训练、验证、测试分别为 7,389、1,674、1,737 张，三专家固定。SigLIP2 第一阶段冻结编码器，在 easy 子集重训新头5轮，第二阶段全量训练12轮，末端和头的学习率分别为 1e-6、1e-4。验证集按汇总前景 IoU 选中第12轮，完整 RGB 复评与缓存选择一致。测试集此前做过错误分析，本轮未参与选模。

新规则给263张训练图、35张验证图的至少一对专家补充了排序，训练集有201张原固定赢家失去冠军资格，仍有1,220张允许多个冠军。第一阶段训练和验证的 easy 子集却各只有3张涉及补充排序。

测试集前景 IoU 为75.73078%，mIoU 为80.25580%，比旧 `low_lr` 分别高0.01129和0.01156个百分点，验证集前景 IoU 反而低0.00738个百分点。测试集仅15张改变选择。最高前景并列且背景可区分的150张图中，新旧模型都选对102张，误报只差7个像素。验证集对应30张，两者都选对13张。

这次补齐了监督定义，实际选择基本持平。保留实现和两版模型，暂不增加并列阈值或权重。更值得研究的是前景得分已有明显差距、选错代价又高的样本如何泛化。当时尚未追加数据或训练。

[《前景IoU并列时使用背景IoU的最小对照》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/07/experiments/cyanobacteria/segmentation/ROUTER_TIES_20261007.md)
