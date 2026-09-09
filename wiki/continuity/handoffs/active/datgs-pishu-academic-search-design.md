---
type: Continuity Handoff
title: DATGS 皮书学术检索与统一搜索账本设计
description: 恢复皮书学术工具接入、Sandbox SQLite 搜索账本、统一 citation 协议和 evidence-research 单文件收敛的已确认设计
tags: [continuity, work, datgs, writing-agent, academic-search, citation]
status: stable
generated:
  by: lifekernel-continuity/1
  at: 2026-09-09T11:41:41+08:00
sources:
  - id: pishu-academic-search-design-conversation
    resource: conversation://lifekernel/2026-09-08-pishu-academic-search-design
    author: human:tang-shaokun
    last_modified: 2026-09-09T11:41:41+08:00
  - id: datgs-backend-design-baseline
    resource: ssh://fayu-dev-tsk/home/tsk/projects/datgs-backend?ref=develop@3549a41dca25f2534272f905ef86c9952d4e9cd7
    author: project:datgs-backend
    last_modified: 2026-09-09T11:41:41+08:00
---

# DATGS 皮书学术检索与统一搜索账本设计

## 当前状态

2026-09-09 已完成实现计划重写和 `write-technical-design` 独立技术审阅。用户随后确认三项收敛：现有 Web、KB 深读工具合同和副作用保持不变；流式 citation 使用有界状态机保护标签外正文；write 学术权限复用子智能体 Definition 与 ToolManager，不新增逐阶段工具 grant。对应章节均已通过原 `technical_design_reviewer` 定向复核，无阻断项、必须修改项或用户待决事项；尚未修改 DATGS 代码、运行实现测试或创建 DATGS 提交。

完整设计快照：

```text
/home/Shaokun.Tang/.codex/attachments/64c795f2-d69b-41d7-9b7b-b728a6428e0e/pishu-academic-search-technical-design.md
```

原计划只作为被替代输入，不再作为实现依据：

```text
/home/Shaokun.Tang/.codex/attachments/64c795f2-d69b-41d7-9b7b-b728a6428e0e/pasted-text.txt
```

目标开发仓库：`fayu-dev-tsk:/home/tsk/projects/datgs-backend`。本轮核对基线为干净的 `develop@3549a41dca25f2534272f905ef86c9952d4e9cd7`。

2026-09-09 已将最新复审通过的完整设计同步到飞书文档 revision 27，并核对搜索结果类型、深读边界、citation 流式恢复、文件参数、write 权限、旧 `workspace/materials/` 规则删除、实现顺序和验证用例：

```text
https://lawftech.feishu.cn/docx/SF0TdNFueohOzWx1U4mcSaDbnaf
```

## 已确认设计

### Sandbox 搜索账本

- Web、知识库和论文统一写入 `artifacts/search_records.sqlite3`，共享 Sandbox 内全局自增 index。
- 采用 `citation_index`、`web_record`、`kb_record`、`paper_record` 四张表；通用 index 表不保存 title、summary 或 metadata JSON。
- SQLite 使用短连接、`asyncio.to_thread()`、WAL、`BEGIN IMMEDIATE`、外键和 busy timeout；批量搜索写入全有或全无。
- 同一来源再次出现时更新原记录并复用 index。
- Paper 的 DOI、PMID、PMCID、arXiv 和平台 ID分别受唯一约束；多身份合并保留最小 index，旧 index 只在数据库中作为直接 alias。所有模型和文件输出规范化为 winner index。
- 旧 `search_records.json` 不迁移、不兼容、不双写，新代码完全忽略。

### 搜索、深读和学术工具

- 所有搜索工具只返回统一 `results`；每项由 `index/title/summary` 公共 Base、来源判别字段和来源专属字段组成，先提交账本，再向模型返回。
- Web、KB、Paper 分别使用 `WebSearchResultItem`、`KbSearchResultItem`、`PaperSearchResultItem`，并保留三个独立 builder。Web result 保留 URL，KB result 保留 `kb_id + doc_id`，Paper result 不暴露 DOI、PMID、PMCID 或平台 ID。
- `get_search_results(indices=...)` 用于按 index 回查，alias 返回 canonical winner。
- 本次不改造现有深读工具：`web_reader` 继续使用 `requests=[{"url": ..., "prompt": ...}]`，`list_doc_chunks` 继续使用 `kb_id + doc_id`，`list_kb_documents` 的合同和副作用保持现状。它们不因统一账本改为 index 输入，也不新增账本写入或 index 返回。
- 学术工具定名为 `academic_source_search`、`identify_paper`、`fetch_paper`。`identify_paper` 复用 provider adapter，只有唯一论文成功落库；歧义和身份冲突不落库。
- `fetch_paper(index)` 合法获取 PDF，用 PyMuPDF 生成带页码 Markdown，缓存到 `artifacts/papers/<canonical index>/`。锁文件位于最终目录外，使用同文件系统临时目录整体发布；模型用现有 `read` 分段读取 Markdown。

### Citation

