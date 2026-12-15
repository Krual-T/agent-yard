---
type: Capability Map
title: LifeKernel 技能盘点与安装历史
description: LifeKernel 的技能整理把通用方法纳入项目版本管理，保留有独立交付职责的任务入口。飞书改用官方单入口，第三方安装与自有规则分别维护。
tags:
- lifekernel
- skills
- organization
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/lifekernel/skills-history.md
  title: LifeKernel 技能盘点与安装历史（重写前全文）
- resource: "/semantic/entities/projects/product-management-skills.md"
  title: "产品经理 Skills 的单入口安装"
- resource: "/semantic/entities/projects/frontend-development-skills.md"
  title: "前端开发 Skills 的选型与安装"
- resource: "/semantic/entities/infrastructure/devices-and-access.md"
  title: "设备与访问"
- resource: "conversation://codex/01a1b017-d180-7a72-bab1-b3e23dd10c90"
  title: "output-style更名为Presentation Style"
- resource: "conversation://codex/01a180c7-ed90-71a2-a81d-837948055f5a"
  title: "LifeKernel 技能盘点与安装历史 · official-browser-migration-20261028"
- resource: "conversation://codex/01a17e0d-6fef-7ec0-94f7-31864b79cdae"
  title: "确认共用委派原则、区分子智能体和独立会话操作，并用具体 bad case 与好示例指导信息筛选"
- resource: "conversation://codex/01a16171-2293-7a00-ac74-4a7d01a8b97e"
  title: "LifeKernel 技能盘点与安装历史 · methodology-consolidation-request-20261022"
- resource: "https://learn.chatgpt.com/docs/build-skills"
  title: "LifeKernel 技能盘点与安装历史 · official-skill-discovery-20261022"
- resource: "conversation://codex/01a14a3c-37c4-72c3-8029-7b3cebf1dd0e"
  title: "LifeKernel 技能盘点与安装历史 · owner-request"
- resource: "conversation://codex/01a14ec4-4f06-7251-945a-75602bef51c6"
  title: "LifeKernel 技能盘点与安装历史 · feishu-cleanup-request"
- resource: "conversation://codex/01a14fc4-6d98-7320-a7aa-11f17af33207"
  title: "LifeKernel 技能盘点与安装历史 · feishu-single-entry-requirement"
- resource: "https://github.com/larksuite/cli/blob/v1.0.98/internal/skillscheck/layout.go"
  title: "LifeKernel 技能盘点与安装历史 · official-suite-layout"
- resource: "https://github.com/larksuite/cli/blob/v1.0.98/cmd/update/update.go"
  title: "LifeKernel 技能盘点与安装历史 · official-skills-update"
- resource: "https://github.com/langfuse/skills/tree/127253d0e26dfa77fb6d732d1b70c36625581eb4/skills/langfuse"
  title: "LifeKernel 技能盘点与安装历史 · langfuse-skill-upstream"
- resource: "https://github.com/larksuite/cli/blob/v1.0.98/internal/skillscheck/sync.go"
  title: "同步逻辑"
---

# LifeKernel 技能盘点与安装历史

## 怎样判断技能是否重复

少坤几次提到 Skill 越积越乱，希望把能共用的方法收进 `find-methodology`。我曾考虑合并调研、写作、呈现、产品管理和科研五个入口。读完正文后发现，事实核查还可以独立审查论证，双层解释只是一个简短模板，任务入口各自承担完整交付。最终保留独立入口，把通用方法写清楚，去掉固定篇幅、轮次和强制追问。

那次目录重构共整理 15 个项目入口，分为两个根层入口和四个用途组，产品管理归工程组。13 个随 Git 管理，科研指南和 Langfuse 保留本地安装。`find-methodology` 从用户级迁入项目，原始 15 个文件保存在提交 `89fa3206`，随后改写入口及 13 份方法参考，同步迁移脚本、Hook、模板与资源。`output-style` 更名为 `presentation-style`。旧 Wiki 工作流属于当时的技能体系，现行记忆由 Mneme 维护。

## 盘点时分清入口、参考资料和运行能力

一次会话实际提供了 35 个可读入口，按正文维护位置分为项目 13、用户全局 9、插件 9、系统 4。`markdown-to-pdf` 的全局链接和项目实现合计一次。13 份方法、77 项产品参考和 28 份飞书指南另计。更早一次会话列出 33 项，独立 Codex CLI `0.162.1` 却发现 34 个启用项，多了 `review-agent`。判断某次协作能用什么，要看宿主实际提供的入口，业务连通性另测。

## 第三方能力怎样维护

飞书旧副本与全局版的 25 个同名入口中有 22 个正文不同。逐路径禁用还会漏掉官方新增项。少坤选定官方 `lark-suite` 后，删除自有 hub 和重复副本。迁移时 `lark-cli 1.0.98` 只暴露一个入口，28 个 `GUIDE.md` 按需读取，路由均已核对。普通更新可能跳过同版本技能同步，`lark-cli update --force` 会连 CLI 一起重装，当时没有定时刷新。

Langfuse 安装自 `langfuse/skills` 的 `127253d0e26dfa77fb6d732d1b70c36625581eb4`，核验了唯一项目入口和 13 份指南，未调用业务接口。Kimi WebBridge 已卸载，真实浏览器改接 OpenAI 官方扩展。`evolve-life-kernel` 也已按少坤要求退役。协作编排保留 `orchestrate-subagents` 名称，子智能体和独立会话共用分工与验收原则，独立会话交接先读最新进展，再补本次增量。

[对话《output-style更名为Presentation Style》](conversation://codex/01a1b017-d180-7a72-bab1-b3e23dd10c90) · [对话《确认共用委派原则、区分子智能体和独立会话操作，并用具体 bad case 与好示例指导信息筛选》](conversation://codex/01a17e0d-6fef-7ec0-94f7-31864b79cdae)

延伸阅读　[LifeKernel 演进 Skill 效果评估与退役](/semantic/entities/projects/lifekernel/evolution-effectiveness.md) · [LifeKernel 方法与工作流：问题分析与重构讨论](/semantic/entities/projects/lifekernel/methodology-consolidation-proposal.md) · [LifeKernel 方法论与技能使用地图](/semantic/entities/projects/lifekernel/skills-map.md) · [Langfuse 部署、DARPA 轨迹观察与数据保留](/semantic/entities/infrastructure/fayu-langfuse-performance.md)

[《LifeKernel 技能盘点与安装历史》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/lifekernel/skills-history.md)
