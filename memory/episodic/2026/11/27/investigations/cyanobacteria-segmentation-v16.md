---
type: Investigation Record
title: 分割v1.6标注快照与固定双头权重重评分
description: 冻结260张人标，46张实际改级含队列外12张；原尺寸完整保留，双头200步权重在43张新标签上六类mIoU65.33%
status: stable
tags: [cyanobacteria, segmentation, annotation, snapshot, evaluation]
generated:
  by: agent:jarvis
  at: "2026-12-15T20:14:31+08:00"
sources:
  - resource: conversation://codex/01a21320-3b7a-7d20-80c9-1be3d29ee888
    author: human:tang-shaokun
    title: 要求导出最新重标为1.6，补充队列外也有修改，核对实际尺寸并用双头测试六类mIoU
  - resource: command://ssh/hhu-lab-3090-tsk/2026-11-27-segmentation-v16
    author: agent:jarvis
    title: 在线SQLite一致性备份、全260张语义差异、1200张实际尺寸、原尺寸及训练格式导出和逐文件校验
  - resource: command://ssh/hhu-lab-3090-tsk/2026-11-27-segmentation-v16-dual-reeval
    author: agent:jarvis
    title: 固定双头Student200步，43张新旧标签同预测重评分，旧混淆矩阵完全复现及独立NumPy核验
  - resource: /episodic/2026/11/26/investigations/cyanobacteria-segmentation-v15.md
  - resource: /semantic/entities/projects/cyanobacteria/annotation/workspace.md
  - resource: /episodic/2026/11/27/experiments/cyanobacteria-v15-foreground-ssl.md
---

# 分割v1.6标注快照与固定双头权重重评分

11月27日15:26:44（北京时间）从在线v1.5冻结 **v1.6快照，260张已完成人标、940张待标、待重标0张**。15:37:28完成导出，15:39:59完成追加核验。快照版本独立命名为v1.6，线上继续在v1.5编辑；本次未发布新的在线版本。

本人补充待重标队列之外也改了图片，因此逐张比较全部260份标注与11月26日v1.5发布快照，而非按队列名单筛选。最终采用的260张图片ID完全相同；每图保留最新原始分区、等级、修订号及保存来源。

## 实际改动与保存来源

| 核对项 | 结果 |
|---|---:|
| 有新人工保存事件 | 47张 |
| 原始掩码或区域记录有变化 | 47张 |
| 像素等级实际改变 | **46张** |
| 原43张待重标图内实际改变 | 34张 |
| 队列外实际改变 | **12张** |
| 修订号或状态等发生更新的总范围 | 55张有行更新，其中8张仅状态更新 |
| 原尺寸等级变化像素 | 102,186,609 |
| 1024×768派生掩码等级变化像素 | 6,590,860 |

#38有重新保存，语义等级像素不变。原43张待重标图全部恢复complete，其中35张有新保存、34张实际改级；其余9张的等级像素保持不变。

队列外12张为 **#303、#330、#351、#352、#356、#358、#359、#373、#602、#608、#614、#907**。46张实际修改按采集日期分为20250420的5张、20250824的29张、20250826的8张、20250904的3张、20250915的1张；20250416的4张等级像素未改变。

实际保存者按最后save或import来源核对：qirz130张、kongxingyu23张、tangshaokun107张，杜实际保存来源为0。任务归属单独保留，不能代替作者身份。更早v1.2／v1.3／v1.4没有晚于v1.5冻结的新保存，本次直接接续v1.5，无需从旧库补回数据。

最新人工保存为15:19:27，最后状态更新为15:19:28；最终核验时在线260张的修订号、状态和时间仍与冻结来源一致。

## 原始尺寸和训练派生尺寸

逐文件打开全库1,200张原图读取实际尺寸，与catalog全部一致，读取错误0张。

| 原图尺寸（宽×高） | 全库原图 | v1.6已标注图片 | 每张像素数 |
|---|---:|---:|---:|
| 4032×3024 | 1,180 | 246 | 12,192,768 |
| 4000×3000 | 20 | 14 | 12,000,000 |
| 合计 | 1,200 | 260 | — |

两种原尺寸均为4∶3，每边相差0.8%，像素数相差约1.61%。v1.6主快照保留原尺寸分区数据库及260张原尺寸语义PNG；水面0—4级、背景5、忽略255的含义不变，本批忽略像素为0。

`dataset/`沿用既有训练导出器生成260对1024×768图像和掩码：RGB双线性缩放、标签最近邻缩放、无裁剪。260张导出掩码与原尺寸标签的最近邻结果逐像素一致。额外2048×1536导出曾由Jarvis提出，用户追问用途后取消，实际未运行；后续训练输入尺寸另行选择。

