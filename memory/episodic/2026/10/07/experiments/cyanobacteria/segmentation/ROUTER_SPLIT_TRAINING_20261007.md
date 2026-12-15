---
type: Research Record
title: "增强训练集上的性能路由"
description: "研究记录：增强训练集上的性能路由；适用日期与验证范围见正文"
status: draft
sources:
  - id: original-research-record
    resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/cyanobacteria-scene-augmentation/ROUTER_SPLIT_TRAINING_20261007.md"
    author: project:lifekernel
generated:
  by: agent:jarvis
  at: "2026-12-15T19:39:58+08:00"
---

# 增强训练集上的性能路由

2026-10-07，按用户确认的 train / validation / test 流程执行。固定现有三个场景专家，使用完整增强训练集学习逐图专家选择；不再将增强 validation 切成六折作为路由训练集。

**后续状态（2026-10-07）：** 本流水线已经全部完成，日志末尾为 `SPLIT_ROUTER_COMPLETE`，test矩阵和评测均已生成。以下“尚未评测／刚启动”描述保留为当时的运行记录；最新两组官方初始化对照见[课程与代价训练记录](/episodic/2026/10/07/experiments/cyanobacteria/segmentation/ROUTER_COST_CURRICULUM_RUN_20261007.md)。后续主报告不再展示方差或例行置乱统计。

## 数据与监督

| 用途 | 增强图 | 独立来源 | 拍摄日期 |
| --- | ---: | ---: | ---: |
| 训练 | 7,389 | 821 | 17 |
| 验证、选模 | 1,674 | 186 | 6 |
| 最终测试 | 1,737 | 193 | 6 |

只用 V1 机制增强数据。每个来源包含暗光、弱分离、反光三场景各三个强度；不混未经增强的原图。既有划分按日期隔离，同一来源的九张图留在同一集合。

三个专家的 best 权重保持固定。对训练图分别计算三专家分割混淆计数和前景 IoU，形成性能监督；这些包含专家在自身训练图上的表现，不称为未见样本性能。验证与测试矩阵另含 pooled，仅用于比较，不加入路由候选。

## 训练与选模

使用已经完成增强 train 场景预训练的 SigLIP2 Base/16-384 编码器；性能路由头重新初始化为 768→128→3。输入仍为与专家相同的 896 中心 ROI，再缩放为 384。

1. 第一阶段固定编码器，从训练集中按各赢家的 top2 差距选择容易样本，最多15轮训练路由头，学习率 1e-3。
2. 第二阶段使用全部7,389张训练图，解冻 SigLIP 最后两个 block、输出归一化和 attention pooling；编码器学习率 1e-5、头 1e-4，最多35轮。
3. 两阶段均沿用三对专家实际 IoU 差加权的 pairwise 损失。阈值和损失归一化只由训练集计算。有效 batch64，AdamW，patience8。
4. 用固定增强 validation 上路由输出的聚合前景 IoU 选模，同分比较 CE。第二阶段包含继承权重的 epoch0，可保留未继续微调的结果。不做交叉验证或选轮后重拟合。

完整编码器和头保存为可部署权重。测试在训练选模成功后执行，不参与课程、梯度、早停或候选修改。场景直接路由作为固定对照，在相同 validation 和 test 上一起报告。

## 评测

报告整体和三场景前景 IoU、背景 IoU、两类 mIoU；比较性能路由、直接场景路由、pooled、固定单专家、已知场景选同名专家，以及三专家 oracle。

沿用选择次数、概率／one-hot方差、错选代价和1000次同日期源图九视图整块置乱，检查逐图选择相对场景规则的收益。置乱参考范围不作为多次训练方差或泛化置信区间。

记录这一步时，本轮机制增强 test 尚未评测；历史旧配方曾使用相同来源的 test，因此不宣称这些源图从未参与过历史开发。

## 运行位置

- 服务器项目：`/home/tsk/projects/cyanobacteria_mae`
- 代码快照：`experiments/router-split-code-20261007/`
- 本轮根目录：`experiments/router-split-20261007/`
- 训练矩阵：`train-matrix/performance_matrix.jsonl`
- 验证矩阵：`validation-matrix/performance_matrix.jsonl`，复用现有四模型预测并校验覆盖。
- 测试矩阵：`test-matrix/performance_matrix.jsonl`，选模成功后生成。

2026-10-07 已启动训练矩阵推理及自动后续队列，监督进程初始 PID 为2789793，恢复时必须实时核对。`pipeline.log` 记录训练、两路验证对照、测试矩阵、两路测试对照、1000次选择置乱和RGB烟测；成功结束标志为 `SPLIT_ROUTER_COMPLETE`，失败标志为 `SPLIT_ROUTER_FAILED`。

18:04确认三专家训练矩阵全部生成：7,389视图、821来源、17日期，专家赢家数量暗光3,520、弱分离1,925、反光1,944。矩阵阶段成功退出，队列已进入SigLIP特征提取。训练性能监督不含pooled。尚无本轮正式训练成绩。

输出为 `router/router.pt`、`router/train-diagnostic/`、`validation-{performance,scene_direct}/`、`test-{performance,scene_direct}/`、`selection/`。训练器在磁盘映射缓存中保存固定前缀，按批传入GPU，避免整份缓存同时占据主存和显存。

实现验证：新验证矩阵与旧1674行矩阵逐项相同；缓存跨集合边界、乱序、重复索引与普通Tensor一致，head/tail梯度一致。隔离GPU烟测使用18张validation图验证两阶段代码路径及保存／读取，不作为正式训练结果；实际执行1+1轮后选出1+0，证明微调退化时保留epoch0，缓存与完整RGB路径最大logit差为0。烟测目录为远端 `experiments/router-split-smoke-aam0h5uw/`。

不得把已有场景预训练或旧六折成绩称作本轮结果。本轮正式训练与测试成绩以新目录最终产物为准。
