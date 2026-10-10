---
type: Daily Fact Record
title: 2026-10-06 当日事实记录
description: 项目交付与毕设分开，恢复三专家路由目标及课程训练，记录选模修复和预训练阻塞
tags: [report, daily, personal]
status: stable
generated:
  by: lifekernel-report/2
  at: "2026-10-10T17:16:29+08:00"
sources:
  - id: manifest
    resource: ../../../../evidence/daily/2026/10/2026-10-06/runs/guided-review-20261009/manifest.json
  - id: project-dialogue-1
    resource: ../../../../evidence/daily/2026/10/2026-10-06/runs/guided-review-20261009/project-dialogues/codex-lifekernel/drafts/codex-lifekernel-2026-10-06-dialogue-0001.md
  - id: project-dialogue-2
    resource: ../../../../evidence/daily/2026/10/2026-10-06/runs/guided-review-20261009/project-dialogues/codex-lifekernel/drafts/codex-lifekernel-2026-10-06-dialogue-0002.md
  - id: personal-reflection
    resource: ../../../../evidence/daily/2026/10/2026-10-06/review/reflection.md
x-lifekernel:
  period: day
  period_id: "2026-10-06"
  start: "2026-10-05T23:30:00+08:00"
  end: "2026-10-06T23:30:00+08:00"
  coverage: complete
  profile: periodic-review/v2
  evidence_run: "guided-review-20261009"
---

# 2026-10-06 当日事实记录

> 时间范围：2026-10-05 23:30 ~ 2026-10-06 23:30（不含结束时刻，Asia/Shanghai）。

## 主题: 把项目交付与毕业论文分别判断

### 时间线

- **15:46**，汤少坤要求项目继续、回到主线。助手起初仍将跑通项目和发展两个论文模块绑定。[继续项目](../../../../evidence/daily/2026/10/2026-10-06/runs/guided-review-20261009/project-dialogues/codex-lifekernel/drafts/codex-lifekernel-2026-10-06-dialogue-0001.md)
- **18:40—18:41**，本人明确纠正：蓝藻项目是与水利部方面合作、需要向对方交付的工作，可以改变的是毕业论文方向。助手承认混同目标，改为按效果和交付需求推进模型库、路由及集成，不将两个论文模块作为项目继续的门槛。[本人纠正](../../../../evidence/daily/2026/10/2026-10-06/runs/guided-review-20261009/project-dialogues/codex-lifekernel/drafts/codex-lifekernel-2026-10-06-dialogue-0001.md)
- **18:47**，本人在讨论特征提取器后，批准先试 ResNet-18 加小头。[试运行选择](../../../../evidence/daily/2026/10/2026-10-06/runs/guided-review-20261009/project-dialogues/codex-lifekernel/drafts/codex-lifekernel-2026-10-06-dialogue-0001.md)

### 当前状态

项目继续推进，论文方向可另行调整；这项区分不表示毕业选题已经定下。当天先尝试三位固定专家的选择，沿用已有数据和专家权重。[主线与实施选择](../../../../evidence/daily/2026/10/2026-10-06/runs/guided-review-20261009/project-dialogues/codex-lifekernel/drafts/codex-lifekernel-2026-10-06-dialogue-0001.md)

## 主题: 从简化训练回到原方案，再排查路由效果

### 时间线

