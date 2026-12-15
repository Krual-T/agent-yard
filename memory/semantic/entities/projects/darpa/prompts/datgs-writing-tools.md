---
type: Research Record
title: DATGS 写作工具盘点
description: DATGS 写作体系声明了 27 个工具，DARPA 这次复用了能脱离写作阶段独立运行的稿件检查能力。统一接口 `check_manuscript(file_path)` 返回可见字符数和七类疑点，保留人工判断空间。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/prompts/datgs-writing-tools.md
  title: DATGS 写作工具盘点（重写前全文）
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/system-prompts/darpa-harness-comparison/datgs-writing-tools.md"
  title: "DATGS 写作工具盘点 · original-research-record"
---

# DATGS 写作工具盘点

开发机 DATGS 后端 `38ebda93` 中，写作主助手和全部子角色的工具白名单去重后共 27 项，主助手声明 9 项，运行时还受阶段策略限制。DARPA 已有文件、脚本、图片、网页和协作能力。知识库走自己的接口，学术检索三工具需要接入来源与检索记录，量化查询依赖 DATGS 的表和 MCP 服务，`write_complete_stage` 又绑定写作任务、状态版本及中断确认。普通文件交付已有交付区，无需恢复发布工具。

### 为什么重做字数统计

DATGS 的 `check_markdown_length` 用正则处理 Markdown。同样的“甲乙一二”，正文算 4 个字符，放进两列表格却算 10 个，六个分隔线连字符也算了进去。DARPA 将统计合入只读的 `check_manuscript(file_path)`，用 MarkdownIt 和 BeautifulSoup 解析，表格示例得到 4。标题、正文、标点、数字、英文字母、代码正文和图片替代文字计入，空白、格式符、链接目标、引用标记、HTML 注释及开头的 YAML 元数据排除。

工具返回 `visible_chars`、`status` 和 `groups`，按位置提示中文双破折号、二级及以下标题中的冒号、连续顿号或句号、同一分句多次使用顿号或右箭头，以及缺少匹配表题或图题的情况。正常列举也会命中，工具不判篇幅达标、不核实事实、不改稿。主助手及通用和默认的写作、审验专家均可检查工作区或 `../交付区/报告.md`。

后端提交 `5115bd2` 的定向测试通过 38 项，提交门禁通过 946 项、跳过 2 项、排除 6 项。全量回归期间另一任务删除 `create_subagent_tool`，旧进程按原注册列表加载，27 项报模块缺失后中断。用变更后的代码复验稿件与知识库工具装配等 63 项均通过。提交未推送，服务未重启，正式解析任务未动。

[《DATGS 写作工具盘点》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/prompts/datgs-writing-tools.md)
