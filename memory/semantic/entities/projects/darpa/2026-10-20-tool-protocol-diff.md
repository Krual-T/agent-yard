---
type: Research Record
title: DARPA 37 个工具的公开协议逐项对照
description: DARPA 的 37 个工具可以沿用现有公开协议，用共同对象引用解决目标识别、预览和跨调用去重，同时保留各工具对成功、计数和阅读范围的定义。方案基于后端 `738bf369` 完成源码审阅，尚未实施和运行验收。
status: draft
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/semantic/entities/projects/darpa/2026-10-20-tool-protocol-diff.md
  title: DARPA 37 个工具的公开协议逐项对照（重写前全文）
---

# DARPA 37 个工具的公开协议逐项对照

在 DARPA 后端 `develop@738bf369`，工具已经掌握不少界面需要的信息，但公开字段筛选会丢掉目标身份、阅读范围和操作收据。最明显的是 10 个 Wiki 工具，公开输入全是 `{}`，部分结果也只剩空对象。我逐项对照了 37 个工具，建议保留 `ToolExecutionPayload`，只调整后端向界面提供的 `input/output`。模型调用参数、原始结果、执行调度和数据库结构都可保持原样。

### 怎样识别同一个对象

共享的 `ToolObjectRef` 用 `label/category` 展示名称和类别，`key` 由已有身份和资源作用域组成，`content` 提供实际打开位置。知识文档按知识库和文档 ID 去重，`chunk_id` 只决定打开哪个片段。文件身份限于所属会话，`file_id` 须经 Workspace 公共 catalog 解析或登记。新文件写入前可以只显示名称，确认交付后才标记 `delivery:true`。智能体沿用 `agent_id`，提问和任务板保留专用交互。

### 怎样解释工具做了多少工作

- 文件和图片按执行端确认的成功对象计数，Skill 准备动作单列。`glob` 最多返回 200 项。`grep` 要公开 `output_mode`，三种模式分别统计文件数、匹配次数或命中行数。
- 搜索、恢复搜索记录和阅读正文分别统计。网页部分失败时保留逐项状态与成功、缺失数量。人物检索最多返回 20 处命中，公开出处另计。`738bf369` 的 DARPA 检索可混合项目、公告和文档，后续 `49092423` 的检索示例已改用只统计文档的口径。
- Wiki 阅读保留同名候选、版本、`already_seen` 和续读位置。改名改变 slug，页面身份和标题不变。替换次数、实际改写入链的页面和问题状态各自展示，问题查询保留业务游标 `next_cursor`。

### 聊天摘要能支持哪些判断

Cell JSONB 保存完整公开结果，SSE 和历史列表最多预览 4 项。只有每项都有规范 `key`，且预览长度等于本次相应计数，前端才有足够信息跨调用去重。详情沿用原接口，补齐文件和问题展示，站点图标也要改读 `content.url`。独立审阅已核齐 37 项，真实文件打开、摘要重放、详情分页及部分失败等场景仍待运行验证。

延伸阅读　[DARPA 工具展示公共字段设计推演](/semantic/entities/projects/darpa/2026-10-20-tool-display-design-walkthrough.md) · [DARPA 改后全部工具协议与展示示例](/semantic/entities/projects/darpa/2026-10-21-tool-protocol-examples.md)

[《DARPA 37 个工具的公开协议逐项对照》的完整记录和引用](/archive/records/semantic/entities/projects/darpa/2026-10-20-tool-protocol-diff.md)
