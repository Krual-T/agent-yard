---
type: Note
title: DARPA Agent 角色、资源与平行对话
description: DARPA 的通用问答、对标镜鉴和平行对话共用对话核心，由应用配置角色、能力和界面。工具展示依赖后端提供的业务对象，用户可以从回答直接进入原件、交付文件或子智能体对话。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/semantic/entities/projects/darpa/agent/architecture.md
  title: DARPA Agent 角色、资源与平行对话（重写前全文）
- resource: "/semantic/entities/projects/darpa/2026-10-16-tool-group-summary-design.md"
  title: "DARPA 工具组摘要与新增工具适配"
- resource: "/semantic/entities/projects/darpa/prompts/datgs-writing-tools.md"
  title: "DATGS 写作工具盘点"
- resource: "/semantic/entities/projects/darpa/agent/async-messaging.md"
  title: "DARPA 异步子智能体与消息投递"
- resource: "/episodic/2026/10/21/investigations/darpa/2026-10-21-agent-tool-errors.md"
  title: "DARPA 等待工具错误、折叠与智能体状态展示排查"
- resource: "/semantic/entities/projects/darpa-dev-environment.md"
  title: "DARPA 开发机前后端联调环境"
- resource: "/semantic/entities/projects/darpa/2026-10-21-tool-protocol-examples.md"
  title: "DARPA 改后全部工具协议与展示示例"
- resource: "/episodic/2026/10/23/investigations/git-worktrees/2026-10-23-worktree-inventory.md"
  title: "Worktree 回收盘点与开发规则执行链路"
- resource: "/semantic/entities/projects/darpa/2026-10-21-figure-table-format-prompt.md"
  title: "DARPA 图表与文件输出规范及实现"
- resource: "/semantic/entities/projects/darpa/test-deployment-preflight.md"
  title: "DARPA 测试机发布记录"
- resource: "/semantic/entities/projects/darpa/agent/persona.md"
  title: "DARPA 平行对话：愿景、人物包与开发现状"
- resource: "/semantic/entities/projects/darpa/agent/research-and-writing.md"
  title: "DARPA 调研与写作协作"
---

# DARPA Agent 角色、资源与平行对话

## 应用与角色怎么分工

少坤希望在 `/agent` 开发共用能力，业务页面按需替换欢迎区、消息列表和输入框。`AgentChatPage` 与 `useAgentChat` 共管会话和流式事件，各对话独立保存阅读位置，上滑暂停跟随，手动到底恢复。`/agent` 做成了调试台，历史筛选与新会话选人相互独立。通用和对标镜鉴的“专业版”分别用 `general/default`、`benchmarking/default`，默认联网分别开启、关闭。平行对话 `persona` 从专页选择具体人物。

Harness 提供六个内置子角色，应用声明可委派名单。同一组子角色按名称解析，须重名检查。对标最初把统计图交给写作专家，因为名单里缺少视觉角色。后来接入数据分析专家做统计与图表，绘图专家用 draw.io 画结构和关系图。

## 从执行过程读到原件

37 个工具由后端给出公开名称、类别和对象定位，前端共用 `ToolPresenter`，应用可换 View。连续超过 3 个工具时折叠，搜索命中不计入阅读量。整轮结束且正文显示完毕才自动收起过程一次。智能体按真实 ID 跳转，等待结束与任务完成分开显示。

知识检索只统计去重文档，项目和公告显示为归属。聊天预览最多 4 项，详情每页 20 项。每份原件复用一个标签并保留阅读位置。PDF 和转换后的 Office 文档连续滚动，支持 Ctrl＋滚轮缩放至 50%～300%。表格每页 100 行×30 列，读取保存值，不重算公式。

## 三个容易误判的问题

- 绘图排查中，工具图片被序列化成 Base64 文本。同图在 Flash 上改传 `image_url` 数组后，输入从 538,233 降至 1,039 token，标题识别正确。当次 Pro 仍返回 `[Unsupported Image]`。
- `develop@ba936aaf` 的沙箱限制分别是单进程同时创建 5 个容器、全局 20 个有效会话租约、50 个运行容器。第六个并发新建请求直接失败。尚无同负载压测，我倾向先测 CPU 和内存峰值，再决定是否分离执行节点。
- 附件失败无提示源于缺少 `Toaster`。修复部署后，169 字节 Markdown 经前端代理上传并解析成功。此前两次 400 缺少响应正文，拒绝原因仍未知，也未复测浏览器选文件。

延伸阅读　[DARPA 应用／助手二级选择与 general 改名](/episodic/2026/10/17/investigations/darpa/2026-10-17-application-model-selector-audit.md) · [DARPA Agent 与 Prompt 资源重构](/semantic/entities/projects/darpa/2026-10-13-assistant-prompt-resources.md) · [DARPA Agent 对话与工具展示改造记录](/semantic/entities/projects/darpa/2026-10-15-agent-tool-display.md) · [DARPA PR 43 前后 37 个工具返回信息完整性审查](/episodic/2026/10/21/investigations/darpa/2026-10-21-tool-return-completeness-audit.md)

[《DARPA Agent 角色、资源与平行对话》的完整记录和引用](/archive/records/semantic/entities/projects/darpa/agent/architecture.md)
