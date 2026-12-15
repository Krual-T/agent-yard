---
type: Note
title: AI4SS 10月28日设计与拆分记录
description: AI4SS 初期以 DATGS 已有会话服务为基础，按依赖迁入 DARPA 的展示、恢复、输入控制与文件能力。少坤要求独立 Codex 对话分工、全栈 manager 集中集成，并在首轮前端交付中保留 TypeScript 4.4.4。
tags:
- wiki-curation
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/datgs/ai4ss/design-2026-10-28.md
  title: AI4SS 10月28日设计与拆分记录（重写前全文）
- resource: "git://lifekernel/cabc4621e8e9e089c6c5e082abdcc20068530891/wiki/projects/datgs/ai4ss-development-plan.md"
  title: "AI4SS 10月28日设计与拆分记录 · original-record-1"
- resource: "conversation://codex/01a182ca-8654-78b1-962f-33b630e1a27b"
  title: "新 AI4SS manager"
- resource: "conversation://codex/01a1825d-1282-7e11-8b5e-873b3d974211"
  title: "AI4SS 10月28日设计与拆分记录 · manager"
- resource: "conversation://codex/01a182d3-68c6-7f00-9a15-e37bba909c9b"
  title: "G1 独立复审"
- resource: "conversation://codex/01a182e2-0446-7582-8755-292e42c0dd40"
  title: "新 G 执行者"
- resource: "conversation://codex/01a182d2-fbd9-7632-81d2-71d811ca61e8"
  title: "A 独立复审"
- resource: "conversation://codex/01a182e9-bf8d-7e72-a7b4-81204caba3ce"
  title: "新 A 执行者"
- resource: "conversation://codex/01a182d3-c789-7141-8abb-57a89c012912"
  title: "F1 代码审阅"
- resource: "conversation://codex/01a182f0-9f94-7900-8c73-676e1a91f0f3"
  title: "新 F1 执行者"
- resource: "conversation://codex/01a182e2-8b6d-7bb1-8f7c-395a20820f15"
  title: "FE1/FE3 新独立审阅"
- resource: "conversation://codex/01a18307-e439-7771-91e3-f72fdf0853c4"
  title: "新修复者"
- resource: "conversation://codex/01a182e4-0e4b-78b0-8b69-aeccba647180"
  title: "新 FE2 接续"
- resource: "conversation://codex/01a18338-3a56-7440-aa09-fa8c2d78587d"
  title: "新 FE2 整体独立审阅"
- resource: "conversation://codex/01a18310-1557-7311-9833-c70f5b02ca78"
  title: "新独立审阅"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1291"
  title: "AI4SS 10月28日设计与拆分记录 · PR #1291"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/928"
  title: "AI4SS 10月28日设计与拆分记录 · PR #928"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/931"
  title: "AI4SS 10月28日设计与拆分记录 · PR #931"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/933"
  title: "候选PR #933"
- resource: "conversation://codex/01a18272-0d94-7330-b72b-4fd2f381fc37"
  title: "原设计审阅"
- resource: "conversation://codex/01a182d7-6cbb-7530-a93c-3a7a57e67711"
  title: "新设计修订对话"
- resource: "conversation://codex/01a182f9-04b1-7432-9606-c130a9c88310"
  title: "新 B/E/D 独立复审"
- resource: "conversation://codex/01a1830c-54fc-7b33-9e83-f9a5fd761923"
  title: "新 G2 独立复审"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/927"
  title: "AI4SS 10月28日设计与拆分记录 · PR #927"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/932"
  title: "AI4SS 10月28日设计与拆分记录 · PR #932"
- resource: "conversation://codex/01a18264-0897-7ea3-8977-cb935e6046a4"
  title: "原 FE0"
- resource: "conversation://codex/01a1826d-997d-7ce2-a34f-692614a597bc"
  title: "原执行者"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1293"
  title: "AI4SS 10月28日设计与拆分记录 · PR #1293"
- resource: "conversation://codex/01a18271-a2b2-7bc0-8568-912489261cff"
  title: "原执行者"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1294"
  title: "AI4SS 10月28日设计与拆分记录 · PR #1294"
- resource: "conversation://codex/01a18271-d25c-7da3-878d-b3501b75fe05"
  title: "原执行者"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1292"
  title: "AI4SS 10月28日设计与拆分记录 · PR #1292"
---

# AI4SS 10月28日设计与拆分记录

## 复用会话服务，按依赖拆分

少坤指出 DATGS 已有通用会话底座。AI4SS 负责空间、项目和研究任务，后端重点接入 DARPA 已有能力。工具注册 A 按原函数身份保存工具，同一 Agent 内最终名称唯一。双版本投影 B 覆盖全部工具，`presentation_version` 随会话持久化，默认 v1，Research 显式创建 v2。

实施顺序是 A → B → 历史恢复 E → 输入控制 D。D 还依赖应用装配 C，由同一 `RuntimeApplication` 提供上下文策略和中间件，harness 负责组装执行。E 初始快照取最近 3 轮，历史按完整轮次分页，断线沿游标续接，410 重取快照，503 允许取消退避。暂停轮次要防止队列抢跑，继续时要区分同一 revision 的新旧事件流。上下文用量和整理状态随历史恢复，沿用既有压缩与模型预算。

这轮 A、C 已合入，B/E/D 完成设计复审。无需 OSS 的文件交付 F1 已有 Linux 候选，真实 LibreOffice 的正常转换、断连、取消及共享预览共 6 项通过，完整安全验证和 F2 运行时引用仍待完成。G1 已合入，G2 最终交付单助手方案，公共 Prompt 归 harness，两个 AI4SS 入口均未启用 Skill 或子智能体。三个跨对话只读工具后置，权限、分页和是否返回工具调用尚未定案。

## 集成与旧客户端兼容

当时少坤指定全栈 manager 使用 `gpt-6.1-sol / max`，执行者使用 `gpt-6.1-terra / max`，各开独立 Codex 对话。执行者向各仓库 `develop` 提 PR，manager 在 `fayu-dev-tsk` 分仓维护临时集成，远端合并另由少坤决定。

FE0 管构建和依赖，FE1 管应用，FE2 管共享会话，FE3 管项目文件，FE4 接真实业务。少坤担心升级全仓 TypeScript 影响旧客户，首轮保留 4.4.4，改用兼容声明和等价语法。固定组合 `45e1a086` 通过专项类型检查、207 项定向回归及 `ai4ss`、`aiforss` 两个正式构建。20 个旧客户核对了配置和构建参数，完整业务流程仍未跑完。四个前端基础 PR 后来均已合入。

延伸阅读　[Codex 三个跨对话只读工具与 AI4SS 最小合同](/semantic/concepts/codex/cross-conversation-read-contract.md) · [DATGS 前端架构、版本组织与 DARPA 复用边界](/semantic/entities/projects/datgs/frontend-architecture-and-variants.md) · [AI4SS 开发进展与历史入口](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/semantic/entities/projects/datgs/ai4ss-development-plan.md) · [AI4SS 前端页面与组件约定](/semantic/entities/projects/datgs/ai4ss-frontend-components.md)

[《AI4SS 10月28日设计与拆分记录》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/datgs/ai4ss/design-2026-10-28.md)
