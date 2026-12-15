---
type: Note
title: 2026-11-15 复盘准备：让重标数据的版本可区分，数据能继续使用
description: 接续标注版本隔离与恢复、Yard文档预览和公司周报交付，回看逐图省时与开题材料的后续证据
status: draft
tags: [daily-review, personal-reflection]
generated:
  by: agent:jarvis
  at: "2026-12-15T20:19:16+08:00"
sources:
  - id: preparation-conversation
    resource: conversation://codex/01a1dfd4-c161-7661-b7b9-9e735c370ef7
    author: process:codex
  - id: previous-review
    resource: /episodic/2026/11/14/days/review.md
    author: agent:jarvis
  - id: earlier-classification-review
    resource: /episodic/2026/11/13/days/review.md
    author: agent:jarvis
  - id: accepted-improvements
    resource: /episodic/2026/11/04/days/review.md
    author: agent:jarvis
  - id: collaboration-follow-up
    resource: /episodic/2026/11/11/days/review.md
    author: agent:jarvis
  - id: weekly-follow-up
    resource: /episodic/weeks/2026/2026-W46/review.md
    author: agent:jarvis
  - id: annotation-workspace
    resource: /semantic/entities/projects/cyanobacteria/annotation/workspace.md
    author: agent:jarvis
  - id: annotation-workspace-at-reading
    resource: git://lifekernel/9376d94da270147968f3a25cb5f3b06566615156/wiki/projects/cyanobacteria/classification-review.md
    author: agent:jarvis
  - id: segmentation-editor
    resource: /semantic/entities/projects/cyanobacteria/annotation/segmentation-editor.md
    author: agent:jarvis
  - id: graduate-planning
    resource: /semantic/entities/projects/hhu-masters-research-planning.md
    author: agent:jarvis
  - id: yard-preview
    resource: /semantic/entities/projects/codex-yard/interaction-fixes-2026-11.md
    author: agent:jarvis
  - id: company-weekly-report
    resource: /archive/records/semantic/entities/projects/fayu/weekly-2026-11-09.md
    author: agent:jarvis
  - id: sqlite-backup-reference
    resource: https://www.sqlite.org/backup.html
    author: organization:SQLite
---

# 2026-11-15 复盘准备

回看窗口为北京时间 **2026-11-14 23:30至2026-11-15 23:30，含开始、不含结束**，由 `daily_review.py plan` 确定。实际阅读范围为 **selected**，部署、数据和进度按原页的观察时间引用。本页为待聊草稿，本轮没有本人的复盘补充、收尾或新增改进采纳。

**Jarvis的初步理解：昨天主要在解决怎样重标，今天进一步处理了重标后的数据怎样保存、区分和接着用。** 你明确了分类与分割的版本，要求检查原图、标签、运行目录之间的依赖，以及重启会不会丢队列。Yard文档预览也从报告打不开，推进到了用原会话中的文件验证正式更新。两段经历都让交付需要回答一个更具体的问题：已有工作在更新后能否继续。以下解释仍需结合你的实际使用体验理解。

## 从一套重标工具，走到可以分别回看的标签版本

