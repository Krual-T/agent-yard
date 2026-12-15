---
type: Weekly Fact Record
title: 2026-W22 周事实记录（历史迁移）
description: 5 月 25 日至 29 日，少坤提交 DATGS 后端异步迁移 PR，提出多题澄清逐项确认的交互，并整理 Codex 工程经验。团队同期推进 AlgoRAG 超时修复、附件 V1、学术信源和会话分组等改动。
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
  migrated_from: 周报/2026-W22/本周事实记录.md
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/episodic/weeks/2026/2026-W22/facts.md
  title: 2026-W22 周事实记录（历史迁移）（重写前全文）
---

# 2026-W22 周事实记录（历史迁移）

## 少坤负责的异步迁移

陈泽周三询问进度并提醒处理冲突，少坤预计周五完成。周五他指出旧同步链路会把带时区的上海时间写入 SQLAlchemy 默认的 `DateTime(timezone=False)` 字段，过程中丢掉时区却没有报错。23:50 他提交《【Refactor】后端异步化重构及迁移》，反馈其他模块的 Web 测试正常，请潘孝权测试合规。当天还没有合规结果和合入消息。

## 澄清与计划确认

陈泽的澄清 PR 支持多题、单选和多选，前端统一追加“其他”。揭熔阳的 `PlanConfirmationMiddleware` 在首次 `write_todos` 时返回 `plan_confirmation_request`，确认后执行，收到修改意见则重拟计划。少坤建议用横向标签逐项确认，把“下一题”改为“下一项”。潘孝权回复已改文案，完整交互尚待验收。

## 检索与附件

揭熔阳反馈已调整旧知识库的 deepdoc 配置并解析 Canada 文件。陈泽定位到 `hybrid_search_batch` 和 `fetch_web_content` 超时后仍等待。揭熔阳随后提交 PR，让外部搜索全超时返回 504，抓取设置总时限，DATGS 透传 `success=false`、`retryable=true`，同时防止 Redis 释放锁异常导致进度调度器退出。

附件 V1 PR 支持 PDF、DOCX、TXT，单文件 10MB，单次 3 个，每个 thread 最多 10 个、总计 150MB。文件同步 OSS，Celery 异步解析，生成 Markdown 和 manifest。单次放宽到 10 个、上传或提问时触发解析、接入 MinerU 后如何等待都还在讨论。

## 学术版与协作

陈泽提交学术源扩展、显式选源和工具消息配对修复。揭熔阳反馈已补 PDF 与解析后 Markdown 的别名映射。少坤核对《2025年机器人产业竞争力研究》后判断年份正常。医学数据库和 P0 撰写故障仍有待办。

潘孝权提交会话分组懒加载、Word 下载、学术产物进入 outputs、子智能体超时和用户搜索相关 PR，少坤周五晚反馈已合入一批。文件夹接口与线程返回 `folder_id` 的分工仍待厘清。

少坤另建 `Note: Codex`，整理类 XML 指令、MCP 工具顺序对缓存的影响、追加消息、目标导向提示和 3–7 人团队共用 `AGENTS.md` 的做法，周四还分享了 Codex 分叉模式的观察。

[《2026-W22 周事实记录（历史迁移）》的完整记录与原始材料](/archive/records/episodic/weeks/2026/2026-W22/facts.md)
