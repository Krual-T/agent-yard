---
type: Note
title: "DARPA 异步子智能体与消息投递"
description: "主子智能体异步协作、原轮次 checkpoint 继续、工具与提问恢复，以及消息和历史编辑"
status: stable
generated:
  by: agent:jarvis
  at: "2026-12-15T20:29:01+08:00"
sources:
  - id: original-turn-continuation-backend-pr-20261021
    resource: https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/40
    author: system:jarvis
  - id: original-turn-continuation-frontend-pr-20261021
    resource: https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/16
    author: system:jarvis
  - id: original-turn-continuation-validation-20261021
    resource: command://ssh/fayu-dev-tsk/2026-10-21-continue-original-turn
    author: system:jarvis
  - id: owner-continuation-semantics-20261021
    resource: conversation://codex/01a159a4-2167-7551-9c31-f197905f05fe
    author: human:tang-shaokun
  - id: composer-continuation-validation-20261021
    resource: command://ssh/fayu-dev-tsk/2026-10-21-chat-stop-continue
    author: system:jarvis
  - id: owner-composer-button-clarification-20261020
    resource: conversation://codex/01a159a4-2167-7551-9c31-f197905f05fe
    author: human:tang-shaokun
  - id: async-motivation-reflection-20261018
    resource: conversation://codex/01a14a8a-b021-7880-80c6-1cafbd9796f1
    author: human:tang-shaokun
  - id: reasoning-display-verification-20261017
    resource: command://ssh/fayu-dev-tsk/2026-10-17-langfuse-reasoning-display
    author: system:jarvis
  - id: benchmarking-no-delegation-inspection-20261016
    resource: command://ssh/fayu-dev-tsk/2026-10-16-benchmarking-no-delegation-d6c8f622
    author: system:jarvis
  - id: agent-message-identity-intent-20261016
    resource: conversation://codex/01a143db-618c-77f1-a130-b801ee0f11fe
    author: human:tang-shaokun
  - id: agent-message-identity-validation-20261016
    resource: command://ssh/fayu-dev-tsk/2026-10-16-agent-message-identity
    author: system:jarvis
  - id: subagent-usage-prompt-20261016
    resource: command://ssh/fayu-dev-tsk/2026-10-16-subagent-usage-prompt
    author: system:jarvis
  - id: subagent-usage-intent-20261016
    resource: conversation://codex/01a13fe2-b83b-7881-9470-2711ae953fd4
    author: human:tang-shaokun
  - id: langgraph-state-storage-20261015
    resource: /semantic/concepts/agents/langgraph-state-storage.md
    author: system:jarvis
  - id: async-subagents-research-20261015
    resource: /semantic/concepts/agents/async-subagents.md
    author: system:jarvis
  - id: async-turn-presentation-audit-20261015
    resource: /episodic/2026/10/15/investigations/darpa/2026-10-15-async-turn-presentation-audit.md
    author: system:jarvis
  - resource: git://lifekernel/263ccb9/wiki/projects/darpa-benchmark-retrieval-model.md
    author: process:codex
  - resource: conversation://codex/01a13d76-0931-7d12-acc7-503e434ec6c6/2026-10-15-ui
    author: human:tang-shaokun
---

# DARPA 异步子智能体与消息投递

## 停止、继续与取消收尾（2026-10-20—21）

