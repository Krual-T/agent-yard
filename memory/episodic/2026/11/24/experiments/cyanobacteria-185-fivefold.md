---
type: Experiment Record
title: 185张五级分割的日期分组五折测试
description: 185张蓝藻人标按16个采集日期做五折测试，SORD的外层mIoU均值为30.06%，只比CE高0.40个百分点，与自身训练集相差37.71个百分点。重度像素高度集中，按折平均和按全部像素汇总会得出不同的重度召回排名。
tags:
- cyanobacteria
- segmentation
- cross-validation
- ordinal-regression
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/24/experiments/cyanobacteria-185-fivefold.md
  title: 185张五级分割的日期分组五折测试（重写前全文）
- resource: "conversation://codex/01a20cc0-1ad5-7282-93ee-c6a9e8c841e7"
  title: "询问有序多级分割mIoU后要求也试五折测试"
- resource: "https://scikit-learn.org/stable/modules/cross_validation.html#cross-validation-iterators-for-grouped-data"
  title: "185张五级分割的日期分组五折测试"
---

# 185张五级分割的日期分组五折测试

少坤在讨论单次验证的38.7882% mIoU与论文结果时提出也做五折。助手沿用孔星宇101张、原qirz 84张的冻结人标，排除杜星宇来源。11月25日凌晨2:19，15次正式训练和测试全部完成，耗时约2小时23分钟。

## 怎样让测试日期真正留在外面

16个采集日期按图片数从多到少分到当前图片最少的折。每折留36至39张做外层测试，其余日期再挑29至30张做内部验证，尽量平衡各级像素，剩117至119张训练。三部分日期互斥，内部验证只选最佳轮次，每张图恰好参加一次外层测试。

三组均用DeepLabV3+／MiT-B3、相同ImageNet初值、batch 32、seed 42，训练40轮。每图每轮裁剪一次，50%按图内等级引导。类别权重只从该折训练像素计算。三种主损失各加0.5 Dice，按整图MAP五级mIoU选模，水面0级参与，背景忽略。

| 方法 | 外层mIoU折均值±标准差 | 合并mIoU | 重度召回折均值 | 合并重度召回 |
|---|---:|---:|---:|---:|
| CE | 29.66%±2.06个百分点 | 31.31% | 40.82% | 37.47% |
| SORD(KL) | 30.06%±2.68个百分点 | 32.45% | 40.03% | 46.21% |
| EMD² | 28.39%±3.35个百分点 | 30.22% | 44.95% | 27.69% |

折均值给每折相同权重，合并值先累加185张的像素混淆矩阵。前两折占全部重度像素的97.27%。第2折有约554万重度像素，EMD²只找回16.38%，第5折仅约7.9万，却找回85.72%。这解释了两种算法下排名为何反转。

用同一批SORD最佳权重重评整图，训练、内部验证、外层测试的平均mIoU依次为67.77%、41.14%、30.06%。更换损失带来的改善远小于跨日期落差。我会优先补不同日期的中重度样本、复核判级一致性，再固定划分比较采样与训练预算。

延伸阅读　[185张五级分割的三组损失与日期留出验证](/episodic/2026/11/24/experiments/cyanobacteria-185-losses-validation.md) · [类别不平衡的蓝藻有序分割评价指标](/semantic/concepts/computer-vision/ordinal-segmentation-metrics.md)

[《185张五级分割的日期分组五折测试》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/24/experiments/cyanobacteria-185-fivefold.md)
