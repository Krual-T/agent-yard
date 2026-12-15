---
type: Research Record
title: "V1 成像机制增强与专家训练"
description: "研究记录：V1 成像机制增强与专家训练；适用日期与验证范围见正文"
status: draft
sources:
  - id: original-research-record
    resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/cyanobacteria-scene-augmentation/MECHANISM_SCENES_V1.md"
    author: project:lifekernel
generated:
  by: agent:jarvis
  at: "2026-12-15T20:14:31+08:00"
---

# V1 成像机制增强与专家训练

2026-10-04，用户要求从第一性原理推进论文主线，并授权实施：以三种成像机制重构增强，保持现有模型结构训练三专家与混合通用模型，再推进专家优势路由。研究动机与文献选择见[证据复核](/episodic/2026/10/04/experiments/cyanobacteria/segmentation/EVIDENCE_REVIEW_20261004.md)。旧数据、权重和结果保留。

## 问题与方法

蓝藻分割依赖颜色、纹理和边界。此次按信噪比下降、藻水外观分离度下降、镜面反光造成局部信息破坏组织专家分工。实现统一放在`mechanism_transforms.py`，只输入RGB、强度、随机种子与训练参考图，不输入GT mask，不移动像素几何。

| 名称／技术key | 本轮实现 | 弱／中／强主参数 |
| --- | --- | --- |
| 低照度与噪声 `dark_shadow` | 近似逆tone、gamma和白平衡；曝光衰减、Poisson shot noise、Gaussian read noise与12-bit量化；再经匹配正向处理 | EV −0.65／−1.20／−1.80；shot scale 0.00010／0.00022／0.00045；read std 0.00030／0.00060／0.00100 |
| 弱藻水分离 `low_contrast` | 对亮度及R−G/B−G分量作平滑基底／细节分解；将真实train参考的低频颜色统计限幅迁移到基底，保留亮度细节 | 迁移强度0.30／0.58／0.84；色度细节保留0.98／0.95／0.90 |
| 镜面反光干扰 `glare_wave` | 柔边局部区域内叠加1800个多尺度、近似同方向但非周期的随机耀斑；在线性RGB上加入反射辐亮度与局部对比混合 | 峰值混合系数0.38／0.62／0.82；耀斑长轴sigma为短边0.1%–1.2%，70%取最小档 |

MAET用于低照度机制设计，真实参考颜色迁移用于弱分离设计，无人机耀斑研究用于反光形态设计；本代码是围绕当前任务的工程实现。技术key沿用以复用训练和评测消费者，新报告展示机制名称。

参考图从V1 train中选12张：蓝藻占比3%–80%、亮度70–200、反光代理比例低于1%、梯度均值大于4；优先前背景亮度差小的图，每日期最多2张、每采集段最多1张。选择与源日期保存在`train_references.json`。统计只用于选择参考，不利用mask在增强图上施加分区域边界。参考图的几何不进入输出。

## 数据与训练协议

原始V1固定日期划分为821／186／193，每原图每场景生成三档，最长边1996；掩膜只做最近邻同尺寸缩放。所有名单中列出的均为增强图，E0仅用于共同初始化。

| 模型 | train | validation | test |
| --- | ---: | ---: | ---: |
| 低照度专家 | 2,463 | 558 | 579 |
| 弱分离专家 | 2,463 | 558 | 579 |
| 反光专家 | 2,463 | 558 | 579 |
| 混合通用模型 | 7,389 | 1,674 | 1,737 |

合计生成10,800张图，混合模型使用三个专家集合的并集。每张源图的三档共用该机制的随机种子与训练参考，支持同图观察强度变化。预览和全量构建由同一入口、同一源图seed映射生成。

训练沿用MiT-B3 DeepLabV3+、E0、seed42、896 crop、batch2×累积4；末批3张，每轮覆盖全部样本一次。最多60完整epoch，每轮验证，前景IoU连续12轮不改善早停。类别权重沿用冻结V1 train标签统计；encoder实际初始LR 6e-6、head 3e-5。专家以自身场景validation选模，混合以合并validation选模。

每模型完成后自动评测全部1,674张validation，再汇总四模型×三场景及整体的前景IoU、背景IoU、二类mIoU。test留给后续固定路由后的系统比较。

## 运行与恢复

服务器：`hhu-lab-3090-tsk`，项目根`/home/tsk/projects/cyanobacteria_mae`。

