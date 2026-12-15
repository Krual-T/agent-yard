---
type: Note
title: "DARPA Agent 角色、资源与平行对话"
description: "Agent 角色边界、工具展示与材料阅读器；2026-10-23 Toaster 修复已合并部署，普通 Markdown 经前端代理上传解析成功，先前 400 尚未复现"
status: stable
generated:
  by: agent:jarvis
  at: "2026-12-15T20:44:15+08:00"
sources:
  - id: attachment-main-deployment-20261023
    resource: command://ssh/fayu-dev-tsk/2026-10-23-benchmarking-main-deployment
    author: process:codex
  - id: attachment-live-markdown-upload-20261023
    resource: command://ssh/fayu-dev-tsk/2026-10-23-attachment-live-markdown-upload
    author: process:codex
  - id: attachment-toast-fix-pr-20261023
    resource: https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/36
    author: process:codex
  - id: owner-attachment-upload-symptom-20261023
    resource: conversation://codex/01a16906-c5ad-75e2-9d01-6c1b0b1f4060
    author: human:tang-shaokun
  - id: attachment-toast-provider-inspection-20261023
    resource: git://darpa_fullstack/be5aee7b1fa499d4e03d3e1410593a1abc38e85f/frontend/app/providers.tsx
    author: process:codex
  - id: attachment-upload-diagnosis-20261023
    resource: command://ssh/fayu-dev-tsk/2026-10-23-attachment-upload-diagnosis
    author: process:codex
  - id: owner-subagent-expert-icons-20261021
    resource: conversation://codex/01a15eb3-fc9c-71c2-af1d-5bede8ce7b6a
    author: human:tang-shaokun
  - id: owner-ui-polish-20261021
    resource: conversation://codex/01a15dda-2260-7db3-8071-8524d1e34007
    author: human:tang-shaokun
  - id: ui-polish-frontend-20261021
    resource: git://darpa_fullstack/06f9b201/frontend/components/agent-chat/workspace-panel.tsx
    author: agent:jarvis
  - id: preview-loading-layout-20261021
    resource: git://darpa_fullstack/0cea261e/frontend/components/document-reader/pdf-reader.tsx
    author: agent:jarvis
  - id: citation-no-background-20261021
    resource: git://darpa_fullstack/5ed48e17/frontend/components/agent-chat/workspace-markdown.tsx
    author: agent:jarvis
  - id: subagent-list-boundary-20261021
    resource: git://darpa_backend/034c401b/app/modules/agent/harness/tools/list_agents.py
    author: agent:jarvis
  - id: owner-ui-preview-20261021
    resource: conversation://lifekernel/2026-10-21-darpa-ui-preview
    author: human:tang-shaokun
  - id: owner-tool-object-references-20261021
    resource: conversation://codex/01a15815-a4d2-7da3-a53b-5c41e5c78511
    author: human:tang-shaokun
  - id: owner-benchmarking-visual-experts-20261021
    resource: conversation://codex/01a15cc1-1844-7922-933c-d0be4c954e54
    author: human:tang-shaokun
  - id: deepseek-vision-guide-20261021
    resource: https://api-docs.deepseek.com/zh-cn/guides/vision/
    author: organization:deepseek
  - id: image-input-live-reproduction-20261021
    resource: command://ssh/fayu-dev-tsk/2026-10-21-darpa-image-api-repro
    author: agent:jarvis
  - id: benchmarking-visual-experts-implementation-20261021
    resource: git://darpa_backend/7429a68c/app/modules/agent/applications/benchmarking/assistants/main/definition.py
    author: agent:jarvis
  - id: owner-image-zoom-and-captions-20261021
    resource: conversation://lifekernel/2026-10-21-darpa-figures-and-captions
    author: human:tang-shaokun
  - id: benchmarking-chart-role-inspection-20261021
    resource: command://ssh/fayu-dev-tsk/2026-10-21-benchmarking-chart-role-3043ca08
    author: agent:jarvis
  - id: benchmarking-chart-test-20261021
    resource: http://localhost:7000/simulator/blueteam/benchmarking?thread=3043ca08-61ce-4152-92c8-12dad0503cae
    author: human:tang-shaokun
  - id: owner-reader-controls-20261021
    resource: conversation://codex/01a15ca3-e11e-7811-bb73-854d1874f48b
    author: human:tang-shaokun
  - id: reader-controls-implementation-20261021
    resource: git://darpa_fullstack/6c7aa85c/frontend/components/agent-chat/knowledge-source-preview.tsx
    author: agent:jarvis
  - id: knowledge-document-results-20261021
    resource: git://darpa_backend/d592421a/app/modules/agent/harness/presentation/tool_details.py
    author: agent:jarvis
  - id: knowledge-document-affiliations-20261021
    resource: git://darpa_fullstack/d2c328c5/frontend/components/agent-chat/knowledge-source-affiliations.tsx
    author: agent:jarvis
  - id: owner-blueteam-entry-order-20261021
    resource: conversation://codex/01a15c5c-a491-77c3-8c3a-51b83c5fdb22
    author: human:tang-shaokun
  - id: blueteam-entry-order-implementation-20261021
    resource: git://darpa_fullstack/005b6209/frontend/app/(demo)/simulator/blueteam/page.tsx
    author: agent:jarvis
  - id: blueteam-entry-order-pr-20261021
    resource: https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/17
    author: agent:jarvis
  - id: owner-benchmarking-subagent-icons-20261021
    resource: conversation://codex/01a15c26-37f8-7322-9171-c38ab0f6734d
    author: human:tang-shaokun
  - id: agent-reference-wait-display-20261021
    resource: git://darpa_fullstack/4973aa81/frontend/components/agent-chat/tool-presenter.ts
    author: agent:jarvis
  - id: owner-wait-agent-details-20261021
    resource: conversation://codex/01a15c97-1255-7e40-940d-c112e98d3baa
    author: human:tang-shaokun
  - id: owner-benchmarking-welcome-style-20261021
    resource: conversation://codex/01a15c97-1255-7e40-940d-c112e98d3baa
    author: human:tang-shaokun
  - id: benchmarking-welcome-style-implementation-20261021
    resource: git://darpa_fullstack/c9c30db0/frontend/components/agent-chat/agent-chat-page.tsx
    author: agent:jarvis
  - id: benchmarking-welcome-title-implementation-20261021
    resource: git://darpa_fullstack/4d3908d4/frontend/lib/agent/applications.ts
    author: agent:jarvis
  - id: benchmarking-welcome-heading-implementation-20261021
    resource: git://darpa_fullstack/41201a1e/frontend/components/agent-chat/message-list.tsx
    author: agent:jarvis
  - id: benchmarking-ui-pr-20261021
    resource: https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/19
    author: agent:jarvis
  - id: wait-agent-details-implementation-20261021
    resource: git://darpa_fullstack/83d46837/frontend/components/agent-chat/tool-default-view.tsx
    author: agent:jarvis
  - id: knowledge-reader-continuous-scroll-20261021
    resource: git://darpa_fullstack/f70c451e/frontend/components/document-reader/pdf-reader.tsx
    author: agent:jarvis
  - id: knowledge-reader-implementation-20261021
    resource: git://darpa_fullstack/0b19d722/frontend/components/document-reader/pdf-reader.tsx
    author: agent:jarvis
  - id: knowledge-reader-backend-20261021
    resource: git://darpa_backend/9f192a60/app/core/document/preview.py
    author: agent:jarvis
  - id: owner-knowledge-reader-design-20261021
    resource: conversation://codex/01a159a0-1182-7f53-85e8-3dff78413293
    author: human:tang-shaokun
  - id: knowledge-reader-inventory-20261021
    resource: command://ssh/fayu-dev-tsk/2026-10-21-knowledge-reader-readonly-inventory
    author: agent:jarvis
  - id: owner-knowledge-workspace-20261020
    resource: conversation://codex/01a159a0-1182-7f53-85e8-3dff78413293
    author: human:tang-shaokun
  - id: knowledge-workspace-implementation-20261020
    resource: git://darpa_fullstack/7b2850fb/frontend/components/agent-chat/workspace-panel.tsx
    author: agent:jarvis
  - id: knowledge-original-preview-20261020
    resource: git://darpa_fullstack/92e5fb24/frontend/components/agent-chat/knowledge-source-preview.tsx
    author: agent:jarvis
  - id: owner-conversation-navigation-20261020
    resource: conversation://codex/01a1577f-37d1-7003-b583-6a1552b248a1
    author: human:tang-shaokun
  - id: conversation-navigation-implementation-20261020
    resource: git://darpa_fullstack/7c0f2d37/frontend/components/agent-chat/conversation-navigation.tsx
    author: agent:jarvis
  - id: sandbox-capacity-source-inspection-20261019
    resource: command://ssh/fayu-dev-tsk/2026-10-19-sandbox-capacity-inspection
    author: agent:jarvis
  - id: sandbox-test-resource-inspection-20261019
    resource: command://ssh/darpa-test/2026-10-19-sandbox-resource-inspection
    author: agent:jarvis
  - id: sandbox-technology-discussion-20261019
    resource: conversation://lifekernel/2026-10-19-darpa-sandbox-capacity
    author: human:tang-shaokun
  - id: owner-application-model-selection-20261017
    resource: conversation://codex/01a1478e-531e-7d91-8451-8c5dcee1664b
    author: human:tang-shaokun
  - id: application-model-selector-audit-20261017
    resource: /episodic/2026/10/17/investigations/darpa/2026-10-17-application-model-selector-audit.md
    author: process:codex
  - id: owner-agent-selection-20261016
    resource: conversation://codex/01a144c0-3e00-75c0-a75c-aa3ef1ab74fe
    author: human:tang-shaokun
  - id: agent-ui-composition-20261016
    resource: command://ssh/fayu-dev-tsk/2026-10-16-agent-ui-composition
    author: system:jarvis
  - id: agent-composer-hover-20261016
    resource: command://ssh/fayu-dev-tsk/2026-10-16-agent-composer-hover
    author: system:jarvis
  - id: agent-file-references-20261016
    resource: command://ssh/fayu-dev-tsk/2026-10-16-agent-file-references
    author: system:jarvis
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
    resource: /semantic/entities/projects/darpa/2026-10-15-agent-tool-display.md
    author: system:jarvis
  - id: owner-tool-display-constraints-20261016
    resource: conversation://codex/01a13fd1-8351-7761-86e9-0bea7ccb5603
    author: human:tang-shaokun
  - id: tool-group-summary-implementation-20261016
    resource: /semantic/entities/projects/darpa/2026-10-16-tool-group-summary-design.md
    author: system:jarvis
  - resource: git://lifekernel/263ccb9/wiki/projects/darpa-dev-environment.md
    author: process:codex
  - id: assistant-prompt-resources-20261013
    resource: /semantic/entities/projects/darpa/2026-10-13-assistant-prompt-resources.md
    author: system:jarvis
  - id: manuscript-inspection-20261013
    resource: /semantic/entities/projects/darpa/prompts/datgs-writing-tools.md
    author: system:jarvis
  - resource: git://lifekernel/263ccb9/wiki/projects/darpa-benchmark-retrieval-model.md
    author: process:codex
