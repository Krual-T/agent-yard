---
type: Note
title: 白山撰写界面的组件与 API 映射
description: 箴研问答组件、阶段与运行API、标题旁产出入口、成稿批注和对话改稿映射
tags: [datgs, baishan, writing, ui, api]
status: draft
generated:
  by: agent:jarvis
sources:
  - resource: conversation://codex/01a1c48a-6140-7db3-ba71-5fb38c3b974b
    author: human:tang-shaokun
    title: 2026-11-10本人要求首条消息后出现时间轴、复用问答组件并梳理各阶段API
  - resource: git://datgs-frontend/ccabdb2ec9e186519ee78997c559723b71a419e9
    title: 当前开发服务源码；写作容器、会话订阅与问答展示
  - resource: git://datgs-frontend/60a8d1b746fed49a331e7550ae90628c2d6fc710
    title: 2026-11-11 develop 隔离基线；箴研原生消息、工具行、澄清与展示适配合同
  - resource: git://datgs-backend/e24667e68610eeb76c0b249fdb12225f86f4dae9
    title: 写作阶段、确认、工作区、会话和正文合同
---

# 白山撰写界面的组件与 API 映射

本方案沿用[界面设计中的用户要求](/semantic/entities/projects/datgs/writing-ui-design.md)：首条消息发送后，一次展示顶部“写作意图 → 研究方案 → 启动撰写”；确认时中央呈现待确认文本，自动执行时呈现对应 Agent 的公开消息与工具过程，成稿后呈现正文。本文说明正式接入方式；配套 HTML 使用演示数据，不连接业务服务。

业务 API 核查日期为 2026-11-10，展示组件于 2026-11-11 按本人反馈重新核查。前端仓库位于 `fayu-dev-tsk:/home/tsk/projects/datgs/datgs-frontend`，核查提交 `ccabdb2ec`；当前原型从最新 `origin/develop` 的 `60a8d1b746` 创建隔离工作树构建，复用箴研 `/chat/agent_chat` 展示层。后端位于同主机的 `datgs-backend`，提交 `e24667e686`。源码入口和关键证据见文末。

## 1. 一个中央区域，三种展示方式

| 用户所处情境 | 中央显示 | 顶部节点与操作 |
| --- | --- | --- |
| 还没发送 | 写作输入框、简短引导 | 隐藏时间轴 |
| 首条消息已发、正在澄清 | 用户消息、助手消息、必要的澄清表单 | 三节点同时出现；“写作意图”显示“沟通中” |
| 意图或方案等待确认 | 本次待确认的完整文本、调整意见入口、确认按钮 | 对应节点显示“待确认”；确认后自动继续 |
| 自动调研、组织方案、综合证据、撰写 | 当前 Agent 的公开消息、工具活动、可展开结果；完成记录折叠 | 内部阶段在连接线及第三节点上体现，不增加用户待办 |
| 已交付 | 默认正式正文；选区批注、底部改稿输入；也可切换到只读写作资料 | 收起时间轴；标题旁图标打开各阶段产物；左栏只留目录，保留改稿状态 |

第一段连接线容纳 `macro_research` 和方案生成；第二段连接线容纳 `deep_research`、`evidence_assessment`、`writing_blueprint`。第三节点从 `article_writing` 起运行，后端自动整理期间仍保持进行中。`article_review` 保留在业务状态机中，界面归入全文整理，不设置审验节点、审验结果页或用户确认。

时间轴出现条件使用当前乐观用户消息或已接受的首轮 Turn；刷新恢复时检查已有用户消息或 status 中非空 `turn_id`。仅创建 task 的部分成功状态不足以触发“已发送”。首发失败保留输入和发送错误，允许原请求重试；不将后续节点标为已完成。不要用浏览器播放秒数、工具次数或模型估计生成业务完成百分比；连接线使用进行中动效和阶段名称。

## 2. 各阶段的数据来源

