---
type: Experiment Record
title: 185张五级分割的三组损失与日期留出验证
description: 11月24日晚，185张蓝藻五级人标统一到v1.2，按采集日期留出56张验证。SORD的mIoU最高，EMD²重度召回最高，裁剪回放还揭示了重度样本集中在少数图片和日期的问题。
tags:
- cyanobacteria
- segmentation
- ordinal-regression
- validation
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/24/experiments/cyanobacteria-185-losses-validation.md
  title: 185张五级分割的三组损失与日期留出验证（重写前全文）
- resource: "conversation://codex/01a20cc0-1ad5-7282-93ee-c6a9e8c841e7"
  title: "要求统计新增标注像素、7∶3划分、三组对照，确认合并185张并将qirz进度任务转到tangshaokun"
- resource: "https://docs.pytorch.org/docs/stable/generated/torch.nn.modules.loss.CrossEntropyLoss.html"
  title: "类别加权交叉熵的官方定义"
- resource: "https://scikit-learn.org/stable/modules/cross_validation.html#cross-validation-iterators-for-grouped-data"
  title: "185张五级分割的三组损失与日期留出验证"
- resource: "https://lightning.ai/docs/pytorch/stable/api/lightning.pytorch.callbacks.ModelCheckpoint.html"
  title: "185张五级分割的三组损失与日期留出验证"
---

# 185张五级分割的三组损失与日期留出验证

少坤要求把新增人标纳入7∶3验证。原有156份之外，v1.2补了14份，v1.3新标15份，29份均由qirz保存。助手将15份补回v1.2，冻结原属qirz的84份和孔星宇的101份，排除杜星宇来源。qirz的任务与进度转到tangshaokun，原保存者保留。

185张原尺寸掩膜共约19.70亿有效水面像素，0至4级依次占20.43%、34.93%、30.77%、7.37%、6.50%。背景5转为255忽略。16个日期中选出2025年4月17、20、23、25日和9月15日共56张验证，其余11日129张训练。划分先接近30%的图片数，再平衡各级像素比例。

## 三组损失怎样比较

DeepLabV3+／MiT-B3从同一ImageNet初值全网微调，seed 42、batch 32、裁剪512，各40轮。每组加0.5 Dice，用56张整图的MAP mIoU选最佳轮次。这次没有独立测试集。导出权重默认有序中位数，复现下表需显式选MAP。

| 主损失 | 最佳轮 | mIoU | Macro-MAE | 中度召回 | 重度召回 |
|---|---:|---:|---:|---:|---:|
| CE | 12 | 35.08% | 0.558 | 76.25% | 33.60% |
| SORD(KL) | 39 | 38.79% | 0.485 | 85.39% | 35.73% |
| EMD² | 13 | 36.50% | 0.502 | 76.88% | 55.48% |

## 为什么中度容易找回，重度却常漏掉

助手回放5,160次裁剪。训练已用像素数逆平方根加权、逐类Dice和50%图内类别引导裁剪，中重度像素占比达到7.39%和7.27%。但重度只见于36张训练图，中度有81张。训练重度的88.42%来自8月24日，验证重度的85.16%来自9月15日。

SORD把17.82%的水面判成中度，真实仅7.44%，中度精确率35.66%。真实重度有39.49%判为中度、24.78%判为轻度。我会按平均区域质量优先看SORD，漏重度代价高时保留EMD²，再用新日期和人工修订耗时比较。网站预标仍沿用156张训练的版本。

[对话《要求统计新增标注像素、7∶3划分、三组对照，确认合并185张并将qirz进度任务转到tangshaokun》](conversation://codex/01a20cc0-1ad5-7282-93ee-c6a9e8c841e7)

延伸阅读　[DeepLab五级分割156张重训与v1.3覆盖](/semantic/entities/projects/cyanobacteria/experiments/deeplab-v13-20261124.md) · [156张五级分割的SORD与EMD加Dice损失对照](/episodic/2026/11/24/experiments/cyanobacteria-sord-emd-dice.md) · [蓝藻标注工作台：多人协作](/semantic/entities/projects/cyanobacteria/annotation/multiuser.md) · [类别不平衡的蓝藻有序分割评价指标](/semantic/concepts/computer-vision/ordinal-segmentation-metrics.md)

[《185张五级分割的三组损失与日期留出验证》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/24/experiments/cyanobacteria-185-losses-validation.md)
