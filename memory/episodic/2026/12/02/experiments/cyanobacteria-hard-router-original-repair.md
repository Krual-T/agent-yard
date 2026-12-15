---
type: Experiment
title: 补齐原图OOF的四域均衡Hard异构质量路由
description: 补齐正常原图的折外质量监督、均衡四个场景后，Hard 路由的原图严格五级 mIoU 降至 58.79%，混合退化图降至 48.73%。这次固定训练配方没能修复原图退步，也失去了旧版相对静态融合的大部分优势。
tags:
- cyanobacteria
- segmentation
- routing
- oof
- hard-routing
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/12/02/experiments/cyanobacteria-hard-router-original-repair.md
  title: 补齐原图OOF的四域均衡Hard异构质量路由（重写前全文）
- resource: "ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/segmentation-heterogeneous-hard-original-20261202/preflight.json"
  title: "旧九模型与冻结输入、日期隔离及零分割训练约束"
- resource: "ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/segmentation-heterogeneous-hard-original-20261202/oof-summary.json"
  title: "新增原图赢家、四域均衡与课程样本统计"
- resource: "ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/segmentation-heterogeneous-hard-original-20261202/code-validation.json"
  title: "CPU回归364项通过及运行环境"
- resource: "ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/segmentation-heterogeneous-hard-original-20261202/complete-results.json"
  title: "五个系统的全局成绩与430张选择结果"
- resource: "ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/segmentation-heterogeneous-hard-original-20261202/cpu-verification.json"
  title: "25组全局成绩、430张选择及12个旧输入文件复核"
- resource: "ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/segmentation-heterogeneous-hard-original-20261202/source-handover.json"
  title: "源码集成、既有19项工作保留与任务工作树回收"
---

# 补齐原图OOF的四域均衡Hard异构质量路由

少坤希望解决蓝藻分割异构路由在正常原图上的退步。上一轮 Hard 只用过 1,953 张退化图训练，在 387 张混合退化图上取得 49.40% 的严格五级 mIoU，超过 DINO 的 47.24% 和静态融合的 48.71%，但在 43 张原图上只有 59.46%，低于 DINO 的 60.61%。这次专门检验补上原图监督能否追回差距。

## 保持分割专家不变

沿用 v1.6 Fold0 的 217 张训练图和 43 张验证图，隔离三个验证日期。复用三折共九份 DINOv2-B、修复版 Mask2Former 和 YOLO26m-sem 权重，每张训练原图都由没见过该日期的专家做 1024×768 整图四向翻转预测。单图质量指标 A 取真值中实际出现的水面 0–4 级 IoU 均值，漏检和背景误报仍计入分母。三种专家分别赢了 71、104、42 张。

217 条原图记录各取三份，退化记录各取一份，正常、暗光、低对比、反光各 651 条。SigLIP2 B/16 从旧版相同初值重训，先在专家分差至少 0.05 的 2,394 条样本上冻结编码器训头 5 轮，再用全部 2,604 条解冻末端两块及 norm、pool 训 12 轮。固定取末轮，每图只选一个专家，未用验证集调参。

## 原图和反光都退步了

复用旧专家逐图矩阵，按全局像素计算，新版六类／严格五级 mIoU 在原图为 64.69%／58.79%，混合集为 55.77%／48.73%。五级分别较旧版下降约 0.68、0.67 个百分点。原图静态融合达到 62.96%，按单图 A 择优的 Oracle 达到 68.96%。混合集新版仅比静态融合高 0.02 点。

低对比五级从 48.51% 升至 49.13%，反光从 62.15% 降至 59.57%，暗光为 37.10%，129 张仍无一选 YOLO。原图选 DINO／M2F／YOLO 从 11／25／7 变为 14／25／4。M2F 在原图折外样本上赢得最多，补训后验证集选它的次数也没变。单靠均衡采样仍没解决选人问题。

路由训练耗时 761 秒，分割模型零更新。430 张选人结果与 25 组全局成绩均通过复算，12 份旧输入保持不变。脚本 `scripts/repair_heterogeneous_hard_original.py` 已集成本地 `main`。

[现场记录《25组全局成绩、430张选择及12个旧输入文件复核》](ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/segmentation-heterogeneous-hard-original-20261202/cpu-verification.json) · [现场记录《五个系统的全局成绩与430张选择结果》](ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/segmentation-heterogeneous-hard-original-20261202/complete-results.json)

延伸阅读　[DINO／Mask2Former／YOLO三折日期OOF质量路由](/episodic/2026/12/01/experiments/cyanobacteria-heterogeneous-oof-routing.md) · [蓝藻分割研究](/semantic/entities/projects/cyanobacteria/segmentation.md)

[《补齐原图OOF的四域均衡Hard异构质量路由》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/12/02/experiments/cyanobacteria-hard-router-original-repair.md)
