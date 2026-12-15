---
type: Note
title: 周期复盘实施与旧采集流程历史
description: LifeKernel 旧周期复盘曾通过多源采集、预算分片和 S3 封存恢复经历，后来改为优先利用已有记忆、按问题补查。材料准备、少坤参与和报告发布各有独立状态，新增信源造成的历史缺口也与个人复盘是否完成分开处理。
tags:
- wiki-curation
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/lifekernel/periodic-review/implementation-history.md
  title: 周期复盘实施与旧采集流程历史（重写前全文）
- resource: "/episodic/2026/10/06.md"
  title: "2026-10-06：让项目回到交付目标，让实验回到原方案"
- resource: "/episodic/2026/10/07.md"
  title: "2026-10-07：先用完整训练数据，再判断路由差在哪里"
- resource: "/episodic/2026/10/02.md"
  title: "2026-10-02：把复盘交还给本人"
- resource: "/episodic/2026/10/03.md"
  title: "2026-10-03：一次工具能力的新发现"
- resource: "/episodic/2026/10/08.md"
  title: "2026-10-08 日复盘：导入有推进，使用流程仍待想清"
- resource: "/episodic/months/2026/2026-09.md"
  title: "2026-09 月分析"
- resource: "/episodic/2026/10/08/experiments/lifekernel-periodic-review/source-expansion-observation-20261008.md"
  title: "日报新增信源影子观察（2026-09-08 至 10-08）"
- resource: "git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/09/05/days/facts.md"
  title: "2026-09-05 当日事实记录"
- resource: "/semantic/entities/projects/hhu-masters-research-planning.md"
  title: "河海硕士学业与蓝藻项目规划"
- resource: "git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/08/18/days/facts.md"
  title: "2026-08-18 当日事实记录"
- resource: "/episodic/2026/08/18.md"
  title: "2026-08-18 日分析"
- resource: "git://lifekernel/cabc4621e8e9e089c6c5e082abdcc20068530891/wiki/projects/lifekernel-periodic-review-v2.md"
  title: "周期复盘实施与旧采集流程历史 · original-record-1"
- resource: "conversation://codex/01a14fc2-c2d1-7a81-801b-88292f5c36bd"
  title: "本人要求"
- resource: "conversation://lifekernel/2026-10-18-darpa-review-git-sources"
  title: "本人授权"
- resource: "conversation://codex/01a124fc-433b-7302-8635-259344b28243"
  title: "本人反馈"
- resource: "conversation://codex/01a123bf-da2c-70c0-9311-deeeea6fe3b7"
  title: "本人反馈"
- resource: "conversation://codex/01a11e59-90ef-7042-847b-2349c33d54c6"
  title: "本人反馈"
- resource: "conversation://codex/01a11a35-c982-7cd1-9f15-ba38024a2d35"
  title: "本人纠正"
- resource: "conversation://codex/01a0faaf-1bdb-70b2-94e0-e7fdcf87bd64"
  title: "本人授权"
- resource: "conversation://lifekernel/2026-09-14-periodic-object-title-links"
  title: "用户偏好"
- resource: "conversation://lifekernel/2026-09-06-non-dsh-review-fixes"
  title: "修复授权"
- resource: "conversation://lifekernel/2026-09-06-project-dialogue-implementation"
  title: "本次授权"
- resource: "conversation://lifekernel/2026-09-06-datgs-git-source-correction"
  title: "用户纠正及接入要求"
- resource: "conversation://lifekernel/2026-09-08-routine-test-reporting-preference"
  title: "用户要求"
- resource: "conversation://lifekernel/2026-10-02-monthly-report-value-feedback"
  title: "讨论入口"
- resource: "conversation://lifekernel/2026-09-14-daily-report-writing-rules"
  title: "用户要求"
- resource: "s3://lifekernel/data/daily_log/2026/10/17/review/manifest.json"
  title: "17日完成状态"
- resource: "conversation://codex/01a14d21-e76f-7303-b40c-58462a8718ab"
  title: "本次核查"
- resource: "conversation://codex/01a154c5-9d52-7850-9701-a54ab038238c"
  title: "本人选择"
- resource: "https://applink.feishu.cn/client/todo/detail?guid=fac4cd4f-3805-43d5-bf3a-f370cfb52ab9"
  title: "日报信源扩展任务"
---

# 周期复盘实施与旧采集流程历史

## 晚间准备与个人参与

少坤觉得九月月报用处不大，随后参与设计了晚间复盘。北京时间 23:30 启动准备，完成后由飞书 `work-report` 机器人只通知少坤，不发报告正文或群消息。他可以隔天、跨线程回来聊。没有回复就保留待聊状态，照常准备新一天的材料。由我带他回忆、衔接话题，等他明确收尾再成稿。

日报窗口从 `[D 08:05, D+1 08:05)` 经 2026 年 10 月 2 日当天 08:05 至 23:30 的过渡，改为 `[D-1 23:30, D 23:30)`。调度器负责触发，脚本运行时返回的 `start/end` 决定目标窗口。旧 App 曾因只识别本地项目而无法启动远程项目任务，后来又出现配置仍为 `ACTIVE`、运行记录却停滞的情况。四项复盘迁至 Yard 独立调度时沿用 `gpt-6.1-sol / max`，旧 App 任务暂停。

## 旧采集流程解决过什么问题

飞书单源曾漏掉蓝藻论文路线判断，也混淆了本地提交与远端推送。后来加入本地 LifeKernel 和开发机 DATGS 后端的 Codex 对话、DATGS 后端及 DARPA 前后端已提交的 Git 变更。对话默认读真人消息和每轮最终回复，内部派发不归给少坤。Git 按提交者时间归日，同仓库跨分支和已登记工作树按 OID 去重，保留全部作者。DARPA 未接入对话和未提交改动。

单日单来源任务曾读完 29 个对话，却还有 5 份提交正文共 3,090,532 字符读不完。改为提前拆开对话与 Git，每片默认必读上限 96 KiB，长记录连续切分，封存时检查遗漏和重复。七日影子对照未完成全部语义验收。

## 历史报告怎样接续

旧流程将证据、清单和运行状态存入 S3，已封存报告用 `reflection.md` 保存少坤补充。10 月 2—17 日共 16 篇已收尾。少坤随后决定暂停补旧日报，新增来源造成的覆盖差异无需他重新聊。后来的 Wiki 流程用 `review.md` 承接准备、补充与收尾，周月年可直接取材，日准备默认处理最近一个闭合日。现行记忆由 Mneme 维护。

延伸阅读　[LifeKernel 周期复盘](/semantic/entities/projects/lifekernel-periodic-review-v2.md) · [LifeKernel 对象存储与知识归档](/semantic/entities/projects/lifekernel/evidence-storage.md) · [2026-10-04：帮忙查清解析链路，蓝藻增强继续准备](/episodic/2026/10/04.md) · [2026-10-05：相近论文让毕业选题回到实质贡献](/episodic/2026/10/05.md)

[《周期复盘实施与旧采集流程历史》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/lifekernel/periodic-review/implementation-history.md)
