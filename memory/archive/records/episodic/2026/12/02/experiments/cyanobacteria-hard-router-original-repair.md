---
type: Experiment
title: 补齐原图OOF的四域均衡Hard异构质量路由
description: 四域均衡Hard未追回原图：五级58.79%、较旧Hard再降0.68点；混合48.73%、与静态近持平，暗光零选YOLO
tags: [cyanobacteria, segmentation, routing, oof, hard-routing]
status: stable
sources:
  - resource: ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/segmentation-heterogeneous-hard-original-20261202/preflight.json
    title: 旧九模型与冻结输入、日期隔离及零分割训练约束
  - resource: ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/segmentation-heterogeneous-hard-original-20261202/oof-summary.json
    title: 新增原图赢家、四域均衡与课程样本统计
  - resource: ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/segmentation-heterogeneous-hard-original-20261202/code-validation.json
    title: CPU回归364项通过及运行环境
  - resource: ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/segmentation-heterogeneous-hard-original-20261202/complete-results.json
    title: 五个系统的全局成绩与430张选择结果
  - resource: ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/segmentation-heterogeneous-hard-original-20261202/cpu-verification.json
    title: 25组全局成绩、430张选择及12个旧输入文件复核
  - resource: ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/segmentation-heterogeneous-hard-original-20261202/source-handover.json
    title: 源码集成、既有19项工作保留与任务工作树回收
  - resource: /episodic/2026/12/01/experiments/cyanobacteria-heterogeneous-oof-routing.md
  - resource: /semantic/entities/projects/cyanobacteria/segmentation.md
generated:
  by: agent:jarvis
  at: "2026-12-15T20:14:31+08:00"
---

# 补齐原图OOF的四域均衡Hard异构质量路由

2026年12月2日，汤少坤要求修复上一轮纯Hard异构路由的正常原图退步。上一轮路由只见过1,953张三场景退化OOF图，43张正常验证原图上Hard严格五级59.46%，低于DINO60.61%；混合387张上Hard49.40%，高于DINO47.24%及静态融合48.71%。本轮为同一批日期折外专家补正常原图质量监督，再从相同SigLIP初值重训路由。

本轮全部完成，修复目标未达成：新版Hard原图严格五级58.79%，较DINO低1.82点、较旧Hard再低0.68点；混合集48.73%，较DINO高1.49点、较静态仅高0.02点。暗光仍零选YOLO。分割训练更新为0，原图补推与路由训练均按预设配方完成，未根据最终验证结果再调参。

## 冻结输入与新增原图OOF

沿用v1.6冻结快照及Fold0的217张训练／43张验证划分，验证日20250416、20250420、20250824不进入训练。日期OOF来自`data_hub/splits/sixclass_v16_oof3`，三折训练／留出为142／75、145／72、147／70，每张来源只由未在该日期上训练的专家预测。

旧产物根目录为`/data1/tsk/cyanobacteria_mae/segmentation-heterogeneous-oof-routing-20261201/`。九份旧OOF权重、`oof.jsonl`、全量专家验证矩阵及旧系统结果在启动前登记，末尾再次核对文件字节保持一致。三种架构为DINOv2-B、修复Mask2Former、YOLO26m-sem；逐折复用各架构已保存的best权重，无新增分割选模。

各折冻结专家对本折75／72／70张正常原图做1024×768整图、四向翻转TTA，合计217×3次架构预测，只保存6×6像素矩阵与指标A，不保存大概率缓存。实际补推约152秒。指标A平均真值实际出现的水面0–4级IoU，背景和缺失等级不进入单图均分，漏水面及背景误报照常进入IoU分母。

| 原图OOF专家 | 赢图数 | 占217张比例 | 指标A均分 |
|---|---:|---:|---:|
| DINO | 71 | 32.72% | 0.4074 |
| M2F | 104 | 47.93% | 0.4557 |
| YOLO | 42 | 19.35% | 0.3648 |

## 四域采样与固定课程

独立记录为217条原图＋1,953条既有退化记录，共2,170条；原图每条复制3份，退化变体各1份，写成2,604条有效训练记录。四域均为651条，即正常、暗光、低对比、反光各25%；`sample_repeat`区分原图副本，旧质量矩阵原样保留。

课程沿用上一轮：质量最好减最差≥0.05的样本先冻结编码器训头5轮，再全部2,604条解冻SigLIP末端两块及norm／pool训12轮。第一阶段筛选后2,394条，四域原图／暗光／低对比／反光为579／618／602／595；第二阶段使用完整均衡集合。种子42／43，头LR1e-3／1e-4、编码器1e-6，有效batch64、微批8，BF16编码器与末端计算，FP32第一阶段头与排序损失。

