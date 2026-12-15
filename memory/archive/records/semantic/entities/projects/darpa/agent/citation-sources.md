---
type: Note
title: "DARPA 引用自动补全与审阅"
description: "write/edit 自动检查 Markdown 引用，按行列和原文片段反馈给发起调用的作者；继续使用 SQLite，bash 保留手动校验"
status: draft
generated:
  by: agent:jarvis
  at: "2026-12-15T20:30:43+08:00"
sources:
  - resource: git://darpa_fullstack/ffa36c22/frontend/components/agent-chat/tool-presenter.ts
    author: process:codex
  - resource: conversation://codex/01a15d2c-2c43-7803-801c-baefa0cd19ec
    author: human:tang-shaokun
  - resource: git://darpa_fullstack/e344c84c/frontend/components/agent-chat/workspace-markdown.tsx
    author: process:codex
  - resource: conversation://codex/01a15ca3-0ea6-7c61-bce2-da91d0b09013
    author: human:tang-shaokun
  - resource: conversation://codex/01a1582e-fb5d-7c01-971f-f1e5c80dda24
    author: human:tang-shaokun
  - resource: git://darpa_backend/132701f8/app/modules/agent/
    author: process:codex
  - resource: git://darpa_backend/2435dafa/app/modules/agent/
    author: process:codex
  - resource: git://darpa_fullstack/ef6647fe/frontend/
    author: process:codex
  - resource: git://darpa_fullstack/5419b281/frontend/
    author: process:codex
  - resource: git://datgs-backend/38ebda93/server/agent_runtime/
    author: process:codex
  - resource: git://datgs-backend/38ebda93/server/write/
    author: process:codex
  - resource: git://datgs-backend/49702cc8/server/agent_runtime/prompts/write/zh/sub_agent/research_specialist.md
    author: process:codex
---

# DARPA 引用自动补全与审阅

2026-10-21。已实施 write/edit 对 `.md/.markdown` 的引用自动检查，继续使用现有 SQLite；模型填写 `index + desc`，系统补齐来源信息。格式或编号错误随原工具结果返回具体行列和附近原文，方便发起调用的作者使用 edit 修正。引用检查失败仍保存本次正文修改，文件工具行显示文件操作与保存结果；write/edit 没有额外的草稿文件或草稿状态。bash、大文件和历史材料继续使用 `verify_citations`。真实模型已完成自动补全、受控返修和原文审阅验证，最终回复漏引与审阅多报仍存在。

同日，用户要求去掉文件工具行中的“· 引用通过”。前端提交 `ffa36c22` 移除 write/edit 工具摘要中的引用检查状态后缀；引用补全及给发起调用的作者的错误反馈继续由工具处理。

