---
type: Project Note
title: 蓝藻分割的 MAE：从二值方案到六类整图训练
description: 蓝藻v1.6六类分割已跑通1024×768整图选专家和掩膜输出。两轮开发折上，DINOv2与DeepLabV3+的自动路由均落后于各自混合基线，四套系统中DINOv2混合模型最高，六类mIoU为64.01%。
tags:
- cyanobacteria
- segmentation
- mae
- router
- handoff
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/cyanobacteria/mae-v16-six-class-handoff.md
  title: 蓝藻分割的 MAE：从二值方案到六类整图训练（重写前全文）
- resource: "git://lifekernel/248f4d6c575b6ff92897ee7c3ba4f68ff6effdbc/research/cyanobacteria-scene-augmentation/MAE_V16_SIX_CLASS_HANDOFF.md"
  title: "原独立交接说明归档提交"
---

# 蓝藻分割的 MAE：从二值方案到六类整图训练

## 六类实验为什么要重新训练

二值V1曾在1737张增强测试图上取得路由前景IoU 75.73%、混合模型73.07%，验证集却是77.54%对77.91%。换到v1.6，43张验证原图中有33张参与过旧原图模型E0的训练，沿用编码器会泄露验证来源。

v1.6把水面分为0无水华、1无明显水华、2轻度、3中度、4重度，5为非水面背景，255忽略。Fold 0按日期分成217张训练图、43张验证图，另剔除与验证同日的21张未标图，余919张供分割半监督。暗光、低对比、反光浪纹各三档只改变外观，生成1953张有标训练图和387张验证图。

## 四组分割模型与整图路由

三位专家各学一个场景，混合基线学全部场景，每组800次更新。双头分别判断水面和水面五级，水面概率低于0.5输出背景。未标图由EMA教师在既定水面内挑熵最低的55%像素教学生。按严格水面五级mIoU选教师。DINOv2四组从相同公共骨干和新头起步，DeepLabV3+先在本折原图训800步，从第640步六类E0分出四组。两轮物理批量也不同。

旧中心裁剪使左右各约128像素参与评分却对路由不可见。重训后SigLIP2直接看1024×768整图，按三专家逐图六类mIoU分差学排序。先用极差至少5点的图训头5轮，再全量微调12轮。按三场景各自汇总像素后的得分等权选模，混合成绩则合并387张像素计数重算。

| 六类mIoU | 自动路由 | 混合基线 | 差值 |
|---|---:|---:|---:|
| DINOv2 | 59.64% | 64.01% | −4.37点 |
| DeepLabV3+ | 53.33% | 54.29% | −0.96点 |

DINOv2在129张低对比图中选反光专家86次，它实际只赢31次。DeepLab在129张暗光图中选低对比专家79次，直接用暗光专家可得56.51%，自动选择降至52.03%。两轮专家都有互补能力，路由未充分利用。验证仅覆盖3日，33张来自同一天，且同折用于选模，尚缺独立日期测试。

延伸阅读　[蓝藻分割研究主入口](/semantic/entities/projects/cyanobacteria/segmentation.md)

[《蓝藻分割的 MAE：从二值方案到六类整图训练》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/cyanobacteria/mae-v16-six-class-handoff.md)
