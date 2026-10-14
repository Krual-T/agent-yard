# Benchmarking 代码结构与接口设计

日期：2026-10-14。状态：代码结构已完成独立技术审阅；搜索分组已获用户认可，本轮补充实现细节已通过定点复核；read_document 正在讨论正文片段序列与父子读取语义，不限定按行，尚未修改运行代码。

本文供后端、前端实现者使用，依据[检索与关联方案](benchmarking-retrieval-design-20261014.md)和[应用基本版方案](benchmarking-mvp-plan-20261014.md)：应用固定知识库，模型使用真实 ID，通过 `search_knowledge`、`read_document`、`list_related` 搜索、阅读和展开项目—公告—资料。用户的 group 提议针对 search_knowledge；本文 list_related 的分组属于助手设计建议，不能归为用户指定的分组要求。本文定义代码位置、调用关系、方法与输入输出，既有[工具现状字典](benchmarking-tool-interfaces-20261014.md)仍记录修改前的实现。

代码核查来自开发机 `fayu-dev-tsk`：后端 `/home/tsk/projects/darpa_fullstack/darpa_backend`，提交 `acd4c9341eeb2b76de436fc5fea63969c4c722cb`；前端 `/home/tsk/projects/darpa_fullstack/frontend`，所属 fullstack 提交 `f17b9622ce22a894d8caaf11be2f38ee92d16577`。两处工作区在核查时均干净。下文路径相对于各自仓库；标为新增的方法与文件均为设计。

## 1. 模块协作

Application 保存应用默认配置和能力声明；Sessions 解析、授权并保存会话配置；Harness 执行工具；Knowledge 模块完成带权限的检索、阅读与关联查询。模型输入不含知识库 ID，三个工具从 Thread 保存的 scope 取得唯一知识库。

```mermaid
flowchart TD
    UI[benchmark 页面与 AgentChatPage] --> S[AgentSessionService]
    S --> R[Application 注册表与 resolve_config]
    S --> T[Thread 保存最终 config]
    T --> H[现有 RunCoordinator 与 Harness]
    H --> B[BenchmarkingAssistant 与三个工具入口]
    B --> Q[agent_search_service.run_search]
    B --> D[agent_scope_repository.read_document_chunks]
    B --> L[agent_directory_repository.list_related]
    Q --> K[现有检索与证据校验]
    L --> M[共享材料关系查询与已有摘要]
    D --> V[来源链接]
    Q --> V
    L --> V
    V --> P[知识库页面与 DocumentDetail]
```

实际使用顺序由任务决定。例如先搜索得到项目和公告 ID，调用 `list_related(program, id)` 查看项目资料与公告，再展开公告附件，最后 `read_document` 阅读依据。工具和数据库不保存“比较结论”；对象粒度、目标与成果、指标条件等判断由主助手与 Skill 负责。

## 2. 文件与目录

### 后端新增文件

以下路径均位于 `app/modules/`。Python 包按现有约定补齐 `__init__.py`，应用入口导入主助手和工具完成注册。

| 目录／文件 | 对象与用途 |
| --- | --- |
| `agent/applications/benchmarking/__init__.py` | `APPLICATION`、`prepare_turn`；导入助手和工具，导出应用声明 |
| `agent/applications/benchmarking/config.py` | `DEFAULT_KNOWLEDGE_BASE_ID`、`resolve_config`；固定 KB 与创建／更新规则 |
| `agent/applications/benchmarking/tools.py` | 三个模型工具及 `_single_knowledge_base`；注入身份与单库范围，转换模型结果 |
| `agent/applications/benchmarking/assistants/__init__.py` | 导入主助手定义 |
| `agent/applications/benchmarking/assistants/main/definition.py` | `BenchmarkingAssistant(AssistantDefinition)` 静态能力声明 |
| `agent/applications/benchmarking/assistants/main/prompts/zh.md` | 应用职责、Skill 使用条件、来源引用方式 |
| `agent/harness/tools/knowledge_context.py` | `knowledge_identity`；从运行上下文读取 scope 与身份，供通用和应用工具共同使用 |
| `agent/harness/skills/benchmarking/skill.yaml` | Skill 标识、版本及中文资源声明 |
| `agent/harness/skills/benchmarking/zh/SKILL.md` | 对标分析方法与证据要求 |
| `knowledge/access/agent_views.py` | 模型结果的 `TypedDict`、`document_source_url`、两个结果投影函数 |
| `knowledge/persistence/material_relations.py` | 从管理仓储迁入 `load_material_relations`，保留关系和标题结构 |

`agent_views.py` 集中定义 `SearchResult`、`SearchDocument`、`SearchChunk`、`ReadDocumentResult`、`ReadChunk`、`EntityCard`、`RelatedItem`、`RelatedGroup`、`RelatedResult`，以及摘要来源的类型别名。它们描述返回字典，不增加持久化模型。输入 Schema 由现有工具函数签名的 `Annotated`、`Field` 生成，不再维护第二份输入类。阅读结果类型随 §5.2 的读取语义定稿同步。

### 后端修改与移动文件

