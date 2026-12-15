---
type: Research Record
title: "DATGS 写作工具盘点"
description: "研究记录：DATGS 写作工具盘点；适用日期与验证范围见正文"
status: draft
sources:
  - id: original-research-record
    resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/system-prompts/darpa-harness-comparison/datgs-writing-tools.md"
    author: project:lifekernel
generated:
  by: agent:jarvis
  at: "2026-12-15T20:14:31+08:00"
---

# DATGS 写作工具盘点

核查日期：2026-10-13。来源为开发机 `fayu-dev-tsk:/home/tsk/projects/datgs-backend`，提交 `38ebda93`（2026-10-10），工作区干净。本机原有 DATGS 副本停留在 2026-09-14，本次以开发机源码为准。目标是判断 DARPA 可复用的能力；稿件辅助检查的接入结果见末节。服务未重启，正式解析任务未操作。

## 工具范围

从 `server/agent_runtime/assistants/registrants/writing.py` 和 `server/agent_runtime/subagents/definitions/write/*.py` 的 `tool_allowlist` 提取，解析共享常量后去重，共 **27 个工具**。这是主助手和全部写作子角色声明的能力上限；主助手自身声明 9 个，实际运行还受写作阶段策略限制。

| 类别 | 工具 | 用途与 DARPA 当前情况 |
| --- | --- | --- |
| 文件操作 | `read`、`write`、`edit`、`glob`、`grep` | 读写、编辑和查找沙箱文件；DARPA 已有 |
| 执行 | `bash` | 执行数据处理和绘图脚本；DARPA 已有 |
| 图片理解 | `view_image`、`image_reader` | 前者把图片交给当前多模态模型，后者调用独立视觉模型返回文字；DARPA 已有 |
| 用户和子代理协作 | `ask_user_question`、`spawn_agent` | 提问和委派任务；DARPA 已有 |
| 网页资料 | `web_search`、`web_reader` | 搜索和读取网页；DARPA 已有 |
| 知识库资料 | `kb_search`、`list_kb_documents`、`list_doc_chunks` | 检索知识库、列文档、读分块；DATGS 依赖 AlgoRAG，DARPA 使用自己的 `knowledge_search`、`knowledge_read_document`，并非参数完全相同的替换 |
| 引用 | `get_search_results`、`verify_citations` | 按编号回查检索记录、检查及补全稿件引用；DARPA 已有，角色白名单需分别确认 |
| 学术资料 | `academic_source_search`、`identify_paper`、`fetch_paper` | 主题找论文、确认论文身份、获取可访问的全文并转分页 Markdown；DARPA 当前未提供这一组，需要来源配置、外部接口和检索记录适配 |
| 量化数据 | `get_qt_schema`、`execute_sql_query` | 查看量化表结构、查询数据及导出结果；依赖 DATGS 的量化表/MCP 服务，不能仅搬工具文件 |
| 稿件检查 | `check_markdown_length`、`check_manuscript` | 篇幅统计与稿件疑点提示；DARPA 统一通过 `check_manuscript(file_path)` 报告字数和疑点，接入结果见末节 |
| 图表生成 | `render_data_chart` | CSV/XLSX 生成基础折线图、柱状图或散点图；DARPA 当前没有同名工具，已有数据分析专家和绘图脚本能力 |
| 文件发布 | `publish_artifact` | 上传现有文件并返回 URL；DARPA 本轮已经采用交付区与相对路径，不需要为普通交付重新接入 |
| 阶段推进 | `write_complete_stage` | 提交当前写作阶段、检查产物、继续流程或触发确认；绑定 DATGS 写作任务和状态版本，不适合直接接入通用助手 |

## 两个稿件检查工具

### check_markdown_length

参数：`file_path`、可选 `limit`、可选 `min_ratio`。统计非空白可见字符，包含标题、数字、标点和英文字母；目标是排除 Markdown 控制符、链接目标、引用标签等。返回 `visible_chars`，可同时判断超限、未达到最低比例或达标。它不修改原文件，也不按英文单词数统计。

使用角色：写作专家、审验专家、正文修订智能体。

工具文件为 `server/agent_runtime/tools/registrants/markdown_length_tools.py`，调用 `server/agent_runtime/skills/special-report-writing/zh/scripts/count_visible_chars.py`。依赖沙箱路径解析、文件权限和工具结果投影，不依赖写作任务数据库；统计核心只有 Python 标准库，但以正则处理 Markdown。

**实际复现的迁移注意项：**同样的可见内容 `甲乙一二`，普通正文统计为 4；写成下表后统计为 10，分隔线的六个连字符被计入：

```markdown
|甲|乙|
|---|---|
|一|二|
```

