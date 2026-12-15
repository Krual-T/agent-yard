---
type: Experiment Record
title: 156张五级分割的SORD与EMD加Dice损失对照
description: 同快照、初值、batch32和40轮；训练集整图mIoU为CE73.7591%、SORD74.0749%、EMD73.0980%，SORD的Macro-MAE最低
tags: [cyanobacteria, segmentation, ordinal-regression, loss]
status: stable
generated:
  by: agent:jarvis
  at: "2026-12-15T19:54:51+08:00"
sources:
  - resource: conversation://codex/01a20cc0-1ad5-7282-93ee-c6a9e8c841e7
    author: human:tang-shaokun
    title: 要求测试SORD（KL/CE）加Multi-class Dice和EMD加Dice两组损失
  - resource: command://ssh/hhu-lab-a100-zhoujunyu/2026-11-24-segmentation-sord-emd
    author: agent:jarvis
    title: 两组40轮训练、三组统一整图评估及快照、初值、名单、类别权重与基线混淆矩阵核对
  - resource: /semantic/entities/projects/cyanobacteria/experiments/deeplab-v13-20261124.md
  - resource: https://rauldiaz.github.io/pdfs/sord_cvpr_2019.pdf
    title: Soft Labels for Ordinal Regression，CVPR2019
  - resource: https://arxiv.org/abs/1611.05916
    title: Squared Earth Mover's Distance-based Loss for Training Deep Neural Networks
---

# 156张五级分割的SORD与EMD加Dice损失对照

2026年11月24日，本人要求测试两组损失。沿用[当天CE＋Dice基线](/semantic/entities/projects/cyanobacteria/experiments/deeplab-v13-20261124.md)的冻结156张可信人标：仅qirz与孔星宇，排除杜星宇。冻结时间为16:56:09，在线后续修改不纳入这次比较。三组的训练名单内容逐字节一致，初始权重、采样、类别权重与训练协议一致。

本轮统一有序中位数解码的训练集整图mIoU：SORD为74.0749%，CE为73.7591%，EMD为73.0980%。与 CE 相比，SORD 的 Macro-MAE 更低，3、4级 IoU 更高；0、1级IoU降低，RPS升高，详见下表。156张全部用于训练，验证和测试清单为空；结果反映本次配方的训练拟合。

## 损失与共同条件

