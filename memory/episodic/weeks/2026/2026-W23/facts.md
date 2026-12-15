---
type: Weekly Fact Record
title: 2026-W23 周事实记录（历史迁移）
description: 少坤在 DATGS 排查了 RAG 批量超时、代理故障和自动撰写取消重试时的状态错乱，合并了学术写作与绘图增强。附件读不到、子智能体技能失效分别牵涉会话身份和共享沙箱挂载。
tags:
- report
- weekly
- work
- legacy
status: stable
x-lifekernel:
  period: week
  period_id: 2026-W23
  start: 2026-06-01
  end: 2026-06-06
  coverage: legacy
  profile: legacy-import/v1
  migrated_from: 周报/2026-W23/2026-W23/本周事实记录.md
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/episodic/weeks/2026/2026-W23/facts.md
  title: 2026-W23 周事实记录（历史迁移）（重写前全文）
---

# 2026-W23 周事实记录（历史迁移）

### 检索为什么在 20 秒就失败

6 月 1 日晚，少坤发现 RAG 检索中断。日志里 5 个查询并发，单查询允许等 90 秒，外层 `_HYBRID_BATCH_TASK_TIMEOUT` 却只有 20 秒，整批先超时了。网络也有问题。少坤建议关闭 TUN、逐请求指定代理端口，陈泽当晚实际打开 TUN 后服务恢复。新 VPN 配了故障处理，次日晚少坤观察期间没再报错。揭熔阳把 web search 从 AlgoRAG 拆出并测试通过，但 DATGS 服务器当时没有 VPN，陈泽暂缓部署。国内密塔搜索已有兜底能力，实际切换效果还要验证。

长文档方面，团队调研了 AlgoRAG/RAGFlow 任务拆分与 overlap，用 Oxford 981 页 PDF 和双服务器四端口的 MinerU pipeline 测试。小 PDF 上传优化后，主要耗时转到了 MinerU 服务端解析。

### 自动撰写与附件

陈泽发现撰写回调统计从 5 月 31 日起疑似未完成，少坤在 6 月 2 日反馈已修复。另一个问题是取消和重试并发时，新旧轮次交错更新数据库，强杀 Celery 子进程还会让 worker 失联。少坤提交的修复改由任务内部核对轮次、加锁，配合 Redis 命名空间和 guard task 处理取消。

附件上传成功后 Agent 仍读不到，揭熔阳查到续聊可能覆盖 `assistant_id`，连带切换提示词、工具白名单、子智能体和文件空间。#540 保留原会话助手。新对话先建 `upload_session_id`，首条消息发出时绑定 thread，续聊沿用 thread 接口。#545 把回显信息放进用户消息的 `attachments`。

### 写作、绘图与导出

少坤复现子智能体只用主智能体技能目录后，选择保留提示词，在共享沙箱挂载各自技能。已合并的 #546 同时新增 `academic-figure`、整理写作资料和仓库地图，加入异步重构反模式文档入口，供团队评审使用。去掉 R、专业版用 drawio、把绘图能力逐步并入 data-viz 和写后审验仍待推进。

少坤修了流式返回中“一带一路”的双引号转义。揭熔阳的 #543 在 DOCX 导出前统一中文正文引号，跳过代码、HTML 标签和类 JSON 字段，关闭 Pandoc 智能引号推断。撰写下载和 `invalid_tool_calls` 解析失败后的修复重试还待验证。

[《2026-W23 周事实记录（历史迁移）》的完整记录与原始材料](/archive/records/episodic/weeks/2026/2026-W23/facts.md)
