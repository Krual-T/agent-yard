---
type: Experiment
title: 六类MAE冻结预测的Macro-MAE与QWK复算
description: 仅CPU复算：DeepLab同名专才混合MAE／QWK改善0.0108／0.0122，DINO同名专才两项下降；Oracle按单图MAE重选
status: stable
tags: [cyanobacteria, segmentation, mae, ordinal-metrics]
generated:
  by: agent:jarvis
sources:
  - resource: ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/segmentation-mae-ordinal-audit-20261130/results.json
    title: 两套430张矩阵、全局有序指标、单图Oracle与数据交叉核验
  - resource: /episodic/2026/11/30/experiments/cyanobacteria-deeplab-pseudo-v2-upper-bound.md
    title: 11月30日DeepLab修正SORD伪标v2终审
  - resource: /episodic/2026/11/28/experiments/cyanobacteria-v16-mae-scene-ssl.md
    title: 11月28日DINOv2三专家与混合基线
  - resource: /episodic/2026/11/28/experiments/cyanobacteria-v16-mae-router.md
    title: DINOv2专家矩阵的第二份冻结副本
---

# 六类MAE冻结预测的Macro-MAE与QWK复算

2026年11月30日，仅读取R740既有逐图6×6像素混淆矩阵；未加载图像或权重，未执行分割推理、训练或GPU运算，原有架构对照队列保持运行。

DeepLabV3+ 在混合 387 张上，同名专才使 Macro-MAE 降低 0.0108、QWK 提高 0.0122，Oracle 分别改善 0.0294 / 0.0201，领先幅度仍小。
DINOv2 同名专才使 Macro-MAE 增加 0.0125、QWK 下降 0.0121，Oracle 才分别改善 0.0226 / 0.0066，有序指标没有显示出专才系统的稳定优势。

**表 1｜DeepLabV3+ 终审版有序指标**

| 验证集 | Pooled-680 | 已知场景专才 | 专才减基线 | Oracle | Oracle 减基线 |
|---|---|---|---|---|---|
| 混合 387 | 0.4726 / 0.7855 | 0.4618 / 0.7977 | -0.0108 / +0.0122 | 0.4432 / 0.8056 | -0.0294 / +0.0201 |
| 暗光 129 | 0.5266 / 0.7631 | 0.4803 / 0.7849 | -0.0463 / +0.0218 | 0.4721 / 0.7909 | -0.0545 / +0.0278 |
| 低对比 129 | 0.4640 / 0.7816 | 0.4715 / 0.7925 | +0.0074 / +0.0109 | 0.4409 / 0.8020 | -0.0231 / +0.0204 |
| 反光 129 | 0.4273 / 0.8080 | 0.4337 / 0.8146 | +0.0063 / +0.0065 | 0.4167 / 0.8222 | -0.0106 / +0.0142 |
| 原图 43 | 0.4177 / 0.8104 | — | — | 0.4110 / 0.8227 | -0.0066 / +0.0124 |

G0 参考（混合／暗光／低对比／反光／原图）：0.4586 / 0.7962；0.4760 / 0.7905；0.4597 / 0.7914；0.4402 / 0.8057；0.4296 / 0.8050。

**表 2｜DINOv2 MAE 版有序指标**

| 验证集 | 混合基线 | 已知场景专才 | 专才减基线 | Oracle | Oracle 减基线 |
|---|---|---|---|---|---|
| 混合 387 | 0.3511 / 0.8335 | 0.3636 / 0.8214 | +0.0125 / -0.0121 | 0.3285 / 0.8401 | -0.0226 / +0.0066 |
| 暗光 129 | 0.3480 / 0.8312 | 0.3590 / 0.8262 | +0.0110 / -0.0050 | 0.3354 / 0.8410 | -0.0126 / +0.0098 |
| 低对比 129 | 0.3591 / 0.8332 | 0.3857 / 0.8057 | +0.0265 / -0.0275 | 0.3411 / 0.8299 | -0.0180 / -0.0033 |
| 反光 129 | 0.3461 / 0.8361 | 0.3461 / 0.8324 | +0.0000 / -0.0037 | 0.3089 / 0.8490 | -0.0372 / +0.0129 |
| 原图 43 | 0.3471 / 0.8439 | — | — | 0.2960 / 0.8630 | -0.0510 / +0.0192 |

表注：每格为 Macro-MAE / QWK（非百分数）；差值均为方案减基线，MAE 负值、QWK 正值表示改善。仅计真值 0–4，漏判背景在 MAE 中计 4；QWK 采用背景最大代价扩展，对任意真值水面等级漏判背景均计二次代价 16，并保留背景预测列计算随机一致性期望。Oracle 逐图按真值实际出现等级的 Macro-MAE 最小值选专家，再合并矩阵计算全局指标；它按 MAE 选择，DINOv2 低对比的 QWK 仍下降 0.0033。原图无生成场景，同名专才不适用。全部复用既有单次推理矩阵，CPU 补算。

## 数据对齐与复现

DeepLab使用`segmentation-pseudo-v2-deeplab-upper-bound-20261130`下G0、pooled及三场景目录的`pixels.json`，顺序由`complete-results.json`的430条rows确定。DINO使用`segmentation-v16-mae-scenes-ssl-800-20261128`四组`comparison.json`的逐图raw矩阵，并与`segmentation-v16-mae-router-20261128/matrix/validation.jsonl`和`original.jsonl`的三位专家矩阵逐项核对。DINO三位专家的入选步数为暗光280、低对比240、反光360，混合基线360；全部沿用当时冻结版本。

两套数据按来源ID、场景、强度逐一对齐：同43张原图、三个验证日期20250416／20250420／20250824，每张原图对应9张场景变体及1张原图，零重复或缺失；所有模型逐图GT六类像素计数完全一致。DeepLab的G0／Pooled／同名专才五组全局mIoU与旧报告精确一致；DINO混合基线五组全局矩阵与旧汇总逐项一致，三专家430张矩阵与第二份副本逐项一致。两套混合基线六类mIoU分别复现55.99%和64.01%。

质量分用于逐图Oracle：仅平均该图真值出现的水面等级，精确并列固定按暗光、低对比、反光顺序选择。正式成绩先累加所选专家的整幅矩阵，再计算各真值等级的像素平均误差并等权平均，五个汇总组均包含全部五个水面等级；不对单图成绩直接取均值。

运行根：R740 `/data1/tsk/cyanobacteria_mae/segmentation-mae-ordinal-audit-20261130/`，含`report.md`、`results.json`与CPU验收结果；复算入口为仓库`scripts/score_mae_saved_ordinal.py`。7个独立手算样例覆盖完美预测、全漏水、类不平衡、4级漏判背景、无背景标准QWK、独立随机预测和无水面断言。
