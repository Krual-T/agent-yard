---
type: Note
title: "DARPA 提问与回答交互"
description: "题内手写、选项与补充并存、提交恢复及界面部署记录"
status: stable
generated:
  by: agent:jarvis
  at: "2026-12-15T20:08:32+08:00"
sources:
  - resource: git://lifekernel/263ccb9/wiki/projects/darpa-dev-environment.md
    author: process:codex
  - resource: conversation://codex/01a144ce-4af7-7c31-b97a-bd91a00c4f4a
    author: human:tang-shaokun
  - resource: conversation://codex/01a14a8a-b021-7880-80c6-1cafbd9796f1
    author: human:tang-shaokun
  - resource: ssh://fayu-dev-tsk/home/tsk/projects/darpa_fullstack?ref=9094c008
    author: process:codex
  - resource: ssh://fayu-dev-tsk/home/tsk/projects/darpa_fullstack?ref=904ab09c
    author: process:codex
  - resource: ssh://fayu-dev-tsk/home/tsk/projects/darpa_fullstack?ref=e6ac9c7e
    author: process:codex
---

# DARPA 提问与回答交互

截至 2026-10-16，提问面板替换输入框、底部提示统一显示、提交后显示“正在思考”、会话加载期间的连接状态及内容不足一屏时的滚动行为均已合入开发机 `develop@e6ac9c7e` 并完成前端构建和重启；浏览器交互验收尚未完成。

汤少坤通过界面截图说明，希望 DARPA Agent 对话采用左侧追加问题、右侧显示已选回答的布局。左侧问题应呈现为模型的普通消息，右侧回答气泡中每项答案上方以灰色显示对应题目；本人已授权合并部署。

验收时本人要求单选后自动进入下一题，支持第一题手写、第二题选择选项，清楚区分提交回答与发送普通消息，并避免把选项文字复制进输入框。同日随后明确，“其他”使用原来的题内样式，自行填写的输入框不要放在最底部。

当前交互在题目选项下方提供“告诉 Agent 其他意见”，点击后在题目卡片内展开输入框，提问期间不再显示独立的底部聊天输入框。按题独立保存选项、手写内容和输入区域的展开状态，前后切换或收起后内容保留。单选选中后自动进入下一题，最后一题等待明确提交；多选与手写回答通过“下一题”继续。选项文字不进入输入框，同一题可同时选择选项和补充说明。问题卡片显示“已回答 n / m”“上一题”“下一题”和“提交回答”，全部题目回答后才允许提交；输入框内 Enter 换行，整组答案通过“提交回答”发送。提交期间禁用编辑和重复提交，失败保留内容。历史问答保持可见，其他处理过程可以折叠。

2026-10-16，本人再次明确：提问面板出现时替换聊天输入框，底部“智能体可能生成不准确的信息，请核验重要结论。”应独立于输入框、全页只显示一次。当前由共享的 `ConversationViewport` 统一显示提示并提供底部安全间距；Agent 主页面与平行对话页面均在问题面板和聊天输入框之间切换。普通消息草稿与附件仍保存在页面状态中。本人当次截图的题目标为“可多选”；现有单选自动前进、多选停留的 7 项回归测试、TypeScript 与改动文件 ESLint 均已通过。

同日本人明确希望提交后的等待阶段乐观显示“正在思考”。消息列表复用现有 `ProcessingIndicator`：刚提交的新会话消息与 `pending` 轮次统一显示思考动效；有流式回复或正在执行的工具时收起思考提示，空白轮次只显示一个提示。该显示调整已合入 `develop@904ab09c`，TypeScript、改动文件 ESLint 与生产构建通过。21:34 已通过 `service/` 重启前端，PID 为 `2036607`；前端登录页、后端文档和 OpenAPI、访问入口均返回 200。检查时后端为 `65d78378`，本次未修改或重启后端。

