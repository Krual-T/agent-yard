---
type: Research Record
title: "路由为何很早达到最好成绩"
description: "研究记录：路由为何很早达到最好成绩；适用日期与验证范围见正文"
status: draft
sources:
  - id: original-research-record
    resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/cyanobacteria-scene-augmentation/ROUTER_LEARNING_DIAGNOSIS_20261007.md"
    author: project:lifekernel
generated:
  by: agent:jarvis
  at: "2026-12-15T20:14:31+08:00"
---

# 路由为何很早达到最好成绩

2026-10-07，用户要求明确“上一版”，并分析早停原因与下一步应观察的数据。本次使用已有训练日志、固定专家train/validation矩阵和最终选定权重的逐图预测；未重新训练、未根据test选择新参数。

## 上一版的准确含义

`experiments/router-split-20261007/router/router.pt`：SigLIP先在V1增强train上学习场景分类，随后丢弃scene head，随机初始化性能路由头；旧top2课程选3,027张，第二阶段全部7,389张；两阶段都是pairwise路由损失。阶段二尝试联合微调8轮，最终选12+0，所以保留的是场景预训练编码器＋性能头，不是完全未微调的官方SigLIP。

本轮两组取消scene初始化、使用range课程3,378张，第二阶段仍全部7,389张。pairwise和cost CE之间只有损失不同；本轮与旧版之间同时改变初始化和课程，不能将其差异单独归因给某一项。

## 已经查明的现象

### 早停按规则执行，但不能据此认定模型已充分收敛

| 版本 | 第一阶段实际轮数／选中 | 第二阶段实际轮数／选中 | 最后一轮使用的学习率占初始比例 |
| --- | --- | --- | ---: |
| 上一版 | 15／12 | 8／0 | 91.4% |
| 本轮pairwise | 13／5 | 12／4 | 79.8% |
| 本轮cost CE | 15／11 | 9／1 | 88.9% |

早停依据validation聚合前景IoU，CE只用于完全同分，patience8。没有发现计数错误。选中第1或4轮不等于只训练1或4轮；之后均又观察8轮。35轮cosine计划在第9／12轮尚未显著降低学习率，这允许“较低学习率是否能恢复验证表现”作为待验证假设，不能宣称一定会恢复。

学习曲线已生成：远端 `experiments/router-learning-diagnosis-20261007-v3/learning_curves.png`，本地预览 `tmp/router-learning-diagnosis-20261007/learning_curves.png`。三列分别旧版、本轮pairwise、本轮cost CE；上行为各自训练损失，下行为同一validation的fgIoU。绿色线为选中轮次，灰线为pooled。不同objective的训练loss数值不横向比较。

pairwise阶段二训练损失0.16126→0.01529，验证前景IoU第4轮77.60270%见顶，第12轮77.15804%。cost CE训练损失0.72209→0.59795，验证第1轮77.21291%，第9轮76.85063%。训练目标持续改善，却没有持续提高验证分割效果。

### 保存的最好权重也存在明显训练／验证差距

逐图错选损失定义为该图最佳专家前景IoU减去实际所选专家IoU，取图均值。它不等于全局像素IoU缺口，也无法衡量无前景图的误报差异。

| 版本 | train平均错选损失（点） | validation平均错选损失（点） | validation错选损失>5点图数 |
| --- | ---: | ---: | ---: |
| 上一版 | 0.4202 | 2.6496 | 266 |
| 本轮pairwise | 0.2476 | 2.7106 | 275 |
| 本轮cost CE | 0.6166 | 3.0816 | 304 |

同一选定权重、eval模式、固定训练阶段二归一化重算相同目标：旧pairwise train0.12075／val0.60306，新pairwise0.06692／0.72952，cost CE0.69460／0.92021。由保存的softmax重建log概率，无概率截断触发。这是可比的同目标横截面，不是逐轮验证目标曲线。

现有history的train_loss是训练模式下、每个batch不同权重的在线代价损失；validation.ce是普通winner交叉熵，不能将二者相减称为泛化gap。尤其cost CE并不要求全部概率集中在唯一winner，winner CE上涨不能单独判定该代价目标变差。

### 专家优势关系在train和validation之间改变

排除GT没有蓝藻的图后，同名场景专家属于最优（并列也算）的比例：train76.76%，validation53.11%。本轮pairwise在validation仍有92.77%的图片选同名场景专家。与“模型主要学到场景规则，较少学到场景内部的专家优势”相符；统计本身不证明模型的内部决策机制。

