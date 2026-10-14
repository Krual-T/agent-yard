# Benchmarking 检索工具：字段取舍与实现参照

日期：2026-10-14。状态：既有技术方案已完成独立审阅；用户澄清 group 指 search_knowledge 的返回，搜索分组方案待修订，尚未修改远端代码。旧会话迁移、在途调用升级和行为验证仍属于实施验收。本文说明模型接口、内部检索接口及应用范围；外部项目的设计不作为检索效果证明。

具体代码位置、调用顺序、方法签名和完整工具字段见[代码结构与接口设计](benchmarking-code-design-20261014.md)；本文保留字段取舍和实现参照。

需求来源：汤少坤要求将 chat 应用更名，建议 test/default 并允许选择更合适的名称；persona 助手改为 persona/default；搜索只保留 queries。本人询问阈值、版本、哈希、片段类型、证据清单、命中 ID、降级、短标识与重复标记的必要性，并要求参照 WeKnora 及行业实现。前三项属于明确修改要求，其余是本轮待解释的设计取舍。

后续要求：模型接收一种标识即可，可以只收短标识由系统映射，或者直接使用真实标识；讨论 benchmarking 固定知识库、搜索返回业务 ID，以及项目、公告、文档之间的双向材料查询。本文选择真实 ID、应用固定单库范围和一个按主体列关联的工具。

最新要求：模型侧关联工具名称采用 list_related。用户提出对象需要 id、title、summary，并讨论分组和项目—公告结构；随后明确 group 指 search_knowledge 的返回组织方式。本文 list_related 的分组属于助手建议，搜索结果分组需单独设计；不能将前者记为用户指定的分组要求。摘要复用现有记录和已生成的文档摘要。

## 命名

采用 test 作为目前通用测试应用的 application_id，显示为“测试应用”。它符合已确认的开发测试定位，比 chat 更能区分用途与交互形式。

| 对象 | 当前 | 拟改为 |
| --- | --- | --- |
| 通用测试应用 | chat | test |
| 测试主助手 | default | test/default |
| 测试专属研究助手 | chat/researcher | test/researcher |
| 人物应用 | persona | persona |
| 人物主助手 | persona | persona/default |
| 对标主助手 | 未注册 | benchmarking/default |

应用目录、启动注册、Prompt 内角色引用、助手 allowlist、会话入口、列表过滤、标题生成及前端类型需要同步。AgentChatPage 等通用聊天组件，以及当前名为 chat 的会话分组表达的是交互／分组机制，不随应用改名做全文替换。

同步 `harness/assistants/manager.py` 的人物资料注入判断，使 persona/default 继续调用现有 PersonaManager。复用 `hooks/use-agent-chat.ts` 的会话与列表结构，将默认助手改为 test/default，人物助手判断改为 persona/default；不新建人物能力接口或 Hook。当前人物资料注入只匹配 persona，漏改会直接失去这段 Prompt；Hook 的人物判断影响新会话联网字段，服务端仍有强制联网规则。

既有 Thread 和检查点可能保存旧 ID，实施前须核对存量并完成改名后的列表、继续对话与恢复验证；不能仅改 Python 定义就宣称命名迁移完成。本轮没有修改存量数据或确认上线迁移方案。应用配置仍由注册表定位所属 Application，再调用其纯 resolve_config；这次命名替换前轮“保留 default/persona 对外名称”的建议。

## 外部实现核查

WeKnora 实读官方仓库提交 `3b3b519310721295162ea94b9fd62a92c8cab341`；一次性源码副本按临时数据处理，引用使用下列固定提交链接。其他来源为当日读取的官方文档，不将它们称为完全相同的 Agent 工具协议。

