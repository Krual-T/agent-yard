---
type: Note
title: "DARPA 引用补全与审阅适配方案"
description: "保留 sandbox SQLite 与 DATGS 式引用补全，复用已完成的知识库适配，完善材料交接、审阅和 Prompt"
status: draft
generated:
  by: process:codex
sources:
  - resource: conversation://codex/01a1582e-fb5d-7c01-971f-f1e5c80dda24
    author: human:tang-shaokun
  - resource: git://darpa_backend/8a383d38/app/modules/agent/
    author: process:codex
  - resource: git://darpa_fullstack/af7365fa/frontend/
    author: process:codex
  - resource: git://datgs-backend/38ebda93/server/agent_runtime/
    author: process:codex
  - resource: git://datgs-backend/49702cc8/server/agent_runtime/prompts/write/zh/sub_agent/research_specialist.md
    author: process:codex
---

# DARPA 引用补全与审阅适配方案

2026-10-21。用户要求沿用 DATGS 的引用补全，并明确继续使用现有 SQLite。模型填写 `index + desc`，系统从来源记录补齐标题、链接和文档身份；审阅者读取补全后的材料，再核对来源内容。本轮交付实施方案，产品代码与数据库尚未修改。

核查位置为开发机 `fayu-dev-tsk:/home/tsk/projects/darpa_fullstack`，独立后端为 `darpa_backend/develop@8a383d38`。fullstack 在初查后从 `develop@2cabe1a2` 前进到 `af7365fa`，差异只有评测环境设计文档，引用相关前端未变。后端工作区干净；fullstack 的 `.vscode/settings.json` 有无关修改。DATGS 对照版本为后端 `38ebda93`、前端 `1b082a95`。以下实现判断来自源码；[上一轮实施及模型样本](benchmarking.md#统一知识库引用实施记录)属于历史验证。

## 已有能力与本轮范围

| 环节 | 当前实现 | 本轮处理 |
| --- | --- | --- |
| 来源保存 | `harness/search_ledger.py` 的 `artifacts/search_records.sqlite3`，已有 `citation_index`、`web_record`、`kb_record` | 继续使用当前表结构与编号 |
| 知识工具 | 通用搜索、阅读和三个 DARPA 工具共用 `knowledge_context.py:add_document_citations`，成功登记后返回 index | 复用；通用与 benchmarking 不再另建引用路径 |
| 来源身份 | 网页按规范化 URL、知识文档按 `document_id` 去重，主子助手共用 sandbox | 保持；无需另存 `kb_id` 或新增 `doc_id` 别名 |
| 消息补全 | `CitationHydrationStream` 与 `EventProjector` 补全公开内容，最终公开消息供历史恢复 | 保持 |
| 文件补全 | `verify_citations` 查当前 SQLite，成功后原子写回，引用无效时保留原文并返回错误位置 | 保持；明确作者交接和接收材料时的调用时机 |
| 展示与导出 | 聊天、子助手与 Markdown 预览使用 `linkifyCitations`；DOCX/PDF 读取完整标签生成脚注 | 复用现有消费者 |
| 材料交接 | `orchestrator.py:_archive_subagent_result` 从最后一条模型消息取原文，`subagent_result.py` 原样保存 | 由接收材料的主助手复用文件补全工具处理短标签 |
| 对标送审 | `BenchmarkingAssistant.subagents` 只声明 researcher、synthesizer、writer，无法委派 reviewer | 直接加入现有 `BuiltinReviewerSubAgent` |
| 审阅 | reviewer 可回查账本和读取材料，但当前数字复算指令以 `desc` 为依据 | 改为以原文摘录、数据及其定位核实数字和条件 |

本轮修改一处角色声明、现有 Prompt 和相应验证。对标应用复用现有 reviewer，不新增角色子类，也不扩大 reviewer 的工具权限。SQLite 的现有附加字段继续兼容已有导出；前端直接使用完整标签中的来源信息，引用展示无需另外读取来源池。

## 模型输出与补全结果

模型继续使用：

```xml
<citation index="17" desc="引用内容的简要说明" />
```

`index` 是当前 sandbox 已登记的正整数来源编号，同一来源反复引用沿用编号。`desc` 说明这一处引用使用了什么内容，同一来源在不同位置可以有不同说明。

补全由现有 `_render_citation` 完成：

- 网页：`index`、`source_type="web"`、`title`、`url`、`desc`，以及已有且非空的作者、机构、日期信息。
- 知识库：`index`、`source_type="kb"`、`document_id`、`title`、`url`、`desc`，以及已有且非空的 `document_type`。

DATGS 的知识库标签使用 `kb_id + doc_id`；DARPA 已有唯一的 `document_id` 和文档入口，沿用 DARPA 当前字段即可。来源字段由 SQLite 决定，模型无需手填。保留原文摘录、chunk 和阅读行号的既有交接方式；文档编号只能定位来源文档，不能自动定位一句话的证据。

聊天及 Markdown 预览当前显示可点击的 `[编号]`，DOCX/PDF 另行转换为脚注。Prompt 使用“可点击的来源引用”描述实际展示。

```mermaid
flowchart LR
    T["知识库或网页工具"] -->|"登记后返回 index"| M["模型生成短标签"]
    T --> L["现有 SQLite"]
    M --> C["公开消息补全"]
    M --> F["写入或交回 Markdown"]
    F --> V["verify_citations"]
    L --> C
    L --> V
    C --> UI["聊天与历史展示"]
    V --> R["读取补全文件并审阅"]
    V --> E["Markdown 预览和文档导出"]
```

## 文件交接与审阅

1. **作者交接文件。** 研究者、综合者或写作者写完含 citation 的 Markdown 后，调用现有 `verify_citations(file_path)`。成功后交回该文件及必要的原文摘录和定位。数据分析等没有该工具的角色将文件交给接收主助手补全，保持现有权限。校验只补齐来源信息；来源是否支持正文，仍由作者阅读证据判断。
2. **通用与对标主助手接收材料。** 系统生成的 `子任务/<thread>/<turn>-r<revision>.md` 可能只有短标签。general、benchmarking 主助手使用该文件中的引用事实前，复用 `verify_citations` 补全，并重新读取补全后的内容。文件仅有摘要和产物链接时，读取所链接的成果文件即可。自动保存子任务原文的机制保持原样。
3. **审阅读取当前文件。** 需要审阅时，主助手委派现有 reviewer，并提供正文路径和相关证据材料路径。作者已校验成功且随后未修改的文件直接进入审阅；缺少成功校验记录的含引用文件，由审阅者调用同一工具处理。依据当前调用结果和交接信息判断，无需新增版本字段、哈希或校验状态表。
4. **审阅内容。** 对照正文、来源身份、原文摘录和定位，核实数值、比较符号、指标定义及条件适用范围。`desc` 是模型的引用说明；它与正文一致，只能证明两处表达一致。`get_search_results` 恢复来源详情和已登记摘要，不能替代原文。
5. **处理材料缺口。** reviewer 当前没有网页或知识库原文读取工具。已有摘录不足时，指出具体文档和待核实内容，由主助手或研究者使用已有授权工具补充。保留现有角色分工，审阅者不自行引入新来源。

persona 主助手也没有 `verify_citations`。它读取研究者已经校验的成果文件；短标签缺少来源详情时，可用已有 `get_search_results` 恢复详情。需要补全文件时交回研究者处理，persona 的聊天回复继续由公开消息链路自动补全。

每个文件保持一个写作负责人。作者完成交接后，接收方再调用会写回的补全工具；审阅期间作者暂停修改同一文件。正文或引用经过返修后，由修改者重新校验，再交付。该顺序使用现有角色协作，不增加文件锁或新状态。

文件补全发现非法格式、缺失编号或账本读取失败时，原文件保持不变，调用者按返回位置处理；来源无法恢复时标明证据缺口，不编造编号。公开消息继续采用已有的无效标签清理规则，因此屏幕上的消息不能替代文件校验结果。保存下来的摘录与定位也必须随交接保留。

## Prompt 改动

共享引用规则在 `harness/prompts/shared/zh/working_with_user.md` 原位置重写。建议正文：

> 为了让用户知道信息从哪里来，也方便核对，引用网页或知识库中的事实、数据时，在对应文字旁标注 `<citation index="17" desc="引用内容的简要说明" />`。表格中的关键数据也要能看出对应来源，可以标在相关单元格或同一行。
>
> `index` 使用工具或上游材料给出的来源编号，`desc` 用正文的语言简短说明引用了什么。你只需填写这两个属性，系统会补齐来源信息，并显示为可点击的引用。没有编号的材料保留真实链接或文件定位。
>
> 含引用的 Markdown 文件写好或改完后，有 `verify_citations` 的作者先补齐来源，再交接；没有这个工具，就交给主助手处理。通用与对标主助手送审或交付前，确认当前文件已补全成功，并重新读取文件。工具会检查格式和来源是否存在，引用是否准确仍需对照原文。

其余修改留在现有职责位置：

| 位置（相对 `app/modules/agent/`） | 修改内容与原因 |
| --- | --- |
| `applications/benchmarking/assistants/main/definition.py` | 导入现有 `BuiltinReviewerSubAgent` 并加入 `subagents`，让对标主助手能够委派审阅；角色本身及其权限保持不变 |
| `harness/assistants/builtin/researcher/prompts/zh.md` 的“材料与引用” | 引用随事实和数据交接，保留原文摘录、阅读行号和必要条件。正文中的引用说明不代替证据材料 |
| `applications/general/assistants/main/prompts/zh.md`、`applications/benchmarking/assistants/main/prompts/zh.md` | 在接收子任务材料的语义位置说明：使用含短标签的交回文件前补全；送审时提供正文和已有证据文件。只增加这项主助手责任 |
| `harness/assistants/builtin/reviewer/prompts/zh.md` | 将数字复算依据改为原文和原始数据；根据上游校验结果处理文件，避免对未修改文件重复补全；证据不足时报告缺口 |
| `harness/assistants/builtin/synthesizer/prompts/zh.md` | 原有引用段按同样的自然表达重写，保留综合报告交回前的文件补全责任 |
| `applications/persona/assistants/main/prompts/zh.md` | 原有引用段说明动机和系统补全，继续使用人物资料工具提供的编号；读取研究者已校验文件，缺少详情时回查账本，需要文件补全时交回研究者 |
| `harness/prompts/CHANGELOG.md` 与 `docs/experience/benchmarking-application.md` | 记录规则变化及真实模型验证结果 |

persona、synthesizer、reviewer 没有加载完整的 `WORKING_WITH_USER_PROMPT`，在各自现有位置修改相关语义；不为共用几句话向它们注入整套用户协作规则。写作者、研究者和数据分析角色已经继承共享引用规则，其中数据分析角色没有文件补全工具，因此共享段落保留能力条件。

数值比较与指标条件继续由现有“科技项目分析” Skill 和角色核验要求负责。验证时检查执行角色是否实际读取适用的比较方法；不把全部领域规则复制进引用 Prompt。

## 验证与实施顺序

先接入对标审阅角色并修改上述 Prompt，核对实际装配出的角色文本、模板变量与工具权限，再运行真实任务验证：

| 场景 | 要证明的结果 |
| --- | --- |
| 角色装配与委派 | benchmarking 能委派现有 reviewer；数据分析和 persona 不被要求调用未授权的文件补全工具 |
| 通用知识库与 DARPA 搜索、直接阅读、非空关联资料 | 相同 `document_id` 复用已登记 index，直接阅读和关联查询也能引用 |
| 网页与知识库混合回答 | 模型填写短标签；公开内容、历史消息仍有正确标题和链接 |
| 研究者交回文件，再由主助手送审 | 作者文件或自动交回文件经过现有工具补全；审阅者实际读取到完整来源字段和相关证据材料 |
| OPTIMA／HyDDENN 比较表 | 表格关键数据有对应来源；保留 `better than` 含义，保留 `TOPS/W in the MAM` 的条件范围，联合指标不增加原文没有的定义 |
| 引用编号有效但原文不支持正文 | 审阅指出证据与论断的具体差异，不把 `verify_citations` 成功当成事实成立 |
| 无效编号及返修 | 文件校验报错且不改原文；修正后重新校验，交付使用修正后的文件 |
| 已有 Markdown 与 DOCX/PDF 消费者 | 混合引用、表格内引用和重复来源可以预览、导出；保持现有来源编号与脚注编号语义 |

重点比较修改前后相同任务的引用覆盖与原文保真程度，并保存实际 Prompt、工具调用、补全前后文件和 SQLite 来源记录。已有组件测试按受影响消费者选择，不重复执行与本轮改动无关的全库测试。产品回归的依据和结果写入已有经验文档；本设计不预先声明通过。

独立审阅：初审针对 LifeKernel `24e5266`，结论为“需修改”；已按仓库事实补入对标 reviewer 声明，并明确没有文件补全工具的角色如何交接。原审阅者对保存为 `ce2fccb` 的修订稿复核通过，无剩余必须修改项。此结论仅针对设计，产品测试与真实模型验证尚未执行。
