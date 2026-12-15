---
type: Experiment
title: DINO／Mask2Former／YOLO三折日期OOF质量路由
description: 异构三折OOF路由完成：Soft混合五级49.74%、较DINO增2.50点；原图59.60%退步，暗光Hard零选YOLO
tags: [cyanobacteria, segmentation, routing, oof, ensemble]
status: stable
sources:
  - resource: ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/segmentation-heterogeneous-oof-routing-20261201/stage0.json
    title: 全局Oracle复核与静态融合补算
  - resource: ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/segmentation-heterogeneous-oof-routing-20261201/preflight.json
    title: 日期隔离、九模型配置与盲选模约束
  - resource: ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/segmentation-heterogeneous-oof-routing-20261201/training-audit.json
    title: 九模型更新步数、全量微调及零未标暴露复核
  - resource: ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/segmentation-heterogeneous-oof-routing-20261201/oof-audit.json
    title: 1953行覆盖、日期隔离与5859项指标A独立复算
  - resource: ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/segmentation-heterogeneous-oof-routing-20261201/complete-results.json
    title: 六种系统的逐图矩阵与全局六类、五级和有序指标
  - resource: ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/segmentation-heterogeneous-oof-routing-20261201/cpu-verification.json
    title: 30个全局系统成绩与430张硬选、Oracle、探针选择复核
  - resource: ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/segmentation-heterogeneous-oof-routing-20261201/temperature-audit.json
    title: 七档OOF温度的全局矩阵独立复算
  - resource: /semantic/entities/projects/cyanobacteria/segmentation.md
  - resource: /episodic/2026/12/01/experiments/cyanobacteria-four-model-complementarity.md
generated:
  by: agent:jarvis
  at: "2026-12-15T20:19:14+08:00"
---

# DINO／Mask2Former／YOLO三折日期OOF质量路由

2026年12月1日，汤少坤指定使用DINOv2-B、修复版Mask2Former和YOLO26m-sem组成异构三强。先用保存的像素混淆矩阵复核Oracle；混合387张的真实全局五级Oracle必须比单DINO高至少2点才继续训练。目标是在日期折外质量监督下，对照硬选一个专家与按图动态融合三个专家。

本轮全部完成。异构Soft在混合387张上达到严格五级49.74%，较DINO高2.50点、较静态融合高1.03点；原图43张为59.60%，较DINO低1.01点、较静态低3.36点。暗光Hard零选YOLO，混合Macro-MAE改善而QWK略降。

## Oracle核验与冻结强基线

此前四强脚本没有把单图指标A的均值当作全局mIoU：它逐图按A选预测，再累加6×6像素混淆矩阵，最后计算严格五级mIoU。CPU复算与原表一致。以下全部为严格五级mIoU%，静态融合沿用等权、DINO占50%、DINO占70%三档候选；按混合集选一档，再以同一档评原图。

| 组合 | 混合387 Oracle | 原图43 Oracle | 混合静态 | 原图同权重静态 |
|---|---:|---:|---:|---:|
| DINO＋Swin＋M2F | 58.37 | 69.35 | 47.69 | 60.77 |
| DINO＋M2F＋YOLO | 56.77 | 68.96 | 48.71 | 62.96 |
| 四强全池 | 59.00 | 69.70 | 48.32 | 62.39 |

DINO单模型混合／原图为47.24%／60.61%；入围三强Oracle混合领先9.53点，门控通过。旧实验没有保存概率，因此CPU门控通过后补推三份冻结专家，用于缺少的DMY静态融合及最后动态软融合；430张逐图混淆矩阵全部与历史记录精确一致。

最终专家直接复用全量217张训练出的旧权重：DINO过曝B组第200步Teacher、修复M2F第360步Student、YOLO第180步Student。三者均完成过400步，原图严格五级分别60.61%、55.68%、55.11%。新训练仅用于构造折外监督，不替换这些最终专家。

## OOF数据与选模边界

沿用v1.6冻结260张和Fold0的217／43划分；最终三个验证日期为20250416、20250420、20250824。使用data_hub冻结的三折日期OOF，训练／留出为142／75、145／72、147／70。每一折的训练与留出日期隔离，三折留出并集恰好217张，每折两侧都含0–4全部等级。

