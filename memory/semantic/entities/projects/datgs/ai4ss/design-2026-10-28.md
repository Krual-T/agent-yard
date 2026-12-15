---
type: Note
title: AI4SS 10月28日设计与拆分记录
description: AI4SS 初期以 DATGS 已有会话服务为基础，按依赖迁入 DARPA 的展示、恢复、输入控制与文件能力。少坤要求独立 Codex 对话分工、全栈 manager 集中集成，并在首轮前端交付中保留 TypeScript 4.4.4。
tags:
- wiki-curation
status: draft
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/semantic/entities/projects/datgs/ai4ss/design-2026-10-28.md
  title: AI4SS 10月28日设计与拆分记录（重写前全文）
---

# AI4SS 10月28日设计与拆分记录

## 复用会话服务，按依赖拆分

少坤指出 DATGS 已有通用会话底座。AI4SS 负责空间、项目和研究任务，后端重点接入 DARPA 已有能力。工具注册 A 按原函数身份保存工具，同一 Agent 内最终名称唯一。双版本投影 B 覆盖全部工具，`presentation_version` 随会话持久化，默认 v1，Research 显式创建 v2。

实施顺序是 A → B → 历史恢复 E → 输入控制 D。D 还依赖应用装配 C，由同一 `RuntimeApplication` 提供上下文策略和中间件，harness 负责组装执行。E 初始快照取最近 3 轮，历史按完整轮次分页，断线沿游标续接，410 重取快照，503 允许取消退避。暂停轮次要防止队列抢跑，继续时要区分同一 revision 的新旧事件流。上下文用量和整理状态随历史恢复，沿用既有压缩与模型预算。

这轮 A、C 已合入，B/E/D 完成设计复审。无需 OSS 的文件交付 F1 已有 Linux 候选，真实 LibreOffice 的正常转换、断连、取消及共享预览共 6 项通过，完整安全验证和 F2 运行时引用仍待完成。G1 已合入，G2 最终交付单助手方案，公共 Prompt 归 harness，两个 AI4SS 入口均未启用 Skill 或子智能体。三个跨对话只读工具后置，权限、分页和是否返回工具调用尚未定案。

## 集成与旧客户端兼容

当时少坤指定全栈 manager 使用 `gpt-6.1-sol / max`，执行者使用 `gpt-6.1-terra / max`，各开独立 Codex 对话。执行者向各仓库 `develop` 提 PR，manager 在 `fayu-dev-tsk` 分仓维护临时集成，远端合并另由少坤决定。

FE0 管构建和依赖，FE1 管应用，FE2 管共享会话，FE3 管项目文件，FE4 接真实业务。少坤担心升级全仓 TypeScript 影响旧客户，首轮保留 4.4.4，改用兼容声明和等价语法。固定组合 `45e1a086` 通过专项类型检查、207 项定向回归及 `ai4ss`、`aiforss` 两个正式构建。20 个旧客户核对了配置和构建参数，完整业务流程仍未跑完。四个前端基础 PR 后来均已合入。

延伸阅读　[Codex 三个跨对话只读工具与 AI4SS 最小合同](/semantic/concepts/codex/cross-conversation-read-contract.md) · [DATGS 前端架构、版本组织与 DARPA 复用边界](/semantic/entities/projects/datgs/frontend-architecture-and-variants.md) · [AI4SS 开发进展与历史入口](/semantic/entities/projects/datgs/ai4ss-development-plan.md) · [AI4SS 前端页面与组件约定](/semantic/entities/projects/datgs/ai4ss-frontend-components.md)

[《AI4SS 10月28日设计与拆分记录》的完整记录和引用](/archive/records/semantic/entities/projects/datgs/ai4ss/design-2026-10-28.md)
