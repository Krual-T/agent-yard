---
type: Note
title: Agent 引用来源如何交付给前端
description: DARPA 后来保留了 SQLite 和 DATGS 式引用补全。此前研究过取消补全后的 HTTP 来源池方案，其价值在于让历史引用和新编号都能独立读取、批量补查与重试。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/agents/citation-delivery.md
  title: Agent 引用来源如何交付给前端（重写前全文）
- resource: "conversation://codex/01a1582e-fb5d-7c01-971f-f1e5c80dda24"
  title: "Agent 引用来源如何交付给前端"
- resource: "https://docs.cohere.com/docs/rag-citations"
  title: "Agent 引用来源如何交付给前端"
- resource: "https://ai.google.dev/gemini-api/docs/google-search"
  title: "Agent 引用来源如何交付给前端"
- resource: "https://ai-sdk.dev/docs/ai-sdk-ui/stream-protocol"
  title: "Agent 引用来源如何交付给前端"
- resource: "https://ai-sdk.dev/docs/ai-sdk-ui/chatbot-message-persistence"
  title: "Agent 引用来源如何交付给前端"
- resource: "https://raw.githubusercontent.com/langgenius/dify/main/api/controllers/service_api/app/message.py"
  title: "Agent 引用来源如何交付给前端"
- resource: "https://raw.githubusercontent.com/langgenius/dify/main/api/fields/message_fields.py"
  title: "Agent 引用来源如何交付给前端"
- resource: "https://raw.githubusercontent.com/langgenius/dify/main/api/models/model.py"
  title: "Agent 引用来源如何交付给前端"
- resource: "https://html.spec.whatwg.org/dev/server-sent-events.html"
  title: "Agent 引用来源如何交付给前端"
- resource: "https://nginx.org/en/docs/http/ngx_http_proxy_module.html"
  title: "Agent 引用来源如何交付给前端"
- resource: "https://swr.vercel.app/docs/revalidation"
  title: "Agent 引用来源如何交付给前端"
- resource: "https://swr.vercel.app/docs/advanced/performance"
  title: "Agent 引用来源如何交付给前端"
- resource: "https://swr.vercel.app/docs/error-handling"
  title: "Agent 引用来源如何交付给前端"
- resource: "https://github.com/graphql/dataloader"
  title: "Agent 引用来源如何交付给前端"
- resource: "git://darpa_fullstack/2cabe1a2/frontend/"
  title: "Agent 引用来源如何交付给前端"
- resource: "https://nginx.org/en/docs/http/ngx_http_proxy_module.html#proxy_buffering"
  title: "NGINX 官方文档"
---

# Agent 引用来源如何交付给前端

## 引用可以独立于正文流恢复

少坤最终选择继续用 SQLite 和 DATGS 式引用补全。下面的设计针对当时另一个候选方向，假设来源迁入 PostgreSQL，正文只留下 `<citation index="17" desc="引用内容的简要说明" />`，前端负责按编号找到来源。

公开实现把来源放在不同环节。Cohere 普通响应和流式事件都能携带引用位置及来源，Gemini 的搜索响应可用 `annotations` 返回标题、网址和位置。Vercel AI SDK 可以流式展示来源，再从持久化的 `UIMessage` 恢复历史。Dify 的 `GET /messages` 直接返回从消息元数据读取的 `retriever_resources`。这些做法说明，历史引用可以随读取恢复，正文仍可继续流式生成。

当时 DARPA 前端用 `fetch` 读流，自行管理重连。即使用原生 `EventSource`，服务端也要保存和重放游标之后的事件，代理缓冲还可能让事件集中到达。我建议用普通 HTTP 单独查来源，理由是正文和编号一旦出现，就能自行补齐缺项，无需等结束事件。调研没有测出 DARPA 的断线率。

## 候选方案怎样控制查询量

后端先提交来源，再把稳定编号交给模型。打开主会话时一次取回编号、类型、标题、链接和文档 ID，聊天、子助手结果与 Markdown 预览共用一份 Map。浮层直接显示正文的 `desc`。初始化期间先收集缺项，合并结果后再把仍缺的编号去重，用一次 `IN (...)` 查询补齐。SWR 可复用同一请求、恢复联网后刷新，不同编号仍需公共入口汇总。

若30处引用只用了已缓存的6个来源，初始化后无需再查。随后3个新编号一起出现只增加一次来源查询，间隔数秒则可能查三次。这里不含鉴权和会话查询。刷新失败保留原缓存，区分请求失败与来源不存在，迟到的旧会话响应要隔离。标题变更等下次刷新显示。

10条 SQLite 样本裁剪后约2.1 KB。长会话全量预取的成本、批量等待时间和实际延迟均未实测，这套候选方案也未实施。

延伸阅读　[DARPA 引用自动补全与审阅](/semantic/entities/projects/darpa/agent/citation-sources.md) · [DARPA 对标镜鉴应用与查询契约](/semantic/entities/projects/darpa/agent/benchmarking.md)

[《Agent 引用来源如何交付给前端》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/agents/citation-delivery.md)
