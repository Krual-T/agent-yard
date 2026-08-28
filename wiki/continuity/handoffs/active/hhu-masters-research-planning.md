---
type: Continuity Handoff
title: 河海硕士学业与蓝藻项目规划
description: 恢复汤少坤当前培养阶段、蓝藻项目两周计划、论文创新点和专利任务的规划上下文
tags: [continuity, education, research, cyanobacteria, thesis, patent]
status: stable
generated:
  by: lifekernel-continuity/1
  at: 2026-08-27T15:19:16+08:00
sources:
  - id: current-academic-and-project-planning
    resource: conversation://lifekernel/2026-08-27-academic-state
    author: human:tang-shaokun
  - id: proposal-deadline-and-short-term-research-plan
    resource: conversation://lifekernel/2026-08-27-proposal-planning
    author: human:tang-shaokun
  - id: later-thesis-milestones
    resource: conversation://lifekernel/2026-08-27-thesis-milestones
    author: human:tang-shaokun
  - id: mae-server-audit
    resource: command://ssh/hhu-lab-3090-tsk/2026-08-27-mae-audit
    author: lifekernel-agent
  - id: cyanobacteria-implementation-plan-review
    resource: file:///home/Shaokun.Tang/Documents/蓝藻水华图像自适应智能识别模型库及水华面积算法研发实施方案.docx
    author: project-document
  - id: cyanobacteria-recent-thread-and-repository-audit
    resource: command://ssh/hhu-lab-3090-tsk/2026-08-27-recent-thread-repository-audit
    author: lifekernel-agent
  - id: teacher-biweekly-plan-requirement
    resource: conversation://lifekernel/2026-08-27-teacher-biweekly-plan
    author: human:tang-shaokun
  - id: cyanobacteria-current-full-responsibility
    resource: conversation://lifekernel/2026-08-27-cyanobacteria-full-responsibility
    author: human:tang-shaokun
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

# 河海硕士学业与蓝藻项目规划

## 当前阶段

截至 2026 年 8 月 27 日，汤少坤正在暑假，9 月开学。当前学校侧主要投入是[蓝藻水华智能识别项目](../../../projects/cyanobacteria-water-bloom-vision.md)，该项目计划在 2026 年 12 月验收。

三年制专业硕士和已确认毕业约束见[身份页](../../../identity/tang-shaokun.md)：毕业论文需要两个大模块或主要创新点，另需一项发明专利获得受理。

