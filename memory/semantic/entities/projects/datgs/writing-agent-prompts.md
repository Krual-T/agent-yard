---
type: Note
title: DATGS 写作 Assistant 统一 Agent Runtime 重构
description: DATGS 将写作纳入统一 Agent Runtime，由阶段中间件控制角色与工具，数据库管理确认和正式正文版本。后续六体裁与修订流程调整已提交独立前后端 PR，交付核查时仍在审阅。
tags:
- work
- datgs
- writing-agent
- agent-runtime
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/semantic/entities/projects/datgs/writing-agent-prompts.md
  title: DATGS 写作 Assistant 统一 Agent Runtime 重构（重写前全文）
---

# DATGS 写作 Assistant 统一 Agent Runtime 重构

## 会话与阶段如何协作

`/chat/write` 与普通 Assistant 共用 Session、Run Coordinator、Runtime 和公开 Cell/SSE。写作中间件在模型和工具调用前读取数据库阶段及 generation，按 Assistant 定义、角色权限和阶段授权的交集装配 Prompt、工具与子智能体。主智能体用 `write_complete_stage` 提交，服务端决定下一步。自动阶段沿同一 Turn 推进，写作意图和研究方案提交后等待确认。确认凭据绑定产物哈希和来源阶段，同答案重试幂等，过期或内容变化时拒绝提交。

## 研究与成文

宏观调研支撑研究方案，深调协调员并发派发资料专家，证据综合角色汇成《调研报告》。有合适数据时可委派数据分析角色生成 PNG，交接来源、口径、图中事实、原路径和发布 URL。原路径供沙箱读图，公开正文沿用 URL。曾有蓝图漏传 URL，导致正文嵌入本地路径，少坤选择用 Prompt 约束交接。蓝图为单个主笔一次写完整篇规划各章论证、引用和图表。

通用长文独立成篇，成果用途必填，文章体裁可省略，另收集交付情境、研究对象与问题、研究任务、时间关系和补充要求。皮书保留专属设计。对策建议、比较分析、形势研判、产业研究共用后五项中的四项研究信息及报送对象。旧 `neican_brief` 移除，数据库保留原数据。Write 体裁 Skill 只留皮书，仍供 Chat 使用的专报包迁至 Chat。

## 正文与交付

`write_task` 管阶段、`state_version` 和 Head，`write_article_checkpoint` 管版本血缘与批注，`write_article_blob` 按 SHA-256 复用正文。初稿须从版本链读取，`草稿/文章.md` 会被覆盖。一次审验后有待办才按《审读记录》返修，至多一次。用户反馈和开放批注产生差异候选，逐项决定后至多生成一个新版本。

运行机制相关 PR #795、#798、#801 已合并。六体裁和修订调整的后端 #1078、前端 #1423 当时均无冲突，尚未合并部署。补验通过 12 项兼容测试，前端沿用 95 项结果，5 个模型场景使用合成材料，完整业务长会话与正文版本链仍缺联合验证。

[对话《删除专报三个意图字段和旧neican_brief，数据库不动，当前无人使用写作模块》](conversation://codex/01a1cab0-1892-7bf2-a3af-b6d617450411) · [现场记录《原项目develop上的通用Schema与写作Skill清理提交及89项回归》](ssh://fayu-dev-tsk/home/tsk/projects/datgs/datgs-backend?ref=14745ee4567ea2eece39e59150994faa248ab1dc)

延伸阅读　[DATGS 开发分支与交付约定](/semantic/entities/projects/datgs/development-workflow.md) · [提问前判断记录](/semantic/entities/projects/lifekernel-pre-question-judgments.md)

[《DATGS 写作 Assistant 统一 Agent Runtime 重构》的完整记录和引用](/archive/records/semantic/entities/projects/datgs/writing-agent-prompts.md)
