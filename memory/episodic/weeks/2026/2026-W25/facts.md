---
type: Weekly Fact Record
title: 2026-W25 周事实记录（历史迁移）
description: 少坤合并了 DeepAgent 引用校验、Skill 内容脱敏、运行时编排、心跳与 Redis 修复及上传异步化。Jina 搜索和知识库解析各恢复过一次，前端引用与并行详情显示、调研和写作的配合方式仍有待解决的问题。
tags:
- report
- weekly
- work
- legacy
status: stable
x-lifekernel:
  period: week
  period_id: 2026-W25
  start: 2026-06-15
  end: 2026-06-20
  coverage: legacy
  profile: legacy-import/v1
  migrated_from: 周报/2026-W25/本周事实记录.md
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/episodic/weeks/2026/2026-W25/facts.md
  title: 2026-W25 周事实记录（历史迁移）（重写前全文）
---

# 2026-W25 周事实记录（历史迁移）

### 引用、技能与运行时

6 月 15 日，少坤检查的 52 条 citation 标签全部通过机械校验。潘孝权修了正则转译，当晚前端仍偶发渲染异常。少坤合并 #558，把搜索记录写入文件并加入 `verify_citations`，又合并 #559，对 read、bash、glob、grep 访问 Skill 目录产生的 artifact 做脱敏，防止内部提示词外露。

少坤排查多轮缓存未命中，发现中间件带入的 step、时间会影响复用。6 月 17 日合并的 #560 分层组织上下文，统一装配助手、工具、技能、中间件和计费，把启动子智能体与更新任务板改成显式工具。为兼容前端，暂沿用 `task` 和 `write_task_board`，计划换成 `spawn_agent` 和 `update_task_board`。

测试时消息曾延迟后一次显示齐全。次日陈泽反馈问答长时间运行，少坤查出新流程漏了心跳和 Redis 写入，19 日凌晨合并 #564。陈泽随后反馈，相近 token 用量的费用相差约 10 倍。同步上传仓储可能阻塞运行，少坤又合并 #566，将上传全程异步化。

#560 还隐藏了会话压缩摘要。陈泽随后发现并行智能体详情显示异常，少坤怀疑摘要过滤误删，原因尚未确认。

### 两次服务恢复

17 日少坤把 JinaProxy 从失效的 TW 直连节点切到 FlyintPro，补 hosts、重载 mihomo，验证 Jina Search 返回 200。考虑供应商 IP 可能变化，改为 30 秒轮询。次日群内接入巡检机器人，服务器 webhook 在异常或恢复时通知。巡检仍提示过鉴权或请求头问题，Reader 无鉴权探针也偶发失败。

18 日知识库大量解析失败，揭熔阳发现 ES 已满，`read_only_allow_delete = true`，日志还显示稠密向量内存用量超过 2GB 限制，chunk 写入失败。陈泽随后反馈恢复。王岚鑫另提 #562 迁移附件解析，涵盖 PDF 拆分、PPTX 清洗、XLSX 分表、快慢队列隔离及解析产物持久化，合并与灰度结果未明。

### 长文写作

少坤比较 DATGS、Codex 新旧框架和 cc + DeepSeek V4 pro 的 DARPA 报告，认为 DATGS 版偏决策咨询，论证简洁、信息密度高。陈泽提到侯老师用专业版写论文，提议一起优化学术版。少坤认为技能过多，DeepResearch 是否固定随写作调用仍在讨论。Release/0619 还列了 Langfuse 保留 7 天、手动压缩上下文等事项，完成情况未明。

[《2026-W25 周事实记录（历史迁移）》的完整记录与原始材料](/archive/records/episodic/weeks/2026/2026-W25/facts.md)