下文 API 均为后端相对路径。开发网页前缀为 `/api`，生产使用已有 `hostname/getApiBase` 配置；不要硬编码 `/api/v1`。通用会话、Workspace 与写作接口继续通过现有 service，保留鉴权、platform 和错误解析。

为缩短表格，定义三个读取入口：

- **任务快照**：`GET /write/tasks/{task_id}`。
- **会话过程**：`GET /agent-sessions/threads/{thread_id}/turns` + `/status`；主线程增量为 `GET /agent-sessions/threads/{thread_id}/turns/{turn_id}/revisions/{revision}/events`。
- **阶段文档**：`GET /agent-sessions/threads/{主thread_id}/workspace/files/{file_id}`，按 `truncated/next_offset` 读完。所有阶段文档归属写作主线程，过程可以归属子线程。

| 后端阶段 / 等待条件 | 中央内容与组件 | 显示来源 |
| --- | --- | --- |
| `writing_intent`，尚未出现确认门 | `ChatMessageList` 问答消息 + `ZyClarificationCard`，提问时保留单选、多选及自定义回答 | 主线程公开 Cell；`ask_user_question` 的 input.questions；运行态来自 status/SSE |
| `writing_intent` + G1 | `WriteIntentConfirmation` + 确认动作 | 阶段文档 `writing_intent`，完整 JSON；有效 `write_complete_stage` Cell 的 `confirmation_kind=writing_intent` |
| `macro_research` | 宏观调研 Agent 的消息、工具和来源 | 阶段子线程会话；Agent 职责 `write/macro_researcher`；完成文档 `macro_research` 可按需查看 |
| `research_plan`，生成中 | 方案 Agent 的消息与工具 | `write/planner` 对应子线程 |
| `research_plan` + G2 | `WriteWorkspaceDocument` 的研究方案阅读 + 确认动作 | 阶段文档 `research_plan`，Markdown；有效 Cell 的 `confirmation_kind=research_plan` |
| `deep_research` | 总控主视图；从委派记录进入子智能体，返回入口回到总控；各自的消息与工具 | `write/deep_researcher` 子线程，以及其 `write/research_specialist` 后代；由 spawn Cell 的 `child_thread_id` 递归定位 |
| `evidence_assessment` | 综合证据 Agent 过程，必要时进入数据分析子任务 | `write/evidence_assessor`、`write/data_analyst`；完成文档的 file_id 是 **`evidence_synthesis`** |
| `writing_blueprint` | 蓝图 Agent 过程 | `write/writing_blueprint` 子线程；完成文档 `writing_blueprint` |
| `article_writing` | 写作 Agent 过程；有初稿时提供只读预览 | `write/writer` 子线程；快照 `article` / 阶段文档 `article` |
| `article_review` | 全文整理过程，保持第三节点进行中 | `write/reviewer`，可能调用 `write/revision_reviser`；正文可继续变化，已有 article 不代表交付完成 |
| `feedback_revision`，默认在当前 Turn completed 后回到正文；失败/取消仍可阅读 Head 和待决候选 | `WriteArticleWorkspace`、批注与修订候选 | 快照 `article.content`、`head_checkpoint_id`、`article.annotations`、`article.revision_batches` |
| `feedback_revision` + 用户发起修改后运行 | 保持正式正文可读，右侧显示改稿对话与修订 Agent 过程；正文旁显示运行或待处理状态，候选就绪后展开对照 | `write/revision_reviser` 子线程；快照 revision_batches 中的 candidate；逐项决定完成后重新读快照 |

真实 Agent 名称、描述和调用关系取实际 Cell / 调用树；表中的职责 ID 用于定位已有实现。同阶段可反复调用同类 Agent，不缓存“一个阶段永久对应一个 child id”。尤其深度调研总控主要负责委派，实际搜索、阅读从对应委派记录进入研究专家查看。总控与后代不并列成同级胶囊；沿现有父子调用关系导航，保留选中子线程与展开状态。

公开 Workspace 只有七类逻辑文档：`writing_intent`、`macro_research`、`research_plan`、`evidence_synthesis`、`writing_blueprint`、`article_review`、`article`。本界面不提供 `article_review` 页签。深度调研内部目录不在公开文件树中，过程展示使用子线程及公开工具结果；不伪造可访问的内部文件链接。

