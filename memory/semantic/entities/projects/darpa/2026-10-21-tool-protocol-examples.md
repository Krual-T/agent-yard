---
type: Research Record
title: DARPA 改后全部工具协议与展示示例
description: DARPA 的 37 个工具统一了公开对象身份、内容定位和结果预览，前端据此展示实际完成的工作。文件、技能、智能体协作和专用交互各自保留原有的业务语义。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/2026-10-21-tool-protocol-examples.md
  title: DARPA 改后全部工具协议与展示示例（重写前全文）
- resource: "conversation://codex/01a15815-a4d2-7da3-a53b-5c41e5c78511"
  title: "DARPA 改后全部工具协议与展示示例"
- resource: "git://darpa_backend/16d820d2/app/modules/agent/harness/presentation/tool_details.py"
  title: "DARPA 改后全部工具协议与展示示例"
- resource: "git://darpa_fullstack/054c31e7/frontend/components/agent-chat/tool-presentation.ts"
  title: "DARPA 改后全部工具协议与展示示例"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/21"
  title: "PR #21「统一工具对象展示与内容入口」"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/43"
  title: "PR #43「统一工具公开对象与内容定位」"
---

# DARPA 改后全部工具协议与展示示例

## 从工具执行到聊天展示

这次改造覆盖 34 个 Harness 工具和 3 个 benchmarking 工具。`EventProjector` 和 `ToolProjector` 将内部事件、模型参数和原始结果转换为公开数据。后端保存完整公开结果，聊天实时事件和历史列表通常只给最多 4 项预览、数量和状态，详情经会话授权后分页读取。前端由注册的 `{ presenter, View }` 负责展示。执行状态留在 Cell 上，运行中或等待用户回答时 `output:null`。

对象用 `label` 显示名称，`category` 标明类别，规范 `key` 用于跨调用去重，`content` 决定能否打开。文件身份须由 Workspace catalog 确认，网页用 URL，知识资料用知识库和文档 ID，片段另带 `chunk_id`。同一文档经不同工具读取仍算一份。预览截断或身份缺失时，保留单次已知数量，跨调用用定性描述。只有成功创建或修改交付物才标 `delivery:true`。

## 摘要要说清做成了什么

搜索、取回来源和阅读原文分别计量。两个网页读成一个时，`result_kind` 为 `partial`，详情保留各自状态。DARPA 知识搜索只统计去重文档。Markdown 写入成功与引用检查的“通过、未通过、未完成”分别表达，引用校验检查格式和来源存在性，论断仍需核对原文。

技能、普通文件操作和文件搜索保持单行。文件名可打开，技能名用文字，技能阅读归入准备过程。冷启动依赖 `SkillManager.validate_all()` 加载注册表，创建 projector 时就要能读取。少坤同意省去试用期旧会话的兼容转换。

智能体沿用 `agent_id`，委派、消息入队、等待超时和任务完成分别展示。提问沿用 `selected`，任务板更新与任务项完成分开。DARPA 当时的 Wiki 工具按页面身份处理跨库同名和改名，问题另用 `issues` 详情。LifeKernel 现行记忆由 Mneme 维护。

45 段 JSON 通过解析，后端整合测试 891 项通过、35 项跳过、12 项排除。开发机最终核验的前端 `b010ca25`、后端 `d22ffd6d` 已运行，前端 #21、后端 #43 创建时待审。浏览器交互和行内引用的视觉效果尚未验收。

延伸阅读　[DARPA 工具展示公共字段设计推演](/semantic/entities/projects/darpa/2026-10-20-tool-display-design-walkthrough.md) · [DARPA 37 个工具的公开协议逐项对照](/semantic/entities/projects/darpa/2026-10-20-tool-display-design-walkthrough.md)

[《DARPA 改后全部工具协议与展示示例》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/2026-10-21-tool-protocol-examples.md)
