---
type: Experiment
title: v1.6固定过曝配方的ConvNeXt-Base与Swin-Base对照
description: 固定DINOv2 B的400步配方；ConvNeXt已完成，最佳严格五级48.71%、六类55.97%，Swin于22时55分接续训练
status: draft
tags: [cyanobacteria, segmentation, architecture-comparison, fold0]
generated:
  by: agent:jarvis
sources:
  - resource: ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/segmentation-v16-convnext-swin-base-glint-20261130/pipeline.json
    title: 两架构串行训练与独立重载复评队列
  - resource: ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/segmentation-v16-convnext-swin-base-glint-20261130/preflight/
    title: 配置等价、日期隔离、参数与10步GPU试跑
  - resource: ../27/cyanobacteria-v16-fold0-solar-glint.md
    title: 固定沿用的DINOv2过曝B组训练配方
---

# v1.6固定过曝配方的ConvNeXt-Base与Swin-Base对照

本人要求保持此前最高版本的训练方法，新增ConvNeXt-Base和Swin-Base。比较对象采用最高**单模型**DINOv2 B：第200步Teacher、四向翻转，43张原图严格五级mIoU60.61%、六类66.15%；三专家路由和异构融合另有自己的评价范围。

2026年11月30日22:25:55，R740 GPU0启动串行队列。ConvNeXt-Base于22:54完成400次成功更新，随后四份最佳权重重载复评通过；Swin-Base于22:55接续正式训练。

## 已完成成绩

| 模型 | 最佳版本／步数 | 严格五级mIoU | 六类mIoU | 相对DINO五级 | 8月24日五级 | 同版本末步五级 |
|---|---|---:|---:|---:|---:|---:|
| DINOv2 B参考 | Teacher TTA／200 | 60.61% | 66.15% | — | 36.07% | 57.49% |
| ConvNeXt-Base | Student TTA／200 | 48.71% | 55.97% | −11.89点 | 28.98% | 41.46% |
| Swin-Base | 训练中 | — | — | — | — | — |

ConvNeXt正式训练28分22秒，成功更新400、跳步0、实际有标曝光6,400、未标0、冻结参数0，末次实际LR为0。四份权重重新加载后，43张逐图混淆矩阵累加与训练记录逐像素一致；额外用CPU独立重算IoU相同。Student Raw／Teacher TTA／Teacher Raw最佳严格五级依次46.75%（200步）／44.66%（200步）／42.70%（180步）。最佳版本的水面内Macro-MAE0.440，按条件五级头计算，跳过水岸门控。

## 固定条件与模型适配

v1.6 Fold0冻结217张人标训练、43张原图验证，验证日期20250416／20250420／20250824；纯监督，未标图0张，仅Fold0。1024×768整图，无裁剪，实际batch16、累积1；水平／垂直翻转各0.5，水面过曝0.5，Water BCE＋SORD(T1、217张温和权重)＋0.5 Batch Dice。骨干／头峰值LR1e-5／5e-4，AdamW衰减0.01，40步非零起始warmup、400步末端实际LR归零，EMA上限0.97，梯度裁剪0，全部参数参与训练。每20步验证，Student／Teacher和Raw／四向TTA分别按严格端到端水面五级选best。

配置在排除模型结构、权重及输出路径后，与DINOv2 B逐项相同。两种骨干使用各自ImageNet-1k预训练，四层原生空间特征连接同样的128通道投影、逐级融合和水岸／五级双头；DINOv2本身使用其自监督预训练。预训练来源与骨干共同构成本次迁移对照条件。

| 模型 | 可训练参数 | 冻结参数 | 10步试跑时间 | 试跑峰值显存 |
|---|---:|---:|---:|---:|
| ConvNeXt-Base | 88,402,822 | 0 | 46.31秒 | 12.91GiB |
| Swin-Base | 87,579,582 | 0 | 42.10秒 | 10.58GiB |

试跑使用RTX3090、16-mixed、真实16张整图；每步确认全部参数有有限梯度、没有裁剪、NaN或跳步。正式训练从保存的新初值重新开始，试跑不抵扣400步。CPU验证352通过、2跳过、6个GPU用例排除；空间输出、反向传播、权重重载与梯度检查点等价测试通过。旧服务和其他GPU任务继续运行。

## 产物与接续

R740根目录：`/data1/tsk/cyanobacteria_mae/segmentation-v16-convnext-swin-base-glint-20261130/`。进度在`pipeline.json`和`logs/`，每组正式输出在`convnext_base/`、`swin_base/`；完成后生成`complete-results.json`、`report.md`及`debug/noon_compare/`。日期、实际曝光、成功更新和冻结参数由各组`run_manifest.json`核对。

训练代码在`/home/tsk/projects/cyanobacteria_mae/worktrees/convnext-swin-base-20261130`，主题分支`user/tangshaokun/convnext-swin-base-20261130`。已有主目录标注改动和其他工作树保持原样；训练结束、验收和本地集成后回收本任务工作树。
