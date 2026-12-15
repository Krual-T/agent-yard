---
type: Experiment Record
title: 156张五级分割的SORD与EMD加Dice损失对照
description: 在同一批156张蓝藻人标上，SORD加Dice的训练集mIoU为74.0749%，比CE高0.3158个百分点，跨至少两级的错误率从1.9198%降到1.0081%。全部图片都参与了训练，网站v1.3继续使用CE初稿。
tags:
- cyanobacteria
- segmentation
- ordinal-regression
- loss
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/24/experiments/cyanobacteria-sord-emd-dice.md
  title: 156张五级分割的SORD与EMD加Dice损失对照（重写前全文）
- resource: "conversation://codex/01a20cc0-1ad5-7282-93ee-c6a9e8c841e7"
  title: "要求测试SORD（KL/CE）加Multi-class Dice和EMD加Dice两组损失"
- resource: "https://rauldiaz.github.io/pdfs/sord_cvpr_2019.pdf"
  title: "156张五级分割的SORD与EMD加Dice损失对照 · Soft Labels for Ordinal Regression，CVPR2019"
- resource: "https://arxiv.org/abs/1611.05916"
  title: "156张五级分割的SORD与EMD加Dice损失对照 · Squared Earth Mover's Distance-based Loss for Training Deep Neural Networks"
- resource: "https://arxiv.org/pdf/1611.05916"
  title: "Hou等公式10"
---

# 156张五级分割的SORD与EMD加Dice损失对照

少坤想试两种能体现水华等级距离的损失。助手冻结11月24日16:56的156张人标，只用qirz和孔星宇的标注，排除杜星宇来源。三组共用DeepLabV3+／MiT-B3、ImageNet初值、类别权重和采样配置，batch 32、seed 42，各取第40轮末权重。没有另留验证或测试图。

SORD把相邻等级也赋予一定概率，软目标为 `q_y(k) ∝ exp(-(k-y)^2/T)`，取 `T=1`，用KL训练。软标签交叉熵与KL相差固定目标熵，加权梯度一致。EMD²直接累加四个等级阈值上的累计概率平方差，不开方、不除以4。两组都按真实类别加权，另加0.5倍硬标签多类Dice。水面0至4级参与，背景忽略。

按有序中位数解码整图，汇总107,843,045个有效水面像素，CE、SORD、EMD²的mIoU分别为73.7591%、74.0749%、73.0980%，Macro-MAE分别为0.165554、0.150131、0.164118。

SORD比CE的4级IoU提高2.7495个百分点，3级也有改善，0、1级有所下降。它保留相邻等级概率，按硬标签衡量概率误差的RPS从0.025604升到0.034579。统一换成MAP解码后，三组mIoU依次为73.7598%、74.3502%、72.9530%。两种解码都值得把SORD带入跨日期验证，当天发布的v1.3仍用CE＋Dice生成的初稿。

[对话《要求测试SORD（KL/CE）加Multi-class Dice和EMD加Dice两组损失》](conversation://codex/01a20cc0-1ad5-7282-93ee-c6a9e8c841e7)

延伸阅读　[DeepLab五级分割156张重训与v1.3覆盖](/semantic/entities/projects/cyanobacteria/experiments/deeplab-v13-20261124.md)

[《156张五级分割的SORD与EMD加Dice损失对照》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/24/experiments/cyanobacteria-sord-emd-dice.md)
