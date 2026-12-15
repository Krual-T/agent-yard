---
type: Note
title: DATGS 前端架构、版本组织与 DARPA 复用边界
description: DATGS 各客户端共享 Agent 会话状态、动作和协议处理，页面与组件由客户自行组合，DARPA 独立维护。AI4SS 的前端重构已沿用 Pages Router 和 TypeScript 4.4.4，协议迁入还需分别判断已交付能力与待验收设计。
tags:
- work
- datgs
- darpa
- frontend
- architecture
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/semantic/entities/projects/datgs/frontend-architecture-and-variants.md
  title: DATGS 前端架构、版本组织与 DARPA 复用边界（重写前全文）
- resource: "/semantic/entities/projects/datgs/ai4ss-frontend-components.md"
  title: "AI4SS 前端页面与组件约定"
- resource: "/semantic/entities/projects/datgs/2026-10-26-customer-configuration/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md"
  title: "DATGS 20 份客户配置的差异与整理建议"
- resource: "/semantic/entities/projects/darpa/2026-10-21-tool-protocol-examples.md"
  title: "DARPA 改后全部工具协议与展示示例"
- resource: "/semantic/entities/projects/datgs/ai4ss/design-2026-10-28.md"
  title: "AI4SS 10月28日设计与拆分记录"
- resource: "/semantic/entities/projects/datgs/ai4ss/ui/files-and-previews.md"
  title: "AI4SS 文件清理与预览问题"
- resource: "/semantic/entities/projects/datgs/ai4ss/2026-10-22-handover/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md"
  title: "AI4SS 开发接手：现状、原型与首周重点"
- resource: "/episodic/2026/10/22/investigations/darpa/2026-10-22-file-loading-performance/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md"
  title: "DARPA 资料与文件读取性能：盘点、修复与验证"
- resource: "/episodic/2026/10/26/reviews/datgs/2026-10-26-react-architecture-review.md"
  title: "DATGS 前端 React 最佳实践审阅"
- resource: "/semantic/entities/projects/datgs/backend-layout-refactor.md"
  title: "DATGS 后端目录重构与 develop 融合"
---

# DATGS 前端架构、版本组织与 DARPA 复用边界

## 客户差异放在哪里

DATGS `b8c97f35` 注册了 20 个客户号，构建时由 `NEXT_PUBLIC_CUSTOM` 选择品牌、菜单、权限等配置。`standard/showcase/sidepanel` 是界面预设，布局另选。极速、专业、学术和 VIP 是同一聊天页里的助手与权限模式。IPAS、中东客户当时仍有旧聊天菜单，清理旧实现前要查实际调用方。

少坤要求保留客户可见样式、交互和既有接口。PR 1286 统一配置类型，把客户构建隔离到 `.next-customers/<客户号>`。20 个客户对照通过，白山根路径和南网 `/nwdec` 构建及 HTTP 验证通过，仍有 8 项既有测试失败，未验收登录后业务。该批收尾时尚待评审。

## 共用会话，分别组合页面

DARPA 独立维护，迁入其现有会话代码时沿用 DATGS 的 Pages Router、Page、组件和 Hook 分工。AI4SS 开始前的 `77aec745` 声明 TypeScript 4.4.4。PR 1339 恢复该版本，移除顶层 `src/agent-conversation/`，AI4SS 与普通客户端共用 `useAgentSessionRuntime`，`useChatSession` 负责业务适配和展示，避免维护第二份时间线。该 PR 已合入并曾部署到 5000。

相同逻辑直接复用，语义相同而协议不同的能力在原处兼容或升级 v2。研究任务先由应用确定权限和归属，事件订阅用真实根线程 ID，文件按项目共享 Sandbox。混用两种身份会漏收事件。旧 resend 请求缺少 `edited_from_message_id`，直接套用 DARPA 必填规则会返回 422。

## 迁入约定与交付进度

会话投影默认 v1，AI4SS 显式选 v2，实时、历史、重连和详情读取同一版本。首次取最近 3 轮，分页允许 1～10 轮，游标过期重取快照。普通输入排到本轮结束，“引导”在下次模型调用前送入。停止覆盖当前分支及执行中的后代，继续时保留已完成结果。这些约定尚缺完整联调验收。

PR 932 已将公共 Prompt 归入 harness，AI4SS 两类主助手当时均不挂载 Skill 或子智能体。PR 933 已合入本地文件预览下载，`md-bundle` 将本地图片上传 OSS 后替换链接，仍下载 `.md`。

[Next.js 官方 Pages Router 到 App Router 逐步迁移指南](https://nextjs.org/docs/13/app/building-your-application/upgrading/app-router-migration) · [仓库记录《2026-10-28 核查工具、装配、投影、会话及文件能力；补查 AI4SS Prompt、Skill 白名单与文件路径规则》](git://datgs-backend/d229f33e3e234c3b254076e165f5dbd09274a4de)

延伸阅读　[的前后目录、迁移清单与最终实施；移除顶层agent-conversation并收敛共享运行能力](/semantic/entities/projects/datgs/2026-11-03-ai4ss-target-structure.md) · [对照DATGS两套客户端和DARPA组件入口的源码分析、结构建议及PR1339实施结果](/semantic/entities/projects/datgs/2026-11-02-ai4ss-client-architecture.md) · [DARPA 近期改动迁移到 DATGS 的评估](/semantic/entities/projects/darpa/2026-10-22-datgs-migration/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md) · [AI4SS 开发进展与历史入口](/semantic/entities/projects/datgs/ai4ss-development-plan.md)

[《DATGS 前端架构、版本组织与 DARPA 复用边界》的完整记录和引用](/archive/records/semantic/entities/projects/datgs/frontend-architecture-and-variants.md)