建议复用工具接口和篇幅反馈语义，接入前用现有 Markdown 解析器统一计数口径，至少修复表格场景。不要直接把当前结果当成判断所有 Markdown 文稿字数是否超限的可靠依据。

### check_manuscript

参数只有 `file_path`。只读扫描，返回分类、数量、行列位置和短上下文。七类提示为：

1. 中文双破折号。
2. 二级及以下标题中的冒号。
3. 连续两个及以上顿号或句号。
4. 同一分句中两个及以上顿号。
5. 同一分句中两个及以上右箭头。
6. 表格上方缺少匹配规则的表题。
7. 独立图片行下方缺少匹配规则的图题。

使用角色同上。工具文件为 `server/agent_runtime/tools/registrants/manuscript_warning_tools.py`，调用 `server/agent_runtime/tools/scripts/scan_manuscript_warnings.py`，不依赖写作任务状态。

这些规则是中文报告的风格提示；正常列举、标题冒号或没有独立图题的图片也可能命中。工具本身不判定失败、不自动改稿、不检查事实真伪。适合按需接入写作/审阅角色，结果保留为提示。

## 另外两个专用工具的边界

`render_data_chart` 使用 pandas 和 Matplotlib，在服务端生成 PNG，返回使用行数、排除行数及最小/最大值。支持 CSV/XLSX、单组 x/y 列、三种图形；限制 20 MiB、20,000 行、最多 80 个有效点。代码要求 `assistant_id == "write"`，输出固定为工作区 `图表/<文件名>.png`。迁移需要改写身份和路径限定；现有散点图实现将 x 列转成字符串，不能直接当作数值横轴散点图使用。

`write_complete_stage` 只给写作主助手使用。它读取写作任务、当前阶段和状态版本，调用 `server.write.stage_service.submit_stage`，部分阶段通过 LangGraph interrupt 等待确认。把它接入会同时引入写作领域状态管理，不符合当前精简通用主 Prompt 的方向。

## 复用判断

`check_markdown_length` 和 `check_manuscript` 可以脱离 DATGS 阶段流程，按需要由写作、审阅角色调用。DARPA 按末节的接口统一接入，字数使用 Markdown 解析器统计，疑点保留非阻断的提示性质。

学术检索三工具可按后续研究需求单独评估；本次没有调用外部学术服务，不声称相应来源当前可用或已在 DARPA 中完成运行验收。

## DARPA 稿件辅助检查

2026-10-13，按用户要求接入 `check_manuscript(file_path)`，将字数统计作为稿件辅助检查的一部分。只接收文件路径，每次返回 `visible_chars`、疑点状态 `status` 和分类位置 `groups`；不判断篇幅是否达标，不修改稿件。

字数统计复用项目已有 MarkdownIt 与 BeautifulSoup，包含标题、正文、标点、数字、英文字母、代码正文和图片替代文字；排除空白、Markdown 格式、链接目标、引用标记、HTML 注释和开头的 YAML 元数据。表格中的“甲乙一二”统计为 4。七类稿件疑点沿用 DATGS，Markdown 结构识别使用解析器。

主助手、通用与默认写作专家、通用与默认审验专家均可调用。工作区相对路径和 `../交付区/报告.md` 均可用，工具沿用沙箱路径校验和公开结果投影。

实现位于开发机 `darpa_backend/`：

- `app/modules/agent/harness/manuscript.py`：字数和疑点检查。
- `app/modules/agent/harness/tools/registrants/manuscript_tools.py`：只读工具、文件读取和公开投影。
- `tests/unit/agent/test_manuscript.py`、`tests/integration/agent/test_manuscript_tool.py`：统计口径、疑点位置、工具权限、真实文件、路径隔离和只读行为。

验证结果：

- 稿件测试与 `test_capabilities.py`、`test_tool_projection.py`：38 passed。
- 提交门禁：946 passed、2 skipped、6 deselected；治理检查通过。
- 定向复验额外包含 `tests/integration/knowledge/access/test_knowledge_agent_scope_postgres.py`：63 passed。
- 全量回归执行期间，另一任务删除 `create_subagent_tool`；已启动的测试进程仍持有旧注册列表，27 项报同一模块缺失错误。本轮全量测试已中断，不能视为全量通过；上述 63 项使用当前代码重新验证，覆盖受影响的稿件工具与知识库工具装配。

后端提交：`5115bd2`（仅包含本次工具、权限声明和测试）。日志位于开发机后端 `.test-impact/manuscript-commit-gate.log`、`manuscript-recheck.log`、`manuscript-full-tests.log`。工具代码已接入工作区，未推送、未重启服务或操作正式解析任务。
