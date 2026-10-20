---
type: Note
title: "DARPA 会话引用来源实现设计"
description: "PostgreSQL 来源与短标签的设计记录；传输部分待按 HTTP 调研结论修订，原 SSE 方案保留供查阅"
status: draft
generated:
  by: process:codex
sources:
  - resource: conversation://codex/01a1582e-fb5d-7c01-971f-f1e5c80dda24
    author: human:tang-shaokun
  - resource: git://darpa_backend/48bf2aa3/app/modules/agent/
    author: process:codex
  - resource: git://darpa_fullstack/152bd6c5/frontend/
    author: process:codex
---

# DARPA 会话引用来源实现设计

2026-10-20，当前状态：传输部分待修订。用户进一步询问 SSE 是否必要并要求调研；[调研结论](../../../research/agent-citation-delivery/调研报告.md)建议使用普通 HTTP 全量初始化和缺失编号批量查询。下文保留此前通过独立审阅的 SSE 候选方案，暂不作为当前实施定稿；存储、短标签、校验、导出和历史迁移要求仍供后续设计复用。

目标仓库位于 `fayu-dev-tsk:/home/tsk/projects/darpa_fullstack`，后端是其中的独立仓库 `darpa_backend`。本篇原方案的核查基线为 fullstack `develop@152bd6c5`、backend `develop@48bf2aa3`；前端主工作区已有 `.vscode/settings.json` 修改，本设计不涉及该文件。产品代码与数据库尚未按本文修改，真实迁移盘点和功能测试尚未执行。

正文保留 `<citation index="17" desc="引用内容的简要说明" />`。PostgreSQL 保存主会话共用的来源记录，前端通过当前会话的 SSE 连接取得来源池，聊天、子助手结果与 Markdown 文件预览共同使用。前端识别标签后直接按编号查表；文件校验只报告问题，DOCX/PDF 导出按来源表生成脚注。

## 来源记录与登记

