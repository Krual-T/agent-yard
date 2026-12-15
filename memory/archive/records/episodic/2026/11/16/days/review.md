---
type: Note
title: 2026-11-16 复盘准备：图片难定级后的探索与交付核对
description: 接续蓝藻聚类和疑似错标复核、Wiki内核迁入与复审、Yard跨设备使用和WSL修复，保留待聊判断与缺口
status: draft
tags: [daily-review, personal-reflection]
generated:
  by: agent:jarvis
  at: "2026-12-15T20:19:17+08:00"
sources:
  - id: preparation-conversation
    resource: conversation://codex/01a1e4fb-0365-7980-8918-da58c61a2898
    author: process:codex
  - id: previous-review
    resource: /episodic/2026/11/15/days/review.md
    author: agent:jarvis
  - id: accepted-improvements
    resource: /episodic/2026/11/04/days/review.md
    author: agent:jarvis
  - id: collaboration-feedback
    resource: /episodic/2026/11/11/days/review.md
    author: agent:jarvis
  - id: weekly-context
    resource: /episodic/weeks/2026/2026-W46/review.md
    author: agent:jarvis
  - id: annotation-workspace
    resource: /semantic/entities/projects/cyanobacteria/annotation/workspace.md
    author: agent:jarvis
  - id: classification-owner-observation
    resource: conversation://codex/01a1e447-a5b6-7243-855e-bbd00d4f3395
    author: human:tang-shaokun
  - id: image-clustering
    resource: /semantic/entities/projects/cyanobacteria/data/image-clustering.md
    author: agent:jarvis
  - id: graduate-planning
    resource: /semantic/entities/projects/hhu-masters-research-planning.md
    author: agent:jarvis
  - id: wiki-generation
    resource: /semantic/entities/projects/datgs/knowledge-base-v2/wiki-generation-and-concurrency.md
    author: agent:jarvis
  - id: wiki-mechanism-comparison
    resource: /semantic/entities/projects/datgs/ai4ss/2026-11-16-weknora-wiki-comparison/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md
    author: agent:jarvis
  - id: wiki-pr1098-review
    resource: /episodic/2026/11/16/reviews/ai4ss/2026-11-16-weknora-wiki-comparison/pr1098-review.md
    author: agent:jarvis
  - id: yard-interaction
    resource: /semantic/entities/projects/codex-yard/interaction-fixes-2026-11.md
    author: agent:jarvis
  - id: yard-notifications
    resource: /archive/records/semantic/entities/projects/agent-task-workbench.md
    author: agent:jarvis
  - id: wsl-repair
    resource: /semantic/entities/infrastructure/wsl-network-and-performance.md
    author: agent:jarvis
  - id: device-context
    resource: /semantic/entities/infrastructure/devices-and-access.md
    author: agent:jarvis
  - id: ppt-diagnosis
    resource: /semantic/entities/projects/datgs/incidents/ppt-upload-formats.md
    author: agent:jarvis
  - id: notes-at-reading
    resource: git://lifekernel/6af4e793b8d64a929fa96464cb5c5278472be38a/wiki/
    author: project:lifekernel
  - id: out-of-sample-reference
    resource: https://docs.cleanlab.ai/stable/tutorials/pred_probs_cross_val.html
    author: organization:Cleanlab
---

# 2026-11-16 复盘准备

回看窗口为北京时间 **2026-11-15 23:30至2026-11-16 23:30，含开始、不含结束**，由 `daily_review.py plan` 确定。实际阅读范围为 **selected**。本页是待聊草稿，事实来自下列选读材料；解释和建议归于Jarvis。本轮尚无本人复盘补充、收尾或新增改进采纳。

**今天新增的一个重要困难，是你明确说分类时很多图片仍难定级，并提出用轮流训练、预测和复核来继续探索。** 昨天已经把标注版本、保存和恢复处理清楚，今天的问题进一步触及判断依据。Wiki内核对照和Yard使用反馈也在检验已有交付：相同资料经过系统后怎样变化，实际设备上又能否顺利接着工作。这些经历值得结合具体结果回看，个人精力与感受仍待本人补充。

