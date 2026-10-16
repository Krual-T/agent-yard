---
type: Note
title: "DARPA Agent 角色、资源与平行对话"
description: "Harness 与应用角色边界、核心对话与应用界面复用、Prompt 资源及 persona 业务定位"
status: stable
generated:
  by: process:codex
sources:
  - id: owner-conversation-ui-direction-20261015
    resource: conversation://lifekernel/2026-10-15-darpa-conversation-ui
    author: human:tang-shaokun
  - id: conversation-scroll-source-inspection-20261015
    resource: command://ssh/fayu-dev-tsk/2026-10-15-agent-chat-scroll-inspection
    author: system:jarvis
  - id: conversation-transition-reproduction-20261015
    resource: command://browser/darpa/2026-10-15-conversation-transition-recording
    author: system:jarvis
  - id: agent-tool-display-inspection-20261015
    resource: ../../../../research/darpa/2026-10-15-agent-tool-display.md
    author: system:jarvis
  - id: owner-tool-display-constraints-20261016
    resource: conversation://codex/01a13fd1-8351-7761-86e9-0bea7ccb5603
    author: human:tang-shaokun
  - resource: git://lifekernel/263ccb9/wiki/projects/darpa-dev-environment.md
    author: process:codex
  - id: assistant-prompt-resources-20261013
    resource: ../../../../research/darpa/2026-10-13-assistant-prompt-resources.md
    author: system:jarvis
  - id: manuscript-inspection-20261013
    resource: ../../../../research/system-prompts/darpa-harness-comparison/datgs-writing-tools.md
    author: system:jarvis
  - resource: git://lifekernel/263ccb9/wiki/projects/darpa-benchmark-retrieval-model.md
    author: process:codex
---

# DARPA Agent 角色、资源与平行对话

截至 2026-10-15，业务应用已包括 test、persona、benchmarking；早期只有 chat/persona 的注册快照已由后续实现替代。异步协作另见[消息机制](async-messaging.md)。

## 核心对话与应用界面（待实施）

