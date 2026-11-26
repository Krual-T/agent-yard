---
type: Experiment Record
title: v1.5 Fold0冲分：DINOv2与区域KL合并训练
description: 本人指定batch32，18:27启动独立后处理与DINOv2加区域KL实验流程；训练217张、验证43张，预算800次成功更新，目标80%mIoU
status: draft
tags: [cyanobacteria, segmentation, dinov2, regional-loss, slic]
generated:
  by: agent:jarvis
  at: '2026-11-26T18:27:04+08:00'
sources:
  - resource: conversation://codex/01a21320-3b7a-7d20-80c9-1be3d29ee888
    author: human:tang-shaokun
    title: 独立使用推理后处理，DINOv2与区域损失合并训练，代码检查后先确认配置，重心放在提点并争取80mIoU
  - resource: command://ssh/hhu-lab-3090-tsk/2026-11-26-segmentation-regional-v15
    author: agent:jarvis
    title: 源码925fce4、冻结日期划分、255项CPU检查及整图batch8/16/32合成容量测量
  - resource: cyanobacteria-v14-fold0-fast800.md
  - resource: ../../../../investigations/2026/11/26/cyanobacteria-segmentation-v15.md
---

# v1.5 Fold0冲分：DINOv2与区域KL合并训练准备

本人要求优先提高mIoU、争取80%。本轮只安排两项实验：已有权重的独立推理后处理，以及DINOv2加区域分布KL的合并训练。本人查看配置并询问EMA后，指定batch32；其余展示配置沿用。18:27总控PID3514963已启动，首先导出旧模型概率图，随后并行进行CPU后处理和GPU合并训练。后续再做消融对照，80%是目标。

## 两项实验

独立后处理固定[原Fold0](cyanobacteria-v14-fold0-fast800.md)360步Student及43张v1.4冻结验证标签，已有四向翻转TTA mIoU为52.857231%。导出四向概率均值后，比较直接解码、5×5概率均值、SLIC 300块、SLIC 600块，compactness为10。后处理读取整张原图和模型概率，人工标签只参与评分；汇总五级混淆矩阵、逐级IoU/Precision/Recall、mIoU、小连通块数及耗时。

合并训练使用[已发布v1.5](../../../../investigations/2026/11/26/cyanobacteria-segmentation-v15.md)的260张冻结人标，沿用原Fold0的三个验证日期，训练217张、验证43张。新旧验证图ID相同；v1.5中的#274标签已修订，因此两项实验分别按各自标签版本报告成绩。

| 参数 | 实际执行配置 |
| --- | --- |
| 验证日期 | 20250416、20250420、20250824，整日期排除出训练 |
| 输入 | 整图1024×768，右/下补边到1036×770，输出还原，无裁剪 |
| 网络 | 官方预训练DINOv2 ViT-B/14全部解冻；第3/6/9/12层特征，128通道四尺度卷积解码头 |
| 损失 | SORD＋0.5×逐图present-class Dice＋0.2×区域分布KL |
| 区域KL | 16×16块，真值one-hot与预测概率按有效水面分别求分布，KL(GT‖预测)；排除背景5、忽略255和空块 |
| 类权重 | 训练计数逆平方根权重再开平方、最大3；实际约[0.914,0.897,0.904,1.047,1.204] |
| batch和预算 | 物理32、累积1、有效32；800次成功优化器更新，每40次验证，AMP跳步不消耗预算；计划人标曝光25,600次 |
| 优化器 | AdamW，骨干实际2e-5、头部5e-4、weight decay=0.01；预热20步，余弦衰减到800步为0 |
| 增强 | 整图水平/垂直翻转，当前组合关闭ColorJitter、Blur及CutMix |
| EMA和推理 | EMA=0.99，Student/Teacher均计算原始与四向翻转TTA |
| 选模 | 四路各自保存best，按验证mIoU最高者交付；保留完整last.ckpt，完整执行800步 |
| 设备和种子 | R740 RTX3090 GPU1，混合精度、梯度检查点，seed=42 |

逐图Dice是本轮明确的配方变化，用来固定每张图的类别平均口径。骨干使用LayerNorm，解码头使用GroupNorm。区域KL监督局部类别占比；区域连续性与小块保留效果需要实际评估。

## 已完成检查

代码实现提交为`925fce4fdd442aa9285e5d1828c9da3d9359259e`，batch32配置提交及实际运行来源为`da3024acdec488e6aa6e12349c0fc894607aa507`，两者均已快进集成至R740项目main；主工作区18份无关Luna修改逐字节保持。任务工作树保留供当前实验使用：`/home/tsk/projects/worktrees/cyanobacteria_mae/segmentation-regional-v15-20261126`，分支`user/tangshaokun/segmentation-regional-v15`。

CPU门禁255项通过、2项因训练环境没有scikit-image跳过、6项GPU测试未选中；现有图像处理环境另跑5项全部通过，包含上述两项SLIC。Ruff与差异检查通过。检查覆盖补边及梯度、区域分布/边缘/忽略像素、逐图Dice、完整训练入口、中断续训、成功步数完成边界、四份最佳权重重载及后处理合成端到端评分。已补充防护：不足配置预算不得记为成功；完成预算的检查点在恢复前拒绝继续更新。

官方DINOv2权重及旧Student权重均严格加载成功。容量测量仅使用合成1024×768张量，包含全部骨干反向传播、解码头、损失、AdamW状态及EMA副本；每组4次更新尝试，后三次计时：

| 物理batch | 峰值分配GiB | 峰值缓存GiB | 张/秒 | 单步秒 |
| --- | --- | --- | --- | --- |
| 8 | 5.78 | 6.43 | 9.06 | 0.883 |
| 16 | 10.07 | 11.18 | 9.26 | 1.728 |
| 32 | 18.63 | 20.94 | 9.22 | 3.472 |

本人指定使用32，物理和有效batch均由16改为32，累积保持1；学习率和800步预算保持原值，计划人标曝光由12,800增至25,600次。两者短测吞吐接近，同样800步时32的训练计算时间约翻倍；大batch的实际准确率收益按本轮日期隔离验证结果判断。配置修改后，训练计数、续训及权重保存相关18项CPU测试再次通过。

## 运行材料与接续

R740材料目录：`/data1/tsk/cyanobacteria_mae/segmentation-regional-v15-20261126`。`approved-config.yaml`为实际batch32配置，`plan.json`为冻结划分，`experiment-preparation.json`记录本人配置回复、来源提交和已启动状态。`run-state.json`、`pipeline.log`保存总控进程、任务PID及退出状态，各子任务分别写日志；`cpu-gate.log`、`batch32-config-tests.log`和`capacity-b*.log`保存检查证据。原`proposed-config.yaml`保留最初batch16提案；`experiment-config.md`已追加本人指定batch32的更新。

合并训练通过现有`cyanobacteria_mae.train`入口执行，输出在`dinov2-regional-fold0/`；后处理概率与评分分别在`postprocessing-probabilities/`和`postprocessing-results/`。读取状态时结合真实进程、`run-state.json`与训练`run_manifest.json`，保留每40步的四路验证结果及最佳权重，最终核实800次成功更新。