每个架构沿用11月30日自身的组B配方与共同新建初值：1024×768整图、有效及物理batch16、400次成功更新、40步warmup后余弦至0、EMA上限0.97、全量骨干微调、50%水面太阳过曝及整图水平／垂直翻转。损失为Water BCE＋SORD(T=1.0、折内人标温和权重)＋0.5 Batch Dice；AdamW骨干／头峰值LR为1e-5／5e-4。所有新训练关闭在线半监督，未标读取0张，save_last=false，不保存Lightning续训大文件。

OOF留出标签只在模型冻结后用于计算质量，最终43张也不参与OOF选模。每折从本折训练来源固定选24张未增强监控图，覆盖训练日期和五个等级；每20步按监控图的严格五级TTA成绩选择best。保留历史入选权重的所属网络：DINO选Teacher，M2F和YOLO选Student；各架构都仍训满400步。

留出原图各扩展三场景×三档共9张。暗光和反光复用冻结变体；低对比按原配方重建，12张参考图只来自该折训练日期。三折合计1,953行，每行三份四向TTA的6×6矩阵。指标A只平均真值实际出现的水面等级IoU，仍把漏判背景和背景误报计入各类分母。

## 已完成的折外记录

所有已完成模型均400次成功更新、跳步0。

| OOF折 | DINO最佳Teacher步数 | M2F最佳Student步数 | YOLO最佳Student步数 | 矩阵行数 | 赢家D／M／Y |
|---|---:|---:|---:|---:|---|
| 1 | 400 | 380 | 400 | 675 | 295／293／87 |
| 2 | 400 | 380 | 360 | 648 | 297／229／122 |
| 3 | 400 | 400 | 380 | 630 | 244／301／85 |

三折合计D／M／Y赢836／823／294张，占42.81%／42.14%／15.05%；指标A均分为0.3648／0.3764／0.2681，没有单模型塌缩。暗光651张的赢家为374／254／23，低对比为218／279／154，反光为244／290／117。第一阶段质量差距≥0.05的样本共有1,815张。

纯CPU独立复核确认217个来源×三场景×三档全覆盖且无重复，5,859项指标A由6×6矩阵重新计算一致；每张图对应专家的训练来源及日期均与该图隔离，三个低对比参考库各12张且全来自该折训练日。九模型合计3,600次成功更新，跳步0、未标暴露0、冻结参数0，未写入任何续训ckpt。

## 路由与最终评价约束

路由使用SigLIP2 B/16的1024×768整图输入。先用指标A最高值与最低值之差≥0.05的行，冻结编码器训头5轮；随后用全部1,953行，解冻末端2块和norm／pool训12轮。使用历史成对排序损失、有效batch64、头LR1e-3／1e-4、编码器1e-6，阶段种子42／43。固定取第5＋12轮，不用387或43张挑轮次。

动态软路由采用softmax(s/τ)逐图混合三专家联合六类概率；τ只在OOF集上，从5、2、1、0.5、0.2、0.1、0.05中按全局严格五级mIoU选择，同分选更大τ。这里使用的是已经训练好的路由器在其OOF监督行上的分数，不是另做一层嵌套路由交叉验证。纯场景探针冻结原始SigLIP特征、交叉熵训5轮头；场景到架构的映射仅按OOF各场景全局五级分数决定。

最终比较DINO、固定0.5D＋0.25M＋0.25Y静态融合、Hard、Soft、纯场景探针和指标A Oracle。所有成绩都由全局像素矩阵计算，三场景各129张，混合387张，原图43张单列。有序指标只用真值水面；漏判背景的MAE误差记4，QWK二次代价记16。

## 最终结果与验收

固定课程5＋12轮全部完成，温度为0.05。七档温度的OOF全局五级依次为37.82%、40.21%、42.05%、43.06%、43.52%、43.59%、43.62%，未使用最终验证成绩。路由在其OOF训练行上命中指标A第一名67.38%，这个数字是训练拟合结果，不作为路由泛化成绩。