2026-10-15，汤少坤提出共用一个核心 Agent 对话，提供默认样式，以当前 `/agent` 为基础；各 application 可以选择自行实现具有相同对话功能的不同界面，复用底层能力。首页的推荐问题也希望一并优化，现有基础可以复用。本人明确这些事项先提出、后面一起修改，本轮仅讨论和记录，未授权立即实施。[本人说明](conversation://lifekernel/2026-10-15-darpa-conversation-ui)

同次讨论保留以下待处理项：

- **回复期间向上翻阅受阻。** 本人反馈 Agent 回复时无法顺畅上滑。开发机 fullstack `develop` 的 `b929ab33` 源码中，`MessageList` 在 `cells` 或 `isStreaming` 变化时无条件调用底部元素的 `scrollIntoView`，未判断用户是否已经向上翻阅；该逻辑可以导致视口被反复带回底部。仅完成源码定位，未在本人浏览器中复现或修复。助手提出按用户滚动意图暂停／恢复跟随、提供“回到最新”入口，具体实现待后续确定。[源码检查](command://ssh/fayu-dev-tsk/2026-10-15-agent-chat-scroll-inspection)
- **移除“正在连接会话更新…”提示。** 本人进一步明确，问题是对话时出现该标识，希望去掉；未据此报告连接失败。源码显示新会话建立事件订阅时会进入 `connecting`，当前界面直接展示该状态。
- **首页推荐问题与展示。** 本人标出当前“智能研究助手”欢迎区和推荐问题，希望优化，并与应用采用默认或自定义界面的方向一起处理；具体问题文案和布局尚未确定。
- **发送消息后的衔接。** 本人感觉发送消息后的对话衔接不自然，要求实际发送消息复现并录下过程。需观察首页退出、用户消息显示、连接提示出现／消失、开始回复时的位置及状态变化；具体表现以真实浏览器记录为准。
- **工具结果与连续调用。** 本人反馈工具完成后不展示内容，希望查看现有工具并逐类判断哪些内容需要展示、哪些不需要，同时明确要求连续工具调用可以折叠。2026-10-16，本人提供“搜索到 66 个网页”配网站小图标的参考，表达希望采用类似展示，并要求从企业不暴露内部细节、非编程用户的实际体验、前端大量数据可能卡顿三个方面重新提出 17 个工具的建议。此项并入后续统一修改；具体工具展示方式尚未确认。[本人补充](conversation://codex/01a13fd1-8351-7761-86e9-0bea7ccb5603)

当日已在正常 Chrome 的对标镜鉴新会话中实际发送测试消息，未调用业务工具，录制发送至回复完成的界面，并以 25 毫秒间隔采样页面位置。两次位置采样均确认连接提示导致用户消息先向下移动约 28 CSS 像素、提示消失后再恢复；回复完成时新增“用时”行，正文向下移动约 40 CSS 像素。最终录制对应的一次采样中，发送后约 69 毫秒欢迎区退出并显示用户消息，486 毫秒出现连接提示，742 毫秒提示消失，2.52 秒开始显示回复，5.89 秒出现结束后的正文位移。等待状态出现前约有 0.4 秒只显示用户消息。时间属于当次运行观察，不作为固定延迟；像素位移来自 DOM 坐标。[真实交互复现](command://browser/darpa/2026-10-15-conversation-transition-recording)

可回看的 12 秒原速视频为 `tmp/darpa-chat-transition-20261015/send-transition-12s.webm`，完整 25 秒视频为同目录 `send-transition.webm`，原始状态采样为 `final-new-conversation-trace.json`。交付视频只包含对话页面，以约 6.2 帧／秒采集后按真实时间合成；瞬间变化以状态采样补充。原始截图与录制文件不进入 Git。页面改造仍待后续统一实施。

源码已存在 `useAgentChat`、`MessageList`、`ChatComposer` 等复用基础。共享功能与应用展示的具体边界仍需设计，上述方向不代表已完成前端改造。

当日工具调查核对 fullstack `b929ab33`、后端 `6934c586`：普通 `ToolActivity` 仅显示输入摘要、状态与耗时，任务板和提问有专门组件；部分工具已有公开结果而前端未渲染，部分工具的结果已由后端压缩为状态或计数。对标镜鉴主助手声明 17 个工具，三个应用及其可委派角色共涉及 26 种，具体可用性仍受角色、联网及知识范围条件控制。完整工具清单、公开内容限制及助手提出的折叠建议见[工具结果展示调查](../../../../research/darpa/2026-10-15-agent-tool-display.md)。该调查仅核对源码，未逐工具进行运行验证；其中建议不作为本人已确认的设计。

2026-10-16，本人进一步明确：资料没有来源图标；`read`、`write` 直接显示阅读或写入的文件名，设计应综合后端已有展示处理；提出每个工具建立独立类。智能体操作使用“委派〈子智能体类型〉”“等待〈具体类型〉”“停止”等文字，`list_agents` 显示“查看智能体状态”；尖括号中的部分应为同一个样式组件，绑定实际智能体 ID，统一类型展示、悬停任务简述和点击跳转。前述企业信息边界与性能要求继续适用，不能据此隐藏本人明确希望看到的文件和智能体动作。[本人要求](conversation://codex/01a13fd1-8351-7761-86e9-0bea7ccb5603)

同日补查相同源码版本：后端已把文件路径转换成公开业务路径并去除扩展名，前端已有文件打开回调和按 `agentId` 选择子智能体工作区的能力；工具行尚未接上智能体跳转。现有角色涉及的 26 种工具中，缺少前端专门名称／图标映射及结果展示的是 `search_knowledge`、`read_document`、`list_related`、`knowledge_search`、`knowledge_read_document`、`persona_search_reference`、`persona_read_reference`、`check_manuscript` 共 8 个，其中前三个包含在对标镜鉴的 17 个内。工具仍可通过后端中文名显示通用状态。独立展示类、共用文件与智能体引用组件的具体建议并入同一份[展示调查](../../../../research/darpa/2026-10-15-agent-tool-display.md)，尚未实施。

2026-10-16，本人继续讨论工具基类：希望明确每种工具需实现的 hover、点击和不同生命周期文字展示方法，统一会话展示调度，并提出子智能体出现时登记、持续监测状态的设想；同时要求为右上角子智能体区域确定统一术语。本人随后贴出侧边讨论回复，其中建议整个区域称“子智能体概览”，单个实例称“子智能体卡片”，行内组件称“智能体引用”，点击后的区域称“子智能体工作区”；名称和具体方法仍属于讨论中的建议。本人进一步追问由谁规定不同工具如何展示，助手提出同一注册表绑定工具展示器与 React 展示组件：具体子类规定公开语义和结构，默认或专门组件规定布局与交互，application 可覆盖组件。源码已通过 `useAgentChat` 的 SSE、会话刷新和快照恢复维护子智能体数据；复审确认旧子时间线状态可能覆盖新一轮列表状态，建议当前状态统一读取已有 `agents`，继续使用现有事件触发刷新和页面可见时每 5 秒补查。详细职责和方法见[工具基类与会话调度](../../../../research/darpa/2026-10-15-agent-tool-display.md#工具基类会话调度与子智能体状态)，仍处于讨论阶段。[本人要求](conversation://codex/01a13fd1-8351-7761-86e9-0bea7ccb5603)

同日，本人回复“ok没问题，再次盘点一下我们的计划”，确认工具展示器决定公开语义与结构、React 组件决定布局与交互、同一注册表绑定二者且 application 可以替换样式的方向。整体待办已汇总到[界面改造计划](../../../../research/darpa/2026-10-15-agent-tool-display.md#汇总计划2026-10-16)：核心对话复用、滚动与发送衔接、26 种工具适配、共用引用、连续调用折叠、智能体状态、公开数据边界与性能，以及真实交互验收。此次请求为计划盘点，未据此开始修改 DARPA 应用代码。[本人确认](conversation://codex/01a13fd1-8351-7761-86e9-0bea7ccb5603)

## 已确认工程组织

2026-10-13，本人进一步确认 Agent 定义改用完整 `model_id`，六个内置子智能体统一为 `deepseek/deepseek-v4-pro`；应用角色统一在 `assistants/` 下，主角色直接位于 `main/`，专属子角色位于 `subagent/<role>/`。Chat 直接引用内置角色，仅保留增加知识库工具的 `chat/researcher`。本人选择删除 Wiki Fixer 专用角色并保留底层工具；删除前开发库历史会话含已删除记录数量为零。本人还确认合并并行的 `Path(__file__).parent` Prompt 定位修改，最终通过 `prompt_paths` 有序列表声明与共享资源。后端提交 `291eaa6`，工作区干净；门禁治理 28 passed、相关业务 450 passed／12 deselected，安装包 18 组渲染对照通过、9 份资源齐全。本人确认本轮按相关测试及提交门禁验收，全量回归已中断，不计为通过。未推送、部署或重启。详见[模型与目录验证记录](../../../../research/darpa/2026-10-13-assistant-prompt-resources.md#模型-id应用角色目录与-path-定位验证)。

Harness 提供 Agent 定义基础能力和六个内置子智能体，Applications 定义业务主智能体及专属子智能体，也可复用内置角色。整份 Prompt 可继承复用，共享片段通过静态 Jinja include 展开；后续已采用 `prompt_paths` 有序路径声明。该结构已完成渲染、安装包资源和相关回归验证。

模块已有 `app/modules/agent/AGENTS.md`、Harness、Applications 及各应用的开发说明。本人要求先讨论并确认业务场景再修改，不能只凭当前代码猜业务意图；所有 AGENTS.md 以中文为主体，保留必要英文术语、标识符、路径和命令。

## 平行对话

2026-10-14 按本人要求回查与刘洋的聊天，恢复 `persona` 的业务背景：刘洋在 10 月 8 日说明正式名称为“平行对话”，用户从组织结构图中选择人物，站在 DARPA 局长或办公室负责人的角度回答问题。同日分享的《顾问 agent 与可插拔 soul 方案》提出共用一个顾问 Agent，人物的身份、判断方式、表达习惯和已知观点由各自 soul 提供，references 按需查阅，并结合联网核实当前事实。本人随后确认文档定位：用户选择 DARPA 人物作为咨询顾问，围绕自己的问题交流；应用结合公开资料、判断框架与表达习惯回答，按需查阅资料、联网或调研；已知事实和观点需要依据，新情境判断属于人物视角推演。该描述已写入 `persona/AGENTS.md`。

本人在 10 月 9 日的方案反馈中明确：人物资源放在 `app/modules/agent/harness/personas/`；使用 `PersonaManager`；按需增加子 Agent 与 Skill，并保留使用 `knowledge_scope` 的能力；通过 `assistant_id`、`persona_id` 筛选会话。后续说明须采用这些反馈，不能直接沿用 10 月 8 日旧方案中的能力限制。10 月 13 日刘洋又提出整理其他主任及关键项目经理的材料，当时本人表示仍在处理对标镜鉴，尚未查看人物材料和确定编写标准；不能据此认为这些人物包均已完成。

## 通用主 Prompt 与文件交付

2026-10-13，本人与助手逐模块确认通用主 Prompt：角色说明与用户协作、持续推进目标，以及工具、文件和多智能体环境；任务决策改为“与用户协作”，按用户反馈精简，专业表达规则仅作用于对应应用。

工作区交付文件使用 `../交付区/`。相对图片通过鉴权文件接口读取，下载回答和报告携带资源，Word/PDF 导出嵌入图片；正文与附件的交付能力已实现，不能把历史 51 行／1,142 字符当作后续 Prompt 的固定长度。依据见[主 Prompt 与文件交付研究目录](../../../../research/system-prompts/darpa-harness-comparison/)。

2026-10-13，按本人要求将 DATGS 稿件辅助检查接入 DARPA，字数统计归入同一个 `check_manuscript(file_path)`；本人明确始终只报告字数，工具只接收文件路径，不设置篇幅目标或达标判断。主助手及写作、审验角色可用，保留七类非阻断疑点提示，支持工作区和 `../交付区/`。提交门禁 946 passed／2 skipped，定向复验 63 passed；全量回归受并行删除工具文件影响中断，不能称为全量通过。服务未重启，正式解析任务未操作。实现、统计口径与验证结果见[稿件辅助检查](../../../../research/system-prompts/darpa-harness-comparison/datgs-writing-tools.md#darpa-稿件辅助检查)。

对标应用的角色、方法和上下文分工见[调研与写作](research-and-writing.md)。