| 文件／目录 | 具体改动 |
| --- | --- |
| `agent/applications/chat/` → `agent/applications/test/` | 移动现有应用、主助手及 researcher 包；同步 ID、导入、Prompt 中角色引用；主助手类改名 `TestAssistant` |
| `agent/applications/contracts.py` | `AgentApplication` 增加纯 `resolve_config` callable；增加 `ApplicationConfigConflict` 异常 |
| `agent/applications/registry.py` | 注册时校验顶层助手前缀；继续以完整助手 ID 查表 |
| `agent/applications/test/__init__.py`、`persona/__init__.py` | 在已有文件实现简单 `resolve_config` 并接入 `APPLICATION`；persona 主助手改为 `persona/default` |
| `agent/bootstrap.py` | 注册 test、persona、benchmarking，保留现有执行协调器组装 |
| `agent/sessions/common.py` | 更新 `AgentSessionConfig.assistant_id`、默认值和顶层助手集合 |
| `agent/sessions/service.py` | 新增 `_provided_config` 提取显式字段；`_new_thread_config` 与 `update_thread` 调用应用 resolver；更新 persona 判断 |
| `agent/sessions/repositories/agent_session_repository.py` | `update_thread` 在行锁内复算配置并比较已授权配置 |
| `agent/sessions/thread_title.py` | 标题生成支持三个新顶层 ID |
| `agent/harness/assistants/manager.py` | 人物资料注入条件改为 `persona/default` |
| `agent/harness/tools/manager.py` | 给三个新工具增加现有样式的 `knowledge_scope` 可用条件 |
| `agent/harness/tools/registrants/knowledge_tools.py` | 提取身份读取；通用搜索统一 queries、删除模型阈值与跨调用正文抑制；复用 run_search 后调用 load_document_metadata 补平铺元数据及 handles；通用阅读增加 chunk 定位 |
| `knowledge/retrieval/agent_search_service.py` | 增加 `run_search`，统一模式检查、单／多查询调度和末端结果整理 |
| `knowledge/retrieval/agent_retrieval_repository.py` | 增加 `load_document_metadata`，供通用 knowledge_search 授权后批量读取命中文档信息；benchmarking 使用 describe_documents |
| `knowledge/access/agent_scope_repository.py` | `read_document_chunks` 增加 chunk 定位，复用分页和 20,000 字符预算 |
| `knowledge/access/agent_directory_repository.py` | 增加 `list_related`、`describe_documents`，复用材料关系及批量摘要函数 |
| `knowledge/management/repository.py` | 原 `_material_relations` 调用点改用共享函数，管理输出保持原结构 |
| `agent/AGENTS.md`、`applications/AGENTS.md`、三个应用的 `AGENTS.md` | 更新应用名称、状态和代码入口 |
| `agent/harness/prompts/CHANGELOG.md` | 记录应用 Prompt 和 Skill 的行为变化 |

数据库继续使用现有 Thread config、文档 metadata、summary chunk、项目记录和项目—公告映射。检索算法、管理端 `SearchRequest`／`SearchResponse`、Run 生命周期和 SSE 事件结构沿用现有实现。

## 3. Application 与会话配置

### 3.1 类与函数

`applications/contracts.py` 的接口为：

```python
ApplicationConfigResolver = Callable[
    [Mapping[str, Any], Mapping[str, Any] | None], dict[str, Any]
]

class ApplicationConfigConflict(ValueError):
    pass

@dataclass(frozen=True, slots=True)
class AgentApplication:
    application_id: str
    assistant_ids: tuple[str, ...]
    prepare_turn: Callable[[str], Awaitable[None]]
    resolve_config: ApplicationConfigResolver
```

各应用实现 `resolve_config(provided, current=None) -> dict[str, Any]`。`provided` 只含请求显式提供的字段，`current` 为已有配置的完整 JSON 字典；函数返回新字典，禁止修改入参。函数只处理配置和已有 `AgentKnowledgeScope` 的规范化，不执行 I/O，也不导入 Sessions。

注册表 `register_application(application) -> None` 对每个顶层 ID 校验 `application_id + "/"` 前缀及非空后缀，再执行现有唯一性检查；`get_application(assistant_id) -> AgentApplication | None` 保持精确匹配。`test/researcher` 只注册为子助手，不能通过前缀检查直接创建 Thread。

### 3.2 三个 resolver 的行为

| 场景 | test | persona | benchmarking |
| --- | --- | --- | --- |
| 新建未传配置字段 | 使用 Sessions 类型默认值 | 同左，强制 use_search=true | 注入固定单库 scope，use_search 默认 false |
| 更新 config | 保持整份替换语义，省略的字段由 Sessions 类型默认补齐 | 同左，仍强制 use_search=true | 省略 scope 保留 current.scope；其他字段保持替换语义 |
| 显式传 scope | 原授权规则 | 原授权规则 | 只能等于新建默认 scope／更新时 current.scope；null 或不同值抛出冲突 |
| 更新 assistant_id／persona_id | Sessions 保持身份不可变检查 | 同左 | 同左 |

新建默认 scope 为 `{"knowledge_base_ids":["3b310c70-d348-4d11-ad19-830b988f7004"],"document_ids":[]}`。固定 UUID 只定义在 benchmarking/config.py。比较 scope 前使用 `AgentKnowledgeScope` 规范化 UUID、去重与默认文档范围；不能用原始 JSON 文本比较。更新时若 current.scope 缺失或不满足单库结构，拒绝更新，不能用新默认值掩盖异常。

