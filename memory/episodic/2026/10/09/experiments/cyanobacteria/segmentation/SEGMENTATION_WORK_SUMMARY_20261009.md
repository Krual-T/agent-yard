---
type: Research Record
title: "蓝藻项目分割阶段工作整理"
description: "研究记录：蓝藻项目分割阶段工作整理；适用日期与验证范围见正文"
status: draft
sources:
  - id: original-research-record
    resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/cyanobacteria-scene-augmentation/SEGMENTATION_WORK_SUMMARY_20261009.md"
    author: project:lifekernel
generated:
  by: agent:jarvis
  at: "2026-12-15T20:19:15+08:00"
---

# 蓝藻项目分割阶段工作整理

整理日期：2026-10-09。用途：作为后续项目汇报与交付说明的事实底稿。汤少坤本次确认分割部分已基本完成，当前任务转为整理已做工作；本稿依据已有实验归档，不代表重新训练、部署或验收。

本页侧重产物与最终方案；具体尝试、问题、转向以及未采用路线见[探索过程复盘](/episodic/2026/10/09/experiments/cyanobacteria/segmentation/SEGMENTATION_EXPLORATION_PROCESS_20261009.md)。

已完成的主线是：以 V1 蓝藻分割数据为基础，构造成像条件增强数据，训练三个场景专家及混合通用模型，再训练按图像选择专家的 MAE（Model Adaptive Engine），完成分割评测、推理验证和失败分析。

## 1. 数据整理与基础分割实验

- 建立 V1 图像与掩膜清单、日期分组和固定 train / validation / test 划分。当前主线共 1,200 张来源图，分别为 821 / 186 / 193 张，覆盖 17 / 6 / 6 个日期；同一日期和同一来源的增强版本保持在同一集合。
- 建立逐图混淆计数与全局汇总评测，统一报告蓝藻前景 IoU、背景 IoU、二类 mIoU。mIoU 是两类 IoU 的平均，不是逐图 IoU 的平均。
- 完成 resize-only、几何增强、亮度对比度、Gamma 四组基础消融，V1 日期隔离 validation 的前景 IoU 分别为 77.619%、78.044%、77.755%、78.466%。选定 Gamma 组作为 E0 初始化与原始性能参照。
- 前期还完成 RecepNet → V1 迁移实验、V2 日期分组与旧模型错误分析。RecepNet 实验未证明正迁移；后续主线明确收缩为 V1-only。这些历史实验不并入最终三场景测试成绩。

依据：[项目数据与基础实验记录](/semantic/entities/projects/cyanobacteria-water-bloom-vision.md)。不同历史实验使用过不同划分，不能把随机逐图划分的分数与当前日期隔离、增强数据的分数直接排序。

## 2. 三类成像条件增强与完整数据集

围绕蓝藻识别依赖的颜色、纹理和边界信息，实现三类增强，每张来源图生成每类弱、中、强三档，共九个视图。

| 场景 | 已实现的增强 | 目的 |
| --- | --- | --- |
| 低照度与噪声 | 曝光衰减、白平衡变化、shot/read noise、量化 | 模拟光照不足与信噪比下降 |
| 弱藻水分离 | 训练参考图的低频颜色统计迁移、亮度与色度基底/细节处理 | 降低藻体与水面的外观分离度 |
| 镜面反光干扰 | 局部柔边区域中的多尺度随机耀斑、反射辐亮度叠加 | 模拟局部反光遮蔽和对比变化 |

最终机制增强只使用 RGB、强度、随机种子和训练参考图，不把 GT 掩膜输入增强函数，也不改变像素几何。图像与掩膜保持对齐；掩膜只作必要的最近邻缩放。

| 集合 | 来源图 | 每个场景增强图 | 三场景合计 |
| --- | ---: | ---: | ---: |
| train | 821 | 2,463 | 7,389 |
| validation | 186 | 558 | 1,674 |
| test | 193 | 579 | 1,737 |
| 合计 | 1,200 | 3,600 | 10,800 |

保存了来源清单、增强参数、随机种子、训练参考和生成 manifest。前期完成过简单光度增强、斑块复制粘贴预览及旧配方试验；最终主线使用机制增强版本。合成场景标签描述施加的增强类型，不等于真实采集环境的人工场景标注。

依据：[成像机制增强与训练协议](/episodic/2026/10/04/experiments/cyanobacteria/segmentation/MECHANISM_SCENES_V1.md)、[早期增强探索](/semantic/entities/projects/cyanobacteria/segmentation/scene-routing.md)。

