---
type: Weekly Fact Record
title: 2026-W39 周事实记录
description: 少坤把皮书问题追到跨阶段传递，尝试按任务阶段分配模型，并推进 DARPA 检索设计和共享 OCR 异步改造。刘洋称 DARPA 已合入，真实 PDF 检索及 OCR 重启恢复仍缺复验。
tags:
- report
- weekly
- work
status: stable
x-lifekernel:
  period: week
  period_id: 2026-W39
  start: '2026-09-19T08:05:00+08:00'
  end: '2026-09-26T08:05:00+08:00'
  coverage: complete
  profile: periodic-review/v2
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/episodic/weeks/2026/2026-W39/facts.md
  title: 2026-W39 周事实记录（重写前全文）
- resource: "/episodic/2026/09/19/days/facts.md"
  title: "2026-09-19 当日事实记录"
- resource: "/episodic/2026/09/24/days/facts.md"
  title: "2026-09-24 当日事实记录"
- resource: "/episodic/2026/09/25/days/facts.md"
  title: "2026-09-25 当日事实记录"
- resource: "/episodic/weeks/2026/2026-W38/facts.md"
  title: "2026-W38 周事实记录"
---

# 2026-W39 周事实记录

### 皮书和模型选择

少坤发现标题松散、中文生硬和否定过多会从研究、证据综合一路传到蓝图、正文及返修。#784、#795、#798 涉及阶段交接、引用图表反馈、运行恢复和 DOCX 交付。内参改称专报，两个案例中仍有一个反复出现“而非”。23日少坤快读新样稿，觉得更流畅直观。次日却发现来源评分误扣跳号分。他建议批注随原文滚动，同一 chunk 聚合，按风险分级，并给约8分钟的资料调研显示进度。#801 提出暂停、继续、放弃后重发、从已完成阶段 Fork 及按标题组织审读待办，重写可复用调研。

Dify 插件 #7 加入 DeepSeek V4.1 Flash 和 Qwen 3.8 系列。调整消息角色后工具调用据报恢复，语言漂移和关闭思考后残留思考块仍有发生。V4 Pro 与 V4.1 Flash 的标识和配额不同。少坤试写后决定写作 Agent 暂不切 Flash，试用 GPT-6 Sol 又觉得复杂规划偏迟钝，最后选强模型做意图和规划、Sol 执行，尚缺同题成本与质量比较。

### DARPA 与共享 OCR

少坤说 Go 版已用 Python 重写，对话前后端连通时 RAG 还没跑通。22日 #3、#27 仍在开发，24日刘洋称已合入。检索拟用有限索引桶加 `kb_id` 过滤，优先验证 Elasticsearch/OpenSearch，若 PostgreSQL 质量达标则取其简单。BAA 关系图暴露稳定键、PDF 章节归属、合同筛选和预算对账难点，项目入口、泛搜和组合检索尚待实测。

少坤发现多系统共用的公网 Paddle OCR 缺请求鉴权。据他介绍，改造后网关用 API Key、SQLite 和文件系统管理排队、去重、重试与清理，RAGService 用 Redis 保存任务标识和截止时间供 Worker 恢复，推理采用 HPS、Triton、vLLM，两个实例各并发6。重启恢复和真实吞吐待测。

### 南网与团队交接

少坤弄清南网要部署到客户环境。揭熔阳称达梦适配后登录已恢复，故障与 YAML 的 `#` 有关。五类访问材料经聊天分发，处置情况不明。少坤多线工作到凌晨，曾晚饭未吃、困倦补觉。与揭熔阳的单独交流未留下具体决定。

延伸阅读　[2026-09-20 当日事实记录](/episodic/2026/09/20/days/facts.md) · [2026-09-21 当日事实记录](/episodic/2026/09/21/days/facts.md) · [2026-09-22 当日事实记录](/episodic/2026/09/22/days/facts.md) · [2026-09-23 当日事实记录](/episodic/2026/09/23/days/facts.md)

[《2026-W39 周事实记录》的完整记录与原始材料](/archive/records/episodic/weeks/2026/2026-W39/facts.md)
