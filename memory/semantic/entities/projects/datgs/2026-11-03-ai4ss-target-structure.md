---
type: Technical Design
title: AI4SS 与共享对话能力的目标目录及迁移清单
description: DATGS 前端通过 PR1339 移除了顶层 `src/agent-conversation/`，让 AI4SS 和普通 Chat 共用会话控制器，各自组合页面和交互。协议版本、订阅范围和停止动作分别处理，保留了两个客户端原有的业务语义。
tags:
- datgs
- ai4ss
- frontend
- architecture
- components
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/datgs/2026-11-03-ai4ss-target-structure.md
  title: AI4SS 与共享对话能力的目标目录及迁移清单（重写前全文）
- resource: "conversation://codex/01a19c40-083d-78b3-a1d2-2e9eaf1f76fe"
  title: "11月3日要求解释agent-conversation为何仍在，提供前后目录树、既有开发习惯及AI4SS和底层能力的具体改动清单"
- resource: "git://datgs-frontend/77aec74536bd3a6bf8bc8d2bdea6d3ebe9120618"
  title: "AI4SS开始前的源码、工程组织及TypeScript 4.4.4声明"
- resource: "git://datgs-frontend/f611aa8fa2682f4efab0ef51c3e9a60925056cd6"
  title: "PR1339第一阶段；当时仍保留顶层agent-conversation及两条运行路径"
- resource: "git://datgs-frontend/8dbd958d1cfba16a49ce81c209a906b45c48317d"
  title: "最终运行结构及复核修正；补齐跨客户端澄清恢复、普通Chat身份生命周期、晚到操作和原错误恢复"
- resource: "git://datgs-frontend/2eb56827073a98202cad8f6ab558ba0058dbb042"
  title: "PR1339最终交付来源；更新最终验证及旧测试断言"
- resource: "git://datgs-frontend/0c27bc41dad92995091eea283ccf68f1a4326837"
  title: "11月3日按本人授权普通merge合入develop，并用于5000最新AI4SS构建和部署"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1339"
  title: "AI4SS与共享对话能力按既有Page及组件模式收敛的交付PR"
---

# AI4SS 与共享对话能力的目标目录及迁移清单

## 两套界面共用一套会话状态

AI4SS 引入前，DATGS 已有 Pages Router、可替换的输入组件和消息展示适配器。成套迁入 DARPA 客户端后，AI4SS 和普通 Chat 各自维护请求、订阅、历史和运行状态。少坤追问为什么还留着 `agent-conversation` 时，PR1339 第一阶段虽已归置页面和研究服务、共用 HTTP 与 SSE 分帧，两条运行路径仍在。

最终方案沿用宿主工程的组织方式。`AI4SSPage` 组合研究空间和项目，`ResearchConversation` 与普通 `ChatContainer` 各自只创建一次 `components/agent-chat/hooks/useAgentSessionRuntime.ts` 控制器。共享 `runtime` 归并事件、快照和历史，服务与类型分别进入 `services`、`types`。`Conversation/` 和 `Chat/` 保留各自视图，应用负责路由、配置、通知和草稿。普通 Chat 从公共状态投影消息，审验与写作仍保留 `source_thread_id`、revision 和多线程历史。

## 协议差异怎样保留

应用显式选择 `revision` 或 `thread` 订阅，会话的 `presentation_version` 决定载荷行为。普通 Chat 取消 revision，AI4SS 历史 v1 暂停 revision，v2 取消线程。研究首条消息先取得项目和任务，再发送并挂载对话，结果未知时沿用原消息 ID 查询或重试。切换身份或会话后，旧操作的迟到响应不得改写新状态。

PR1339 最终来源 `2eb56827` 合入 `develop@0c27bc41`，当轮重建并重启 5000，5006 未动。两套生产构建及 TypeScript 4.4.4 专项检查通过，共享能力与旧文件接口 223 项、AI4SS 页面 147 项、Reader 14 项通过。22 个客户配置未变，`9df0bda9` 的四场景同尺寸截图像素差异均为零。扩大回归 1570 项中 49 项失败，均见于基线。构建沿用跳过全仓类型检查的配置，HTTP/SSE 夹具未覆盖真实模型长任务。

[仓库记录《PR1339第一阶段；当时仍保留顶层agent-conversation及两条运行路径》](git://datgs-frontend/f611aa8fa2682f4efab0ef51c3e9a60925056cd6) · [对话《11月3日要求解释agent-conversation为何仍在，提供前后目录树、既有开发习惯及AI4SS和底层能力的具体改动清单》](conversation://codex/01a19c40-083d-78b3-a1d2-2e9eaf1f76fe)

延伸阅读　[协议与业务差异、PR1339实施和验证结果](/semantic/entities/projects/datgs/2026-11-02-ai4ss-client-architecture.md) · [AI4SS 前端页面与组件约定](/semantic/entities/projects/datgs/ai4ss-frontend-components.md) · [少坤明确的Page、组件组合、客户端UI定制、版本和复用约束](/semantic/entities/projects/datgs/frontend-architecture-and-variants.md)

[《AI4SS 与共享对话能力的目标目录及迁移清单》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/datgs/2026-11-03-ai4ss-target-structure.md)
