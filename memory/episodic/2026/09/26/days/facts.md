---
type: Daily Fact Record
title: 2026-09-26 当日事实记录
description: 少坤建立了 Fayu 跨系统架构图，梳理业务、知识解析和 Agent 运行关系，留下从资料处理到生产部署的核实顺序。南网联调已跑通网络搜索模拟，问答仍在测试。
tags:
- report
- daily
- personal
status: stable
x-lifekernel:
  period: day
  period_id: 2026-09-26
  start: '2026-09-26T08:05:00+08:00'
  end: '2026-09-27T08:05:00+08:00'
  coverage: complete
  profile: periodic-review/v2
  evidence_run: 20260927T080714+0800
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/episodic/2026/09/26/days/facts.md
  title: 2026-09-26 当日事实记录（重写前全文）
---

# 2026-09-26 当日事实记录

### Fayu 的系统关系第一次放到了一张图里

晚上 21:01，少坤创建《Fayu 业务与系统架构》，一直编辑到接近午夜。他把 DATGS、DARPA、RAGService、解析后端和 Agent Harness 放在一起，梳理各系统负责哪些业务、知识和解析工作在哪里交接、Agent 如何运行。

这张图依据当天核查的源码绘制。哪些能力在生产启用、服务部署在哪里、不同系统是否共用实例，还需要到运行环境核实。少坤列出的顺序是先补齐知识库、QT、会话附件和审验原文四条资料处理路径，再查 AlgoFlow 服务端、实际解析实例、数据库与索引、后台 Worker 及前后端部署关系。

### 南网联调推进到问答测试

揭熔阳在开发组介绍，RAGservice 已接入 PaddleOCR-VL 异步解析 API，跑通 RAG 流程，并适配南网提供的 Qwen3-VL embedding 和 rerank 模型，具体规格待确认。他还报告 datgstest 上的 Codex 已修复。

晚间的南网后端 PR 涉及账号同步、达梦环境会话文件权限、已选知识库检索范围和 ARM64 离线交付。按揭熔阳的反馈，三台服务器上的网络搜索模拟已跑通，问答测试还在继续。

### 中秋前后的阶段整理

少坤继续编辑中秋版阶段总结，涉及 DATGS 写作、DARPA 知识库、共享 OCR、项目数据与界面，也重新打开了前一晚一对一交流用的《0925 中秋》。两份文档都缺少可比较的前版，具体增补内容和归属尚不清楚。

延伸阅读　[2026-09-25 当日事实记录](/episodic/2026/09/25/days/facts.md)

[《2026-09-26 当日事实记录》的完整记录与原始材料](/archive/records/episodic/2026/09/26/days/facts.md)