## 3. 组件怎样复用

本方案复用**箴研 `/chat/agent_chat` 当前的 Chat 展示链路**。此前原型误选同仓库 `/ai4ss` 的 `Conversation/MessageList`；2026-11-11 本人指出后已更正。`ChatMessageList` 内部调用 `ChatMessage`，工具过程使用 `AgentToolCallRow`，箴研澄清使用 `ZyClarificationCard`；原型直接编译这些源文件及原生 LESS。完整 `ChatContainer` 自带订阅、输入和任务侧栏，写作容器继续拥有自己的生命周期，仅复用内部展示组件。

| 现有对象 | 处理方式 | 具体接法 |
| --- | --- | --- |
| `WriteContainer`、`adapters/stageMatrix.ts`、阶段/子项投影 | 扩展现有 | 保留阶段判断、数据所有权和命令；中央根据澄清、有效确认、执行、交付选择内容 |
| `useWriteConversation` | 直接复用 | 主线程唯一 Cell/SSE 来源；同一状态供时间轴、确认门和中央过程消费 |
| `useWriteSubagentThreads`、`collectWriteThreadIds`、`projectWriteStageSubItems` | 直接复用 | 常驻阶段直属线程；后代从已加载父线程的 spawn Cell 发现，选中后进入同一 map 读取；不递归全量轮询 |
| `ChatMessageList`、`ChatMessage` | 展示复用 | 用现有 `projectPublicCellsToMessages(state, threadId)` 投影消息；提供当前会话、流状态、消息 refs 与 resume 回调。嵌入时保留原生 `chat-content` 样式作用域，使用页面滚动 |
| `AgentToolCallRow`、`ChatPresentationAdapter.message.onOpenTool` | 复用工具展示与已有回调 | 依据当前 segment 的真实 Cell/线程定位，子 Agent 切换中央视图，来源与文件进入对应读取入口；关闭重复的任务文件入口 |
| `ZyClarificationCard` / `useUnifiedChatSegmentsRenderer` | 复用现有澄清 | 保留单选、多选、自定义及现有 resume handler；普通单选可直接提交，自定义回答使用输入和确认。容器提交锁定至业务状态同步 |
| `WriteIntentConfirmation`、`WriteWorkspaceDocument`、`WriteGateDock` | 复用业务组件，调整位置 | 文本居中；动作靠近文本。确认按钮等待当前文档读取成功；修改意见交 Agent 重新生成 |
| `WriteArticleWorkspace` | 复用正文、选区锚定、高亮、边注定位、引用和候选对照 | 阅读 + 按需批注侧栏；改稿对话使用同一 `ChatMessageList`，复用现有 WriteComposer 发送路径。历史版本列表、恢复确认和手动保存尚需前端接入；API 已存在 |
| `WriteExecutionPanel` | 替换外壳 | 复用已有阶段选择和数据投影，不保留常驻任务视窗及另一套工具行 |

### 现有 v1 数据与 Chat 展示的衔接

当前写作线程默认 `presentation_version=v1`。保留现有 runtime、主线程订阅和子线程 map；本次无需迁移协议或引入新会话 store。正式实现复用 `Chat/runtime/publicCells.ts` 的 `projectPublicCellsToMessages` 与 `publicToolCellToSegment`，离线原型只提供展示 fixture：