- 整个 Agent Runtime 的模型写入协议统一为 `<citation index="17" desc="..." />`。
- `desc` 由模型按引用位置生成，不进入来源表，不用搜索摘要代替。
- `hydrate_citations` 负责按 index 补全来源字段、HTML 转义、alias 归一和幂等重建。
- 普通消息遇到无效或畸形 citation 时静默删除标签并保留正文；正式文件和写作 checkpoint 遇到任一错误时整体拒绝，原内容不变。
- `verify_citations(file_path)` 改为受 Sandbox 和 Writing WorkspaceGrant 限制的文件校验与原子改写工具；`_MUTATING_PATH_TOOLS` 同样使用 `file_path`。
- Public Projector 单独接收明确的 sandbox ID，不把 Sandbox 定位塞进 `AssistantRuntimeContext`。完成态从模型原始完整消息独立 hydration；流式投影使用单行、长度上限为 4096 字符的有界状态机，验证 `<citation` 后分隔符并感知单双引号，只丢弃确定的标签候选。前缀匹配失败、换行和可识别标签边界之后的正文继续输出。
- Paper、Web、KB 分别渲染脚注。新标签按 canonical index 去重；历史无 index 的完整 citation 仅保留只读导出回退。
- 删除 JSON citation 池、`submit_citations`、`save_citations` 和写作 `evidence_map.json` 补全链。

### write 权限与体裁

- `write/macro_researcher` 的 Definition 静态上限新增 `academic_source_search`；`write/research_specialist` 新增三个学术工具，其他 write 主体不声明。
- 阶段策略沿用 `subagent_ids` 和嵌套 Definition 表达子智能体可达性，不新增 `stage_controlled_tools`、`subagent_tool_grants` 或学术专用中间件分支。
- `AssistantRuntimeContext` 增加并传播 `genre`；ToolManager 在现有 `use_search` 门禁之外，对顶层 `assistant_id="write"` 检查 `genre == "pishu_report"`。递归子 Bundle 共享顶层 Runtime Context，因此判断顶层 ID，不能使用 `startswith("write/")`。
- ToolManager 解析后的 Bundle 同时作为模型可见和执行前拒绝的工具上限。
- Academic Assistant 保留现有能力，只同步新工具名和统一合同。
- 先通过 Alembic 将 `write_task.genre='bluebook_article'` 回填为 `pishu_report`，再删除 `_LEGACY_WRITE_GENRE_ALIASES` 和 `normalize_write_genre()`；不保留旧错误标识兼容。

### evidence-research

- 总结专家对外只产出一份综合文件：中文为 `证据综合报告.md`，英文为 `evidence_synthesis_report.md`。
- 文件内包含核心结论、关键主张与交叉校验、综合分析与观点、必要的数据和图表建议。
- 删除独立来源清单、交叉校验记录、综合分析笔记、数据资产与绘图建议以及 `SRC-*` 二次来源身份。
- 搜索来源直接使用 hydrated citation；用户文件使用材料路径和页码、章节或表格位置。
- 不新增或复用模型间内部材料目录。调研分片沿用 `深度调研材料/`，后续角色通过现有阶段产物交接；搜索账本、论文缓存和工具产物使用 `workspace/artifacts/`。
- 实现时删除 `workspace/materials/` 在 `FIXED_WORKFLOW_PATHS`、`HIDDEN_WORKFLOW_PATH_PREFIXES` 和 `is_fixed_workflow_path()` 中的固定、隐藏及 `dig_*.json` 专用匹配规则。历史 Sandbox 文件不迁移、不删除；规则移除后按普通工作区内容处理。

## 独立审阅发现并已修正的关键问题

- 搜索结果必须保留现有深读调用所需的 URL 或 `kb_id + doc_id`；统一 citation index 不改变深读工具合同。
- `SearchResultBase` 不能声明后由子 `TypedDict` 覆盖的 `source_type`；判别字段只在三种来源 item 中分别声明。
- Public Projector 当前 Context 没有 Sandbox 定位，必须显式传入 sandbox ID。
- `verify_citations` 变为改写工具后必须进入 Writing WorkspaceGrant 路径校验。
- `verify_citations` 已是通用正式文件工具，路径参数和写工具映射统一使用 `file_path`，不再使用 `report_path`。
- 流式 citation 必须确认 `<citation` 后的标签名分隔符、跨 chunk 前缀失败原样回放，并仅把引号外的 `/>` 或 `>` 识别为边界，避免误删 `<citationary` 或被 `desc` 中的 `>` 提前截断。
- write 嵌套子 Bundle 解析时看到的是顶层 `assistant_id="write"`；学术体裁门禁必须判断该值，否则非 `pishu_report` 会绕过限制。
- loser alias 不能继续出现在模型和文件中，否则同一论文会生成重复脚注。
- PDF 与 Markdown 两个文件分别替换不构成原子发布，必须在锁内用临时目录整体 rename。
- 论文同类机械身份出现不同值时必须拒绝合并。
- 未知论文类型不能默认标成期刊；作者列表保存为 JSON 数组。
- 题名模糊或子串匹配只能召回，不能自动唯一识别。
- citation 解析必须覆盖畸形、非自闭合和流结束未闭合情况。

## 下一步

1. 将通过复审的设计作为当前实现依据放入 DATGS `docs/design/`，按目标仓库文档规则更新 `docs/design/CHANGELOG.md` 和必要导航。
2. 从设计的“基础账本和补全能力”阶段开始实施，避免先删除旧 citation 池造成不可运行中间态；现有 Web、KB 深读工具不在改造范围内。
3. 实现过程中按设计列出的 SQLite、深读、学术、citation、权限、Prompt/Skill、导出和迁移场景做最小回归。
4. 完成实现后把长期架构事实提炼到 DATGS `docs/architecture/`，再按目标仓库规则删除已完成设计。
