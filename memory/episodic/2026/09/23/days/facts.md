---
type: Daily Fact Record
title: 2026-09-23 当日事实记录
description: 少坤决定沿用 Elasticsearch，并通知刘洋 DARPA 前后端变更可以合并。箴研样稿得到正向反馈，写作继续保留原有模型选择，南网部署也让少坤重新理解了 DATGS 的交付方式。
tags:
- report
- daily
- personal
status: stable
x-lifekernel:
  period: day
  period_id: 2026-09-23
  start: '2026-09-23T08:05:00+08:00'
  end: '2026-09-24T08:05:00+08:00'
  coverage: complete
  profile: periodic-review/v2
  evidence_run: 20260924T080629+0800
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/episodic/2026/09/23/days/facts.md
  title: 2026-09-23 当日事实记录（重写前全文）
---

# 2026-09-23 当日事实记录

### DARPA 的索引选择与合并决定

上午少坤预计 RAG 当天或次日能跑通，认为剩余额度够用。中午他担心 Elasticsearch Serverless 的 500 个 index 上限会限制知识库规模。揭熔阳说团队 7 月已处理“一知识库一 index”的问题。理解了有限索引桶配合 `kb_id` 过滤的做法后，少坤决定继续用 Elasticsearch。

他在《Agentic RAG 向量检索技术选型调研》中一起比较 BM25、向量检索、结构化预过滤和混合排序，建议优先验证 Elasticsearch/OpenSearch。若 PostgreSQL 的 pgvector 加全文检索已达标，可选更简单的方案。换用 Qdrant 的条件是同一标注集上质量相当且运维更轻。

23:49，少坤将前端 PR #3、后端 PR #27 的说明发给刘洋，涉及知识库配置、文档解析与后台处理、会话检索范围、FAQ 和重排，并回复“可以合了”。当晚还没有合并和端到端运行结果。

### 箴研样稿与审读方式

少坤在《箴研撰写 2026年9月23日》中写道，新稿语言更流畅、信息更直观，快读时没发现明显的防御性撰写，个别表达仍可优化。他推荐通用开发试用 GPT-6 Sol 中档，个人体验是价格较低、输出简洁、消耗的 token 更少。陈泽提议把箴研 Agent 切到百炼 DeepSeek Flash，少坤因试用效果不好决定写作不切，团队接受了这个选择。

据少坤分享的 PR #798，皮书阶段职责和写作意图合同得到统一，独占工具冲突交给模型自纠，正式 DOCX 调整了表格与脚注。凌晨的 PR #801 说明又加入会话暂停、继续、放弃后新发消息、已完成阶段独立 Fork，以及只读扫描稿件疑点、按标题生成审读待办。少坤认可这种待办形态。审验和新撰写的 CI/CD 任务仍未完成。

### 南网为何要进客户环境

揭熔阳列出 Docker、PostgreSQL、Redis、Elasticsearch ARM64 和对象存储等环境核对项。少坤原以为 DATGS 会一直按租户提供服务，得知要本地部署后担心模型和技术暴露。陈泽解释，南网部署有战略占位的考虑，产品必须好用才能守住位置，并提到港中文、清华等竞争者。少坤表示理解，也觉得来得突然。

延伸阅读　[2026-09-22 当日事实记录](/episodic/2026/09/22/days/facts.md)

[《2026-09-23 当日事实记录》的完整记录与原始材料](/archive/records/episodic/2026/09/23/days/facts.md)