表结构及唯一约束见[会话来源表建议](benchmarking.md#会话来源表建议)。每个编号在主会话内对应一个来源；来源身份和编号保持稳定，标题与摘要可以更新。`desc` 保留在正文每次引用的位置。展示记录仅返回 `index`、`source_type`、`document_id`、`url` 和 `title`，浮层说明使用该标签的 `desc`。完整 `summary` 供模型回查和内容处理使用。

扩展 `harness/persistence.py:RuntimePersistence`，提供批量登记和批量读取来源的操作，由 `sessions/runtime_persistence.py:AgentSessionPersistence` 实现。`bootstrap.py` 继续按已有方式注入，Harness 不导入 Sessions。新增 ORM 和仓储归属 `sessions/models/`、`sessions/repositories/`，复用项目异步 SQLAlchemy 与事务装饰器。

一次登记按下列顺序执行：

1. 知识或网页工具完成现有授权和内容获取，构造本批来源。
2. 从可信运行配置取得当前 `thread_id`，由 Sessions 解析到主会话。仓储在同一个短事务中锁定主会话记录、按身份去重、分配新编号并保存来源；不能在另一个已经结束的事务中取得行锁。同批重复来源复用一个编号。空标题、空摘要保留已有非空值；知识来源 URL 可以随有效文档入口更新，网页身份沿用现有 `normalize_url` 规则。
3. 事务提交后返回本批已登记记录。重试同一文档或规范化 URL 继续复用原编号，整个来源保留期内不重新使用编号。
4. 工具通过已有 `adispatch_custom_event` 通道发送本批编号，EventProjector 将其转换为公开的 `citation_sources_changed` 事件。该事件只包含去重后的 `indices`，使用已有 thread、turn、revision 信息进入会话事件流。
5. 工具向模型返回已提交的编号。通知覆盖本批所有复用和新增编号，不另行维护“哪些字段变化”的检测状态。

登记接入位置为 `tools/knowledge_context.py:add_document_citations`、`tools/search_impl.py` 和 `tools/persona_references.py:collect_reference_sources`。五个知识工具继续共用知识登记函数；`persona_read_reference`、`persona_search_reference` 经人物资料辅助函数登记公开 URL，来源类型沿用 `web`。

事件经过 `presentation/event_projector.py`，再复用 Dispatcher 和 Redis store 已有的公开事件分发。来源记录在通知之前已经提交，Dispatcher 无需新增来源持久化分支，也不另建来源事件表或 Redis 来源快照。

## 来源池的唯一更新入口

`sessions/service.py:subscribe_session_events` 负责将来源记录交付给浏览器。它已有根据根会话订阅 Redis 的能力，并在发送 `context_usage` 时重新读取数据库当前值；来源通知采用相同方式。

新增一个 SSE 消息 `citation_sources`，结构如下：

```json
{
  "root_thread_id": "主会话 ID",
  "mode": "replace",
  "sources": [
    {
      "index": 17,
      "source_type": "kb",
      "document_id": "文档 ID",
      "url": "文档入口",
      "title": "来源标题"
    }
  ]
}
```

`replace` 表示替换整个来源池，`merge` 表示按编号覆盖本批记录。这是会话来源消息，前端在主子助手事件分流之前处理；它不作为聊天 Cell 保存。公开通知与此 SSE 消息的类型均在 `harness/presentation/` 定义，前端在 `lib/agent/types.ts` 表达对应结构。

### 打开会话与重新连接

1. 完成现有会话权限校验并解析 `root_thread_id`。
2. 取得当前 Redis 会话游标 `C`。初次连接复用 `session_snapshot` 取得的游标；有客户端 cursor 的重连也读取当前游标，作为本次来源初始化的边界。
3. 按现有流程准备消息快照，然后一次查询该主会话全部轻量来源记录。按 `citation_index` 排序，不携带完整摘要。
4. 发送 `citation_sources(mode=replace)`，然后发送已有消息快照或续播消息。来源初始化消息不携带消息游标，不得提前把客户端 cursor 推进到 `C`。
5. 消息依旧从原位置恢复。来源通知中，位置不晚于 `C` 的记录已由初始化查询覆盖，直接跳过；晚于 `C` 的记录按下一节处理。原 `session_snapshot.events` 排除来源通知，它们不参与历史 Turn 的 revision 筛选。

读取游标在前、读取来源在后，保证初始化期间发生的登记可以由后续事件覆盖。已有 SSE cursor 仅承担事件续播与本次初始化边界，来源表不保存额外版本字段。

### 运行期间

订阅循环遇到 `citation_sources_changed`，以当前连接的主会话和事件中的一组编号，一次查询 PostgreSQL 当前已提交的记录，再发送 `citation_sources(mode=merge)`。该消息沿用对应 Redis entry ID。

订阅循环按顺序等待这些查询和发送，不并行读取同一来源池。即使主子助手的通知先后顺序与数据库提交顺序不同，或者旧通知在重连后恢复，每次读取的都是主库当前值。前端不消费写入者先前保存的标题或摘要副本。

当前 Dispatcher 会在 PostgreSQL 已保存后记录 Redis 分发失败，实时通知可能缺失。因此，对本次边界 `C` 之后的每个 `stream_end`，订阅端先批量读取整个来源池并发送不带 SSE ID 的 `replace`，再让原结束事件携带自己的 Redis entry ID 发送。初始化和结束前刷新均不推进消息游标，订阅返回类型允许 ID 为空；增量来源消息才使用其来源通知的 ID。前端收到真正的结束事件后才能推进该位置，保证在刷新与结束之间断线时仍可续传结束事件。

结束刷新在结束事件成功送达时修复遗漏的来源通知；若两者均未进入 Redis，后续重连或重新进入会话读取当前来源池。结束事件原有的 completed、failed、cancelled、waiting_for_input 语义保持不变。

来源读取失败时，不发送空池替代成功结果，不推进尚未交付的来源或结束事件游标；结束本次订阅，交给现有前端重连流程重试。来源写入已经提交但通知失败时，记录仍保留在 PostgreSQL，后续初始化或结束刷新可以恢复。数据库写入失败时，工具不返回成功编号。

## 前端状态和引用渲染

`use-agent-chat.ts` 保存一份来源 Map，并通过会话组件 Context 提供给 `WorkspaceMarkdown`。已有 `streamGeneration`、AbortController 和会话选择检查继续隔离旧连接；清理会话时清理来源池。只有当前有效 SSE 连接的 `citation_sources` 消息可以修改该 Map。

历史分页与 `getWorkspaceFile` 继续读取各自内容，不更新来源池。当前消费者 `message-list.tsx`、`subagent-panel.tsx` 和 `workspace-panel.tsx` 都通过 `WorkspaceMarkdown` 展示 Markdown，因此在共同的会话组件范围提供一次来源 Context 即可。文件预览接口不另查来源，也不将较早的 HTTP 数据合并进 Map。

`lib/agent/citations.ts` 在 Markdown AST 中定位引用，使用 `parse5` tokenizer 识别 citation 标签的边界、属性和自闭合标记，依据原文位置只将每个完整标签转换为来源链接或状态节点，保留标签后的正文及代码示例。`parse5` 声明为直接依赖，沿用锁文件中的现有版本；其余内容继续使用原有 Markdown 和数学公式处理。引用识别不通过对全文开启 `allowHtml` 实现，以保留自闭合 citation 的边界。

来源信息按短标签的 `index` 查询，`desc` 保留为这一次引用的说明。来源已加载时显示当前可点击的 `[编号]`；来源尚未到达或编号不存在时保留不可点击的编号及明确状态，不静默删除事实旁的引用。流式未闭合标签继续作为未完成标记处理，闭合后参与渲染。知识来源按既有文档入口跳转，网页继续执行现有 URL 协议检查。

来源池按当前订阅解析出的主会话保存，主子助手共用同一编号范围。刷新页面重新初始化。`update_time` 仍是普通记录时间，不参与前端合并。浏览器只维护会话内存状态。

## 消息、校验和导出

`presentation/event_projector.py` 移除 `CitationHydrationStream` 与完成消息的字段补全调用，公开消息和历史持久化保存模型原有短标签。来源记录通过上述独立数据消息传递，正文不承载 URL、标题或文档身份字段。

`verify_citations(file_path)` 读取 Markdown、检查标签格式、收集不同编号并一次批量确认来源存在，返回无效标签和缺失编号的位置。删除写回文件的行为及相应“补全成功”返回说明。验证不评价来源是否支持论断，且不改变文件任何字节。

模型的 `get_search_results` 改为从注入的来源仓储回查，输出核心来源信息与摘要。需要脚注的导出，在具备会话身份的调用层批量读取不同编号，把来源映射传给现有 `formal_export.py` 和 `app/core/document/citation_footnotes.py` 转换链。三个调用入口分别为 `sessions/export_api.py` 的消息导出、`sessions/workspace/service.py` 的单文件导出和整包导出；整包中的每份 Markdown 都应用同一规则，可以汇总编号后一次查询并共用结果。

`include_footnotes=false` 保持现有无脚注行为，不查询来源，也不因缺失编号拒绝导出；原文件和 Markdown 下载保持原文。需要脚注时，标签格式错误或来源编号缺失均返回明确错误，脚注使用来源标题、链接和本次 `desc`，按出现次序编号。通用文档模块只消费来源映射，不访问 Sessions；中间转换结果不写回源 Markdown。

已有历史消息与文件中包含额外字段的 citation 仍按其中的 `index` 解析，展示与导出使用来源表记录。迁移保持原编号，历史正文不需要批量改写。共享 Prompt 在原位置用动机、示例和字段说明表达引用规则，展示形式以已实现的可点击引用为准；校验说明只描述检查行为。同时修改 `applications/persona/assistants/main/prompts/zh.md`、`harness/assistants/builtin/reviewer/prompts/zh.md` 和 `synthesizer/prompts/zh.md` 中的补全或直接丢弃标签要求，以及对应工具描述与结果投影。每条规则在原语义位置改写。

## 改动位置与实施顺序

| 顺序 | 现有入口 | 本次修改 |
| --- | --- | --- |
| 1 | Sessions models、repositories、Alembic | 新增来源表及批量读写，按主会话隔离和分配编号 |
| 2 | `harness/persistence.py`、`sessions/runtime_persistence.py`、知识、搜索和人物资料三处登记入口 | 将登记与回查接入 PostgreSQL，提交后发送来源通知 |
| 3 | `presentation/events.py`、`event_projector.py`、Sessions 订阅服务 | 复用事件分发，接通来源通知、初始化、按批读取、结束刷新和重连 |
| 4 | `lib/agent/api.ts`、`use-agent-chat.ts`、会话组件、`citations.ts` | 解析来源 SSE，共享 Map，按短标签渲染 |
| 5 | 消息处理、`verify_citations`、`get_search_results`、导出调用层与脚注转换 | 删除字段补全，统一读取来源表，保持源文件不变 |
| 6 | 共享及直接受影响角色 Prompt、旧账本导入与真实链路验证 | 更新规则文本，保留历史编号，验证主子协作及导出 |

历史迁移在维护窗口停止来源写入，枚举 PostgreSQL 主会话及其已有 workspace，读取 SQLite 中原有编号和来源记录，并按主会话事务导入。迁移与新登记使用相同的 `normalize_url` 规则，覆盖网页、人物资料和知识库来源。重复运行要求相同编号对应相同来源；发现冲突或已有引用缺失账本时停止切换并列出具体会话，不能通过重新编号修复。

盘点同时读取负责分配编号的 SQLite 表的 `sqlite_sequence.seq`。现有 `test_knowledge_citation_ledger.py` 覆盖历史已分配编号高于现存最大编号的情况；仅导入现存记录再执行 `MAX+1` 会重复使用历史编号。若实际账本存在这种差额，当前迁移禁止切换，先根据具体数据完成编号保留方案和验证；不能将“现存最大编号”等同于“历史最高编号”。此项是实施前必须完成的数据盘点，当前尚未执行。

核验历史编号、主子会话及各类来源后，统一启用新的前后端；正式运行只写 PostgreSQL。旧 SQLite 保留为迁移证据，停止运行时读写。

本轮只交付设计。实际实施必须完成旧账本可用性盘点、导入验证与消费者同步修改后才切换开发服务，不把新表创建成功当成迁移完成。

## 查询成本与验收

数据库查询按来源批次发生：每次打开或重连一次全池查询，每批来源通知一次 `IN (...)` 查询，每个新结束事件一次全池查询。渲染标签、翻历史页和会话内文件预览不新增来源查询。每个活跃订阅连接分别承担上述读取；完整摘要不进入这条链路。

若会话有 6 个来源、正文引用 30 次，初始化读取 6 条，30 次引用全部查前端 Map。一轮工具一次登记 10 个来源，实时显示增加一次批量 SELECT，执行结束另有一次全池读取。此前测量只证明十条样本裁剪字段后体积较小，未证明 PostgreSQL 或长会话的端到端延迟。

实现验收使用真实 PostgreSQL、Redis、SQLite 迁移样本和正式渲染、导出路径：

- 主子助手并发登记同一文档或网页，编号一致，跨主会话无法混读；人物资料与搜索混合使用统一编号，重复登记的空值不覆盖已有非空信息。
- 模型直接引用较早编号、没有再次调用搜索工具时，聊天与文件仍能定位来源。
- 先取得初始化游标，再发生来源提交和通知时，前端最终包含新来源；有 cursor 的重连和 cursor 过期重建均成立。
- 来源更新的通知乱序或重复时，顺序读取主库得到当前值；通知遗漏但结束事件送达时通过结束刷新恢复，两者均遗漏时通过重新连接恢复；旧连接和迟到的文件 HTTP 响应不能修改当前来源池。
- 在结束前来源刷新与 `stream_end` 之间断线，恢复后仍能收到结束事件。
- 格式错误、缺失编号、数据库读取失败均保留可观察的错误；合法 citation 在表格、列表、正文和子助手结果中可点击。覆盖引用前后连续正文、相邻引用、属性中的引号及 `>`、代码示例和未闭合流式标签，确认只转换完整标记，其他内容保持原义。
- 校验前后源 Markdown 字节一致；消息、单文件和整包 DOCX/PDF 脚注按出现次序正确生成，历史长标签仍可解析；`include_footnotes=false` 与原文下载保持已有行为。
- 迁移检查原编号、来源身份和 SQLite 历史最高编号；差额、缺失账本与冲突都会阻止切换。
- 对现有来源通知批次和真实长会话记录 SELECT 次数、展示响应大小与初始化耗时；测试结果另行记录，不以此设计预期充当已通过结果。

独立审阅针对 LifeKernel `ae2b6ee` 及其 2026-10-20 修订稿。初审为“需修改”；补齐人物资料登记、结束刷新游标规则、全部导出分支和角色 Prompt，并明确历史编号盘点及通知恢复边界后，第一次复审确认这些修改。最后按 Markdown AST 与 `parse5` tokenizer 明确自闭合标签处理，原审阅者对该段及对应验收项复核通过。本结论针对设计，不代表产品测试或迁移验证通过。
