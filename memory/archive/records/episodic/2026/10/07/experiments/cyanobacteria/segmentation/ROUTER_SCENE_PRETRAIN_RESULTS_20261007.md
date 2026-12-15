---
type: Research Record
title: "场景预训练及路由完整结果"
description: "研究记录：场景预训练及路由完整结果；适用日期与验证范围见正文"
status: draft
sources:
  - id: original-research-record
    resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/cyanobacteria-scene-augmentation/ROUTER_SCENE_PRETRAIN_RESULTS_20261007.md"
    author: project:lifekernel
generated:
  by: agent:jarvis
  at: "2026-12-15T20:01:48+08:00"
---

# 场景预训练及路由完整结果

2026-10-07实时查询确认：恢复后的场景预训练、六日期性能路由、直接场景路由、两组1000次条件置乱及性能路由RGB烟测全部完成，流水线输出`SCENE_ROUTER_FOLLOWUP_COMPLETE`。性能路由于12:59（Asia/Shanghai）完成，查询时双GPU空闲。未打开机制增强test、未改动专家权重和V1数据划分。

## 训练与指标

场景预训练仅使用V1 train的821源图／7389增强视图、17日期。14日期训练／3日期验证选轮，固定头3轮＋微调2轮；内部场景验证准确率98.37%，全部17日期重拟合后训练场景准确率99.40%。这些是场景分类准确率，不是最佳专家选择准确率。固定prefix未变。

用预训练encoder初始化后，重新生成随机性能路由头，再按原六日期内外折、课程和三对IoU差加权pairwise训练。六折均选第二阶段0轮，阶段一轮次1/10/2/5/8/7；最终6+0轮。这里“0轮”仅指性能监督阶段没有继续微调，encoder已在场景预训练中微调2轮。

另保留预训练的scene head，直接从RGB预测场景并选对应专家，作为独立可执行对照；场景分类器训练及选模完全没有使用这186张router开发源图。其开发场景准确率96.77%。所有表格仍是开发集比较，不是最终test成绩。

| 方法 | 前景IoU | 背景IoU | mIoU | winner准确率 | 平均逐图regret | >5点错选数 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 未做场景预训练的pairwise | 76.25% | 85.67% | 80.96% | 47.19% | 3.74点 | 345 |
| 场景预训练＋pairwise性能路由 | 77.21% | 86.32% | 81.76% | 49.10% | 3.06点 | 296 |
| 学习场景分类→同名专家 | 77.79% | 86.70% | 82.24% | 51.73% | 2.62点 | 265 |
| pooled比较基线 | 77.91% | 86.77% | 82.34% | — | — | — |
| 已知真实增强场景→同名专家 | 77.96% | 86.79% | 82.37% | — | — | — |
| 三专家全局fg最优oracle | 80.77% | 88.62% | 84.70% | — | — | — |

| 场景 | 预训练＋性能路由 fg/bg/mIoU | 学习场景直接路由 fg/bg/mIoU |
| --- | --- | --- |
| 暗光 | 78.10/87.13/82.61% | 78.30/87.15/82.72% |
| 弱分离 | 76.64/85.87/81.25% | 76.78/85.98/81.38% |
| 反光 | 76.92/85.95/81.43% | 78.29/86.97/82.63% |

预训练使同pairwise路由前景提高0.96点，三个场景均提高，优于上一轮仅改loss的0.11点收益。直接场景路由又高0.57点，与pooled前景仅差0.13点；差值使用未四舍五入原数计算。

## 选择变化和随机对照

| 策略 | 暗光/弱分离/反光选择次数 | 同顺序one-hot方差 | 同顺序输出概率跨图方差 |
| --- | --- | --- | --- |
| 预训练＋性能路由 | 504/796/374 | 0.2104/0.2494/0.1735 | 0.0989/0.0436/0.0469 |
| 学习场景直接路由 | 546/612/516 | 0.2198/0.2319/0.2132 | 0.2113/0.2191/0.2083 |

使用性能路由时，没有一张源图的九个视图全都选中同一位专家；49源图用到两专家，137源图用到三个。场景直接路由对应0/5/181。两路均会随条件变化，未发生恒选退化。

依旧在同日期内整组交换九视图，保留日期×场景×强度的选择频次和九视图关联，重复1000次。与前轮相同seed42；只破坏具体源图与预测的对应。

| 策略 | 实际fg/bg/mIoU | 置乱均值fg/bg/mIoU | 置乱fg标准差 | 置乱fg中央95%范围 | fg上尾MC概率 |
| --- | --- | --- | ---: | --- | ---: |
| 预训练＋性能路由 | 77.21/86.32/81.76% | 77.27/86.32/81.80% | 0.175点 | 76.92–77.59% | 0.659 |
| 学习场景直接路由 | 77.79/86.70/82.24% | 77.88/86.74/82.31% | 0.073点 | 77.74–78.01% | 0.894 |

性能路由仍未超过条件置乱均值：该证据尚不支持学会可靠的场景内逐图优势排序。场景直接路由本来就是场景规则的学习实现，条件置乱保留了场景规则；它未超过这个对照不否定其96.77%的场景识别能力。置乱范围不是泛化性能CI或多seed方差。

## 当前判断与下一步

当前最佳实际候选是场景分类直接路由，暂以它作为工程比较点；没有声称已超越pooled，也没有把pooled加入候选。瓶颈进一步收窄为：场景特征已经可以可靠识别，但仅186源图的性能监督尚未学出超越场景规则的逐图专家优势。

后续优先研究如何扩大未见样本的专家性能监督，例如按日期交叉训练专家生成OOF矩阵，而非继续堆大路由骨干或延长当前微调。严格OOF必须同时检查初始化权重未见过相应留出源图；现有专家在自身训练图上的分数不能直接冒充未见性能。本次状态查询未自动启动新专家训练。

## 产物与恢复

- [场景预训练](s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/results-scene-pretrain-20261007/summary.json?versionId=a58112f4-98e9-40cf-b792-134ce33bddd4)：远端`experiments/router-scene-pretrain-20261007/scene_encoder.pt`，包含encoder和scene head。
- [性能路由](s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/results-siglip2-scene-pairwise-20261007/report.md?versionId=7332b2d7-af6d-44a7-8357-87ce4e21c786)：远端`experiments/router-siglip2-scene-pairwise-20261007/router.pt`；完整六折、最终6+0轮，RGB→单专家→896²掩膜烟测成功，路由GPU计算中位10.61ms。
- [直接场景路由](s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/results-scene-direct-20261007/summary.json?versionId=e8b11a85-449f-464a-b13c-fd2406b4205a)：远端`experiments/router-scene-direct-20261007/`保存开发预测；部署权重为上面的scene_encoder.pt。本次状态查询另完成其RGB→单专家→896²掩膜烟测，成功选暗光专家，结果在同目录smoke-predict。
- [性能路由选择统计](s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/results-selection-20261007/scene-pairwise/selection_analysis.md?versionId=012dc621-15a3-4573-9539-5caf7a8662de)、[场景路由选择统计](s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/results-selection-20261007/scene-direct/selection_analysis.md?versionId=57519f67-bf1c-4434-b615-31d64294e1e3)：远端`experiments/router-selection-20261007/`。
- 代码快照`experiments/router-scene-recovery-code-20261007`；预训练日志`experiments/router-scene-pretrain-20261007.log`，后续日志`experiments/router-scene-followup-20261007.log`。

旧失败运行与成功运行分开保留，不恢复10月6日失败的预训练，不重复启动已完成的10月7日流水线。
