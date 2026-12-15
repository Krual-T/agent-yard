---
type: Note
title: "Agent 引用来源如何交付给前端"
description: "Cohere、Gemini、Vercel AI SDK 与 Dify 的引用交付方式；HTTP 来源池建议适用于取消补全的历史候选"
status: stable
generated:
  by: process:codex
sources:
  - resource: conversation://codex/01a1582e-fb5d-7c01-971f-f1e5c80dda24
    author: human:tang-shaokun
  - resource: https://docs.cohere.com/docs/rag-citations
    author: organization:cohere
  - resource: https://ai.google.dev/gemini-api/docs/google-search
    author: organization:google
  - resource: https://ai-sdk.dev/docs/ai-sdk-ui/stream-protocol
    author: organization:vercel
  - resource: https://ai-sdk.dev/docs/ai-sdk-ui/chatbot-message-persistence
    author: organization:vercel
  - resource: https://raw.githubusercontent.com/langgenius/dify/main/api/controllers/service_api/app/message.py
    author: organization:langgenius
  - resource: https://raw.githubusercontent.com/langgenius/dify/main/api/fields/message_fields.py
    author: organization:langgenius
  - resource: https://raw.githubusercontent.com/langgenius/dify/main/api/models/model.py
    author: organization:langgenius
  - resource: https://html.spec.whatwg.org/dev/server-sent-events.html
    author: organization:whatwg
  - resource: https://nginx.org/en/docs/http/ngx_http_proxy_module.html
    author: organization:nginx
  - resource: https://swr.vercel.app/docs/revalidation
    author: organization:vercel
  - resource: https://swr.vercel.app/docs/advanced/performance
    author: organization:vercel
  - resource: https://swr.vercel.app/docs/error-handling
    author: organization:vercel
  - resource: https://github.com/graphql/dataloader
    author: organization:graphql
  - resource: git://darpa_fullstack/2cabe1a2/frontend/
    author: process:codex
---

# Agent 引用来源如何交付给前端

适用范围更新于 2026-10-21：用户已选择继续使用 SQLite 与 DATGS 式引用补全，当前方案见[引用补全与审阅适配方案](/semantic/entities/projects/darpa/agent/citation-sources.md)。下文保留 2026-10-20 在“取消补全、前端按编号取来源”前提下完成的研究；公开实现的核查结论保留，HTTP 来源池建议不属于当前实施范围。

2026-10-20。问题来自 DARPA 引用改造：正文保留 `<citation index="17" desc="引用内容的简要说明" />`，来源考虑迁到 PostgreSQL；是否必须通过 SSE 同步前端来源池，以及按需读取是否会造成大量数据库查询。

在上述前提下，当时建议 DARPA 使用普通 HTTP 获取来源：进入会话时一次读取全部轻量记录，显示新引用时批量查询尚未缓存的编号。来源池与单条来源都不增加版本字段。聊天正文继续使用已有流式传输，引用查询具备独立的读取和重试入口。

这一建议来自需求与公开实现的比较，不代表行业统一协议，也不表示已完成性能验证。本轮查阅官方文档和 Dify 官方仓库，未运行产品改造、数据库迁移或故障实验。

## 公开实现采用了哪些方式

| 对象与证据层次 | 已核实的行为 | 可以用于本次决策的结论 |
| --- | --- | --- |
| Cohere，模型 API | 普通 `chat` 响应通过 `message.citations` 返回引用；`chat_stream` 通过 `citation-start` 返回相同字段，包括正文位置和来源 | 引用的数据结构可以同时支持普通响应和流式交付 |
| Gemini，模型 API | 当前 Google Search 文档的普通响应示例将 URL、标题和正文位置放在文本内容的 `annotations` 中 | 来源可直接作为响应中的结构化数据返回 |
| Vercel AI SDK，应用框架 | SSE 消息包含 `source-url`、`source-document`；持久化示例保存完整 `UIMessage`，重新进入时从存储加载 | 流式展示与历史恢复可以分别处理 |
| Dify，应用实现 | `GET /messages` 返回历史消息；`MessageListItem` 包含 `retriever_resources`；模型从保存的 `message_metadata` 读取这些来源 | 读取历史引用可以通过普通 HTTP 完成，不要求重放原生成事件 |

