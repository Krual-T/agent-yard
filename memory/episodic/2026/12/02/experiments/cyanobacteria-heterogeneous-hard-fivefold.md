---
type: Experiment
title: 异构三强Hard路由的v1.6全量日期五折交叉验证
description: 蓝藻异构 Hard 路由日期五折在 12 月 2 日 10:38 完成 Fold0 和 Fold1，新增模型完成 22／48。Fold1 严格五级 mIoU 为 42.26%，比 DINO 高 0.78 点，增益集中在暗光，两个有序指标均退步。
tags:
- cyanobacteria
- segmentation
- oof
- cross-validation
- hard-routing
status: draft
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/12/02/experiments/cyanobacteria-heterogeneous-hard-fivefold.md
  title: 异构三强Hard路由的v1.6全量日期五折交叉验证（重写前全文）
- resource: "ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/segmentation-heterogeneous-hard-5fold-20261202/splits.json"
  title: "固定Fold0的五折日期划分及各外折三折内OOF"
- resource: "ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/segmentation-heterogeneous-hard-5fold-20261202/preflight.json"
  title: "48份配置、训练侧选模与纯Hard约束"
- resource: "ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/segmentation-heterogeneous-hard-5fold-20261202/pipeline.json"
  title: "当前阶段、进程及已完成外折"
- resource: "ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/segmentation-heterogeneous-hard-5fold-20261202/code-validation.json"
  title: "371项完整CPU回归及15项最终定向检查通过"
- resource: "ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/segmentation-heterogeneous-hard-5fold-20261202/startup-check.json"
  title: "首模型前60次更新、物理batch16与零未标暴露实跑核验"
- resource: "ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/segmentation-heterogeneous-hard-5fold-20261202/Fold1/complete-results.json"
  title: "Fold1冻结486张退化图的系统成绩及选人分布"
- resource: "ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/segmentation-heterogeneous-hard-5fold-20261202/Fold1/cleanup-inner.json"
  title: "Fold1九份内折权重已清理、释放1.89GiB"
---

# 异构三强Hard路由的v1.6全量日期五折交叉验证

少坤要求把 DINOv2-B、修复版 Mask2Former、YOLO26m-sem 的纯 Top-1 质量路由扩展到 v1.6 全量日期五折，检验此前单折的优势能否跨日期保持。Fold0 复用 12 月 1 日验收的退化图版，其余四折串行补跑。另一次补正常原图的四域均衡实验没有进入这轮比较。

## 五折如何隔离日期

冻结快照含 22 天、260 张原图。保留 Fold0，剩余日期先按张数分组，再根据标签像素调整，优先让各折覆盖水面五级。五折分别留出 43、54、55、54、54 张，每个来源只验证一次。每张生成暗光、低对比、反光各三种强度，合计 2,340 张，每场景 780 张。低对比变换的 12 张参考图取自对应外折或内折训练日期。

每个新外折训练三个全量专家和九个内折专家，各做 400 次成功更新，物理 batch 16，关闭在线半监督。每 20 步用训练侧固定的 24 张原图监控选模。Fold0 有一处历史差异，其全量专家曾用 43 张验证原图选 best，解读五折汇总时要单列说明。

内折专家只预测留出日期的退化图。路由按单图实际出现的水面等级平均 IoU 学习选人，先在专家分差至少 0.05 的样本上训头 5 轮，再解冻 SigLIP2 末端训 12 轮，固定取末轮。

## 当时完成的两折

混合退化图严格五级 mIoU 按各折全局像素矩阵计算。

| 外折 | 图数 | DINO | 静态融合 | Hard |
|---|---:|---:|---:|---:|
| Fold0 | 387 | 47.24% | 48.71% | 49.40% |
| Fold1 | 486 | 41.48% | 41.54% | 42.26% |

Fold1 暗光比 DINO 高 5.69 点，低对比、反光分别低 2.00、1.70 点。两折暗光都没选 YOLO。Fold1 的 Macro-MAE 从 0.4054 升到 0.4118，QWK 从 0.8436 降到 0.8370。

北京时间 10:38，22 个新模型完成且零跳步，Fold2 第三内折 M2F 跑到 130／400 步。Fold1 已复算 486 张选择和 28 组成绩，清理九份内折权重。尚缺 Fold2–4 结果、全局合并成绩和五折等权均值及样本标准差。已完成阶段可跳过，中断模型缺优化器状态，无法从 best 延续原训练。

[现场记录《首模型前60次更新、物理batch16与零未标暴露实跑核验》](ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/segmentation-heterogeneous-hard-5fold-20261202/startup-check.json) · [现场记录《Fold1九份内折权重已清理、释放1.89GiB》](ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/segmentation-heterogeneous-hard-5fold-20261202/Fold1/cleanup-inner.json)

延伸阅读　[DINO／Mask2Former／YOLO三折日期OOF质量路由](/episodic/2026/12/01/experiments/cyanobacteria-heterogeneous-oof-routing.md) · [蓝藻分割研究](/semantic/entities/projects/cyanobacteria/segmentation.md)

[《异构三强Hard路由的v1.6全量日期五折交叉验证》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/12/02/experiments/cyanobacteria-heterogeneous-hard-fivefold.md)