14日已上线五级区域编辑，旧三类的1200张采纳决定与新轮次分别保留。今天你明确分割分为v1.0原始二值、v1.1三类、v1.2五类，要求三类1200张重新进入待审核；随后又要求分类采用v1.0原始、v1.1重新标注。各版本分别保存进度，原始版只读，新完成数对应其本轮人工决定。[本人决定与版本语义](/archive/records/semantic/entities/projects/cyanobacteria/annotation/history/workspace-20261113-22.md#分割标注版本2026-11-15)

20:22正式切换数据隔离布局时，分类保留2365／4161张复核及全部2631条events；三类保留新一轮已完成的2张，五类保留已完成的17张。这些是切换时快照，分类复核和版本决定由你推进，迁移与逐行核对由助手执行。旧1200张采纳继续作为来源基线，新轮次的完成状态按各自规则计算。[切换快照与来源](/archive/records/semantic/entities/projects/cyanobacteria/annotation/history/workspace-20261113-22.md#数据隔离与性能改造2026-11-15已上线)

**Jarvis认为，这为后续比较标签提供了明确对象。** 原始、三类与五类现在可以分别定位到数据与人工决定，导出也登记数据集和标注版本。以后解释模型变化时，可以据此说明实际采用哪版标签、哪些图片已经复核。比较仍须固定划分和评价口径；0／1局部判据、标注一致性及新版本的模型结果尚待后续证据。版本隔离的工程结果与层次化方法的研究贡献分别保留当前状态。

这一进展接上了昨天明确的两条研究主线：MAE覆盖分类与分割，另一条围绕二值数据集再层次化。当前已知目标仍是预计11月21日前写开题报告，本轮材料没有新增的一页研究骨架或题名进度。Jarvis沿已认可分工，在下一次开题讨论中组织问题、数据和独立贡献，具体写作边界继续采用[学业规划](/semantic/entities/projects/hhu-masters-research-planning.md#当前阶段)，实践演变留到毕业论文展开。

## 保存与恢复：把中断后的行为也做清楚

你要求检查是否把应保存的状态仅放在内存。审查发现，完成状态与已保存草稿原本已在SQLite，待审核队列可由全集减完成记录重建；新发现的问题涉及浏览器未确认编辑、长操作，以及旧运行目录和外部分区图的依赖。隔离实验复现了外部分区变化影响基线、旧元信息移走后读取失败，随后按你的授权改造。[审查发现和改造](/archive/records/semantic/entities/projects/cyanobacteria/annotation/history/workspace-20261113-22.md#数据隔离与性能改造2026-11-15已上线)

改造后，原图与各版本标签从独立数据集读取；未确认编辑先保存到浏览器，恢复时核对图片、版本和修订。聚类、推理和导出先保存任务，重启后排队任务继续、执行中任务标为中断，可重试；保存响应丢失时先查服务器结果。恢复演练还在数据库副本新增审核后回迁到旧布局，核对新增决定与events是否保留。新布局开放写入后，回滚要带回最新审核。[恢复边界及演练](/archive/records/semantic/entities/projects/cyanobacteria/annotation/history/workspace-20261113-22.md#数据隔离与性能改造2026-11-15已上线)

这里对应经典的数据持久化与故障恢复问题，需要分别处理已提交决定、未确认草稿和执行中任务。作为通用参照，[SQLite官方Online Backup API](https://www.sqlite.org/backup.html)提供运行中数据库的一致快照。本日记录既包含online backup，也包含带新增审核的回迁演练；后续继续按中断后能否读回正确结果评价。

**逐图省时有了局部证据，完整操作用时继续待观察。** 同机HTTP抽查5张图，元数据请求的样本中位耗时由995.69ms降至6.56ms，首屏资源合计减少85.15%，其中包含按需加载预览与参考图的收益。这些测量对应网页读取，尚无覆盖看图、推理、操作和返工的完整人工用时。你还明确绿色水面上区域颜色难辨认，要求禁用绿色系；助手据此调整了区域、类别和提示点的颜色。[性能测量](/archive/records/semantic/entities/projects/cyanobacteria/annotation/history/workspace-20261113-22.md#数据隔离与性能改造2026-11-15已上线)、[配色反馈](/archive/records/semantic/entities/projects/cyanobacteria/annotation/history/segmentation-editor-20261114-21.md#五级分割重标2026-11-14已上线7860)

## 更新后继续原来的工作，暴露了两处验收遗漏

标注版本更新后，你反馈五类版本选择器消失、刷新后图片无法加载。原因是旧缓存页面取到了新版脚本，首次验收遗漏了已有浏览器页面的更新路径；修复后补验三类与五类往返、空队列和刷新恢复。这个问题属于助手需要补齐的发布验证。[缓存故障与修复](/archive/records/semantic/entities/projects/cyanobacteria/annotation/history/workspace-20261113-22.md#分割标注版本2026-11-15)

Yard中，你截图里的约14MB Word本身有效，宿主的10MiB读取上限使查看器收到空内容。助手改用HTTP传输二进制，保留原查看器与所选主机的文件身份；HTML也接入预览与源码切换。你明确要求更新后，通过正式HTTPS从原会话打开该Word，正文和10张内嵌图片加载成功。当前仍在打开时下载整个文件，再交给查看器解析。[预览原因、加载方式与正式验证](/semantic/entities/projects/codex-yard/interaction-fixes-2026-11.md#文档预览2026-11-15)

Yard首次切换还因助手写错部署检查路径触发回退，修正后重新切换成功。**Jarvis据此建议，后续同类发布沿已有数据、已有页面和实际文件继续验证，并保留恢复路径。** 这能直接覆盖今天遗漏的缓存组合和检查脚本问题。独立环境的功能验证、正式部署和日常使用体验各有证据入口；本轮尚无你对新版预览整体体验的新评价。

## 公司周报：本日完成的是整理、核对与写入

今天你授权写入公司周报。记录显示，助手把本周AI4SS、DATGS、Langfuse和Service Hub的16项工作及5项下周计划写入本人一行，最终revision141回读核对正文、计划和16个PR链接。本日新增经历是这次交付；其中各项研发和部署仍归属于原事件日期。[周报正文与写入记录](/archive/records/semantic/entities/projects/fayu/weekly-2026-11-09.md)

这次核对也更新了交付边界：15日读取时，后端1078仍在审阅，合并检查有冲突；13日确定的新六类专报仍处于资料与方案阶段。Langfuse约95%的量化降幅来自合成长历史的完整OTLP对照，生产存储效果沿原计划后续观察。Jarvis认为，周报把已经实现、已经部署和接下来需核对的结果写清，有助于下周沿真实缺口接续。计划由助手拟定、本人授权写入，本轮未据此创建新的外部待办。

## 此前改进的后续与接续位置

| 已认可方向 | 本日后续、责任与验证 |
| --- | --- |
| 按逐图操作、等待和返工合计用时评价标注改进 | 网页读取有局部测量，草稿和任务恢复有演练，尚无同口径人工总用时。Jarvis在下一次自然使用反馈或流程评价时，还原一张图从打开到完成的实际路径，定位主要等待与返工环节。[原认可](/episodic/2026/11/04/days/review.md#已认可的改进与后续验证) |
| 动手前讲清计划和做法，交付讲通完整任务 | 本日数据改造有记录中的明确授权，周报有明确写入授权；缓存与部署检查遗漏继续由助手承担。Jarvis在下一次同类更新前说明影响范围、数据保存及中断处理，交付时沿真实旧页面与数据讲清更新后的行为。[此前要求](/episodic/2026/11/11/days/review.md#11月12日续聊概述需要用具体经历解释) |
| 形成可与导师讨论的一页研究材料 | 已明确两条主线，标签版本和数据管理继续落地；本次未读到完整的一页材料。沿原分工由Jarvis组织、本人决定方向，下一次开题讨论检查是否能讲清问题、可用数据和独立贡献。[原分工与当前主线](/semantic/entities/projects/hhu-masters-research-planning.md#方向形成过程) |

本轮建议保留标签版本与人工完成状态的明确对应；后续发布增加已有页面续用和中断恢复的核对。前一项已有本人决定与实现记录，后一项是Jarvis基于故障提出的执行改进，本轮没有新增本人采纳的约定。

**接续位置：** 下次可从一张实际图片的重标经历继续，理解现在主要时间花在哪一步、是否发生过需要恢复的编辑，再连接到数据层次化要解决的问题。已有技术事实和版本决定直接复用。本人当天的感受、精力和生活经历尚无新增直接陈述；其他日期保持原待聊状态。

## 实际阅读范围与Wiki整理

准备位置为ThinkPad `/home/Shaokun.Tang/Projects/LifeKernel`、`main`，写入前HEAD为 `9376d94da270147968f3a25cb5f3b06566615156`。完整读取自动化入口、周期复盘Skill、实例AGENTS与Registry，以及每日准备、续聊、分析、笔记阅读和周期实例流程。浏览全库869篇Markdown的目录分布与大篇幅候选，通过本窗口Wiki更新路径定位材料；事件日期依正文判断。

本轮读取14日草稿、W46周草稿、标注工作台、Yard11月修复记录、公司11月9日当周周报与4日已认可改进；定点阅读13日分类重标记录、11日页中的12日续聊、W45改进及学业规划的当前阶段与方向形成部分。项目总览用于定位当前任务。Wiki未提交的DATGS笔记差异仅用于区分旧事件与其他任务现场，未计入本日新完成成果。公开检索SQLite官方备份说明作方法参照。

**本日Wiki整理：** 将[五级区域编辑器](/semantic/entities/projects/cyanobacteria/annotation/segmentation-editor.md)的操作规则与11月14—15日交互发布记录从[标注工作台](/semantic/entities/projects/cyanobacteria/annotation/workspace.md)拆出；原入口保留同名章节及链接。工作台的访问恢复段改为读取现行launcher与README，移除已被数据隔离布局替代的旧启动命令，并给初版验收补明日期。原记录的来源、旧部署时点与数据库快照保留，当前部署与版本仍由工作台维护。导航、OKF与检索按Using Wiki同步。

本轮未重新访问R740、Yard业务服务或公司周报原文，未全量回查Codex、飞书活动或PR，未通过发送通知补充材料覆盖范围。主要缺口是实际逐图总用时、标签一致性与新版本训练结果、一页开题材料进度、新版预览的日常体验及本人主观经历。S3日状态保存本页指针、selected范围与通知回执，保持待聊，准备后结束本轮。
