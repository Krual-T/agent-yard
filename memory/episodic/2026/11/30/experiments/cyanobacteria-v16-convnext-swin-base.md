---
type: Experiment
title: v1.6固定过曝配方的ConvNeXt-Base与Swin-Base对照
description: 两组各400步及八份权重重载完成；Swin严格五级57.44%、ConvNeXt48.71%，均低于DINOv2 B的60.61%
status: stable
tags: [cyanobacteria, segmentation, architecture-comparison, fold0]
generated:
  by: agent:jarvis
  at: "2026-12-15T20:05:28+08:00"
sources:
  - resource: ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/segmentation-v16-convnext-swin-base-glint-20261130/pipeline.json
    title: 两架构串行训练与独立重载复评队列
  - resource: ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/segmentation-v16-convnext-swin-base-glint-20261130/preflight/
    title: 配置等价、日期隔离、参数与10步GPU试跑
  - resource: ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/segmentation-v16-convnext-swin-base-glint-20261130/complete-results.json
    title: 八份最佳权重独立复评、逐图矩阵与日期成绩
  - resource: ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/segmentation-v16-convnext-swin-base-glint-20261130/completion-audit.json
    title: CPU独立IoU复算、日期和曝光核验、代码集成与工作树回收
  - resource: /episodic/2026/11/27/experiments/cyanobacteria-v16-fold0-solar-glint.md
    title: 固定沿用的DINOv2过曝B组训练配方
---

# v1.6固定过曝配方的ConvNeXt-Base与Swin-Base对照

本人要求保持此前最高版本的训练方法，新增ConvNeXt-Base和Swin-Base。以此前得分最高的**单模型** DINOv2 B 为参照：第200步Teacher、四向翻转，43张原图严格五级mIoU60.61%、六类66.15%；三专家路由和异构融合另有自己的评价范围。

2026年11月30日22:25:55至23:35:19，R740 GPU0串行完成两组训练、八份最佳权重重载复评及五张强光图拼图，队列success，用时69分25秒。每组均完成400次成功更新、零跳步、实际有标曝光6,400、未标0、冻结参数0，末次实际LR为0。

## 已完成成绩

| 模型 | 最佳版本／步数 | 严格五级mIoU | 六类mIoU | 相对DINO五级 | 8月24日五级 | 同版本末步五级 |
|---|---|---:|---:|---:|---:|---:|
| DINOv2 B参考 | Teacher TTA／200 | 60.61% | 66.15% | — | 36.07% | 57.49% |
| ConvNeXt-Base | Student TTA／200 | 48.71% | 55.97% | −11.89点 | 28.98% | 41.46% |
| Swin-Base | Student TTA／240 | 57.44% | 63.49% | −3.16点 | 30.46% | 51.94% |

Swin严格五级比ConvNeXt高8.73点，比[此前同配方的YOLO26m-sem](/episodic/2026/11/30/experiments/cyanobacteria-v16-architecture-glint.md)55.11%高2.33点，当前单模型最高仍是DINOv2 B。两组末步均低于各自峰值，本轮按相同400步预算及严格五级选best，没有追加步数或单独调参。8月24日单日Swin30.46%、ConvNeXt28.98%，均低于DINO36.07%。最佳版本的水面内Macro-MAE依次为DINO0.295、Swin0.342、ConvNeXt0.440；该指标按条件五级头计算，跳过水岸门控。

五级分数从全局6×6像素混淆矩阵平均0–4级IoU，水岸互判照常扣分；六类再计入背景5。所有分数采用同一43张原图。TTA为原图、横翻、竖翻和双翻四路概率平均；末步列取入选版本在400步时的分数。

| 模型 | 权重／推理 | 最佳步数 | 严格五级mIoU | 六类mIoU |
|---|---|---:|---:|---:|
| ConvNeXt-Base | Student TTA | 200 | 48.71% | 55.97% |
| ConvNeXt-Base | Teacher TTA | 200 | 44.66% | 52.54% |
| ConvNeXt-Base | Student Raw | 200 | 46.75% | 54.24% |
| ConvNeXt-Base | Teacher Raw | 180 | 42.70% | 50.77% |
| Swin-Base | Student TTA | 240 | 57.44% | 63.49% |
| Swin-Base | Teacher TTA | 240 | 55.93% | 62.17% |
| Swin-Base | Student Raw | 240 | 56.69% | 62.83% |
| Swin-Base | Teacher Raw | 240 | 53.71% | 60.29% |