- 消息保留用户/助手身份、正文、segments、附件及 Turn 地址。工具 segment 的 `cell_id`、`agent_session_thread_id`、`turn_id`、`revision` 是现有 renderer 回答澄清时的来源；不能只传显示文本或自行改名。原型已对齐这些字段。
- 原生工具行依据输入、输出、status 展示动作和运行状态。`spawn_agent` 的 `child_thread_id` 指向后代，`input.agent_display_name/description` 提供名称与任务；正式接入使用选中子线程的真实状态和公开记录，不能用演示时间代替。
- 旧搜索结果中的 `query_list`、`output.results` 保留。工具详情继续用当前线程与 Cell 的 `GET /agent-sessions/threads/{thread_id}/cells/{cell_id}/details?offset=0&limit=20`、`getToolDetailsPage` 及已有分页合同。点击进入中央来源查看，不重复订阅另一套会话。
- 文件工具只有 `file_path` 时，先解析公开 Workspace tree 的真实 id 才能打开；写作公共产物使用固定逻辑 id。内部不可访问文件只展示动作，不伪造链接。
- `write_complete_stage` 继续由写作 gate 识别，保留 `confirmation_kind/artifact_path`；实际确认必须经过第4节的文档 ready 和当前地址判断。
- `isConversationStreaming`、HomeContext 当前线程与工具 segment 状态共同影响原生过程展示。终态需同步这些来源；历史未知状态保持未知。暂停和失败恢复由写作容器调用对应命令。

## 4. 发消息、澄清和确认的实际请求

### 首发顺序与部分成功

沿用 `WriteContainer.submit`：上传附件并等待解析 → `POST /write/tasks` → `PATCH /agent-sessions/threads/{thread_id}` → `POST /agent-sessions/turns`。三步不是一个事务；前端已有 createProgressRef 保存已完成步骤，失败后复用 create_idempotency_key 与 msg_id 从断点重试。

1. 创建：`{genre,title,create_idempotency_key}`，返回 task_id/thread_id，初始 stage=writing_intent。
2. 配置：`{config:{assistant_id:'write',genre,kb_list,qt_list,use_search}}`。config 整体替换，必须保留 assistant_id；现有任务继续使用其配置版本，不通过 UI 改版悄悄升级 presentation_version。
3. 首轮：`{thread_id,content,msg_id,attachment_ids?,upload_session_id?}`，202 返回 `{thread_id,turn_id,revision,state:'pending'}`。这表示受理；后续消息和实际状态由订阅恢复。

### 所有确认复用 resume

路径为 `POST /agent-sessions/threads/{thread_id}/turns/{turn_id}/resume`。

| 用户动作 | 请求 body | 受理后的展示 |
| --- | --- | --- |
| 回答澄清 | `{cell_id,questions:[{question,header,options:[{label,description,selected}],multi_select}]}` | 锁定当前问题，继续主 Agent 的消息过程 |
| 确认意图 / 方案 | `{cell_id,response:{decision:'confirm'}}` | 锁定按钮，重新同步；G1 后宏观调研，G2 后深度调研 |
| 提交调整意见 | `{cell_id,response:{decision:'request_revision',feedback}}` | 中央回到当前 Agent 处理过程；新文档和新有效 gate 就绪后再次确认 |

feedback 必须非空且不超过 8000 字符；confirm 不带 feedback。不要用新 Turn 回答等待中的 gate。公开 gate input 只有 `confirmation_kind` 和展示 `artifact_path`，后者通常已去扩展名；文档读取以 confirmation_kind 映射逻辑 file_id，不将其作为 URL 路径。

启用确认需要同时满足：主线程已加载；status 为 waiting_for_input；Cell 属于当前 Turn/revision、未失效，tool_name=write_complete_stage；业务阶段与 confirmation_kind 一致；待确认全文加载成功且未截断；无提交请求正在处理。现有 G1 只检查 intent 非空，新 gate 到来时可能仍持有旧意图；G2 还没有文档 ready 回传。两者均需把 ready 绑定到当前 thread、Turn/revision、gate Cell 和 file_id；身份变化立即清空 ready，只有该次完整读取成功后才能确认。请求过程中身份变化时取消旧读取，拒绝展示旧结果。

202 受理后仍保持当前 Cell 锁定，直到同步到新的有效状态。失败、网络中断或确认冲突时读取 status、历史和快照；后端以内部 receipt/hash/version 检查过期确认，前端不编造这些私有字段。不存在额外“启动撰写”确认 API。

## 5. 过程更新与恢复