SigLIP2 B/16按1024×768整图输入，从与旧路由相同的预训练编码器和seed42新头初始化。固定保存第5＋12轮，不用387张退化验证或43张原图挑epoch、调参数。全程纯监督、0张未标，save_last=false；最终使用Top-1，不运行动态软路由或温度搜索。

## 最终验证边界

新路由冻结后读取430张验证RGB，只新增三维路由分数和argmax选人；对应分割预测直接从上轮三份全量Fold0专家逐图6×6矩阵中取出。DINO、静态0.5D＋0.25M＋0.25Y、旧Hard、指标A Oracle均原样复用旧结果，再统一累加全局像素矩阵计分。

最终表包含混合387、暗光129、低对比129、反光129、正常原图43，报告六类／严格五级mIoU，另给混合与原图Macro-MAE／QWK及四域选人次数。有序指标只取真值水面，将水面误判为背景时按MAE误差4、QWK二次代价16处理。1×／3×表示单图调用的分割专家数，Hard另有SigLIP路由开销。

## 最终成绩

每格为六类／严格五级mIoU%。

| 验证集 | DINO | 静态融合 | 旧Hard | 新Hard | 指标A Oracle |
|---|---:|---:|---:|---:|---:|
| 混合387 | 54.95／47.24 | 55.97／48.71 | 56.35／49.40 | 55.77／48.73 | 62.82／56.77 |
| 暗光129 | 43.54／33.69 | 42.38／33.26 | 45.53／37.43 | 45.17／37.10 | 53.38／45.73 |
| 低对比129 | 54.26／46.32 | 55.55／47.73 | 56.07／48.51 | 56.59／49.13 | 62.59／56.40 |
| 反光129 | 65.34／59.66 | 68.53／63.35 | 67.47／62.15 | 65.31／59.57 | 71.77／67.32 |
| 原图43 | 66.15／60.61 | 68.22／62.96 | 65.24／59.46 | 64.69／58.79 | 73.14／68.96 |

混合五级较静态的精确差值约+0.021点，六类低0.195点，两项成绩接近。相比旧Hard，新版混合五级下降约0.665点、原图下降约0.676点；本轮没有改善原图，也没有超过旧版混合成绩。

| 验证域 | 选DINO | 选M2F | 选YOLO |
|---|---:|---:|---:|
| 暗光129 | 92 | 37 | 0 |
| 低对比129 | 50 | 63 | 16 |
| 反光129 | 59 | 58 | 12 |
| 原图43 | 14 | 25 | 4 |

| 有序指标评价集 | DINO Macro-MAE↓／QWK↑ | 新Hard Macro-MAE↓／QWK↑ |
|---|---:|---:|
| 混合387 | 0.4664／0.7593 | 0.4513／0.7464 |
| 原图43 | 0.3204／0.8364 | 0.3364／0.8295 |

原图Hard选择从旧版D／M／Y的11／25／7变为14／25／4，M2F仍占25／43张。原图OOF里M2F也赢104／217张；补齐原图训练分布后，路由没有恢复最终原图分数。该结果说明这一次固定配方的数据补齐不足以解决退步；没有额外训练或验证集调参来改写结果。

完整路由训练耗时761秒（约12分41秒），GPU0为RTX3090，微批8、有效batch64、固定5＋12轮，记录的本进程峰值显存约2,276MiB。25组全局系统成绩、430张Top-1矩阵选择复核通过；9份OOF权重及3个旧记录／矩阵文件共12个输入文件逐字节保持一致，新增分割训练0次、ckpt文件0个、温度搜索0次。

## 运行与产物

- 新产物根目录：`/data1/tsk/cyanobacteria_mae/segmentation-heterogeneous-hard-original-20261202/`；正常原图矩阵为`oof-original.jsonl`，合并均衡记录为`oof.jsonl`。
- 路由器为`quality/router.pt`；终态入口为`complete-results.json`、`cpu-verification.json`、`report.md`。
- R740任务分支为`user/tangshaokun/hard-oof-original-20261202`，两份新增脚本／测试已快进集成到本地`main`，主目录既有19项未提交内容及暂存状态保持不变。独立tmux任务及GPU计算已结束，任务worktree已安全回收、分支保留；源码入口为主目录`scripts/repair_heterogeneous_hard_original.py`。
- 启动前7项针对性回归与代码检查通过，随后完整CPU回归364项通过、2项跳过、6项GPU用例未选；所有测试使用独立合成数据，不操作标注数据库或其他训练。