每格为六类／严格五级mIoU%。

| 验证集 | DINO | 静态0.5／0.25／0.25 | Hard | Soft | 指标A Oracle |
|---|---:|---:|---:|---:|---:|
| 混合387 | 54.95／47.24 | 55.97／48.71 | 56.35／49.40 | 56.71／49.74 | 62.82／56.77 |
| 暗光129 | 43.54／33.69 | 42.38／33.26 | 45.53／37.43 | 46.09／37.92 | 53.38／45.73 |
| 低对比129 | 54.26／46.32 | 55.55／47.73 | 56.07／48.51 | 56.35／48.82 | 62.59／56.40 |
| 反光129 | 65.34／59.66 | 68.53／63.35 | 67.47／62.15 | 67.55／62.24 | 71.77／67.32 |
| 原图43 | 66.15／60.61 | 68.22／62.96 | 65.24／59.46 | 65.35／59.60 | 73.14／68.96 |

Hard在混合／原图上分别较DINO为+2.16／-1.14点、较静态为+0.69／-3.50点；Soft对应为+2.50／-1.01点及+1.03／-3.36点。Soft仍比混合Oracle低7.03点，原图也低于两个可部署基线。

| 验证场景 | Hard选DINO | 选M2F | 选YOLO | Soft平均权重D／M／Y |
|---|---:|---:|---:|---|
| 暗光129 | 96 | 33 | 0 | 74.90%／25.10%／约0% |
| 低对比129 | 51 | 59 | 19 | 38.75%／46.72%／14.54% |
| 反光129 | 62 | 52 | 15 | 46.07%／41.97%／11.96% |
| 原图43 | 11 | 25 | 7 | 26.41%／57.09%／16.50% |

混合Macro-MAE↓／QWK↑：DINO为0.4664／0.7593，Soft为0.4395／0.7577，分别下降0.0268／0.0015。暗光Soft的YOLO平均权重仅约2.2e-12，确实避开了YOLO；原图则有25／43张被Hard交给M2F，路由没有同时守住原图成绩。

纯场景探针仅按OOF分数锁定映射：暗光→M2F、低对比→YOLO、反光→M2F；场景识别在暗光／低对比／反光为99.22%／80.62%／89.92%，总计89.92%。它在混合、暗光、低对比、反光、原图的六类／五级为51.12／44.07、39.96／32.87、51.17／42.93、63.14／56.91、59.31／52.56，均低于本轮质量路由。

所有9个OOF模型合计3,600次成功更新；路由固定轮数和温度选择均未使用最终验证分数。4份独立验收JSON（训练、OOF矩阵、温度、最终系统）全部通过；最终30个全局像素矩阵与指标重算一致，430张Hard、Oracle、探针选择均逐项对应原冻结专家矩阵。源码CPU回归360项通过、2项跳过；没有生成任何ckpt文件。

## 运行与产物

- R740产物根目录：`/data1/tsk/cyanobacteria_mae/segmentation-heterogeneous-oof-routing-20261201/`；阶段状态见`pipeline.json`，折内权重和矩阵在`F1/`、`F2/`、`F3/`。
- 终态入口为`complete-results.json`、`cpu-verification.json`、`report.md`；OOF拼接为`oof.jsonl`，路由权重为`quality/router.pt`，温度记录为根目录`temperature.json`，探针权重为`quality/scene-probe.pt`。
- 源码由R740任务分支集成至本地主目录`main`；任务worktree已回收，分支保留，原有19个未提交文件字节、模式及暂存状态均保持一致。本轮独立tmux socket及session都叫`hetero-oof-20261201`，只使用GPU0，结束后无任务进程残留。交接核对记录在`source-handover.json`。
- 本轮仅在自己的进程中关闭NumPy大页分配建议，避免共享服务器内存整理长停顿；相同低对比配方生成的JPEG与原来逐字节一致。两类FP32临时概率缓存均已清理，实验目录约2.41GiB，收尾时`/data1`可用约278.59GiB；旧权重、旧快照及数据库均未改动。
