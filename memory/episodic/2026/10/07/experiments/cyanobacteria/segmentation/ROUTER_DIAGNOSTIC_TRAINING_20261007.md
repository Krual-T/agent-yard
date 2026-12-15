---
type: Research Record
title: "SigLIP路由解冻对照"
description: "研究记录：SigLIP路由解冻对照；适用日期与验证范围见正文"
status: draft
sources:
  - id: original-research-record
    resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/cyanobacteria-scene-augmentation/ROUTER_DIAGNOSTIC_TRAINING_20261007.md"
    author: project:lifekernel
generated:
  by: agent:jarvis
  at: "2026-12-15T20:14:31+08:00"
---

# SigLIP路由解冻对照

## 测试集补评（用户随后授权）

用户追问测试集对比后，三组均用validation已选定的router.pt完成1,737张V1增强test的完整RGB路由推理，再按已保存专家混淆计数汇总分割指标。三组test-rgb/protocol.json均success，未重新训练或用test改选epoch；每场景579张。

| 方案 | 前景IoU | 背景IoU | mIoU |
| --- | ---: | ---: | ---: |
| 冻结SigLIP | 75.47249% | 84.58570% | 80.02909% |
| 解冻lr1e-5 | 75.35845% | 84.51539% | 79.93692% |
| 解冻lr1e-6 | 75.71949% | 84.76899% | 80.24424% |
| 上一版scene初始化＋旧课程路由 | 75.68309% | 84.70512% | 80.19410% |
| 混合通用模型 | 73.07493% | 82.56044% | 77.81769% |
| 三专家全局前景oracle | 80.96183% | 88.52829% | 84.74506% |

下表为前景／背景／mIoU（%）；oracle分项仍取全局前景最优选择的同次结果。

| 方案 | 暗光 | 弱对比 | 反光 |
| --- | --- | --- | --- |
| 冻结 | 77.66 / 86.43 / 82.04 | 72.95 / 82.42 / 77.69 | 75.96 / 84.91 / 80.43 |
| 原lr | 76.97 / 85.81 / 81.39 | 72.18 / 81.93 / 77.06 | 77.11 / 85.82 / 81.46 |
| 低lr | 77.68 / 86.40 / 82.04 | 72.97 / 82.41 / 77.69 | 76.68 / 85.50 / 81.09 |
| 上一版 | 76.79 / 85.66 / 81.23 | 73.41 / 82.69 / 78.05 | 76.96 / 85.76 / 81.36 |
| 混合 | 74.64 / 83.74 / 79.19 | 71.28 / 81.11 / 76.20 | 73.36 / 82.84 / 78.10 |
| oracle | 84.82 / 91.55 / 88.19 | 78.59 / 86.31 / 82.45 | 79.87 / 87.67 / 83.77 |

低lr在本次三组test对照中数值最好，比混合前景高2.64456点，比原lr高0.36104点，比上一版仅高0.03640点，距oracle仍5.24234点。相对原lr，低lr暗光提高0.71216点、弱对比提高0.78937点、反光降低0.43065点，体现跨场景取舍。相对上一版总体基本持平，不将微小提升描述为明确突破。test与validation的组间排序不同；保留本次完整对照，不据test结果反向改选轮次或宣布泛化问题已解决。

本地精确结果：`results-router-diagnostic-20261007/{frozen,original_lr,low_lr}/test/{summary,protocol}.json`；远端位于各分支`test-rgb/`。上一版精确结果复用`results-cost-curriculum-20261007/previous-test-summary.json`。

## 最终结果（21:57查询）

三组均完成12轮，protocol全部success，RGB完整validation复评与逐图选择核对通过，pipeline标记`ROUTER_DIAGNOSTIC_COMPLETE`，双GPU空闲。此次没有评测test。全部指标来自相同1,674张增强validation。

| 方案 | 最佳微调轮 | 前景IoU | 背景IoU | mIoU |
| --- | ---: | ---: | ---: | ---: |
| 冻结 | 12 | 77.38403% | 86.45071% | 81.91737% |
| 解冻lr1e-5 | 4 | 77.60314% | 86.54638% | 82.07476% |
| 解冻lr1e-6 | 12 | 77.54412% | 86.54758% | 82.04585% |
| 混合通用模型 | — | 77.91345% | 86.76996% | 82.34171% |
| 三专家全局前景oracle | — | 80.77492% | 88.62461% | 84.69976% |

oracle背景／mIoU为前景最优选择的同次结果。此次最佳前景IoU比混合低0.31031点，比oracle低3.17178点，未超过上一版scene初始化性能路由的77.79357%。

三场景前景IoU（暗光／弱对比／反光）：冻结77.6945／76.5443／77.9273%；原lr78.2024／76.5552／78.0685%；低lr77.9961／76.5584／78.0941%。弱对比对解冻和学习率几乎不敏感，是下一步优先检查的具体瓶颈。