`AgentSessionConfig` 保留现有四个字段：`assistant_id`、`persona_id`、`use_search`、`knowledge_scope`。顶层 `assistant_id` 为 `Literal["test/default", "persona/default", "benchmarking/default"]`，默认 `test/default`。为了保持现有整份替换语义，更新 persona／benchmarking 配置时调用方仍须提供对应 `assistant_id`，人物配置须保留 `persona_id`；仅更新名称或文件夹不调用 resolver。

### 3.3 Sessions 调用顺序与错误

创建与更新共用 `service.py` 中的 `_provided_config(config: AgentSessionConfig | None) -> dict[str, Any]`：

```python
def _provided_config(config):
    if config is None:
        return {}
    provided = config.model_dump(mode="json", exclude_unset=True)
    provided.update({
        name: None
        for name in config.model_fields_set
        if getattr(config, name) is None
    })
    return provided
```

现有 persona_id、knowledge_scope 的 `exclude_if` 会在序列化时省略 None，即使请求显式传入 null。按 `model_fields_set` 补回显式 None，才能执行固定 scope 的拒绝规则；响应序列化保持现有行为。

`AgentSessionService._new_thread_config(request, actor) -> AgentSessionConfig`：

1. 使用 `_provided_config(request.config)` 提取请求显式字段；无 config 得到 `{}`，显式 null 字段保留。
2. 由显式 assistant_id 或 `test/default` 查询 Application。
3. 调用 resolver，随后 `AgentSessionConfig.model_validate(...)`。
4. 原 create_turn 流程执行 `_ensure_runtime_access`、应用准备和 Thread 创建。固定 scope 仍须通过当前用户权限检查。

`AgentSessionService.update_thread(thread_id, request, *, assistant_id, actor) -> None` 保留公开签名，config 更新流程改为：读取可见 Thread → `_provided_config(request.config)` → 按其所属 Application 解析这份显式配置 → 校验最终类型及身份不可变 → 授权最终配置 → 进入仓储更新。仓储 `update_thread` 增加 `provided_config: dict[str, Any] | None` 参数，传入同一份显式字段；原 `config` 参数传已授权的最终 `AgentSessionConfig`。

仓储取得现有 Thread 行锁后，使用当前保存的 config 和 `provided_config` 再次调用同一 resolver，并完成类型及身份检查；复算结果必须等于服务层已授权的 config，否则抛出现有 `AgentSessionConfigConflict`，本次名称、配置、文件夹修改全部不保存。这可以防止服务层授权后使用另一份范围保存配置。resolver 只在应用目录维护，仓储通过注册表调用。

应用冲突在服务层映射到现有 `invalid_thread_update`（HTTP 400）；仓储冲突沿现有同码映射。不要把现有配置冲突宣称为 HTTP 409。格式错误保留请求校验的 422；知识库无权访问为 `knowledge_scope_denied`（403）。当前知识库 Agent 能力要求 ACTIVE SUPER_ADMIN，固定 KB 不扩大权限。

普通后续 Turn 与恢复使用已保存的 thread.config，重新执行原有权限校验，不重新注入应用默认值。以后修改默认 KB 只影响新 Thread。

## 4. 主助手、工具注册与 Skill

`BenchmarkingAssistant` 只声明静态字段，不覆盖执行方法：

```python
from app.modules.agent.harness.assistants.manager import AssistantManager

@AssistantManager.register
class BenchmarkingAssistant(AssistantDefinition):
    assistant_id = "benchmarking/default"
    name = LocalizedText(zh="对标镜鉴")
    description = LocalizedText(zh="依据项目、公告与原文资料开展对标问答和分析。")
    model_id = "deepseek/deepseek-v4-pro"
    prompt_paths = (
        Path(__file__).parent / "prompts/{runtime_language}.md",
        WORKING_WITH_USER_PROMPT,
    )
    supported_runtime_languages = ("zh",)
    skill_allowlist = ("benchmarking",)
    subagent_ids = ()
    tool_allowlist = (
        "search_knowledge", "read_document", "list_related",
        "web_search", "web_reader",
        "read", "write", "edit", "glob", "grep", "image_reader",
        "ask_user_question",
    )
```

本应用使用已配置的 `deepseek/deepseek-v4-pro`，效果评价通过相应 Eval 进行。bootstrap 导入应用包，应用包导入 assistants，后者导入 main.definition，通过 `@AssistantManager.register` 完成助手登记。文件工具用于读取附件、Skill 和生成 Markdown 报告。工具列表继续经过 ToolManager 的上下文筛选；联网工具仅在 use_search=true 时出现。三个知识库动作名直接注册，代码归属由应用目录表达。

`knowledge_identity(config: RunnableConfig) -> tuple[AgentKnowledgeScope, int]` 从现有 `_identity` 提取，保持身份错误语义。`_single_knowledge_base(scope) -> str` 留在 benchmarking/tools.py，要求 scope 中恰好一个 KB，否则抛出 `agent.knowledge_scope_invalid`（422）；它不读取应用默认 UUID。三个工具都执行这一检查并传递完整 scope，仓储继续授权。

Skill manifest 使用 `schema_version: 1`、`skill_version: 1.0.0`、`id: benchmarking`、`runtime_languages.zh.runtime_name: 对标镜鉴`，中文 SKILL.md 的 name 同步。Skill 保存对象粒度、比较条件、目标／要求／成果区分、缺失信息、关联范围、摘要与原文的用途、按需澄清和报告组织方法。Prompt 引用 Skill 和共享交互片段；不复制工具的参数校验规则。编写运行资源时须执行项目 `design-agent-prompts` 指导和相应 Agent Eval。

