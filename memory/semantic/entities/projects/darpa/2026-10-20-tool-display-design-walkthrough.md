---
type: Research Record
title: DARPA 工具展示公共字段设计推演
description: 后端提供明确业务属性，前端按工具注册展示并复用组件；包含 37 个工具的覆盖分析与协议推演
status: draft
sources:
  - resource: conversation://codex/01a15815-a4d2-7da3-a53b-5c41e5c78511
    author: human:tang-shaokun
  - resource: command://ssh/fayu-dev-tsk/2026-10-20-tool-display-audit
    author: process:codex
---

# DARPA 工具展示公共字段设计推演

本稿始于 2026-10-20，设计核查时前端为 `develop@1c07a884`，后端为 `develop@a92ee597`。目标仓库是 `fayu-dev-tsk:/home/tsk/projects/darpa_fullstack` 及其独立后端 `darpa_backend`。2026-10-21 本人已授权按“当前建议与适用边界”实施，当前代码和验证状态见[全部工具协议示例](/semantic/entities/projects/darpa/2026-10-21-tool-protocol-examples.md#方案依据与验收范围)。

需求来自根 `TODOS.md` 和本次讨论：统一全部工具的展示与公开返回；名称与内容获取参数分别表达；文件由后端提供 `file_id`；对象中省略所属会话 `thread_id`；分类、计数与可点击性分别表达；无需历史兼容。用户进一步要求验证当前工具覆盖和新增工具的扩展方式。行内引用继承字号、行高和基线，移除纵向 padding。

## 当前建议与适用边界

2026-10-21，汤少坤明确倾向 assistant-ui 的 render 组织方式，并说明自己的原则：“后端把逻辑都封装好，前端只需要用其中的文字和业务属性”，尤其不希望 Skill 还需要前端特殊匹配。本节据此明确职责；本人随后要求开始修改，前后端实现沿用本节方案。

当前方案的完整示例见 [37 个工具改后示例](/semantic/entities/projects/darpa/2026-10-21-tool-protocol-examples.md)，逐项列出公开输入、完整结果与 render 展示，并说明聊天摘要转换。需要查看变更缘由时，参阅基于后端 `738bf369` 的 [37 个工具逐项对照](/semantic/entities/projects/darpa/2026-10-20-tool-protocol-diff.md)。工具语义以实际业务为准；例如 `wiki_rename_page` 修改的是 slug，不能修改标题。

当前建议是统一对象引用、补全已经发现的公开数据缺口，并复用现有 Presenter、分组和详情链。共享对象约定纯名称 `label`、业务分类 `category`、可选规范身份 `key`、可选内容定位 `content`；文件定位由后端提供真实 `file_id`，交付文件提供明确标记供现有卡片消费。

公开 `input/output` 保留各工具明确的业务字段。输入目标、成功结果和详情行中的对象使用共同引用类型；`success`、`result_kind`、`reason`、业务状态、命中数、替换次数等保留在现有语义位置。工具只补实际缺失的成功对象、可信数量及身份列表完整信息。前端仅在成功对象全部列出且规范身份明确时精确去重；未知数量、截断和业务查询总量继续分别处理。

| 位置 | 建议改动与复用 |
| --- | --- |
| 后端公开投影 | 提供真实名称、规范身份、分类与可用内容定位；补齐 Wiki 等工具被过滤的必要字段，继续遵守公开数据范围 |
| 后端存储与详情 | 复用现有完整公开 output、摘要裁剪和详情分页，详情中的对象采用共同引用；按实际业务补全当前缺失的详情提取 |
| 前端 Presenter 与分组 | 将后端明示的对象、结果、数量和身份映射为展示文案及组摘要；补缺失工具适配，移除名称正则判断。前端按规范身份合并已知对象，后端负责单次业务数量及成功对象集合 |
| 前端引用与预览 | 统一字号、行高、基线和交互；工具引用直接按 file_id 打开，正文相对路径继续使用既有路径解析 |
| 提问、任务板、智能体与评测 | 保留各自现有业务结构；共享引用消费者同步接入，保持已有交互与证据语义 |

按钮高度本身属于前端样式问题。全局待办需要前后端配合，因为可靠的内容定位、业务分类和公开结果必须由后端提供。数据库结构、模型工具参数及 Agent 执行机制保持原有职责。

新增普通工具复用共同对象类型和现有 Presenter 类别，必要时登记工具适配；新内容入口补对应打开能力，新交互提供专用 View。现有 37 个工具已明确登记；新工具仍需判断其业务语义和交互能否复用。

### 按工具注册展示的实施计划

后端封装业务识别、授权、业务计算和公开数据筛选；前端负责布局、样式、交互及基于明确字段的展示组合。`category === "skill"` 选择 Skill 的展示方式属于字段消费；从中文后缀、引号或路径猜测 Skill 身份不再属于前端职责。工具公开结果、Cell 执行状态和智能体任务状态继续使用各自现有归属。

2026-10-21 设计核查使用前端 `develop@fc3626fe` 和后端 `develop@49092423`。已有 `tool-presentation.ts` 的 `{ presenter, View }` 注册表和后端 `ToolProjector` 足以承接该职责划分。Skill 身份现由后端挂载和注册配置提供，公开筛选及前端消费明确的 `category`。

1. **后端明确返回业务事实。** 在现有各工具 `ToolProjector` 中提供共同对象引用：纯名称 `label`、明确分类 `category`、已确认身份 `key`、可用内容定位 `content`、实际交付物标记 `delivery`。成功对象、失败或部分成功、计数、分页等仍由各工具的业务字段表达；公开筛选、摘要和详情链保留这些字段。Skill 识别复用后端的挂载信息和 Skill 注册信息，公开结果隐藏原始路径与正文。
2. **前端按工具登记展示。** 沿用现有 `{ presenter, View }` 注册：Presenter 将明示字段整理成文案、引用与分组贡献，View 组合组件。已有普通工具共享 `DefaultToolView`，提问、任务板等沿用专用交互。每个新工具同时定义后端公开结果和对应前端适配，能够复用时登记已有实现。当前采用 render 的组织方式，不增加 assistant-ui 依赖或第二层注册表。
3. **统一引用组件及调用方。** 工具中的名称、详情条目和交付卡片消费相同引用；`content` 存在时按其类型打开，无内容入口时显示文字。文件使用后端确认的 catalog `file_id`，知识资料使用明确 ID，交付物使用 `delivery`，工具引用不再解析中文路径或 URL 来推断业务身份。智能体继续使用原生 `agent_id`。正文中的相对文件链接继续由现有正文链接功能处理。
4. **完成全部工具适配与样式调整。** 按 37 个工具对照逐项处理数据缺口和实际消费者，补 Wiki 等缺失展示；复用现有详情分页、站点图标和分组能力。统一行内引用的字号、行高、基线与留白，解决可点击名称把整行撑高的问题。
5. **沿真实数据链验收。** 验证 Skill 改名不影响身份和展示；名称恰好包含“技能”的普通文件仍按文件处理；失败与部分成功只统计实际成果；同一规范 `key` 的对象更改 `label` 后仍按身份合并，文件路径改名后沿用 catalog 返回的新身份；四项以上的摘要不伪造跨调用精确数量。验证字段经过完整存储、SSE、历史和详情仍然保留，文件预览及网页图标可用，并检查正文、命令和私有路径继续遵守既定公开边界。实际验证范围见[实施记录](/semantic/entities/projects/darpa/2026-10-21-tool-protocol-examples.md#方案依据与验收范围)。

Skill 的公开输入片段示例为 `{"targets_preview":[{"label":"资料研究","category":"skill"}],"target_count":1}`，成功结果仍可为 `{"success":true}`。前端按字段展示“已阅读‘资料研究’技能”，无 `content` 时不提供打开入口；Skill 不进入业务资料阅读数量。普通文件即使同名，仍由后端给出 `category:"file"` 及真实内容定位。成功的 Skill 结果保持不带业务文件成果，避免前端从显示文案重新识别和排除。

2026-10-20 必要性复核已回到源码核对：`ToolOutcome`、`ToolGroupContribution`、等待及停止 Presenter 已存在；公开 output 已支持完整保存、有限摘要和详情分页。这些现有归属足以承担动作、结果和存储职责。下方完整协议保留为此前的可行性推演记录，实施范围以本节为准。后端继续使用 `EventProjector` 与 `ToolProjector`，前端 View 负责 render。

## 业界做法对照（2026-10-21）

本轮查证回应“工具集合 A 映射到展示模式集合 B 是否属于好的设计模式”。结论是：工具级适配与可复用展示组件有明确官方实践；这些资料不足以支持“所有工具的业务结果都应属于一个预先穷举、封闭的 B 集合”。B 更适合表示可组合、可扩展的展示能力，工具保留各自明确的业务 schema。

| 官方资料 | 实际做法 | 对本方案的启示 |
| --- | --- | --- |
| [Vercel AI SDK：Generative User Interfaces](https://ai-sdk.dev/docs/ai-sdk-ui/generative-user-interfaces) | 工具返回业务数据，客户端按工具类型及调用状态选择 React 组件；天气与股票工具分别向 Weather、Stock 组件传递各自结果 | 工具结果与 UI 通过适配关联，不要求先统一全部业务输出 |
| [assistant-ui：Tool UI](https://www.assistant-ui.com/docs/tools/tool-ui)、[工具总览](https://www.assistant-ui.com/docs/tools) | toolkit 按工具登记 render，已有后端工具可只注册展示；没有专用 UI 时使用 ToolFallback | 复用组件、工具注册与默认展示可以并存；复杂工具可以保留专用交互 |
| [MCP 工具协议（2025-11-25）](https://modelcontextprotocol.io/specification/2025-11-25/server/tools) | content 提供文本、图片、资源链接等通用内容类型，structuredContent 和各工具的 outputSchema 承载业务结果；协议不规定特定用户交互模型 | 共享资源原语与独立业务 schema 可以分开设计；MCP 本身不是统一工具界面的规范 |
| [A2UI：Catalogs](https://a2ui.org/concepts/catalogs/)、[Renderers](https://a2ui.org/reference/renderers/) | Agent 生成匹配组件目录的 UI 描述，客户端映射到实际组件；目录可扩展，也可对应应用已有设计系统 | “展示集合 B”可以成为独立协议，但此时还需要校验、渲染和交互生命周期；目录并非永久封闭 |

以下是结合 DARPA 现状作出的工程判断，不是上述项目对 DARPA 的直接建议：

- 共享对象引用、状态组件、列表和文件卡片有实际消费者，值得复用。一个工具可以组合多个展示组件，多个工具也可以复用同一组件；新增工具仍可能需要适配。
- 文件数、命中行数和替换次数不能为了统一而丢失区别。Cell 执行状态已有归属，不应在 display 中再复制一套；工具特有交互也不应依赖通用组件不断增加专属开关。
- 当前没有让 Agent 动态编排整块界面的需求，因此无需引入 A2UI，或自行建设布局语言与解释器。后端驱动 UI 本身有合理应用场景，这里需要控制的是当前投入范围。
- 本项目继续采用本页“当前建议与适用边界”：统一真实对象引用，保留各工具业务结果，复用 Presenter、状态、分组和详情链，补已确认的数据缺口。此次查证补充设计依据，不构成实施授权，也不代表 37 个工具的候选字段已经获得行业背书。

## 实际覆盖范围

后端有 34 个 Harness 工具与 3 个 benchmarking 应用工具，共 37 个注册工具；每个角色运行时选择其中的子集。前端已覆盖全部 37 个工具，`get_search_results` 与 10 个 `wiki_*` 工具消费各自明确的业务字段，公开筛选、摘要与详情保留共同引用及所需结果属性。

| 工具 | 动作与对象 | 必须保留的结果区别 |
| --- | --- | --- |
| `read` | 阅读文件或 Skill | 找不到文件时，执行 Cell 可能已结束但业务失败；Skill 可只有名称 |
| `write` | 写入文件 | 成功写入后才发布可用内容引用；输出文件可成为交付物 |
| `edit` | 修改文件 | 修改失败不贡献成功文件；同一文件多次修改按身份去重 |
| `glob` | 查找文件 | 匹配文件数量、截断情况和 Skill 准备用途 |
| `grep` | 搜索内容 | 公开模式以区分匹配次数、命中行数和文件数；原始路径及命中文本继续隐藏 |
| `bash` | 执行公开用途 | 无对象也可成功；原始命令和日志继续遵守公开范围 |
| `web_search` | 搜索网页 | 命中数、来源与零结果；搜索成功不表示已阅读 |
| `get_search_results` | 获取搜索结果 | 搜索记录与结果来源；不能按正文阅读统计 |
| `web_reader` | 阅读多个网页 | 每个网页 read/unavailable，整体成功、部分成功或全部不可用 |
| `search_knowledge` | 搜索通用知识资料 | 知识库授权、命中资料与片段数量 |
| `read_knowledge_document` | 阅读知识资料 | 解析短标识后补充公开标题和规范身份 |
| `search_darpa_knowledge` | 搜索 DARPA 资料 | 项目、公告筛选属于业务参数，展示使用公开主题和来源 |
| `read_darpa_knowledge_document` | 阅读 DARPA 资料 | 同一资料与通用阅读使用同一个规范身份 |
| `list_darpa_related` | 查询相关对象 | 项目、公告、资料等异构结果，数量按真实对象类别表达 |
| `persona_search_reference` | 搜索人物参考 | 命中处数与参考文件数分别表达 |
| `persona_read_reference` | 阅读人物参考 | 成功文件数与引用数量分别表达；没有预览入口时仅名称 |
| `view_image` | 查看图片 | 文件身份、读取失败、公开预览引用 |
| `image_reader` | 分析图片 | 多张输入与分析结果，工具返回错误时业务失败 |
| `check_manuscript` | 检查稿件 | 字数、疑点数；发现疑点不等于检查执行失败 |
| `verify_citations` | 校验引用 | 已核验数量、是否修改文件、是否仍需修改；明确 success=false |
| `spawn_agent` | 委派智能体 | 委派完成时子智能体可仍 pending |
| `send_message` | 向智能体发消息 | 发送次数与接收智能体数量分别表达 |
| `wait_agent` | 等待智能体 | completed、timeout、message 回执分别表达 |
| `cancel_agent` | 请求停止智能体 | cancelling 与 cancelled 分别表达 |
| `list_agents` | 查看智能体状态 | 列表是观察结果；当前状态另由 agents 数据提供 |
| `ask_user_question` | 提问与接收答复 | 等待输入、选项、回答、提交恢复；保留专用组件 |
| `update_task_board` | 更新任务板 | 更新操作成功与各任务 pending/in_progress/completed 分别表达 |
| `wiki_read_page` | 阅读 Wiki 页面 | 页面身份、标题、版本、读取范围与同名候选；公开输出不纳入整页正文 |
| `wiki_search` | 搜索 Wiki 页面 | 命中页面与搜索摘要 |
| `wiki_read_source_doc` | 阅读 Wiki 来源文档 | 文档身份和来源定位 |
| `wiki_write_page` | 写入 Wiki 页面 | created/updated 与页面版本 |
| `wiki_replace_text` | 修改 Wiki 页面 | 只修改当前页；成功页面数与替换次数分别表达 |
| `wiki_rename_page` | 修改 Wiki 页面 slug | 旧、新 slug 和同一页面身份；标题保持原值；受影响入链另计 |
| `wiki_delete_page` | 删除 Wiki 页面 | 成功结果可保留名称与身份，内容引用移除 |
| `wiki_flag_issue` | 记录 Wiki 问题 | 问题身份、类型和业务状态 |
| `wiki_read_issue` | 查看 Wiki 问题 | 单个问题或按页面查询的列表，后端游标分页 |
| `wiki_update_issue` | 更新 Wiki 问题 | pending/ignored/resolved 属于问题状态 |

<details>
<summary>完整协议候选的历史推演记录</summary>

## 候选公共字段

下面是逻辑定义，字段命名在实现时保持前后端一致。它定义公开展示数据；模型获得的工具结果、工具执行参数和内部日志继续由现有工具运行机制管理。

```ts
type Count = { value: number; relation: "eq" | "gte" }

type DisplayObject = {
  label: string
  key?: string
  category: "file" | "document" | "web" | "image" | "agent" | "skill" | "issue" | "item"
  content?:
    | { type: "file"; file_id: string }
    | { type: "web"; url: string }
    | { type: "knowledge"; knowledge_base_id: string; document_id: string; chunk_id?: string }
    | { type: "agent"; agent_id: string }
  delivery?: true
}

type DisplayFact = {
  name: string
  label: string
  value: number | string | boolean
  unit?: string
  relation?: "eq" | "gte"
}

type ToolDisplay = {
  action: { kind: string; label: string }
  targets: { items: DisplayObject[]; count?: Count; complete: boolean }
  result?: {
    outcome: "success" | "partial" | "failure" | "neutral"
    objects: DisplayObject[]
    objects_complete: boolean
    success_count?: Count
    facts: DisplayFact[]
    notice?: string
  }
  details_available: boolean // 从保存的公开详情是否非空派生
}

type ToolDetailItem = {
  object?: DisplayObject
  label?: string
  status?: { code: string; label: string }
  notice?: string
  facts: DisplayFact[]
  location?: {
    start_line?: number
    end_line?: number
    column?: number
    context?: string
  }
}
```

`ToolExecutionPayload` 保留 `tool_name`、`zh_name` 和用于真实子会话关联的 `child_thread_id`，增加 `display` 与仅在存储时保留的 `detail_items: ToolDetailItem[]`。通用界面不再从每种工具的 `input/output` 猜对象、动作、成功与否。`input/output` 仅保留已有提问、任务板等明确的公开业务结构；普通工具的展示字段迁入 `display`，公开详情迁入 `detail_items`，内部完整参数和结果不会因此公开。现有 `evidence` 及 `evidence_snapshot` 的专用序列化条件保留，评测证据不以展示摘要代替。

### 字段为什么存在

- **`label`**：纯对象名称；动作、引号和状态由前端组合。运行中名称尚未解析时允许使用公开的概括名称，解析后更新同一个 Cell。
- **`key`**：已确认的规范身份，用于重复对象统计。复用已有文档 UUID、页面 ID、问题 ID、文件 ID或 URL，并标明资源类别及必要作用域；不新增哈希。不用标题或翻译后的路径作为身份。无法确认时省略，前端不得自行拼造身份。
- **`category`**：业务分类决定量词、图标和准备动作处理；有身份但不可点击的资料也能正确统计。它与 `content.type` 分别描述业务类别和打开方式。
- **`content`**：公开且已支持的内容定位方式。缺省表示普通文字。文件定位用后端给出的 `file_id`；所属会话来自 `ToolDisplayContext.threadId`，不复制到每个对象。
- **`delivery`**：已有交付区文件卡片的消费者需要明确交付物标记。只对实际交付对象设置；移除前端按“交付区”中文路径猜测的逻辑。普通写入不自动变成交付。
- **`action.kind`**：稳定语义，复用现有 `ToolGroupAction` 和 Presenter 分类，并补充当前 Wiki 的改名、删除和问题操作。`action.label` 是公开的中性动作名称，例如“阅读”“删除页面”；供单工具与未知动作的通用展示使用。前端统一表达运行、完成和失败状态，不解析该文案。
- **`targets`**：本次打算处理的对象，供运行中、失败和取消摘要使用。`count` 是目标对象数量，不代表已成功处理。空列表且 `complete=false` 表示目标尚未完整解析。
- **`result.outcome`**：已确认的业务结果，补足执行状态无法表达的部分成功和中性回执。`objects` 只放本次主操作已确认成功的对象；失败对象与辅助影响对象保留在详情。删除成功的对象也可以在这里，且没有 `content`。
- **`objects_complete` 与 `success_count`**：`objects_complete=true` 必须同时满足全部成功主对象均已列出、每个对象都有非空规范 `key`。任一身份未知或摘要省略对象时必须为 false。`success_count` 是单次调用成功主对象的可信数量；未知数量省略，0 是已确认没有成功对象。完整时它可省略，若提供必须为精确值且等于按 `key` 去重后的对象数。
- **`facts`**：命中条数、替换次数、疑点数、页面版本、问题状态等明确的业务事实。`name` 是机器字段，`label` 和单位供显示；公共层只解释已声明的机器字段，其余按标签和值显示。`matched` 表示搜索命中数，`replacement_count` 表示替换次数，两者都不自动进入成功阅读数量。数值事实的 `relation` 说明精确值或下界。
- **`notice`**：已经公开的业务说明，例如“本次等待超时”“停止请求已接收”。逻辑不解析这段文字，结果分类来自 `outcome`。
- **`detail_items` 与 `details_available`**：前者保存经过公开投影的完整详情，后者由这个数组是否非空派生，决定是否提供展开入口。没有对象或成功数量的工具，也可以用说明行提供结果详情；不另行维护一个可能与数组不一致的布尔状态。

`display` 不增加执行 ID、时间、取消控制、重试状态或会话状态副本；这些继续属于现有 Cell 和 Sessions。

### 详情与专用交互

复用 `GET .../tools/{cell_id}/details` 所属的现有详情接口和分页入口。完整 `detail_items` 与 `display` 一起保存在现有 Cell JSONB 中；`tool_storage` 序列化保留数组，普通 SSE、历史列表和评测页面的工具摘要不发送该数组。详情接口校验所属会话访问权限后，直接读取已保存的数组并切片，不再根据工具名从旧 output 临时拼详情。

分页响应保留 `tool_name/items/total/offset/next_offset`，移除假定整页只有一类对象的 `kind`。`total` 是本次调用实际保存的详情行数，不能替代成功主对象数或业务查询总数。行序在一次结果中固定；响应给每行附加其数组下标作为已有 `source_index`，站点图标入口同步从该行 `object.content` 的网页引用读取地址。无需新增详情行 ID。

| 详情内容 | 行表达与计数规则 |
| --- | --- |
| 网页读取失败 | 独立行保留对象、失败状态与公开说明；不进入成功对象集合 |
| 混合项目、公告、文档 | 每行自行携带对象类别，不用一页一个类型限制异构结果 |
| 同一文件的多处命中 | 多行可共享 `key`，分别保留 `location`；详情行不按对象身份合并 |
| 页面改名 | “原名称”“新名称”两行共用页面 `key`；受影响入链另列辅助行 |
| 检查疑点 | 保留分类、事实和来源位置；疑点行数不作为被检查文件数 |
| 业务查询本身分页或截断 | 仅保存本次实际返回的内容；已有的总量、截断事实和续查说明按公开范围保留 |

`status.code` 是该详情行的业务状态，`status.label` 是其显示文字；它不改写 Cell 状态，也不参与主对象成功计数。工具投影器负责明确主结果与辅助详情的归属，前端不解析说明文字推导它们。

摘要序列化沿用最多四项预览：分别裁剪目标与成功对象，裁剪后将相应完整性设为 false；保留投影器已确认的单次计数。完整公共结果仍在 Cell 存储中。摘要省略的详情可继续翻页；工具自己没有返回的后续查询结果，不通过详情接口重新查询补入历史。本次结果的失败对象、旧/新名称及辅助影响记录不能只留在会被裁剪的摘要中。

提问仍由 `getClarificationQuestions`、`ClarificationCard` 和既有恢复提交处理；任务板仍由 `ToolTaskBoard` 消费已定义的任务项。两者的业务数据独立于通用摘要。新增专用交互必须提供具体类型和 View，通用字段不承载可执行代码或任意前端组件描述。

## 生命周期与计数规则

| 场景 | 公开事实与用户可见结果 |
| --- | --- |
| 开始阅读，尚未解析标题 | Cell=running，targets 为已知公开名称，result 缺省 |
| 运行中解析到文档标题 | 更新同一 Cell 的 targets；不改变执行身份或展开选择 |
| 完成读取，返回 success=false | Cell 保留真实执行结束状态，result.outcome=failure；前端显示阅读失败 |
| 三份资料，成功两份 | outcome=partial；result.objects 只含成功两份，success_count=2；失败对象在详情，失败提示保持可见 |
| 执行异常、没有业务结果 | Cell=failed 足以表示失败；不生成成功 result |
| 用户取消 | Cell=cancelled；已明确报告的成果可保留，未确认的对象不补成成功 |
| 等待超时或收到消息 | Cell=completed，outcome=neutral，notice 保存具体回执；智能体状态由 agents 提供 |
| 停止请求已接收 | Cell=completed，outcome=neutral；直到真实确认才表达“已停止” |
| 检查成功但有疑点 | outcome=success；疑点是 facts，详情说明检查结果 |
| Wiki 问题改成 resolved | 更新工具成功；问题状态保存为业务事实，不改写 Cell 状态 |

前端结果优先级：实际运行、等待输入和取消按 Cell 表达；Cell=failed 表达执行失败；Cell=completed 时必须使用已投影的业务结果，不把 result 缺失当作成功。运行中如果已经有确认成果，可更新结果事实，整体仍显示执行中。

分组复用 `summarizeToolGroup` 的现有规则：成功与部分成功只贡献已确认成果；失败和需要回答的项保持可见；准备动作与业务阅读分别处理；搜索与阅读可合句，阅读数量只来自阅读动作；写入与修改同一对象按 `key` 去重。发送消息按成功发送次数统计，等待和停止保留实际回执。

`Count.value` 必须为非负整数；`gte` 显示“至少”，不能呈现为精确总量。投影器与公共模型保证上述完整性和数量约束，摘要 serializer 在裁剪时同步调整完整性。

跨调用只有全部参与贡献的成功对象集合均完整、每项都有规范 `key`，才按身份去重并显示精确唯一数量。任一调用身份不完整时，不把多个成功数量相加为唯一对象总量；单次调用可使用自己的可信 `success_count`，多次调用采用“等资料”。同一标题对应不同 ID 是不同对象；不同标题对应同一 ID（例如改名）仍是同一对象。`targets.complete` 只声明目标是否枚举完整，不作为成功身份完整的证明。

## 能检验结构的实例

这些是基于已查代码的设计推演，示例标识为说明用途，未伪装成生产运行或测试结果。

| 推演输入 | 字段表达 | 应看到的结果 |
| --- | --- | --- |
| `read` 读取 Skill | category=skill，label=方法名，无 content，action.kind=prepare | 能说明查阅了方法；没有无效预览入口，不增加业务资料计数 |
| `read` 把目录当文件读取 | targets 保留目录名称；result=failure，无成功文件引用 | 阅读失败，可查看公开原因；不会把“工作区”画成文件预览入口 |
| `web_reader` 读取 A/B/C，仅 A/C 成功 | result.objects=A/C；success_count=2；详情保留 B 失败 | “已阅读 A 等 2 个网页”，同时保留未能读取提示 |
| 两次读取同一资料且标题发生改变 | 相同 key、不同 label | 阅读对象总数为 1；名称可更新，历史工具事实保留 |
| 返回两项且未截断，但一项没有规范身份 | objects_complete=false；单次可信数量可保留 | 不因数组完整就声称跨调用精确去重；不按名称补造 key |
| 搜索命中 100 个片段，来自 12 份文档 | facts.matched=100，单位=处；主对象按文档去重 | 命中数与文档数分别表达，已阅读数量为 0 |
| 工具返回 25 项，摘要仅展示 4 项 | objects_complete=false；完整详情保存 25 项 | 展开可翻页到剩余 21 项；跨调用不把 25 当作已知身份集合 |
| 查询总共匹配 100 项，工具本次只返回 20 项 | 业务事实保留总量与截断；详情 total=20 | 详情不能补查其余 80 项；不把查询总量当作本次成功处理量 |
| `wiki_rename_page` 从甲改成乙 | targets.label=甲，result.label=乙，同一页面 key；入链在详情 | 说明名称变化，不计作创建两个对象 |
| `wiki_delete_page` 成功 | result.outcome=success，对象有 key/label，无 content | 显示删除成功，名称保留为文字 |
| `wiki_replace_text` 在一页中替换五处 | success_count=1；replacement_count=5 | 显示修改一页、替换五处；该操作没有修改其他页入链 |
| `wiki_rename_page` 改名一页，同时更新三页入链 | success_count=1；事实为影响3页；辅助页面在详情 | 主操作一页与辅助影响三页分别表达，不混成四次改名 |
| `spawn_agent` 成功返回 pending | 委派结果成功；对象引用指向 agent_id | 委派完成与任务进行中同时成立 |
| `wait_agent` 返回 timeout | outcome=neutral，notice=本次等待超时 | 不显示研究任务已完成，不增加成功研究对象数量 |
| 一次命令完成但没有文件 | targets 和 result.objects 为空，outcome=success，facts/notice 可有值 | 正常显示操作结果，不要求造一个可点击对象 |
| 无前端专用登记的新文本转换工具 | 注册公开动作、对象、结果事实和详情 | 通用 View 完整显示；未知动作的组摘要按已完成操作数表达 |
| 新增生成报告工具，产生两份文件 | 两个成功文件对象，各自有 file_id；交付物明确标记 | 复用名称、预览、分组与交付卡片 |
| 新增需要地图编辑的工具 | 通用字段提供摘要和状态，专用数据与 View 提供编辑 | 明确新增交互的开发边界，不扩大通用字段为界面生成语言 |

## 新工具需要做什么

| 新工具带来的变化 | 实际开发边界 |
| --- | --- |
| 使用现有内容类型，结果可由动作、对象、事实和详情表达 | 在既有注册入口提供公开投影即可，默认 View 无需新增工具名分支 |
| 新增动作或业务对象类别 | 动作用公开名称和通用操作计数兜底；没有专用类别时用 item。需要特别的分组句式或图标时再扩展共享动作、类别映射 |
| 新增数据库记录等内容打开方式 | 先用名称与公开详情表达；要支持打开，需为该内容类型补充明确定位结构、授权读取入口和前端打开处理 |
| 新增地图编辑、实时控制等交互 | 通用部分继续负责摘要与结果，交互另有明确公开数据和专用 View |

通用性建立在工具开发者显式声明展示语义上，不要求前端或模型从任意原始 JSON 自动推断。工具缺少公开投影时在注册阶段报告，防止悄悄退回工具名、中文前缀或原始结果猜测。这里保证的是普通展示可以复用，不能据此承诺未知内容入口和未知交互都不需要开发。

## 在现有代码中的实现位置

### 后端生产与传输

现有路径是各工具的 `ToolProjector`，随后经过 `EventProjector`、`ToolExecutionPayload` 的 serializer，以及 `public_tool_input/public_tool_output/tool_output_summary`。当前 Wiki 字段被后续筛选丢弃，说明必须一起修改这条链。

统一公开模型和验证放在 `harness/presentation/`。每个工具投影器负责把业务返回变成共同结构；共享文件、来源和智能体投影逻辑按已有 `ToolProjector` 复用。注册时要求明确的投影，缺少投影立即报告；不能默认把原始返回原样发送给浏览器。最终 serializer 校验共同模型，移除重复的旧格式猜测和按工具名筛选分支。

开始、目标补充、完成、失败和取消继续走同一个 Cell 更新入口。目标补充以合并明确字段的方式更新 display，保留静态动作与已有事实；终态投影生成业务结果与完整公开详情。复用 `tool_storage` 与 Cell JSONB 保存完整数据，普通 serializer 输出有限摘要；详情接口读取 `detail_items`，不新增表或缓存。`evidence` 的存储及 `evidence_snapshot` 例外仍遵循原条件，展示迁移不改动评测证据边界。现有持久化、SSE、历史读取、子会话和评测快照同步采用新结构，本次无需历史兼容。

### 文件引用如何真实可用

现有 `WorkspaceService.file_id` 使用 sandbox 与公共路径生成既有 ID，`resolve_file` 要求命中实际公共目录。公共目录具有上传区、工作区、交付区、隐藏文件和符号链接等规则。单独计算一个形似 file_id 的字符串不能证明可预览。

复用 `projector_factory` 现有依赖注入入口，由 Sessions 提供范围明确的文件引用解析回调给 EventProjector。回调复用 WorkspaceService 的目录与授权可见规则，将工具真实解析的路径映射为已有 file_id 和公开名称；Harness 不导入 Sessions。每次需要解析文件引用的 Cell 事件，批量处理该事件的路径并只读取一次当前目录，不缓存跨写入事件的目录快照。运行开始时可仅有 label，确认实际文件后补 content。文件 API 每次点击继续执行所属会话访问检查。

Skill 不在当前公共文件目录中，现有 API 也没有挂载 Skill 目录，因此保持纯名称。Wiki 页面和问题在未核实通用前端预览入口时同样可以保留身份、名称与结果详情；需要新增预览能力时单独明确权限和入口，不能借助文件引用放开访问。

### 前端消费

- `ToolPresenter` 统一解释 display；原有 26 个解析分支收敛为动作模板与确有需要的专用 View。保留现有工具注册和应用 View 覆盖方式。
- `ToolSummaryPart`、`ToolDetailItem` 与共享引用组件使用共同的对象引用；名称、基线、行高、截断和键盘交互在引用组件统一处理。
- `useChatWorkspace` 与 `WorkspacePanel` 增加按 file_id 直接打开的路径，工具引用无需获取文件树再匹配名称。正文 Markdown 的相对路径链接继续使用自己的路径解析，不能因工具协议调整而删除这个现有消费者。
- `MessageList` 的交付卡片从成功对象的 delivery 标记产生；按规范身份去重。任务板和提问继续采用各自结构与原有状态恢复入口。
- `buildAgentDirectory` 继续以 agents 的真实实例身份和当前状态为准；投影名称可作为历史显示信息，工具完成不覆盖智能体状态。
- 默认对话、benchmarking、persona、子智能体工作区和评测快照全部使用新结构。评测快照没有工作区回调，应复用文件预览组件提供按所属 threadId/file_id 打开的入口；智能体引用定位到快照中对应会话，或打开已有原对话入口。不能显示一个没有点击处理的按钮。

## 验证方式与尚未完成的事项

本轮完成注册清单与关键生产/消费路径的源码核查、字段必要性分析和上述场景推演。独立审阅者对初稿的 236 行快照给出“需修改”：完整详情的存储分页未定义、可选身份与完整性约束不充分、Wiki 替换示例的副作用与源码不符。2026-10-20 修订后，同一审阅者仅复核受影响章节及关联契约，结论为“通过本轮设计复审”，三个修改项均已消除；没有需要用户裁决的技术事项。

这表示共同结构在当前源码与推演范围内成立。它不等于实现已通过验收：本轮没有运行真实工具业务调用，没有修改前后端，也没有完成 UI 尺寸或交互验收。

实施时的验证应围绕仍然存在的不确定性安排：

1. 注册清单的每个工具都有公开投影；真实返回经过 serializer、持久化、SSE、历史和快照后，所需字段仍在，禁止字段仍不公开。
2. 文件引用经过真实公共目录解析；纯文字、Skill、删除对象、越权对象、目录误读与创建完成后的文件各有正确行为。
3. 部分成功、执行异常、工具业务失败、取消、超时、消息唤醒和停止回执保留真实含义。
4. 重复对象、同名不同对象、无规范身份、改名、空结果、截断、未知数量与不同单位的统计正确；有下界时明确显示“至少”。
5. 新工具只注册共同投影时，默认组件能显示动作、对象、事实与详情；新增专用交互时验证其明确的数据结构。
6. 复用现有摘要与完整存储分离的验证，覆盖 25 项结果的四项预览、部分失败、多处命中、工具自身截断、改名辅助对象及站点图标下标；详情分页不改变历史事实。
7. 提问恢复、最新任务板、交付卡片、正文相对路径、子会话与评测快照全部使用各自真实入口验证。页面样式沿用项目规定，不使用无头浏览器截图。

</details>

## 核查入口

以下路径均相对于开发机 fullstack，后端路径包含独立仓库目录：

- `TODOS.md`：已确认范围与历史兼容要求。
- `darpa_backend/app/modules/agent/harness/tools/__init__.py`、`applications/benchmarking/tools/`：实际工具注册。
- `darpa_backend/app/modules/agent/harness/presentation/tool_projector.py`、`event_projector.py`、`cells.py`、`tool_details.py`：生产、筛选、存储序列化与传输。
- `darpa_backend/app/modules/agent/harness/tools/knowledge_context.py`：运行中目标解析回调。
- `darpa_backend/app/modules/agent/sessions/repositories/public_cell_repository.py`、`darpa_backend/app/modules/agent/sessions/service.py`、`darpa_backend/tests/unit/agent/test_tool_details.py`：现有 Cell JSONB、详情分页与四项摘要/完整结果分离。
- `darpa_backend/app/modules/knowledge/wiki/editing/wiki_agent_repository.py`：replace 只修改当前页，rename/delete 可更新入链。
- `darpa_backend/app/modules/agent/sessions/workspace/service.py`、`api.py`：真实 file_id、公共目录与授权。
- `frontend/components/agent-chat/tool-presenter.ts`、`tool-presentation.ts`、`tool-group-summary.ts`、`tool-default-view.tsx`、`tool-references.tsx`：当前展示与汇总。
- `frontend/components/agent-chat/message-list.tsx`、`tool-task-board.tsx`、`clarification-card.tsx`：交付、任务板与提问。
- `frontend/hooks/use-chat-workspace.ts`、`frontend/components/agent-chat/workspace-panel.tsx`：当前目录匹配与预览。
- `frontend/lib/agent/protocol.ts`、`agent-directory.ts`、`types.ts`：提问恢复、智能体目录与事件类型。
- `frontend/components/benchmark-evaluation/results-panel.tsx`：评测快照中的共享工具组件。
