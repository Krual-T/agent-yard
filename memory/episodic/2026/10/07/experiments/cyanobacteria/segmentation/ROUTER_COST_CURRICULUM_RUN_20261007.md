---
type: Research Record
title: "官方 SigLIP 初始化的课程与代价对照"
description: "研究记录：官方 SigLIP 初始化的课程与代价对照；适用日期与验证范围见正文"
status: draft
sources:
  - id: original-research-record
    resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/cyanobacteria-scene-augmentation/ROUTER_COST_CURRICULUM_RUN_20261007.md"
    author: project:lifekernel
generated:
  by: agent:jarvis
  at: "2026-12-15T20:14:31+08:00"
---

# 官方 SigLIP 初始化的课程与代价对照

2026-10-07，用户“改善修改一下”授权执行此前的[课程与损失方案](/episodic/2026/10/07/experiments/cyanobacteria/segmentation/ROUTER_COST_CURRICULUM_ANALYSIS_20261007.md)。目标是在固定三专家条件下减少路由错选造成的分割损失。

## 最终结果（20:56查询）

两组protocol均success，流水线均`COST_CURRICULUM_COMPLETE`；validation、test和RGB→单专家→掩膜烟测全部完成，双GPU空闲。pairwise实际执行13＋12轮，选定5＋4轮；cost CE实际执行15＋9轮，选定11＋1轮。未重启或启动新实验。

验证成绩保持19:35快照的最好值：pairwise 77.60/86.55/82.07%，cost CE 77.21/86.40/81.81%（fg/bg/mIoU）。以下为1,737张增强test的最终成绩；所用数据集与此前pooled取得77.91%前景IoU时的验证集不同。

| 方法 | 前景IoU | 背景IoU | mIoU |
| --- | ---: | ---: | ---: |
| 上一版场景初始化＋旧课程路由 | 75.68% | 84.71% | 80.19% |
| 本轮pairwise | 75.38% | 84.52% | 79.95% |
| 本轮cost CE | 75.27% | 84.53% | 79.90% |
| pooled | 73.07% | 82.56% | 77.82% |
| 三专家全局fg oracle | 80.96% | 88.53% | 84.75% |

pairwise比pooled前景高2.30点、mIoU高2.13点，距全局fg oracle5.59点；cost CE比pooled前景高2.19点。相对上一版，pairwise前景低0.31点、cost CE低0.42点。因此专家路由在该test优于混合模型，但本轮改动未超过旧版。

每场景579张，下表单元格为前景／背景／mIoU（%）：

| 场景 | pairwise | cost CE | pooled | 全局fg oracle同次选择分项 |
| --- | --- | --- | --- | --- |
| 暗光 | 77.02 / 85.84 / 81.43 | 76.59 / 85.84 / 81.22 | 74.64 / 83.74 / 79.19 | 84.82 / 91.55 / 88.19 |
| 弱对比 | 72.18 / 81.93 / 77.06 | 72.47 / 82.01 / 77.24 | 71.28 / 81.11 / 76.20 | 78.59 / 86.31 / 82.45 |
| 反光 | 77.11 / 85.82 / 81.46 | 76.92 / 85.74 / 81.33 | 73.36 / 82.84 / 78.10 | 79.87 / 87.67 / 83.77 |

上一版三个场景前景分别76.79／73.41／76.96%。本轮pairwise暗光和反光略升，弱对比下降1.23点，拖累总体；不能把本轮所有场景都描述为退化。当前判断：保留上一版作候选，新CE未显示整体收益；后续若继续分析，优先定位弱对比场景的逐图错选，不再仅增加微调轮数。本次状态查询没有执行新调参。

原始summary、protocol、history已取回[完整实验归档](s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/archive.tar.zst?versionId=3189f980-1c81-4daf-b9aa-61929909ae95)（本地副本位于 `projects/lab/蓝藻水华图像自适应智能识别模型库及水华面积算法研发/场景增强与路由归档-202610/results-cost-curriculum-20261007/`），上一版 test 证据见 [previous-test-summary.json](s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/results-cost-curriculum-20261007/previous-test-summary.json?versionId=3a7e0662-b833-4ba8-94fc-0772ad63aae5)。完整权重保留远端。

## 两组共同设置

- 官方 SigLIP2 Base/16-384 视觉塔，随机 768→128→3 路由头，不进行场景分类预训练。
- V1 纯增强数据，train 7,389 张、validation 1,674 张、test 1,737 张；沿用日期隔离，不混原图。
- 候选只有 dark_shadow、low_contrast、glare_wave。固定专家权重，pooled 只作比较。
- 阶段一冻结编码器，使用三个专家前景 IoU 最大值减最小值≥0.05的3,378张训练图，最多15轮。暗光1,551张、弱分离921张、反光906张；包含旧课程遗漏的313张top2差<1点但最差落后≥5点的图。
- 阶段二使用全部7,389张，解冻最后两个 block、输出归一化和 attention pooling，最多35轮。路由头与编码器由同一个损失反传。
- seed42；AdamW、weight decay1e-4、有效batch64、microbatch8。阶段一头lr1e-3；阶段二头lr1e-4、编码器lr1e-5；cosine。validation全局前景IoU选模，CE仅同分时比较，patience8，第二阶段保留epoch0候选。

