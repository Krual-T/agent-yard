---
type: Note
title: 2026-11-24 复盘准备：明确评价取舍，接手知识构建
description: 接续五级分割日期留出与重度漏检、DATGS社科构建分工及解析遗漏修复，记录Wiki新流程和工具反馈，保存待聊位置
status: draft
tags: [daily-review, personal-reflection]
generated:
  by: agent:jarvis
  at: '2026-11-24T23:37:53+08:00'
sources:
  - id: preparation-conversation
    resource: conversation://codex/01a20e2d-f04f-7740-802b-93097c7d1362
    author: process:codex
  - id: previous-preparation
    resource: /episodic/2026/11/23/days/review.md
    author: agent:jarvis
  - id: earlier-preparation
    resource: /episodic/2026/11/22/days/review.md
    author: agent:jarvis
  - id: accepted-improvements
    resource: /episodic/2026/11/04/days/review.md
    author: agent:jarvis
  - id: diagnosis-principle
    resource: /archive/records/semantic/entities/projects/lifekernel/jarvis-assistant.md
    author: agent:jarvis
  - id: segmentation-overview
    resource: /semantic/entities/projects/cyanobacteria/segmentation.md
    author: agent:jarvis
  - id: full-training-release
    resource: /semantic/entities/projects/cyanobacteria/experiments/deeplab-v13-20261124.md
    author: agent:jarvis
  - id: first-loss-comparison
    resource: /episodic/2026/11/24/experiments/cyanobacteria-sord-emd-dice.md
    author: agent:jarvis
  - id: heldout-comparison-and-diagnosis
    resource: /episodic/2026/11/24/experiments/cyanobacteria-185-losses-validation.md
    author: agent:jarvis
  - id: annotation-ownership
    resource: /semantic/entities/projects/cyanobacteria/annotation/multiuser.md
    author: agent:jarvis
  - id: datgs-role-and-priority
    resource: /semantic/entities/projects/datgs/knowledge-base-v2.md
    author: agent:jarvis
  - id: knowledge-construction
    resource: /semantic/entities/projects/datgs/knowledge-base-v2/wiki-generation-and-concurrency.md
    author: agent:jarvis
  - id: parser-delivery
    resource: /semantic/entities/projects/datgs/knowledge-base-v2/darpa-parsing-migration-design.md
    author: agent:jarvis
  - id: ingest-recovery
    resource: /archive/records/semantic/entities/projects/datgs/knowledge-base-v2/original-index-recovery-20261124.md
    author: agent:jarvis
  - id: wiki-organization
    resource: /archive/records/semantic/entities/projects/lifekernel/wiki-organization-ingest.md
    author: agent:jarvis
  - id: wiki-cutover
    resource: /episodic/2026/11/24/maintenance/wiki-layout-ingest.md
    author: agent:jarvis
  - id: first-source-note
    resource: /semantic/entities/sources/papers/hinton-2015-distilling.md
    author: agent:jarvis
  - id: yard-composer
    resource: /semantic/entities/projects/codex-yard/composer-commands.md
    author: agent:jarvis
  - id: spatial-workspace
    resource: /semantic/entities/projects/codex-yard/holographic-workspace-20261124/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md
    author: agent:jarvis
  - id: decisions-and-feedback
    resource: /archive/records/semantic/entities/projects/lifekernel-pre-question-judgments.md
    author: agent:jarvis
  - id: experiment-navigation
    resource: /semantic/entities/projects/cyanobacteria/experiments/catalog.md
    author: agent:jarvis
  - id: notes-snapshot
    resource: git://lifekernel/6404ae19412822f041d0920bcbdbaed621d9de53/wiki/
    author: project:lifekernel
---

# 2026-11-24 复盘准备

11月24日晚至25日凌晨，本人要求将未复盘的日期与周次放在一起回看。合计、跨期时间线、经验帖对照及本次续聊位置在[日周合看](/episodic/2026/11/24/days/daily-weekly-catch-up.md)；下文保留24日原始准备和当时状态。

回看窗口为北京时间 **2026-11-23 23:30至2026-11-24 23:30，含开始、不含结束**，由 `daily_review.py plan` 确定。实际阅读范围为 **selected**。本页保存待聊材料，本轮尚无本人复盘补充、建议采纳或收尾。下文“你”指汤少坤；训练、实现、部署与核验按Wiki中的助手执行记录归因，解释和建议归于Jarvis。

