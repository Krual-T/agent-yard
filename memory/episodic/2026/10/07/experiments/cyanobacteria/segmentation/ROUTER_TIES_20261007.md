---
type: Research Record
title: "前景IoU并列时使用背景IoU的最小对照"
description: "研究记录：前景IoU并列时使用背景IoU的最小对照；适用日期与验证范围见正文"
status: draft
sources:
  - id: original-research-record
    resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/cyanobacteria-scene-augmentation/ROUTER_TIES_20261007.md"
    author: project:lifekernel
generated:
  by: agent:jarvis
  at: "2026-12-15T19:51:12+08:00"
---

# 前景IoU并列时使用背景IoU的最小对照

用户指出真值矩阵应补充区分IoU并列的信号，授权采用最小规则：前景IoU不同则保留原差值；精确相同才使用背景IoU差值；两者都相同则零惩罚。没有新增损失项、系数或“近似并列”阈值。

## 固定协议

- V1纯增强train7389／validation1674／test1737，三专家固定，pooled 仅作基线。不使用原图，不做 K 折划分，不生成新数据。
- 真值矩阵已有混淆计数，按`TN/(TN+FP+FN)`计算背景IoU，分母为0时沿用既有记0规则。用原float64判断fg是否精确相等，决策后差值转训练FP32，防止精度截断制造假并列。
- 两阶段同一pairwise规则；每阶段normalizer只由该阶段训练子集的三个pair gap绝对值总和均值确定。背景监督不改前景课程划分（range≥.05），不改验证集全局fg选轮及原fg CE破checkpoint并列。
- 官方SigLIP2视觉塔＋seed42新头，第一阶段固定5轮（旧对照公共头的相同训练预算），冻结编码器、head lr1e-3；全量第二阶段12轮无早停，seed43、tail lr1e-6／head1e-4；保持原15／35轮cosine、AdamW wd1e-4、有效batch64、micro8。第一阶段只训练原easy子集，两个阶段每轮均监控完整train和validation。
- 重新训练第一阶段，所以第二阶段起点允许与旧low_lr不同。stage1监控不参与选轮，固定取第5轮；stage2含epoch0，按validation选最好。
- 最终完整RGB validation复评并核对cached选择，再test评测。test不选轮、不定新参数，但此前已经用于探索性错误分析。
- 输出监督文件逐图包含fg、bg、允许的冠军集合及三pair差值；完全相同的专家保留等价，不强行制造唯一训练标签。

## 验证与运行

共享旧pairwise／cost CE／课程／fit与上一轮utility检查通过；真实GPU两阶段小试、第一阶段全量监控、第二阶段末端反传通过。新并列规则CPU检查覆盖精确并列、完全等价零梯度、FP64相异但FP32相同的IoU、两阶段真实fit的监督及归一化。

远端项目`/home/tsk/projects/cyanobacteria_mae`：

- 代码：`experiments/router-ties-code-20261007/`。
- 输出：`experiments/router-ties-20261007/`；外层日志同名加`-pipeline.log`。
- 模型：`router/router.pt`；公共新阶段一：`router/stage1.pt`；末轮：`router/last.pt`。
- 每图监督：`supervision-train.jsonl`、`supervision-validation.jsonl`；汇总：`supervision_stats.json`。
- 成功标记`TIES_ROUTER_COMPLETE`，对比`comparison.json`，曲线`learning_curves.png`。

正式矩阵统计：新规则为263张train、35张validation的至少一对专家补充排序；原stage1 easy集合中分别仅3张涉及这种补充。train共636个pair获得非零背景差，201张的原固定argmax不再属于新冠军集合，仍有1220张多冠军。validation对应85个pair、25张原固定argmax不再最优、25张仍多冠军。完整supervision_stats.json已归档。

## 结果

2026-10-07 23:33启动，PID4056887。两阶段5+12轮、完整RGB validation核对和test评测全部完成，pipeline success、TIES_ROUTER_COMPLETE。第二阶段validation选中第12轮，未使用test改选。

| 数据 | 模型 | 前景IoU | 背景IoU | mIoU |
| --- | --- | ---: | ---: | ---: |
| validation | 并列补背景（5+12） | 77.53674% | 86.54803% | 82.04238% |
| validation | 旧low_lr（5+12） | 77.54412% | 86.54758% | 82.04585% |
| test | 并列补背景 | 75.73078% | 84.78083% | 80.25580% |
| test | 旧low_lr | 75.71949% | 84.76899% | 80.24424% |
| test | pooled | 73.07493% | 82.56044% | 77.81769% |
| test | 本轮规则真值选择 | 78.22305% | 86.31805% | 82.27055% |
| test | 全局前景oracle | 80.96183% | 88.52829% | 84.74506% |

与旧 low_lr 相比，本轮 test 前景 IoU 仅高0.01129个百分点、mIoU高0.01156点，validation前景低0.00738点，按基本持平处理，不称性能突破。规则真值选择是每图前景最高、再按背景破并列；本数据test恰好与此前“逐图fg最高且最佳全局破并列”78.22305%相同，不代表一般情况下两规则恒等。两个oracle的背景／mIoU都是同次选择的附带结果，不是各自独立上限。

每场景579张，格内为前景／背景／mIoU：

| 场景 | 并列补背景 | 旧low_lr |
| --- | --- | --- |
| 暗光 | 77.65532／86.38248／82.01890% | 77.67805／86.39603／82.03704% |
| 弱对比 | 72.98088／82.41887／77.69987% | 72.97030／82.40821／77.68925% |
| 反光 | 76.72226／85.54025／81.13125% | 76.67683／85.50193／81.08938% |

## 并列监督是否真正改善选择

test有150张图的最高前景IoU并列且背景能进一步区分，新旧都选对102张。该子集FP旧2,671,933、新2,671,940，仅多7像素；validation对应30张，新旧均选对13张，混淆计数完全一致。这里统计的是冠军并列子集，区别于任意一对（含非冠军）并列的35张validation统计。

全test选择仅15/1737张变化；按允许等价冠军的新规则，旧模型选对1080张，新模型1079张。validation为18/1674张选择变化，旧857张选对、新850张。赢家准确率不代替像素IoU，但这些数据说明此次没有明显改善并列选择。不能把微小的整体IoU增量归因为纠正了大量并列冠军。

| test辅助指标 | 并列补背景 | 旧low_lr |
| --- | ---: | ---: |
| 总FP像素 | 76,786,959 | 76,940,898 |
| 总FN像素 | 67,106,992 | 67,057,393 |
| 前景精度 | 85.39617% | 85.37256% |
| 前景召回 | 86.99780% | 87.00741% |
| 稀疏图召回（495张） | 65.59464% | 65.51202% |
| 空前景FP像素（396张） | 2,435,316 | 2,435,309 |
| 像素面积占比MAE | 9.34996点 | 9.35652点 |

判断：并列监督定义已经补齐并在两阶段真实反传，但当前训练没有把它转成明显的未见数据收益。保留该实现和新旧模型，不继续增加并列阈值、loss项或权重。下一步应集中在非并列、高代价错选的泛化；尚未启动额外数据生成或训练。

精确结果在`results-router-ties-20261007/`，曲线在`tmp/router-ties-20261007/learning_curves.png`；逐图监督、预测及模型保存在上述远端目录。实现提交`f34a960`。