- **SORD（KL）＋0.5 Multi-class Dice**：软目标`q_y(k) ∝ exp(-(k-y)^2/T)`，平方等级距离、温度`T=1`；逐像素计算`KL(q_y || p)`。按真实类别的标量权重加权，再除以这些权重的总和，保持软目标分布。软标签CE与KL相差固定目标熵，定向测试核对加权梯度一致。[SORD原文公式1](https://rauldiaz.github.io/pdfs/sord_cvpr_2019.pdf)
- **EMD²＋0.5 Dice**：复用已有平方CDF实现，逐水面像素计算四个有效阈值的CDF平方差之和，随后用相同类别权重求均值；不取平方根，不除以阈值数。主项系数1，另加Dice；此前的`cdf`配方仍保留CE＋Dice＋CDF正则。[Hou等公式10](https://arxiv.org/pdf/1611.05916)
- **Dice共同定义**：五类Softmax对硬标签one-hot；忽略无效像素，按批中有真实支持的类别平均，系数0.5。水面0—4参与训练，背景5映射255忽略。

共同网络为SMP DeepLabV3+／MiT-B3，全网络微调；同一ImageNet初值，seed42、batch32，固定40轮末轮`last.ckpt`，早停与验证关闭。导出1024×768、裁剪512，每图每轮一次裁剪，翻转与90度旋转，50%等级中心采样。AdamW head学习率5e-4、encoder实际2e-5，warmup一轮后余弦调度。类别权重为训练集像素逆平方根并裁剪，与基线完全一致。

代码在R740独立工作树实现，`86bb6e0b0a256d6ccb388f36d39e2e36cf3e620c`已合入本地main；训练用该提交的A100独立源码快照。A100 GPU1、torch2.5.1+cu121、SMP0.5.0、Lightning2.5.6、16-mixed、deterministic=warn。SORD从21:14:25到21:19:41，约5分16秒；EMD从21:20:08到21:25:30，约5分22秒。CUDA包含非确定核，不宣称逐位重放训练。

## 156张整图训练集结果

逐张完整图像推理，关闭随机增强；只统计真实0—4级水面，忽略背景5与255，未叠加上游水域裁剪。共107,843,045个有效像素，三组逐类真实像素相同。汇总5×5像素混淆矩阵后计算指标，主表统一用有序中位数。CE基线从原末轮检查点重新评估，其混淆矩阵与此前正式权重评估完全一致。

| 损失 | mIoU↑ | Macro-Dice↑ | Macro-MAE↓ | 跨至少两级错误率↓ | RPS↓ |
| --- | ---: | ---: | ---: | ---: | ---: |
| CE＋0.5 Dice | 73.7591% | 84.5773% | 0.165554 | 1.9198% | 0.025604 |
| SORD（KL）＋0.5 Dice | 74.0749% | 84.8599% | 0.150131 | 1.0081% | 0.034579 |
| EMD²＋0.5 Dice | 73.0980% | 84.1716% | 0.164118 | 1.8625% | 0.027990 |

RPS为四个CDF阈值平方差的均值，按有效水面像素无权重汇总。SORD的软目标会保留相邻等级概率；按真实one-hot评分的RPS在本轮高于基线。该结果与其硬判级指标分别解释。

| 真实等级 | CE＋Dice IoU | SORD＋Dice IoU | EMD²＋Dice IoU |
| --- | ---: | ---: | ---: |
| 0级 | 83.4445% | 82.5911% | 83.2789% |
| 1级 | 81.5645% | 79.3197% | 79.5817% |
| 2级 | 77.4662% | 78.5310% | 75.7108% |
| 3级 | 60.2227% | 61.0854% | 59.9021% |
| 4级 | 66.0976% | 68.8472% | 67.0163% |

相对CE，SORD的mIoU增加0.3158个百分点，4级IoU增加2.7495个百分点，Macro-MAE降低约9.32%。EMD的mIoU降低0.6612个百分点。建议下一轮优先用独立留出数据验证SORD，再判断泛化收益。

同次保存MAP解码对照：CE／SORD／EMD的mIoU分别为73.7598%／74.3502%／72.9530%，Macro-MAE分别为0.164754／0.142087／0.164358。两种解码各自比较，未按每个方法的有利分数拼接主表。

## 核验与产物

20项损失定向检查通过，覆盖KL／CE梯度、硬标签Dice、EMD主项替换、背景梯度与极端半精度数值；完整CPU门禁199项通过，6项GPU回归按项目约定排除。两组正式A100训练各40轮，所有轮次训练loss有限。21:30:32核对相同初始化、相同有序名单、类别权重、真实像素数及原基线混淆矩阵，完成状态为success。

A100运行根为`/home/zhoujunyu/tsk-segmentation-sord-emd-20261124/`：`full-sord/`、`full-emd/`含检查点、配置与CSV；`evaluation-<method>/`含逐图结果、有序中位数预测和可加载的`deeplab-water.pt`；CE基线的同口径复评在`evaluation-ce_dice/`。`comparison.json`为最终汇总，`completion.json`为条件核对，`summary.csv`便于比较。`run.sh`保留训练命令，`evaluate-training.py`保留公共评估，`assemble-comparison.py`保留最终汇总与条件断言。

R740运行根为`/data1/tsk/cyanobacteria_mae/segmentation-sord-emd-20261124/`，保存源码bundle、上述脚本、CPU检查日志及同步的汇总、核验和`training-records.tar.gz`。图像、权重、逐图预测与运行清单保存在Git外。本次完成损失对照，正式v1.3继续使用当天已发布的CE＋Dice初稿。