今天有两项值得接着理解的变化：五级分割补上了日期留出比较，结果进一步暴露了平均质量和重度识别之间的取舍；工作上，你明确接手社科知识构建，又推动补齐此前迁入遗漏的解析能力。**Jarvis的初步判断：你正在把“沿用既有能力、固定比较条件”的要求落实到具体交付，同时也需要更早看见这些交付是否服务于原来的研究和业务目标。** 当天仍有依赖本人追问才被查清的环节，后续应把这部分主动核查交给助手承担。

## 五级分割：有了留出结果，也有了更具体的评价取舍

[昨天的准备](/episodic/2026/11/23/days/review.md)重点是分类路由的固定专家比较及开题依据。今天推进的是水面像素0—4级的五级分割，任务和指标各自保留。你要求用孔星宇与qirz的人工标注重训初步模型，明确排除杜星宇来源，并要求增大batch、覆盖临时v1.3。助手按来源冻结156份人标，完成全量训练，继承人标并生成其余1,044张初稿；随后按你的要求比较SORD和EMD加Dice。[全量训练及发布](/semantic/entities/projects/cyanobacteria/experiments/deeplab-v13-20261124.md)、[156张损失对照](/episodic/2026/11/24/experiments/cyanobacteria-sord-emd-dice.md)

