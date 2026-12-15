---
type: Experiment
title: v1.6固定过曝配方的四架构纯监督对照
description: 固定DINOv2过曝配方后，四种新架构中YOLO26m-sem的严格五级mIoU最高，为55.11%，仍落后DINOv2 B 5.50个百分点。Mask2Former双头适配在全部43张图上退化为整图单类预测，排查定位到查询同质化和空间监督缺失。
tags:
- cyanobacteria
- segmentation
- architecture-comparison
- fold0
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/30/experiments/cyanobacteria-v16-architecture-glint.md
  title: v1.6固定过曝配方的四架构纯监督对照（重写前全文）
- resource: "ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/segmentation-v16-architecture-glint-20261130/complete-results.json"
  title: "四模型十六份重载权重的独立复评与DINOv2参考"
- resource: "ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/segmentation-v16-architecture-glint-20261130/completion-audit.json"
  title: "成功更新、零未标、冻结参数、全局矩阵及任务工作树回收验收"
- resource: "ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/segmentation-mask2former-diagnostics-20261130/summary.json"
  title: "CPU冻结权重探针、全图单类核对及查询梯度退化实验"
- resource: "https://github.com/huggingface/transformers/blob/v4.51.3/src/transformers/models/mask2former/modeling_mask2former.py"
  title: "HF实现"
- resource: "https://github.com/facebookresearch/Mask2Former/blob/main/mask2former/maskformer_model.py"
  title: "原生语义推理与监督"
---

# v1.6固定过曝配方的四架构纯监督对照

### 同一套微调方法迁移到四种架构

R740串行完成U-Net、SegFormer、Mask2Former和YOLO26m-sem的训练及16份最佳权重重载，共约3小时5分钟。v1.6 Fold0只用217张人标训练，43张原图验证。各组全量微调400步，1024×768整图，实际batch 16，水面过曝概率0.5，损失为Water BCE＋SORD(T=1)＋0.5 Batch Dice。每20步验证，分别比较Student、Teacher的单次推理和四向翻转TTA。

四个新模型都选中了Student TTA。下表按严格五级／含背景六类mIoU排列。

| 模型 | 入选步数 | 五级／六类 |
|---|---:|---:|
| DINOv2 B参考，Teacher | 200 | 60.61%／66.15% |
| YOLO26m-sem | 180 | 55.11%／61.29% |
| U-Net／ResNet-50 | 240 | 51.35%／58.39% |
| SegFormer／MiT-B3 | 100 | 47.56%／55.05% |
| Mask2Former／Swin-S双头 | 260 | 46.31%／38.59% |

DINOv2使用官方自监督预训练，其他骨干来自各自的ImageNet预训练。成绩反映各架构连同预训练权重在固定配方下的迁移表现。

### 为什么Mask2Former看似有分，实际没分出区域

最佳模型从未预测背景，末步五级又跌到33.82%。晚间CPU排查发现，四份最佳权重各自在43／43张图上都只输出一个类别。例如图260有42.14%的真背景，却整幅预测为2级。

适配时关闭了Hungarian匹配、查询掩码监督和辅助损失，用100个查询的区域掩码对双头分数做归一化加权。三个探针图的查询间平均余弦相似度均超过0.9999998，掩码近乎覆盖全图。查询分数趋同后，归一化抵消了空间变化。把掩码全改成1，输出对数概率最大只变约3.34×10⁻⁶。

合成实验中，相同查询下Water BCE对掩码的梯度为0，给查询指定不同区域后恢复到约0.25。单补末层LayerNorm仍整图单类。我把这次结果归为双头适配失败。若保留密集双头损失，可改用类别专属查询并直接监督空间输出，恢复原生匹配和区域监督则需单独比较。当晚尚未训练验证这些修法。

[现场记录《四模型十六份重载权重的独立复评与DINOv2参考》](ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/segmentation-v16-architecture-glint-20261130/complete-results.json)

延伸阅读　[本轮固定沿用11月30日DINOv2过曝B组的训练配方](/episodic/2026/11/27/experiments/cyanobacteria-v16-fold0-solar-glint.md) · [六类MAE冻结预测的Macro-MAE与QWK复算](/episodic/2026/11/30/experiments/cyanobacteria-mae-ordinal-audit.md)

[《v1.6固定过曝配方的四架构纯监督对照》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/30/experiments/cyanobacteria-v16-architecture-glint.md)
