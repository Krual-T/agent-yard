---
type: Research Record
title: "V1 纯增强数据、完整轮次重训"
description: "研究记录：V1 纯增强数据、完整轮次重训；适用日期与验证范围见正文"
status: draft
sources:
  - id: original-research-record
    resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/cyanobacteria-scene-augmentation/EPOCH_RETRAIN_V1.md"
    author: project:lifekernel
generated:
  by: agent:jarvis
  at: "2026-12-15T19:39:33+08:00"
---

# V1 纯增强数据、完整轮次重训

2026-10-03 用户明确要求按完整轮次训练，不采用固定步数采样；随后纠正训练数据也应去掉原图。此前 `v1-matched-scenes-20261003` 队列已停止，旧权重和日志保留，不能继续当成当前实验。混合通用模型最终对标三个专家加实际路由的完整系统。

## 数据

保留 V1 原图按拍摄日期划分的 821/186/193 train/validation/test 来源，在各集合内部取三个场景、各三档增强。只修改实验名单和链接，不重新生成图像、不删除原图文件。

| 模型 | train | validation | test |
| --- | ---: | ---: | ---: |
| 混合 pooled | 7,389 | 1,674 | 1,737 |
| 暗光 dark_shadow | 2,463 | 558 | 579 |
| 低对比 low_contrast | 2,463 | 558 | 579 |
| 反光 glare_wave | 2,463 | 558 | 579 |

所有集合均不含原图样本；混合的每个集合均为三个专家对应集合的并集。E0 仍仅作为所有模型共同的初始权重，重新创建优化器。损失类别权重仍共享 821 个原始 train 标签的统计，这不向训练名单引入原图。

## 训练与评测

- 每轮随机打乱并遍历本模型全部训练文件一次；无加权、循环或固定长度 sampler。
- 常规 batch 2、梯度累积 4；训练文件数是奇数，将最后一张并入前一个 batch，末批为3张，避免 ASPP 全局池化后的 BatchNorm 无法处理单样本。混合每轮 3,694 batch，专家每轮 1,231 batch，每张训练图恰好出现一次。
- 全部最多 60 个完整 epoch，每轮验证一次，连续 12 轮前景 IoU 未改善则早停，保存最佳验证权重。
- warmup 1 个完整 epoch，随后沿用训练器 cosine 计划；不额外设置等步数上限。相同轮次不会产生相同总计算量，不以此宣称系统成本公平。
- 沿用 MiT-B3 DeepLabV3+、输入与几何增强配置、seed42；encoder 配置学习率 3e-5、训练器实际使用 6e-6，head 3e-5。
- 专家在自身增强 validation 上选模，混合在合并增强 validation 上选模。每个模型训练完成后自动交叉评测全部 1,674 张增强 validation，供专家互补和后续路由分析。
- 已生成各模型增强 test 名单和合并 test 名单；本轮训练及自动 validation 报告不读取 test 像素。完整路由系统确定后再统一比较 test，既有 test 曾评测过，不称其为从未使用的测试集。

## 执行

入口为 `train_epoch_scenes.py`、`run_epoch_training.sh`，复用原训练器，进程内调整完整遍历的分批方式、共享类别权重和 manifest 记录。采样仍为原生 RandomSampler，无重采样和固定长度配额；只将末尾的2+1张合并为3张。汇总沿用 `summarize_matched_scenes.py`，从本次 protocol 读取口径，避免误标为等步数实验。

服务器运行根：`/home/tsk/projects/cyanobacteria_mae/experiments/v1-epoch-scenes-20261003/`。

- GPU0：混合 → 低对比；GPU1：暗光 → 反光。
- 日志：`gpu0.log`、`gpu1.log`、`supervisor.log`。
- checkpoint：`/home/tsk/projects/cyanobacteria_mae/checkpoints/exp-20261003-v1-epoch-{pooled,dark_shadow,low_contrast,glare_wave}/`。
- 所有模型评测成功后生成 `comparison/report.md` 与 `summary.json`，属于 validation 成绩，不是最终系统测试成绩。

18:16 的首次启动在发现末批单样本问题后主动停止，尚未完成一轮；其日志与checkpoint目录分别保留在运行根和各模型目录名加 `-startup` 的路径，旧 `running` 状态不代表仍在运行。修正后的分批检查确认2463/7389个索引恰好覆盖一次、末批3张；GPU实跑两次3张896×896的训练更新成功，含Adam状态的峰值reserved显存约19,876 MiB，可在24GB卡上运行。准备阶段验证冻结日期划分、增强来源/场景/强度覆盖及各模型名单数量；Python、shell语法检查通过。

修正后于2026-10-03 18:22:57（Asia/Shanghai）重新启动，supervisor PID `2568938`（恢复时实时核验）。实跑检查混合进入首轮57/3694 batch、暗光54/1231 batch，双卡利用率86%/90%；manifest确认原图比例0、同一E0初始化、fresh epoch1、末批3张。低对比和反光按队列接续。

2026-10-04 12:20 实时核查：四模型训练及统一validation交叉评测全部成功，双卡空闲。停止轮/最佳轮为混合19/7、暗光38/26、低对比13/1、反光38/26；最后的反光训练于10月4日01:28:16结束。完整结果见[四模型交叉报告](s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/results-epoch-20261004/report.md?versionId=6d321e72-3af1-4775-8ee2-0721d5cad199)及同目录summary.json。统一增强validation上混合整体前景IoU78.15%、背景IoU86.68%、mIoU82.41%；反光专家在反光子集领先混合，暗光与低对比子集仍由混合领先。这是validation结果，未运行最终路由系统或新一轮test评测。