- **18:57**，助手报告冻结 ResNet-18、单阶段 KL 软监督的六日期开发交叉验证低于混合模型，已保存权重和选专家推理入口，最终测试尚未使用。[初次结果](../../../../evidence/daily/2026/10/2026-10-06/runs/guided-review-20261009/project-dialogues/codex-lifekernel/drafts/codex-lifekernel-2026-10-06-dialogue-0001.md)
- **20:58—21:09**，本人要求从第一性原理分析未达目标的原因。助手报告部分图上三专家都弱于混合模型、错误选择的损失较大，提出默认使用混合模型并预测切换收益；本人否定该方案，明确项目主线是选对已有专家、逼近理论上限。[目标纠偏](../../../../evidence/daily/2026/10/2026-10-06/runs/guided-review-20261009/project-dialogues/codex-lifekernel/drafts/codex-lifekernel-2026-10-06-dialogue-0001.md)
- **21:11—21:18**，本人指出训练被简化，要求回忆原方案。助手承认遗漏简单样本第一阶段、全量低学习率第二阶段及收益差加权监督，先前成绩只能代表简化配置。本人随后批准恢复课程和收益感知训练，混合模型保留为对照。[方案恢复](../../../../evidence/daily/2026/10/2026-10-06/runs/guided-review-20261009/project-dialogues/codex-lifekernel/drafts/codex-lifekernel-2026-10-06-dialogue-0001.md)
- **21:26—21:30**，助手报告恢复课程后的改善有限；本人提出 SigLIP 解冻适配或 DeepLab 编码器候选，并批准 SigLIP 2 部分解冻与 MiT-B3 对照，仍保持三位固定专家和两阶段训练。[特征适配选择](../../../../evidence/daily/2026/10/2026-10-06/runs/guided-review-20261009/project-dialogues/codex-lifekernel/drafts/codex-lifekernel-2026-10-06-dialogue-0001.md)
- **21:58—22:23**，助手报告两路结果仍不理想。本人要求继续查原因；助手重放后报告跨日期泛化落差，且发现第二阶段选模强制至少微调一轮、未保留微调前模型。修复后允许选择阶段一，并提出完整错选代价监督和场景表征预训练，本人批准推进。[诊断与修复](../../../../evidence/daily/2026/10/2026-10-06/runs/guided-review-20261009/project-dialogues/codex-lifekernel/drafts/codex-lifekernel-2026-10-06-dialogue-0001.md)
- 审阅助手指出阶段切换同时改变样本、学习率、解冻和精度，不能单独归因于解冻；旧部署一致性检查只看单图 logits 容差，尚未覆盖完整路径的专家 Top-1 一致。提出补诊断与完整路径核对，未将这些建议写成已完成。[审阅限制](../../../../evidence/daily/2026/10/2026-10-06/runs/guided-review-20261009/project-dialogues/codex-lifekernel/drafts/codex-lifekernel-2026-10-06-dialogue-0002.md)

助手当时报告的开发成绩如下；均为其完成声明，本次复盘没有独立重跑，不能与最终测试混用。[开发结果](../../../../evidence/daily/2026/10/2026-10-06/runs/guided-review-20261009/project-dialogues/codex-lifekernel/drafts/codex-lifekernel-2026-10-06-dialogue-0001.md)

| 方案 | 前景 IoU | 背景 IoU | mIoU |
| --- | ---: | ---: | ---: |
| 简化 ResNet-18 KL | 75.11% | 85.00% | 80.05% |
| 恢复两阶段收益加权 CE | 75.31% | 85.02% | 80.17% |
| SigLIP 2 适配，选模修复前 | 75.78% | 85.17% | 80.48% |
| MiT-B3 对照 | 74.83% | 84.79% | 79.81% |
| 纳入微调前模型后 | 76.14% | 85.52% | 80.83% |
| 再加完整错选代价监督 | 76.25% | 85.67% | 80.96% |
| 混合模型对照 | 77.91% | 86.77% | 82.34% |

### 当前状态

课程遗漏与选模缺陷分别得到识别并报告修复，开发成绩逐步变化但仍低于混合模型。跨日期泛化是材料支持的一部分解释，不能把全部差距归于特征、解冻或单一实现错误，也不能用简化配置否定原方案。[结果与边界](../../../../evidence/daily/2026/10/2026-10-06/runs/guided-review-20261009/project-dialogues/codex-lifekernel/drafts/codex-lifekernel-2026-10-06-dialogue-0001.md) [审查](../../../../evidence/daily/2026/10/2026-10-06/runs/guided-review-20261009/project-dialogues/codex-lifekernel/drafts/codex-lifekernel-2026-10-06-dialogue-0002.md)

## 主题: 判断是否学会选择，以及预训练中断

### 时间线