计划于 2026 年 11 月进行开题，因此需要在 2026 年 10 月 31 日前确定毕业论文两个大模块的方案。具体开题日期尚未确认。[来源](conversation://lifekernel/2026-08-27-proposal-planning)

开题之后还存在中期答辩和最终盲审等培养节点；截至 2026 年 8 月 27 日，具体时间尚未确认。[来源](conversation://lifekernel/2026-08-27-thesis-milestones)

## 近期必须推进的事项

1. 优先完成并向老师提交以两周为单位的项目实现计划表；老师要求计划逐项对应《蓝藻水华图像自适应智能识别模型库及水华面积算法研发实施方案》的章节和任务，以便核对。当前没有已确认的具体提交日期。[来源](conversation://lifekernel/2026-08-27-teacher-biweekly-plan)
   - 当前按汤少坤统一负责实施方案 `3.2—3.5` 全部后续工作的口径编制。黄志文此前完成的面积测算作为已有成果由汤少坤接收、复现、补充验证并完成集成，不再把后续任务分派给原方案署名人员。[来源](conversation://lifekernel/2026-08-27-cyanobacteria-full-responsibility)
2. 在 2026 年 10 月 31 日前完成相关论文收集与研究脉络整理、候选创新点筛选、算力约束评估和初步实验，最终冻结两个论文大模块的方案。
3. 让计划表同时覆盖项目验收成果、论文问题与实验沉淀，避免只形成工程功能清单。
4. 重新定义 `MAE` 的研究问题和验证方法。汤少坤目前倾向将其作为一个创新点，但认为现有方案偏弱，尚未决定如何拔高。
5. 识别第二个能够独立成章、又能与 `MAE` 形成整体论文主线的大模块或创新点。
6. 选择适合申请发明专利的技术方案，并把交底、撰写和受理周期纳入总计划。
7. 后续取得培养时间表后，把中期答辩、最终盲审及其他正式节点反推到实验冻结、论文初稿和专利受理的内部截止日期。

## 当前边界

- `MAE` 是候选创新点，不是已经确定或足以支撑论文的结论。
- 第二个论文模块尚未确定。
- 不知道两周计划表的提交日期、11 月开题的具体日期、中期答辩和最终盲审日期、老师对验收成果的具体要求，也不知道发明专利受理的校内最晚时间。
- 已记录的学校侧实验资源包括 2×RTX 3090 24GB 和 2×A100 80GB，模型级实验算力预计较充足；权威设备信息见[设备与访问](../../../infrastructure/devices-and-access.md)。实际排队、配额、存储和持续可用性仍需在排期前核对。
- 后续制定详细计划前，应先盘点现状和明确验收口径；没有这些信息时只能形成阶段骨架，不能承诺具体模型指标。

## 2026 年 8 月 27 日 MAE 实现核查

水葫芦项目位于 3090 服务器的 `/home/tsk/projects/water_hyacinth_mae`。当前 MAE 是五个语义分割专家的图像级路由器，已经形成性能真值矩阵、数据切分、路由特征、MLP/XGBoost 训练、`routed`/`best single`/`oracle` 评估和低置信回退的工程闭环。[来源](command://ssh/hhu-lab-3090-tsk/2026-08-27-mae-audit)

现有水葫芦证据不能表述为“可部署 MAE 已验证成功”：

- 性能真值矩阵包含 956 张图，Mask2Former 在 768 张图上获胜，约占 80.3%，专家池存在明显单强专家主导。
- 报告中 CE 平均约 `+0.0098`、Focal 平均约 `+0.0108` 的多随机种子正增益实验，实际将五个专家的真实前景 IoU 作为 `feature_cols`。这些值部署前不可获得，属于答案泄漏，只能证明路由闭环和上限代理可学习。
- 可部署手工图像特征的现有代表实验相对固定最佳专家增益为 `0`；较稳的 SigLIP 实验约为 `-0.0029`，尚未证明生产路由能稳定超过最佳单专家。
- 2026 年 8 月 27 日补跑的纯 SigLIP 特征加 regret loss 实验在 146 张测试图上全部选择 Mask2Former，`routed` 与 `best single` 相同，增益为 `0`。这进一步表明只更换损失目标不能在当前专家池和 SigLIP 表征中创造可用路由信号。
- 水葫芦确实完成过五个专家的差异化增强再训练：每个专家使用不同的亮度、对比度、饱和度、色相和 Gamma 参数，并在原图、亮度升降、Gamma 明暗和降低饱和度等合成扰动上进行完整复测。该实验使用的是同一基础数据集上的不同人工光度增强，不是按真实采集场景分组形成的独立专家数据集。
- 差异化专家实验虽然将路由增益放大到约 `+0.0656`，但固定最佳专家绝对得分降至约 `0.4186`，并继续使用真实专家 IoU 输入；它只说明扩大专家差异能够扩大路由空间，不能证明部署价值。绝对精度下降也不能全部归因于专家化：差异化配置禁用了预训练并统一只训练 1200 iteration，而原模型配置继承的日程显著更长，因此结果同时混入了从头短训和增强强度过大的影响。
- 现有回退扫描在测试集上选择阈值，正式实验应在验证集选择阈值，再对测试集评估一次。

蓝藻项目位于 `/home/tsk/projects/cyanobacteria_mae`，截至核查时尚未实现 MAE。当前已有 DeepLabV3+ 与 MiT-B3 编码器的单专家训练入口、v1 1200 组图像与掩膜、v2 3200 组、RecepNet 1305 组，以及四组已结束的训练结果；最佳现有验证 mIoU 约为 `0.9065`。当前仍缺少按日期或航线分组的固定无泄漏划分、统一逐图专家评估、场景分桶、真实互补专家、蓝藻性能真值矩阵、部署特征及完整路由闭环。[来源](command://ssh/hhu-lab-3090-tsk/2026-08-27-mae-audit)

进一步核查蓝藻项目最近两个实质性 Codex 会话和服务器现场后，确认近期工作顺序为：2026 年 8 月 12—15 日完成训练工程化、断点恢复、任务队列及四组 v1/v2 训练；2026 年 8 月 19—20 日完成 MAE 迁移 TODO、RecepNet 数据整理和 Barrientos 风格真实水华块合成 smoke test。2026 年 8 月 20 日之后蓝藻目录没有新的代码或训练产物。两张 RTX 3090 在 2026 年 8 月 27 日核查时均空闲。[来源](command://ssh/hhu-lab-3090-tsk/2026-08-27-recent-thread-repository-audit)

当前数据与工程存在四项会影响后续所有结论的前置问题：

- v1 的 1200 张图与 v2 有 1186 个同名图像重叠，不能把 v1 当作 v2 的独立外部测试集；两版掩膜还存在明显标注口径差异。
- v1 可按 29 个采集日期分组，v2 可按 81 个日期分组，文件名足以先建立日期级隔离；正式划分仍应尽量补充航线或采集批次信息。
- 蓝藻目录不是 Git 仓库，实验代码和配置缺少可审计版本历史。
- 数据区已有 ConvNeXtV2 五分类 checkpoint、ONNX 和评估结果，随机验证 Macro-F1 约 `0.7554`、蓝藻存在判断准确率约 `0.9551`，但项目目录中没有找到对应分类训练源码；当前产物使用“颗粒状、带状、片状、片状堆积、无蓝藻水华”五类，与历史文档中曾讨论的四类口径存在待确认冲突。

此外，现有分割训练脚本的 `--resume` 只加载模型权重和累计 epoch，不恢复 optimizer、scheduler、scaler 或历史早停状态。它适合故障后近似续训，但不适合作为场景专家的清晰初始化接口；正式实现应另设 `--init-weights`，让新实验从 epoch 1、独立优化器与独立 run manifest 开始。

## RecepNet → V1 双卡顺序实验

2026 年 8 月 27 日，汤少坤决定把 RecepNet 全量训练及其到 V1 的权重迁移作为一组独立实验：先用 RecepNet 固定 `1044/261` 划分从 ImageNet 初始化训练，再用第一项的 `best.pt` 通过 `--init-weights` 在 V1 固定 `960/240` 划分上从 epoch 1 重新训练；不重训 V2，也不混入 Barrientos、场景增强或 MAE。[来源](command://ssh/hhu-lab-3090-tsk/2026-08-27-recepnet-v1-ddp-experiment)

训练入口已增加固定 split、完整 `--resume` 与纯权重 `--init-weights` 语义，并修正双卡 DDP 的梯度累积、最后不足累积窗口、encoder 解冻后重建 reducer、非等长验证、rank 0 独占写入和跨 rank 指标汇总。类别权重只从训练 split 统计，并兼容 RecepNet 的 `0/1` 掩膜。两套 split 均已验证无重复、无交集且完全覆盖；正式分辨率双卡 smoke 已通过前向、反向、自动梯度同步、checkpoint 保存和 RecepNet 261 张验证样本无重复统计。[来源](command://ssh/hhu-lab-3090-tsk/2026-08-27-recepnet-v1-ddp-experiment)

正式独立队列于 2026 年 8 月 27 日 17:10 启动，PID 为 `2177432`，队列文件为 `/home/tsk/projects/cyanobacteria_mae/queues/exp-20260827-recepnet-to-v1.commands`。RecepNet 在 epoch 76 早停并成功结束，最佳 epoch 61，验证 mIoU `0.8291`、Macro Dice `0.9054`、前景 IoU `0.7700`、前景 Dice `0.8701`、前景 Precision `0.8505`、前景 Recall `0.8905`。队列随后自动启动 V1，V1 在 epoch 43 早停，最佳 epoch 28，验证 mIoU `0.8803`、Macro Dice `0.9361`、前景 IoU `0.8527`、前景 Dice `0.9205`、前景 Precision `0.9111`、前景 Recall `0.9300`。两项 manifest 均为 `success`，`best.pt` 和 `last.pt` 均存在，队列于 21:17 正常结束，两张 3090 已空闲。[来源](command://ssh/hhu-lab-3090-tsk/2026-08-27-recepnet-v1-ddp-experiment)

V1 原队列命令也是 2×3090 DDP。2026 年 8 月 27 日在 RecepNet 仍运行、队列文件描述符尚停在第三行起点时，只替换了尚未读取的 V1 命令：改为 `CUDA_VISIBLE_DEVICES=0` 的单卡训练，使用 `batch 2 × accumulate 4 = 8`，保留固定 split、seed 42、学习率、模型和其他训练口径。运行中的 RecepNet 两个 rank、文件前两行、队列 inode 和读取偏移均未改变；原队列文件另存为 `queues/exp-20260827-recepnet-to-v1.commands.before-v1-single-gpu`。V1 已按此命令成功运行，manifest 确认 `world_size=1`、`mode=init_weights`、`start_epoch=1`，输出位于 `checkpoints/exp-20260827-recepnet-to-v1-mitb3-single-s42/` 和 `logs/exp-20260827-recepnet-to-v1-mitb3-single-s42.log`。[来源](command://ssh/hhu-lab-3090-tsk/2026-08-27-v1-single-gpu-queue-adjustment)

历史 V1-only 从 ImageNet 初始化的单卡训练与本次迁移实验使用完全相同的 seed 42 `960/240` 划分、模型、分辨率和有效 batch，最佳验证 mIoU `0.8987`、Macro Dice `0.9465`；本次 RecepNet → V1 分别为 `0.8803` 和 `0.9361`，低 `1.84` 和 `1.04` 个百分点。当前证据不支持 RecepNet 预训练改善 V1，候选解释包括数据域差异导致的负迁移；但历史基线与当前脚本在类别权重统计范围和若干训练修复上存在差异，不能严谨归因。汤少坤决定不再补跑统一代码下的 ImageNet → V1 baseline，RecepNet 支线结束，直接转入 V2 日期级多场景主线。[来源](command://ssh/hhu-lab-3090-tsk/2026-08-27-v1-baseline-comparison) [决定来源](conversation://lifekernel/2026-08-27-cyanobacteria-switch-to-v2-multiscene)

这组 V1 划分按既定 seed 42 逐图随机 80/20 固定，适合复现实验和迁移对照，但没有解决日期、航线或相邻帧隔离问题，不能替代后续多场景主线所需的真实分组评估。

当前双卡实现已经确认是真正 DDP，采样、梯度累积、解冻后 reducer 重建和验证汇总均正确；性能问题不影响当前实验的科研有效性。但两张 3090 跨不同 NUMA 节点、没有 NVLink，RecepNet DDP 总吞吐约为历史单卡的 `1.33×`，并叠加 DataLoader/OpenCV 线程过多、逐 batch host 同步、额外 collective、519 MB checkpoint 同步保存和 GPU 1 热降频。汤少坤决定不重启正在运行的 RecepNet DDP；V1 及后续实验默认一张 GPU 运行一个独立实验，两张卡并发不同任务，单卡使用 `batch 2 × accumulate 4 = 8` 保持有效 batch 一致。存在权重依赖的实验仍放在同一队列顺序执行，独立的基线、数据增强或专家实验分配到另一张卡；仅在单卡无法容纳所需本地 batch，或实测 DDP 对单任务有足够收益时再使用 DDP。普通 DDP 会在各卡复制完整模型，不能解决模型本身无法放入单卡的问题。[来源](conversation://lifekernel/2026-08-27-cyanobacteria-gpu-training-strategy) [实施来源](command://ssh/hhu-lab-3090-tsk/2026-08-27-v1-single-gpu-queue-adjustment)

## V2 日期级多场景数据与评测底座

2026 年 8 月 27 日已完成 V2 固定日期级数据面：3200 对样本、81 个日期，按日期不可拆分为 train `2247 / 44 日期`、validation `451 / 18 日期`、test `502 / 19 日期`，比例约为 `70.22% / 14.09% / 15.69%`。三份图像列表和日期列表无重复、无交集并完整覆盖全集；M3TD/M30T 设备在三个集合均有覆盖。`scene_index.csv` 记录原始 image ID、日期时间、相机、GPS 位置簇、拍摄段、前景比例、空/满掩膜和光学统计，并保留空白的人工多标签场景字段。产物位于 `/home/tsk/projects/cyanobacteria_mae/splits/v2-group-s42/`。[来源](command://ssh/hhu-lab-3090-tsk/2026-08-27-v2-grouped-split-and-evaluation)

项目已实现统一 eval-only 入口和显式 test 隔离。使用旧随机图像级 V2 checkpoint 对新 test 的 502 张图做探索性画像，结果为 mIoU `0.9219`、Macro Dice `0.9593`、前景 IoU `0.9062`、前景 Dice `0.9508`、前景 Precision `0.9702`、前景 Recall `0.9321`；较差日期为 `20250503`、`20250401`、`20250723`、`20250506`，另有几乎全背景的 `20251117` 需单独解释。该 checkpoint 已见过新 test 中的大部分图像或日期，结果只用于错误挖掘，不能称为日期级独立测试成绩。完整输出位于 `/home/tsk/projects/cyanobacteria_mae/docs/analysis/v2-group-s42-legacy-exploration/test/`。[来源](command://ssh/hhu-lab-3090-tsk/2026-08-27-v2-grouped-split-and-evaluation)

当前两个待人工复核的专家候选为：光学水面扰动，以及复杂岸线与稀疏边界。2026 年 8 月 28 日，汤少坤纠正当前推进重点：后续基础数据不只使用 V2，而是将 V1 与 V2 整理为统一训练数据池，并把近期主要投入放在数据增强实验。V1/V2 有 1186 个同名图像，不能直接按 1200+3200 叠加；应先按原图去重、解决重复图像的掩膜版本冲突、纳入 V1 独有合格样本，再按日期冻结训练、validation 和 test。增强只从训练样本在线或离线派生，validation/test 不做场景增强；正式训练继续使用 `batch 2 × accumulate 4 = 8`，不使用 DDP。[来源](conversation://lifekernel/2026-08-28-cyanobacteria-v1-v2-augmentation-priority)

实施方案中的蓝藻 MAE 比水葫芦现有验证更完整：先形成全场景基础模型与强反光、暗光、浑浊、风浪、稀疏边界等场景专家，再使用单图可部署特征进行收益感知路由，低置信或异常输入回退基础模型。方案的真正研究难点是形成不牺牲绝对精度的专家互补性、让部署特征跨场景泛化，并证明回退能够降低高损失错误。[来源](file:///home/Shaokun.Tang/Documents/蓝藻水华图像自适应智能识别模型库及水华面积算法研发实施方案.docx)

## 下一步建议

2026 年 8 月 27 日，汤少坤决定先按两周逐段讨论未来一个半月，不再一次排到 12 月；这一阶段不把精力放在不影响研究推进的小规模数据数量差异上，优先建立多场景数据、评测和专家训练条件。面积算法接管、系统集成和部署仍属于本人后续责任，但不占未来六周主线。[来源](conversation://lifekernel/2026-08-27-cyanobacteria-multiscene-six-week-plan)

未来三个两周周期按以下主线讨论和推进；老师版计划仍逐项对应实施方案：

| 周期 | 项目交付 | 论文与决策 |
| --- | --- | --- |
| 8 月 28 日—9 月 10 日 | 对应 `3.2.2`、`3.2.3` 和 `3.3.2`：以 V2 的 81 个日期批次为真实数据主池，每批抽取代表样本形成多标签场景地图；整批隔离训练、场景验证和测试；结合逐图结果定位眩光风浪、浑浊低对比、岸线植被、稀疏薄膜、小或狭长形态、重度大片等场景错误 | 形成日期批次级场景索引、分组规模、代表样本、基础模型场景指标和数据缺口；从真实错误中确定两个优先专家方向 |
| 9 月 11 日—9 月 24 日 | 对应 `3.2.3`、`3.3.2`、`3.3.3`：实现固定列表、统一逐图评测、场景或日期均衡采样和干净的基础权重初始化；先比较 V2-only 与 V2+RecepNet，再围绕最差场景筛选轻量可解释增强 | 得到可复现的全场景基线和数据源对照，冻结 1 个多场景训练组合和 2 个专项专家方向；不把 Copy-Paste 作为首月主线 |
| 9 月 25 日—10 月 8 日 | 对应 `3.3.3`、`3.3.4` 前置判断：从同一强基线训练 1 个多场景鲁棒模型和 2 个专项专家，以真实场景重采样、受控增强和专项微调为主；RecepNet 与 Copy-Paste 只作对照或缺口补充 | 得到首批专家候选和逐图专家矩阵，计算 winner、best single 和 oracle；只有稳定互补和 oracle 空间成立，下一周期才进入 MAE 路由开发 |

内部决策门槛建议为：专家只有在真实目标场景稳定提升且总体指标基本不退化时才入池；若 validation 上 `oracle-best single` 小于约 1 个百分点、第二专家胜出比例低于约 10%，或收益主要来自少量异常样本，则暂停路由器训练，先重做专家池；MAE 只有在可部署特征下超过最佳固定模型，或在主指标基本持平时显著减少高损失错误，才适合作为开题中的大模块。