## 3. 三专家模型库与混合基线

采用 DeepLabV3+ + MiT-B3，统一从 E0 初始化，完成低照度、弱分离、反光三个专家及 pooled 混合通用模型训练。专家分别使用对应场景的 2,463 张训练图；pooled 使用三场景合计 7,389 张。正式训练输入均为增强图。

训练统一使用 896 crop、有效 batch 8、完整 epoch、验证选模和早停，保存 best / last 权重与训练日志。四模型均完成训练和跨场景评测。

完成了“四模型 × 三场景”对比及逐图互补性分析：不同专家存在相对优势，但同名专家不保证对每张图都最好；弱分离专家在自身验证场景也未超过混合模型。因此后续路由监督使用专家实际分割表现。

pooled 是主要比较基线；最终路由候选仅包含三个专家。E0 承担初始化与历史参照。

依据：[四模型结果](s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/results-mechanism-20261005/report.md?versionId=00dfd406-1b44-44a6-83c7-8399d1f61c49)、[互补性分析](s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/results-mechanism-20261005/complementarity.md?versionId=730049eb-fc91-4f3b-a955-a06379b38038)。

## 4. 逐图性能真值与 MAE 动态路由

已构建每张增强图对应三个专家的性能矩阵，保存 TP、FP、FN、TN、前景 IoU 等信息，为路由提供“谁更好、差多少”的监督。验证和测试另保留 pooled 表现作为对照。

最终一轮采用官方 SigLIP2 Base/16-384 视觉编码器和三专家路由头，两阶段训练：

1. 冻结编码器，使用最好与最差专家前景 IoU 相差至少 5 个百分点的简单样本训练路由头，共 5 轮。
2. 使用全部 7,389 张增强训练图，解冻编码器末端，以低学习率与路由头共同训练 12 轮。

两阶段均使用成对排序损失，专家差距越大，排序错误惩罚越大。前景 IoU 精确相同时比较背景 IoU；两者都相同则允许等价，不强行指定唯一冠军。按验证集汇总前景 IoU 选择权重，最终选中 5+12 轮。

推理链路为 RGB 图像 → 路由特征与专家选择 → 执行一个被选专家 → 分割掩膜。已有 RGB 到单专家掩膜的路径验证；最终一轮完成完整 RGB validation 复评、缓存选择核对及 test 评测。当前评测使用 896 中心 ROI，不能直接等同于任意原始全幅或整湖面积测量。

依据：[标准数据划分上的性能路由](/episodic/2026/10/07/experiments/cyanobacteria/segmentation/ROUTER_SPLIT_TRAINING_20261007.md)、[最终并列监督版本](/episodic/2026/10/07/experiments/cyanobacteria/segmentation/ROUTER_TIES_20261007.md)。标准划分文档中的早期场景预训练初始化已由最终版本的官方初始化替代。

## 5. 对照实验、训练诊断与失败分析

| 已完成的工作 | 得到的认识或处理结果 |
| --- | --- |
| ResNet18、MiT-B3、SigLIP2 路由特征对照 | 在当时开发协议下保留 SigLIP2 继续推进；历史开发分数不冒充最终 test 分数 |
| 场景预训练、直接场景路由与性能路由比较 | 场景识别能力与最佳专家选择能力不同，最终训练直接使用专家表现监督 |
| 两阶段课程与选模修正 | 从只看前两名差距改为最好与最差差距；实际路由分割 IoU 参与选模 |
| 成对排序与代价敏感 CE 对照 | 新 CE 未带来更好测试表现，未作为最终损失 |
| 编码器冻结、原学习率、低学习率三组对照 | 补齐同目标 train/validation loss、错选代价、IoU 与逐图记录；训练拟合提升未同步转化为验证提升 |
| 像素收益 TP−λFP 监督对照 | 完成训练但未改善，选模退回阶段一的起点，未替换现有方案 |
| 前景并列补背景监督 | 补齐 263 张训练图的部分排序信息；最终与旧低学习率版基本持平 |
| 失败样本可视化及误差分解 | 核对 RGB、GT、专家掩膜，定位大面积误报、漏检、有好专家却错选和所有专家均差等情况 |
| 理想专家选择口径核对 | 区分逐图最高 IoU 选择与全局汇总 IoU 最优选择，修正此前混用“理论上限”的解释 |