2026-10-20，本人澄清当时“去掉按钮”针对运行中并列显示两个按钮，要求将操作合并到同一按钮，由当前状态决定图标与动作，并保留停止后的“继续”入口。本轮提供的参考样式为圆形按钮中的三角形图标，随后授权修复并测试各种取消情况。[本人澄清与授权](conversation://codex/01a159a4-2167-7551-9c31-f197905f05fe)

2026-10-21，本人进一步明确“继续”的语义：从停止的位置恢复原来这一轮执行，保留已完成的步骤与输出；按钮不发送新的“继续”用户消息，也不创建后续轮次。本人接受正在执行的步骤重新开始，要求同时处理子智能体、工具暂停和展示状态的完整收尾。[本人明确要求](conversation://codex/01a159a4-2167-7551-9c31-f197905f05fe)

历史排查确认，增加重试入口的 `2862654b` 和移除入口的 `a1d50595` 都已进入 develop。修复基于当前实现补回继续能力，保留后续队列和子智能体面板改动；原重试接口仍用于整轮重跑。

输入框的同一个按钮按状态显示：有草稿时为发送箭头，执行中且草稿为空时为停止方块，取消完成且草稿为空时为继续三角形。停止请求处理中禁用操作；继续请求的等待状态按会话隔离，切换会话后仍可发送消息。等待用户回答的问题卡片也提供停止入口。

原轮次恢复已经实现并通过直接验证：继续接口仅接受已取消、未超过执行期限的最新 Turn 及其当前 revision，等待停止收尾后，沿用原 Thread、Turn、revision 和最新 checkpoint，创建新的 run_id。使用 LangGraph 1.2.11 的空输入恢复及同步 checkpoint 写入；第一次 checkpoint 尚未保存时，使用持久化的完整原请求，包括原问题、附件、来源以及编辑或重试输入。并发继续只受理一次，拒绝请求不改动轮次和输入状态。[实现与验证](command://ssh/fayu-dev-tsk/2026-10-21-continue-original-turn)

子任务按同一次停止的来源恢复原轮次，此前单独取消的子任务保持取消。恢复时先将相关父子轮次一并置为待执行，再启动子任务和父任务；已完成子任务的通知幂等补交到原父轮次。创建子任务和发送协作消息使用原工具调用派生的稳定身份，工具重新执行时复用原对象。停止过程中才完成创建的后代也纳入取消收尾。

已完成的并行步骤保留结果，尚未完成的步骤可以重新执行；原工具卡片按稳定 cell_id 更新。恢复会补交已写入 checkpoint、尚未保存到公开卡片的工具结果，并以本轮输入为边界，保留以前轮次的工具记录。等待回答时保留原 LangGraph interrupt，继续后重新显示原问题；答案受理与待恢复信息原子保存，受理后立即停止也能继续使用该答案。停止生成时保存已展示的正文和思考；取消 Bash 时等待本次命令的进程组退出，同一沙箱的其他命令继续运行。

18 组真实执行检查通过，使用可丢弃 PostgreSQL、Redis、Docker 和真实模型：8 组覆盖立即停止、重复操作、生成或工具执行中停止、撤销延后输入、历史保留与主子任务停止和继续；7 组覆盖并行工具已完成结果保留、原卡片、提问、已受理答案和已完成子任务通知；3 组覆盖取消提问后发送新问题、编辑后停止继续和重试后停止继续。数据库锁用于复现 checkpoint 与公开卡片保存的时序，以及答案受理后执行前停止。整合最新 develop 后，前后端联测 13 项交互、16 项前端协议检查及类型检查通过。直接回归另覆盖子任务与消息身份幂等、单独取消范围、并发受理和拒绝请求无写入。[验证依据](command://ssh/fayu-dev-tsk/2026-10-21-continue-original-turn)

LangGraph 的 checkpoint 与 pending writes 支持保留已完成步骤，动态 interrupt 通过原线程和 `Command(resume=...)` 接收答案。任意外部工具在中断步骤中已经发生的副作用仍可能因步骤重启而再次发生，不能据此承诺全部外部操作只执行一次；旧版本已经清除的 interrupt 也无法凭空恢复。[官方 checkpoint 说明](https://docs.langchain.com/oss/python/langgraph/checkpointers)、[interrupt 说明](https://docs.langchain.com/oss/python/langgraph/interrupts)

后端提交门禁通过 48 项治理检查、795 项业务回归，另有 35 项跳过、12 项 external 排除。前端实现提交 `4e8cc59b`、后端实现提交 `6295c954` 已合入开发机两个仓库的 `develop`。最终前端版本为 `e41e9d4c`，后端为 `132701f8`；后端后续整合仅调整工具恢复测试配置，运行代码与本次验证提交一致。

2026-10-21 02:03（北京时间）完成正式前端构建、两端服务更新与验收。前端 PID 为 `2929286`，后端 supervisor PID 为 `2928079`，API 和 worker 就绪。7000 登录页、7006 文档与 OpenAPI 返回 200，继续接口已注册；更新前后没有运行中的业务轮次、排队消息或 Taskiq 积压，4 个等待回答的会话保持暂停。本轮仅更新 Fayu 开发环境。

前后端 `dev/continue-original-turn` 分支及提交保留；任务工作树 `/home/tsk/projects/worktrees/darpa/continue-original-turn/darpa_fullstack` 的内外目录与登记均已回收。验证日志、选测范围、实验结果和服务检查保存在开发机 `/home/tsk/projects/darpa_fullstack/service/.run/continue-original-turn-validation/`，其中 `validation.md` 说明通过范围和未计入的探索性实验。

同日按本人授权创建[后端 PR #40](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/40)和[前端 PR #16](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/16)，目标均为 `main`，已互相引用且没有合并冲突，尚待审阅合入。两个仓库分别使用 `dev/continue-original-turn-pr` 分支，后端提交 `54697797`、前端提交 `bea50b79`，只包含本次停止与原轮次继续功能及对应验证。

基于 `main` 的 PR 版本通过 7 组真实 checkpoint 恢复、3 组输入衔接、13 项前后端交互，以及前端类型检查、定向 ESLint、25 项协议与组件检查。后端提交和推送门禁分别通过 48 项治理、845 项业务回归，3 项按既有条件跳过、12 项 external 排除。PR 版本的日志、文案与平台回执保存在上述验证目录的 `pr/`，入口为 `pr/validation.md`。PR 工作树 `/home/tsk/projects/worktrees/darpa/continue-original-turn-pr/darpa_fullstack` 及嵌套后端保留供审阅；本次 PR 交付未更新部署环境。

## 15 日改造动机（2026-10-18 回述）

本人在补 15 日复盘时说明，早就想加入异步子智能体，但 DATGS 已有很多用户，改动成本高。DARPA 的相关能力从 DATGS 迁移而来，这次在新系统里进行了自己的尝试。动机同时包括现实体验问题与未来能力准备：据本人转述，DATGS 很多用户觉得模型响应慢、执行时间长；本人判断，等待几乎都卡在子智能体同步执行上。同时，希望异步协作为以后模拟能力提供底层支持。[本人回述](conversation://codex/01a14a8a-b021-7880-80c6-1cafbd9796f1)

本人还认为其他 Harness 普遍采用异步子智能体应有其原因，将此作为设计参考。这里保留为本人观察与判断，未独立核验所有 Harness 的实现。上述补述说明选择这项改造的理由，不代表本轮已通过运行记录测量出瓶颈占比、确认异步改造的实际提速，或已经实现模拟能力。

## 全面调研未委派的实例（2026-10-16）

本人提供“低功耗边缘 AI 存算技术调研”会话 `d6c8f622-71e2-4678-b99d-db5cd9687ebc`，询问是否未提供多智能体工具。该轮于北京时间 21:52:31—21:57:39 执行，模型为 `deepseek-v4-pro`。只读查询业务数据库确认没有子会话；主智能体完成 18 次工具调用：4 次 Skill／参考文件读取、3 次知识搜索、8 次正文阅读、2 次关联查询、1 次写入报告，没有调用 `spawn_agent`，也没有读取“子智能体协作”Skill。

Langfuse trace 为 `d13c7804e089e7cf77fe54bfd269acfd`。模型步骤 `d9e51bb24b3c4023` 的实际系统输入含主动委派指引、三类子智能体和协作 Skill 清单；启动日志亦确认调研、综合、写作角色解析成功。Langfuse API 返回的两个 `DeepSeekChatModel` 步骤——北京时间 21:53:37 的 `c84cf7cd934a6871`、21:54:20 的 `0611fcdbb4905a2b`——均在 `output.additional_kwargs.reasoning_content` 保存了委派计划，实际 `tool_calls` 各自只有两次 `read_document`。这些字段与公开正文 `content` 分开。后续浏览器核查确认旧 Langfuse 的 Formatted 页面没有展示该嵌套字段；2026-10-17 修复并重启后，原历史步骤已能通过 Thinking 展开查看，见[部署与验收记录](/semantic/entities/infrastructure/fayu-langfuse-performance.md#2026-10-17-deepseek-thinking-展示修复)。会话保存的 reasoning 中多次提及委派，随后主智能体继续自行阅读；最终全部阅读、综合和写作由主智能体完成。现有证据支持的判断是：这一轮没有把委派意图转成工具调用；不能据此认定整个模型始终不使用多智能体，也不能将本次未委派解释为子任务启动失败。

后端角色白名单已包含五个协作工具；对当时 `develop@65d78378` 的工具绑定及请求序列化进行离线核对，也得到完整的 `spawn_agent` 参数 Schema，未设置强制 `tool_choice`。此项核对没有发送模型请求，属于当时实现验证，不冒充历史请求体快照。最初的只读诊断没有修改代码或重启服务；后续修改仅涉及 Langfuse 展示与本地构建，没有调整 DARPA 的委派策略。[只读核查](command://ssh/fayu-dev-tsk/2026-10-16-benchmarking-no-delegation-d6c8f622)

## 协作消息身份与截断通知（2026-10-16）

本人要求将原先只有 UUID 的 `[agent message from …]` 改为 XML，补充消息类型、真实角色名称、委派时的简短任务描述和自然语言说明；完成通知说明全文保存位置，摘录被截断时明确提示，并已授权实施。[本人要求](conversation://codex/01a143db-618c-77f1-a130-b801ee0f11fe)

普通协作消息使用 `<message type="agent_message" agent_id="…">`，包含 `<description>` 与 `<content>`。子智能体说明为“这是子智能体（资料调研专家）发送的消息。它负责的任务是：核对两份报告的数据口径。”主智能体发信显示自身名称，不附加不存在的委派任务。名称取已注册角色，任务取启动时的 `description`，保留 UUID 寻址。说明和正文中的 XML 特殊字符统一转义。

系统通知区分 `task_completed` 与 `task_failed`。最终回复摘录最多 500 个字符，`<reply_excerpt truncated="true|false">` 标注是否截断；仅截断时添加 `<truncation_notice>回复摘录已截断，仅展示前 500 个字符。</truncation_notice>`。全文继续复用 `子任务/{thread_id}/{turn_id}-r{revision}.md` 归档机制，通知只在共享工作区中的文件确实存在时提供 `<result_file>`，空回复不生成摘录。

XML 是模型收到的 `HumanMessage.content`，没有改变消息角色、优先级、队列顺序或采用时机。用户与子智能体的 `immediate` 消息仍在下一次模型调用边界按原队列规则采用；`send_message` 只完成投递，发送方随后继续自己的执行，结束一轮才释放执行资源。持久消息增加 JSONB `context` 保存发送时的名称、任务、通知类型、截断标记和文件入口，使延后接收与历史重放保持同一份说明；旧记录默认空对象，用户正文不包装，公开用户消息接口不暴露内部上下文。

新增定向验证包含 3 项 XML 转义与用户原文检查、9 项真实 PostgreSQL／Redis 集成检查，覆盖双向发信、immediate／after_current、历史重放、500／501 字符边界、文件存在性和旧消息迁移，均已通过。真实模型验收通过 8 组协作检查，耗时 42.64 秒；验收脚本将隔离数据库的建表步骤前移至应用启动前，以适配已存在的执行期限恢复流程。[实现与验证](command://ssh/fayu-dev-tsk/2026-10-16-agent-message-identity)

实现提交 `14e28b8d`、验收脚本修复 `679cb136` 已快进合入开发机 `/home/tsk/projects/darpa_fullstack/darpa_backend` 的 `develop`。实现门禁通过 44 项治理检查、686 项受影响回归，5 项 external 排除；脚本修复另通过 60 项相关回归。数据库已从 `0052` 升级至 `0053`，确认 `context` 为非空 JSONB、默认 `{}`。2026-10-16 17:29（北京时间）通过 `service/backend-start.sh` 重启后端，运行实现版本为 `14e28b8d`，supervisor PID 为 `1381779`；后续 `679cb136` 仅改验收脚本，无需再次重启。API 与任务 worker 就绪，7006 文档、OpenAPI 和 7000 登录入口均返回 200。重启前后均无运行中的业务轮次、排队消息、知识处理或 Taskiq 积压；4 个等待用户输入的会话未占用执行资源并保持原状态。评测表改名任务当时仍在独立测试库中验证，未阻塞本次部署。未推送中央远程。

## 协作指引与汇报对象（2026-10-16）

本人要求为可用子智能体提供专门的使用提示词，说明独立上下文对资料阅读、中间分析和信息维护的帮助，并用具体任务场景引导主动委派、补充消息、查看状态、等待和取消。提示词不重复工具 Schema 的参数手册；角色选择依据当前可用清单，委派交代目标、必要背景、范围和交付要求。[本人意图与实施授权](conversation://codex/01a13fe2-b83b-7881-9470-2711ae953fd4)

后端共享资源为 `app/modules/agent/harness/prompts/shared/zh/using_subagents.md`。编排器按角色的可用子智能体提供协作指引与角色清单；子智能体从 `AgentRuntimeRequest.parent_thread_id` 获得父级 Agent ID，并知道自己是受委派的子智能体，父级是汇报对象。自身 ID 无需额外注入，实例继续沿用 UUID 寻址。父级关系在同一子会话内稳定，每轮构建系统提示词时提供，正常执行、重试与恢复沿用共同入口。

`orchestrate-subagents` 更新为 `2.1.1`，保留复杂协作的依赖安排、并发所有权、权限和证据核验方法；基础工具使用场景由共享 Prompt 维护。资源参与启动校验及安装包收集。三个应用的主子角色与无协作角色共 7 项装配检查通过；wheel 已包含内容一致的共享文件。隔离 PostgreSQL、Redis 与文件目录的真实模型验收在 37.72 秒内通过 8 组协作检查，包含子智能体向父级主动发信、消息追加、等待、持续订阅、闲置唤醒、取消及执行资源释放。协作消息通过完整收件箱记录核验，公开 `list_agent_messages` 接口只返回用户消息。[实现与验证](command://ssh/fayu-dev-tsk/2026-10-16-subagent-usage-prompt)

实现提交 `941a43bd` 与验证记录提交 `a15011b9` 已快进合入开发机 `/home/tsk/projects/darpa_fullstack/darpa_backend` 的 `develop`。最终提交门禁治理 44 项、受影响回归 531 项通过，5 项 external 排除。重启前核对相关任务、主工作区、运行进程、锁、业务轮次与消息、Taskiq 队列，均无运行占用；3 个等待输入的会话未占用执行资源。2026-10-16 12:21（北京时间）通过 `service/backend-start.sh` 完成后端重启，API 和 Taskiq 就绪，新 supervisor PID 为 `571809`；前端版本为 `d146b74c`。登录页、API 文档及 OpenAPI 入口均返回 200。未推送中央远程。

## 异步运行与界面记录

2026-10-15，本人要求调研 Codex 主子智能体交互、同步等待和 LangChain／LangGraph 的异步支持，明确目标系统为 DARPA，随后授权实施并合入开发机 develop。确认操作为 `spawn_agent`、`send_message`、`wait_agent`、`cancel_agent`、`list_agents`；主子智能体共用 `immediate`／`after_current`，闲置时收信启动新一轮。每轮结束释放执行资源，保留 Thread、checkpoint 和成果。实现复用现有运行协调器，使用持久收件箱和会话级持续事件流；任务分支按本人要求改为 `dev/async-agent-messaging`。基础功能于当天合入开发机前后端 `develop`，14:43 按本人要求完成 `0051` 结构迁移、正式前端构建和两端重启；登录页与 API 入口通过检查，新接口已注册，沿用已有 Taskiq。初次部署依据见[异步子智能体调研与实施记录](/semantic/concepts/agents/async-subagents.md)；后续交互及事故修复见下文。进程意外退出后的自动续跑不在此次范围内。

2026-10-15，本人进一步确认异步输入交互，并授权实施。运行时普通发送统一使用 `after_current`，本人明确要求去掉输入框右下角的发送方式选择下拉框；输入框上方显示动态待处理队列，不负责历史输入存档。队列使用 `status.pending_inputs`，其中 `status` 明确指 DARPA 会话状态对象／接口。再次编辑需等待服务端成功撤回，再将正文及附件返回输入框，同时保留已有草稿。引导操作将同一输入改为 `immediate`，立即在当前步骤下方显示用户气泡，标记本人选择的文案“待查看”；当前步骤后续输出继续显示在上方。输入进入下一次模型调用上下文后，同 ID 正式 Cell 替换该气泡。

本人澄清：Turn 活跃时 `immediate` 不可再次编辑；Turn 结束、执行资源释放且输入尚未采用时，允许撤回编辑。`waiting_for_input` 属于活跃 Turn。已采用输入使用历史消息编辑并重新执行；闲置发送会直接创建 Turn，显示初始用户消息，不进入前端待发送队列。停止执行后保留没有公开 Cell 的未采用即时用户输入，等待用户编辑或重发，不自动重启；已有公开初始消息使用历史编辑重新执行。

同日，本人用截图确认队列样式：单行消息贴在输入框上沿，左右收进，右侧保留引导、删除和更多操作，再次编辑放入更多菜单。子智能体使用右侧紧凑概览卡，只展示子智能体、状态与被委派任务描述；空间不足时自动收起，点击顶部入口后从右侧出现。连续引导多条消息时，每条独立显示“待查看”，模型调用前按原入队顺序领取当时已到达的即时消息；后到达的输入等后续执行边界，同 ID 正式 Cell 逐条替换待查看气泡。[本人要求](conversation://codex/01a13d76-0931-7d12-acc7-503e434ec6c6/2026-10-15-ui)

本人进一步提供 Codex 右侧工作区截图，要求先展示整个 Agent 界面和多种点击后的面板状态，随后确认八个场景的交互示意并授权实施。小概览进入共用右侧工作区，支持全部子智能体列表、单个子智能体对话与文件标签；详情直接展示被委派任务。主会话和人物对话使用同一套组件。关闭界面不取消执行。窄屏工作区覆盖显示时隐藏主会话控件，关闭后恢复。实现提交 `622cc408` 与窄屏修复 `47ab0e2e` 已合入开发机前端 `develop`，复用既有会话与文件接口，没有新增后端字段或数据库迁移。

本人随后要求子智能体使用原角色名，并可加 A、B、C 等后缀；明确暂时不提供用户向子智能体发送消息的界面，移除底部输入框；主输入框也去掉“发给主智能体”的提示行。前端提交 `b929ab33` 已合入开发机 `develop`：概览、列表与详情从启动记录读取原角色名，同角色按会话中的顺序添加字母后缀；子智能体详情只读，保留任务描述、协作消息与执行记录，移除用户发送、历史编辑、队列操作和提问回答入口。协作消息复用已有读取接口，区分主智能体、其他协作智能体和系统来源，展示等待交付、已交付或已取消。此项属于前端交互调整，未修改后端接口权限或数据库结构。类型检查、定向 ESLint、15 项异步协议检查及生产构建通过。等待当前业务执行结束后，于同日 21:49 完成前端更新与验证：前端进程 `2614236`，登录页、两份新版业务脚本及后端文档入口均返回 200；后端进程 `2357153` 保持运行，版本为 `6934c586`。没有运行浏览器截图验收。[本人要求与实施](conversation://codex/01a13d76-0931-7d12-acc7-503e434ec6c6/2026-10-15-ui)

存储调研使用开发机真实 LangGraph 小图确认：同一 Thread 可以跨轮接续 State；外部 `aupdate_state` 会创建独立版本，运行中的图不会自动采用该更新。DARPA 的 `messages` 使用 DeltaChannel 增量保存及周期快照，新 checkpoint 不等于整份会话重复存储。动态队列可以存入 AgentState，但仍需处理收信与执行的同步。本次实现复用已有持久消息表，经 status 提供动态投影，没有更换存储方式或新增数据库迁移。机制、实验脚本与适用边界见 [State 与存储调研](/semantic/concepts/agents/langgraph-state-storage.md)。

Turn 展示与修订使用独立 Turn 元数据、逐轮状态和有序 Cells，保留空 Turn；通过 `turn_id + revision` 确认当前执行，旧 revision 的待处理输入继续留在队列。历史编辑按消息 ID 定位 checkpoint，保留目标之前的用户及内部输入与上下文；独立重试使用本轮完整输入，保留原输入 ID，重新确认采用状态。输入顺序沿当前 checkpoint 分支恢复，不用入队时间替代；摘要删除的输入也纳入恢复。checkpoint 恢复不撤销文件写入或其他外部工具副作用。四组原始问题及复现证据见[异步 Turn 展示核查](/episodic/2026/10/15/investigations/darpa/2026-10-15-async-turn-presentation-audit.md)。

同日排查本人提供的异常会话，确认两个相互关联的问题：后台 Task 继承父运行 Context，导致子事件进入父流、错误投影到不存在的 Turn，同时旧 metadata.run_id 使新输入被 LangGraph 误认为恢复已经完成的执行；未采用的初始输入在收尾重新入队，又放大为重复完成通知。修复使用独立 Context、真实 Thread/Turn 投影和初始输入防重领，并在消费异常或取消时显式关闭图流。原始会话、日志与 Langfuse 证据保存在上述核查记录中，业务会话数据未清理。

异步改动于 2026-10-15 在 `fayu-dev-tsk` 完成验证并合入两个正式仓库的 `develop`：`/home/tsk/projects/darpa_fullstack@7165d00e`，后端独立仓库 `darpa_backend@3ed569e8`（实现提交 `b007ff3b`）。最终门禁治理 44 项、受影响测试 544 项通过；5 项 external 排除，另行运行的真实模型协作 7 组检查全部通过。前端 14 项协议测试、类型检查、定向 ESLint 通过。本人随后授权重启，20:15（北京时间）完成正式前端重新构建及两端重启；前端 7000 登录页、后端 7006 文档入口返回 200，OpenAPI 已包含输入引导、撤回和 Turn 重试接口。没有新增迁移或推送中央远程，原异常会话数据保留。

同日界面改动 `a1d50595` 已整合开发规则更新，合入开发机前端 `develop@cb569955`。15 项消息协议检查、类型检查、定向 ESLint 和生产构建通过；连续引导检查覆盖逐条采用、重复事件及刷新后的去重。20:45 已确认新前端启动且页面与两个新版静态资源均返回 200；后端进程保持运行。重启前核对其他活跃任务、进程、锁、未提交代码和 Agent 轮次，无运行中的轮次；旧 Next 进程停止超时，核实身份后结束该残留进程，再通过 `service/` 完成构建和启动。视觉效果待用户在正常浏览器中查看。

右侧工作区最终版本 `develop@47ab0e2e` 于同日 21:28（北京时间）完成正式前端构建与启动；15 项异步协议检查、5 项文件链接检查、类型检查和定向 ESLint 通过。登录页、两个新版业务脚本与响应式样式资源返回 200，构建产物包含工作区宽度与文件面板宽度的响应式规则。重启前确认其他相关任务已结束，没有运行轮次、待消费消息、后台任务或冲突的构建进程；4 个等待回复的轮次均为历史暂停记录，未占用执行资源，其中一个会话已删除，未修改这些业务记录。后端 `develop@6934c586` 的进程保持运行，7006 文档入口返回 200。未执行浏览器截图验收，最终视觉效果由用户在正常浏览器中查看。