开发位置为 `fayu-dev-tsk:/home/tsk/projects/darpa_fullstack`，实施时使用 `worktrees/darpa/citation-auto-check/darpa_fullstack`，前后端分支均为 `dev/citation-auto-check`。两仓库成果已合入 develop，开发服务已更新，临时工作树已回收，任务分支及提交保留。本次后端起点为 `49092423`，前端起点为 `67f7beeb`。最初方案核查后端为 `132701f8`，DATGS 对照版本为 `38ebda93`。以下保留方案依据，实际验证见文末；[上一轮实施及模型样本](/semantic/entities/projects/darpa/agent/benchmarking.md#统一知识库引用实施记录)属于历史验证。

## 工具权限与 DATGS 对照

核查到的 12 个角色中，以下 3 个没有 `verify_citations`；本次保持工具权限，拥有 write/edit 的角色自动获得 Markdown 引用处理：

| 角色 | assistant_id | 当前模型 | 文件能力 |
| --- | --- | --- | --- |
| 人物顾问 | `persona/default` | `deepseek/deepseek-v4-pro` | 有 read 和来源回查，没有 write、edit、bash |
| 数据分析专家 | `builtin/data_analyst` | `deepseek/deepseek-v4-pro` | 有 write、edit、bash，会写 Markdown 分析报告 |
| 结构图设计专家 | `builtin/diagram_designer` | `deepseek/deepseek-v4-pro` | 有 write、edit、bash，主要输出 drawio 和 PNG |

其余 9 个有工具：`general/default`、`benchmarking/default`、内置 researcher/writer/reviewer/synthesizer、`general/researcher`、`benchmarking/researcher`、`benchmarking/writer`。通用主助手使用 `deepseek/deepseek-flash`，对标主助手使用 `deepseek/deepseek-v4-pro-thinking`，四个内置专业角色使用 `deepseek/deepseek-v4-pro`。可见差异来自角色工具配置；相同模型也用于拥有校验工具的角色。

DATGS 的实际实现：

- `server/agent_runtime/middleware/write_workflow.py:208` 在登记的写作子角色准备结束时，调用 `validate_stage_artifact`。它依赖固定阶段产物路径，未覆盖主助手、research_specialist、data_analyst 或任意工作区文件。
- 这一步只校验，不写回补全内容。`server/write/stage_service.py:464` 的阶段提交路径再次校验，通过后先发布 `pending_writes`，随后提交阶段数据库记录。
- 校验失败时，把文件路径、错误原因及问题片段放进隐藏消息，`jump_to="model"` 让同一助手修正。上限是 3 次校验失败，通常等于首次执行后最多再修复 2 次。
- `awrap_tool_call` 只做能力和路径检查，不做写后补全，也不追踪 bash 输出。`verify_citations` 仍向写作子角色开放；DATGS 尚未完全移除这个工具。

本次借鉴严格检查、保留待写正文和按位置反馈的行为。DARPA 的 write/edit 调用已明确文件和作者，错误通过原工具结果返回给调用助手。

### DATGS write 的失败行为

`server/write/stage_service.py:352` 的 `validate_stage_artifact` 只读文件，返回补全内容及 `pending_writes`。深度调研和审读阶段先收集本阶段多份产物的全部问题；任一产物校验失败，本次校验不发布任何文件，也不推进阶段。文件缺失、空文件、目录布局不完整和 writing_intent 结构错误同样属于阶段校验失败。这些要求来自 DATGS 的固定产物定义，不能推广成“任意空 Markdown 都是错误”。

引用补全层的实际错误如下，定义与判定在 `server/agent_runtime/citation_hydration.py:338–556`：

| 错误 | 触发条件与实际含义 |
| --- | --- |
| `malformed_citation` | 标签残缺、属性格式错误，缺少 `index` 或 `desc`，或编号不是正整数；当前允许空 `desc` |
| `citation_not_found` | 正确解析的编号在账本中没有记录；账本文件不存在时也返回这一类，尚未区分账本丢失 |
| `citation_identity_changed` | 在已有基线中，同一规范化 `desc` 对应的来源被更换；alias 先归一。它依赖既有基线与相同说明，并非语义核验 |
| `citation_metadata_mismatch` | 模型填写的非空来源身份属性与账本冲突；标题、作者等书目信息更新不属于这一类 |
| `search_records_read_failed` | 账本查询失败；账本层提供的 `retryable` 在补全层被丢弃 |
| `citation_baseline_read_failed` | 读取引用身份基线失败，返回原文和错误 |

严格模式一次返回所有已发现的错误，保留整份输入原文，`verified_count=0`。`citation_feedback.py:23` 根据字符位置提取前后各最多 80 字符的上下文；普通格式、编号错误的反馈只包含错误码和片段，身份错误另带位置、编号或冲突字段。读取故障不附正文片段。`write_workflow.py:208` 将错误按文件交回当前产物负责人，前两次通过隐藏 `HumanMessage` 让同一助手修正，第三次失败终止。这个预算目前也包含读取故障，因此系统故障会被交给模型处理。反馈顶层 `error_code` 仅取第一项；混合错误需要查看完整列表才能分类。

发布发生在后续的 `submit_stage`：全部校验通过后逐文件写回，再提交阶段数据库记录，必要时再发布数据库中的正文。`workspace.py:71` 对单个文件使用同目录临时文件、flush/fsync 和 `os.replace`；`host_write.py:12` 在收到取消时等待已经启动的写入结束，再传播取消。**单文件替换是原子的，多文件和数据库之间没有共同事务。** 后面的文件写入失败或数据库提交失败时，前面的文件可能已经补全；数据库提交成功后最后一次正文发布也可能失败。不能把这些情况描述成“失败后所有内容都未改变”。

DATGS 用 `tool_call_id` 作为 `completion_key` 返回已有提交凭据，避免同一请求重复推进；正文阶段的重放还会恢复数据库当前正文投影。数据库提交检查阶段与 `state_version`，用户确认前比较产物内容 hash，拒绝确认过期内容。这些状态服务于写作阶段、正文版本和用户确认，DARPA 当前引用补全无需复制它们。

相关测试已阅读：`tests/integration/write/test_deep_research_stage.py:137、211` 检查批量报错且不写回，以及只读校验后提交才发布；`tests/unit/write/test_workspace_cancellation.py:15` 检查取消等待正在执行的写回完成。本轮仅阅读测试源码，未执行测试；这些用例也不能证明跨文件事务或真实 I/O 故障的完整恢复。

## 已有能力与本轮范围

| 环节 | 实施前状态 | 本次实现 |
| --- | --- | --- |
| 来源保存 | `harness/search_ledger.py` 的 `artifacts/search_records.sqlite3`，已有 `citation_index`、`web_record`、`kb_record` | 继续使用当前表结构与编号 |
| 知识工具 | 通用搜索、阅读和三个 DARPA 工具共用 `knowledge_context.py:add_document_citations`，成功登记后返回 index | 复用；通用与 benchmarking 不再另建引用路径 |
| 来源身份 | 网页按规范化 URL、知识文档按 `document_id` 去重，主子助手共用 sandbox | 保持；无需另存 `kb_id` 或新增 `doc_id` 别名 |
| 消息补全 | `CitationHydrationStream` 与 `EventProjector` 补全公开内容，最终公开消息供历史恢复 | 保持 |
| 文件补全 | `hydrate_citations_for_workspace` 按 SQLite 补齐来源，严格模式遇到无效引用返回原文和错误 | write/edit 对待写正文调用此核心，检查通过保存补全结果，检查失败保存原始正文并反馈；现有 verify 工具继续保留 |
| 展示与导出 | 聊天、子助手与 Markdown 预览使用 `linkifyCitations`；DOCX/PDF 读取完整标签生成脚注 | 复用现有消费者 |
| 材料交接 | `orchestrator.py:_archive_subagent_result` 从最后一条模型消息取原文，`subagent_result.py` 原样保存 | 文件在 write/edit 返回时完成本次检查，作者依据结果修正后交回；最终消息归档保持现有行为 |
| 对标送审 | `BenchmarkingAssistant.subagents` 只声明 researcher、synthesizer、writer，无法委派 reviewer | 直接加入现有 `BuiltinReviewerSubAgent` |
| 审阅 | reviewer 可回查账本和读取材料，但当前数字复算指令以 `desc` 为依据 | 改为以原文摘录、数据及其定位核实数字和条件 |

在 write/edit 内共用一个引用处理函数即可：两个工具都已经拿到完整的待写正文，调用现有补全核心后沿既有文件写入路径保存一次。反馈沿原工具结果和 `FILE_MUTATION_PROJECTOR` 传递。复用 `ExclusiveToolCallMiddleware` 让受管写入单独执行，确保同一助手后续工具消费的是写入和检查结束后的文件。当前任务不增加结束前检查、文件状态缓存、扫描、修正次数或 checkpoint 字段。对标应用继续按原方案接入已有 reviewer。SQLite 的现有附加字段继续兼容导出，前端继续消费完整标签。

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

2026-10-21，本人要求引用使用上角标。聊天、子智能体结果及 Markdown 预览通过共用的 `WorkspaceAnchor` 将 `[编号]` 显示为可点击的上角标，网页与知识库来源均适用。DOCX/PDF 转换为脚注。Prompt 使用“可点击的来源引用”描述实际展示。

```mermaid
flowchart LR
    T["知识库或网页工具"] -->|"登记后返回 index"| M["模型生成短标签"]
    T --> L["现有 SQLite"]
    M --> C["公开消息补全"]
    M --> F["write/edit 的待写 Markdown"]
    F --> V["检查并补全，然后保存"]
    L --> C
    L --> V
    C --> UI["聊天与历史展示"]
    V --> R["读取补全文件并审阅"]
    V --> E["Markdown 预览和文档导出"]
    V -->|"错误定位随工具结果返回"| M
```

## 自动处理流程

1. **取得待写正文。** write 使用本次 `content`；edit 完成匹配和替换检查后得到 `new_text`。路径授权、命名及输入限制沿用原工具。
2. **检查 Markdown 引用。** 仅对 `.md/.markdown` 调用 `hydrate_citations_for_workspace(..., invalid_policy="error")`。全部引用有效时，选择补全后的文本；引用有误或账本读取失败时，选择原始待写文本并保存检查结果。空文件和没有引用的正文照常处理。
3. **保存一次。** 选定补全结果或原始正文后，沿用现有 UTF-8 大小上限再次检查最终文本；超过 1 MiB，返回文件过大错误，本次不保存。符合上限时，沿既有文件写入路径保存一次，再执行原有 sandbox 刷新。实际文件保存失败继续返回写入错误，不能声称修改已保存。刷新沿用现有行为，不将其日志结果包装成新增的可靠性保证。
4. **结果交回原调用者。** 原工具的顶层 `success` 表示文件保存结果，引用检查结果分别说明是否通过、错误类型及定位。工具结果自动回到执行本次 write/edit 的助手，主助手或子助手均如此；详细片段只保留在模型工具结果中。`FILE_MUTATION_PROJECTOR` 的公开投影保留“通过／未通过／未完成”状态字段，前端文件工具摘要只展示文件操作与保存结果，原文片段及错误位置不透传。作者继续 read/edit 或补查来源，下一次 write/edit 再检查。

引用补全会改变保存文本中的标签属性。工具结果应说明是否已补全；继续编辑包含引用的原句时，沿用 edit 的约定，先 read 当前文件再做精确替换。编辑成功后保留的是本次修改，不会因引用检查失败恢复为编辑前的文件，也不会产生另一份“草稿”。

**bash、大文件和历史材料继续使用现有 verify 工具。** write/edit 的输入或编辑正文上限为 1 MiB，原 verify 支持到 10 MiB。没有 verify 权限的角色按现有方式交给有权限的主助手或研究者。本轮保留这些工具及权限，消息引用继续使用现有公开补全流程。

工具内完成检查使结果天然回到本次调用者，不需要从共享目录推断作者。每份文件仍由一名助手负责写作，送审期间暂停修改；现有独占工具机制仅约束同一助手的工具批次，不提供跨助手并发编辑事务。引用失败反馈要求作者修正后交接，本轮不新增结束前强制验收或额外模型修复循环。

### 错误反馈

DATGS 根据字符位置提取前后最多各 80 字符的上下文，普通格式与编号错误的模型反馈不保留结构化位置。DARPA 直接使用现有补全核心结果中的 `position`，换算为从 1 开始的行号和列号，再附该位置附近的原文。行列根据实际保存的待写文本计算。格式或编号失败时保存原始文本，因此反馈与文件中的内容一致；系统读取故障不虚构正文位置。

给作者的反馈包含：文件路径、文件已保存的事实、引用错误原因、行列和原文片段。行号放在片段外，片段保留原始空格与换行，方便用作 `edit.old_string`。上下文默认包含问题行及前后各两行，并受工具输出长度限制；片段重复或被截短时明确提示先用 read 补读，不能在可复制原文中混入行号或省略号。一次返回错误总数与有限条定位，沿用现有 verify 的前三项展示上限；检查核心仍收集全部错误，修正后重新检查。

例如文件保存后，引用反馈表达为：“`workspace/对标分析.md` 已保存；第 24 行第 18 列，来源编号 17 未登记”，随后给出对应原文片段。反馈中的上下文是文件内容，不作为系统指令。

| 情况 | 给调用助手的反馈与处理 |
| --- | --- |
| 格式错误或账本可读但编号不存在 | 文件修改已保存、引用未通过；提供行列和原文片段，要求核对编号或修正标签 |
| 账本缺失、不可读或查询失败 | 文件修改已保存、引用检查未完成；提供系统错误及已有 `retryable` 信息，不要求模型改标签。无引用的文稿不依赖账本 |
| 格式错误与系统故障同时出现 | 保留两类信息，整体标记检查未完成；不能只看第一项错误就建议修改正文 |
| 文件保存失败 | 返回原有文件错误，不能因为内容校验通过就返回“文件已保存” |
| 取消或停止 | 沿现有运行取消流程处理；不额外发送要求模型修正文稿的消息，也不宣称未完成的操作已成功 |

自动检查的结果应直接返回结构化工具数据，避免把已知检查失败抛成通用工具异常而丢失定位。DARPA 当前核心只有格式、编号与账本读取三类引用错误；本轮保留账本错误的 `retryable`，区分账本缺失与确实查不到编号，不引入 DATGS 的来源身份基线。检查未完成时保留已写内容，作者可用现有 verify 再查，或由主助手按既有交接方式处理。

## 审阅职责与能力边界

主助手送审时提供正文和已有证据材料路径。常规文件写后自动补全成功即可交接；大文件及未覆盖入口沿用现有工具校验。reviewer 对照来源原文或摘录、数据和定位，核实数值、比较符号及适用条件。`desc` 是模型的引用说明，不能充当独立证据。reviewer 当前没有原文检索工具，材料不足时由主助手或研究者补充。

persona 的研究材料通过研究者完成上述自动交接，人物顾问本身只需使用已有 read 和 `get_search_results`；无需扩大文件写权限。结构图和 PNG 不插入 XML 标签，其 Markdown 说明及最终答复走共同链路。

自动检查能核对格式、编号是否登记并补齐来源身份；不能找出所有漏引事实，也不能证明来源支持正文。引用覆盖率与事实准确性仍由 Prompt、阅读原文和审阅共同负责。

## Prompt 改动

共享引用规则在 `harness/prompts/shared/zh/working_with_user.md` 原位置重写，保留以下动机与表达：

> 为了让用户知道信息从哪里来，也方便核对，引用网页或知识库中的事实、数据时，在对应文字旁标注 `<citation index="17" desc="引用内容的简要说明" />`。表格中的关键数据也要能看出对应来源，可以标在相关单元格或同一行。
>
> `index` 使用工具或上游材料给出的来源编号，`desc` 用正文的语言简短说明引用了什么。你只需填写这两个属性，系统会补齐来源信息，并显示为可点击的引用。没有编号的材料保留真实链接或文件定位。
>
> 用 write/edit 写入或修改 Markdown 时，系统会自动检查引用。工具返回里会说明检查结果；如果格式或编号有问题，会给出行号和附近的原文，修正后再交付。引用是否准确，仍要对照原文。

大文件和 bash 编辑的手动校验要求保留在相关工具说明及作者职责位置，不让共享 Prompt 继续罗列每个角色的权限。只有全部正式入口自动覆盖后，才可把上段简化为“系统会自动检查引用”，并取消手动调用要求。

其余修改留在现有职责位置：

| 位置（相对 `app/modules/agent/`） | 修改内容与原因 |
| --- | --- |
| `applications/benchmarking/assistants/main/definition.py` | 导入现有 `BuiltinReviewerSubAgent` 并加入 `subagents`，让对标主助手能够委派审阅；角色本身及其权限保持不变 |
| `harness/assistants/builtin/researcher/prompts/zh.md` 的“材料与引用” | 引用随事实和数据交接，保留原文摘录、阅读行号和必要条件。正文中的引用说明不代替证据材料 |
| `applications/general/assistants/main/prompts/zh.md`、`applications/benchmarking/assistants/main/prompts/zh.md` | 送审时提供正文和已有证据文件，常规路径不再手动校验，保留未覆盖材料的接收处理职责 |
| `harness/assistants/builtin/reviewer/prompts/zh.md` | 将数字复算依据改为原文和原始数据；自动补全成功的材料直接读取，旧材料或未覆盖路径仍可使用原工具 |
| `harness/assistants/builtin/synthesizer/prompts/zh.md` | 引用段按相同自然表达重写，常规写作自动处理，保留未覆盖路径的校验责任 |
| `applications/persona/assistants/main/prompts/zh.md` | 原有引用段说明动机和系统补全，继续使用人物资料工具提供的编号，缺少来源详情时使用已有回查能力 |
| `harness/prompts/CHANGELOG.md` 与 `docs/experience/benchmarking-application.md` | 记录规则变化及真实模型验证结果 |

persona、synthesizer、reviewer 没有加载完整的 `WORKING_WITH_USER_PROMPT`，在各自现有位置修改相关语义；不为共用几句话注入整套用户协作规则。写作者、研究者和数据分析角色已继承共享引用规则。本阶段保留 `verify_citations` 及 `get_search_results`，不提前删除仍有消费者的工具。

数值比较与指标条件继续由现有“科技项目分析” Skill 和角色核验要求负责。验证时检查执行角色是否实际读取适用的比较方法；不把全部领域规则复制进引用 Prompt。

## 验证范围

本次复用文件处理函数和独占调用机制，修改相应 Prompt 并接入对标 reviewer。以下是设计时确定的验证范围，实际执行和证明边界见下一节：

| 场景 | 要证明的结果 |
| --- | --- |
| 工具复用与委派 | 主子角色使用同一 write/edit 检查逻辑，数据分析报告无需新增 verify 权限；benchmarking 能委派现有 reviewer |
| 通用知识库与 DARPA 搜索、直接阅读、非空关联资料 | 相同 `document_id` 复用已登记 index，直接阅读和关联查询也能引用 |
| 网页与知识库混合回答 | 模型填写短标签；公开内容、历史消息仍有正确标题和链接 |
| 研究者交回文件，再由主助手送审 | 正常写入的正文和最终交回文件已有完整属性；审阅者读取到来源身份和证据材料；引用错误后仍能发送补证请求 |
| 同批写入与消费、连续编辑 | 受管写入单独执行，避免同批发送或导出提前消费文件；补全后再编辑可按当前原文准确匹配 |
| 原作者接收反馈 | 子助手写入有误的引用后，错误进入该子助手的工具结果；文件、行列和片段对应本次保存内容，公开投影不暴露详细片段 |
| 大文件及 bash 编辑 | 1–10 MiB 的既有 Markdown 校验仍可用；不能把自动范围之外的文件误报为已补全 |
| OPTIMA／HyDDENN 比较表 | 表格关键数据有对应来源；保留 `better than` 含义，保留 `TOPS/W in the MAM` 的条件范围，联合指标不增加原文没有的定义 |
| 引用编号有效但原文不支持正文 | 审阅指出证据与论断的具体差异，不把 `verify_citations` 成功当成事实成立 |
| 无效编号、错误格式及返修 | 文件保留本次正文修改，反馈引用未通过；作者可根据原文片段 edit，下一次调用重新检查 |
| 账本缺失、锁等待或读取故障、混合错误 | 报告引用检查未完成并保留本次正文；系统故障不被描述成标签写错；内容无引用时照常保存 |
| 文件写入失败和取消 | 内容校验成功不能掩盖文件写入失败；未完成操作不返回成功 |
| 补全后的正文超过 1 MiB | 最终文本大小检查在写入前返回错误，原文件保持原样，新文件不被创建 |
| 已有 Markdown 与 DOCX/PDF 消费者 | 混合引用、表格内引用和重复来源可以预览、导出；保持现有来源编号与脚注编号语义 |

补全动作本身不调用模型，使用已有待写字符串查询本地 SQLite，选择最终文本后保存一次；独占工具调用、精确编辑重读及错误修正可能增加轮次。当前每份文件将来源编号去重后用同一 SQLite 连接查询，内部仍按编号执行 SELECT。

## 2026-10-21 实施验证

后端定向测试通过 124 项，另外一项表格回归通过。覆盖真实 SQLite、Redis 和 Sandbox、作者 ToolMessage、公开摘要、账本缺失与损坏、锁等待、体积边界、手动大文件校验、独占调用及 reviewer 装配。前端整合最新 develop 后，聊天引用、工具摘要与工具分组三组共 57 项通过，四个变更文件 ESLint 通过。

后端实现提交 `2435dafa` 的门禁通过 48 项治理检查、865 项业务检查；整合并行角色改动后的最终合并提交 `20a23a1a` 通过 48 项治理检查、765 项业务检查，已合入 develop。两轮检查存在重叠，不相加；各有 35 项跳过、12 项 external 排除及 4 项既有依赖弃用警告。跳过的评测平台用例需要显式配置专用 Langfuse 测试项目；本次真实模型验证使用独立资源，未写入正式评测平台。前端实现提交为 `5419b281`，与最新开发分支整合为 `d4f896dc` 后已合入 develop。

开发服务已通过既有 `./service/frontend-build.sh && ./service/run.sh` 完成生产构建和前后端更新，构建包含 TypeScript 检查。验收时运行 fullstack `4d3908d4`、后端 `20a23a1a`，均包含本次实现；fullstack 同时包含并行任务后续合入的改动。前端 `http://127.0.0.1:7000/login`、后端 `http://127.0.0.1:7006/docs` 和 `/openapi.json` 均返回 HTTP 200，后端主进程及 10 个子进程正常。

真实模型通过正式 Sessions、工具与 Prompt，在独立 PostgreSQL、Redis、Elasticsearch 中完成三轮。主模型为 `deepseek/deepseek-v4-pro-thinking`，审阅模型为 `deepseek/deepseek-v4-pro`：

| 场景 | 结果 | 耗时 |
| --- | --- | --- |
| 网页与知识库混合表格 | 一次 write，文件中的 11 个引用全部补全 | 109.78 秒 |
| 受控错误编号 | 返回第 5 行第 32 列及第 3–7 行原文；作者一次 edit 修复并通过 | 17.72 秒 |
| 原文审阅 | 实际读取正文及 OPTIMA 原文，识别将目标写成成果、温度与精度条件扩大、desc 失实 | 43.39 秒 |

混合表格的最终聊天回复又给出了事实表格，但 raw final 和公开 final 都没有 citation，说明本次漏引发生在模型生成环节。reviewer 将未提到面积效率判为问题，受控句只陈述吞吐量和能效，没有穷尽所有指标的主张；结尾又称 desc 本身无误，与前文冲突。主助手转述保留了该多报。这些结果证明自动处理和受控返修可用，引用覆盖与审阅准确性尚未全面通过。

返修输入明确要求使用 edit，不能由此推算模型自行选择工具的概率。Eval 使用 `pool_size=0`，宿主文件读写成功；容器刷新由真实集成测试覆盖。本次三轮不代表全库召回、所有角色或多次运行成功率，也未针对样例继续增加 Prompt 条款。

表格问题已用真实产物复现：来源标题 `About DARPA | DARPA` 中的竖线使五列表格变为六列；desc 中的竖线也会影响原始 Markdown。统一补全函数将属性内的竖线编码为 `&#124;`，真实 Markdown 解析和前端 GFM 解析保留列数，DOCX/PDF 共享预处理能恢复原字符并放入表外脚注；后续 edit、verify 不会重复编码。前端也兼容历史完整标签的裸竖线标题；包含该实体的 URL 最终正确渲染为 `%7C`。竖线专项覆盖 Markdown/GFM 解析和导出共享预处理，未单独生成 DOCX/PDF 二进制；提交门禁已运行既有真实混合来源 DOCX/PDF 导出回归。

正式补全函数的本地 SQLite 测量每组执行三次：10 个来源／10 个标签中位 2.08 ms；100 个来源／200 个标签中位 10.86 ms；100 个来源／2000 个标签中位 73.27 ms。测量不包含模型、文件保存和容器刷新。

完整模型输入、Prompt、消息、文件、来源账本、表格与导出证据、性能结果、测试报告和服务更新日志保存在开发机主后端 `.test-impact/citation-auto-check-20261021/`。详细结果见其中 `citation-auto-eval/findings.md`，正式项目记录见 `docs/experience/benchmarking-application.md`。远程前后端临时工作树及 Git 登记均已移除，测试临时目录随工作树清理；任务分支、提交和归档材料保留。

设计历史：人工调用工具方案见 `24e5266`、`ce2fccb`；此前自动接管方案经 `92080b7` 修订后复核通过，结论记录于 `161cee6`。2026-10-21 用户将本次范围收窄为 write/edit 的 Markdown 检查，bash 暂缓自动处理，并要求错误包含具体行号与原文片段。独立审阅 `725319d` 确认主流程可采用，要求补齐最终文本大小检查、公开投影状态并修正 DATGS 反馈事实和成本说明；修订后经原审阅者定向复核通过。