2026-10-18 回顾这项选择时，本人补充：“通用的等待提示吧 用户不需要关心那么多细节”。因此，本人对“正在思考”的产品定位是统一的等待反馈，不要求它逐一对应接收、启动或模型开始运行等内部阶段。这是本人对该界面表达的取舍，不是经过用户研究验证的普遍结论，也不意味着该文案能证明模型已经开始运行。[本人说明](conversation://codex/01a14a8a-b021-7880-80c6-1cafbd9796f1)

本人还反馈，从新建页面进入会话时出现断线提示。当前 `useAgentChat` 初始、新建会话及加载失败退出后的连接状态为 `idle`，选中会话时立即进入 `connecting`，覆盖历史消息加载阶段；只有订阅连续失败达到既有重试上限才进入 `disconnected`。共享滚动逻辑仅在内容可向上滚动时响应滚轮、触摸和键盘的停止跟随操作；内容缩短或窗口扩大到无需滚动时恢复跟随。两项修改同时适用于 Agent 与平行对话页面。

上述修改已通过 TypeScript、改动文件 ESLint 和生产构建，提交 `e6ac9c7e` 已快进合入开发机 `develop`。22:34 前端通过 `service/` 重启，PID 为 `2233859`；22:35 核对前端登录页、后端文档、OpenAPI 和用户访问入口均返回 200。后端仍为 `65d78378`、主 PID `1987288`，本次未修改或重启后端，未推送远程 Git。重启前确认业务对话和评测无待执行或运行任务，其他活跃任务分别在独立后端工作树测试及 Langfuse 仓库工作；主仓库原有 `.vscode/settings.json` 修改保留。页面交互尚未通过浏览器复验。

本轮复用既有回答接口、Textarea 和 useClarification，单选的“选项加补充”使用已有自由回答字段保存完整文字，后端无需修改。七项提问交互测试、TypeScript 与改动文件 ESLint 已通过，覆盖单选自动前进、按题混合回答、返回修改、多选补充、提交失败保留和防止重复提交。

本人还通过截图指出两个“其他”及选项灰底的间距、缩进和形状问题。代码核查确认，“其他（我来说明）”来自模型提交的普通选项，服务端另加固定“其他”，前端将固定项显示为“告诉 Agent 其他意见”；当前校验只排除完整标签“其他”或“other”，会接受附带括号的标签。本轮保留模型原始选项，统一普通选项与手写入口的宽度、12px 圆角、12px 水平内边距和8px 垂直内边距，图标均为24px，选项之间留6px 间隔；悬停采用较浅背景，选中状态保持完整背景色。

2026-10-14 23:04，本地 `projects/fayu/benchmarking-work/darpa_fullstack` 与开发机 `/home/tsk/projects/darpa_fullstack` 的前端 `develop` 已统一到 `8c97ee5`。本轮样式修改通过 TypeScript 与文件 ESLint；开发机原目录通过 `service/frontend-build.sh` 生产构建，再由 `service/frontend-start.sh` 启动。前端7000登录页、后端7006文档及访问入口 `http://100.92.227.64:15016/login` 均返回200，后端进程正常；检查时后端仓库为 `084c2b9`，本轮只更新前端，没有修改或重启后端，也未推送远程Git。构建日志为 `service/.run/clarification-spacing-build.log`；尚未进行浏览器交互验收。

2026-10-16 21:13，开发机 fullstack `9094c008` 已通过统一 `service/` 入口完成生产构建与前端重启，前端 PID 为 `1971920`。前端 7000 登录页、后端 7006 文档和 OpenAPI、本机访问入口 `http://100.92.227.64:15016/login` 均返回 200。检查时后端仓库为 `de2579d3`，后端主 PID 为 `1406958`；本次未修改或重启后端，未推送远程 Git。

异步消息的待发送队列属于另一项交互，见[异步协作](/semantic/entities/projects/darpa/agent/async-messaging.md)。
