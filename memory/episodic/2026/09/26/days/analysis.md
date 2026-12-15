---
type: Daily Analysis
title: 2026-09-26 当日分析
description: 少坤创建《Fayu 业务与系统架构》，把 DATGS、DARPA、RAGService、解析后端和 Agent Harness 的调用关系放到一起，并区分代码实现、配置启用和远端可用三种状态。南网适配提供了一组检验架构描述的实际场景。
tags:
- report
- daily
- analysis
status: stable
x-lifekernel:
  period: day
  period_id: 2026-09-26
  start: '2026-09-26T08:05:00+08:00'
  end: '2026-09-27T08:05:00+08:00'
  coverage: complete
  profile: periodic-review/v2
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/episodic/2026/09/26/days/analysis.md
  title: 2026-09-26 当日分析（重写前全文）
---

# 2026-09-26 当日分析

### 一条调用关系要查到哪一步

少坤在《Fayu 业务与系统架构》里开始梳理各系统归谁负责、请求往哪里走、知识库何时调用解析后端，以及 Agent Harness 如何装配运行所需的能力。对每条调用关系，他分开写了三件事：代码里有没有实现，当前配置有没有启用，远端服务能否实际调用。日后排查某份文档走了哪个解析器，这三项恰好对应三个不同的问题。

架构图当时还没画完。核实顺序已经比较清楚，先沿不同入口补齐数据处理过程，再把 AlgoFlow、解析实例、存储与索引、Worker 逐一对应到实际部署。

少坤还编辑了涵盖写作、知识库、OCR、数据与界面进展的阶段总结，重读了前晚与揭熔阳交流相关的《0925 中秋》。把这些材料放在一起看，技术组件可以对应到具体产品和客户需求。会后是否新增了决定或分工仍不清楚。

### 用南网部署检验架构图

团队当天介绍了 PaddleOCR-VL 接入、Qwen3-VL 适配、账号同步、知识库检索范围和 ARM64 交付进展，并称多服务器网络搜索模拟已经跑通，问答还在测试。我会沿这条实际调用路径核对解析器选择、跨系统账号和检索范围。Qwen3-VL 用的具体规格、问答测试会暴露哪些跨服务问题，当时都还没有答案。

延伸阅读　[当日事实记录](/episodic/2026/09/26/days/facts.md)

[《2026-09-26 当日分析》的完整记录与原始材料](/archive/records/episodic/2026/09/26/days/analysis.md)
