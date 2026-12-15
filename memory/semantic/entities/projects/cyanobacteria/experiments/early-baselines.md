---
type: Note
title: 蓝藻与水葫芦 MAE 的早期基线
description: 蓝藻早期实验把 V1 日期隔离和 Gamma 增强的 E0 定为统一比较起点。水葫芦路由曾因使用真实 IoU 高估收益，促使后续研究优先寻找在不同场景真正互补的专家。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/cyanobacteria/experiments/early-baselines.md
  title: 蓝藻与水葫芦 MAE 的早期基线（重写前全文）
- resource: "conversation://lifekernel/2026-08-27-cyanobacteria-gpu-training-strategy"
  title: "蓝藻与水葫芦 MAE 的早期基线 · cyanobacteria-gpu-training-strategy"
- resource: "conversation://lifekernel/2026-08-28-cyanobacteria-v1-complementary-expert-priority"
  title: "蓝藻与水葫芦 MAE 的早期基线 · cyanobacteria-v1-complementary-expert-priority"
- resource: "git://lifekernel/263ccb9/wiki/projects/hhu-masters-research-planning.md"
  title: "蓝藻与水葫芦 MAE 的早期基线"
- resource: "conversation://lifekernel/2026-08-27-cyanobacteria-switch-to-v2-multiscene"
  title: "比较与决定"
---

# 蓝藻与水葫芦 MAE 的早期基线

### 路由收益先看推理时能拿到什么

水葫芦 MAE 的五位专家中，Mask2Former 在956张图里赢了768张。CE 和 Focal 路由平均增益约为0.0098和0.0108，但特征里含有依赖人工真值的专家 IoU。换成可部署手工特征后增益为零，SigLIP 代表实验约为−0.0029，SigLIP＋regret 在146张测试图上全部选了 Mask2Former。强光度增强一度把增益拉到约0.0656，同时最强专家降到约0.4186，且仍使用真值。比较路由时要同时看最强单专家的绝对精度、专家互补性和推理输入，回退阈值留给验证集选择。

### 蓝藻为什么按日期重划

V1 有1,200对图、29天，V2 有3,200对、81天，两套数据有1,186个同名图像，掩膜口径又不同，拿 V1 做 V2 的独立外测会有重叠。旧 V1 逐图划分中，全部28个验证日期都出现在训练集。日期隔离后，V1 训练／验证／测试为821／186／193张，分别17／6／6天。V2 对应2,247／451／502张，44／18／19天。旧随机划分权重已见过大部分相关图像或日期，其 V2 测试 mIoU 0.9219只适合探索。

### E0 的选择和局限

少坤把重点收回 V1。RecepNet 迁移的验证 mIoU 0.8803，低于历史 ImageNet 初始化的0.8987，代码也有差异，少坤决定结束这条支线。两张3090跨 NUMA 且无 NVLink，DDP 吞吐约为单卡的1.33倍，因此优先每卡独立跑一组，单卡 batch 2、累积4次。

同一日期划分、种子42、MiT-B3 DeepLabV3+ 和896输入下，基础缩放、轻几何、亮度对比度、Gamma 的验证 mIoU 依次为0.81896、0.82174、0.82320、0.82609。Gamma 冻结为 E0。只有6个验证日，增益区间跨零，最差日期 IoU 约0.296—0.436。少坤随后优先做场景专家。稀薄藻带、反光、岸线和植被要结合错判位置复核，形态目录已有“无蓝藻”与大片前景冲突的例子，生态含义仍需领域人员判断。

延伸阅读　[蓝藻二值分割 V1：三场景增强与专家互补](/semantic/entities/projects/cyanobacteria/experiments/segmentation-experts-v1.md) · [蓝藻二值分割 V1：路由目标与泛化结论](/semantic/entities/projects/cyanobacteria/experiments/segmentation-routing-v1.md) · [蓝藻水华视觉识别项目总览](/semantic/entities/projects/cyanobacteria-water-bloom-vision.md) · [蓝藻水华严重程度的研究问题](/semantic/entities/projects/cyanobacteria/severity-research.md)

[《蓝藻与水葫芦 MAE 的早期基线》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/cyanobacteria/experiments/early-baselines.md)
