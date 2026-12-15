---
type: Note
title: 2026-11-23 复盘准备：固定实验比较条件，让评审能独立判断
description: 接续折外路由最终结果、开题独立评审准备与Yard真实使用反馈，区分已部署修复和交互原型，保存待聊位置
status: draft
tags: [daily-review, personal-reflection]
generated:
  by: agent:jarvis
  at: "2026-12-15T20:19:16+08:00"
sources:
  - id: preparation-conversation
    resource: conversation://codex/01a20907-6379-7ec0-94b9-c5674f5b212e
    author: process:codex
  - id: previous-preparation
    resource: /episodic/2026/11/22/days/review.md
    author: agent:jarvis
  - id: accepted-improvements
    resource: /episodic/2026/11/04/days/review.md
    author: agent:jarvis
  - id: collaboration-feedback
    resource: /episodic/2026/11/11/days/review.md
    author: agent:jarvis
  - id: diagnosis-principle
    resource: /archive/records/semantic/entities/projects/lifekernel/jarvis-assistant.md
    author: agent:jarvis
  - id: date-oof-results
    resource: /semantic/entities/projects/cyanobacteria/experiments/nima-date-oof-a10024.md
    author: agent:jarvis
  - id: date-oof-protocol
    resource: /archive/records/semantic/entities/projects/cyanobacteria/experiments/nima-oof-pilot-20261122.md
    author: agent:jarvis
  - id: within-pool-comparison
    resource: /episodic/2026/11/23/experiments/cyanobacteria/classification/routing/nima-within-pool-fairness.md
    author: agent:jarvis
  - id: mae-method
    resource: /semantic/entities/projects/cyanobacteria/mae-method.md
    author: agent:jarvis
  - id: literature-use
    resource: /semantic/concepts/computer-vision/bloom-vision-literature.md
    author: agent:jarvis
  - id: graduate-planning
    resource: /semantic/entities/projects/hhu-masters-research-planning.md
    author: agent:jarvis
  - id: independent-review-context
    resource: /semantic/entities/projects/cyanobacteria/thesis/%E5%AE%9E%E9%AA%8C%E4%B8%8A%E4%B8%8B%E6%96%87-20261123.md
    author: agent:jarvis
  - id: yard-parity
    resource: /semantic/entities/projects/codex-yard/ui-parity-items.md
    author: agent:jarvis
  - id: yard-document-network
    resource: /semantic/entities/projects/codex-yard/document-network-20261123/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md
    author: agent:jarvis
  - id: design-and-checkpoint-decisions
    resource: /archive/records/semantic/entities/projects/lifekernel-pre-question-judgments.md
    author: agent:jarvis
  - id: company-weekly-report
    resource: /archive/records/semantic/entities/projects/fayu/weekly-2026-11-16.md
    author: agent:jarvis
  - id: notes-snapshot
    resource: git://lifekernel/dc35e94bfaf1b1feaf598c40743c4c04afdb8719/wiki/
    author: project:lifekernel
---

# 2026-11-23 复盘准备

回看窗口为北京时间 **2026-11-22 23:30至2026-11-23 23:30，含开始、不含结束**，由 `daily_review.py plan` 确定。实际阅读范围为 **selected**。本页保存待聊材料，尚无本轮本人复盘补充或收尾。下文“你”指汤少坤；实验、实现和部署结果来自Wiki所记录的助手执行，解释与建议归于Jarvis。

今天值得接着聊的一条变化，是你把判断所依赖的条件说得更明确了：路由比较固定同一组专家，教师末轮与折内最佳分开保留；开题评审要求另一位Agent在无历史上下文时也能看懂依据。**Jarvis的初步理解：这些选择让你更容易检查一个结论是怎样得出的。** 这项理解来自当天的具体要求，实际是否减少了你的判断负担，还需要后续使用与评审反馈。

## 折外路由：昨天等待的结果，今天形成了有条件的结论