Cohere 的两种模式见 [RAG Citations](https://docs.cohere.com/docs/rag-citations)。Gemini 的响应示例见 [Grounding with Google Search](https://ai.google.dev/gemini-api/docs/google-search)。这些是模型到应用的接口，不能据此推断具体产品的浏览器传输或历史保存方式。

Vercel 的来源类型见 [Stream Protocols](https://ai-sdk.dev/docs/ai-sdk-ui/stream-protocol)，存储和重新加载流程见 [Chatbot Message Persistence](https://ai-sdk.dev/docs/ai-sdk-ui/chatbot-message-persistence)。该示例仍由应用提供存储，使用 SDK 不会自动获得可靠持久化。

Dify 的证据分别为官方仓库中的 [GET 消息入口](https://raw.githubusercontent.com/langgenius/dify/main/api/controllers/service_api/app/message.py)、[消息响应字段](https://raw.githubusercontent.com/langgenius/dify/main/api/fields/message_fields.py)和[消息模型的来源读取](https://raw.githubusercontent.com/langgenius/dify/main/api/models/model.py)。核查的是当日 `main`，这些链接内容可能随后更新。本次没有检查其全部实时事件实现，也没有据此推断它使用 DARPA 式的主会话来源池。

这些案例支持把来源保存、来源读取与实时传输分别设计。它们没有证明“全部来源必须通过 SSE”或“全部来源必须一次获取”，也没有提供某种模式的行业占比。

## SSE 的可靠性边界

SSE 是可用的标准传输方式。WHATWG 为原生 `EventSource` 规定了重连行为和 `Last-Event-ID`；同一标准也说明代理可能因超时关闭连接，建议用注释心跳保持连接。事件 ID 让客户端告知已接收位置，服务器仍需自行保存、查找并重放后续数据。[WHATWG SSE 标准](https://html.spec.whatwg.org/dev/server-sent-events.html)

代理配置也影响实时性。NGINX 的 `proxy_buffering` 默认启用；关闭后才按接收节奏直接向客户端传递响应，亦可通过 `X-Accel-Buffering` 控制。缓冲可能表现为事件集中出现，不能仅凭这种现象判定来源数据已经丢失。[NGINX 官方文档](https://nginx.org/en/docs/http/ngx_http_proxy_module.html#proxy_buffering)

核查时，DARPA 的 `frontend/lib/agent/api.ts` 使用 `fetch` 读取流，`use-agent-chat.ts` 维护连接循环、`AbortController` 和 `streamGeneration`。原生 `EventSource` 的自动恢复能力不能直接视为该实现已有的保证。前一轮代码核查还发现 Redis 分发错误会被记录，来源推送候选因此设计了初始化读取、事件游标和结束刷新；该历史候选可从 LifeKernel `e3d0dc3` 的 `wiki/projects/darpa/agent/citation-sources.md` 查阅。

本轮没有采集 DARPA 的断线次数、代理日志或通知丢失率，不能断言其 SSE 当前不稳定。选择 HTTP 的理由是引用查询可以在已有正文和编号的条件下独立恢复，减少对持续连接和事件完整性的依赖。HTTP 同样可能失败，仍需明确错误并重试。

## 取消补全前提下的历史建议

保持一张 PostgreSQL 来源表和一份主会话范围的前端 Map，保留 `citation/index/desc` 格式。来源身份与编号稳定；前端需要在引用出现时找到来源，没有实时同步每一次标题修改的已确认需求。

| 页面行为 | 来源读取 |
| --- | --- |
| 进入会话 | 普通 GET 读取该主会话全部轻量来源 |
| 解析到完整引用标签 | 已有编号直接查 Map；缺失编号交给共同的批量查询入口 |
| 同一批界面更新出现多个新编号 | 去重后一次 HTTP 请求，后端一次 `IN (...)` 查询 |
| 聊天、子助手结果和 Markdown 文件预览 | 共用来源 Map 和查询入口 |
| 页面重新获得焦点、网络恢复或重新进入会话 | 刷新来源，恢复失败读取并更新已有来源信息 |

全量预取期间先收集缺失编号，待结果合并后再确定补查集合，避免立即重复请求。流式输出中相近时刻出现的编号可以在短时间窗口集中发送；例如 100 ms 只是可验证的配置建议，不是测量结果或性能保证。不同时间出现的编号可能产生多批请求。

后端先提交来源，再把编号返回模型；读取经过现有会话授权并定位主会话。来源响应只包含编号、类型、标题、链接及文档 ID，浮层使用正文 `desc`，完整摘要留给模型回查和内容处理。

前端对相同会话、相同编号的进行中请求去重；全量刷新和批量读取由同一个入口协调，不能让较早开始的全量结果删除或覆盖后来取得的记录。可在会话内串行处理这些读取，继续用会话身份与取消机制隔离旧请求，无需为来源增加业务版本。切换会话后旧响应不能写入新会话缓存。

读取失败显示明确状态，允许重试；数据库确认不存在的编号显示“来源不存在”，不会因每次渲染重复请求。重新加载内容、重新进入会话或用户重试时允许重新查询，避免永久缓存缺失结果。请求失败不得用空来源池代替有效数据。

已缓存来源的标题修改在下一次刷新后显示，不承诺即时广播。页面持续活动期间新引用依靠缺失编号触发读取；即使未收到执行结束事件，已经显示的编号也能独立查询。这是选择该方案时接受的刷新语义。

本轮实读 DARPA fullstack `develop@2cabe1a2`：`frontend/package.json` 已有 `swr: ^2.3.7`。SWR 提供相同 key 的请求去重、重新获得焦点和网络恢复时刷新、可配置的失败重试；这些能力可复用。[请求去重](https://swr.vercel.app/docs/advanced/performance)、[自动刷新](https://swr.vercel.app/docs/revalidation)、[错误处理](https://swr.vercel.app/docs/error-handling)

SWR 不会把不同编号、不同 key 的请求自动变成一条批量请求。引用公共入口仍要汇总缺失编号。类似“调用者按单个 ID 使用、读取层集中批量获取”的机制可参考 [DataLoader](https://github.com/graphql/dataloader)；这里借鉴批量化原则，不要求引入 GraphQL 或额外库。

## 查询成本和取舍

以单个打开的页面为单位，假设初始化成功、暂不计失败重试与主动刷新：

- 初始化一次来源 SELECT。
- 之后每批未缓存编号一次来源 SELECT。
- 已缓存编号无论显示多少次，都不新增来源 SELECT。

例如一次加载的报告中有 30 个引用位置，只用到 6 个来源，初始化已取得这 6 个来源，则全部引用都从 Map 解析。随后同一批出现 3 个新编号，新增一次 HTTP 请求和一次批量 SELECT。若这 3 个编号相隔数秒出现，则可能是三批，不能声称永远只查一次。上述只计算来源查询，不包含已有权限校验和会话查询。

前一轮 SSE 方案同样不是零 SELECT：每次连接初始化一次、每批来源通知一次、每个新的结束事件一次。HTTP 方案多了缺失来源的请求往返，省去了逐批来源通知及其分发、游标和专门的结束刷新；两者谁的总延迟更低需要实测。

进入会话一次读取完整轻量来源符合现有“小样本只有少量来源、正文可能复用较早编号”的证据。它的传输和内存成本随全会话来源数增长。已有 10 条 SQLite 样本裁剪字段后约 2.1 KB 的测量只说明摘要会显著增加体积，不能证明所有真实长会话都适合全量加载；样本和测量边界见[性能记录](/semantic/entities/projects/darpa/agent/benchmarking.md#按编号查询的性能与前端缓存)。

随消息或文件响应附带来源也有 Dify 等实现依据。但 DARPA 同时有历史分页、当前流式正文、子助手和可修改的 Markdown 文件，公共来源查询入口能覆盖这些消费者。基于已知数据规模，建议使用全量预取和按需批量补查，不新增来源 SSE 通知或固定间隔轮询。

## 历史候选的待验证事项

研究回答了“必须 SSE 吗”和“其他实现如何处理引用”。以下是当时为候选方向提出、尚未执行的验证安排，当前不作为任务待办：

1. 将原设计中的来源 SSE、EventProjector 通知及结束刷新安排替换为 HTTP 接口、缓存和批量查询流程；保留已明确的存储、短标签、校验、导出和迁移要求。
2. 统计真实会话的来源数量和轻量响应体积，验证全量初始化耗时；记录新增编号的批次数、额外往返和查询成本。
3. 覆盖网络中断、旧会话响应迟到、初始化期间出现新引用、并发刷新、缺失编号和表格/文件共用缓存。

本报告提供调研结论与推荐方向，不沿用此前 SSE 设计的独立审阅结论，也不声称 HTTP 实现已经通过评审或测试。