## 5. 三个模型工具的完整接口

`config: RunnableConfig` 由运行时注入，不进入模型输入 Schema。下列签名省略 `Annotated` 的书写，约束以字段说明为准。工具抛出 `KnowledgeDomainError` 并沿用 Harness 的工具异常通道；表中状态为领域错误的 http_status，不代表新增三个 HTTP endpoint。

### 5.1 search_knowledge

搜索结果按文档收拢命中片段，项目和公告各返回一次标题、摘要，通过关联 ID 表达多对多关系。用户已认可这一组织方式。分组发生在现有召回、重排、合并与 top_k 截取之后，limit 仍统计最终命中项数量。文档按其在原结果中第一次出现的顺序排列，组内保持原顺序；分组不重新计算相关度，也不补充未命中文档。

```python
async def search_knowledge(
    config: RunnableConfig,
    queries: list[str],
    mode: Literal["keyword", "dense", "hybrid"] = "hybrid",
    document_ids: list[str] | None = None,
    program_nids: list[str] | None = None,
    notice_ids: list[str] | None = None,
    limit: int = 10,
) -> dict: ...
```

| 字段 | 含义及校验 |
| --- | --- |
| queries | 必填 1–5 条；每条去除首尾空白后非空，最多 4096 字符。表示同一信息需求的多个表达；第一条为统一 rerank 查询 |
| mode | keyword、dense、hybrid；默认 hybrid |
| document_ids | 最多 100 个文档 UUID；省略、null、[] 都表示不额外限制文档，仍受 Thread scope 限制 |
| program_nids | 最多 100 个正整数字符串；省略／null 不额外过滤，[] 表示无匹配；只检查文档直接 metadata |
| notice_ids | 最多 100 个完整 notice key；省略／null 不额外过滤，[] 表示无匹配 |
| limit | 返回合并后的结果数量，默认 10，范围 1–20 |

document、program、notice 三类条件取交集，各数组内部为“任一匹配”。notice key 保留来源命名空间；历史无前缀 key 按既有规则处理。模型应复制返回的 ID。

```typescript
// EntityCard 和 SummarySource 的字段定义见 §5.3；以下三个集合的 type 分别固定。
type SearchChunk = {
  chunk_id: string;             // 可继续阅读的代表片段 UUID
  matched_chunk_ids: string[];  // 实际命中的原始片段 UUID
  chunk_type: string;
  content: string;              // 最多 1000 字符的本次预览
  content_rewritten: boolean;
  content_truncated: boolean;
  score: number;                // 当前结果排序分数
  source_query?: string;
  source_url: string;           // 优先定位首个原始命中，缺失时使用代表片段
};
type SearchDocument = EntityCard & {
  type: "document";
  document_type: string | null;
  source_url: string;           // 文档链接
  program_nids: string[];       // 文档直接 metadata
  notice_ids: string[];         // 文档直接 metadata
  chunks: SearchChunk[];
};
type SearchResult = {
  mode: "keyword" | "dense" | "hybrid";
  programs: (EntityCard & { type: "program" })[];
  notices: (EntityCard & { type: "notice"; program_nids: string[] })[];
  documents: SearchDocument[];
  degradations: { code: string }[];
};
```

文档 id 取代每条命中重复的 document_id，调用 read_document 时将它填入 document_id。同一文档的 title、summary、summary_source 和直接关系只出现一次。programs 包括命中文档直接项目，以及命中文档公告映射的项目；notices 只包括命中文档直接公告。每个引用 ID 在对应集合中有卡片，缺少正式记录标题时沿用 ID 标题规则。公告 program_nids 只来自既有映射，不由文档同时标记 P、N 推导。

项目与公告按 ID 稳定排序，各集合按 id 去重。summary 的来源、空值及 400 字符上限复用 §6；项目／公告摘要可来自授权集合内其他正文，但这些摘要来源文档不自动进入命中 documents。结果无命中时三个集合为空；这些集合描述本次命中，关联材料完整枚举仍由 list_related 提供。

新 `agent_search_service.run_search(*, scope, user_id, queries, mode, knowledge_base_ids, document_ids, program_nids, notice_ids, limit) -> dict` 承接共有流程：

1. 校验查询与范围，构建既有 `SearchRequest(query=queries[0], top_k=limit, ...)`；阈值使用内部默认，显式文档范围分支沿用现有逻辑。
2. 通过 `list_knowledge_bases` 检查 mode。全部不支持时抛出 `index.mode_unavailable`（422）；通用多库部分排除时添加同码 degradation 及被排除库 ID。
3. 单查询调用已有 `search`；多查询调用已有 `search_queries`。内部 evidence、hash、revision 保留至校验、合并和 source_query 归因完成。
4. 整理共同 Agent 输出，移除模型不需要的版本与 evidence 字段；保留内部键名 id、knowledge_base_id 供通用入口继续使用。run_search 不查询卡片元数据，由各适配入口按输出结构补充。

benchmarking 工具取得 run_search 结果后，调用 `agent_directory_repository.describe_documents(*, scope, user_id, knowledge_base_id, document_ids) -> dict` 批量取得命中文档卡片、相关项目和公告卡片。该仓储入口使用与 list_related 相同的只读一致快照、授权过滤、共享关系查询及 `_load_card_summaries`；只读候选正文用于选取摘要，输出实体范围按上述规则限定。任一命中文档当前不可读时抛出 `agent.knowledge_evidence_changed`（409），不返回残缺结果。