[昨天的草稿](/episodic/2026/11/22/days/review.md#路由用简单基线确定下一轮需要解释什么)记录A100队列刚启动，结果待定。今天六位临时教师跑完，发现样本内暗光教师的折内F1从第10轮66.46%降至末轮55.56%，重度命中从8/9降至0/9。你选择保留预定末轮，另加六位教师各自按折内F1选出的最佳轮，分别生成监督、进行训练并生成报告，其他条件固定。[本人决定与事前判断](/archive/records/semantic/entities/projects/lifekernel-pre-question-judgments.md#2026-11-23--单次日期折外路由的教师应选哪一轮)

两套均已完成。在同一正式三专家、v1.1.1标签、25个开发日与6,390个变体上，场景直连F1为79.49%；允许改选的G3，末轮监督为79.50%，折内最佳监督为79.49%，两套重度召回均与直连相同。末轮G3平均只改选9个变体。固定每组临时专家、将选人训练也限制到同样8天的补充比较，仍未见稳定增益。两套均未达到预设五折启动条件，测试集未启封。你随后明确后续只比较场景直连与允许改选，每次固定同一组三位专家。[最终结果](/semantic/entities/projects/cyanobacteria/experiments/nima-date-oof-a10024.md)、[八日组内比较及按日期估计的区间](/episodic/2026/11/23/experiments/cyanobacteria/classification/routing/nima-within-pool-fairness.md#固定三位专家的八日组内对照)

**Jarvis的判断：本轮结果支持保留场景直连作为参照，继续投入前先定位改选收益受限的具体环节。** G3大部分时候沿用场景默认；临时教师与正式专家在训练来源、初始化和重度能力上也存在差距。当前需要分别检查监督分差的可靠性及其向部署专家的迁移。一次日期置换、单个教师种子和合成退化构成本轮结论的适用范围，三个选择头种子仍共享这些条件。

你还指出总览中的课程、样本构造与实现细节逐渐淡化，要求补回方法链。当天补齐的[方法页](/semantic/entities/projects/cyanobacteria/mae-method.md)区分了早期分割课程、正式NIMA的近全量预热和最近小试的固定特征加权采样。正式NIMA前阶段实际覆盖97.36%的训练变体，主要阶段变化是解冻编码器；课程本身的性能影响仍需同配方比较。**这提供了一个具体的记忆维护反馈：汇总结果时，要保留下一轮能据此比较的方法条件。**

你明确说明，研究迷茫时应回看相近工作怎样处理问题，并提出CoTTA值得试。当天已恢复裂缝路由文献的专家构造、折外监督和推理方式，也区分了当前固定专家加人工真值的监督，与CoTTA持续伪标签更新的机制。评分稳定性与在线适应仍是两个待执行候选。[本人用意及文献入口](/semantic/concepts/computer-vision/bloom-vision-literature.md#研究卡住时怎样回看相近工作2026-11-23)、[候选范围与未完成状态](/semantic/entities/projects/cyanobacteria/mae-method.md#相近文献怎样指导下一步)

## 开题：正文保持合适层次，评审资料补足实验依据

昨天你要求第3、4章减少近期实验细节；今天继续明确图4-1区分训练与推理阶段，图4-2采用水域局部覆盖程度及等级边界不确定性的表述，最后限定只展示图片。随后，你提交自己改过的Word，要求结合已完成工作独立判断实验设计是否过于简洁，并明确要求正确判断、避免迎合。[修订稿来源与图示反馈](/semantic/entities/projects/hhu-masters-research-planning.md#当前阶段)

你进一步要求整理可交给另一位Agent的完整实验上下文，具体说明数据版本、权重版本、实验条件，避免含糊或无法共享的术语。当天形成的[独立评审资料](/semantic/entities/projects/cyanobacteria/thesis/%E5%AE%9E%E9%AA%8C%E4%B8%8A%E4%B8%8B%E6%96%87-20261123.md)保存了数据与权重快照、已有对照和失败结果，并明确五级分割、标签不确定性及完整组合实验的未完成部分。该资料来自既有记录和当日两台实验主机的只读核对，仍为待审草稿。

**Jarvis的理解：开题正文和评审资料各有明确用途。** 正文帮助评委理解研究问题、总体方法和验证安排；配套资料让评审者能核对已有依据、缺口及可比条件。这接续了你4日认可的“交付先讲通完整任务”，也给8日准备导师讨论材料的目标增加了可用依据。独立评审的最终意见、导师是否认可两项贡献，以及材料是否足以让接手者独立判断，当前记录尚缺；后续按这些实际反馈评价本次准备效果。

## Yard：沿真实问题修复，也沿体验反馈收紧原型

当天原生对齐修复已上线本机8765。你追加的“回复中偶发一段消失”反馈，经真实CLI复现，定位到同一轮存在两段回复、稀疏摘要只含最后一段，旧保留策略随后清掉先前正文。助手据此调整完成通知和摘要合并，并在冷历史展开、刷新等路径复验。TeX宿主编译仍待接入。[原因、处理与当日上线记录](/semantic/entities/projects/codex-yard/ui-parity-items.md#item-44流式回复块消失)

根据你对文档网络的“拥挤、样式欠佳、统计价值低”反馈，继续追查到前240篇截断及目录导航漏算的问题。随后改为完整图谱、后台解析与布局，并将统计连接到可打开的具体页面；当日后续部署记录为 `a55d987e`。这些记录接续了昨天要求的具体机制诊断，也显示实际内容规模会改变验收结果。[关系漏算、绘制范围与实施验收](/semantic/entities/projects/codex-yard/document-network-20261123/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md#实施与验收)

会话导航则仍处原型阶段。你希望同时切换活跃会话、检索历史和观察任务，随后提出平板上的科幻空间体验；几轮反馈逐渐明确为轮盘总控、中央独立对话窗口。晚间你继续删除重复提示、筛选计数和底部旋钮，要求直接拖动卡片旋转，助手在同一原型落实。**Jarvis的判断：这条探索正在形成更具体的操作要求——会话与进度容易找到，中央对话保持独立，常用动作直接作用于卡片。** 正式产品尚未接入，实体平板上的持续使用体验仍缺。[本人逐轮反馈及原型状态](/archive/records/semantic/entities/projects/lifekernel-pre-question-judgments.md#2026-11-23--单项目下的会话导航形态)

另有一项当日交付：[11月16日当周公司周报](/archive/records/semantic/entities/projects/fayu/weekly-2026-11-16.md)经你确认后写入，并回读核对。报告中的研发工作按其原事件日期理解；11月23日发生的是确认与提交周报。

## 此前改进的后续与本次建议

| 已认可方向 | 本日证据与接续验证 |
| --- | --- |
| 诊断追到具体机制并验证处理 | Yard多段回复丢失与文档图截断已有具体触发机制和修复记录。Jarvis在下次诊断继续主动完成这条链，结合是否仍需本人反复提醒来判断改进效果。[22日批准](/archive/records/semantic/entities/projects/lifekernel/jarvis-assistant.md#已确认原则) |
| 交付讲通完整任务，执行前讲清计划和做法 | 无历史上下文的实验交接资料已形成；独立接手是否顺畅仍待评审反馈。由Jarvis在后续交接说明问题、条件、结果和缺口，并依据接手者实际疑问补正。[4日认可](/episodic/2026/11/04/days/review.md#已认可的改进与后续验证)、[12日补充](/episodic/2026/11/11/days/review.md#11月12日续聊概述需要用具体经历解释) |
| 按逐图操作、等待和返工合计用时评价标注改进 | 本轮未取得新增可比用时，继续保留待验证状态；下一次自然使用反馈时再回看。 |

本日已经发生的本人选择包括保留两套教师选模、后续固定专家比较两种选法，以及要求独立评审资料清楚交代实验条件。研究卡住时回看相近工作，已保存为后续使用要求。其余建议仍归于Jarvis，本轮新增建议聚焦两项：

1. 下次路由讨论从本轮未达到的判据和待区分机制接起，沿已有相近文献核对监督与专家条件，再决定值得验证的一个改变；新实验按相应研究任务确定范围。
2. 下次交接或原型验收用一个真实任务观察接手效果：实验评审者能否直接指出依据和缺口，导航使用者能否找到任务、切换对话并保留输入。具体用时和本人感受按实际反馈保存。

**接续位置：** 优先接路由结果如何影响你对第一项研究下一步的取舍，再结合独立评审反馈讨论开题实验粒度。上述已说过的背景直接复用。今天的主观感受、精力及生活经历没有新增本人记录，留待本人愿意补充时接续；本轮准备结束后保持待聊。

## 实际阅读范围与Wiki整理

准备位置为ThinkPad的 `/home/Shaokun.Tang/Projects/LifeKernel`、`main`。Wiki定位快照为 `dc35e94bfaf1b1feaf598c40743c4c04afdb8719`；读取及编辑发生于窗口闭合后。其他任务已有未提交内容保持原样。

本轮浏览全库目录分布、967篇Markdown的篇幅和状态线索，以及本窗口Wiki更新路径；事件归属以正文日期确定。实际阅读如下：

- 22日草稿全文；4日已认可改进、11日页中的12日补充、Jarvis已确认诊断原则。
- A100折外结果与教师选模记录、八日组内公平性审计及冻结设计；MAE方法页和文献库的本日回看要求。
- 学业规划当前阶段、方向形成和培养约束；独立评审上下文第1—2节的目的、本人要求及完成范围。未重新读取修订Word，也未将资料包其余章节记作本轮实读。
- Yard对齐Items全文、文档网络改动前诊断与实施验收，以及判断记录中的本日文档网络、导航原型和教师选模三项。
- 公司周报当日确认写入及核对记录，用于区分当日交付动作与历史研发经历。

**本日整理：** [折外设计页](/archive/records/semantic/entities/projects/cyanobacteria/experiments/nima-oof-pilot-20261122.md)从“当前运行”更新为已完成对照，统一指向结果页及公平性审计，保留原冻结配方；[文档图谱调研](/semantic/entities/projects/codex-yard/document-network-20261123/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md)将旧实现和选型建议明确归入实施前，连接已完成的验收，保留历史采样条件。当天蓝藻资料已有主题分组，本轮沿用现有结构；长篇实验快照与讨论历史按用途选读，未据篇幅单独拆页。

本轮未回查原始Codex线程、飞书工作活动或PR，未实时探测训练机、标注服务、8765或实体平板。实验和发布状态均按当日已有记录解释。独立评审结论、导师反馈、正式长程训练改善、标注总用时和本人实际体验是具体缺口；本页不声明全来源采集完成。S3保存文档指针、待聊状态和幂等通知回执，后续在本页继续。