## 蓝藻：先看到了数据差异，也重新遇到了分级依据

本日按你要求，助手在A100对4161张分类原图提取DINOv2特征，比较K-Means和HDBSCAN并生成完整浏览页。人工标签未参与聚类；7—8簇便于浏览视觉差异，默认HDBSCAN得到8簇、覆盖31.5%，另外2850张未归簇。代表图中能看到构图、水华聚集、反光及岸边植被等差异。这些观察用于理解原图结构，现行分类仍沿用已确定的五级严重程度。[实验与解释范围](/semantic/entities/projects/cyanobacteria/data/image-clustering.md)

20:16，你在另一个对话直接说明，很多图片很难界定污染级别，询问能否一半训练、预测另一半，再反过来，查看错误集中在哪些类别和图片，复核疑似错标后反复迭代。这项设想仍为候选，本日选读材料没有对应训练或改标结果。[本人原话](conversation://codex/01a1e447-a5b6-7243-855e-bbd00d4f3395)、[工作台记录](/semantic/entities/projects/cyanobacteria/data/labels-and-versions.md#当前分类标签)

**Jarvis的初步理解：你开始尝试把难以逐张判断的问题，组织成可以集中比较、优先复核的样本集合。** 这接上了11月6日认可的“从实际问题出发”选题认识，也为二值数据集层次化提供了具体困难。当前仍需区分几种来源：已有标签中的零星错误、相邻等级的判据含混，以及模型受构图或光照影响的识别困难。不同原因对应不同处理；本轮材料尚未给出这些原因的分布。

这一设想对应经典的噪声标签筛查问题。常见做法是用交叉验证得到每张图的样本外预测概率，再据此寻找疑似标签问题；两半互换属于这种预测安排。预测分歧可以帮助安排人工复核顺序，最终改标需要回到可观察的分级依据。[Cleanlab官方方法说明](https://docs.cleanlab.ai/stable/tutorials/pred_probs_cross_val.html)

**后续值得优先恢复的是一张实际难例的判断过程。** 若困难反复集中于相邻等级、现有参考图也难以裁决，应先校准分级依据；若依据稳定而部分样本标签明显不合，则可用筛查排序集中复核。这是Jarvis的条件性建议，尚未成为本人采纳的实验安排。本次聚类已探索历史测试原图，后续模型成绩继续注明标签版本、划分和独立评测范围。

## Wiki：比较口径变具体后，交付也有了可复现的反例

今天你从Wiki没有互链、页面和目录怎样生成的问题出发，要求与WeKnora细比；随后指出上一版混入了等价入口与命名，要求围绕实际内核。助手据此固定相同原文、已有页面和变更事件，重写比较：原AI4SS逐资料生成贡献后拼接，WeKnora先归一主题身份，再结合旧正文与新证据改写。本人随后授权实现。[本人口径与机制比较](/semantic/entities/projects/datgs/ai4ss/2026-11-16-weknora-wiki-comparison/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md#比较口径与结论)

实现已交付后端PR1098和前端PR1429，涵盖主题复用、证据融合、目录、互链、撤回及持久恢复；记录中的两项PR均未合并部署。新图算法在有效空间181页上只读投影出172条同来源边，业务页面保持原样；这些边表示来源关联，正文语义重组和补链另有处理过程。[当前交付及数据口径](/semantic/entities/projects/datgs/knowledge-base-v2/wiki-generation-and-concurrency.md#当前交付weknora式wiki内核2026-11-16)

同日晚间，你又要求按开发意图审阅。独立复审确认主体方向相符，同时发现五项P2：表格补链、关闭自动Wiki后的索引失败终态、显式重建的收尾、循环正文拒写及提取粒度策略。具体反例包括表格补链后数值退出解析结果，以及任务已死信而资料仍显示处理中。完成资料停用分块后的Wiki传播缺口也继续保留。审阅结论为修正后再合并。[固定来源、复现与结论](/episodic/2026/11/16/reviews/ai4ss/2026-11-16-weknora-wiki-comparison/pr1098-review.md)

**Jarvis认为，今天这次纠正把“完整复用”落实到了可检查的行为。** 它接上11月4日已认可的讲通完整流程：同一份资料怎样进入页面，新增证据怎样更新旧正文，关闭开关或发生失败后怎样结束。现有复审给出了交付需要补齐的反例；助手应承担先核对既定范围和实际消费者的责任。真实资料的主题覆盖、事实质量和引用充分性仍待后续评估，本轮记录的是实现、审阅及交付状态。

## Yard：通知接上了，继续使用又暴露出新的等待和预览问题

你要求电脑与Pad统一使用浏览器通知，确认通知“可以了”后，又建议复用Settings已有的Notifications。助手已按后续授权把设备启停、提醒类别和测试入口整合到“设置→常规→通知”并上线，已有订阅继续保留。这个过程同时补齐提醒能力和既有设置入口，与你此前希望减少多Agent切换、迅速知道进度的用途相连。[通知反馈、整合与上线](/archive/records/semantic/entities/projects/agent-task-workbench.md#浏览器任务通知2026-11-16)

实际材料继续暴露出预览边界：Markdown的本机图片原被转换成桌面App专用地址，修复上线后从正式HTTPS原会话打开文档，27张PNG全部显示。聚类浏览页约22MB，原本机链接在另一台设备上指向该设备自身的回环地址，直接文件预览又超过原5MB限制；这两条路径已修复并部署，最后一轮HTML界面复验因Chrome关闭仍待继续。正式版本的HTTP字节检查与完整界面使用结果分别保留当前证据。[图片修复](/semantic/entities/projects/codex-yard/interaction-fixes-2026-11.md#markdown-引用图片2026-11-16)、[HTML部署与复验缺口](/semantic/entities/projects/codex-yard/interaction-fixes-2026-11.md#html-完整可视化与大文件预览2026-11-16)

你还反馈进入会话时历史加载很慢。诊断发现，首批正文受到冷启动、多主机请求与旧历史预读等影响；修复让最近三轮摘要先显示，旧消息和工具过程按需读取。该修复已完成独立环境验收，**截至本日记录尚未更新正式服务**；正式客户端改后耗时待上线实测。[诊断、修复及部署边界](/semantic/entities/projects/codex-yard/interaction-fixes-2026-11.md#进入会话时历史加载慢2026-11-16已修复待更新服务)

**Jarvis的判断：这些反馈使交付需要沿你的实际使用路径继续核对。** 今天的路径已经具体到收到通知、回到原会话、打开真实文档或聚类页，以及尽快读到正文。原会话图片已取得在线证据；HTML最终界面和历史修复上线仍有明确缺口。后续验收沿这些入口接续，保留原数据、转发与通知状态。这是助手的执行改进建议，本轮没有替本人授权部署或浏览器操作。

## 设备与文件排查的补充经历

你要求检查小新WSL的网络和卡顿，同时检查DCF的星曜，随后授权两机修复。记录显示，两台均修复了代理和运行环境，小新另恢复自动DNS及SSH、常驻服务的环境；真实Codex请求均已通过。实际应用在什么目录、什么操作下仍卡顿尚未明确，跨Windows盘的小文件基准只保留其测量条件。[两机结果与剩余问题](/semantic/entities/infrastructure/wsl-network-and-performance.md#小新当前修复结果)

DATGS聊天PPT排查先用合成样本验证格式支持，后用你提供的原文件定位：内容为PPTX、后缀为`.ppt`，两台后端均在内容校验阶段拒绝；按`.pptx`校验虽通过，文件本身没有幻灯片，后续仍无正文可解析。这次取得的是原文件原因，业务代码和服务没有改动。[原文件复现](/semantic/entities/projects/datgs/incidents/ppt-upload-formats.md#原文件复现)

## 此前改进的后续与接续位置

| 已认可方向 | 本日后续与下次验证 |
| --- | --- |
| 交付先讲通完整任务；动手前说明准备做什么、怎样做 | Wiki比较按相同输入和事件展开，复审仍发现行为遗漏。下一次同类交付由Jarvis先核对实际范围，用具体输入、结果和失败后处理讲清流程，再回看是否仍需本人重复纠正已有要求。[4日认可](/episodic/2026/11/04/days/review.md#已认可的改进与后续验证)、[12日反馈](/episodic/2026/11/11/days/review.md#11月12日续聊概述需要用具体经历解释) |
| 按逐图操作、等待和返工合计用时评价标注改进 | 本日新增了难以判级的直接反馈和样本筛查设想，尚无同口径人工总用时。Jarvis在下一次自然标注反馈中先恢复实际难例，区分判断耗时、工具等待及返工，再评价自动化收益。 |
| 形成一页能与导师讨论的研究候选材料 | 当前两条主线为分类与分割MAE、二值数据集层次化，预计11月21日前写开题报告；本次选读材料未见新增的一页研究材料或题名进度。沿原分工由Jarvis组织、本人决定，下一次开题讨论检查问题、数据和独立贡献是否讲清。[当前安排与原认可](/semantic/entities/projects/hhu-masters-research-planning.md#当前阶段) |

本轮优先保留两项建议：结合真实难例校准分级依据；沿真实任务核对已交付能力的完整结果。两项均为Jarvis建议，具体训练、改标和部署继续按各任务的既有决定处理。

**接续位置：** 本人回来后可从一张难定级的分类图继续，理解当时在几个等级之间怎样取舍，再连接样本筛查是否值得推进。已有工具、标签、聚类与交付事实直接复用。本轮没有新增的生活、感受、精力和关系体验陈述，不从任务或记录数量推断这些状态。

## 实际阅读范围与Wiki整理

准备位置为ThinkPad `/home/Shaokun.Tang/Projects/LifeKernel`、`main`，阅读时HEAD为`6af4e793b8d64a929fa96464cb5c5278472be38a`。完整读取日报自动化入口、周期复盘Skill、实例AGENTS与Registry，以及每日准备、续聊、分析、笔记阅读和实例周期流程。通过本窗口Wiki更新路径定位候选，以正文事件日期确定归属；15日草稿在本窗口提交，所描述经历继续归入其原日期。

写入前浏览全库878篇Markdown的目录、篇幅与近期修改线索。重点读取本日蓝藻聚类与工作台、Wiki当前交付与实施前快照、机制比较开篇及PR1098复审、Yard本日反馈与部署、WSL修复和PPT排查。回看15日草稿、4日已认可改进、11日页中的12日续聊、W46周草稿及学业规划。设备页仅选读与Windows浏览器和Pad6常驻相关的段落。

为核实标注困难的本人原意，按Registry仅回查LifeKernel线程`01a1e447-a5b6-7243-855e-bbd00d4f3395`在本窗口的可见用户消息，显式应用既有排除名单并排除当前准备线程。原记录为本机`rollout-2026-11-16T20-14-28-01a1e447-a5b6-7243-855e-bbd00d4f3395.jsonl`第14行，UTC12:16:50，即北京时间20:16:50；读取器未报告上下文缺口或失败。公开检索并阅读Cleanlab官方样本外预测说明，作为方法参照。

**本日Wiki整理：** 在[标注工作台的分类标签段](/semantic/entities/projects/cyanobacteria/data/labels-and-versions.md#当前分类标签)补上[原图聚类](/semantic/entities/projects/cyanobacteria/data/image-clustering.md)入口，便于从难定级反馈找回簇数比较和样例。现有工作台、区域编辑器、聚类实验，以及设备总览与WSL诊断已分别成页，本轮沿用该分组；核对本日Wiki与Yard页面对历史、正式部署和待复验状态的区分。其他任务的未完成修改保持原样，不为留痕拆分页面。导航、OKF校验与检索按Using Wiki同步。

本轮未全量回查飞书活动、Codex或PR，未重访远端业务服务，也未重新验证各项部署；项目结果按原页的观察时点引用。关键缺口为难例的实际判断过程、判级一致性与逐图总用时、新标签训练结果、一页开题材料、HTML最终界面复验、历史加载修复的正式上线及使用效果。S3日状态保存本页指针、selected范围和通知回执，保持待聊；准备后结束本轮。
