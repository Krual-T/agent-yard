---
type: Note
title: 2026-11-13 复盘准备：重新核对分类标注与专报体裁
description: 接续模型错误诊断与人工复核，回看五级标签、六体裁原文依据、模型迁移取舍及Yard客户端访问
status: draft
tags: [daily-review, personal-reflection]
generated:
  by: agent:jarvis
  at: "2026-12-15T20:19:16+08:00"
sources:
  - id: preparation-conversation
    resource: conversation://codex/01a1d588-0472-7320-8b5a-3da2dce6222c
    author: process:codex
  - id: previous-review
    resource: /episodic/2026/11/12/days/review.md
    author: agent:jarvis
  - id: continuing-review
    resource: /episodic/2026/11/11/days/review.md
    author: agent:jarvis
  - id: accepted-improvements
    resource: /episodic/2026/11/04/days/review.md
    author: agent:jarvis
  - id: weekly-follow-up
    resource: /episodic/weeks/2026/2026-W45/review.md
    author: agent:jarvis
  - id: annotation-workspace
    resource: /semantic/entities/projects/cyanobacteria/annotation/workspace.md
    author: agent:jarvis
  - id: classification-failures
    resource: /episodic/2026/11/12/experiments/cyanobacteria/classification/diagnostics/e0-failures.md
    author: agent:jarvis
  - id: classification-plan
    resource: /semantic/entities/projects/cyanobacteria/history/classification-morphology-v2.md
    author: agent:jarvis
  - id: cyanobacteria-overview
    resource: /semantic/entities/projects/cyanobacteria-water-bloom-vision.md
    author: agent:jarvis
  - id: hab-transfer-review
    resource: /semantic/concepts/computer-vision/bloom-classification-methods.md
    author: agent:jarvis
  - id: mbaunet-experiment
    resource: /semantic/entities/projects/cyanobacteria/experiments/mbaunet-v1.md
    author: agent:jarvis
  - id: writing-genres
    resource: /semantic/entities/projects/zhuanbao-writing-agent-team.md
    author: agent:jarvis
  - id: writing-original-material
    resource: /semantic/concepts/writing/%E5%85%AD%E7%B1%BB%E4%B8%93%E6%8A%A5%E5%86%99%E4%BD%9C%E4%B8%8E%E7%BB%B4%E5%BA%A6%E8%B7%AF%E7%94%B1.md
    author: agent:jarvis
  - id: yard-client-access
    resource: /archive/records/semantic/entities/projects/agent-task-workbench.md
    author: agent:jarvis
---

# 2026-11-13 复盘准备

回看窗口为北京时间 **2026-11-12 23:30至2026-11-13 23:30，含开始、不含结束**，由`daily_review.py plan`确定。实际阅读范围为 **selected**。本页为待聊草稿，之后继续在同页补充；本轮尚无本人的本日收尾、感受或新增改进采纳。项目运行与交付状态来自已登记Wiki，本轮没有访问训练机、业务服务或全量采集飞书活动。

**Jarvis的初步理解：今天两项值得接起来看的选择，是重新核对分类标注，以及重新划分专报体裁。** 昨天分类在分析专家与路由为什么收益小，写作在核对四个体裁的用途；今天你把分类的人工纠正路径做到了可操作，也用论文重新确定了六种体裁。这里延续了此前分割复核中直接控制结果的做法。对错误的解释、实际标签和原始材料开始有了更具体的核对入口。这个变化在你看来解决了什么、有没有减轻工作负担，还需要结合你的体验理解。

## 分类与标注：把疑似问题推进到逐图纠正

