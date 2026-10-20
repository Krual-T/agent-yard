---
type: Note
title: "DARPA 引用自动补全与审阅适配方案"
description: "保留 SQLite 与 index、desc 短标签，评估由中间件接管文件补全、错误反馈及交接校验"
status: draft
generated:
  by: process:codex
sources:
  - resource: conversation://codex/01a1582e-fb5d-7c01-971f-f1e5c80dda24
    author: human:tang-shaokun
  - resource: git://darpa_backend/da59660a/app/modules/agent/
    author: process:codex
  - resource: git://darpa_fullstack/ef6647fe/frontend/
    author: process:codex
  - resource: git://datgs-backend/38ebda93/server/agent_runtime/
    author: process:codex
  - resource: git://datgs-backend/49702cc8/server/agent_runtime/prompts/write/zh/sub_agent/research_specialist.md
    author: process:codex
---

# DARPA 引用自动补全与审阅适配方案

2026-10-21。用户明确继续使用现有 SQLite，模型填写 `index + desc`，系统补齐来源信息。本轮进一步提出：列出没有引用校验工具的角色，评估由中间件自动补全、出错时提醒模型，从模型工具表移除 `verify_citations`。结论是自动接管主要写作路径可行，推荐先接管 write/edit 与结束前校验；当前支持的大文件和 bash 编辑还没有完整的自动处理入口，暂时保留原工具。这是源码评估及建议方案，尚未实施，也未运行模型实验。

