---
type: Capability Map
title: LifeKernel 技能地图与整理建议
description: 按用途定位现行能力入口，保留历史盘点、安装记录和待批准的方法归并方案
tags: [lifekernel, skills, organization]
status: stable
generated:
  by: agent:jarvis
  at: 2026-10-28T13:09:23+08:00
sources:
  - id: official-browser-migration-20261028
    resource: conversation://codex/01a180c7-ed90-71a2-a81d-837948055f5a
    author: human:tang-shaokun
  - id: orchestration-modes-20261028
    resource: conversation://codex/01a17e0d-6fef-7ec0-94f7-31864b79cdae
    author: human:tang-shaokun
    title: 确认共用委派原则、区分子智能体和独立会话操作，并用具体 bad case 与好示例指导信息筛选
  - id: current-session-inventory-20261026
    resource: conversation://codex/01a16171-2293-7a00-ac74-4a7d01a8b97e
    author: agent:jarvis
  - id: methodology-consolidation-request-20261022
    resource: conversation://codex/01a16171-2293-7a00-ac74-4a7d01a8b97e
    author: human:tang-shaokun
  - id: methodology-consolidation-inspection-20261022
    resource: command://codex/lifekernel-skills-consolidation/2026-10-22
    author: agent:jarvis
  - id: official-skill-discovery-20261022
    resource: https://learn.chatgpt.com/docs/build-skills
    author: OpenAI
  - id: owner-request
    resource: conversation://codex/01a14a3c-37c4-72c3-8029-7b3cebf1dd0e
    author: human:tang-shaokun
  - id: local-inspection
    resource: command://codex/lifekernel-skills-inventory/2026-10-17
    author: agent:jarvis
  - id: product-management-installation
    resource: ../product-management-skills.md
    author: agent:jarvis
  - id: frontend-installation
    resource: ../frontend-development-skills.md
    author: agent:jarvis
  - id: feishu-cleanup-request
    resource: conversation://codex/01a14ec4-4f06-7251-945a-75602bef51c6
    author: human:tang-shaokun
  - id: feishu-version-inspection
    resource: command://lark-cli/2026-10-18-embedded-skills-comparison
    author: agent:jarvis
  - id: feishu-routing-release
    resource: git:8ec0818
    author: agent:jarvis
  - id: feishu-single-entry-requirement
    resource: conversation://codex/01a14fc4-6d98-7320-a7aa-11f17af33207
    author: human:tang-shaokun
  - id: official-suite-layout
    resource: https://github.com/larksuite/cli/blob/v1.0.98/internal/skillscheck/layout.go
  - id: official-skills-update
    resource: https://github.com/larksuite/cli/blob/v1.0.98/cmd/update/update.go
  - id: suite-installation-check
    resource: command://codex/lifekernel-lark-suite/2026-10-19
    author: agent:jarvis
  - id: langfuse-skill-upstream
    resource: https://github.com/langfuse/skills/tree/127253d0e26dfa77fb6d732d1b70c36625581eb4/skills/langfuse
  - id: langfuse-skill-installation-check
    resource: command://codex/lifekernel-langfuse-skill/2026-10-21
    author: agent:jarvis
---
# LifeKernel 技能地图与整理建议

## 现行入口与待处理事项

截至 2026-11-06，日常按任务用途从下方入口开始，准确可用名称以当前宿主提供的清单为准：

- 记忆与复盘：`using-wiki`、`periodic-review`；前者维护知识与检索，后者复用 Wiki 并按缺口回查经历。
- 调研、写作与解释：`research`、`ai-writing-rules`、`output-style`；分别负责查证分析、文本质量和解释形式。`find-methodology` 提供按需读取的方法参考。
- 产品与工程方案：`product-management`、`write-technical-design`、`orchestrate-subagents`；按需求决策、技术设计和协作执行各自取用。
- 外部应用：飞书使用官方 `lark-suite`；浏览器使用当前宿主提供的官方 Browser 或 Chrome 入口。Kimi WebBridge 已于 2026-10-28 退役。
- 办公文件：纯文本提取使用 `read-local-documents`；创建、编辑及版式核验使用对应的 Word、PDF、PPT 或表格技能；个人正式文稿排版使用 `markdown-to-pdf`。

10 月 22 日的五项方法入口合并方案仍是待批准候选。本次整理更新导航和历史分工，保留现有技能 ID、调用方式与安装位置。以下数量均对应各自盘点日期。

## 进一步查阅

- [技能盘点与安装历史](skills-history.md)：按日期恢复来源、安装、退役与当时数量。
- [方法入口归并候选](methodology-consolidation-proposal.md)：原五项方案及验收、回退设计，活动迁移尚未执行。