## 固定双头权重的六类mIoU

用户要求导出后用双头测试六类mIoU。采用原800步训练保存的 **双头Student最佳第200步**，不进行新训练；该权重在v1.5上预先选定，未按v1.6重新挑选权重。

评估仍为Fold0同一43张验证图，日期20250416／20250420／20250824，样本数4／6／33。整图1024×768，右／下补至1036×770再还原，16-mixed；推理batch1沿用原验证流程，GPU为R740的RTX3090 GPU1。四向翻转TTA对还原后的联合概率求均值；水面概率≥0.5时取五级argmax，其余预测背景5。

**六类mIoU由全43张的6×6像素混淆矩阵计算，平均0—4级和背景5的IoU，忽略255。** 同一组模型预测分别对照新旧标签，43张输入RGB文件哈希逐一相同。

| 评分标签 | 解码 | 六类mIoU（含背景） | 完整图五级mIoU | 水面内等级mIoU |
|---|---|---:|---:|---:|
| v1.5 | 原图 | 57.94% | 50.85% | 51.29% |
| v1.6 | 原图 | **63.24%** | 57.15% | 57.64% |
| v1.5 | 四向TTA | 60.54% | 53.97% | 54.44% |
| v1.6 | 四向TTA | **65.33%** | 59.66% | 60.19% |

TTA六类mIoU增加 **4.80个百分点**。模型权重固定，分数变化来自评分标签更新；本次人工复核曾查看此前模型预测，结果用于这轮标签与模型诊断，后续泛化仍按独立日期评价。

| 等级 | v1.5 TTA IoU | v1.6 TTA IoU | v1.6 Precision | v1.6 Recall |
|---|---:|---:|---:|---:|
| 0 | 61.03% | 56.18% | 62.04% | 85.60% |
| 1 | 70.84% | 74.32% | 94.36% | 77.77% |
| 2 | 65.37% | 69.08% | 80.57% | 82.89% |
| 3 | 24.86% | **47.87%** | **60.48%** | 69.66% |
| 4 | 47.75% | 50.85% | 74.27% | 61.72% |
| 背景5 | 93.38% | 93.71% | 97.19% | 96.32% |

3级Precision原为27.49%，本次为60.48%。复评耗时14.34秒；旧标签的原图和TTA混淆矩阵均与原训练第200步记录完全相同。另从保存的86张预测PNG独立用NumPy重算新标签混淆矩阵，两种解码的六类mIoU均逐值一致。

实际训练配置、Loss公式、模型／训练／数据准备／评测代码，以及新旧标签的原始、行归一化、列归一化六类混淆矩阵，汇总在[双头训练与评测完整文档](/episodic/2026/11/27/experiments/cyanobacteria-dual-head-config-code.md)。

## 产物与核验入口

R740快照根：`/data1/tsk/cyanobacteria_mae/segmentation-v16-20261127/snapshot-20261127T072644/`。

- `summary.json`、`selection.json`、`annotations.csv`、`annotation-changes.json`：冻结条件、全260张作者与逐图语义差异。
- `sources/v1.5/review.sqlite3`：在线库一致性备份；`source-dataset/annotations/v1.6/review.sqlite3`：仅调整快照版本元数据的副本，逐图原始行完全一致。
- `native-masks/`：260张原尺寸语义标签；`dataset/dataset.json`、`dataset/images/`、`dataset/masks/`：260对1024×768派生数据。原生RGB仍引用不可变原图目录，训练JPG为独立导出。
- `reference_model_predictions/`：保留此前DINOv2第240步的43张模型原始预测、当时v1.5标签对比图和来源；原始预测文件哈希逐一核对一致。
- `image-dimensions-audit.json`、`checksums.sha256.json`：1,200张实际尺寸及925份快照文件哈希；运行根另有`final-verification.json`。

双头复评根：`/data1/tsk/cyanobacteria_mae/segmentation-v16-dual-reeval-20261127/`，包含`protocol.json`、`results.json`、`report.md`、`verification.json`、`per-image.json`、`evaluate.py`、`evaluate.log`及`predictions/{raw,tta}/`各43张六类预测。

权重：`/data1/tsk/cyanobacteria_mae/segmentation-foreground-ssl-800-v15-20261127/dual/best_student_fold0.pth`，SHA256为`7a217f09ff42a9b92960492d68d096fe041105ab67b23bda9cba130f27ebd3cd`。复评复用源码提交`53f163ba801845b7c0455995ccee4ba8cca47e65`的模型、数据读取和指标函数，严格加载全部203组模型状态；未修改既有训练权重、旧标签快照或在线标注服务。