核查位置为开发机 `fayu-dev-tsk:/home/tsk/projects/darpa_fullstack`，fullstack 为 `develop@ef6647fe`，独立后端为 `darpa_backend/develop@da59660a`。DATGS 后端对照版本为 `38ebda93`。方案文档在本机 LifeKernel 的任务工作树维护并合入 `main`。以下实现判断来自源码；[上一轮实施及模型样本](benchmarking.md#统一知识库引用实施记录)属于历史验证。

## 工具权限与 DATGS 对照

核查到的 12 个角色中，以下 3 个没有 `verify_citations`：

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

因此复用的是补全函数、具体错误反馈和有限次修正的机制。DARPA 需要补上适合自由文件工作流的处理范围及写回时机，不能直接复制固定写作阶段。

## 已有能力与本轮范围

| 环节 | 当前实现 | 本轮处理 |
| --- | --- | --- |
| 来源保存 | `harness/search_ledger.py` 的 `artifacts/search_records.sqlite3`，已有 `citation_index`、`web_record`、`kb_record` | 继续使用当前表结构与编号 |
| 知识工具 | 通用搜索、阅读和三个 DARPA 工具共用 `knowledge_context.py:add_document_citations`，成功登记后返回 index | 复用；通用与 benchmarking 不再另建引用路径 |
| 来源身份 | 网页按规范化 URL、知识文档按 `document_id` 去重，主子助手共用 sandbox | 保持；无需另存 `kb_id` 或新增 `doc_id` 别名 |
| 消息补全 | `CitationHydrationStream` 与 `EventProjector` 补全公开内容，最终公开消息供历史恢复 | 保持 |
| 文件补全 | `verify_citations` 查当前 SQLite，成功后原子写回，引用无效时保留原文并返回错误位置 | 提取为内部文件处理函数，供中间件和现有工具共用；本阶段保留工具 |
| 展示与导出 | 聊天、子助手与 Markdown 预览使用 `linkifyCitations`；DOCX/PDF 读取完整标签生成脚注 | 复用现有消费者 |
| 材料交接 | `orchestrator.py:_archive_subagent_result` 从最后一条模型消息取原文，`subagent_result.py` 原样保存 | 结束前中间件先校验并补全最终消息，归档读取更新后的同一条消息 |
| 对标送审 | `BenchmarkingAssistant.subagents` 只声明 researcher、synthesizer、writer，无法委派 reviewer | 直接加入现有 `BuiltinReviewerSubAgent` |
| 审阅 | reviewer 可回查账本和读取材料，但当前数字复算指令以 `desc` 为依据 | 改为以原文摘录、数据及其定位核实数字和条件 |

建议增加一个主子助手共用的引用中间件，接入 `orchestrator.py:_build_middlewares`，复用现有补全核心、文件路径授权、原子写回和 sandbox 刷新逻辑。仅登记尚未通过校验的文件路径与修正次数，并随现有 Agent checkpoint 保存；不新增数据库表、来源池版本或文件指纹。复用 `ExclusiveToolCallMiddleware` 让受管写入单独执行。对标应用继续按上一轮方案接入已有 reviewer。SQLite 的现有附加字段继续兼容导出，前端继续消费完整标签。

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
    F --> V["写后自动补全；结束前检查未解决问题"]
    L --> C
    L --> V
    C --> UI["聊天与历史展示"]
    V --> R["读取补全文件并审阅"]
    V --> E["Markdown 预览和文档导出"]
```

## 自动处理流程

1. **写后自动处理。** `write/edit` 成功写入 `.md/.markdown` 后，中间件立即调用内部文件补全函数。路径来自工具真实结果，并复用 sandbox 授权；不扫描其他助手和历史目录。使用已有独占机制，使写入及补全过程单独完成，再允许后续工具消费文件。安装版 LangGraph 对同批工具使用 `asyncio.gather` 并发执行，不能依赖同批调用自然先写后读。
2. **把错误交回作者。** 校验失败时明确反馈“文件已写入，引用检查失败”，附文件、位置、错误码和短片段。补全过程保留刚写入的草稿，不把工具写入成功伪装成没有发生。记录尚未解决的文件路径，并随 checkpoint 保存，停止后继续仍能处理。允许作者继续搜索、发送补证请求和运行修复命令，不阻断全部协作或 bash 调用。
3. **复用现有处理核心。** 调用 `hydrate_citations_for_workspace(..., invalid_policy="error")`，按 SQLite 生成来源属性。每份文件全部引用有效才原子替换；内容未变则不写。写后或现有 verify 工具确认成功的路径从未解决列表移除，不持久保存成功清单。后续受管修改重新检查，不能因曾经成功而跳过。
4. **在结束前兜底。** `aafter_agent` 检查未解决文件和最终 AI 消息。成功后，以相同消息 ID 更新最终正文并保留其它字段；随后子任务归档读取这条消息。校验失败时以隐藏系统反馈回到同一模型修正。主助手和子助手均安装，因此 persona 的最终答复和数据分析的正常 Markdown 写入都不需要新增工具权限。
5. **控制修正。** 结束前首次失败后最多再给 2 次修正机会，且服从剩余模型调用预算；不能在预算耗尽、工具已被禁用时继续空转。达到上限则保留文件，让本次运行明确失败，并通过已有通知告知主助手或用户。中间写入收到的错误也受现有单轮预算约束。

写后补全会改变标签中的属性。继续编辑含引用的原句时，沿用已有 edit 约定，先 read 当前内容再做精确替换；工具反馈需要说明内容已补全。这是提前保证常规材料可读的实际成本，不再承诺局部编辑期间文件始终保持短标签。

**本阶段保留现有 verify 工具及角色权限。** 虽然 bash 和数据分析 Prompt 通常要求正文使用 write/edit，`edit.py:29–35、58–59` 对超过 1 MiB 的文件明确指引使用 bash 与 `sed -i`，原 verify 支持到 10 MiB。大文件、其它脚本生成或改写的 Markdown，以及需要处理的历史材料，继续通过原工具校验；缺少工具的角色仍按既有方式交给有权限的主助手或研究者。只覆盖 write/edit 还不足以把这些已支持能力撤掉。

完整移除工具的条件是：这些正式支持的正文生产与编辑入口也能可靠给出产物路径，并接入同一自动处理函数，且验证送审和导出前读取的是补全版本。当前 bash 没有修改文件清单，不能假设中间件知道任意脚本写了什么。本轮不新增全 sandbox 扫描、文件监听或路径猜测，后续若要求一次完成全覆盖，再设计这些入口的明确产物登记。

每份文件保持一个写作负责人，送审后暂停并行修改同一文件；中间件不提供跨助手并发编辑事务。正常写后成功的材料可以直接送审或导出；坏引用收到具体反馈后应先修正，不承诺任意协作消息发送时所有草稿必然有效。流式公开消息仍可能在结束前展示，现有公开投影丢弃坏标签的行为不能代替严格校验。

## 审阅职责与能力边界

主助手送审时提供正文和已有证据材料路径。常规文件写后自动补全成功即可交接；大文件及未覆盖入口沿用现有工具校验。reviewer 对照来源原文或摘录、数据和定位，核实数值、比较符号及适用条件。`desc` 是模型的引用说明，不能充当独立证据。reviewer 当前没有原文检索工具，材料不足时由主助手或研究者补充。

persona 的研究材料通过研究者完成上述自动交接，人物顾问本身只需使用已有 read 和 `get_search_results`；无需扩大文件写权限。结构图和 PNG 不插入 XML 标签，其 Markdown 说明及最终答复走共同链路。

中间件能检查格式、编号是否登记并补齐来源身份；不能找出所有漏引事实，也不能证明来源支持正文。引用覆盖率与事实准确性仍由 Prompt、阅读原文和审阅共同负责。DATGS 校验工具还有来源身份基线保存逻辑，DARPA 当前没有对应职责，本方案不额外复制该对象。

## Prompt 改动

共享引用规则在 `harness/prompts/shared/zh/working_with_user.md` 原位置重写。建议正文：

> 为了让用户知道信息从哪里来，也方便核对，引用网页或知识库中的事实、数据时，在对应文字旁标注 `<citation index="17" desc="引用内容的简要说明" />`。表格中的关键数据也要能看出对应来源，可以标在相关单元格或同一行。
>
> `index` 使用工具或上游材料给出的来源编号，`desc` 用正文的语言简短说明引用了什么。你只需填写这两个属性，系统会补齐来源信息，并显示为可点击的引用。没有编号的材料保留真实链接或文件定位。
>
> 用 write/edit 写入的 Markdown 文稿会自动检查引用，答复结束前也会检查。如果格式或编号有问题，系统会告诉你具体位置，修改后继续即可。引用是否准确，仍要对照原文。

大文件和 bash 编辑的手动校验要求保留在相关工具说明及作者职责位置，不让共享 Prompt 继续罗列每个角色的权限。只有全部正式入口自动覆盖后，才可把上段简化为“系统会自动检查引用”，并取消手动调用要求。

其余修改留在现有职责位置：

| 位置（相对 `app/modules/agent/`） | 修改内容与原因 |
| --- | --- |
| `applications/benchmarking/assistants/main/definition.py` | 导入现有 `BuiltinReviewerSubAgent` 并加入 `subagents`，让对标主助手能够委派审阅；角色本身及其权限保持不变 |
| `harness/assistants/builtin/researcher/prompts/zh.md` 的“材料与引用” | 引用随事实和数据交接，保留原文摘录、阅读行号和必要条件。正文中的引用说明不代替证据材料 |
| `applications/general/assistants/main/prompts/zh.md`、`applications/benchmarking/assistants/main/prompts/zh.md` | 送审时提供正文和已有证据文件，常规路径不再手动校验，保留未覆盖材料的接收处理职责 |
| `harness/assistants/builtin/reviewer/prompts/zh.md` | 将数字复算依据改为原文和原始数据；正常自动成功的材料直接读取，旧材料或未覆盖路径仍可使用原工具 |
| `harness/assistants/builtin/synthesizer/prompts/zh.md` | 引用段按相同自然表达重写，常规写作自动处理，保留未覆盖路径的校验责任 |
| `applications/persona/assistants/main/prompts/zh.md` | 原有引用段说明动机和系统补全，继续使用人物资料工具提供的编号，缺少来源详情时使用已有回查能力 |
| `harness/prompts/CHANGELOG.md` 与 `docs/experience/benchmarking-application.md` | 记录规则变化及真实模型验证结果 |

persona、synthesizer、reviewer 没有加载完整的 `WORKING_WITH_USER_PROMPT`，在各自现有位置修改相关语义；不为共用几句话注入整套用户协作规则。写作者、研究者和数据分析角色已继承共享引用规则。本阶段保留 `verify_citations` 及 `get_search_results`，不提前删除仍有消费者的工具。

数值比较与指标条件继续由现有“科技项目分析” Skill 和角色核验要求负责。验证时检查执行角色是否实际读取适用的比较方法；不把全部领域规则复制进引用 Prompt。

## 验证与实施顺序

先复用文件处理函数并实现常规自动链路及独占调用，验证交接和失败行为，再修改相应 Prompt 并接入对标 reviewer。完整移除工具作为覆盖其它正式入口后的工作，不纳入本阶段。需要以下有明确目的的验证：

| 场景 | 要证明的结果 |
| --- | --- |
| 角色装配与委派 | 所有主子角色安装中间件；数据分析报告和 persona 最终回复无需 verify 工具；benchmarking 能委派现有 reviewer |
| 通用知识库与 DARPA 搜索、直接阅读、非空关联资料 | 相同 `document_id` 复用已登记 index，直接阅读和关联查询也能引用 |
| 网页与知识库混合回答 | 模型填写短标签；公开内容、历史消息仍有正确标题和链接 |
| 研究者交回文件，再由主助手送审 | 正常写入的正文和最终交回文件已有完整属性；审阅者读取到来源身份和证据材料；引用错误后仍能发送补证请求 |
| 同批写入与消费、连续编辑 | 受管写入单独执行，避免同批发送或导出提前消费文件；补全后再编辑可按当前原文准确匹配 |
| 停止后继续及并行助手 | 当前助手的未解决路径能从 checkpoint 恢复，不扫描或改写其它助手正在编辑的文件 |
| 大文件及 bash 编辑 | 1–10 MiB 的既有 Markdown 校验仍可用；不能把自动范围之外的文件误报为已补全 |
| OPTIMA／HyDDENN 比较表 | 表格关键数据有对应来源；保留 `better than` 含义，保留 `TOPS/W in the MAM` 的条件范围，联合指标不增加原文没有的定义 |
| 引用编号有效但原文不支持正文 | 审阅指出证据与论断的具体差异，不把 `verify_citations` 成功当成事实成立 |
| 无效编号、错误格式及返修 | 具体错误回到同一模型；失败文件原文保留；修正后重新检查；超过次数或预算耗尽时明确失败，不把不完整材料标成完成 |
| 已有 Markdown 与 DOCX/PDF 消费者 | 混合引用、表格内引用和重复来源可以预览、导出；保持现有来源编号与脚注编号语义 |

补全动作本身不调用模型，成本是读取本次写入的文件、本地 SQLite 和必要时写回；工具批次拆分、精确编辑重读及错误修正可能增加调用。当前每份文件将来源编号去重后用同一 SQLite 连接查询，内部仍按编号执行 SELECT，不能称为一条批量 SQL；目前没有性能测量，不给毫秒承诺。实现时测补全耗时、文件数、重复编号量、错误修正轮数及模型额外调用，只有出现真实瓶颈再优化查询。

真实任务继续比较引用覆盖与原文保真，保留 Prompt、工具调用、补全前后文件和来源记录；不能用格式通过率代替引用质量。产品验证尚未执行。

设计历史：上一轮 `24e5266`、`ce2fccb` 的人工调用工具方案已完成独立审阅。本轮 `142fdf5` 初审为需修改：全局协作门禁阻断补证、同批工具并发破坏先写后检假设、大文件 bash 编辑仍未覆盖。已按裁决改为写后自动处理、复用独占机制并暂留原工具；保存为 `92080b7` 的修订文本经原审阅者复核通过，无剩余阻断项。该结论只针对可行性评估，产品代码及模型验证仍未执行。