- **22:23**，本人要求统计专家选择方差，判断路由是否真正学会选。助手随后安排条件置乱、对照和选择分布分析，强调切换率不能独立证明有效学习。[本人要求](../../../../evidence/daily/2026/10/2026-10-06/runs/guided-review-20261009/project-dialogues/codex-lifekernel/drafts/codex-lifekernel-2026-10-06-dialogue-0001.md)
- **22:48**，助手报告完整代价组对三位专家的选择次数为625、717、332，186张源图中168张在增强条件改变时换过专家；但保留条件频次和同源关联的1000次整组置乱平均前景 IoU 为76.56%，实际为76.25%，未检出可靠逐图匹配的额外收益。该参考分布不是性能置信区间，也不证明路由绝对没有学习能力。[选择分析](../../../../evidence/daily/2026/10/2026-10-06/runs/guided-review-20261009/project-dialogues/codex-lifekernel/drafts/codex-lifekernel-2026-10-06-dialogue-0001.md)
- 晚间助手准备基于训练集821张原图、7389个增强视图的场景预训练，训练集内作日期拆分，后续只给路由加载编码器。实现过程中报告缓存预分配以降低内存峰值，审阅又发现全缓存有限值检查仍可能产生大临时张量；本地改为逐批检查，远端运行仍是旧检查方式。[预训练与内存问题](../../../../evidence/daily/2026/10/2026-10-06/runs/guided-review-20261009/project-dialogues/codex-lifekernel/drafts/codex-lifekernel-2026-10-06-dialogue-0002.md)
- **22:41—22:48**，助手报告特征提取最后可见进度6408/7389，随后 SSH 握手超时、小文件传输挂起，第三组没有结果。内存压力和网络均为可能原因；未取得现场，不能确定 OOM、进程退出或缓存完成。记录保留恢复建议，未证明恢复已执行，也未重复启动。[阻塞](../../../../evidence/daily/2026/10/2026-10-06/runs/guided-review-20261009/project-dialogues/codex-lifekernel/drafts/codex-lifekernel-2026-10-06-dialogue-0001.md) [恢复边界](../../../../evidence/daily/2026/10/2026-10-06/runs/guided-review-20261009/project-dialogues/codex-lifekernel/drafts/codex-lifekernel-2026-10-06-dialogue-0002.md)

### 当前状态

选择分散尚未转化为可靠的逐图匹配收益；场景预训练已报告启动，但当天可见记录停在连接异常。继续前需要确认旧进程、缓存和连接状态，不能将启动计为完成或直接重开任务。[选择结果](../../../../evidence/daily/2026/10/2026-10-06/runs/guided-review-20261009/project-dialogues/codex-lifekernel/drafts/codex-lifekernel-2026-10-06-dialogue-0001.md) [阻塞现场](../../../../evidence/daily/2026/10/2026-10-06/runs/guided-review-20261009/project-dialogues/codex-lifekernel/drafts/codex-lifekernel-2026-10-06-dialogue-0002.md)

## 本人对协作经历的回述

10月10日回看这些纠偏时，本人说明发现模型“很容易进入一些死结”，所以不断要求使用第一性原理、回到最初目的思考。这里记录其反复提醒的原因，不推断情绪或时间损失。同次复盘明确的毕业优先和CV蓝藻倾向属于10月10日的认识，不倒算为本日选题决定。本人最后同意4—7日收尾成稿。[本人回述](../../../../evidence/daily/2026/10/2026-10-06/review/reflection.md)

## 数据覆盖与缺口

飞书日历、任务、妙记、视频会议未取得本日活动，DATGS 后端限定对话与 Git 成功为空。LifeKernel 两片材料已提取，第二片全部为内部子线程，转述授权不自动归为本人决定；实验、实现与审阅结论均保留助手声明，部分工具详情超出该片读取边界，未提升证据等级。封存时没有上一日稳定基线，保留压缩上下文和Drive小时粒度限制。本人此前回忆2—7日“好像都没开会”，空记录不等于完整生活记录。[证据清单](../../../../evidence/daily/2026/10/2026-10-06/runs/guided-review-20261009/manifest.json) [本人回忆](../../../../evidence/daily/2026/10/2026-10-06/review/reflection.md)
