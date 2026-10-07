# 前景IoU并列时使用背景IoU的最小对照

用户指出真值矩阵应补充区分IoU并列的信号，授权采用最小规则：前景IoU不同则保留原差值；精确相同才使用背景IoU差值；两者都相同则零惩罚。没有新增损失项、系数或“近似并列”阈值。

## 固定协议

- V1纯增强train7389／validation1674／test1737，三专家固定，pooled仅基线；不原图、不K折、不生成新数据。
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

初步矩阵统计：新规则为263张train、35张validation的至少一对专家补充排序；原stage1 easy集合中分别仅3张涉及这种补充。正式统计以supervision_stats.json为准。

## 结果

待正式训练完成后填写。旧low_lr test前景／背景／mIoU=75.71949／84.76899／80.24424%，pooled=73.07493／82.56044／77.81769%。全局前景oracle=80.96183%，逐图fg最高且最佳破并列=78.22305%，两者口径不同。