| 实现与接口层 | 实际做法 | 可采用的部分 |
| --- | --- | --- |
| [WeKnora search_knowledge](https://github.com/Tencent/WeKnora/blob/3b3b519310721295162ea94b9fd62a92c8cab341/internal/agent/tools/search_knowledge.go)；模型工具 | 输入 query、mode、knowledge_base_ids、limit；阈值从后端读取。检索结果按调用去重，不附加父段／邻段扩展；读取上下文交给阅读工具 | 模型选择查询意图、范围和数量；底层调参由服务端维护；搜索与阅读分工 |
| [WeKnora read_document](https://github.com/Tencent/WeKnora/blob/3b3b519310721295162ea94b9fd62a92c8cab341/internal/agent/tools/read_document.go)；模型工具 | id 接文档 dN 或片段 cN，支持分页、文内查找及片段前后 context | 命中能直接转成阅读位置 |
| [WeKnora modelcontext](https://github.com/Tencent/WeKnora/blob/3b3b519310721295162ea94b9fd62a92c8cab341/internal/modelcontext/model_output.go)；模型可见投影 | 将内部结果按文档组织，呈现短 ID、标题、metadata、片段类型／位置／正文；同文档信息共用。内部结构中的 score 等字段不等于模型实际看到的字段 | 区分内部检索结果、用户界面结果与模型可见内容 |
| [Dify Knowledge Retrieval](https://docs.dify.ai/en/cloud/use-dify/nodes/knowledge-retrieval)；工作流节点 | Query 与节点检索设置分开，Top K、Score Threshold、重排由配置维护；result 包含 content、metadata、title 等 | 业务来源与内容保留，检索调参不必进入模型的每次调用 |
| [RAGFlow Retrieval](https://ragflow.io/docs/v1.0.0-rc1/basic_component)；可作为 Agent 工具的工作流组件 | 配置查询来源、知识库、相似度阈值、权重与 Top N | 阈值是可测试的检索配置；这份文档不能证明所有参数都由模型直接生成 |
| [Amazon Bedrock Retrieve](https://docs.aws.amazon.com/bedrock/latest/APIReference/API_agent-runtime_Retrieve.html)；开发者 API | 返回 content、documentId、location、metadata、score；请求支持结果数量、过滤与重排设置 | 稳定来源位置和元数据有实际价值；SDK／HTTP 参数不宜直接等同于模型工具参数 |

WeKnora 仍使用单条 query；本项目保留 queries 是依据用户要求和已有多查询能力，不声称这是 WeKnora 的做法。WeKnora 的模型输出是分组文本，本项目现有工具返回 JSON；当前可以在已有 Agent 投影阶段删减字段，无需为照搬输出格式新建通用渲染框架。

## 本项目字段判断

依据开发机后端 `acd4c9341eeb2b76de436fc5fea63969c4c722cb` 的实际调用路径。完整现状字典见[现有接口说明](benchmarking-tool-interfaces-20261014.md)。

| 字段 | 目前实际用途 | 本轮建议 |
| --- | --- | --- |
| query / queries | 同时支持单条与多条；多查询统一重排使用第一条 query | 模型入口删 query，queries 必填、1–5 条。单条也传数组；同一批是同一信息需求的不同表达，第一条为主查询；独立问题分开调用 |
| vector_threshold / keyword_threshold | 控制召回过滤；显式 document_ids 的现有分支会将它们降到 0 | 从模型参数删除，保留后端 SearchRequest 默认 0.15／0 及现有文档范围分支。本次不新建调参系统，不同时改变召回数值 |
| content_hash / content_revision | ES 命中与数据库当前内容比对、范围内证据校验、合并一致性及当前去重键 | 从模型返回删除；底层保留。阅读工具也不再新增模型可见 content_revision |
| chunk_type | 区分正文、父段、摘要、OCR、图片描述、FAQ、Wiki | 保留。摘要属于派生内容，OCR 可能有识别误差；这些区别会影响是否继续读原文。type 本身不是可信度评分 |
| evidence | 记录结果涉及哪些片段及各自 hash/revision；参与合并冲突检查和多查询 source_query 归因 | 从模型返回删除，内部继续使用。它不是结论验证结果，也不是可直接点击的引用 |
| id | 父段替换或合并后的代表片段 ID | 模型投影改名 chunk_id，仍是可读的代表片段；内部 id 不改 |
| matched_chunk_ids | 原始实际命中的片段 ID 列表 | 保留，供精读具体命中使用。当前保留合并行为，所以不能假装它总等于 chunk_id |
| degradations | 混合检索 embedding 失败后的关键词降级、重排调用失败后的召回顺序回退等 | 保留。它决定能否把空结果理解为未找到；不以返回 200 或空数组推断完整检索成功 |
| knowledge_base_handle / document_handle | 当前运行内 bN／dN 短标识，用于后续工具参数；检查点从 UUID 与 handle 配对恢复映射 | benchmarking 只使用真实 ID，工具不注册或返回短标识；固定 KB 不作为模型字段。通用工具和 Wiki 的既有映射继续维护 |
| already_seen | 相同代表片段 ID 与 revision 再次返回时清空正文 | 搜索工具删除该字段及跨调用清空正文逻辑；保留单次检索内部去重。Wiki 工具的已有重复控制不在本次修改范围 |

### id、matched_chunk_ids、evidence 的区别

设查询命中正文 C12、C13，服务返回它们的父段 P10：id 可以是 P10，matched_chunk_ids 为 C12、C13；evidence 包含 P10、C12、C13 各自的保存版本，存在邻段补充时还可能增加其他片段。

当前模型需要知道从哪里继续读，因此保留代表位置和原始命中位置。版本比对由程序执行，模型不需要复述那组 hash。原文引用以阅读工具实际返回的片段及 source_url 为准；合并搜索预览和单个 source_url 不自动证明每个关键陈述。

### already_seen 的具体问题

当前去重键为 `(chunk, id, content_revision)`，只含代表片段身份。现有 group_and_merge 可以将同一代表片段与另一相邻命中合并，保留代表 id/revision，同时改变 content 和 evidence。第一轮仅返回 C1，第二轮返回 C1 与 C2 的合并内容，具有相同去重键；第二轮新增内容会被清空。

这是受支持的合并路径与当前重复控制之间的冲突。直接移除搜索的跨调用正文抑制即可消除，无需新增内容指纹、持久化缓存或恢复协议。模型主动再次搜索时仍返回本次有效预览；本次多个 query 的重复候选仍按原流程去重。

### 降级提示的当前遗漏

knowledge_search 先依据目录的 search_modes 筛知识库；不支持所选 mode 的库被排除，全部排除时直接返回空 items 与空 degradations。因此当前空 degradations 不保证全部请求范围已检索。基本版应对这一步补充明确提示：部分库不支持模式时返回已有结果及 `index.mode_unavailable`，附被排除知识库；全部不支持时返回同码领域错误。不得将这种情况写成“知识库没有相关材料”。本轮不引入自动切换检索模式。

## 固定知识库与对象标识

正式 KB UUID 只在 benchmarking 应用配置中维护，新 Thread 将单库范围保存到 config，后续轮次及恢复使用该已保存范围。三个 benchmarking 工具从注入的 scope 取得唯一 KB，并校验单库约束、用户权限和文档范围。KB 不作为模型输入或结果字段；source_url 仍可包含 KB 路径。Harness 不导入应用常量。

项目使用 program_nid 数字字符串，公告使用完整 notice key，文档和片段使用 UUID。program_nid 与 darpa_program.id 有区别；公告展示编号也不能代替 notice key。模型直接复制工具返回的真实 ID，跨轮次及恢复不依赖新增映射状态。已有通用工具与 Wiki 的 handle 机制继续支持其消费者。

## 搜索与阅读接口

本节的平铺搜索输出待修订；需针对 search_knowledge 明确分组层级、实体标题与摘要、关联表达，以及排序和 limit 语义。

这部分描述建议的 benchmarking 模型接口，尚未部署。权限和知识库范围由运行环境注入。query 的删改只发生在 Agent 内容搜索参数层，底层单次 SearchRequest 与管理 HTTP API 继续使用 query。

```typescript
type BenchmarkingSearchInput = {
  queries: string[]; // 必填，1–5 条，每条非空白且不超过 4096 字符
  mode?: "keyword" | "dense" | "hybrid"; // 默认 hybrid
  document_ids?: string[];     // 文档 UUID 范围
  program_nids?: string[];      // 直接项目编号
  notice_ids?: string[];        // 公告完整 key
  limit?: number;              // 默认 10，1–20
};

type BenchmarkingSearchResult = {
  mode: "keyword" | "dense" | "hybrid";
  items: {
    chunk_id: string;          // 代表片段 UUID；原内部 id
    matched_chunk_ids: string[];
    document_id: string;
    title: string;
    document_type: string | null; // 材料分类；未标注时 null
    program_nids: string[];       // 文档直接 metadata，非推导归属
    notice_ids: string[];
    chunk_type: string;
    content: string;
    content_rewritten: boolean;
    content_truncated: boolean;
    score: number;                // 仅排序分数
    source_query?: string;
    source_url: string;           // 应用内来源定位链接
  }[];
  degradations: {
    code: string;
  }[];
};
```

可选范围字段的 null、空数组及数量限制沿用现有接口；示意类型省略 null 分支，不取消现有“未筛选／明确无匹配”的区别。program_nids 与 notice_ids 仍取交集。source_query 仍只表示一个来源查询，不扩写为全部命中查询。content 仍是最长 1000 字符的预览，当前父段替换、合并、排序与邻段扩展保留；score 不用于跨查询准确率比较。

收窄投影发生在 agent_search_service 完成单次／多次检索、证据校验、合并、来源归因之后；通用结果继续带真实 KB ID，benchmarking 入口再隐藏固定范围及短标识字段。搜索跨调用清空 content 的逻辑删除，内部证据字段保留至算法完成。管理端 SearchResponse 保持现有内部结构。benchmarking 为单库，因此 degradations 只需 code；范围中的唯一 KB 不支持 mode 时直接返回领域错误。

`read_document(document_id, chunk_id?, offset=0, limit=5, content_offset=0)` 从注入范围取得 KB，沿用现有分页、长段续读及原文预算，增加 chunk 定位和片段 source_url，返回中隐藏固定 KB。chunk_id 与位置参数的约束见 MVP 阅读章节。

应用在 `applications/benchmarking/tools.py` 使用现有 ToolManager.register 注册 `search_knowledge`、`read_document` 和 `list_related`，由 bootstrap 导入注册。模型看到动作名称；应用目录负责代码归属、固定范围及 allowlist。当前 Agent 模块不存在这三个函数名，与通用 knowledge_search、knowledge_read_document 区分。专用签名绑定服务端范围，调用现有知识库 Agent service/repository；共有搜索准备与阅读逻辑原位提取复用。ToolManager 无需动态改写 Schema 或新增别名层，Harness 不反向导入应用。test、persona 沿用通用知识库选择接口。新增的是三个专用注册入口，搜索、阅读已有实现；新增业务能力只有关联枚举。

## 按主体列出关联对象

搜索结果携带 program_nids、notice_ids 可以提供关联查询入口。内容搜索仍按查询相关度排序、最多返回 20 个片段，无法保证列全项目或公告的材料。`list_related` 根据已有关系枚举，在当前授权可读范围内按组分页，不要求提供内容查询词。对象的 title、summary 帮助模型选择下一份材料；正文依据仍通过 read_document 取得。

```mermaid
flowchart LR
  P[项目] <-->|已登记关联| N[公告]
  P <-->|直接 metadata| D1[项目文档]
  N <-->|直接 metadata| D2[公告正文与附件]
```

正文、附件都是 Document，通过 document_type 区分。项目—公告允许多对多，文档可以关联多个项目或公告。文档 metadata 提供文档与项目、公告的直接关系，已有映射提供项目与公告的直接关系；一个文档同时标注项目和公告，不据此额外推导项目—公告关系。关联关系用于组织材料，不证明文档中的每项成果都属于关联项目。

| 输入主体 | 分组及范围 |
| --- | --- |
| program | documents：直接关联的项目资料；notices：关联公告 |
| notice | body：公告正文；attachments：公告附件；other_documents：其他关联文档；programs：关联项目 |
| document | notices：直接关联公告；programs：直接项目及经这些公告关联的项目 |

每次调用展开当前主体的分组。项目返回公告卡片后，使用同一个 list_related 传该 notice ID，取得其正文、附件和关联项目；document 反查也使用相同入口。项目资料中可以包含同时直接关联公告的文档，两次视图使用同一 document UUID。结构来自 subject 与分组，模型无需操作管理树路径，也不需要递归 depth 参数。

```typescript
type EntityCard = {
  type: "program" | "notice" | "document";
  id: string;
  title: string;
  summary: string | null; // 最多 400 字符的摘要预览，超长以省略号结束
  summary_source: {
    kind: "record" | "document_summary";
    document_id?: string; // document_summary 时必填
  } | null;
  document_type?: string | null; // 仅 document 项
  source_url?: string; // 仅 document 项，打开文档
};

type RelatedInput = {
  entity_type: "program" | "notice" | "document";
  entity_id: string; // 对应 program_nid、notice key 或 document UUID
  group?: string; // 不传时返回该主体所有分组的第一页；传值须属于上表
  page?: number; // 默认 1，最小 1
  page_size?: number; // 每组默认 10，1–20
};

type RelatedResult = {
  subject: EntityCard;
  groups: {
    key: string; // 固定分组标识，例如 notices、attachments
    title: string;
    items: (EntityCard & {
      direct: boolean; // 与 subject 有直接 metadata 或项目—公告关系
      via_notice_ids: string[]; // 文档反查时经公告关联项目的路径
    })[];
    page: number;
    page_size: number;
    total: number; // 本组去重后的对象总数
    has_more: boolean;
  }[];
};
```

不指定 group 时 page 必须为 1，返回所有适用分组，包括 total=0 的空组。指定 group 时只返回这一组，非法分组或无 group 却请求后续页返回 422。每组先按 `(type,id)` 去重，合并所有路径，再按 title、id 稳定排序和分页；超出最后一页返回空 items 与 has_more=false。各组拥有独立的 total 和 has_more，按返回的 key 请求后续页，不把一个分组的页码套到其他组。

主体文档必须可读；项目或公告必须能由该范围内材料及现有关系到达，否则返回统一的不可见／未收录错误。组内计数、关系、摘要来源只来自授权集合。文档反查时，同一项目兼有直接关系及公告路径，合并为一个项目卡片，direct=true 并保留 via_notice_ids。项目—公告仍允许多对多，公告中的 programs 组保留全部可达项目。

例如项目 P 直接关联介绍 D1，并通过公告 N 关联 FAQ D2：查询 P 得到 documents 组中的 D1 和 notices 组中的 N；查询 N 得到 attachments 组中的 D2 和 programs 组中的 P；查询 D2 得到 notices 组中的 N 和 programs 组中的 P（via_notice_ids=[N]）。所有卡片附 title 与 summary，实际调用使用真实 ID。

### 标题与摘要来源

2026-10-14 只读核查正式 KB：可读集合中 program_page 825、notice_page 4,712、notice_attachment 8,384，共 13,921 份文档；每份都有启用且未删除的 summary chunk 和 completed 的中文摘要。这是当时的覆盖快照，新增或重新处理文档仍允许摘要暂缺。

| 对象 | title | summary |
| --- | --- | --- |
| 项目 | darpa_program.title，缺失沿用现有 ID 标题规则 | 优先非空 summary_cn，其次 summary；两者缺失时取授权范围内直接关联 program_page 的文档摘要 |
| 公告 | sam_opportunity.title，按完整 notice key 查询；缺失沿用现有规则 | 取授权范围内 notice_page 文档的摘要 |
| 文档 | knowledges.title | 取同文档启用、未删除的 summary chunk，优先已 completed 的非空 metadata.summary_zh.content，其次非空 chunk.content |

项目表摘要以 summary_source.kind=record 标记；文档摘要及由正文文档提供的项目／公告摘要使用 document_summary，并返回实际来源 document_id。项目／公告的候选摘要文档来自整个授权集合，不受当前正文组分页限制；多份可用 program_page 或 notice_page 按文档 created_at 降序、id 升序选择第一份有可用摘要的文档。这一顺序只确定展示来源，不代表最新官方版本。没有适用摘要时 summary 与 summary_source 均为 null，不从附件代填公告摘要，也不在查询时触发生成。

摘要作为材料选择提示，输出最多 400 字符，超过时截为前 399 字符加省略号；不新存摘要副本。项目／公告卡片只展示所选来源的摘要，不声称汇总所有关联材料。内容搜索继续返回命中预览，不在每个片段重复整篇摘要。

实现位于 knowledge/access/agent_directory_repository.py：先通过既有身份及 scope 校验，筛选已解析、启用且未删除的文档，再用同一批 metadata 调用已有 `_material_relations` 的项目—公告查询。将该查询移至知识库内部共享位置供管理与 Agent 使用，保留其关系和标题返回结构。正向和反向均从同一份关联数据生成，不保存反向副本，不新增关系表。Agent 仓储分页后，对选中的对象及 subject 批量补充摘要；管理查询不增加摘要字段。摘要读取执行同一文档授权及 chunk 启用过滤，不直接调用用于后处理的 load_document_chunks。

现有 build_directory/directory_page 继续服务管理界面；Agent 直接使用主体 ID，复用底层关系和材料筛选，不暴露管理界面的 parent 路径。未知主体通过内容搜索取得业务 ID；本范围不提供全库项目名录。program_nids 搜索仍按直接 metadata 过滤，查询公告材料时由本工具取得 notice_ids 或 document_ids 后继续搜索。可读材料范围之外的公告和项目不自动引入，结果完整性只针对本工具声明的授权集合。

## 改动范围与验证

- 命名：applications/chat → applications/test、应用及助手注册、Prompt／allowlist、Harness 人物资料注入判断、Sessions 类型与路由、标题与列表、前端入口与 useAgentChat 默认值／人物判断，以及实际存量迁移和恢复路径。
- 工具：knowledge_tools 参数与搜索重复控制；agent_search_service 的末端投影；原文阅读定位与返回；应用三个专用注册入口；Agent 关联查询及共享公告—项目查询。benchmarking 使用真实 ID，无需扩展句柄恢复白名单。
- 文档与调用者：主助手及 Skill 示例统一 queries，搜索结果消费改用 chunk_id；管理搜索保留 query 和内部 id。
- 有意义的验证：queries 一条和多条、空白查询拒绝；隐藏阈值后既有召回参数不变；内部失效证据仍拒绝；模型结果无 hash/revision/evidence；父段与原始命中仍可定位；相同代表 ID 的新增合并正文不消失；不支持模式时明确提示；真实 ID 在后续轮次及恢复后仍可使用；来源链接仍可打开。
- 关联与范围验证：固定 KB 不接收模型覆盖；项目→公告→FAQ 逐层展开及 FAQ→公告→项目反查；一公告多项目、文档多关联、同时直接和间接关联的去重与路径；正文未命中仍可枚举关联 FAQ；授权过滤不泄露范围外标题、摘要或计数；每组独立分页、非法组拒绝、超界为空；test、persona 与 Wiki 继续使用其通用接口。
- 摘要与命名验证：模型实际 Schema 名为 search_knowledge、read_document、list_related；摘要来源顺序、中文摘要完成状态、停用片段拒绝、摘要缺失 null、长度截断、公告摘要来源文档可读；查询不触发生成或新存摘要。
- 命名消费者验证：persona/default 仍注入选定人物资料；Hook 默认创建 test/default，人物会话保持既有联网语义。

当前仅完成源码和官方资料核查，未执行业务评测，不能把字段变少解释为已证明模型效果提升。旧会话命名切换与在途工具调用升级仍须在实施时核对，既有设计审阅不替代该部署条件。
