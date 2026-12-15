---
type: Weekly Analysis
title: 2026-W22 周分析（历史迁移）
description: 5 月 25 日至 29 日，少坤提交后端异步迁移 PR，并参与澄清交互和 Codex 工程经验整理。周末最值得优先核对的是数据库时间语义、合规模块回归，以及搜索和附件在等待或失败时的用户体验。
tags:
- report
- weekly
- work
- legacy
status: stable
x-lifekernel:
  period: week
  period_id: 2026-W22
  start: 2026-05-25
  end: 2026-05-30
  coverage: legacy
  profile: legacy-import/v1
  migrated_from: 周报/2026-W22/本周分析.md
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/episodic/weeks/2026/2026-W22/analysis.md
  title: 2026-W22 周分析（历史迁移）（重写前全文）
---

# 2026-W22 周分析（历史迁移）

## 异步迁移要核对同一个时间如何进出数据库

少坤周五提交《【Refactor】后端异步化重构及迁移》，反馈除合规模块外的 Web 页面测试正常，请潘孝权补测合规。迁移暴露了旧同步链路里容易忽略的问题。传入的是带时区的上海时间，SQLAlchemy 默认 `DateTime(timezone=False)`，旧链路可以接受输入却丢掉时区。复盘时我建议把输入、数据库字段和序列化输出放在一起比对，再确认合规回归和合入结果。

## 长任务和附件都要让用户知道在等什么

普通问答的多题澄清和长任务执行前的计划确认已有各自的中间件。少坤建议横向标签逐项确认，潘孝权反馈按钮已改成“下一项”。完整验收还要用两三个真实长任务，看 SSE 事件、结构化回答、修改后计划替换和前端状态是否一致。

揭熔阳的 DATGS 附件 V1 PR 覆盖上传、OSS、Markdown、manifest 和 Celery 队列。简单解析很快，接入 MinerU 后，上传即解析还是提问时解析，会直接改变用户等待时间。比起先把单次上限从 3 个调到 10 个，我更建议先说清解析中能否提问、失败怎样重试，以及删除与解析并发时如何处理。

## 搜索失败要让 Agent 分得出来

陈泽定位到混合搜索和网页抓取超时后仍在等待。揭熔阳提交调度器容错、超时与错误透传修复，让上游失败能与空结果区分。上线效果还要看 P90、P95、504 比例，以及 Agent 收到 `retryable=true` 后的动作。全超时、部分引擎超时、纯知识库和抓取超时值得分别复测。

学术版和撰写已有信源选择、工具调用和 outputs 相关改动，P0 撰写故障与审验质量仍缺整体回归。少坤在 `Note: Codex` 整理了提示缓存、追加消息和团队共用 `AGENTS.md` 的经验。当时可先在 DeepAgent 试验稳定工具枚举顺序和追加式环境消息，比较缓存命中情况，周内尚无试验结果。

延伸阅读　[2026-W22 周事实记录（历史迁移）](/episodic/weeks/2026/2026-W22/facts.md)

[《2026-W22 周分析（历史迁移）》的完整记录与原始材料](/archive/records/episodic/weeks/2026/2026-W22/analysis.md)