继续使用既有订阅：主线程先完整分页读取 `/turns` 与 `/status`，在 pending/running 时按当前三段地址订阅 revision events；接收 `cell_delta`、`cell_state`、`stream_end`，用已有 reducer 合并。该 history 默认每页 3 个 Turn，最大 10；不能只读第一页就判定确认或丢掉早期调用。

`useWriteConversation` 已在非运行时每 5 秒检查状态；`useWriteSubagentThreads` 对阶段直属线程及选中的后代每 4 秒读取完整 history 和 status，终态且完整历史读取成功后停止。当前写作子 Agent 以已持久化消息和工具记录更新，不承诺逐 token 动画。中央切换 Agent 复用该 map，不再启动 `SubagentPanel` 内另一套请求。

运行中保留容器现有 task snapshot 刷新；关键 write_complete_stage 事件、resume 受理、stream_end 后主动刷新。task 的 `current_stage/state_version` 表示业务进展；status 的 `state/turn_id/revision` 表示运行进展，两者分别保留。标题取 status.name。

`execution-tree` 可用于恢复完整调用关系，`agents` 可读取 Agent 当前状态；已有 hooks 和 Cell 足够的路径不额外循环请求整棵树。历史公开 Cell 没有可靠 writing_stage 字段，同一修订 Agent 还能跨阶段调用。因此历史查看按真实调用关系展示，不声称精确复原每个旧 Cell 的业务阶段；本需求无需新增历史阶段事件接口。

| 情况 | 保留的界面 / 恢复方式 |
| --- | --- |
| SSE 断开 | 保留已读内容和当前阶段，提示连接中断；重新同步 history/status，不将断线当成暂停 |
| 410 stream_expired / 409 revision_conflict | 丢弃旧订阅地址，重新读取当前 history/status 后接续；503 stream_recovering 遵循 Retry-After |
| 产物未产生 / 读取失败 | 404 显示等待产出或重试；403 显示不可访问；加载失败不启用确认。现有 workspace wrapper 将非 2xx 都收成 null，正式接入需在该 wrapper 保留错误类型 |
| 暂停 | `POST .../turns/{turn_id}/revisions/{revision}/pause`；先显示 pausing，真实 paused 后才启用继续 |
| 继续暂停 | `POST .../turns/{turn_id}/continue`，带当前 expected_revision；继续同一轮 |
| 取消 / 失败后恢复 | 复用 `writeRecoveryMode(snapshot)` 和 `retryFailedTurn`：中间阶段通过 retryWriteStage 新建 Turn；反馈修订阶段有 candidate 时进入逐项决定；有开放批注时先刷新快照，再调用 annotation-revisions；其余保留正文并允许重提修改要求。受理后锁定到状态同步；paused 继续同一 Turn |

此处省略号统一代表 `/agent-sessions/threads/{thread_id}`。完整会话级 `/threads/{thread_id}/events` 也存在，但本次复用现有 revision 流即可，无需同时再订阅一份。

## 6. 成稿与修改的接口

正文以任务快照的 Head 和 `article.content` 为准，有 Head 即可只读预览。正文撰写和自动整理期间，中央默认展示 Agent 过程，并保留正文入口。成稿后通过对话改整篇或按批注改稿，中央保留当前正式正文，右侧显示同一线程的消息与修订 Agent 公开过程。进入 `feedback_revision` 且当前 Turn completed 后自动回到正文；后续 Turn failed/cancelled 仍保留正式正文和已落库候选，按第 5 节恢复。候选一旦存在就保留对照入口，运行结束后可逐项采用或保留，不因 Turn 未 completed 而隐藏。新增修改仍遵循已有候选互斥和版本限制。