`agent_views.search_result_view(result, descriptions) -> SearchResult` 是纯投影：在 benchmarking 入口按文档分组并将内部 id 改为 chunk_id，隐藏固定 KB、handles，将 degradations 投影为 code。文档标题、metadata、摘要与实体关系统一采用 describe_documents 的同一快照。调用链为 run_search → describe_documents → search_result_view，不额外调用 load_document_metadata。片段 source_url 使用 `matched_chunk_ids[0]`，列表为空时使用内部 id。

通用 `knowledge_search` 在 run_search 后调用 `agent_retrieval_repository.load_document_metadata(*, scope, user_id, document_ids) -> dict[str, dict]`，一次性补充文档标题、document_type、直接 program_nids／notice_ids，再沿用现有平铺输出及 handles。该查询只返回当前可读材料；任一命中文档已离开范围时抛出已有 `agent.knowledge_evidence_changed`（409）。通用入口同时采用只保留 queries 的输入；删除 `_seen_items` 的搜索分支，Wiki 重复控制维持原行为。

### 5.2 read_document

本节仍在讨论，以下旧接口草案暂不作为最终实现依据。用户先建议参考现有 read，随后询问 chunk 顺序、父子关系、分块大小限制和解析全文，并明确新设计不打算允许编辑 chunk。这改变了正文来源的取舍：Jarvis 当前建议搜索使用 chunk，read_document 读取保存的解析全文并按行定位；尚未完成对应接口设计或修改现有编辑能力。

当前源码事实（上述后端基线）：

- `agent/harness/tools/registrants/sandbox_file_ops.py:202` 的 read 确实按行：offset 为零基行偏移，limit 默认 2000、最大 5000，返回带行号 content、start_line、returned_lines、total_lines、truncated。它只有 10 MiB 文件上限，未使用知识库阅读的 20,000 字符响应预算；按行本身也不能限制超长行的大小。
- `knowledge/access/agent_scope_repository.py:67` 的 read_document_chunks 当前按 `(chunk_index, id)` 排序，只筛授权、启用、未删除的片段，未过滤 chunk_type。offset 是筛选后序列的零基位置，limit 是片段数，content_offset 是首片段内的字符位置，用于预算截断后继续读取同一片段。
- `knowledge/documents/processing_service.py:84` 的 build_chunk_rows 在父子模式下先保存全部 parent_text，再保存全部子 text，chunk_index 随保存顺序编号。例如存储顺序为 P1、P2、C1、C2、C3、C4，而不是父子交错。当前全类型顺读会先读父正文，再读覆盖相同内容的子正文；摘要等其他类型也未被排除。
- 同一函数只为 text 建立 pre_chunk_id／next_chunk_id 导航链。`knowledge/documents/chunks/chunking.py:265` 的子片段从父正文切出，保留原文位置，允许 overlap；少量切分重叠与父子整体重复是两件事。text 可以独立编辑并重建父正文，因此解析时保存的 parsed.md 不保证等于当前检索正文。

- `processing_service._persist_parsed_output` 在分块前保存完整 Markdown 资源，标记 relation=parsed、original_name=parsed.md；build_chunk_rows 使用同一份 Markdown。chunk.start_at／end_at 指向统一换行后的原文字符范围，映射行号时须采用相同换行处理。
- `knowledge/management/knowledgebase_config.py` 的应用默认父块目标长度为 4096 字符、子块为 1024；切分器允许保护表格等完整单元，MAX_ATOMIC_CHARS=7500，所以目标长度不等于每块精确硬上限。配置 Schema 也允许更大目标。通常可在响应预算不足时少返回几个完整 chunk，不必截断最后一个再暴露 content_offset。

在不允许编辑 chunk 的新约束下，解析全文作为阅读来源，chunk 作为派生检索单元。按行阅读可以保留连续原文，避开父子重复及相邻片段 overlap，也不依赖分块参数；已有 start_at／end_at 可用于把正文命中映射回行范围。父块保留较大上下文，子块用于精确匹配，两者都是原文片段，父块不是摘要。

后续定稿须同步明确不允许编辑的实际边界、片段停用与原文读取的关系，以及摘要／OCR 等非正文命中的定位语义；不能认为当前系统已禁用编辑。按行窗口仍需处理实际响应大小，但不直接继承旧接口的 content_offset。以下保留的是旧片段分页草案，类型、仓储签名和对应测试尚待统一替换，不属于已通过的搜索分组复核结论。

```python
async def read_document(
    document_id: str,
    config: RunnableConfig,
    chunk_id: str | None = None,
    offset: int = 0,
    limit: int = 5,
    content_offset: int = 0,
) -> dict: ...
```

document_id、chunk_id 均为 UUID。offset、content_offset ≥0，limit 为 1–10。chunk_id 用于首次定位，此时 offset 和 content_offset 必须都为 0；后续调用省略 chunk_id，使用返回的续读位置。

```typescript
type ReadDocumentResult = {
  document_id: string;
  title: string;
  source_url: string; // 文档链接
  chunks: {
    chunk_id: string;
    chunk_index: number; // 原存储序号，仅展示，不作为分页位置
    chunk_type: string;
    content: string;
    content_offset: number; // 本片段从哪个字符开始
    truncated: boolean;    // 本片段尚未读完
    source_url: string;    // 片段链接
  }[];
  next_offset: number | null;
  next_content_offset: number | null;
};
```

