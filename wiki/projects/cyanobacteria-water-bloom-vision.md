---
type: Project Profile
title: 蓝藻水华图像自适应智能识别模型库及水华面积算法研发
description: 汤少坤学校侧蓝藻项目的范围、职责、验收期限及其与毕业论文创新点的关系
tags: [project, research, computer-vision, cyanobacteria, mae]
aliases: [蓝藻项目, 蓝藻水华项目]
keywords: [蓝藻, 水华, 计算机视觉, 分类模型库, 分割模型库, MAE, Model Adaptive Engine, 动态路由, 面积算法, 项目验收, 毕业论文, 创新点, 两周计划]
status: stable
generated:
  by: lifekernel-wiki/1
  at: 2026-08-27T15:19:16+08:00
sources:
  - id: cyanobacteria-main-project
    resource: conversation://lifekernel/2026-08-14-cyanobacteria-main-project
    author: human:tang-shaokun
  - id: cyanobacteria-personal-responsibility
    resource: conversation://lifekernel/2026-08-14-cyanobacteria-responsibility
    author: human:tang-shaokun
  - id: cyanobacteria-current-planning
    resource: conversation://lifekernel/2026-08-27-academic-state
    author: human:tang-shaokun
  - id: cyanobacteria-implementation-plan
    resource: file:///home/Shaokun.Tang/Documents/蓝藻水华图像自适应智能识别模型库及水华面积算法研发实施方案.docx
    author: project-document
  - id: cyanobacteria-current-full-responsibility
    resource: conversation://lifekernel/2026-08-27-cyanobacteria-full-responsibility
    author: human:tang-shaokun
  - id: cyanobacteria-classification-dataset-audit
    resource: command://ssh/hhu-lab-3090-tsk/2026-08-27-classification-dataset-audit
    author: lifekernel-agent
  - id: cyanobacteria-recepnet-v1-ddp-experiment
    resource: command://ssh/hhu-lab-3090-tsk/2026-08-27-recepnet-v1-ddp-experiment
    author: lifekernel-agent
  - id: cyanobacteria-gpu-training-strategy
    resource: conversation://lifekernel/2026-08-27-cyanobacteria-gpu-training-strategy
    author: human:tang-shaokun
  - id: cyanobacteria-v1-single-gpu-queue-adjustment
    resource: command://ssh/hhu-lab-3090-tsk/2026-08-27-v1-single-gpu-queue-adjustment
    author: lifekernel-agent
---

# 蓝藻水华图像自适应智能识别模型库及水华面积算法研发

