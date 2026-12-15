---
type: Weekly Analysis
title: 2026-W24 周分析（历史迁移）
description: 这周写作审验最重要的决定，是把子任务向主助手汇报的内容与主助手交给用户的成品分开。Deep Research 选定直接校验完整引用，运行中断则需要分别检查上游响应、摘要生成和前端重连。
tags:
- report
- weekly
- work
- legacy
status: stable
x-lifekernel:
  period: week
  period_id: 2026-W24
  start: 2026-06-08
  end: 2026-06-13
  coverage: legacy
  profile: legacy-import/v1
  migrated_from: 周报/2026-W24/本周分析.md
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/episodic/weeks/2026/2026-W24/analysis.md
  title: 2026-W24 周分析（历史迁移）（重写前全文）
---

# 2026-W24 周分析（历史迁移）

### 写作完成后，谁应该看到什么

少坤接入默认助手的审验子智能体后，测试暴露出两种相反的错误。审验子任务会把整篇正文回传，用户要求写作时又可能只拿到审验结果。三次改动分别处理了审验接入、子任务回复和最终交付。正文与审验报告都要写入文件，子任务给主助手摘要和路径。用户要成稿、润色或改写，就优先交正文或正式文件，明确要求评价、找问题时才优先交审验结果。这两类请求适合成对回归，尤其要检查改动提示词后的表现。

### 引用与并发调研

少坤比较了 Codex、Claude 的 spawn/fork 机制，提交 Deep Research 技能和调研流程改动。并发搜索与去重会让模型拿到的引用编号偏离实际存储索引。6 月 12 日，少坤和陈泽从四种方案中选了直接校验完整 citation。原有 save/submit 工具对索引错位帮助有限，当时更值得先做 `verify_citations` 的确定性校验和失败反馈，数据库锚点重构可以分开考虑。前端还需适配多个子智能体并发显示。

### 线上故障如何区分

潘孝权核对金色版和专业版日志后发现，有的运行已经完成，有的遇到上游 `incomplete chunked read` 或子任务摘要失败。刷新后前端没启用重连，又会让用户看到异常状态。三个场景需要单独测试，合并前后端改动后仍有智能体显示不一致的问题。

少坤处理 Langfuse 日志和原始事件堆积后，根分区恢复约 45G 可用。曾让 ClickHouse 启动失败的 TTL 配置已经撤回，持续效果要看 Docker 卷和 MinIO 生命周期。自动撰写下载则靠后端按 UTF-8 字节截断文件名修复，测试应覆盖中英文混排并给 `.docx` 留足空间。

学术绘图已统一用 Python，SQLAlchemy 最低版本升至 2.0.48。Draw.io 用在哪类绘图仍待明确。揭熔阳完成两类库的描述打标迁移测试并提交 PR。讨论普通用户能看到哪些信息时，自建、被分配、被充值和超级管理员场景需要分别核对。

延伸阅读　[2026-W24 周事实记录（历史迁移）](/episodic/weeks/2026/2026-W24/facts.md)

[《2026-W24 周分析（历史迁移）》的完整记录与原始材料](/archive/records/episodic/weeks/2026/2026-W24/analysis.md)