扩展现有仓储方法：

```python
async def read_document_chunks(
    *, scope: AgentKnowledgeScope, user_id: int,
    knowledge_base_id: str, document_id: str,
    offset: int, limit: int, content_offset: int = 0,
    chunk_id: str | None = None,
) -> dict: ...
```

实现保留 `@with_async_session`。定位集合为当前 KB、文档和 scope 中可读文档的启用、未删除片段。按 `(chunk_index, id)` 排序，以 `row_number() - 1` 取得可见位置；定位与选取分页使用同一 SQL 语句的 CTE，不能把原 chunk_index 当 offset，也不能用定位查询和内容查询之间变化的序列拼接结果。

每次最多返回 limit 个片段，累计正文预算 20,000 字符。片段未读完时 next_offset 仍指向该片段，next_content_offset 为下一字符；完整片段后接下一片段位置，字符位置为 0；全文结束时两者均为 null。offset 超界返回空 chunks；content_offset 超出当前首片段长度返回 `agent.invalid_content_offset`（422）。chunk 与文档不匹配、停用、删除或不可读时按统一不可读错误处理，不能跳到其他片段。

仓储保留原 `{id,knowledge_base_id,chunks:[{id,index,type,...}],...}` 返回形状，两个入口复用它。`agent_views.document_read_view(result) -> ReadDocumentResult` 完成专用字段命名与链接；通用 `knowledge_read_document` 保持既有名称字段，可增加来源链接。跨调用资料可能变化，返回的是当前可读内容，不提供历史快照。

### 5.3 list_related

```python
async def list_related(
    entity_type: Literal["program", "notice", "document"],
    entity_id: str,
    config: RunnableConfig,
    group: str | None = None,
    page: int = 1,
    page_size: int = 10,
) -> dict: ...
```

entity_id 按类型校验：program 使用 program_nid 正整数字符串，notice 使用非空完整 key，document 使用 UUID。page≥1；page_size 为 1–20；group 省略／null 时 page 必须为 1，返回所有适用组，包括空组。指定 group 时只返回该组；非法组或页数组合为 `agent.invalid_related_request`（422）。

```typescript
type SummarySource =
  | { kind: "record" }
  | { kind: "document_summary"; document_id: string };

type EntityCard = {
  type: "program" | "notice" | "document";
  id: string;
  title: string;
  summary: string | null;          // 含省略号最多 400 字符
  summary_source: SummarySource | null;
  document_type?: string | null;   // 仅 document 存在
  source_url?: string;             // 仅 document 存在
};
type RelatedItem = EntityCard & {
  direct: boolean;
  via_notice_ids: string[];
};
type RelatedGroup = {
  key: string;
  title: string;
  items: RelatedItem[];
  page: number;
  page_size: number;
  total: number;
  has_more: boolean;
};
type RelatedResult = { subject: EntityCard; groups: RelatedGroup[] };
```

| entity_type | group／title | 范围 |
| --- | --- | --- |
| program | documents／项目资料 | metadata 直接标注当前项目的文档 |
| program | notices／关联公告 | 授权集合中公告与当前项目的已登记映射 |
| notice | body／公告正文 | document_type=notice_page 的直接关联文档 |
| notice | attachments／公告附件 | document_type=notice_attachment 的直接关联文档 |
| notice | other_documents／其他资料 | 直接关联且不属于以上两个类型的文档 |
| notice | programs／关联项目 | 该公告已登记的项目映射 |
| document | notices／关联公告 | 文档 metadata 的直接公告 |
| document | programs／关联项目 | 文档直接项目及经直接公告可达的项目 |

上表顺序即输出组顺序。direct 表示主体与该项存在直接 metadata 或项目—公告映射；经公告推导的项目为 false。仅 document→program 路径使用 via_notice_ids，按 ID 排序去重；同时存在直接及公告路径时 direct=true 并保留全部公告路径。每组先按 `(type,id)` 去重并合并路径，再按 `(title,id)` 排序和分页；total 是去重后的组内数量，has_more=`page * page_size < total`。超界返回空 items、has_more=false。

## 6. list_related 的仓储实现

`agent_directory_repository.py` 增加一个公开异步入口：

```python
async def list_related(
    *, scope: AgentKnowledgeScope, user_id: int,
    knowledge_base_id: str,
    entity_type: Literal["program", "notice", "document"],
    entity_id: str, group: str | None = None,
    page: int = 1, page_size: int = 10,
) -> RelatedResult: ...
```

同文件保留两个职责明确的私有函数：`_build_related_groups(subject, documents, relations) -> list[RelatedGroup]` 生成无摘要的关系分组；`_load_card_summaries(session, *, cards, documents) -> dict[tuple[str, str], tuple[str, SummarySource]]` 对主体与已选分页项批量补摘要。分页和排序在公开入口完成，不再创建目录 Service 类。

执行顺序：