**期初已有的线索。** 12日晚的E0诊断确认后期过拟合，也发现相邻航拍画面异标签的复核候选。你指出“标注问题也挺大的，有些好像都标注错了”，随后又提出反光、绳索及颗粒误标为带状的可能性。这些是本人观察与待检验解释，原有错误比例和具体错标仍按复核证据判断。[诊断及本人观察](/episodic/2026/11/12/experiments/cyanobacteria/classification/diagnostics/e0-failures.md#34-标注质量训练与验证都需要复核)

**本日有了直接改标的入口。** 你要求建立分类重标注网页，再与分割合并到7860，随后明确以后统一用0无水华、1无明显水华、2轻度、3中度、4重度讨论分类任务。助手完成旧编号换算，保留旧库、原分类决定、模型预测和逐条修改历史；后续训练从新标注导出构建清单。标签迁移时的记录已有492张人工复核决定，晚间操作历史继续增加，不能把历史事件数当作已复核图片数。[标签与存储](/semantic/entities/projects/cyanobacteria/data/labels-and-versions.md#当前分类标签)

你还要求参考样例、实际操作历史回看、刷新续标和放大后的缩放。分割中22张审核异常恢复为人工待处理，后续保存导航记录显示1,200张均已采纳。恢复过程保留原模型输出和人工决定；这些状态说明人工已能继续处理具体图片。逐图用时、判断一致性与重做次数，本日材料尚无可比测量。[复核与恢复](/semantic/entities/projects/cyanobacteria/annotation/workspace.md#数据与操作)、[浏览与参考图](/semantic/entities/projects/cyanobacteria/annotation/workspace.md#浏览缩放与参考图)

**Jarvis的解释：这把此前分割的人工控制路径扩展到了分类。** 4日复盘中，你希望每张图少花时间；本日把回看、纠正、撤销和继续下一张放进同一流程，能够处理当下的标注工作。参考图也为类别边界提供了可共同查看的实例。现有记录支持“人工纠正更容易接续”，实际省时与新标签质量仍待使用证据。后续比较模型时，应保留标签版本与冻结划分；五级标签的编号换算、人工重判和模型变化分别记录，才能解释分数的来源。

**对干扰因素的认识也变得更具体。** 13日对16张定向样例做了注意力与类别归因，并在4张上局部干预。02号无藻误报图中，用同图水面替换岸边绿植区域后，颗粒分数由70.92%降到50.73%，等面积水面对照仅下降0.43个百分点；该图所选反光区域的修改响应较小。这为“先看岸边背景依赖”提供了个例依据。其他图的绳索、浮拦与真实藻带响应各异，本批继续按探索性个例解释。[局部干预](/episodic/2026/11/12/experiments/cyanobacteria/classification/diagnostics/e0-failures.md#36-注意力类别归因与局部干预2026-11-13)

这段经历值得继续理解的是：发现模型与目视判断不一致后，你对哪些图片该判哪一级，是否已经形成了更清楚的依据。当前材料还缺“无水华／无明显水华”等相邻等级在实际混合画面中的本人判据，以及返工主要来自判定困难还是操作等待。草稿保留这些区分，回来后择一个实际例子接续。

## 科研候选：把论文的模型放回现有输入、标签和代码中判断

**你限定了论文调研要回答的问题。** 对两篇HAB工作，你要求看模型能否直接推理、或用现有数据训练，保持当前任务；随后询问能否借用改进点。助手的核查分别覆盖输入通道、标签含义、权重可得性，以及项目已经采用的损失与网络机制。当前材料把RGB视觉等级、细胞浓度等级、遥感指数风险图的定义分别保留，也把已有Dice、像素加权和图文监督对应到了现有实现。[本日迁移评估](/semantic/concepts/computer-vision/bloom-classification-methods.md#14-两篇hab模型迁移到现有任务的价值2026-11-13)

晚间你另要求在V1上运行MBAUNet。助手按论文做RGB迁移，保留原V1二值标签、日期隔离和896评测入口，训练结束后自动与E0同口径评测。未找到论文作者的代码，编码器版本和部分接线由本次实现补定；22:58因GPU1已有其他训练，实验从同一初始化转到GPU0。读取到的23:07记录仍显示完整训练已启动，尚无最终对照。[实验范围与运行入口](/semantic/entities/projects/cyanobacteria/experiments/mbaunet-v1.md)

**Jarvis的判断：这些动作使候选的筛选条件更明确。** 模型需要具备可接入的输入、与现有标签相符的输出，以及相对现有代码的新增机制；实际价值再由固定数据上的对照决定。MBAUNet提供了一个正在运行的具体候选，HAB评估保留了取舍依据。W45已采纳的“一页第二工作点候选”仍需说明研究问题、可用数据和独立贡献；本次读到的材料尚无该页定案，实验结果与独立贡献继续各自核对。

## 专报：六体裁已确定，论文原文成为当前查阅依据

12日还在修正四体裁描述与实际用途。13日你要求参考周湘智论文重新分类，并明确决定采用政策建议、调查研究、形势研判、经验借鉴、事件回应、会议综述六种体裁；同时要求按基本结构等七个维度组织，纳入全部结构模式及其选用过程。[本人六体裁决定](/semantic/entities/projects/zhuanbao-writing-agent-team.md#六体裁决定2026年11月13日)

随后你明确要求论文“原文原封不动”，认为作者表述已经很好。助手据此撤下自拟的简化选用条件，保存论文第2—4节原文及适用说明、案例，六体裁和七维度保留为查阅索引。业务代码仍为旧四体裁，本轮知识梳理没有完成六体裁接入，也没有确认新的产品选用规则。[原文与索引的范围](/semantic/concepts/writing/%E5%85%AD%E7%B1%BB%E4%B8%93%E6%8A%A5%E5%86%99%E4%BD%9C%E4%B8%8E%E7%BB%B4%E5%BA%A6%E8%B7%AF%E7%94%B1.md)

**Jarvis的解释：本日纠正了助手对这份材料的处理方式。** 你需要保留作者已经写清楚的结构和适用说明，助手此前的简化增加了再次核对与纠偏的工作量。之后若把这些材料接入写作流程，助手应先把所引用的原文、使用位置和待决定的规则摆清楚，再由实际写作案例检查是否选得合适。这个责任与11日续聊中“动手前先讲清计划和做法”的要求相接；本轮没有把此建议记为新采纳的实现任务。

## Yard：客户端访问补上了具体使用步骤

你要求SSH服务转发到访问Yard的电脑或Pad6，并用“端口转发管理”替换原菜单入口。助手实现了从已登记SSH设备选择来源和接收端，随后按你的指令更新正式服务。已有记录包含真实Pad6从自己的回环端口访问临时来源服务的验证；Yard私钥保留在主机，接收设备仍需SSH服务与登录授权，断线和Yard重启后手动启动。本日没有配置长期转发规则。[需求、使用边界与上线](/archive/records/semantic/entities/projects/agent-task-workbench.md#客户端端口转发2026-11-13)

这沿用了8日“脱离Codex App也能使用”的明确定位，并把远端服务怎样到达客户端补成了可操作入口。真实长期服务是否更容易访问、断线后的操作是否有负担，仍待日常使用反馈；本日材料尚无这部分本人体验。

## 此前改进的后续与待聊位置

| 已认可方向 | 本日后续证据与接续 |
| --- | --- |
| 既定标注要求下比较逐图用时，包含操作、等待与返工 | 分类和分割已有连续复核、恢复与回看路径；本轮未取得可比用时。负责人仍为Jarvis，在下一次相关使用反馈或流程评价时沿原口径回看。[原认可](/episodic/2026/11/04/days/review.md#已认可的改进与后续验证) |
| 交付讲通完整任务，执行前先说清计划与做法 | 写作材料的简化仍需本人纠正。Jarvis下次相关说明先展示引用什么、放在哪里、会改变什么，再观察本人能否直接判断方向。[此前续聊](/episodic/2026/11/11/days/review.md#11月12日续聊概述需要用具体经历解释) |
| 下一周形成一页第二工作点候选 | 新错例、标注边界、模型迁移核查和MBAUNet实验提供了输入；本次未读到一页候选成稿。Jarvis在后续选题讨论组织问题、数据与独立贡献，由本人决定，相关周复盘继续检查。[W45约定](/episodic/weeks/2026/2026-W45/review.md#已认可做法及本次回看) |

**本轮建议保留两项做法：** 模型比较同时标明标签版本、数据划分与实际错误；使用已有写作资料时，保留原文依据，并把拟采用的规则单独说清。它们仍为Jarvis建议，本轮没有新增本人采纳决定、实验安排或日程。

**接续位置：** 优先从本日实际复核的一张图开始，理解五级标签是否让你更容易决定、最费时间的环节现在在哪里，再连接到11日尚未聊完的分类路线认识。已有模型与实现背景由材料恢复，交流不要求重新复述。若本人想先聊六体裁，就接续原文保存与实际选用的期望。本日的心力、感受、生活和关系经历暂无新增本人陈述；此前待聊日期各自保留，不代本人收尾。

## 实际阅读范围与Wiki整理

本轮在`/home/Shaokun.Tang/Projects/LifeKernel`、`main`准备，完整读取自动化入口、Skill实例AGENTS与Registry，以及每日准备、续聊、分析和笔记阅读办法。浏览全库859篇Markdown的目录分布、篇幅与近期修改线索，用窗口内Wiki提交路径定位候选，事件日期回到正文。12日准备全页用于恢复期初状态；11日续聊、4日已认可改进和W45改进及选题交流按对应章节回看，旧助手判断保留原归因。

本日重点读取标注工作台和MBAUNet页全篇，E0失败分析的当前判断、口径、复核及局部干预部分；分类推进页的旧目标与正则化队列快照；方法报告的范围说明、来源及第14节。另读专报项目页六体裁决定与旧四体裁边界、原文资料页的来源和导航范围，以及Yard页。蓝藻总览读取了来源、现行标签、MBAUNet入口与当前规划部分。论文与运行证据使用这些页面已记录的结论，本轮未重新打开论文全文、读取全部旧Prompt或回查原始对话、飞书活动、PR差异与实时运行。

**本日Wiki整理：** 修正[分类推进页](/semantic/entities/projects/cyanobacteria/history/classification-morphology-v2.md)、[方法报告开头](/semantic/concepts/computer-vision/bloom-classification-methods.md)和[项目总览当前规划](/semantic/entities/projects/cyanobacteria/history/project-context-202608-202611.md#当前规划任务)，将旧形态实验、11月12日训练快照与13日起的五级分类标签分开说明，现行类别仍只在标注工作台维护。总览接入MBAUNet实验入口，保留尚无完整结果的状态。长篇候选中的协议手册、历史实验及综合方法页沿用既有目录；本轮整理聚焦已核实的时态与标签冲突，未改写研究原文或历史成绩。其他任务未完成的Prompt、判断记录与工作树修改保留原样；导航、OKF和检索按Using Wiki同步。

具体缺口为旧分类队列的后续结果、新标注的固定训练版本、MBAUNet完整对照、六体裁实际选用与成文效果，以及本人对复核耗时和当日经历的体验。状态与通知回执通过既有S3日状态保存；材料准备后结束本轮，待本人择时交流。