路由训练早期探索过六日期交叉验证，最终已改为固定 7,389 / 1,674 / 1,737 的 train / validation / test 流程。没有将旧六折结果与最终测试结果混为同一实验。

详细依据：[骨干对照](/episodic/2026/10/06/experiments/cyanobacteria/segmentation/ROUTER_ADAPTED_BACKBONES_20261006.md)、[场景预训练](/episodic/2026/10/07/experiments/cyanobacteria/segmentation/ROUTER_SCENE_PRETRAIN_RESULTS_20261007.md)、[课程与损失对照](/episodic/2026/10/07/experiments/cyanobacteria/segmentation/ROUTER_COST_CURRICULUM_RUN_20261007.md)、[解冻诊断](/episodic/2026/10/07/experiments/cyanobacteria/segmentation/ROUTER_DIAGNOSTIC_TRAINING_20261007.md)、[像素收益实验](/episodic/2026/10/07/experiments/cyanobacteria/segmentation/ROUTER_UTILITY_20261007.md)、[失败分析](/episodic/2026/10/07/experiments/cyanobacteria/segmentation/ROUTER_FAILURE_ANALYSIS_20261007.md)。

## 6. 最终阶段结果与交付依据

以下结果来自同一批 1,737 张三场景增强 test 图，对应 193 张来源图；每个场景 579 张。指标由全集合像素混淆计数汇总。

| 方法 | 前景 IoU | 背景 IoU | mIoU |
| --- | ---: | ---: | ---: |
| pooled 混合通用模型 | 73.07493% | 82.56044% | 77.81769% |
| 旧低学习率路由 | 75.71949% | 84.76899% | 80.24424% |
| 最终一轮：前景并列补背景 | **75.73078%** | **84.78083%** | **80.25580%** |

最终一轮较混合模型前景 IoU 提高 **2.65585 个百分点**，mIoU 提高 **2.43811 个百分点**。相对旧低学习率版仅提高约 0.011 个百分点，按基本持平表述。

| 场景 | 混合模型前景 IoU | 最终路由前景 IoU |
| --- | ---: | ---: |
| 低照度与噪声 | 74.64% | 77.66% |
| 弱藻水分离 | 71.28% | 72.98% |
| 镜面反光干扰 | 73.36% | 76.72% |

可用于汇报的结论：**完成了面向三类成像条件的蓝藻分割专家模型库及自适应选择流程，在当前 V1 三场景增强测试集上，动态路由较混合通用模型取得更高的整体及三场景前景 IoU。**

需要同时保留的事实边界：

- validation 上最终路由前景 IoU 为 77.53674%，混合模型为 77.91345%，路由低约 0.38 个百分点；不宣称所有集合均优于混合。
- 当前 test 已用于探索性失败分析和后续方法讨论，不称为整个开发过程完全未触碰的盲测集。
- 本轮规则的真值选择参照为 78.22305%，全局前景最优 oracle 为 80.96183%；它们都使用真实标注，不是实际部署路由成绩。
- 分割阶段完成不自动代表分类、实际水华面积算法、系统集成或合作方验收完成。像素占比误差也不等于有地理标定的实地面积误差。

主要产物包括增强生成器与协议、数据来源清单、四个分割模型权重、性能真值矩阵、路由训练与推理代码及权重、逐图预测、整体与场景分项结果、训练曲线和失败样图。代码及精确聚合结果在本研究目录；完整数据与权重按已有记录保存在实验室服务器项目 `/home/tsk/projects/cyanobacteria_mae`。

最终路由权重记录位置：该服务器项目的 `experiments/router-ties-20261007/router/router.pt`。专家权重记录位置：`checkpoints/exp-20261004-v1-mechanism-{dark_shadow,low_contrast,glare_wave}/`。本次未重新连接服务器核验文件或制作独立部署包；最终版本的端到端耗时和正式交付包仍需在交付材料中单独落实，不能用旧版路由编码器耗时代替。

数值依据：[最终结果](/episodic/2026/10/07/experiments/cyanobacteria/segmentation/ROUTER_TIES_20261007.md)、[混合基线三场景测试结果](/episodic/2026/10/07/experiments/cyanobacteria/segmentation/ROUTER_DIAGNOSTIC_TRAINING_20261007.md)。对话依据：用户提供的“回忆蓝藻项目规划”历史对话（`01a0fac0-7f86-7822-99f5-0c241cd486cd`，本次已实读）及 2026-10-09 本人确认。