## 固定条件与模型适配

v1.6 Fold0冻结217张人标训练、43张原图验证，验证日期20250416／20250420／20250824；纯监督，未标图0张，仅Fold0。1024×768整图，无裁剪，实际batch16、累积1；水平／垂直翻转各0.5，水面过曝0.5，Water BCE＋SORD(T1、217张温和权重)＋0.5 Batch Dice。骨干／头峰值LR1e-5／5e-4，AdamW衰减0.01，40步非零起始warmup、400步末端实际LR归零，EMA上限0.97，梯度裁剪0，全部参数参与训练。每20步验证，Student／Teacher和Raw／四向TTA分别按严格端到端水面五级选best。

配置在排除模型结构、权重及输出路径后，与DINOv2 B逐项相同。两种骨干使用各自ImageNet-1k预训练，四层原生空间特征连接同样的128通道投影、逐级融合和水岸／五级双头；DINOv2本身使用其自监督预训练。预训练来源与骨干共同构成本次迁移对照条件。

具体标签为[convnext_base.fb_in1k](https://huggingface.co/timm/convnext_base.fb_in1k)和[swin_base_patch4_window7_224.ms_in1k](https://huggingface.co/timm/swin_base_patch4_window7_224.ms_in1k)。权重在预检时从本地文件严格加载，正式训练和复评均离线运行。

| 模型 | 可训练参数 | 冻结参数 | 10步试跑时间 | 试跑峰值显存 |
|---|---:|---:|---:|---:|
| ConvNeXt-Base | 88,402,822 | 0 | 46.31秒 | 12.91GiB |
| Swin-Base | 87,579,582 | 0 | 42.10秒 | 10.58GiB |

试跑使用RTX3090、16-mixed、真实16张整图；每步确认全部参数有有限梯度、没有裁剪、NaN或跳步。正式训练从保存的新初值重新开始，试跑不抵扣400步。CPU验证352通过、2跳过、6个GPU用例排除；空间输出、反向传播、权重重载与梯度检查点等价测试通过。旧服务和其他GPU任务继续运行。

两组正式训练含每20步验证，ConvNeXt用时28分22秒、峰值显存12.93GiB；Swin用时38分37秒、峰值10.58GiB。八份最佳权重重新加载后，像素计数均与训练验证记录完全一致。CPU独立累加逐图矩阵并重算五级／六类IoU，核对43张逐图真值支持与DINO参考相同、入选分数等于对应全程最大值。训练成功更新、LR末步归零和全量可训练均通过核验。抽看#275拼图，两个新模型均保留空间分割。

## 产物与接续

R740根目录：`/data1/tsk/cyanobacteria_mae/segmentation-v16-convnext-swin-base-glint-20261130/`。

- `complete-results.json`、`report.md`：八个版本的成绩、逐图混淆矩阵、逐类和日期统计。
- `convnext_base/best_student_fold0.pth`、`swin_base/best_student_fold0.pth`：各组最佳权重；其余Student／Teacher、Raw／TTA权重和续训检查点全部保留。
- `debug/noon_compare/`：265、275、282、284、287五张原图／真值／ConvNeXt／Swin四联图。
- `completion-audit.json`、`execution-plan.json`、`preflight/`及两份resolved配置：配置、资产来源、验证与回收回执；每组实际训练记录在`run_manifest.json`和`validation.jsonl`。

代码已集成R740 `/home/tsk/projects/cyanobacteria_mae` 的本地main，包含两个骨干配置、PyramidForegroundNet及现有架构队列的可选子集执行。主题分支`user/tangshaokun/convnext-swin-base-20261130`保留；训练、复评完成且无进程占用后，本任务工作树已移除。主目录既有19个修改／未追踪文件的内容逐一核对未变，其他工作树和进程保持原样。