晚间新增29份可信人标后，你确认合并185份、统一回v1.2，并将qirz全部进度和待标任务转到tangshaokun。助手冻结129张训练、56张验证，按整日期隔离，三组各训练40轮、按验证mIoU选模。任务负责人转移后，历史仍保留实际保存者；新增29份的来源账号均为qirz，不能据任务新归属改写操作者。[本人选择与版本修正](/archive/records/semantic/entities/projects/lifekernel-pre-question-judgments.md#2026-11-24--新增五级分割标注的训练来源)、[标签来源及日期划分](/episodic/2026/11/24/experiments/cyanobacteria-185-losses-validation.md#标签来源与统计)、[任务迁移](/semantic/entities/projects/cyanobacteria/annotation/multiuser.md#qirz进度与任务转到tangshaokun2026-11-24)

统一MAP解码的留出mIoU为CE **35.08%**、SORD **38.79%**、EMD² **36.50%**；SORD的Macro-MAE较低，EMD²的重度Recall为 **55.48%**，高于SORD的 **35.73%**。156张记录中的约74%用于训练拟合，本轮分数用于新划分下的跨日期验证，两份协议分别解释。56张验证图同时参与选模，当前仍为单seed、一次日期划分，独立测试尚缺。[完整七项指标与条件](/episodic/2026/11/24/experiments/cyanobacteria-185-losses-validation.md#验证结果)

你随后追问中度召回高、重度低的原因，以及训练是否处理不平衡。助手回放实际裁剪后发现，中度与重度像素份额已接近，重度却只出现在36张训练图中，中度出现在81张；训练重度88.42%集中于一个日期，验证重度85.16%又集中于另一个日期。SORD的中度Recall为85.39%，同时Precision为35.66%，部分较高召回来自中度区域过度预测；真实重度另有相当部分被判为中度或轻度。[配置、裁剪与分日混淆证据](/episodic/2026/11/24/experiments/cyanobacteria-185-losses-validation.md#重度recall排查2026-11-24)

**Jarvis的判断：下一轮应同时考虑重度样例的日期覆盖，以及漏检与多报各自带来的人工修订代价。** 当前的类别权重和图内裁剪处理了像素面积不平衡，重度图像和场景覆盖仍然集中。平均指标领先的SORD与重度识别较好的EMD²都保留了实际用途；最终选择需要连接你希望优先减少的错误。采样改变能带来多少收益，继续由固定划分对照检验；新日期难例也要复核等级边界。

## DATGS：接手内容构建，同时补齐真实资料处理链

凌晨陈泽提出交接AI4SS知识网络，你回应“没问题”。上午会议中，你明确偏好先做社科方向，双方确定由你负责知识构建、抽取质量、摘要职责和文件格式核查；陈泽负责检索、推理及索引进度显示。你会前提出的六类目录关注文献、概念、理论、方法、带语境的论断和争鸣，具体目录与抽取规则继续设计，会议未约定你的明确截止时间。[本人提案、会议定位与分工](/semantic/entities/projects/datgs/knowledge-base-v2.md#当前分工与优先级2026-11-24)

交接后，你仍表示不清楚现有知识构建过程，要求动态HTML解释。助手恢复了共享摘要、profile导读与Wiki主题提取的关系，也在固定午间源码中复现了profile只取前40节、每节前6条要点的输入截取。关于后段独有结论的覆盖，现有记录保留了改造建议，尚缺后续修正与质量验证。[流程与长文输入边界](/semantic/entities/projects/datgs/knowledge-base-v2/wiki-generation-and-concurrency.md#当前原文构建链2026-11-24)

你追问自己此前开发过的PaddleOCR是否还在、要求复用DARPA为何没有带过来。历史核查确认：DARPA原能力保留，AI4SS两条原生链首次接入时采用本地解析，早先迁入留下了OCR缺口。你要求1:1迁入后，助手补齐共享解析并启动开发机环境，前后端PR1127／1463指向develop，按当晚记录均待评审合入。[遗漏形成过程](/semantic/entities/projects/datgs/knowledge-base-v2/wiki-generation-and-concurrency.md#pdf-ocr的迁入历史2026-11-24核查)、[实施与交付状态](/semantic/entities/projects/datgs/knowledge-base-v2/darpa-parsing-migration-design.md#实施状态与验证2026-11-24)

晚间真实PDF和DOCX又遇到入库失败。两份文件的解析结果已保存，失败来自API和worker所用数据库漏建独立检索投影。助手补齐既有初始化步骤，沿原解析版本重试，22:19记录中两份文件的索引、导读和Wiki均恢复。**这是本日一条完整的因果定位：沿已保存的阶段产物找到实际失败位置，再复用原版本恢复。** 部署说明遗漏由助手补正；本次恢复没有要求你重新上传或重做OCR。[具体原因、处理及真实检索验证](/archive/records/semantic/entities/projects/datgs/knowledge-base-v2/original-index-recovery-20261124.md)

**Jarvis的理解：解析补齐解决了接手知识构建时的一项实际前置条件，社科内容质量接下来需要独立验收。** 六类目录提案已经提出了可检验的要求：概念保留多重定义，论断带样本、地区和年份，冲突保留各自语境。下一次相关交付适合用一份真实社科资料走完处理，再核对生成知识是否保留这些信息。当前材料尚未给出社科skill或上述内容质量的完成依据。

## Wiki与Yard：保存依据的流程落地，交互继续接受真实反馈

你批准Wiki按来源摘要、复用知识、项目状态和过程记录分开组织，原件使用RustFS保存与回读。当天迁移已完成，旧待聊文档可从新路径恢复，原有复盘调度已恢复；首份蒸馏论文摘要保留具体阅读范围和未读章节，原PDF已按固定版本回读核对。[本人目标与现行流程](/archive/records/semantic/entities/projects/lifekernel/wiki-organization-ingest.md)、[切换验收](/episodic/2026/11/24/maintenance/wiki-layout-ingest.md)、[首份来源摘要](/semantic/entities/sources/papers/hinton-2015-distilling.md)

**Jarvis的判断：这项安排为后续压缩记忆保留了可回查的依据。** 项目页可以集中说明当前结论，实验条件和历史选择仍有独立入口，来源摘要也保留其实际阅读边界。本轮准备已直接恢复迁移后的23日草稿，并取得24日新路径；这是窗口闭合后的使用观察。长期检索是否更容易、整理投入是否合适，继续按实际使用反馈判断。

Yard当天补上斜杠命令、技能与插件发现及文件夹上传；你指出首版样式没有对齐原版后，助手又按原版菜单分组与样式修正并更新8765。凌晨的全息工作台讨论也属于本窗口：你认可方向、评价执行欠佳，要求看别人怎样实现；助手据此转向内容窗口的操纵与空间组织参考。前者已有部署记录，后者继续处于建议与原型阶段，实体平板体验尚缺。[命令菜单交付与返工](/semantic/entities/projects/codex-yard/composer-commands.md)、[本人反馈及现成实现调研](/semantic/entities/projects/codex-yard/holographic-workspace-20261124/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md)

这两项反馈提供了一个具体提醒：功能路径可用之后，视觉与操作仍需按你给出的参照验收。首版菜单和全息原型都经过本人继续纠正；下一次由助手在交付前对照已明确的参照完成检查，并保留真实设备使用这一项缺口。

## 此前改进的后续与接续位置

| 已认可方向 | 本日证据与后续验证 |
| --- | --- |
| 追到现象的具体机制并验证处理 | 重度召回已追到裁剪、日期覆盖与预测分布，入库失败已追到检索投影并恢复。两条仍有本人追问触发，Jarvis在下一次诊断应主动完成这条链，按是否仍需重复提醒回看效果。[22日批准](/archive/records/semantic/entities/projects/lifekernel/jarvis-assistant.md#已确认原则) |
| 交付先讲通完整任务 | 今天本人仍需追问知识构建如何运作，说明此前交付在理解与接手上还有缺口。Jarvis下次相关交付用实际资料讲清输入、处理、知识产出及来源，再观察是否仍需本人补问连接关系。[4日认可](/episodic/2026/11/04/days/review.md#已认可的改进与后续验证) |
| 按操作、等待与返工合计用时评价标注改进 | 本轮有新预标模型、进度归属与界面修正，尚无可比的人工逐图总用时。Jarvis在下次自然使用反馈时继续恢复实际效果，保持待验证。 |

本轮新增建议聚焦两项，尚未记录为本人采纳：

1. 后续五级分割比较固定标签快照、日期划分、选模与解码，连同3／4级Precision、Recall和人工修订代价一起决定候选；需要新实验时再沿研究任务确定范围。
2. 下一次DATGS知识构建交付，由Jarvis用真实社科资料核对带语境的论断、多重定义和冲突是否进入可追溯的知识产物，同时接续长文profile覆盖缺口。

**接续位置：** 优先聊五级分割中你希望先减少的错误，以及这次留出结果怎样影响下一步选择；随后接社科知识构建的优先交付。分类路由下一步、开题独立评审和导师反馈仍沿23日草稿保留，当前材料没有新的结论。今天的主观感受、精力和生活经历未取得新增本人陈述，留待本人愿意补充时接续。准备结束后保持待聊。

## 实际阅读范围与Wiki整理

准备位置为ThinkPad `/home/Shaokun.Tang/Projects/LifeKernel`、`main`。定位快照为 `6404ae19412822f041d0920bcbdbaed621d9de53`，读取与编辑发生于窗口闭合后。Wiki迁移产生的大批路径更新仅用于定位，事件归属以正文日期和原记录时间确定。其他任务的暂存及未暂存修改保留。

本轮浏览全库1,080篇Markdown的目录分布、篇幅与状态线索，再围绕上述主题阅读：

- 22／23日草稿全文，4日已认可改进和Jarvis已确认的诊断原则相关段落；11日草稿只用于恢复相关协作反馈。
- 分割入口、156张全量训练与损失对照、185张留出及重度召回排查全文；标签版本页全文，实验目录及多人协作的本日任务转移、筛选进度与空任务修正段落。
- DATGS知识库v2与入库恢复页全文；解析迁入设计从目标读至实施、PR、运行及格式规则；构建链的11月24日快照、长文输入和OCR历史，早期章节仅浏览标题与定位线索。
- Wiki分层设计、迁移验收、首份论文摘要和周期复盘入口；Yard命令菜单、全息工作台调研全文，以及判断记录中的本日来源选择和导航反馈相关范围。首份摘要中的论文主张按作者归因，本轮未重新读取论文原件或核验公开参考的最新状态。

**本日整理：** [蓝藻实验总表](/semantic/entities/projects/cyanobacteria/experiments/catalog.md)将“独立留出验证待做”更新为已完成185张日期留出对照的接续；[DATGS构建链](/semantic/entities/projects/datgs/knowledge-base-v2/wiki-generation-and-concurrency.md#当前原文构建链2026-11-24)区分午间固定develop快照与晚间任务分支运行，连接解析迁入和真实入库恢复，保留当时OCR遗漏的证据。全库已在当天完成用途分流，本轮沿用新目录，长篇协议参考与历史实验按用途选读，未按篇幅另行拆页。

本轮未回查原始Codex线程、飞书活动或PR，未实时访问实验主机、标注网站或DATGS／Yard业务页面。外部项目状态按当天Wiki记录理解；社科构建质量、profile后段覆盖修正、重度跨日采样的干预效果、标注总用时及本人体验为具体缺口。S3保存本页指针、待聊状态和幂等通知回执，后续在同页继续。
