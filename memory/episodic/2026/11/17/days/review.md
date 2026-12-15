---
type: Note
title: 2026-11-17 复盘准备：用样例校准分级，沿实际操作检查交付
description: 少坤给出了蓝藻整图判级的两张典型参照，局部重度如何影响整图等级仍待明确。多人标注、Wiki维护和Yard启动优化也经过了实际操作检验。
tags:
- daily-review
- personal-reflection
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/17/days/review.md
  title: 2026-11-17 复盘准备：用样例校准分级，沿实际操作检查交付（重写前全文）
- resource: "/episodic/2026/11/16/days/review.md"
  title: "2026-11-16 复盘准备：图片难定级后的探索与交付核对"
- resource: "/episodic/2026/11/04/days/review.md"
  title: "2026-11-04 复盘：讲清交付流程，减少逐图用时"
- resource: "/episodic/2026/11/11/days/review.md"
  title: "2026-11-11 复盘准备：让确认有具体对象，让实验保留比较条件"
- resource: "/episodic/weeks/2026/2026-W46/review.md"
  title: "2026-W46 周复盘：从模型结果追到标签，把协作要求落实到动手前"
- resource: "/semantic/entities/projects/cyanobacteria/annotation/workspace.md"
  title: "蓝藻标注工作台"
- resource: "/semantic/entities/projects/cyanobacteria/annotation/multiuser.md"
  title: "蓝藻标注工作台：多人协作"
- resource: "/semantic/entities/projects/cyanobacteria/data/image-clustering.md"
  title: "蓝藻分类原图聚类"
- resource: "/semantic/concepts/computer-vision/ordinal-label-ambiguity.md"
  title: "蓝藻严重程度分类的标签歧义与调整建议"
- resource: "/semantic/entities/projects/hhu-masters-research-planning.md"
  title: "河海硕士学业与蓝藻项目规划"
- resource: "/semantic/entities/projects/datgs/knowledge-base-v2/wiki-generation-and-concurrency.md"
  title: "DATGS Wiki 的生成链路、并发与冲突"
- resource: "/semantic/entities/projects/agent-yard.md"
  title: "Agent Yard"
- resource: "/semantic/entities/projects/codex-yard/sidebar-startup-performance.md"
  title: "Yard 左侧对话列表启动耗时"
- resource: "/semantic/entities/projects/cyanobacteria/data/labels-and-versions.md"
  title: "蓝藻数据、标签与版本"
- resource: "conversation://codex/01a1ea21-45de-7450-aae7-8252a43f0be7"
  title: "2026-11-17 复盘准备：用样例校准分级，沿实际操作检查交付 · preparation-conversation"
- resource: "git://lifekernel/9f5e09e690f6b02d3c90265e199b796d8520eb8c/wiki/research/codex/2026-11-17-deepseek-provider.md"
  title: "2026-11-17 复盘准备：用样例校准分级，沿实际操作检查交付 · deepseek-research-at-window-end"
- resource: "git://lifekernel/9f5e09e690f6b02d3c90265e199b796d8520eb8c/wiki/"
  title: "2026-11-17 复盘准备：用样例校准分级，沿实际操作检查交付 · notes-at-window-end"
---

# 2026-11-17 复盘准备：用样例校准分级，沿实际操作检查交付

## 一小片重度该怎样影响整张图

少坤说相邻等级很接近，希望训练能容纳合理的邻级判断。谈到大部分轻度、只有一小片重度的图片，他还不清楚水利院希望整图等级表达什么。他认定#3058是典型的无明显水华，#3386是典型轻度，并补充聚集型也可以是轻度。

按16:55的标签，已复核轻度1146张、中度803张。沿用前一天的DINOv2聚类查看这1949张图，8个簇都同时出现两级，还找到了画面相似却判级不同的图对。#3058无明显与#3059中度也值得并看。当天未据此改标或训练。我建议先明确整图汇总规则，仍有合理邻级分歧时再比较软目标等有序分类方法。

多人标注按图片分工。初版上线账号、角色、管理员移交和冲突保护后，少坤指出界面与分配逻辑过细，已分配图片也难以收回。改版把成员待办、团队进度和账号维护分开，成员行可转交或收回未完成任务，保留已有标签和分工。团队判级一致性和逐图总用时还没有结果。

## Wiki改页之后

后端PR1098补齐六项缺口并合入develop，前端develop也已包含PR1429。少坤追问人工改页后再上传同主题资料的结果。WeKnora v0.9会继续融合旧文，陈泽PR1101保留人工改页后冻结的旧规则，与develop尚有10个文件冲突。另一次只读审阅发现旧页没有自动拆页流程，目录分页可能藏起子树，单纯移动页面也会新增正文版本，界面还缺搜索。

## Yard的几种等待

历史首屏改为最近两轮摘要，原生过程按需展开。通知可回原会话，普通附件上限64 MiB，网页留在右栏，转发接收端跟随当前设备。

同机正式HTTPS三轮测量，左侧列表冷启动中位数从7.83降到5.95秒，刷新从3.76降到3.43秒，离少坤提出的1秒仍远。统一推迟后台请求拖慢了进入会话，最终撤下。另一次含18份图片的会话多次HTTP超时，已增加等待提示和轻量续接。

Pad6校园网旧任务自11月7日起卡住，改为独立KernelSU服务后，真实断网33秒内重新关联，整机重启和深度唤醒待验。夜间Yard接入DeepSeek完成协议与可用性核验，尚未实施接入。

延伸阅读　[DATGS develop 与 WeKnora v0.9 的 Wiki 生命周期审阅](/episodic/2026/11/17/reviews/datgs/2026-11-17-wiki-v090-review.md) · [DATGS 后端 PR1098：Wiki 内核对齐意图复审](/episodic/2026/11/16/reviews/ai4ss/2026-11-16-weknora-wiki-comparison/pr1098-review.md) · [Pad 6 校园网自动登录迁移](/semantic/entities/infrastructure/pad6-hhu-autologin.md) · [Codex Yard 11月交互与宿主修复](/semantic/entities/projects/codex-yard/interaction-fixes-2026-11.md)

[《2026-11-17 复盘准备：用样例校准分级，沿实际操作检查交付》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/17/days/review.md)