| 功能 | API |
| --- | --- |
| 正文 / 批注 / 候选 | `GET /write/tasks/{task_id}` 的 article |
| 历史版本 | `GET /write/tasks/{task_id}/article/checkpoints` |
| 手动保存 | `POST /write/tasks/{task_id}/article/commit`，content、change_summary? |
| 恢复旧版 | `POST /write/tasks/{task_id}/article/checkpoints/{checkpoint_id}/restore`，创建新 Head，保留历史 |
| 添加批注 | `POST /write/tasks/{task_id}/article/checkpoints/{checkpoint_id}/annotations`，anchor + comment |
| 删除开放批注 | `DELETE /write/tasks/{task_id}/article/checkpoints/{checkpoint_id}/annotations/{annotation_id}`，body 带版本令牌与幂等键 |
| 发起批注修订 | `POST /write/tasks/{task_id}/article/annotation-revisions`，返回受理 Turn |
| 自然语言改稿 | `POST /agent-sessions/turns`，原 thread + 新 msg_id + 修改要求 |
| 逐项采用 / 保留 | `POST /write/tasks/{task_id}/article/checkpoints/{checkpoint_id}/revision-batches/{batch_id}/items/{item_id}/decision`，decision=accept 或 keep |
| 现有工作副本下载 | `GET /agent-sessions/threads/{thread_id}/workspace/files/article/download?format=docx&filename=...` |

正文变更继续携带 `expected_state_version`、`expected_head_checkpoint_id`、`idempotency_key`；409 时重新取快照。全部修订项决定后才可能产生新版本；全部 keep 不生成新版本。全文保存或恢复会按后端规则使旧开放批注和候选失效，接入时须明确提示。

成稿页面的展示分工：

| 界面位置 | 现有数据与操作 |
| --- | --- |
| 标题旁产出图标与浮层 | 正文来自任务快照的 Head。其余复用阶段文档读取：写作要求 `writing_intent`、研究方案 `research_plan`、宏观调研报告 `macro_research`、调研报告 `evidence_synthesis`、写作蓝图 `writing_blueprint`；意图 JSON 用现有确认文档展示，其他文档用 Markdown。浮层列出正文和五份产出，标记当前项；点击后在中央只读查看，返回正文恢复阅读位置。各文档标题保留同一图标，左栏只保留正文目录。切换文档不发送 Turn。404/读取失败沿用第5节处理 |
| 正文旁版本与改稿状态 | 版本来自 `head_checkpoint_id` / checkpoints；正在改稿、暂停、失败取当前 Turn status，待处理数量取当前 candidate 的未决定 items；不按消息文字猜测完成 |
| 底部整篇修改输入条 | 走现有 `POST /agent-sessions/turns` 发送路径；发送后展开右侧 ChatMessageList，沿同一主线程与子线程 map 订阅；无需新建写作任务 |
| 右侧改稿对话 / 批注 | 共用一个可关闭区域；批注来源为当前 Head 的 annotations，保留 `open/reviewed/resolved/invalidated` 状态；仅当前开放批注显示有效原文高亮 |
| 修改对照与整体采用 | 同一 candidate 的逐项 decision。整体采用是前端顺序调用现有 accept 命令，每次使用响应中的新 `state_version`；失败/409 停止并同步快照。全部决定后再显示新的 Head，没有新增“整体采用”接口 |

批注继续复用 `WriteArticleWorkspace` 的定位逻辑。anchor 的 start/end 使用 Python code point 位置，并包含 exact/prefix/suffix；正文 Markdown 渲染后的可视选区不能直接用 UTF-16 DOM offset 替代。原型允许新增、删除与定位，没有新增批注回复、编辑或手动解决接口。改稿过程中及已有待决候选时，沿现有互斥条件禁用新修改提交；关闭侧栏仍保留草稿、对话及运行状态。

表中的 Workspace 下载接口读取当前工作副本。该文件在修订运行中或候选待决时可能包含未采用的修改，接口不保证内容等于数据库 Head，也没有历史 checkpoint 选择参数。本轮 HTML 仅演示下载入口，不连接真实下载；正式版本导出的接入依赖另行处理，本轮不改后端。

## 7. 接入验证与边界

本次交付 UI 参考和接入设计，没有部署新写作页面、迁移协议或连接真实 Agent。正式实现需验证这些外部行为：