截至 2026 年 8 月 27 日，这是汤少坤学校侧的主要项目，计划在 2026 年 12 月验收。项目整体范围包括蓝藻分类、语义分割、专家模型库、动态最优模型选择以及水华面积定量测算。[来源](conversation://lifekernel/2026-08-14-cyanobacteria-main-project) [当前状态来源](conversation://lifekernel/2026-08-27-academic-state)

## 汤少坤的职责

2026 年 8 月 14 日确认的原分工是汤少坤负责分类模型库、分割模型库和 `MAE` 动态路由，数据集、面积测算与系统集成当时没有自动归入其个人职责。[历史来源](conversation://lifekernel/2026-08-14-cyanobacteria-responsibility)

截至 2026 年 8 月 27 日，汤少坤表示当前项目后续工作应已由本人全面负责，后续计划和汇报按实施方案 `3.2—3.5` 全部章节统一推进。黄志文此前完成的分割结果解析、有效像素统计和面积定量计算作为已有项目资产，由汤少坤接收、复现、补充验证并完成接口集成和验收；这不改变历史成果的实际完成人。[来源](conversation://lifekernel/2026-08-27-cyanobacteria-full-responsibility)

## 当前数据口径

截至 2026 年 8 月 27 日，3090 服务器当前分类数据目录实际包含 4161 张图像，五类数量分别为颗粒状 1376、带状 1234、片状 393、片状堆积 92、无蓝藻水华 1066。该数量与实施方案正文中的 4241 张存在 80 张差异，需核查版本变化、样本增删或统计范围后冻结唯一口径。[来源](command://ssh/hhu-lab-3090-tsk/2026-08-27-classification-dataset-audit)

2026 年 8 月 27 日完成一组 RecepNet → V1 顺序迁移实验。RecepNet 1305 对数据使用固定 `1044 train / 261 val`，从 ImageNet 初始化训练 DeepLabV3+ + MiT-B3；采用 2×RTX 3090 DDP，保持 `batch 2 × 2 GPU × accumulate 2 = 8`，在 epoch 76 早停，最佳 epoch 61，验证 mIoU `0.8291`、Macro Dice `0.9054`、前景 IoU `0.7700`、前景 Dice `0.8701`、前景 Precision `0.8505`、前景 Recall `0.8905`。随后使用该 `best.pt` 通过纯权重初始化，在 V1 固定 `960 train / 240 val` 上从 epoch 1 重新训练；V1 使用 GPU 0 单卡和 `batch 2 × accumulate 4 = 8`，在 epoch 43 早停，最佳 epoch 28，验证 mIoU `0.8803`、Macro Dice `0.9361`、前景 IoU `0.8527`、前景 Dice `0.9205`、前景 Precision `0.9111`、前景 Recall `0.9300`。两项 manifest 均为 `success`，`best.pt`、`last.pt` 和固定 split 副本均已保存，队列正常结束；实验不包含 V2、Barrientos、场景增强或 MAE。V1 输出目录为 `checkpoints/exp-20260827-recepnet-to-v1-mitb3-single-s42/`，日志为 `logs/exp-20260827-recepnet-to-v1-mitb3-single-s42.log`。[初始实验来源](command://ssh/hhu-lab-3090-tsk/2026-08-27-recepnet-v1-ddp-experiment) [队列调整来源](command://ssh/hhu-lab-3090-tsk/2026-08-27-v1-single-gpu-queue-adjustment)

历史 V1-only 从 ImageNet 初始化的单卡训练使用相同的 1200 张数据、完全相同的 seed 42 `960/240` 逐图划分、MiT-B3、896 分辨率和有效 batch 8，最佳 epoch 71 的验证 mIoU 为 `0.8987`、Macro Dice 为 `0.9465`。RecepNet → V1 相比它分别低 `0.0184` 和 `0.0104`，因此本次结果没有证明 RecepNet 预训练能提升 V1，反而呈现负迁移或无收益。两次训练仍存在类别权重统计范围和训练脚本修复等实现差异，不能把全部下降严格归因于初始化来源。汤少坤决定不再为该支线补跑统一代码下的 ImageNet → V1 baseline，RecepNet 支线到此结束；后续投入 V2 日期级多场景主线，因此只能保留“当前证据不支持正迁移”，不能形成严格的数据源因果结论。[来源](command://ssh/hhu-lab-3090-tsk/2026-08-27-v1-baseline-comparison) [决定来源](conversation://lifekernel/2026-08-27-cyanobacteria-switch-to-v2-multiscene)

这组 V1 固定划分仍是 seed 42 的逐图随机 80/20，只承担可复现迁移对照，不作为日期或航线隔离的独立测试结论；后续多场景研究仍需另建按采集批次隔离的评估面。

2026 年 8 月 27 日已建立 V2 日期级多场景数据面。V2 的 3200 对图像与掩膜按 `DJI_YYYYMMDD` 提取为 81 个日期组，同一日期不可跨集合；固定 seed 42 划分为 train `2247 张 / 44 日期`、validation `451 张 / 18 日期`、test `502 张 / 19 日期`，约占 `70.22% / 14.09% / 15.69%`。划分同时记录月份、季节、前景比例、M3TD/M30T 相机型号、GPS 位置簇和拍摄段等客观元数据，用于平衡和分析；人工场景字段保持为空，未把亮度或高光阈值当作科研真值。产物位于 `/home/tsk/projects/cyanobacteria_mae/splits/v2-group-s42/`。[来源](command://ssh/hhu-lab-3090-tsk/2026-08-27-v2-grouped-split-and-evaluation)

项目已新增统一的 eval-only 评测入口和显式 `--test-list` 隔离合同。评测按逐图像素 confusion 汇总总体及日期指标，输出 manifest、固定列表、总体结果、逐图结果和逐日期结果；训练入口确认 train、validation、test 无重复、无交集且 test 不进入训练。使用旧 `checkpoints/refine-v2/best.pt` 对新 test 的 502 张图做探索性错误画像，得到 mIoU `0.9219`、Macro Dice `0.9593`、前景 IoU `0.9062`、前景 Dice `0.9508`、前景 Precision `0.9702`、前景 Recall `0.9321`。该 checkpoint 来自旧随机图像级划分，已经见过新 test 中的大部分日期或图像，因此这些数字不是独立日期级测试成绩，只用于定位错误；较差日期包括 `20250503`、`20250401`、`20250723` 和 `20250506`，`20251117` 几乎全背景，前景 IoU 为 0 需单独解释。探索结果位于 `/home/tsk/projects/cyanobacteria_mae/docs/analysis/v2-group-s42-legacy-exploration/test/`。[来源](command://ssh/hhu-lab-3090-tsk/2026-08-27-v2-grouped-split-and-evaluation)

当前首批待人工复核的两个专家方向为：一是反光、风浪、浑浊和低对比薄膜合并的光学水面扰动；二是岸线植被或设施假阳性与稀疏细带、小目标漏检合并的复杂岸线与稀疏边界。2026 年 8 月 28 日，汤少坤进一步明确当前主线应优先转向数据增强，并计划将 V1 与 V2 作为统一训练数据池使用，以避免单一版本在细分场景下数据不足。由于 V1 的 1200 张中有 1186 张与 V2 同名，统一数据池不能简单堆叠为 4400 张；需要先按图像去重、核对重叠样本的两版掩膜口径，为每张图确定唯一正式训练标签，再纳入 V1 独有且合格的样本。日期级隔离和统一评测工具继续沿用，增强只作用于训练集，validation/test 保持原始自然图像。[来源](conversation://lifekernel/2026-08-28-cyanobacteria-v1-v2-augmentation-priority)

2026 年 8 月 27 日进一步核查双卡性能后，确认当前两张 RTX 3090 没有 NVLink，跨卡拓扑为不同 NUMA 节点之间的 `SYS`，正式 RecepNet DDP 的总体吞吐仅约为历史单卡的 `1.33×`；运行时还存在 DataLoader/OpenCV 线程过多、逐 batch GPU/CPU 同步、额外 collective 和 GPU 1 热降频等性能损失。汤少坤据此决定：正在运行的 RecepNet DDP 不重启，后续 V1 迁移及新的蓝藻实验默认采用“一张 GPU 运行一个独立任务”的方式；每个单卡任务恢复 `batch 2 × accumulate 4 = 8` 的有效 batch，固定数据划分、随机种子和评价口径，并隔离 checkpoint 与日志。两张卡用于并发互不依赖的实验；只有单卡无法容纳实验所需的本地 batch，或确需缩短单次实验墙钟时间且经过吞吐基准证明有收益时，才重新使用 DDP；模型本身无法放入单卡时需要模型分片等其他方案，普通 DDP 不能解决。[来源](conversation://lifekernel/2026-08-27-cyanobacteria-gpu-training-strategy) [实施来源](command://ssh/hhu-lab-3090-tsk/2026-08-27-v1-single-gpu-queue-adjustment)

## 与毕业论文的关系

- 汤少坤目前打算将 `MAE` 作为毕业论文的一个主要创新点，但尚未最终确定。[来源](conversation://lifekernel/2026-08-27-academic-state)
- 汤少坤认为当前 `MAE` 的研究深度可能不足，需要在问题定义、方法机制或实验论证上进一步拔高；这是当前判断，不表示已经形成新的技术方案。[来源](conversation://lifekernel/2026-08-27-academic-state)
- 毕业论文要求两个大模块或主要创新点；第二个模块目前没有已确认方案。毕业约束的权威记录见 [`汤少坤`](../identity/tang-shaokun.md)。

## 当前规划任务

截至 2026 年 8 月 27 日，近期优先事项是向老师提交一份以两周为单位的项目实现计划表。老师要求计划逐项对应实施方案章节，汤少坤后续按本人统一负责 `3.2—3.5` 全部任务的口径编制；当前没有已确认的具体提交日期。[来源](conversation://lifekernel/2026-08-27-cyanobacteria-full-responsibility)

汤少坤决定先按两周逐段讨论未来一个半月，优先完成多场景数据、分场景评测和专家训练前置条件；暂不把工时消耗在不影响研究推进的小规模数据数量差异上，也不在专家互补性成立前启动蓝藻 MAE。首个六周计划集中对应实施方案 `3.2.2—3.2.3`、`3.3.2—3.3.3`，并在第三周期完成 `3.3.4` 的启动条件判断。[来源](conversation://lifekernel/2026-08-27-cyanobacteria-multiscene-six-week-plan)

## MAE 命名

项目动态选模机制的正式名称是 `MAE`（Model Adaptive Engine，模型自适应引擎），不是 `MOE`。历史架构图附件只有文件名曾误写为 `MOE技术架构图.pdf`，文档内部标题和实施方案正文均使用 `MAE`；后续检索、分析和写作统一使用 `MAE`。[来源](conversation://lifekernel/2026-08-14-cyanobacteria-main-project)

## MAE 正式技术边界

实施方案将 `MAE` 定义为收益感知的模型路由器，而不是生成分割掩膜的新分割模型。离线阶段让同一图像经过全部候选专家，建立包含 `winner`、`runner-up` 和 `Gain_Delta` 的性能真值矩阵；生产阶段只运行被选中的专家。[来源](file:///home/Shaokun.Tang/Documents/蓝藻水华图像自适应智能识别模型库及水华面积算法研发实施方案.docx)

生产路由输入只能使用部署前可从单张图像取得的亮度、反光、纹理、清晰度、疑似前景统计及分类模型概率等信息。真实掩膜、真实指标、`oracle` 和所有专家的真实结果只能用于离线监督与评估，不能作为生产输入。低置信、分布外或质量异常样本应回退全场景基础模型。[来源](file:///home/Shaokun.Tang/Documents/蓝藻水华图像自适应智能识别模型库及水华面积算法研发实施方案.docx)

MAE 的核心比较对象是固定最佳单专家 `best single`、逐图最优上界 `oracle` 和实际路由结果 `routed`；主要评价动态路由相对固定最佳专家的收益、与理论上界的差距及回退对高损失错误的控制。正式方案没有给出 mIoU、路由收益、面积误差或时延的合同数值阈值。[来源](file:///home/Shaokun.Tang/Documents/蓝藻水华图像自适应智能识别模型库及水华面积算法研发实施方案.docx)

原始实施方案和架构图属于本机项目附件，不复制进 Git。汤少坤的长期身份与研究方向见 [`汤少坤`](../identity/tang-shaokun.md)。
