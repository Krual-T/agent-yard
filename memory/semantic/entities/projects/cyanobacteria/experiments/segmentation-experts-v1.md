---
type: Note
title: 蓝藻二值分割 V1：三场景增强与专家互补
description: 10月2—5日二值分割专家训练、预算变化与理想路由空间
status: stable
generated:
  by: process:codex
sources:
  - resource: git://lifekernel/263ccb9/wiki/projects/hhu-masters-research-planning.md
    author: process:codex
---

# 蓝藻二值分割 V1：三场景增强与专家互补

本页记录 2026-10-02—05 的专家训练；这些队列已完成或明确停止。路由后续结果见[路由实验](/semantic/entities/projects/cyanobacteria/experiments/segmentation-routing-v1.md)，最新项目状态见[项目页](/semantic/entities/projects/cyanobacteria-water-bloom-vision.md)。

## 本人确认的训练边界

本人要求直接选定暗光／阴影、低对比、反光／波纹三个场景，先构造完整数据集再训练专家，不再持续打磨小试。正式模型保持 V1-only、三个场景专家与独立 pooled 对照；pooled 不作为路由候选。E0 用作共同初始化，不参与正式四模型胜负比较。

10 月 3 日本人进一步明确：比较 pooled 与“三专家＋路由”的完整系统，混合 train/validation/test 分别合并三场景集合；训练使用纯增强数据，每轮遍历完整数据集，不采用固定步数采样，也不宣称两套系统训练成本相等。旧等步数实验已停止，保留日志与 checkpoint，不恢复旧队列。

增强 train/validation/test 为 7389/1674/1737，每个专家为 2463/558/579，来自固定 V1 日期隔离 821/186/193 原图。所有图每轮恰好使用一次，末尾单样本与前批合为三张以避免 ASPP BatchNorm 错误；batch2、累积4、最多60轮、warmup1、patience12，按增强 validation 前景 IoU 选模。[完整轮次协议](/episodic/2026/10/03/experiments/cyanobacteria/segmentation/EPOCH_RETRAIN_V1.md)

## 已完成的实验与结论

- **10 月 2—3 日首轮：** 三专家及 pooled 均训练完成。真实原图 validation 的单专家略低于 E0；同配方增强 test 上，仅低对比对应专家超过 pooled。场景三分类再硬选同名专家不足以超过 pooled，仍需逐图收益分析。[场景评测](/episodic/2026/10/03/experiments/cyanobacteria/segmentation/SCENE_EVALUATION_V1.md)
- **10 月 4 日完整轮次：** 四模型及 1674 图交叉评测全部成功；pooled、暗光、低对比、反光的结束／最佳轮为 19/7、38/26、13/1、38/26。统一 validation 的前景／背景／mIoU 分别为 78.15/86.68/82.41、75.20/85.03/80.11、74.76/84.81/79.78、75.40/86.05/80.73%。反光场景对应专家超过 pooled，其他两场景仍 pooled 领先。[结果](s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/results-epoch-20261004/report.md?versionId=6d321e72-3af1-4775-8ee2-0721d5cad199)
- **互补性：** 三专家全局前景 oracle 为 80.42%，四模型为 81.53%，固定 pooled 为 78.15%；已知场景选同名专家只有 77.71%。逐图平均 IoU 的 61.25/63.47/64.63% 是另一统计口径，不能混比。理想空间不等于实际路由收益。[互补分析](s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/results-epoch-20261004/complementarity.md?versionId=f7118f7f-ff63-4946-a510-806fb468d722)
- **候选删减：** 从三专家 oracle 去掉暗光／低对比，分别损失约 1.53／1.49 个前景 IoU 点；两者得分相关性高不等于收益冗余。保留三专家先验证收益路由，论文还需普通多模型池对照。[删减对照](s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/results-epoch-20261004/pool_ablation.md?versionId=2b5808fe-c3c7-4435-bdb8-91cd56fb2955)
- **10 月 5 日成像机制版本：** 10,800 张增强图、四模型训练和交叉评测均完成；运行根为 `experiments/v1-mechanism-scenes-20261004/`。后续采用该机制版专家开展路由，完整结果和代码见[研究目录](/semantic/entities/projects/cyanobacteria/index.md)。

10 月 3 日授权评测已经使用 test，之后又用于探索性失败分析；后续不能继续称该 test 完全未参与开发。同配方合成扰动的结果不能直接外推真实天气泛化。

## 原型与必要限制

10 月 2 日先生成 20 图 × 三假设 × 三强度的 180 张预览，随后做水华斑块合成小试。部分贴合水色样本较自然，但跨场景配对像贴纸、强颜色匹配降低可见度；本人要求继续专家主线，不以视觉完美作为无限前置条件。[原型与小试](/semantic/entities/projects/cyanobacteria/segmentation/scene-routing.md)

10 月 4 日真实增强样图仍发现人工反光纹理；“专家可能学习程序纹理”属于待验证解释，不是已证实根因。[视觉记录](/episodic/2026/10/04/experiments/cyanobacteria/segmentation/results-epoch-20261004/visual-review.md)

报告同时给前景 IoU、背景 IoU、两类 mIoU，固定相同评测集合并注明选模口径；后续本人要求少报无用方差、聚焦有效对比，完整报告约定由[项目页](/semantic/entities/projects/cyanobacteria-water-bloom-vision.md)维护。