1. 空白页隐藏三节点，首次发送立刻出现；首发的创建/配置/Turn 分别失败都可恢复且不重复建任务，刷新后恢复正确。
2. 同一 Cell 的澄清/确认不能连点；过期 revision 或其他标签页已确认时重新同步；文档失败/截断时不能确认。
3. 两个 gate 确认后自动继续；深度调研能进入实际方向专家，切换时地址和工具详情来源正确。
4. 子线程终态等待历史补齐后才停止刷新；用户回看旧记录时新事件不会抢滚动位置。
5. 方案修改重新进入生成过程；正文存在但还在自动整理时显示只读预览，达到交付条件才开放修改。
6. pause/continue 与 cancel/新 Turn 恢复分别走正确命令；断流不改变业务阶段。
7. v1 搜索结果、旧文件路径、child_thread_id、附件在共享组件中可见且链接合法；未知字段有文本回退。
8. 候选落库后失败/取消仍能逐项决定，开放批注按正确入口恢复；新的 G1 读取缓慢时旧意图不能放开确认。
9. 成稿后隐藏时间轴仍可打开五类过程产物；回到正文恢复阅读位置，查看资料时改稿状态和会话继续保留。整篇改稿复用原线程，批注与原文互相定位；整体采用中途失败不重复已提交决定。
10. 终态消息与工具状态不让 ChatMessageList 继续显示运行；澄清 202 后尚未同步时仍锁定。核对修订候选期间 Workspace 下载内容，防止把工作副本当成正式版本。

### 源码定位

前端路径相对于 `datgs-frontend`：

- `src/components/write/WriteContainer.tsx`：submit、respondToStageGate、renderBlock、gateArtifactReady、composerDock。
- `src/components/write/useWriteConversation.ts`、`useWriteSubagentThreads.ts`、`useWriteSubagentThread.ts`：现有流与子线程生命周期。
- `src/components/write/adapters/`：阶段与子项投影；`src/services/writeService.ts`：快照、gate、workspace、正文操作。
- `src/components/agent-chat/Chat/ChatContainer.tsx`：箴研现用问答调用方；`components/ChatMessageList.tsx`、`ChatMessage.tsx`、`ChatMessage/AgentToolCallRow.tsx`、`ChatMessage/components/ZyClarificationCard.tsx`、`presentation.ts`：消息与展示适配合同；`style/index.module.less`：原生样式。
- `src/components/agent-chat/Chat/runtime/publicCells.ts`：公开 Cell 到消息及工具 segment 的现有投影。
- `src/components/agent-chat/Chat/runtime/agentSessionRuntime.helpers.ts`、`src/components/agent-chat/Chat/preDisplayMessage.helpers.ts`：现有会话配置、澄清回答和乐观消息投影。
- `src/services/agentSessionService.ts`、`src/components/agent-chat/runtime/agentSessionEvents.ts`：订阅、history 与 Cell 合并。

后端路径相对于 `datgs-backend`：

- `app/modules/agent/applications/write/stage_service.py:30`、`workspace_paths.py:7`：权威阶段与七种文档。
- `app/modules/agent/applications/write/api.py:147`、`:197`、`:240`、`:367`、`:439`：任务和正文路由。
- `app/modules/agent/applications/write/tools/write_complete_stage.py:139`、`repositories/write_stage_repository.py:540`：确认合同与阶段推进。
- `app/modules/agent/applications/write/article_service.py:1210`：Turn 准入与暂停/失败恢复。
- `app/modules/agent/sessions/agent_session_api.py:253`、`:548`、`:570`、`:613`：SSE、工具详情、history 和调用树。
- `app/modules/agent/sessions/workspace/service.py:619`、`:870`：逻辑文件白名单与读取。

2026-11-10，独立技术设计审阅者完成源码初审与定向复审，结论为通过，初审阻断已关闭。审阅范围为本轮 UI 设计与离线原型接入说明；正式业务接入仍须完成上述验证。原型浏览器检查结果见[界面设计记录](/semantic/entities/projects/datgs/writing-ui-design.md)。