1. 由 `@with_async_session` 提供一次只读事务；入口第一条 SQL 设置 `REPEATABLE READ, READ ONLY`，然后 `_authorize` 和 `scope.require_knowledge_base`。同一次返回的可见集合、关系、计数与摘要取自同一事务快照；不把普通 READ COMMITTED 事务当成固定快照。
2. 读取当前单库内 `completed + enabled + 未删除 + document_scope_predicate(scope)` 的文档轻量行：id、title、metadata、created_at。不在此阶段读取全库 summary 正文。
3. 调用 `load_material_relations(session, metadata_rows) -> dict`。共享函数保留 `{noticePrograms, programs, notices}` 结构和现有 sam／sbir_topic／历史 key 查询规则，由管理和 Agent 传入各自筛选的 metadata。
4. 定义可见公告为上述文档直接标注的 notice_ids；可见项目为文档直接 program_nids 加这些公告映射到的项目。仅有项目可读不扩展出库外公告；同一文档同时标注 P、N 不新增 P↔N 映射。主体须属于相应可见集合，否则统一 `agent.related_entity_not_found`（404）。标题缺失使用现有目录的 ID 标题规则。
5. 构建相关组，合并路径、排序、分页，对 subject 和分页选中项批量补摘要，再返回。只有结果中实际需要的项目才读取项目表摘要；文档摘要候选仍可来自整个授权文档集合。

当前正式库约 1.4 万份可读材料，复用管理目录已有的轻量关系读取方式。每次查询扫描该授权集合的 metadata，摘要查询按选中实体批量执行；不逐个卡片发送 SQL，不缓存关系副本。实际延迟在实施时用正式规模只读测量，不能以分页条数代替数据库读取规模。

摘要选择规则：文档取启用、未删除的 summary chunk；优先非空且 completed 的 `metadata.summary_zh.content`，其次 chunk.content。若同文档有多个可用 summary chunk，按 `(chunk_index,id)` 稳定选择。项目优先非空 summary_cn，其次 summary；无记录摘要时，从直接关联且授权的 program_page 选择。公告只从授权 notice_page 选择。候选正文按文档 created_at 降序、id 升序，取第一份有可用摘要的文档；候选范围不受正文组页码限制。

摘要来源为项目字段时 kind=record；来自文档时 kind=document_summary 并给出 document_id。空白视为缺失；缺失时 summary 与 summary_source 都为 null；超出 400 字符取前 399 字符加 `…`。不调用后处理 `load_document_chunks`：它允许 finalizing 文档且未过滤停用摘要，不能作为这里的授权读取入口。查询不触发生成。

## 7. 前端文件、属性与来源链接

| 相对 frontend 的文件 | 具体接口与改动 |
| --- | --- |
| `app/(demo)/simulator/blueteam/benchmark/page.tsx` | 传 `<AgentChatPage assistantId="benchmarking/default" applicationName="对标镜鉴" showKnowledgeSelector={false} />` |
| `components/agent-chat/agent-chat-page.tsx` | 增加 `AgentChatPageProps`；默认 assistantId=test/default、applicationName=测试应用、showKnowledgeSelector=true；调用现有 `useAgentChat({assistantId})` |
| 同上 KB 加载 effect | showKnowledgeSelector=false 时不请求知识库候选目录；向已有 ChatComposer 传 hideKnowledge=true |
| `hooks/use-agent-chat.ts` | 更新默认助手、persona/default 判断；沿用按 assistantId 筛选列表和创建会话；benchmarking 新建不发送 knowledge_scope |
| `lib/agent/types.ts` | 提取 `AgentAssistantId` 联合供 AgentConfig 和 Thread 类型复用 |
| `components/parallel-dialogue/persona-chat-page.tsx` | useAgentChat 参数改为 persona/default；核查其他人物历史组件中的同名消费者 |
| `lib/agent/workspace-links.ts` | 增加 `isKnowledgeSourceLink(href: string): boolean`；`isWorkspaceLink` 排除此类已知应用路径 |
| `components/agent-chat/workspace-markdown.tsx` | 知识库链接使用普通站内 `<a>`，沿用既有工作区文件处理；当前非工作区分支已支持普通 a，可直接复用 |
| `app/knowledge-bases/[id]/page.tsx` | 接收并解析 searchParams.document/chunk；传入 manager 的 initialDocumentId、initialChunkId；chunk 缺少 document 时显示无效来源参数 |
| `components/knowledge/knowledge-bases-manager.tsx` | 扩展 props；知识库初始化完成且 selected.id 匹配后消费来源参数并 setDetail；沿用 DocumentDetail 的 initialChunkId |
| `components/knowledge/document-detail.tsx` | 复用已有读取、定位与失效提示；目前已能在指定 chunk 缺失时报告错误，无需重写 |

后端唯一 URL 构造函数为 `agent_views.document_source_url(knowledge_base_id: str, document_id: str, chunk_id: str | None = None) -> str`。结果为 `/knowledge-bases/{kb_id}?document={document_id}`，指定片段时追加 `&chunk={chunk_id}`；使用标准 URL 编码。来源链接定位现有材料，不注册新 HTTP 路由。

`isKnowledgeSourceLink` 只接受工具约定的 `/knowledge-bases/{UUID}` 路径及 document／chunk 查询结构，不把任意无协议字符串都当站内导航。前端使用现有 URL／URLSearchParams 解析器验证 UUID 参数，非法参数展示错误，不自动选择其他文档。

