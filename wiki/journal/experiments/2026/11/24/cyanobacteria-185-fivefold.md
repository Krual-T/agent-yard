---
type: Experiment Record
title: 185张五级分割的日期分组五折测试
description: 三组loss共15次训练，整日期外层测试与内部验证隔离，报告折均值及每图一次的汇总指标
status: draft
tags: [cyanobacteria, segmentation, cross-validation, ordinal-regression]
sources:
  - resource: conversation://codex/01a20cc0-1ad5-7282-93ee-c6a9e8c841e7
    author: human:tang-shaokun
    title: 询问有序多级分割mIoU后要求也试五折测试
  - resource: cyanobacteria-185-losses-validation.md
  - resource: https://scikit-learn.org/stable/modules/cross_validation.html#cross-validation-iterators-for-grouped-data
  - resource: command://ssh/hhu-lab-3090-tsk/2026-11-24-segmentation-fivefold
    author: agent:jarvis
    title: 固定整日期五折及内部验证，新增测试日期隔离与CPU门禁
  - resource: command://ssh/hhu-lab-a100-zhoujunyu/2026-11-24-segmentation-fivefold
    author: agent:jarvis
    title: 同一185张冻结人标与ImageNet初始化的15次训练和外层测试
---

# 185张五级分割的日期分组五折测试

11月24日本人在讨论38.7882%mIoU与论文参照时，要求“我们也试试五折测试”。沿用[185张可信人标快照](cyanobacteria-185-losses-validation.md)：原归属qirz84张、孔星宇101张，排除杜星宇；不重新读取之后的在线标签。三组继续比较CE＋0.5 Dice、SORD(KL)＋0.5 Dice、EMD²＋0.5 Dice。

## 冻结划分

外层将16个采集日期整体分到五折，按日期图片数从大到小依次放入当前图片最少的折，日期与折号处理并列；在启动任何本轮模型之前冻结名单。每张图恰好做一次外层测试。每折其余日期再留约20%图片用于内部验证：枚举完整日期子集，先取最接近目标图片数、再最小化逐等级验证像素份额偏差、最后按日期处理并列。训练、内部验证与外层测试的日期和图片均无交叉，各部分五级均有真实支持。

| 折 | 训练图 | 内部验证图 | 外层测试图 | 测试日期 |
| --- | ---: | ---: | ---: | --- |
| 1 | 117 | 29 | 39 | 20250417、20250826、20250915 |
| 2 | 118 | 30 | 37 | 20250514、20250824、20250904 |
| 3 | 119 | 30 | 36 | 20250416、20250428、20250619、20250811 |
| 4 | 118 | 30 | 37 | 20250423、20250425、20250617 |
| 5 | 119 | 30 | 36 | 20250408、20250420、20250507 |

内部验证仅选最佳轮次，外层测试在训练结束后对所选权重评分；未将内部验证重新并入训练。来源修订号、逐图等级像素、日期与全部名单保存于`folds.json`，启动时逐字段核对当前导出与冻结计划。类别权重只由当前折训练像素计算。

## 共同配方与评分

DeepLabV3+／MiT-B3，原ImageNet初始化，全网微调；batch32、seed42、crop512、每图每轮一次裁剪、50%按图内已有等级引导，其余几何增强、AdamW学习率与前次一致。三组各40轮、关闭早停，按内部验证整图MAP五级mIoU选best；背景5／255忽略，0级正常训练。测试使用1024×768整图、CPU float32归一化和16-mixed推理，不叠加上游ROI。

主结果固定MAP，补充统一有序中位数。报告Macro-MAE、Cumulative mIoU、QWK、SMR、mIoU、3级Recall、4级Recall：分别列五折值及折均值／样本标准差，再累加185张各一次的外层测试像素混淆矩阵计算汇总值；两种聚合分别记录。逐图／逐日期混淆、各级Precision、Recall、IoU及预测均保留。

## 实现、运行与产物

R740源码`5f588ce62e198b4aa8789d1d11f4b98bcd3bc848`已交付本地main。复用原Lightning／Hydra训练、损失和指标实现，只新增整日期计划、明确的测试日期隔离与运行汇总入口。13项定向检查通过，完整CPU门禁209项通过、6项GPU检查按项目规则排除；Ruff与差异检查通过。

R740运行根：`/data1/tsk/cyanobacteria_mae/segmentation-185-fivefold-20261124/`。A100运行根：`/home/zhoujunyu/tsk-segmentation-185-fivefold-20261124/`，使用独立干净源码快照与上一轮冻结导出，物理GPU1顺序执行15次训练；逐折目录为`fold-N/<method>/fit`与`test`，完成后自动生成`comparison.json`与`summary.csv`。

首次启动期间同卡其他任务新增显存占用，第一组在首轮触发CUDA OOM；失败现场保存在A100运行根`startup-oom/`，随后从同一初值和名单重新启动，batch32保留。当前训练与测试尚在进行，结果待实际完成后补入。