原lr从epoch0到12，同目标train loss 0.1648→0.0111，val loss 0.4923→1.1269；train平均错选损失0.6565→0.0417点，val 2.8920→2.8074点，第4轮val为2.7068点，接近最低值。表现为训练拟合持续加强，但验证选择未同步改善；早停并非只训练了4轮。低lr的val loss仅涨至0.6153，最好前景推迟至第12轮，但仍未超过原lr，因此降低学习率缓和了验证损失恶化，没有解决主要泛化差距。低lr在窗口末尾最佳，不能据12轮认定已收敛。

下一步建议利用已保存预测，优先比较弱对比场景三组共同错选图的专家IoU差距、增强RGB／GT／专家mask与日期分布，确定是特征丢失还是训练／验证专家优势关系变化；本次状态查询未启动额外训练。精确分组结果见[comparison.json](s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/results-router-diagnostic-20261007/comparison.json?versionId=cb710ace-aace-40bc-8641-ff80187d94cc)，曲线本地`tmp/router-diagnostic-full-20261007/diagnostic_curves.png`。

## 启动记录

2026-10-07 21:36（Asia/Shanghai）启动，监督进程PID `3608257`，恢复时核对实时进程。目的是区分解冻方式、更新幅度与训练／验证差距；此次只使用V1增强train与validation。

## 数据与共同起点

- 训练和每轮训练集评估均为全部7,389张增强图；验证为全部1,674张增强图。不混原图，不恢复六折。
- 先前拟用821张增强图作为监控子集，已取消。821也是底层训练来源数，但当前输入与逐轮监控单位均为增强图。
- 三组共用官方SigLIP和此前pairwise阶段一所选第5轮的性能路由头。阶段一range课程纳入3,378张，公共起点已重放并核对三项IoU和CE。
- 公共起点validation前景／背景／mIoU为77.34130／86.42635／81.88383%，CE为1.3317753。正式分支还会保存各自epoch0。

## 三组对照

| 分支 | SigLIP末端 | 末端初始学习率 | 队列 |
| --- | --- | --- | --- |
| frozen | 冻结 | 无 | GPU0先运行 |
| original_lr | 解冻最后两block及pool/norm | 1e-5 | GPU0随后运行 |
| low_lr | 同样解冻 | 1e-6 | GPU1运行 |

共同使用pairwise错选代价损失、head学习率1e-4、AdamW weight decay 1e-4、有效batch64、microbatch8、seed43。每组固定12轮，不提前早停；保留原35轮cosine函数以隔离学习率与解冻变量。按validation全局前景IoU选模，CE仅破同分，可保留epoch0。

每轮在eval模式记录完整train与validation的同目标loss、逐图平均错选损失、超过5点错选数、前景／背景／mIoU、日期／场景分项、空前景误报和逐图logits／选择；loss统一使用全train归一化。保存epoch0、最佳和末轮权重，以及实际学习率与编码器更新幅度。完成后自动用增强RGB完整复评validation、核对逐图选择并绘制对比曲线。test不参与此次诊断选方案。

## 实现和运行入口

- 本地入口：`train_router_diagnostic.py`、`run_router_diagnostic.sh`、`plot_router_diagnostic.py`；共享训练器为`train_adapted_router.py`。
- 远端项目：`/home/tsk/projects/cyanobacteria_mae`，主机`hhu-lab-3090-tsk`。
- 代码快照：`experiments/router-diagnostic-code-20261007/`。
- 本次输出：`experiments/router-diagnostic-full-20261007/`。公共起点位于`common/common.pt`；分支为`frozen/`、`original_lr/`、`low_lr/`。
- 总日志`pipeline.log`，GPU日志`gpu0.log`和`gpu1.log`；成功标记`ROUTER_DIAGNOSTIC_COMPLETE`，失败标记`ROUTER_DIAGNOSTIC_FAILED`。
- 复用`experiments/router-cost-curriculum-20261007/pairwise/router/cache/`的固定前10block特征，共享mmap，不重提特征、不复制缓存。
- `experiments/router-diagnostic-20261007/`是已弃用的监控抽样准备目录，未启动正式三组，勿与本次full目录混用。

启动命令：`bash experiments/router-diagnostic-code-20261007/run_router_diagnostic.sh /home/tsk/projects/cyanobacteria_mae /home/tsk/projects/cyanobacteria_mae/experiments/router-diagnostic-full-20261007`。这是首次启动命令，不支持对非空分支直接重跑；恢复先查日志、protocol和进程。

## 已完成的工程验证

公共起点复现；原代价／课程检查通过；三组真实GPU两轮小试通过，冻结更新为0，两档解冻更新非零。仅小试启用确定性math attention，确认有无监控回调的两轮末权重逐值一致；正式训练保留原融合attention。语法、shell与diff检查通过。工程小试不计为正式成绩。