---

# DARPA Agent 角色、资源与平行对话

2026-10-17 本次实现将业务应用 `test` 改名为 `general`，应用定义包括 general、persona、benchmarking。异步协作另见[消息机制](/semantic/entities/projects/darpa/agent/async-messaging.md)。

## 核心对话、工具展示与应用界面

2026-10-16，汤少坤确认共用核心对话、应用可替换样式的方向后，明确要求“开始改”。前端 `d146b74c` 与后端 `560f5b93` 已分别合入开发机两仓库的 `develop`；完整实现、验证结果及限制见[工具展示改造记录](/semantic/entities/projects/darpa/2026-10-15-agent-tool-display.md#实施结果2026-10-16)。[本人要求与实施会话](conversation://codex/01a13fd1-8351-7761-86e9-0bea7ccb5603)

本人确认的展示要求：资料按名称和数量显示，网站来源可显示小图标；文件阅读、写入沿用后端公开文件名；智能体操作显示类型名称并绑定真实 ID，统一在悬停时显示任务简述，点击时跳转；连续工具调用折叠，兼顾非编程用户、企业内部信息保护及页面性能。2026-10-16 验收过程中本人进一步明确：手动滑到最底部就自动恢复跟随，不要求点击“回到最新”；参考截图中的悬浮入口平时显示省略号，悬停时显示向下箭头。

同日本人以 Codex 录屏确认文件工作区样式：子智能体与各文件共用一排标签，目录位于最右侧并能独立收起，正文保留主要阅读空间；放大、还原和收起按钮有中文悬停提示。对话滚动条更细、更淡，底部由输入区域遮挡；工作区分界线平时是细灰线，悬停后整条加粗并显示左右拖动光标。前端 `7aefaeaa` 已合入开发机 `develop` 并构建启动，默认对话、对标应用和平行对话复用共享文件工作区与输入区域布局；类型检查、Lint、4 项文件链接回归、生产构建及真实页面交互通过。详细实现与验收范围见[工作区与滚动界面记录](/semantic/entities/projects/darpa/2026-10-15-agent-tool-display.md#文件工作区滚动条与分界线2026-10-16)。

当前实现的职责分工：

| 对象 | 职责 |
| --- | --- |
| `AgentChatPage` 与 `useAgentChat` | 共用会话、流式事件、文件及智能体导航；页面允许应用覆盖欢迎区、建议问题、消息列表和输入框 |
| 应用配置与输入区域 | `/agent` 从后端目录取得应用、助手名称与能力；`applications.ts` 保留专用页面配置。`ConversationInput` 连接共享草稿逻辑与提问卡片，`ChatComposer` 通过 children 组合智能体、联网和知识库控件 |
| 工作区交互 | `useChatWorkspace` 共用文件打开、子智能体选择、标签切换与切换会话后的状态清理；页面分别决定布局 |
| 消息导航与滚动 | `MessageList` 统一装配导航，`ConversationViewport` 提供所属容器，`useConversationScroll` 管理定位、历史阅读位置和自动跟随；每个对话实例独立维护阅读状态 |
| `ToolPresenter` 与 37 个工具注册 | 根据后端明确的对象引用与业务结果，通过 `getOutcome/getSummary/getDetails/getHover/getAction/getPlacement/getGroupContribution` 生成展示与组贡献；已有 Presenter 可以复用 |
| 工具注册表与 React View | 注册 `{ presenter, View }`；组件负责布局、样式与交互，应用可覆盖 View，语义和公开边界共用 |
| 智能体引用 | 按真实 ID 显示后端公开类型名称、稳定实例后缀、任务简述和当前状态，点击选择对应工作区 |
| 子智能体概览／子智能体卡片 | 右上角所有实例的概览／其中单个实例摘要；与引用共用派生目录 |
| 子智能体工作区 | 显示选中子会话的公开过程与结果，移除内部协作原文区域 |
| 会话展示层 | 助手说明与后续工具构成执行段；每个 turn/revision 完整结束时自动收起本轮过程一次，按展示规则保留用户消息与最后执行段；连续工具超过 3 个单独折叠，进行中摘要循环轮换 |

智能体实例来自现有 agents 与历史委派关联，不依赖工具行挂载；当前状态只读 agents，旧子时间线不覆盖新一轮状态。工具调用结束与智能体任务结束分别表达，等待超时不显示为任务成功，停止处理中与确认停止区分。

### 附件上传无反馈排查（2026-10-23）

汤少坤反馈选择附件后没有任何反应，文件后缀“应该是 `.md`”，要求由子智能体排查。[本轮会话](conversation://codex/01a16906-c5ad-75e2-9d01-6c1b0b1f4060)

子智能体确认 `frontend/hooks/use-agent-chat.ts` 在上传失败时调用 `toast.error()`，当时全局 Provider 缺少 `Toaster` 导致错误提示不可见。已在 `frontend/app/providers.tsx` 挂载现有组件，提交 `577ed612`，通过 `yx` 创建 [前端 PR #36](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/36)。ESLint、完整 TypeScript 检查及真实 Providers 渲染通过。同日按本人要求以 `no-fast-forward` 合入 `main`，合并提交 `f7f211ef`，并与后端能力精简一起更新开发服务。

经本人授权读取运行进程持有的日志，确认 22:20:08 和 22:20:16 两次 `POST /api/agent/attachments` 返回 HTTP 400，均非本轮子智能体的诊断请求；该阶段附件表没有当日新增记录。日志没有保存 400 响应正文，具体拒绝原因仍待对应请求的 `detail` 确认。

本人随后授权构造 Markdown 并使用指定账号实际上传。通过正式前端 `login()`、`uploadAttachments()` 和 `waitForAttachments()` 调用运行中的 `http://127.0.0.1:7000`，上传 `附件上传验证.md`，内容为 169 字节 UTF-8 中文、English 和普通 Markdown。请求经过真实 Next 前端代理返回 HTTP 200，附件 `att_902c372cd468400a80d6c8ba526603c4` 从 `queued`、`parsing` 转为 `available`，错误为空。本次没有经过浏览器文件选择界面，也没有创建对话；普通 Markdown 的上传与后台解析成功，先前两次 400 的具体条件尚未确认。[实际上传](command://ssh/fayu-dev-tsk/2026-10-23-attachment-live-markdown-upload)

正式前端请求经过真实 HTTP multipart 解析，文件字段、文件名和 boundary 正确，错误响应可由前端异常对象保留。后端实际限制为单文件 10 MiB、每批 3 个；排查时前端日志没有代理超限记录。[排查记录](command://ssh/fayu-dev-tsk/2026-10-23-attachment-upload-diagnosis)

23:47 完成当前部署：前端 `main@f7f211ef`、后端 `main@2c2317f8`，均与抓取后的 `origin/main` 一致。通过 `./service/frontend-build.sh && ./service/run.sh` 构建并启动，前端 PID 为 `1399597`，后端管理 PID 为 `1398553`。登录页、后端 docs 与 OpenAPI 均返回 200，鉴权健康检查返回 `healthy`、数据库 `connected`；对标页面返回 200，并包含 `Notifications alt+T` 通知容器。部署后再次上传 169 字节 Markdown，附件 `att_988a9bf79d84452c9237eadfc112ca18` 返回 200 并解析为 `available`，错误为空。本次未重复完整代码回归，也未操作浏览器文件选择界面。[部署验收](command://ssh/fayu-dev-tsk/2026-10-23-benchmarking-main-deployment)

### 对话与工作区八项 UI 优化（2026-10-21）

汤少坤看过可视化示例并补充交互要求后，授权直接修改、合入 `develop` 并重启开发服务，要求逐项核对以下八项。[本人要求与实施授权](conversation://codex/01a15dda-2260-7db3-8071-8524d1e34007)

1. 网页搜索与知识库搜索共用默认无灰底、无边框的扁平资源行；网页来源域名单独展示。
2. 项目、公告归属与文件标题位于同一个 hover 区域。文件标题继续提供摘要，归属文字不触发摘要浮层。
3. 正文引用上标默认及 hover 均无底色，采用紧凑来源浮层，显示标题、来源与查看入口，鼠标可移入并点击。
4. 后端 `list_agents` 工具只返回子智能体，历史工具结果的公开投影同样排除主智能体“专业版”；前端横向排列，空间不足时换行。已通过真实数据库和正式工具调用确认问题及修复，内部调度目录继续包含主智能体。
5. 文件与知识资料预览、PDF 和表格阅读器共用居中的加载文案和动效，并尊重系统减少动态效果的设置。
6. 文件、知识资料和子智能体标签支持跨类型拖动排序。右键菜单仅包含关闭当前、关闭其他、关闭左侧、关闭右侧和关闭全部，操作按屏幕上的实际顺序生效。
7. 工作区图片按实际文件版本获取，正文刷新及无关目录变化不会重复获取图片；题注加粗并居中。
8. 对话及工作区图片均可点击放大；hover 时整图压暗，中央出现“放大查看”，点击整图或中央入口均可打开大图。弹层支持原始尺寸、适应窗口和 Escape 关闭。

前端提交 `06f9b201`、`0cea261e` 与后端提交 `034c401b` 已分别合入开发机两个仓库的 `develop`。前端类型检查、相关 ESLint、图片弹层与标签行为回归、真实前后端集成及正式构建通过；图片回归覆盖版本变化、重复渲染和旧图片资源释放。后端提交检查为 892 项通过、35 项跳过、17 项未选择，覆盖 root-only、主子智能体调用、多级子智能体和实时／历史投影。未进行浏览器交互或视觉验收。

八项优化于 2026-10-21 19:26 首次部署，随后继续完成项目／公告正文入口和引用上标去底色，并整合 develop 的工作区路径与专家图标改动。最新运行版本、验证限制及前后端配套 PR 统一见[工具返回完整性审查的交付记录](/episodic/2026/10/21/investigations/darpa/2026-10-21-tool-return-completeness-audit.md#实际验证与交付状态)。

按本人本次要求，保留 `fayu-dev-tsk:/home/tsk/projects/worktrees/darpa/agent-ui-polish/darpa_fullstack` 及其嵌套 `darpa_backend` 工作树，两者分支均为 `dev/agent-ui-polish`。后续反馈的问题继续在原工作树修复，验证后合入各自的 `develop` 并更新服务。本次保留要求限定于此任务。

### 对标与子智能体界面（2026-10-21）

汤少坤选定 benchmarking 图标候选 A「双六边形相连」（iconfont 36539973），用于对标镜鉴入口、对话页头和欢迎区；simulator 入口沿用其他卡片的绿色，从卡片继承颜色。[本人选择与颜色要求](conversation://codex/01a15c26-37f8-7322-9171-c38ab0f6734d)

同日后续本人直接提供 iconfont「专家.svg」（单人、带领带）与「专家 (1).svg」（双人、带领带），要求替换子智能体概览及对话工具调用中的对应图标。概览标题、概览入口、工作区标签和成员查询工具使用双人图标；单个成员、子会话标题、委派操作及等待详情使用单人图标。两者共用 `frontend/components/icons/agent-icons.tsx`，沿用统一中性色与调用处尺寸，保留附件的原始图形路径和 `0 0 1024 1024` 画布。[本人提供附件与替换要求](conversation://codex/01a15eb3-fc9c-71c2-af1d-5bede8ce7b6a)

替换提交 `3da0ed6a` 已合入开发机 `develop`，两个图形路径与原始附件逐字一致，TypeScript、变更文件 ESLint 和生产构建通过；前端已通过统一入口重启，7000 端口就绪。本次没有进行浏览器视觉验收。[共享图标实现](git://darpa_fullstack/3da0ed6a/frontend/components/icons/agent-icons.tsx)

本人指出 benchmarking 第二条建议会诱导模型假定此前讨论过项目，要求询问有哪些类型的项目；按此要求改为自包含的提问：“DARPA 有哪些类型的项目，各自关注什么问题？”

同日欢迎页样式评审中，本人明确要求保留现有页面布局和输入区的纵向位置，建议问题沿用现有文案，只微调样式，并批准实施。本人进一步要求去掉图标的圆形背景；欢迎图标使用 36px 独立绿色图形，无背景、圆角及内边距，与标题同行居中，说明文字单独排列。三条建议继续纵向展示，采用 12px 圆角、56px 最小行高、10px 行间距及绿色悬停、焦点样式。样式通过应用标记限定在 benchmarking，输入区继续使用原有 footer，说明及建议文案保持原文。前端样式提交 `c9c30db0` 已合入开发机 `develop`，通过类型检查、Lint、19 项相关回归与生产构建，7000 前端及新版样式资源返回 200；未进行浏览器视觉验收。本次没有修改或重启后端。[本人要求与实施授权](conversation://codex/01a15c97-1255-7e40-940d-c112e98d3baa)，[实现依据](git://darpa_fullstack/c9c30db0/frontend/components/agent-chat/agent-chat-page.tsx)

同日后续本人确认欢迎页标题改为「对标镜鉴」，与 simulator 入口名称一致，并采纳 28px 字号、36px 行高，沿用原有字重。标题样式通过应用标记限定在 benchmarking；下方说明、三条建议及布局沿用现有版本。文案提交 `4d3908d4` 与字号提交 `41201a1e` 已合入开发机 `develop`。[本人确认](conversation://codex/01a15c97-1255-7e40-940d-c112e98d3baa)，[文案实现](git://darpa_fullstack/4d3908d4/frontend/lib/agent/applications.ts)，[字号实现](git://darpa_fullstack/41201a1e/frontend/components/agent-chat/message-list.tsx)

同日本人采纳句内文字引用与等待显示建议：子智能体名字使用淡下划线，悬停或键盘聚焦展示名字、任务说明和当前状态，点击仍按真实 ID 打开对应对话；句内引用旁不重复显示状态。正常结束的 `wait_agent` 默认隐藏，不占用工具组摘要，展开过程可查看“等待结束”记录；失败和部分完成保留真实状态，详情随工具组折叠，摘要显示未完成数量，待用户回复的交互继续可见。历史与实时对话共用这些规则，等待结束不代表子智能体任务完成。[本人采纳](conversation://codex/01a15c26-37f8-7322-9171-c38ab0f6734d)，[折叠修复与验证](/episodic/2026/10/21/investigations/darpa/2026-10-21-agent-tool-errors.md)

同日本人批准等待详情的可视化方案并要求实施：等待摘要显示子智能体人数，名称集中在展开后的紧凑无边框列表中；每行使用共享单人图标，右侧显示当前状态，完成状态沿用主题绿色。任务说明通过悬停或键盘聚焦查看，名称继续按真实 ID 跳转。详情根据公开输入中的目标 ID 与会话当前目录生成，历史等待记录也显示当前状态。前端实现 `83d46837` 已合入开发机 `develop`。[本人批准的预览与实施要求](conversation://codex/01a15c97-1255-7e40-940d-c112e98d3baa)，[实现依据](git://darpa_fullstack/83d46837/frontend/components/agent-chat/tool-default-view.tsx)

同日按本人要求创建前端 [PR #19「统一对标镜鉴与子智能体界面展示」](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/19)，涵盖本节的图标、欢迎区、建议、智能体引用、等待展示，以及工具失败折叠与状态组件统一。来源分支为 `user/tangshaokun/20261021_opt_benchmarking_ui`，目标为 `main`，当前没有合并冲突，保持待审阅。最新提交、验证、开发服务状态及短 ID 建议统一见[排查与修复记录](/episodic/2026/10/21/investigations/darpa/2026-10-21-agent-tool-errors.md)。开发与 PR 临时工作树已回收，分支和提交保留。

### 工具执行过程与资料展示

2026-10-16，本人要求单工具在执行中也说明具体对象，并确认“正在等待〈资料调研专家 A〉完成工作”的文案。文件显示公开文件名，知识资料显示授权后取得的标题，搜索显示公开主题，命令显示业务用途；失败和停止保留对象，批量部分成功只用成功资料作为代表。此摘要由 `ToolPresenter` 共用，独立工具行、展开内容和并发轮播保持相同语义。标题通过现有 Cell 更新并保留到历史，使用现有数据库结构。字段、示例与实施状态见[单工具具体对象记录](/semantic/entities/projects/darpa/2026-10-16-tool-group-summary-design.md#单工具的具体对象2026-10-16)。[本人确认](conversation://codex/01a13fd1-8351-7761-86e9-0bea7ccb5603)

后端实时和历史返回紧凑摘要，资料等完整结果在展开后通过授权详情接口分页读取，每页 20 条；内部 prompt、协作通信正文及原始日志不进入普通客户端。工具文件引用使用后端确认的 Workspace catalog `file_id`，正文文件链接继续由已有正文链接功能处理。网页图标从引用的 `content.url` 取得已授权来源站点，读取固定 `favicon.ico`，限制公共 IP、大小、超时及并发，缓存后提供；失败显示通用网站图标。2026-10-20 核查时，主会话历史已使用每页三轮的分页读取；未提供分页回调的消息列表按最近 20 轮分段挂载。

首次工具展示改造完成时，开发环境运行前端 `d146b74c`、后端 `560f5b93`，两个 HTTP 入口正常；后续工作区和启动修复版本见相应记录。前端 16 项行为测试、TypeScript、相关 ESLint 和生产构建通过；后端门禁 governance 44 passed、业务 557 passed／5 deselected。真实页面已验证：回复中上滑暂停、只需手动滑到底部就恢复并持续跟随到结束；圆形按钮省略号 hover 变箭头；连续工具折叠、同类型双智能体分别跳转、文件预览、稿件检查摘要，以及历史来源 20+16 分页。当次开发机外网站点 DNS 解析超时，真实网页图标验收确认的是通用图标回退；沙箱命令调用也返回不可用，文件读写与稿件检查正常。这两项环境现象不视为全功能通过。图片用途分类仍缺少可靠字段，保留公开图片引用。

2026-10-16 后续排查确认沙箱不可用的直接原因为缺少 `sandbox_network` 和代理容器，镜像及 Docker 本身正常。现已恢复网络和健康代理，并将依赖准备接入统一启动流程；真实容器内命令执行及代理端口连接通过。当前启动、停止规则与验证记录见[开发环境](/semantic/entities/projects/darpa-dev-environment.md#后端统一启动与停止2026-10-16)，修复前证据见[沙箱排查记录](/semantic/entities/projects/darpa/2026-10-15-agent-tool-display.md#沙箱不可用原因排查2026-10-16)。

### 工具公开引用与展示（2026-10-21）

汤少坤明确要求后端封装业务逻辑，前端使用文字和明确的业务属性，尤其不应靠特殊匹配识别 Skill；随后授权实施全部工具展示改造，并提出投影 Cell 是否应改称 `render_cell` 的问题。[本人要求与实施授权](conversation://codex/01a15815-a4d2-7da3-a53b-5c41e5c78511)

后端通过 `EventProjector`、各工具 `ToolProjector` 及公开筛选链提供共同引用：`label`、`category`、可选 `key`、可选 `content`。内容定位支持 Workspace 文件、网页及知识资料；Skill 分类来自当前角色的挂载与注册配置，不提供内容入口，也不计为业务资料阅读。仅成功 write/edit 交付文件提供 `delivery:true`。各工具仍保留明确的业务字段，Cell 执行状态及智能体任务状态继续由现有位置表达。

前端覆盖 34 个 Harness 工具和 3 个 benchmarking 工具，复用 `{ presenter, View }` 注册与专用交互。完整公开结果保存到既有存储，聊天预览最多四项，资料详情按需分页，并增加 Wiki 问题详情。引用继承字号、行高和基线，移除纵向 padding；文件按 `file_id` 打开，知识资料按明确 ID 打开。Wiki 阅读使用实际返回片段数，排队消息显示已提交，等待展示遵循前述等待记录规则。本人要求保持已有样式，技能及文件操作使用单行展示，阅读行数不显示；其他样式调整先讨论。

实现保留 `EventProjector` 和 `ToolProjector` 命名，前端 View 负责 render。全部协议、边界示例、最终提交与验证状态集中维护在[37 个工具公开协议示例](/semantic/entities/projects/darpa/2026-10-21-tool-protocol-examples.md)。

同日按本人后续要求，完成 PR #43 前后全部 37 个工具的返回信息核对，并区分模型原始结果与前端公开结果。项目／公告正文入口、KB ID 的用途和模型可见性、suggested_path 的展示取舍，以及评测证据范围统一见[工具返回完整性审查](/episodic/2026/10/21/investigations/darpa/2026-10-21-tool-return-completeness-audit.md)。后续正文入口与扁平来源行修复已合入 develop 并更新服务，查询继续使用业务 ID；配套 PR 与验证范围在该记录维护。

### 共享消息导航（2026-10-20）

汤少坤要求把截图中的对话导航做成底座能力，通用 Agent、对标应用和平行对话共同生效，并明确这是开发架构的要求。[本人要求](conversation://codex/01a1577f-37d1-7003-b583-6a1552b248a1)

三个入口共用 `MessageList`，由它从当前 `ChatTurn[]` 派生每条公开用户消息的导航条目。`ConversationNavigation` 通过 portal 挂在所属 `ConversationViewport`，提供刻度、提问及公开回复预览、当前位置和键盘定位。`useConversationScroll` 负责跳转并暂停自动跟随，历史加载沿用已有分页与位置恢复。每个对话独立维护阅读状态，业务页面无需增加应用分支；子智能体列表保留原有布局。存在更早历史时直接显示导航，使每页三轮的首次加载也能使用历史入口。

前端实现提交 `7c0f2d37`、验证文档提交 `1c07a884` 已合入开发机 `develop`，并通过统一 service 入口构建、启动 7000 前端，运行源码为 `1c07a884`。后端源码为 `44cff99b`；前端登录、后端文档与 OpenAPI 入口均返回 200。48 项相关回归、TypeScript、ESLint 和生产构建通过；正常浏览器已连通开发入口，但停留在登录页，导航交互尚未验收。设计与验证范围见仓库 `frontend/components/agent-chat/conversation-navigation.md`。[实现依据](git://darpa_fullstack/7c0f2d37/frontend/components/agent-chat/conversation-navigation.tsx)

### 知识库来源工作区（2026-10-20）

汤少坤要求点击 AI 对话中的知识库结果后，在右侧工作区标签中打开原件，一份原件对应一个标签页。“公告附件”等材料标签紧跟文件名，对话来源卡片也显示相同标签；来源摘要在悬停时显示。[本人要求](conversation://codex/01a159a0-1182-7f53-85e8-3dff78413293)

正文引用和工具结果中的知识库材料链接共用工作区入口。每份材料按知识库与文档 ID 复用标签，标签名读取原件文件名；再次点击同一材料保留已有原件预览及阅读位置。材料、文件和子智能体共用标签栏，支持切换、关闭、放大与收起；切换会话时清理工作区选择。通用 Agent、对标应用和平行对话共用此能力，子智能体对话继承相同入口。[实现依据](git://darpa_fullstack/92e5fb24/frontend/components/agent-chat/workspace-panel.tsx)

工作区直接展示原件与下载入口，复用知识库的鉴权资源预览；支持 PDF、图片及文本，其他格式显示下载提示。原件标题行和来源卡片复用 `DocumentTags`，通过现有文档接口读取材料类型并共享 SWR 缓存，历史来源也可显示当前材料标签。卡片的来源摘要通过文件名悬停或键盘聚焦显示，使用接口提供的摘要文本。工作区代码按需加载，只请求文档信息、资源清单和原件内容。[实现依据](git://darpa_fullstack/92e5fb24/frontend/components/agent-chat/knowledge-source-preview.tsx)

首次工作区入口提交为 `7b2850fb`。本轮原件预览与来源卡片调整提交 `92e5fb24` 已合入开发机 `develop`，通过统一 service 入口构建并重启 7000 前端，运行源码为 `92e5fb24`，Build ID 为 `hpFh_hhRnmD5b7fC_1eYY`。45 项相关回归、TypeScript、相关 ESLint 和生产构建通过；前端登录、后端文档与 OpenAPI 入口均返回 200。后端源码为 `48bf2aa3`，本轮没有修改或重启后端，也没有进行真实浏览器交互验收。[实施与验收会话](conversation://codex/01a159a0-1182-7f53-85e8-3dff78413293)

#### 图片放大与题注（2026-10-21）

汤少坤提供截图，确认模型已能用 Markdown 图片语法在对话区直接展示交付区图片。同一轮反馈中，对话区内嵌图片和右侧工作区图片均缺少放大能力，图中的文字与数值不便阅读。本人要求先记录问题，继续讨论表格与题注。[本人反馈与安排](conversation://lifekernel/2026-10-21-darpa-figures-and-captions)

- [x] 对话区内嵌图片支持放大查看。
- [x] 右侧工作区图片支持放大查看。

同日八项 UI 优化已实现共享 `ZoomableImage`，覆盖对话 Markdown、工作区 Markdown 和原件图片，入口使用整图压暗与中央“放大查看”。题注居中加粗。工作区图片请求依赖稳定的文件解析器和实际文件版本，正文及回调变化不再重新获取 blob；目录变化会核对元数据，图片版本改变时才重新请求并释放旧 object URL。真实 FastAPI、JWT、PostgreSQL、Redis 及 PNG 文件回归确认：连续五次更换回调和正文仍保持一次图片请求；无关目录版本增加不重新请求；图片 mtime 变化后仅增加一次请求。[本人进一步反馈与实施授权](conversation://codex/01a15dda-2260-7db3-8071-8524d1e34007)，[实现与继续修复的工作树](#对话与工作区八项-ui-优化2026-10-21)

2026-10-23，本人确认不再需要独立草稿中的阅读区内连续缩放功能，`workspace-image-zoom` 工作树已回收；草稿保存为可恢复快照。main 继续使用共享 `ZoomableImage`。创建时间、实现差异、本人决定及恢复入口统一见[工作树核查与回收记录](/episodic/2026/10/23/investigations/git-worktrees/2026-10-23-worktree-inventory.md#workspace-image-zoom-核查2026-10-23)。

图表、题注与文件展示已实施：对话和任务 Markdown 共用 `/任务资料/…` 绝对地址，公网图片使用完整 HTTP(S) URL；带题注图片使用 `figure/img/figcaption`，表格使用 `table/caption`。行内反引号中的完整网页链接和已确认的任务文件链接显示为加粗的可点击名称，其余内容加粗，独立代码块保持代码展示。用户通过已有下载按钮选择 PDF/DOCX，系统转换并嵌入图片。实现、验证范围及开发服务版本见[图表与文件输出规范](/semantic/entities/projects/darpa/2026-10-21-figure-table-format-prompt.md)。

本人要求排查规则冲突与冗余并授权修改后，输出规范集中为一份共享 Prompt，包含系统能力、5 条规则和 6 组 few-shot；应用角色、专业角色、Skill 和工具说明中的重复或冲突格式要求已整理。实际角色加载、真实模型格式输出、真实会话文件点击，以及包含中文空格地址、图表题注与来源脚注的 PDF/DOCX 导出均已验证；完整记录集中在上述规范页。

#### 面向用户的文件阅读器（2026-10-21）

汤少坤选定无边框来源列表：整行点击，材料标签紧跟文件名，列表摘要在悬停或键盘聚焦时显示，每条材料不再显示单独的打开图标。每份原件使用右侧独立标签，重复打开复用已有标签；切换时保留阅读状态，关闭时释放文件与请求。阅读器默认适合可用宽度，保持原件比例。同日本人进一步要求原件上下连续滚动，逐页点击翻阅不便。

同日后续讨论，汤少坤确认检索结果只展示和统计去重后的 `documents`。项目与公告作为文件归属显示，悬停归属名称不显示摘要；已有项目或公告分别展示，两者都缺失时省略整行。项目可以根据已有公告关联取得；记录仅保留内部 ID、对应项目或公告已不存在时，也省略该项。文件名继续提供摘要悬停。本人已授权按此实施。[本人要求与实施授权](conversation://codex/01a159a0-1182-7f53-85e8-3dff78413293)

列表与原件阅读器共用 `KnowledgeSourceAffiliations`，从现有知识库资料关系接口读取名称，按知识库共享 SWR 缓存。归属区域使用普通文字，位于文件摘要触发区域之外。[前端实现](git://darpa_fullstack/d2c328c5/frontend/components/agent-chat/knowledge-source-affiliations.tsx)

`search_knowledge` 与旧名称 `search_darpa_knowledge` 的公开结果只使用文档，去重后统一生成数量、来源下标、四项预览与详情分页；旧历史中的项目和公告来源也在读取时过滤。模型原始检索结果和 evidence 保持原有内容。真实开发数据中最近 100 条旧检索记录均通过文档计数检查，例如原先的 21 项会显示为 9 份文档；检查使用只读事务，没有改写历史数据。[后端实现](git://darpa_backend/d592421a/app/modules/agent/harness/presentation/tool_details.py)

相关前端回归 32 项、TypeScript、ESLint 与生产构建通过，最终缺失归属处理另行复验了受影响的四项组件检查。后端提交门禁业务测试 808 项通过、35 项跳过、12 项未选择，覆盖真实 ASGI、JWT、PostgreSQL、Redis 的详情分页、历史和权限行为。未进行浏览器交互或视觉验收。

前端提交 `f76ac7bc`、`d2c328c5` 与后端 `d592421a` 已合入开发机各自的 `develop`，通过统一 service 入口更新开发服务。验收时前端运行整合版本 `986c23d5`，Build ID 为 `vqzEq0dkvI863W4IVSu95`；后端运行版本为 `d592421a`。前端 `7000/login`、后端 `7006/docs` 和 OpenAPI 均返回 200，API 与后台 worker 已就绪。

本人明确原知识库界面只供内部使用，展示效果是“凑合用的”；AI 对话文件阅读页面向用户，需要重新设计布局、排版和交互。文件读取、鉴权、已生成摘要及底层渲染能力可以复用。原件上方显示摘要，默认中文，支持 English 切换及展开收起。[本人确认与实施授权](conversation://codex/01a159a0-1182-7f53-85e8-3dff78413293)

开发机只读盘点共 13,922 份未删除材料，统计同时排除了已删除知识库；本次结果均属于 `darpa` 类型知识库。这是 2026-10-21 开发环境快照，不代表其他环境。

| 原件格式 | 数量 | 已实现的阅读方式 |
| --- | ---: | --- |
| PDF | 4,938 | 自定义工具栏、上下连续滚动、适合宽度、缩放、文字选择、链接和正文搜索 |
| Markdown | 4,712 | 完整正文与 GFM 表格；普通工作区保留相对图片和文件链接 |
| Word | 2,126（DOCX 1,615；DOC 511） | LibreOffice 转换为 PDF 后连续滚动阅读，保留原件下载 |
| TXT | 858 | 完整读取，保留换行 |
| 演示文稿 | 687（PPTX 644；PPT 43） | 按原比例显示 PDF，支持连续滚动与页码定位 |
| 表格 | 594（XLSX 567；XLS 27） | 工作表切换、行列标题，每页 100 行 × 30 列，可按行列翻页 |
| RTF | 6 | 转换为 PDF 后连续滚动预览 |
| IFM | 1 | 特殊格式暂不支持在线预览，提供原件下载 |

唯一 IFM 文件名为 `ae5b791e80e467eb8a48f360ca0a15e1_official_attachments(zip)_DARPAForm601.ifm`，当前 `parse_status=failed`；没有核实其具体格式实现，不能据扩展名推定解析方案。

知识来源与普通工作区共用文件阅读组件；PDF 使用 React-PDF 11.0.0 与 PDF.js 6.3.289，字体、CMap 和 WASM 从站内提供。表格使用 SheetJS 0.20.3，展示文件保存的值和格式化文本，不计算公式，也不保证图表与复杂样式保真。PDF 搜索可跳转到匹配页面，当前不提供词语高亮。Office 预览仍需结合真实材料检查字体和复杂版式。

连续阅读按每页真实尺寸保留位置，仅在接近可视区域时挂载画布。页码随滚动更新，页码输入、正文搜索与原件内链接滚动到目标页；缩放或调整宽度时保留当前页及页内相对位置。[实现依据](git://darpa_fullstack/f70c451e/frontend/components/document-reader/pdf-reader.tsx)

本人补充要求 PDF 阅读区域中的 Ctrl＋滚轮缩放文档。该区域使用原生非 passive 的 wheel 监听取消浏览器缩放，按动画帧合并滚轮变化，并与工具栏共用 50%～300% 缩放范围；普通滚轮继续上下阅读，监听随阅读器卸载清理。Word、PPT 等转换为 PDF 的预览也复用此阅读器。[本人要求](conversation://codex/01a15ca3-e11e-7811-bb73-854d1874f48b) [实现依据](git://darpa_fullstack/6c7aa85c/frontend/components/document-reader/pdf-reader.tsx)

中文摘要复用 `metadata.summary_zh` 中已完成的内容。2026-10-21 盘点得到此类摘要分段 13,921 条，这个数字统计分段，不代表文档数量。English 首次点击时调用现有摘要模型，结果按摘要分段 ID 和正文版本缓存；摘要被修改或重新解析后，旧翻译不再返回，过期生成结果保存时返回 409。轻量摘要接口返回完整中英文快照，不修改原正文或检索索引，权限沿用现有知识库入口。

本人确认摘要展开按钮放在内容底部居中，文案使用“展开／收起”并配上下箭头；收起时底部文字渐隐并轻微模糊，提示还有内容。只有实际排版超过三行时才显示按钮和渐隐，完整显示的摘要没有这些控件；`ResizeObserver` 在容器宽度、文本或语言变化后重新判断。展开后清除渐隐，保留原有最高 35vh 的摘要阅读区域。[本人确认](conversation://codex/01a15ca3-e11e-7811-bb73-854d1874f48b) [实现依据](git://darpa_fullstack/6c7aa85c/frontend/components/agent-chat/knowledge-source-preview.tsx)

工作区预览使用完整文件接口，不受原 48 KiB 文本预览上限影响；Markdown 下载仍保留附带资源的 ZIP 行为。Office 转换使用每次请求独立的临时目录和进程组，HTTP 断连时停止转换并清理文件。

前端 `0b19d722`、后端 `9f192a60` 已合入各自 `develop`，并通过统一入口完成开发服务构建与重启。验收时前端 `7000/login`、后端 `7006/docs` 和 OpenAPI 均返回 200；从知识库实际读取的 PDF、Word、PPT 分别得到 1、1、2 页有效 PDF，中文摘要均返回 200。

TypeScript、相关 ESLint、前端生产构建、来源点击与表格分页测试通过；后端提交门禁为治理 48 项通过、业务 889 项通过／38 项跳过／14 项未选择。验证覆盖真实 Word/PPT 转换、超时和 HTTP 断连清理、长文本与图片完整性、权限和摘要版本。另行调用真实模型的两份测试样本保留了编号、日期、金额和限制条件，并保持引用指令为材料内容；这一验证结果仅适用于本次样本。按项目要求没有进行浏览器视觉验收。

连续滚动提交 `f70c451e` 已合入开发机前端 `develop`，通过统一入口完成前端构建与重启。TypeScript、相关 ESLint 与生产构建通过；本次没有进行浏览器交互或视觉验收。

摘要控制与 Ctrl＋滚轮缩放提交 `6c7aa85c` 已合入前端 `develop`，通过统一入口完成开发前端构建与启动，Build ID 为 `biw7qHG-6utMWJaqIBBpS`。TypeScript、相关 ESLint、六项已有来源工作区与表格回归、生产构建通过，生成样式包含三行高度和渐隐规则。前端 `7000/login`、后端 `7006/docs` 与 OpenAPI 均返回 200；后端当时运行 `49092423`，本次没有修改或重启后端。浏览器实际手势、文字溢出交互和视觉效果尚未验收。

### Sandbox 容量与技术选择（2026-10-19）

汤少坤询问 DARPA 应采用什么 sandbox 技术，认为 Docker 可能过于笨重，并担心超过五个并发会出问题。技术选择仍在讨论，本次只读核查源码与测试机资源，未修改运行配置或执行并发压测。[本人问题](conversation://lifekernel/2026-10-19-darpa-sandbox-capacity)

开发机后端 `/home/tsk/projects/darpa_fullstack/darpa_backend` 的 `develop@ba936aaf` 中，`SandboxSettings.pool_size=5` 限制单进程同时创建 Docker 容器的数量，已创建会话的复用不占创建名额；`global_pool_size=20` 限制同一 Redis 容量集合中的有效会话租约，同一会话续租不增加数量，空闲但租约有效的会话仍占名额。默认 50 的容器保护上限在新建前统计 Docker 中带当前仓库实例沙箱标签、状态为 `running` 的容器，空闲但仍运行的容器也计数；它不是命令并发数。正常情况下会先触及会话上限；租约与实际容器状态不一致时，两者计数可能不同。全局容量代码注明 20 来自 32 GB 部署基线，不能直接作为其他机器的承载保证。单个 Agent Sandbox 默认上限为 1 GiB、1 CPU；`CONTAINER_MEMORY_LIMIT` 和 `CONTAINER_CPU_LIMIT` 配置属于另一个 Code Executor，当前 Agent Sandbox 工厂沿用自身默认值。[源码核查](command://ssh/fayu-dev-tsk/2026-10-19-sandbox-capacity-inspection)

当同一进程已有五个容器处于创建中，第六个需要新建容器的请求会得到 `SandboxPoolFullError`；达到全局容量也会返回可重试错误。`acquire_container`、Harness 的获取入口及 Bash 工具当前直接返回失败，没有在这条调用链中等待空闲名额。另一个容量边界是 `GlobalCapacityManager.acquire_lease` 捕获 Redis 异常后返回放行结果；该检查不能保证在异常期间继续维持全局上限。这些是源码行为，尚未执行故障复现或修改。[源码核查](command://ssh/fayu-dev-tsk/2026-10-19-sandbox-capacity-inspection)

当日升级前的测试机快照：4 vCPU、总内存 7,494 MiB、可用 3,353 MiB，Swap 已用 430 MiB；Docker 当时仅有 Squid，约用 171 MiB，没有会话沙箱可用于观察任务负载。systemd 后端当时从 `319b7f70f2a8-20261013T011829Z` release 运行；其源码也保留五个创建并发的语义。此快照不能证明五个重任务能够稳定并行，也不代表当日后续部署的配置；当前发布与容量配置见[测试环境部署记录](/semantic/entities/projects/darpa/test-deployment-preflight.md)。[测试机核查](command://ssh/darpa-test/2026-10-19-sandbox-resource-inspection)

Jarvis 对自建运行时的判断：Docker 可以继续作为执行基础，以实际命令执行量、内存峰值和 CPU 需求确定容量，并补充有界等待、超时与取消行为。Linux 容器共享内核，同镜像容器共享只读镜像层；镜像大小、单容器资源上限和运行时实际占用分别衡量。若研究移除 Docker 管理层，可评估 NsJail，但需承担文件系统、依赖、网络与会话生命周期管理；若目标是强化不可信代码隔离，可评估 gVisor，其运行时有额外资源开销。[Docker 容器原理](https://docs.docker.com/get-started/docker-concepts/the-basics/what-is-a-container/) [镜像层共享](https://docs.docker.com/engine/storage/drivers/) [NsJail](https://github.com/google/nsjail) [gVisor 性能说明](https://gvisor.dev/docs/architecture_guide/performance/)

同日，汤少坤继续询问企业级选择，并担心 Docker 资源压力。官方资料核查后的候选包括阿里云 Agent Sandbox、E2B、Daytona 和 OpenSandbox。阿里云 Agent Sandbox 支持按需执行、VPC 网络与状态休眠；深休眠释放 CPU 和内存，仅按存储计费，浅休眠仍收取内存费用。E2B 采用 Firecracker microVM，提供云托管、BYOC 与自建单节点 Embed；Embed 要求 Linux x86-64 和 KVM，完整 Private cloud 当时仍标为开发中，不能将这些交付方式视作相同产品。Daytona 提供独立执行节点、身份与会话管理，默认容器可以停止并保留文件，保留进程内存的暂停能力适用于 VM。OpenSandbox 提供自建 SDK、生命周期 API 和 Docker／Kubernetes 后端，Kubernetes 可接入 Fast Sandbox microVM；增加平台管理能力并不保证同机总内存下降。[阿里云计费](https://help.aliyun.com/zh/agent-sandbox/product-overview/billing-overview) [阿里云网络](https://help.aliyun.com/zh/agent-sandbox/network/) [E2B 企业部署](https://e2b.dev/enterprise) [Daytona 状态保存](https://www.daytona.io/docs/en/persistence/) [OpenSandbox 架构](https://github.com/opensandbox-group/OpenSandbox/blob/main/docs/architecture/index.md)

Jarvis 对企业部署的建议：若采用云托管，结合 DARPA 已在阿里云的部署，优先评估阿里云 Agent Sandbox，将执行资源与业务服务分开；若要求自建，评估独立执行节点上的 OpenSandbox，明确需要 microVM 时再比较 E2B Embed。关键收益来自独立算力、按需运行和释放空闲实例。上面的资源快照没有运行中的会话沙箱，无法证明当前内存压力由 Docker 引起；尚无 DARPA 同负载对比或替换决定。

### 蓝队入口顺序与全域问答（2026-10-21）

汤少坤要求在开发机交换“全域问答”和“对标镜鉴”的位置；全域问答继续显示，入口置灰且不可点击，仍允许通过原地址直接进入。模拟器首页配置与蓝队页面均调整为“动态观察、对标镜鉴、项目全景、全域问答”，全域问答复用现有 `disabled` 展示，保留 `/simulator/blueteam/qa` 页面和原有登录要求。[本人要求](conversation://codex/01a15c5c-a491-77c3-8c3a-51b83c5fdb22)

前端提交 `005b6209` 已合入开发机 `develop`，通过统一 service 入口构建并启动 7000 前端，BUILD_ID 为 `dgJyoTzyGNrEdaI1tiXcv`。TypeScript、两处页面 ESLint、生产构建与前后端健康入口检查通过；运行构建的两个客户端文件均包含新顺序与全域问答的禁用配置，原问答页面继续生成。后端源码为 `132701f8`，本轮没有修改或重启后端；未进行浏览器视觉复验。任务工作树已回收，分支与提交保留。[实现依据](git://darpa_fullstack/005b6209/frontend/app/(demo)/simulator/blueteam/page.tsx)

同日按本人要求创建 [PR #17：调整蓝队入口顺序并禁用全域问答入口](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/17)，目标为 `main`。来源分支 `user/tangshaokun/20261021_opt_blueteam_entries` 基于 `origin/main@5b1b2e67`，提交 `aee80fd7` 仅修改两处入口配置；PR 分支 TypeScript、两个页面 ESLint 与差异空白检查通过。云效确认没有合并冲突，当前为待合并状态；PR 工作树保留供审阅。

### 应用入口与智能体选择（2026-10-17）

在二级菜单实现后的讨论中，汤少坤进一步说明：计划借 `/agent` 开发底层共用功能，提供默认实现，让各应用按需覆盖可抽象的部分；本人倾向于该入口不对外，同时表示其具体定位仍不清楚。后续方案应围绕共用能力、默认实现和应用扩展来澄清，具体页面定位与访问边界仍在讨论。[本人补充](conversation://codex/01a1478e-531e-7d91-8451-8c5dcee1664b)

同日后续讨论中，本人明确不希望地址栏显示 `?assistant=benchmarking%2Fdefault`，要求为 `/agent` 左侧会话记录提供独立筛选并展示归属，其他业务页面不显示这些控件。讨论共用对话核心、默认界面与内部调试台的分工后，本人确认“开始改”，同时要求压缩进行中提示“· 可能需要几分钟”。[本人补充要求与实施授权](conversation://codex/01a1478e-531e-7d91-8451-8c5dcee1664b)

后续功能提交 `45b88cfe` 与扩展说明 `53c51e1b` 已合入开发机 fullstack `develop`。`/agent` 以“Agent 调试台”为侧栏标题，默认列出后端目录支持的应用会话；应用／助手筛选与输入框选择独立，条目展示中文归属。通过 `components.Sidebar`、`historyScope`、`conversationScope` 和 `onThreadConfig` 复用并扩展默认界面，共用层不按路由判断业务。实际验证与开发服务状态见[调试台后续改造记录](/episodic/2026/10/17/investigations/darpa/2026-10-17-application-model-selector-audit.md#调试台历史筛选与简洁地址2026-10-17-后续改造)。

2026-10-17，汤少坤要求 `/agent` 采用 application/model 二级菜单，二级对应后端可独立实现的助手，前端无需了解具体 Agent 类型。本人明确名称读取 `AssistantDefinition.name`，`default` 保留作内部标识；只有 `/agent` 显示菜单，其他页面继续固定助手。查看可交互预览后，本人确认“就是这个意思 开始改”，实施采用 `general` 作为通用应用 ID。[本人要求与确认](conversation://codex/01a1478e-531e-7d91-8451-8c5dcee1664b)

两级选项按本人后续要求统一命名为“通用 → 专业版”和“对标镜鉴 → 专业版”，主助手 ID 分别为 `general/default`、`benchmarking/default`。菜单位于发送按钮左侧，向上展开；点击左列应用更新右列助手，点击助手完成选择。平行对话继续要求具体人物，从专用页面进入。

2026-10-17 源码核查：顶层助手的注册、应用归属、会话配置、前端选择和历史筛选都使用完整 `assistant_id`，两个应用下的主助手可以同名。`AssistantDefinition.name` 还用于日志、实例显示名称和协作消息中的发送者称呼，因此并非只供前端展示；子智能体的 `spawn_agent(subagent_type)` 按名称解析，同一 Bundle 的子角色名称须唯一。本次只修改两个顶层助手的名称，子角色和业务 ID 保持原值。前端测试 `b8d1388b`、后端名称 `46603b42` 已合入 `develop`；后端整合版本 `7ec2966f` 于 2026-10-18 00:04 重启生效，实时目录和原 62 条历史读取正常。615 项后端门禁测试及 10 项真实前后端集成场景通过。完整边界见[名称用途核查记录](/episodic/2026/10/17/investigations/darpa/2026-10-17-application-model-selector-audit.md#主助手统一命名为专业版)。

新目录接口 `GET /api/agent/applications` 需要登录，复用应用注册表与 `AssistantManager.list_active()`，返回应用名称、顶层助手 ID 与本地化名称，以及默认联网和知识库能力。后端控制目录可见性，persona 与子智能体不进入通用菜单。前端与新建请求移除固定 ID 清单；请求按真实注册表校验，默认历史查询与标题资格随注册信息处理，同一应用可以提供多个顶层助手。

助手选择保存在当前浏览器标签页的 sessionStorage，不进入 `/agent` 的地址栏；`thread` 等参数保留，已有会话按返回配置恢复助手。切换新会话助手保留对话组件实例、草稿、附件、联网与知识库设置；不支持知识库的助手不发送该 scope。已有会话固定助手。general 默认联网开启，benchmarking 默认关闭。调试台历史按独立筛选范围查询，旧响应不会覆盖新筛选；筛选隐藏当前会话时仍保留内容和名称。其他业务页继续按当前助手与人物隔离。旧 `test/default` 链接能识别为 `general/default`，进入后清除助手参数并保留原会话。

迁移 `20261017_0057` 更新明确保存助手 ID 的会话、恢复配置和 checkpoint metadata 字段；`test/researcher` 同步改为 `general/researcher`。消息正文、父子关系、沙箱与 checkpoint ID 保留。真实 PostgreSQL 升级、恢复和降级测试已通过。前端 97 项测试通过，其中真实后端入口包含 7 个场景；后端门禁 48 项治理检查、723 项业务测试通过，5 项 external 排除；TypeScript、相关 Lint 和正式构建通过。

前端 `7a820e6e`、后端 `e10dd55d` 已合入开发机两仓库的 `develop`，完成迁移并经既有 service 入口重启生效。原 8 个主会话和 2 个子会话保留，所查字段中的旧 ID 清零；鉴权后的后端及前端代理目录、8 个主会话历史读取通过，旧链接响应包含保留 `thread` 的 Next.js 跳转指令。前后端 HTTP 入口正常，未进行浏览器视觉复验或真实模型新对话。完整实现、版本与验收边界见[应用／助手选择实施记录](/episodic/2026/10/17/investigations/darpa/2026-10-17-application-model-selector-audit.md)。

改造前源码核查确认，选择时 URL 仍在 `/agent`，页面变化来自 assistant ID 被用作 React `key`，导致整个对话组件重新创建。原有草稿与附件能够恢复，联网和知识库设置会重新初始化；公开接口当时只有会话内主子智能体查询，没有全局可选目录。这些现象是本次改造的依据。

汤少坤要求继续整理共享组件，并明确对标页面发送 `benchmarking/default`、平行对话同样绑定其智能体 ID，`/agent` 输入区域提供多个智能体选项，界面使用可读名称。[本人要求](conversation://codex/01a144c0-3e00-75c0-a75c-aa3ef1ab74fe)

2026-10-16 的前端提交 `ea146682` 完成应用专用入口与共享对话能力，已合入并构建启动。对标入口使用 `BENCHMARKING_CHAT`；人物入口使用 `PERSONA_CHAT` 并传具体 `persona_id`。当时通用入口采用单层选择，后续由上面的二级目录选择替代。

`useAgentChat` 接收应用入口提供的搜索默认值及知识库能力，移除按 benchmarking、persona ID 判断业务配置的分支。普通对话与平行对话复用 `useChatInput`、`useChatWorkspace` 和 `ConversationInput`；输入框的附件参数整体可选，联网、知识库与智能体选择通过组件组合提供。TypeScript、相关 ESLint、3 项新增组件与工作区回归及 20 项现有提问、引用和文件相关回归通过；这些检查不代表真实模型对话或浏览器交互验收。[实施核对](command://ssh/fayu-dev-tsk/2026-10-16-agent-ui-composition)

同日本人提供参考截图与录屏，要求把智能体选择器移到输入框右侧、发送按钮左边，并修复悬停说明干扰菜单选择的问题。当前布局左侧为附件、联网和知识库，右侧为容量提示、智能体名称与发送按钮；选择菜单向上展开、右侧对齐。选择器使用文字和下拉箭头，悬停显示浅色背景，菜单选项通过背景高亮和选中勾选表达状态，取消覆盖菜单的重复 Tooltip。共享输入框通过 `trailingControls` 接收右侧控件，保留左侧 children 组合。[本人要求](conversation://codex/01a144c0-3e00-75c0-a75c-aa3ef1ab74fe)

前端 `0a072119` 与 `4decab4f` 已合入开发机 `develop`，生产构建通过并已重启 7000 前端，运行版本为 `4decab4f`；后端源码 `65d78378`，本次未修改或重启后端。已实读本人录屏，确认原交互中提示气泡与菜单重叠；修改后的 TypeScript、相关 ESLint 和 3 项已有组件回归通过，前后端 HTTP 入口正常，尚未进行正常浏览器交互复验。[实施核对](command://ssh/fayu-dev-tsk/2026-10-16-agent-composer-hover)

### 文件卡片与正文引用（2026-10-16）

本人提供文件卡片和正文链接截图，确认开始实现：独立交付文件使用随内容确定宽度的紧凑卡片，显示文件图标、名称和类型，长名称换行，整张卡片可点击；正文文件引用使用蓝色文件图标与名称，悬停显示浅蓝圆角底色，保持原行高，不叠加说明气泡。[本人要求](conversation://codex/01a144c0-3e00-75c0-a75c-aa3ef1ab74fe)

`FileReference` 共用文件路径规范化与打开动作，支持替换 View；独立交付入口使用 `FileCard`，正文 Markdown 链接与工具文件引用使用默认行内 View。正文保留链接文字原有格式，点击通过实际目录解析后打开文件预览。文件系统路径由 `findWorkspaceFiles` 处理；Markdown URL 由 `findWorkspaceLinkFiles` 解码并定位。对话中的显式工作区、交付区和附件路径从对应区域解析，文档内的相对链接按文档所在目录解析，保留同名子目录和文件名中的百分号、井号、问号。

前端 `64528796` 已合入开发机 `develop`，生产构建通过，并经既有 service 入口重启 7000 前端；构建后确认源码与该提交一致，运行 Build ID 为 `rmle2Kai_p8jKJrwJVjtw`。后端源码为 `65d78378`，本次未修改或重启后端。前端登录入口返回 200，匿名访问 `/agent` 返回 307 并跳转登录页，后端进程就绪且文档与 OpenAPI 入口均返回 200。TypeScript、相关 ESLint 和 17 项回归通过。使用本人截图中的真实《DARPA边缘低功耗AI技术路线调研.md》验证，6 种中文及 URL 编码链接均唯一定位到同一文件，预览服务成功读取 22,273 字节正文；未进行正常浏览器交互复验。[实施核对](command://ssh/fayu-dev-tsk/2026-10-16-agent-file-references)

### 执行段与后续交互（2026-10-16）

本人确认前端展示语义“执行段”：一段助手说明连同后续工具调用构成一个段。最终确定的折叠触发时机是 turn 完整结束：执行中保持展开，中途插话和助手输出一段话都不触发整体折叠；终态到达且正文打字结束后，只自动收起该 turn/revision 的过程一次。用户消息、最终答复保持可见；没有最终答复时保留最后一个完整执行段。较早执行段中的失败、业务失败和部分成功工具随所属过程收起；最后一个保留段内的失败工具继续显示。用户问答、最新任务板及交付入口保持独立可见。用户手动展开后保持选择，其他轮次的展开状态不变。前端复用现有 Turn、revision 和 Cell 顺序，不新增数据库字段。

连续可展示工具不超过 3 个直接显示，超过 3 个形成紧凑工具组，正文和用户消息划分连续范围。整轮和工具组独立折叠，展开“用时”不会改变内部工具组的选择；收起整轮后再打开，工具组恢复用户原来的展开或收起状态。该选择在会话展示层保存，按轮次、修订和首个工具 Cell 区分，切换会话时清空。折叠组按调用顺序循环展示进行中的工具，每 2 秒切换；完成项移出，新调用追加，右侧显示进行中数量。悬停、键盘聚焦或展开明细时暂停轮换；只剩一项时稳定显示，全部结束后显示简短动作摘要。工具组自身收起时，组内失败和待回答内容保持可见；这项规则受整轮折叠范围约束。

单工具与工具组的箭头统一紧随摘要文字，收起时在悬停或键盘聚焦后显示，展开后向下箭头常显，触屏常显；用时入口的箭头始终显示。当前悬停反馈使用文字加深及 150ms 颜色、箭头过渡，字重保持稳定。鼠标点击收起后移出区域，普通焦点不继续维持悬停外观；键盘焦点通过 `:focus-visible` 保留提示。本人特别要求保留原有黑色文字流光，悬停时加深流光基色并继续动画。菜单与行内引用排版见[交互优化记录](/episodic/2026/10/17/investigations/darpa/2026-10-17-application-model-selector-audit.md#助手菜单与工具悬停优化2026-10-20)。

同日本人进一步明确：工具组展开后全部左对齐，标题、工具行和详情不再逐层增加缩进。前端 `68fb46b4` 已合入开发机 `develop` 并构建启动，正常浏览器实测组标题与四项工具图标的左侧位置相同。

本人随后认可工具组摘要使用“动作＋代表性文件名＋总量”的方向，例如“已阅读《文件名…》等 N 份资料”，名称可以截断；允许“已搜索并阅读了一些资料”等定性表达，进行中可用“正在搜索相关资料”。本人要求整理全部情况并支持新增工具适配，明确混合业务动作最多显示两项合并摘要，其余统一写“等多项操作”，随后授权实现。[本人要求](conversation://codex/01a13fd1-8351-7761-86e9-0bea7ccb5603)

前端 `2a09e92f` 已合入开发机 `develop` 并生产构建、启动。`ToolPresenter.getGroupContribution` 提供动作与成功对象，公共 `summarizeToolGroup` 按身份去重，将搜索与阅读合句、写入与修改合为更新。部分成功保留已确认成果；跨调用对象身份不完整时使用定性数量，搜索命中不进入阅读数量。新工具声明或继承相同贡献结构后自动参与聚合，未知工具沿用通用操作摘要。文件与来源引用独立点击，紧凑名称支持截断及完整名称提示；轮播、黑色流光和手动展开选择继续复用。36 项相关测试、TypeScript、ESLint 和生产构建通过；正常浏览器实测历史摘要、文件打开、四项工具明细、整轮收放后的展开选择及键盘路径提示，前后端 HTTP 入口正常。详细规则和实际验收范围见[工具组摘要实施记录](/semantic/entities/projects/darpa/2026-10-16-tool-group-summary-design.md)。

本人确认的其他要求：子智能体标签通过概览或对话引用点击打开，不常驻；缩短对话滚动条滑块；移除消息操作行耗时，悬停复制或下载任意按钮时，在两按钮右边显示消息发送时间，使用 24 小时制。

前端 `e679b3be` 已合入开发机 `develop` 并生产构建、启动。整体折叠入口为左侧“用时 N 秒 ›”，下方一条灰色分割线；打开后顺序显示模型公开正文和工具组。切换折叠时暂停跟随并保持入口位置。本次 24 项相关测试、TypeScript、Lint、生产构建通过；真实历史会话确认打开整轮时四项工具仍折叠，工具组的手动展开和收起选择均可跨整轮收放保留，模型说明与最终答复完整可见。真实指针悬停确认摘要文字加深、浅灰背景出现、箭头紧随文字，字重保持不变。此前整轮结束与流式滚动验收、旧测试的已知限制见[执行段实施记录](/semantic/entities/projects/darpa/2026-10-15-agent-tool-display.md#执行段折叠与中途输入2026-10-16)。

2026-10-20，依据本人提供的录屏、会话 `ea9d1ffd-ff23-4bc8-8ac3-f5618c140523` 和原始确认对话复核整轮范围。前端 `78195e76` 已合入 `develop` 并构建、重启：较早异常工具随整轮过程收起，共用悬停样式区分鼠标焦点与键盘焦点。23 项相关回归、TypeScript、ESLint 和正式构建通过；前后端 HTTP 入口返回 200。没有进行浏览器视觉验收。

此前 `7c79bc17` 与 `2469195f` 完成的其他交互继续保留：子智能体标签可单独关闭；滑块宽 3 像素、最长 88 像素；发送时间读取消息 `create_time`；停止后立即发送会等待停止确认，失败则恢复草稿与附件。上滑暂停、手动到底恢复跟随的真实验收记录见同一实施记录。

本人方向与实施授权来源为[本次界面改造会话](conversation://codex/01a13fd1-8351-7761-86e9-0bea7ccb5603)，实现尺寸与技术处理由 Jarvis 按该目标确定。

### 改造前的复现依据

2026-10-15，源码中的消息更新会无条件调用底部 `scrollIntoView`，会反复打断向上阅读。本人另外要求移除“正在连接会话更新…”并录制发送衔接。正常 Chrome 的真实录制与每 25 毫秒位置采样确认：连接提示出现和消失造成约 28 CSS 像素位移，完成时新增用时行造成正文约 40 CSS 像素位移；等待状态出现前有约 0.4 秒仅显示用户消息。上述数字属于当次运行，不作为固定延迟。此次实现移除连接提示、让等待状态随乐观用户消息出现，并把用时放到正文后的操作行。

原速 12 秒视频为 `tmp/darpa-chat-transition-20261015/send-transition-12s.webm`，完整视频为同目录 `send-transition.webm`，位置采样为 `final-new-conversation-trace.json`；媒体与原始采样不进入 Git。完整工具调查和实施前源码版本见[改造记录](/semantic/entities/projects/darpa/2026-10-15-agent-tool-display.md)。

## 已确认工程组织

2026-10-13，本人进一步确认 Agent 定义改用完整 `model_id`，六个内置子智能体统一为 `deepseek/deepseek-v4-pro`；应用角色统一在 `assistants/` 下，主角色直接位于 `main/`，专属子角色位于 `subagent/<role>/`。Chat 直接引用内置角色，仅保留增加知识库工具的 `chat/researcher`。本人选择删除 Wiki Fixer 专用角色并保留底层工具；删除前，开发库中的历史会话数量（含已删除记录）为零。本人还确认合并并行的 `Path(__file__).parent` Prompt 定位修改，最终通过 `prompt_paths` 有序列表声明并共享资源。后端提交 `291eaa6`，工作区干净；门禁治理 28 passed、相关业务 450 passed／12 deselected，安装包 18 组渲染对照通过、9 份资源齐全。本人确认本轮按相关测试及提交门禁验收，全量回归已中断，不计为通过。未推送、部署或重启。详见[模型与目录验证记录](/semantic/entities/projects/darpa/2026-10-13-assistant-prompt-resources.md#模型-id应用角色目录与-path-定位验证)。

Harness 提供 Agent 定义基础能力和六个内置子智能体，Applications 定义业务主智能体及专属子智能体，也可复用内置角色。整份 Prompt 可继承复用，共享片段通过静态 Jinja include 展开；后续已采用 `prompt_paths` 有序路径声明。该结构已完成渲染、安装包资源和相关回归验证。

模块已有 `app/modules/agent/AGENTS.md`、Harness、Applications 及各应用的开发说明。本人要求先讨论并确认业务场景再修改，不能只凭当前代码猜业务意图；所有 AGENTS.md 以中文为主体，保留必要英文术语、标识符、路径和命令。

### Benchmarking 数据分析与绘图专家（2026-10-21）

汤少坤明确要求将“数据分析专家”和“绘图专家”开放给 benchmarking。`BenchmarkingAssistant.subagents` 已直接引用 `BuiltinDataAnalystSubAgent` 与 `BuiltinDiagramDesignerSubAgent`，复用内置 Prompt、工具和 Skill。后端提交 `7429a68c` 已合入开发机 `develop`，通过既有 service 入口重启；本次启动主进程为 `182869`，后端文档和 OpenAPI 入口均返回 200。验收时 fullstack 源码为 `f8663403`；并行任务完成前端构建后，7000 登录入口也返回 200。[本人要求](conversation://codex/01a15cc1-1844-7922-933c-d0be4c954e54)，[实现](git://darpa_backend/7429a68c/app/modules/agent/applications/benchmarking/assistants/main/definition.py)

角色验证覆盖父级按名称选择、两个子角色的独立装配、各自 Skill 与命令／文件／图片工具，以及共享 Skill 资源。提交门禁为 48 项治理检查和 731 项关联检查通过，35 项跳过、12 项外部服务测试排除；本次没有发送真实模型请求。开发服务更新前确认没有执行中的会话、排队消息、待处理业务操作或 Taskiq 积压。

此次需求来自“DARPA项目数据可视化测试”会话。排查时的后端版本 `49092423` 只为 benchmarking 配置了 `benchmarking/researcher`、`builtin/synthesizer`、`benchmarking/writer`；两个视觉相关的内置角色已存在，通用应用已引用。`spawn_agent` 只能解析当前助手允许的子角色，独立执行也校验同一角色树。[配置与调用核查](command://ssh/fayu-dev-tsk/2026-10-21-benchmarking-chart-role-3043ca08)

该会话实际创建子会话 `7d9b4f0c-4078-5be7-ae3d-5c9cf9fcdf6d`，保存的角色与运行角色均为 `benchmarking/writer`，公开委派记录显示“写作专家”，任务为“绘制DARPA项目数据图表”。主助手未配置 `bash`，写作专家具有该工具，子会话通过 Python/matplotlib 生成项目周期、资助金额、技术领域时间分布三张图。主子会话随后均完成。[原会话](http://localhost:7000/simulator/blueteam/benchmarking?thread=3043ca08-61ce-4152-92c8-12dad0503cae)

“数据分析专家”加载 `data-viz`，负责统计分析与数据图表，适合上述测试任务；“绘图专家”加载 `diagram-design`，负责 draw.io 架构、流程、关系等非统计结构图。

#### 绘图子智能体错误排查（2026-10-21）

“低功耗边缘AI技术选型报告”会话 `ec9b309c-915b-4364-a9bd-bb7237d9774c` 已实际调用两个新增专家。绘图子会话为 `7a78afbf-afb1-5a11-a795-3ac1f97b6ddf`，角色 `builtin/diagram_designer`，任务“绘制四方向技术路线关系图”；数据分析子会话为 `50aa871c-aa5f-5064-bf4f-4c0cc79ad814`。排查使用公开 Cell、原始 checkpoint、后端日志、源码、真实模型 API 与 Docker 导出；本人随后明确要求复现图片 token 问题并支持 draw.io 在线预览。[用户指定会话](http://localhost:7000/simulator/blueteam/benchmarking?thread=ec9b309c-915b-4364-a9bd-bb7237d9774c)，[排查与实现会话](conversation://codex/01a15cc1-1844-7922-933c-d0be4c954e54)

- **图片传输格式导致 token 膨胀。** `view_image` 正确返回含 `image_url` 的 `ToolMessage`；安装的 `langchain_deepseek.ChatDeepSeek._get_request_payload` 对工具消息列表执行 `json.dumps`，将图片 Base64 作为普通文本发送。两条真实图片消息分别变为 781,796、781,476 字符的字符串。日志中首次看图前后输入由 31,233 增至 569,483 token；第二次看图后 API 返回 400：消息 1,116,222 加预留输出 384,000，共 1,500,222 token，超过 1,048,576 上限。后续继续运行因保留相同历史而重复超限。修复在 `DeepSeekChatModel` 请求转换中保留工具图片内容数组，并继续回传助手思考内容。
- **官方 Base64 内联方式有效。** 图片应放在 `image_url` 内容块数组中，48 MiB 限制约束整个 HTTP 请求体；模型 token 按识别后的文本和图片计算。使用同一张真实 PNG、同一句“读取图片，只回答标题”，关闭 thinking，输出上限 128，在同一个 Flash 模型上测得：字符串形式输入 **538,233 token**，正确图片数组输入 **1,039 token**，约相差 **518 倍**；只有正确格式读出“低功耗边缘 AI 技术路线关系图”。修复后的项目模型类通过真实 `ainvoke` 得到相同的 1,039 token 和正确标题。[官方图片指南](https://api-docs.deepseek.com/zh-cn/guides/vision/)，[真实请求对照](command://ssh/fayu-dev-tsk/2026-10-21-darpa-image-api-repro)
- **Pro 的视觉能力另有限制。** 当次真实测试中，Pro 接收正确 tool 图片数组仅计 88 个输入 token，并反馈 `[Unsupported Image]`；改成 user 图片数组仍无法读取。Flash 的 tool 和 user 图片数组均正确识别。此次传输修复未修改专家的角色模型，实验时两个专家仍使用 `deepseek/deepseek-v4-pro`；不能据此声称 Pro 视觉检查已恢复。原专家在字符串形式输入后声称的“视觉检查通过”缺少有效视觉依据。
- **两次命令失败发生在共享沙箱重建期间。** 原始工具结果为 `Cannot get available container`、`error_code=sandbox_in_use`、`retryable=true`。主子会话共享同一 Sandbox ID；各角色使用各自的 `skill_store_root`，`sandbox_pool.py` 在挂载集合变化时重建容器。日志记录了挂载变化、容器重建以及 `creating=1` 时的获取失败；后续重试校验通过，结果为 0 错误、0 警告。
- **draw.io 导出环境可用。** 真实调用与当前镜像均确认 `/usr/bin/drawio`、`/usr/bin/xvfb-run` 存在。子会话两次成功导出 PNG；期间 DBus 连接错误没有阻止导出。交付区保留 `技术路线关系图.drawio`（11,836 字节）及 PNG（586,016 字节，2000×1883），PNG 文件头及尺寸读取正常。
- **draw.io 预览复用 Docker 渲染。** `WorkspaceFileReader` 将 `.drawio` 交给 workspace 预览接口，按返回的 PDF MIME 复用 `DocumentReader` 的缩放和翻页。后端使用同一 `agent-harness/sandbox:latest` 镜像中的 draw.io 30.2.6 和字体，在独立短命容器中执行多页 PDF 导出；文件和容器在成功、超时、取消后清理。容器使用 `init=True`，共享内存与业务沙箱相同，为 256 MiB，真实原件成功生成 1 页 PDF，解析得到正确中文标题。预览与下载分别返回 PDF 和 draw.io 原件。前端提交 `5527ddd2`、后端提交 `25c35eb2` 均已合入开发机 `develop`。[前端实现](git://darpa_fullstack/5527ddd2/frontend/components/agent-chat/workspace-file-reader.tsx)，[后端实现](git://darpa_backend/25c35eb2/app/modules/agent/sessions/workspace/drawio_preview.py)

验证覆盖图片请求格式、纯文本工具兼容、真实 Docker 多页中文导出、损坏文件、超时与取消清理。后端提交门禁通过 48 项治理检查；关联业务首轮 798 项通过、35 项跳过，唯一失败的 Squid 启动检查单独复测通过，完整门禁重跑为 751 项通过、83 项跳过、12 项外部服务测试排除。跳过和排除不计为通过。前端 TypeScript、ESLint 与生产构建通过；未进行浏览器视觉检查或逐像素比较。

2026-10-21 16:54（Asia/Shanghai）开发服务验收：前端构建为 `b010ca25`，主工作区后续 `f2325479` 仅增加工具展示说明，运行代码一致；后端运行 `25c35eb2`，主进程 `908725`。前端 7000 `/login`、后端 7006 `/docs` 和 `/openapi.json` 均返回 200。使用原会话所有者的真实鉴权，分别通过 7000 代理和 7006 直连读取原件：预览均返回 200、`application/pdf`、1 页、127,876 字节，中文标题正确；下载均返回 11,836 字节 draw.io 原件。重启前确认执行中会话、排队消息、执行租约、业务操作和 Taskiq 积压均为零；4 条等待用户回答的旧记录没有执行占用。

## 平行对话

`persona` 是用户选择 DARPA 人物作为咨询顾问的“平行对话”应用，沿用共用 Harness 和前端对话能力。业务愿景、本人已确认的范围、人物包职责和最新开发准备统一见[平行对话](/semantic/entities/projects/darpa/agent/persona.md)；该页同时保留 10 月 8—14 日的业务确认背景与 2026-10-20 的源码核对结果。

## 通用主 Prompt 与文件交付

2026-10-13，本人与助手逐模块确认通用主 Prompt：角色说明与用户协作、持续推进目标，以及工具、文件和多智能体环境；任务决策改为“与用户协作”，按用户反馈精简，专业表达规则仅作用于对应应用。

工作区交付文件使用 `../交付区/`。相对图片通过鉴权文件接口读取，下载回答和报告携带资源，Word/PDF 导出嵌入图片；正文与附件的交付能力已实现，不能把历史 51 行／1,142 字符当作后续 Prompt 的固定长度。依据见[主 Prompt 与文件交付研究目录](/semantic/concepts/index.md)。

2026-10-13，按本人要求将 DATGS 稿件辅助检查接入 DARPA，字数统计归入同一个 `check_manuscript(file_path)`；本人明确字数统计始终只报告字数，工具只接收文件路径，不设置篇幅目标或达标判断。主助手及写作、审验角色可用，保留七类非阻断疑点提示，支持工作区和 `../交付区/`。提交门禁 946 passed／2 skipped，定向复验 63 passed；全量回归受并行删除工具文件影响中断，不能称为全量通过。服务未重启，正式解析任务未操作。实现、统计口径与验证结果见[稿件辅助检查](/semantic/entities/projects/darpa/prompts/datgs-writing-tools.md#darpa-稿件辅助检查)。

对标应用的角色、方法和上下文分工见[调研与写作](/semantic/entities/projects/darpa/agent/research-and-writing.md)。