- 本轮代码快照：`experiments/mechanism-scenes-code-20261004/`。
- 完整运行根：`experiments/v1-mechanism-scenes-20261004/`，图像与名单位于其`dataset/`。
- 权重：`checkpoints/exp-20261004-v1-mechanism-{pooled,dark_shadow,low_contrast,glare_wave}/`。
- GPU0顺序运行混合、弱分离；GPU1顺序运行低照度、反光。日志为运行根的`gpu0.log`、`gpu1.log`、`supervisor.log`。
- `dataset/manifest.json`记录生成状态，`protocol.json`记录训练协议，`samples.jsonl`记录各图来源、参数及参考。
- `run_mechanism_experiment.sh`作为独立后台入口，16进程构建全量数据，成功后自动进入双GPU训练；构建日志为`experiments/v1-mechanism-scenes-20261004.build.log`，启动日志为同前缀`.launch.log`。

```bash
.venv/bin/python -B -u experiments/mechanism-scenes-code-20261004/build_mechanism_datasets.py \
  --project /home/tsk/projects/cyanobacteria_mae \
  --experiment /home/tsk/projects/cyanobacteria_mae/experiments/v1-mechanism-scenes-20261004 \
  --workers 16
bash experiments/mechanism-scenes-code-20261004/run_mechanism_training.sh \
  /home/tsk/projects/cyanobacteria_mae \
  /home/tsk/projects/cyanobacteria_mae/experiments/v1-mechanism-scenes-20261004
```

生成器拒绝已有输出目录；重建需使用新目录。恢复工作时实时读取manifest、日志和GPU进程，不根据本页历史PID推断运行状态。

## 执行状态

2026-10-04 18:21（Asia/Shanghai）已启动完整后台流水线，首先构建10,800张增强图，成功后自动进入四模型训练。supervisor PID为3811355，builder PID为3811358；18:22另开SSH确认独立session仍运行，原启动SSH已断开。恢复时须实时核对PID及阶段。

已完成四张V1 train原图、每图三场景三档共36变体的实际预览。首次预览后把大条状耀斑收敛为更细碎的小尺度耀斑；最终配方冻结在上述参数。增强自检、Python与shell语法检查通过；原图与mask不被覆盖。最终预览的服务器路径为`experiments/v1-mechanism-preview-final-20261004/preview/`；本地中档、强档对照在`tmp/cyanobacteria-mechanism-20261004-nPHzy6/final-medium.jpg`与`final-strong.jpg`，列顺序为原图、低照度、弱分离、反光。

2026-10-05 12:18（Asia/Shanghai）实时查询确认：10,800张增强图已于10月4日19:33:48全部生成；四模型训练及交叉评测均success，双GPU空闲。最后的弱分离训练于10月5日03:40:29结束，各best/last权重保留。

| 模型 | 停止轮／最佳轮 | 训练结束（北京时间） |
| --- | --- | --- |
| pooled | 21／9 | 10月5日01:04 |
| dark_shadow | 24／12 | 10月4日21:47 |
| low_contrast | 29／17 | 10月5日03:40 |
| glare_wave | 27／15 | 10月5日00:15 |

完整跨场景前景IoU、背景IoU及mIoU见[四模型报告](s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/results-mechanism-20261005/report.md?versionId=00dfd406-1b44-44a6-83c7-8399d1f61c49)，复用既有逐图混淆计数计算的[互补分析](s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/results-mechanism-20261005/complementarity.md?versionId=730049eb-fc91-4f3b-a955-a06379b38038)也已完成。统一1,674张增强validation上，混合前景／背景／mIoU为77.91%／86.77%／82.34%，按场景选同名专家为77.96%／86.79%／82.37%，三专家全局前景最优oracle为80.77%／88.62%／84.70%，混合加三专家oracle为81.59%／89.10%／85.34%。三专家的前景IoU上限比混合模型的前景IoU高2.86个百分点；当前尚未训练实际路由。

低照度、反光专家在自身场景前景IoU分别领先混合约0.09、0.56个百分点，弱分离落后0.49个百分点。各专家跨场景分数下降明显，下一步优先利用逐图相对优势训练路由；现有结果不触发自动改配方、换架构或额外seed。此次状态查询未重训或推理test。原始逐图CSV保留服务器evals目录，本地临时副本在`tmp/mechanism-results-20261005-uVavyV/`，聚合报告进入Git。
