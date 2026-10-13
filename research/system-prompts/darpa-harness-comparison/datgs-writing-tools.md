# DATGS 写作工具盘点

核查日期：2026-10-13。来源为开发机 `fayu-dev-tsk:/home/tsk/projects/datgs-backend`，提交 `38ebda93`（2026-10-10），工作区干净。本机原有 DATGS 副本停留在 2026-09-14，本次以开发机源码为准。目标是判断 DARPA 可复用的能力；本次没有接入工具、修改运行配置或重启服务。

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
| 稿件检查 | `check_markdown_length`、`check_manuscript` | 篇幅统计与稿件疑点提示；DARPA 当前没有，适合单独评估接入 |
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

建议复用工具接口和篇幅反馈语义，接入前用现有 Markdown 解析器统一计数口径，至少修复表格场景。不要直接把当前结果当成可靠的所有 Markdown 字数上限判据。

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

优先考虑 `check_markdown_length` 和 `check_manuscript`，两者可以脱离 DATGS 阶段流程，按需要由写作、审阅角色调用。前者先修正计数口径，后者保留非阻断的提示性质。

学术检索三工具可按后续研究需求单独评估；本次没有调用外部学术服务，不声称相应来源当前可用。代码证据支持迁移可行性，不等于已经在 DARPA 中完成运行验收。
