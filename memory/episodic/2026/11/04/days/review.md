---
type: Note
title: 2026-11-04 复盘：讲清交付流程，减少逐图用时
description: 11月4日，少坤把蓝藻困难样本的纠正工作推进到可手动重分组、定级，并决定知识库优先保留原文件供 Agent 分析。随后复盘中，他认可交付先讲通完整流程，蓝藻自动化则用每张图实际节省的时间衡量。
tags:
- daily-review
- personal-reflection
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/04/days/review.md
  title: 2026-11-04 复盘：讲清交付流程，减少逐图用时（重写前全文）
- resource: "/semantic/entities/projects/cyanobacteria-water-bloom-vision.md"
  title: "蓝藻水华视觉识别项目总览"
- resource: "/semantic/entities/projects/datgs/knowledge-base-v2.md"
  title: "DATGS 知识库 v2"
- resource: "/semantic/entities/projects/datgs/ai4ss/2026-11-04-knowledge-schema/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md"
  title: "AI4SS 知识库数据库设计与 DARPA、WeKnora 对照"
- resource: "/semantic/entities/projects/datgs/ai4ss-frontend-components.md"
  title: "AI4SS 前端页面与组件约定"
- resource: "/episodic/2026/10/16.md"
  title: "2026-10-16 日复盘：并行推进中的体验校准与判断求证"
- resource: "/episodic/2026/10/20/days/reflection.md"
  title: "2026-10-20 本人复盘补充"
- resource: "/semantic/entities/projects/cyanobacteria/history/project-context-202608-202611.md"
  title: "蓝藻项目背景与阶段记录（2026年8—11月）"
- resource: "/semantic/methods/independent-judgment.md"
  title: "提问前判断记录"
- resource: "/semantic/methods/review.md"
  title: "周期复盘体验与分析反馈"
- resource: "conversation://codex/01a1aad2-8653-7e33-8dfa-4926f70ead4a"
  title: "2026-11-04 复盘：讲清交付流程，减少逐图用时 · owner-review-continuation-20261105"
- resource: "conversation://codex/01a1a432-a0c8-7d21-83cb-1cd77ffbccc0"
  title: "2026-11-04 复盘：讲清交付流程，减少逐图用时 · knowledge-discussion"
---

# 2026-11-04 复盘：讲清交付流程，减少逐图用时

### 蓝藻审核要让人能直接改答案

少坤认可17张打回样本的 A/B 两组试跑后，启动了1200张新版 V1。两名 Luna 共用已采纳的参考图，旧标注范围外固定为背景，组内只判轻重，旧批次和人工决定继续保留。

首批30张困难样本中，两名 Luna 有29张组级答案一致，Terra 却建议其中25张至少改一组。这批图经过主动挑错，整体错误率和 Terra 准确率仍未知。后来锁定的74张做了两阶段反光对照，#260 仍受光照干扰。少坤觉得效果一般，要求人工圈出反光区 T，暂时排除后重聚类，再给 A/B/T 定级，最终轻重并集保持旧范围 M。

7860 标注页改成一份最终分级、一个保存入口，支持套用模型方案、组别高亮和多边形选区，并修复误锁保存。21:27 核对时337条既有采纳记录一致，早些时候机器队列仍有4张审核错误。人工复核和训练标签导出尚未完成。

### 知识库先保留原件

少坤梳理了上传、收藏、对话维护 Wiki 和知识网络的关系，知识素材既包括完整成果，也包括提炼条目。当晚设计采用14张基础表，取消强制 Parquet 和专用数据表，保留原格式，让 Agent 在 Sandbox 中分析。次日他补充，旧量化库的处理机制、反复清洗问题文件的经验、Agent 能力与当前优先级都影响了选择。类型识别和清洗由分析任务承担，专项流程留待实际需要。当天尚未迁移应用。

消息盒子 PR973 合入并更新5006，消息到达或轮次完整结束时定向接续，移除每两秒扫描全库的补偿进程，异常重启后的历史队列由显式操作恢复。前端5000部署 `develop@565bb7b5`，包含 PR1344 的页签 hover 改造。

### 少坤认可的两项改进

11月5日至6日交流时，少坤把读懂交付的困难说成“整个流程怎么串起来”。以后相关设计由我先选一个真实任务，从输入讲到结果，逐步说明谁执行、产出什么、怎样交接，再关联字段和接口。

蓝藻审核最希望“每张图少花时间”。调整流程时，我要在保持标注要求的条件下比较从开图到决定的用时，计入看图、操作、等待及返工。整组 A 转 T 和让审核 Agent 自行操作仍是设想，节省幅度尚未测量。

延伸阅读　[蓝藻三类标注工作台与审核 Agent 历史（11月2—10日）](/episodic/2026/11/02/cyanobacteria-luna-workbench-20261102-10.md) · [蓝藻待重评：Terra 复核与反光两阶段试验](/episodic/2026/11/04/cyanobacteria-terra-reassessment-20261104.md) · [AI4SS 消息盒子按轮次接续设计](/semantic/entities/projects/datgs/ai4ss-mailbox-event-driven-design.md) · [DATGS 知识库 v2：11月设计讨论与判断依据](/semantic/entities/projects/datgs/knowledge-base-v2/design-discussions-2026-11.md)

[《2026-11-04 复盘：讲清交付流程，减少逐图用时》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/04/days/review.md)