专家在训练图上的得分用于监督路由，因此train优势包含专家自身拟合；同时存在日期与图像分布差异。当前数据不能唯一分离这两项原因。仍保持用户确认的完整增强train/validation划分，不恢复旧六折训练流程。

分层已有具体入口：本轮pairwise validation平均错选损失暗光2.11、弱对比3.32、反光2.70点；20250420／20250514两个日期均值4.72／4.34点，20250910为3.29点、包含87张>5点错误。诊断JSON按日期、场景和强度保存，另列12个不同来源的高损失候选，后续看图仍需加正确样本作对照，不能只挑坏例子下结论。

### 无前景图片确有监督盲区，但不能解释全部差距

train有1,305/7,389张无蓝藻（17.66%），validation有36/1,674张（2.15%）。这些图的三专家前景IoU均记0，因此pairwise和cost CE都是0损失；其中train250张、validation26张的三个专家误报FP数量不同，差异却未进入监督。

在validation只把这36张空前景图所选的专家换成FP最少的专家、保持其他图选择不变，本轮pairwise fgIoU77.60270%→77.83669%，改善0.234点。这个受限oracle说明确实存在可修复损失，但不能解释距全局fg oracle3.17点的主要缺口，也不是学习器必然能取得的收益。既往逐图regret统计在这些图上恒为0，需要额外看FP／背景IoU。

## 下一步的最小诊断

先在一次有完整记录的短对照中区分原因。2026-10-07 21:36已按用户授权启动三组对照，使用完整增强train监控；最新执行状态见[训练记录](/episodic/2026/10/07/experiments/cyanobacteria/segmentation/ROUTER_DIAGNOSTIC_TRAINING_20261007.md)。以下第3项样图分析尚待执行。

1. **同一第一阶段权重、同一全部训练图、同一pairwise，比较继续冻结／末端lr1e-5／末端lr1e-6三组。** head学习率与batch等保持一致；首轮用共同固定短窗口，不凭不同早停长度横比最后权重，按同一validation规则选模。冻结组若更好，支持解冻方式不合适；低lr更好支持更新过强；三组都不能缩小train/val错选差距，则优先查监督与数据分布。
2. **每轮保存可复算的指标。** 在全部7,389张增强train与1,674张增强validation，用eval模式同时记录同一代价loss、平均regret、>5点错选数、全局fg/bg/mIoU、每图三专家logits和selected、场景／日期分项。固定训练归一化，不用val自归一化。记录实际lr和编码器更新量；epoch0、最好与最后权重保留，以便比较具体哪些图变坏。821张增强监控子集已取消，不混入原图。
3. **核查高代价错选样本。** 取弱对比和高损失日期中有代表性的不同来源，同时选配对正确例子；显示增强RGB、GT、三专家mask、三个IoU和路由分数。判断目标过小／局部纹理丢失、增强伪影、GT问题，还是专家选择关系本身在日期间变化。要用实际图像排查，不能从分数直接宣布原因。

若较低学习率能改善验证表现，再讨论调度与早停的衔接；若空前景盲区需要修复，先在同一初始化／课程下比较包含背景误报的质量定义，并保持最终业务指标明确，不直接同时更换全部损失和课程。

现有每轮权重和logits没有全部保存，不能事后画出逐轮train/val同目标loss、逐图选择迁移或证明某个epoch“破坏了特征”；需要上述有记录的对照。

## 可复现产物与参考

- 分析入口：`diagnose_split_learning.py --project <server-project> --output <new-directory>`，仅CPU读取train/validation产物，无训练或test读取。
- 精确数据：[diagnosis.json](s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/results-learning-diagnosis-20261007/diagnosis.json?versionId=1e25863c-03ad-4faa-8754-096dc03a0602)。曲线和场景差距图同远端输出目录，本地预览在`tmp/router-learning-diagnosis-20261007/`。
- 训练曲线、泛化差距与更新幅度的诊断参考：[Stanford CS231n — Babysitting the learning process](https://cs231n.github.io/neural-networks-3/)。这里只借鉴诊断方式，不照搬其更新幅度经验阈值。
- patience与恢复最好权重的语义参考：[Keras EarlyStopping](https://keras.io/api/callbacks/early_stopping/)。项目实际实现仍以`train_adapted_router.fit`核对为准。
