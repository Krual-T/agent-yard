---
type: Research Record
title: DARPA 工具展示公共字段设计推演
description: DARPA 后续将工具展示扩展到全部 37 个注册工具。后端负责业务识别、授权和公开结果，前端按工具登记渲染方式，共享对象引用，同时保留每种工具独有的结果含义。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/2026-10-20-tool-display-design-walkthrough.md
  title: DARPA 工具展示公共字段设计推演（重写前全文）
- resource: "conversation://codex/01a15815-a4d2-7da3-a53b-5c41e5c78511"
  title: "DARPA 37 个工具的公开协议逐项对照"
- resource: "https://ai-sdk.dev/docs/ai-sdk-ui/generative-user-interfaces"
  title: "DARPA 工具展示公共字段设计推演 · Vercel AI SDK：Generative User Interfaces"
- resource: "https://www.assistant-ui.com/docs/tools/tool-ui"
  title: "DARPA 工具展示公共字段设计推演 · assistant-ui：Tool UI"
- resource: "https://www.assistant-ui.com/docs/tools"
  title: "工具总览"
- resource: "https://modelcontextprotocol.io/specification/2025-11-25/server/tools"
  title: "MCP 工具协议（2025-11-25）"
- resource: "https://a2ui.org/concepts/catalogs/"
  title: "DARPA 工具展示公共字段设计推演 · A2UI：Catalogs"
- resource: "https://a2ui.org/reference/renderers/"
  title: "DARPA 工具展示公共字段设计推演 · Renderers"
---

# DARPA 工具展示公共字段设计推演

少坤希望后端封装业务逻辑，前端直接使用公开文字和业务属性。最能说明问题的是 Skill。名称改了，技能身份仍应成立，普通文件即使名称含“技能”也应照常打开。身份由后端挂载和注册信息确定，前端读取 `category`，无需匹配中文后缀、引号或路径。

### 名称、身份与打开方式分开

共同引用用 `label` 表示纯名称，`category` 表示业务分类，`key` 表示已确认的规范身份，`content` 提供可用的内容入口，`delivery` 标记实际交付物。所属会话从展示上下文取得。工具文件引用使用后端公共目录确认的 `file_id`，正文相对链接继续走原有路径解析。没有入口的对象显示为文字，仍可凭身份参与统计。Skill 不计入业务资料阅读量。

行内引用继承正文的字号、行高和基线，去掉纵向内边距，避免可点击名称把整行撑高。

### 哪些逻辑值得共用

方案借鉴 assistant-ui 按工具登记 render 的组织方式，沿用 `{ presenter, View }` 注册表，没有引入新依赖。后端 `ToolProjector` 负责授权后的公开事实，工具各自的 `input/output` 保留成功、部分成功、回执及业务数量。前端 Presenter 组织文案和分组，普通工具共享默认组件，提问、任务板等保留专门交互。早期推演的整套 `display` 和 `detail_items` 替换方案未采用，已有完整结果存储、摘要裁剪和详情分页能承担这些职责。

跨调用精确去重要求各次成功对象全部列出且都有规范身份。摘要裁剪后可保留单次可信总量。搜索命中处数、文件数和替换次数各有含义。例如当时 DARPA 的 `wiki_replace_text` 在一页替换五处，修改页数为一。`wiki_rename_page` 修改 slug，标题不变，受影响入链另计。LifeKernel 现行记忆由 Mneme 维护。

### 覆盖与扩展

该轮前端已覆盖 34 个 Harness 工具和 3 个 benchmarking 工具，包括 `get_search_results` 与 10 个 `wiki_*` 工具。角色运行时各取子集。新增工具需声明后端公开结果并登记前端适配，同类展示可复用，新的内容入口需补授权读取和打开方式，新的交互需专用 View。设计复审通过，逐项真实运行和界面尺寸验收未在这次推演中完成。

延伸阅读　[DARPA 37 个工具的公开协议逐项对照](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memorygit://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/semantic/entities/projects/darpa/2026-10-20-tool-protocol-diff.md) · [DARPA 改后全部工具协议与展示示例](/semantic/entities/projects/darpa/2026-10-21-tool-protocol-examples.md)

[《DARPA 工具展示公共字段设计推演》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/2026-10-20-tool-display-design-walkthrough.md)

据后端 develop@738bf369 的源码审阅，知识文档应按知识库和文档 ID 去重，chunk_id 仅用于定位片段，当时检索可混合项目、公告和文档，后续49092423的示例已改为只统计文档。 [DARPA 37 个工具的公开协议逐项对照（合并前）](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memorygit://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memorygit://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/semantic/entities/projects/darpa/2026-10-20-tool-protocol-diff.md)
