---
type: Experiment Record
title: 六类 MAE 路由：逐图真值矩阵与分场景验证
description: 用三位冻结专家的1953行真值训练RGB路由；暗光、低对比、反光浪纹六类mIoU分别为56.29%、57.45%、64.55%
status: stable
tags: [cyanobacteria, segmentation, mae, router]
sources:
  - resource: conversation://codex/01a21fa3-019a-7442-9a2b-359b0bd86d24
    author: human:tang-shaokun
    title: 建立真值矩阵，训练MAE路由；逐场景与基线比较
  - resource: cyanobacteria-v16-mae-scene-ssl.md
  - resource: git://cyanobacteria_mae/317ceca/src/cyanobacteria_mae/data/scene_router_matrix.py
  - resource: git://cyanobacteria_mae/68231a1/src/cyanobacteria_mae/models/scene_router.py
  - resource: s3://lifekernel/data/wiki/cyanobacteria/segmentation-v16/2026-11-28/mae-router-matrix-and-evaluation.tar.gz?versionId=17986d66-0da8-4f60-a84f-4140463545fe
  - resource: ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/segmentation-v16-mae-router-20261128/router/protocol.json
---

# 六类 MAE 路由：逐图真值矩阵与分场景验证

11月28日18:33，R740 完成路由训练。路由只看RGB，每张图只调用一位六类专家。按同一批图比较，在三个场景上均低于直接使用本场景专家；与混合基线相比，反光浪纹略高，暗光和低对比明显较低。本轮保留权重做研究，没有部署。

| Fold 0 验证场景，每组129张 | 路由六类mIoU | 对应专家 | 同一混合基线 | 路由减基线（百分点） |
| --- | ---: | ---: | ---: | ---: |
| 暗光 | 56.29% | 64.00% | 64.31% | −8.02 |
| 低对比 | 57.45% | 61.23% | 63.27% | −5.82 |
| 反光浪纹 | 64.55% | 64.75% | 64.38% | +0.16 |

各行按所选专家在该场景的像素混淆矩阵求和，再计算含背景的六类平均交并比。相同条件下路由的严格水面五级分别为48.89%、50.11%、58.63%。补充的43张未增强验证原图上，路由六类为66.41%、基线64.22%，差+2.19个百分点。这43张同时是场景验证图的来源，仅作同折开发评测。

## 真值矩阵

冻结[三位专家](cyanobacteria-v16-mae-scene-ssl.md#四组最终成绩)的最佳教师：暗光第280步、低对比第240步、反光浪纹第360步。每行是一张变体，同一张人标掩膜分别对三位专家的整图单次预测打分。保存各自6×6混淆矩阵、六类mIoU（路由目标）、严格水面五级分数，以及来源、日期、场景和强度。基线只参加独立对照。

| 集合 | 来源与日期 | 行数 | 用途 |
| --- | --- | ---: | --- |
| 训练 | 217张合计19天，每张9个变体 | 1,953 | 生成路由监督；沿用旧方法，三位专家训练时见过这些来源 |
| 验证 | 43张合计3天，每张9个变体 | 387 | 验证和选模，与训练的原图及日期均无重叠 |
| 原图补评 | 同一批43张验证原图，无增强 | 43 | 权重选定后评测 |

训练行举例：原图18的暗光弱档（变体180），三位专家依次为55.88%、59.05%、57.79%，赢家是低对比专家。未标注图没有人工评分，不进入矩阵。训练矩阵胜者计数依次为412、526、1,015；验证矩阵依次为134、131、122，验证无第一名并列。

## 路由训练与验收

复用[旧二值MAE](../../../../../projects/cyanobacteria/mae-method.md)的官方SigLIP2 B/16、随机新头、三对专家按分差加权的排序损失、两阶段训练器。六类任务的效用用单张图的含背景六类mIoU；每对损失权重是两个专家的分差绝对值，相等时为零。分类头只读图像特征，不输入场景、强度、专家输出或真值。路由输入保持旧版896中心方形裁剪后缩到384；专家分割的是1024×768整图。

1. 第一阶段冻结编码器，在最大与最小分数至少相差5个百分点的1,618张图上训练头部5轮，学习率0.001。
2. 第二阶段用全部1,953张图训练12轮，开放编码器末两块及输出归一化和池化，末端学习率0.000001，头部0.0001。用三个分场景六类mIoU的等权平均选择同一份权重，第二阶段第0轮也参与选模；最终选中第9轮。此时三个场景平均59.43%，末轮57.11%。
3. RTX 3090 GPU 1，第一阶段物理批64、FP32头，第二阶段物理批8、每个完整更新累积8个微批、有效批64，BF16混合精度、权重和损失FP32。共502次参数更新。正式矩阵打分3分57秒，路由约1分55秒（含特征提取、重载验证）；峰值分配分别约1.34和4.84 GiB。

387张场景图里，路由对反光浪纹专家的选择达到289次，实际该专家逐图获胜122次。低对比129张里，低对比专家实际赢80张，路由只选它25次，另104次均选反光浪纹专家。该分布解释了错选的方向。训练来源上反光浪纹专家本身赢得更多；各原因的贡献尚未做对照。

保存的路由从RGB重载后，对全部387张验证变体作出的选择和选模时一致。另外从三个场景各取一张，在三条不同专家分支上实际运行一次分割；输出均为1024×768的六类掩膜，像素混淆矩阵与对应离线记录完全相同。矩阵正式运行前另对3张图×3位专家核对过混淆矩阵。CPU回归295项通过、2项跳过，6项GPU专测未纳入该回归。

## 产物

R740 目录：`/data1/tsk/cyanobacteria_mae/segmentation-v16-mae-router-20261128/`。训练矩阵为 `matrix/train.jsonl`，简表为 `matrix/train-scores.csv`（分数单位0—1）；`validation` 与 `original` 各自独立。最佳权重为 `router/router.pt`，分场景评分为 `router/comparison.json`，逐图路由选择为 `router/predictions.jsonl`，端到端核验为 `router/end_to_end/audit.json`。运行配置在 `router/.hydra/config.yaml`、`router/protocol.json`。训练代码已合入R740本地 `main@68231a1`。

矩阵（含CSV）、训练历史和评测明细已[按版本归档](s3://lifekernel/data/wiki/cyanobacteria/segmentation-v16/2026-11-28/mae-router-matrix-and-evaluation.tar.gz?versionId=17986d66-0da8-4f60-a84f-4140463545fe)并逐字节回读核对。可在 LifeKernel 本机直接取回，归档包不含模型权重：

```bash
uv run scripts/object_store.py get 's3://lifekernel/data/wiki/cyanobacteria/segmentation-v16/2026-11-28/mae-router-matrix-and-evaluation.tar.gz?versionId=17986d66-0da8-4f60-a84f-4140463545fe' /tmp/mae-router-matrix-and-evaluation.tar.gz
```