manager 的来源参数使用一个 `useRef` 保存已处理的 KB、document、chunk 组合；来源导航变化时重新处理。打开动作安排在原初始化清空 detail 的 effect 之后，且等目标 KB 加载完成。消费后，定时刷新不重复打开。用户关闭由来源参数打开的详情时，通过 router.replace 清除 document／chunk 参数并保留其他查询参数，刷新页面仍保持关闭；再次点击来源链接能够重新打开。

## 8. 验证范围与实施顺序

本轮只验证设计及源码复用，不运行业务测试。编码后按项目 `write-darpa-tests` 执行以下范围明确的检查。

| 位置 | 需要证明的行为 |
| --- | --- |
| 扩展 `tests/unit/agent/test_applications.py` | 三应用注册与前缀、顶层与子助手区分；显式 false／null／省略的配置规则；已保存 KB 不随默认变化 |
| 扩展 `tests/unit/knowledge/access/test_knowledge_agent_scope.py` | 实际注册工具 Schema 中 queries 必填，KB／阈值等不出现在专用接口；范围和分页参数边界 |
| 扩展 `tests/integration/knowledge/access/test_knowledge_agent_scope_postgres.py` | 当前权限、文档范围、chunk 定位含序号空洞和同序号、长段续读、停用／删除片段 |
| 新增 `tests/integration/knowledge/access/test_knowledge_agent_related_postgres.py` | 项目多公告、公告多项目、混合直接／间接路径去重、分组独立分页、不可见主体和计数、无摘要及分页外正文摘要来源、快照一致性 |
| 新增 `tests/integration/agent/test_benchmarking_sessions.py` | 从真实 Sessions 入口创建并保存固定 scope；无权拒绝；显式 knowledge_scope:null 被拒绝且不创建 Thread／产生元数据部分写入；更新冲突原子拒绝；后续 Turn／恢复保留范围 |
| 复用 `tests/integration/agent/test_persona_sessions.py` | persona/default 更名后的资料注入、会话过滤与强制联网行为 |
| 搜索现有集成场景及新增缺口 | 单／多查询保留现有合并与归因；父段替换后的 source_url 定位原始命中；再次搜索返回正文；不支持 mode 有明确错误／degradation；失效证据不能返回 |
| 复用搜索及关联集成场景覆盖分组 | 先取 top_k 再分组；A／B／A 交错命中按文档首次出现顺序输出 A、B，A 组内保持两次命中顺序；项目／公告去重且所有引用 ID 均有卡片；摘要来源文档未命中时不加入 documents；零命中返回三个空集合 |
| 前端现有检查入口 | 类型检查、Lint、构建；真实浏览器检查来源导航、定位、关闭、再次打开及普通工作区链接。按项目约定不运行无头浏览器截图 |
| 现有 benchmarking Eval 候选 | 模糊需求→候选发现→关联资料→原文→带来源结论；区别目标与成果；降级空结果不能回答不存在 |

数据库与会话测试使用可丢弃的真实 PostgreSQL、Redis 等依赖，遵守项目测试替身限制。Prompt／Skill 的效果使用 Eval，单元测试不匹配自然语言句子。旧评测文档 ID 必须重新对应当前正式材料；既有手工走查不能算作新 Agent 的成绩。

开发按依赖推进：应用配置与注册 → 共有搜索／阅读扩展及关联仓储 → 三个工具入口与主助手资源 → 前端入口和来源导航 → 集成行为与实际会话评价。每一步完成相应验证并形成独立提交。

### 旧标识与恢复的发布条件

改名涉及 `default → test/default`、`chat/researcher → test/researcher`、`persona → persona/default`。同步源码中角色声明、allowlist、Prompt 引用、前端类型、会话列表和标题生成；会话分组 `chat` 保留。

发布前必须只读统计旧 Thread 配置、assistant_id 字段、可恢复 checkpoint 和未完成工具调用的存量，明确实际保存位置。当前尚未调查这些存量，不能预编一份 JSON 全文替换脚本。运行中的旧调用在切换前完成；若存在必须保留的旧 Thread／checkpoint，按实际结构制定一次性迁移，备份目标记录，并用隔离副本证明列表、继续会话、等待输入恢复和工具结果恢复可用，之后才能执行切换。涉及历史对话文本的普通引用不做替换。此门槛影响发布，不阻碍上述代码结构实现。

## 9. 独立审阅

`technical_design_reviewer` 已独立读取初审快照（421 行）及两个目标仓库，完成全篇审阅。修订后对 441 行快照的受影响章节及相关 MVP 说明定点复核，结论为通过，无剩余阻断项。确认内容包括显式 null 提取、助手注册、搜索链接定位，以及 test／persona resolver 的文件归属。

审阅未运行测试，未调查历史 Thread／checkpoint 存量，未审阅尚未编写的运行时 Prompt／Skill。运行代码、模型效果与发布验收保持独立。

同日搜索分组补充经原审阅者定点复核通过，范围为本轮 §2、§5.1、§8 及两份关联说明：benchmarking 直接使用 describe_documents，通用入口保留 load_document_metadata；验证范围覆盖 top_k 后分组、交错命中顺序、实体去重及引用闭合、摘要来源不扩充命中文档、零命中。无遗留阻断项；§5.2 的正文片段序列讨论不在这次复核范围。

随后原审阅者复核 §5.2 在“不允许编辑 chunk”前提下的全文阅读建议及两份关联说明，源码事实与讨论状态表述通过；未运行测试，未将旧分页草案判为可实施。按行接口的具体契约仍待定稿。