| 组别 | 唯一不同的设置 | 90/89/80 的权重 |
| --- | --- | --- |
| pairwise | 三对专家差距加权排序损失 | 三对绝对差1、10、9 |
| cost_ce | `-sum((q-min(q))*log_softmax(logits))` | 三个专家正向权重10、9、0 |

归一化均使用当前阶段训练子集的平均权重和，保留样本之间的代价尺度；不按每图独立归一化，不叠加两种损失。完全并列的图不产生监督梯度。新课程在split入口默认启用，旧六折消费者保持原top2默认，避免顺带改变历史实验。

## 数据复用与评测

复用 `experiments/router-split-20261007/{train,validation,test}-matrix/performance_matrix.jsonl`，不重新跑专家。训练脚本只读取train和validation；每组保存选定权重后，队列自动进行完整RGB validation/test评测与一次RGB→单专家→掩膜烟测。

上一轮标准split流水线已经显示 `SPLIT_ROUTER_COMPLETE`，其test已经评测，不能再称未打开。本轮协议未读取test成绩或据其修改参数。此次仍是同一固定test上的后续方法比较。

主报告保留整体及三场景的实际路由、pooled和全局前景IoU oracle，均报告前景IoU、背景IoU、mIoU。oracle的场景分项和背景／mIoU使用同一次全局前景最优选择，不声称分别达到独立上限。单专家等辅助对照保留在summary.json，不做选择方差和置乱分析。

## 运行与恢复

服务器：`hhu-lab-3090-tsk`，项目 `/home/tsk/projects/cyanobacteria_mae`。

- 代码：`experiments/router-cost-curriculum-code-20261007/`。
- 产物：`experiments/router-cost-curriculum-20261007/{pairwise,cost_ce}/`。
- 每组流水线日志：`pipeline.log`；训练实时日志与状态：`router/train.log`、`router/protocol.json`。
- 完成标志：`COST_CURRICULUM_COMPLETE`；失败标志：`COST_CURRICULUM_FAILED`。
- 选定权重：`router/router.pt`；验证和测试结果：`{validation,test}/{summary.json,report.md,predictions.csv}`。

固定前缀逐批写入磁盘映射缓存，按批上GPU；两组各占一张GPU。保留上一轮产物。

18:40:51（北京时间）正式启动两组，pairwise在GPU0、cost_ce在GPU1。初始监督PID分别2936904、2936905，仅供定位，恢复时实时核对进程、日志和protocol。训练选模后各自自动执行validation/test与部署烟测，无需手动补跑。

工程检查已通过：90/89/80梯度方向、完全并列零损失／零梯度、跨图片10倍代价尺度、阶段训练子集归一化、非整除microbatch梯度、旧课程默认兼容、新课程top1并列和阈值边界。CPU小网络实际调用fit验证两阶段使用相同cost CE且不混pairwise。

真实GPU烟测每组使用train9图＋validation9图，各执行1+1轮；pairwise选择1+1、cost CE选择1+0，验证微调退化时保留epoch0。两组SigLIP末端梯度均非零且有限，保存后完整RGB推理的逐图选择和聚合指标均与缓存推理一致。烟测不作为正式成绩，产物 `experiments/router-cost-smoke-t_0vy6r3/`。

## 19:35 进度快照（非最终成绩）

两组protocol均为training，均已完成阶段二第6轮，尚无本轮validation/test最终summary。pairwise阶段一实际13轮，cost CE阶段一15轮；以下是日志中按验证前景IoU选出的当前最好轮次，不是第6轮当前权重。

| 方法 | 当前最好微调轮次 | 前景IoU | 背景IoU | mIoU |
| --- | ---: | ---: | ---: | ---: |
| pairwise | 4 | 77.60270% | 86.54504% | 82.07387% |
| cost CE | 1 | 77.21291% | 86.39857% | 81.80574% |
| pooled固定基线 | — | 77.91345% | 86.76996% | 82.34171% |
| 三专家全局fg oracle | — | 80.77492% | 88.62461% | 84.69976% |

pairwise前景IoU比pooled低0.31点、比oracle低3.17点；cost CE分别低0.70、3.56点。训练继续沿预设早停，不据中途结果改参。最近完整轮耗时pairwise约6分钟、cost CE约7.5分钟；若不再刷新最好成绩，分别还需6轮、3轮触发patience8，之后自动评测。
