---
type: Research Record
title: "Benchmarking：应用策略与知识库工具现状"
description: "研究记录：Benchmarking：应用策略与知识库工具现状；适用日期与验证范围见正文"
status: draft
sources:
  - id: original-research-record
    resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/benchmarking-tool-interfaces-20261014.md"
    author: project:lifekernel
generated:
  by: agent:jarvis
  at: "2026-12-15T20:23:56+08:00"
---

# Benchmarking：应用策略与知识库工具现状

2026-10-14。核对开发机 `fayu-dev-tsk` 后端 `/home/tsk/projects/darpa_fullstack/darpa_backend`，提交 `acd4c9341eeb2b76de436fc5fea63969c4c722cb`，工作区干净。本文保留当前源码的字段事实；后续命名与字段取舍以[检索接口修订](/semantic/entities/projects/darpa/benchmarking-retrieval-design-20261014.md)为准。示例结构用于说明字段，不冒充新执行结果。

## Sessions 如何选择应用

### 现状

`applications/contracts.py` 的 AgentApplication 只有 application_id、assistant_ids、prepare_turn 三个属性。`applications/registry.py` 注册两张表：application_id → Application，以及完整 assistant_id → Application。`get_application(assistant_id)` 按完整 ID 查第二张表，当前没有按斜杠前缀解析。

| 现有输入 | 当前归属与配置 |
| --- | --- |
| `default` | chat Application；AgentSessionConfig 默认 use_search=false、knowledge_scope=None |
| `persona` | persona Application；Sessions 当前直接将 use_search 设为 true |
| `benchmarking/default` | 未注册；现有 AgentSessionConfig 的 Literal 也不接受该值 |

`sessions/service.py` 创建新 Thread 时先调用 `_new_thread_config`，再校验运行权限和执行 prepare_turn，最后保存配置。已有 Thread 的新一轮使用保存的 thread.config；prepare_turn 当前只检查助手是否存在，既不接收也不返回配置。

### 前轮应用策略建议

下述默认值／固定约束的分工继续适用；其中 default、persona 名称保持不变的建议，已由后续 test/default、persona/default 的更名要求替代。

采用 `benchmarking/default`：benchmarking 表示应用命名空间，default 表示应用内主助手。应用负责默认值与应用限制，Sessions 负责通用校验、身份权限、持久化和运行生命周期。

复用现有注册表，在注册有命名空间的顶层助手时校验前缀与 application_id 一致，并登记完整 ID 的归属。Sessions 继续通过 get_application 找到对应应用，再调用应用的配置处理函数。前缀表达业务归属，完整 ID 注册校验保证不能用未注册的 benchmarking/任意字符串启动助手。当前 default、persona 保持既有注册关系。

在现有 AgentApplication 增加配置处理入口 resolve_config，函数实现在各应用内；不新增策略管理器或策略类继承体系。入口接收调用方显式提供的配置字段及可选的既有配置，返回最终配置，由 Sessions 用 AgentSessionConfig 校验。新建时的输入保留“未传字段”和“显式传 false/null”的区别，不把 Pydantic 自动补的默认值当作用户选择。

| 场景 | 应用策略 | Sessions 责任 |
| --- | --- | --- |
| 新建 benchmarking/default 会话 | 为未提供的可选项补默认值；填入固定知识库；明确冲突输入 | 校验完整助手 ID、最终配置与当前访问权限，保存配置并运行 |
| 普通后续对话／恢复 | 使用已有会话配置，不再用默认值覆盖已有配置 | 重新校验当前身份和资源状态，交给 Harness |
| 修改配置 | 根据已保存配置处理允许修改的值；固定知识库范围保持不变 | 服务层校验最终配置与访问权限；repository 在现有行锁内用同一输入和当前配置调用同一纯策略，结果与已授权配置一致才保存，否则返回配置冲突 |

默认值与限制分别表达：use_search 首次未传时沿用 false，用户可选择开启；新建时固定 knowledge_scope 由 benchmarking 确定，提供不同值或 null 时拒绝；更新时以已有 Thread 的 scope 为固定范围。chat 和 persona 的配置行为也由各自的 resolve_config 声明，迁移时保持当前外部行为，包括 persona 当前强制 use_search=true。运行权限始终通过实际身份校验，应用策略不授予权限。实现边界与验收以[基本版方案](/semantic/entities/projects/darpa/benchmarking-mvp-plan-20261014.md#会话与应用接入)为准。

## 两个现有工具的共同输入边界

knowledge_search 和 knowledge_read_document 注册在 `app/modules/agent/harness/tools/registrants/knowledge_tools.py`。Python 函数中的 config: RunnableConfig 由运行环境注入，不是模型填写的参数；其中包括 current_user、Thread 的 knowledge_scope、短标识映射和本轮已读集合。

scope.knowledge_base_ids 是获准知识库；scope.document_ids 非空时进一步限定文档。模型的参数只能在该范围内选择。工具当前要求有效、活跃的超级管理员身份（role=admin 且 is_active=true）。下文 UUID 表示序列化后的 UUID 字符串；b1/d1 表示本轮已注册的知识库／文档短标识，不是任意可猜测的业务 ID。

## knowledge_search：现有输入

| 字段 | 类型、默认与限制 | 含义 |
| --- | --- | --- |
| query | string 或 null；默认 null；1–4096 字符 | 单条查询；与 queries 必须且只能提供一个 |
| queries | string[] 或 null；默认 null；1–5 条，每条 1–4096 字符 | 多条查询；结果去重并重新排序 |
| mode | keyword / dense / hybrid；默认 hybrid | 关键词、向量或混合检索 |
| knowledge_base_ids | string[] 或 null；默认 null；显式列表 1–32 项 | 进一步选择 Thread 中的知识库；UUID 或已注册 b 标识；省略使用 Thread 范围 |
| document_ids | string[] 或 null；默认 null；最多 100 项 | 进一步选择文档；UUID 或已注册 d 标识；null 或 [] 均不额外限制文档 |
| program_nids | string[] 或 null；默认 null；最多 100 项，正整数字符串 | 过滤索引中的直接项目编号，例如 3493；null 不限，[] 无匹配 |
| notice_ids | string[] 或 null；默认 null；最多 100 项 | 过滤完整公告 key，例如 sam:...；null 不限，[] 无匹配 |
| vector_threshold | number，默认 0.15，范围 0–1 | 向量检索最低分数 |
| keyword_threshold | number，默认 0，范围 0–1000 | 关键词检索最低分数 |
| limit | integer，默认 10，范围 1–20 | 最终最多返回的命中条数，实际可少于该值 |

program_nids 与 notice_ids 同时提供时按交集过滤；每个列表内部按任一值匹配。两种材料范围只适用于 DARPA 知识库。这个工具必须有查询词，没有无查询词的全量枚举入口。

## knowledge_search：现有输出

```typescript
type KnowledgeSearchResult = {
  mode: "keyword" | "dense" | "hybrid";
  items: SearchHit[];
  degradations: { code: string; knowledge_base_ids: string[] }[];
};

type SearchHit = {
  id: string;
  knowledge_base_id: string;
  document_id: string;
  chunk_type: ChunkType;
  content: string;
  content_hash: string;
  content_revision: number;
  score: number;
  evidence: {
    chunk_id: string;
    content_hash: string;
    content_revision: number;
  }[];
  matched_chunk_ids: string[];
  content_rewritten: boolean;
  content_truncated: boolean;
  knowledge_base_handle?: string;
  document_handle?: string;
  source_query?: string;
  already_seen?: true;
};
```

以上 evidence 按当前生产代码展开，SearchHit 的 Pydantic 声明本身是 list[dict]。

| 字段 | 当前含义 |
| --- | --- |
| mode | 本次请求采用的搜索模式 |
| items | 排序、去重、上下文处理后的片段命中；一份文档可有多条，不能当作独立文档数量 |
| degradations | 已报告的检索／重排降级；code 为原因码，knowledge_base_ids 为涉及范围；空数组不代表没有语义遗漏 |
| items[].id | 输出片段的代表 ID；经过父段替换或合并后可能不同于原始命中片段 |
| knowledge_base_id / document_id | 所属知识库和文档 UUID |
| chunk_type | text（正文）、parent_text（父段）、summary（生成摘要）、image_ocr（图中文字）、image_caption（图像描述）、faq（问答）、wiki_page（Wiki 页面）；这是共用枚举，不表示本工具每次会搜索全部类别 |
| content | 当前返回的内容；Agent 投影最多保留前 1000 个字符，内容可能经过邻段补充或合并 |
| content_hash | 代表片段保存的内容校验值，当前为 64 字符；用于识别证据变化，不保证等于截断／合并后 content 的校验值 |
| content_revision | 代表片段的内容版本，非负整数 |
| score | 排序相关度，非负数；可能来自检索、融合或重排，不是正确率或事实置信度 |
| evidence[].chunk_id | 参与该结果的证据片段 ID，可能包含补充上下文片段 |
| evidence[].content_hash / content_revision | 每个证据片段对应的保存内容校验值和版本 |
| matched_chunk_ids | 原始命中片段列表；与 evidence 的含义不同 |
| content_rewritten | 内容经过父段替换、合并或邻段扩展；不表示经过模型改写 |
| content_truncated | Agent 投影是否截断超过 1000 字符的内容 |
| knowledge_base_handle / document_handle | 已注入短标识管理器时返回的 b1/d1 等标识，供后续调用使用 |
| source_query | queries 实际包含多条查询时返回；记录一个对应来源查询，不代表所有命中查询的完整列表 |
| already_seen | 本轮去重集合中已存在相同代表片段 ID 与版本时返回 true；此时 content="" 且 content_truncated=false |

当前不返回 title、document_type、program_nids、notice_ids、source_url、chunk_index 或阅读 offset，也没有 total／分页游标。拟完善项为元数据与来源链接；检索算法继续复用。

## knowledge_read_document：现有输入与输出

| 输入字段 | 类型、默认与限制 | 含义 |
| --- | --- | --- |
| knowledge_base_id | string，必填 | 知识库 UUID 或已注册 b 标识 |
| document_id | string，必填 | 文档 UUID 或已注册 d 标识 |
| offset | integer，默认 0，≥0 | 在已筛选可读片段序列中跳过多少条；不是 chunk_index |
| limit | integer，默认 5，范围 1–10 | 本次最多返回的片段数量 |
| content_offset | integer，默认 0，≥0 | 从本次第一条片段的第几个字符开始读取；用于长片段续读 |

```typescript
type KnowledgeReadResult = {
  id: string;                       // 文档 UUID
  knowledge_base_id: string;         // 所属知识库 UUID
  title: string;                    // 文档标题
  chunks: {
    id: string;                     // 片段 UUID
    index: number;                  // 保存的 chunk_index
    type: string;                   // 片段类型，与搜索 chunk_type 对应
    content: string;                // 这次返回的正文部分
    content_offset: number;         // 这部分正文在片段内的起始字符位置
    truncated: boolean;             // 当前片段是否还有未返回的正文
  }[];
  next_offset: number | null;        // 下一次调用的分页 offset
  next_content_offset: number | null;// 下一次调用的片段内字符位置
};
```

一次调用的所有片段共享 20000 字符预算，达到字符预算时可能少于 limit。按 (chunk_index, id) 排序读取已启用、未删除片段，文档须已解析且启用。长片段尚未读完时，next_offset 仍指向该片段，next_content_offset 指向剩余正文；读完该段后再进入后面的片段。全部结束时两个 next 字段为 null。

当前没有 chunk_id 输入，也不返回 content_revision、项目／公告归属或来源链接。搜索提供了命中片段 ID，但无法直接交给阅读工具；拟在现有工具上增加 chunk_id 定位，保留原分页方式。后续字段取舍已明确模型侧不再新增 content_revision，仅增加来源定位能力。

## 第三个工具尚不存在：已有管理端材料目录

计划名称 knowledge_browse_materials 尚未注册。其基础能力已由 HTTP API 提供：GET `/api/knowledge-bases/{knowledge_base_id}/materials`，不是一个现有 Agent 工具。

### 现有管理 API 输入

| 字段 | 类型、默认与限制 | 含义 |
| --- | --- | --- |
| knowledge_base_id | UUID，路径参数，必填 | 要浏览的知识库 |
| view | flat / program / notice；默认 flat | 平铺文档、按项目分组、按公告分组 |
| parent | string，默认 all，最长 2048 | 当前目录节点；下一次传上次返回的节点 id，例如 programs/program/3493 |
| query | string，默认空，最长 255 | 目录名称、文件名、实体编号等的不区分大小写子串过滤；公告节点也匹配关联项目名称；不搜索正文 |
| page | integer，默认 1，≥1 | 当前父节点下的分页页码 |
| page_size | integer，默认 30，范围 1–100 | 每页子节点数量；这与拟议 Agent 工具的默认 20、最大 50 不同 |

身份通过 HTTP 鉴权注入，经现有超级管理员入口访问；context 不是 URL 参数。当前没有按某个 KB 单独授予管理员身份的模型，API 也没有 Thread scope 输入。

### 现有管理 API 输出

```typescript
type MaterialPage = {
  items: {
    id: string;               // 目录节点路径 ID，不是 document UUID
    title: string;            // 项目／公告／分组／材料的显示名称
    kind: "program" | "notice" | "group" | "document";
    entity_id: string | null; // 项目 nid 或公告 key；普通分组／文档为空
    document_count: number;   // 该节点下去重后的文档数量
    child_count: number;      // 当前节点的直接子节点数量
    document: DocumentView | null; // 文档节点展开管理信息，其他节点为 null
  }[];
  page: number;               // 实际页码；超过最大页时被调整到最后一页
  page_size: number;          // 本次分页大小
  total: number;              // 当前 parent 下的直接子节点总数
  matched_documents: number;  // 整棵目录经过 query 过滤后的文档数，并非当前 parent 下的数量
  totals: {
    documents: number;       // 全库未删除文档数
    programs: number;        // 这些文档涉及的直接／公告关联项目数
    notices: number;         // 这些文档涉及的公告 key 数量
  };
};
```

管理 API 的文档 ID 位于 items[].document.id。目录内部生成的 document_id 在响应前被替换成 document 对象，不能把内部临时字段当成当前 API 字段。

### DocumentView 的完整字段

| 字段 | 类型 | 含义 |
| --- | --- | --- |
| id | UUID | 文档 ID |
| knowledge_base_id | UUID | 所属知识库 |
| type | string | 存储的知识条目类型，与 metadata.document_type 的业务材料分类不同 |
| title | string | 标题 |
| description | string 或 null | 描述 |
| source | string | 来源，例如原 URL、upload、manual；不保证为可点击 URL |
| channel | string | 入库渠道，例如 web、delivery |
| parse_status | enum | unprocessed / processing / finalizing / completed / failed / cancelled / deleting |
| pending_subtasks_count | integer | 待完成的处理子任务数 |
| summary_status | enum | none / pending / processing / completed / failed |
| profile | object 或 null | 已生成的文档概况，动态结构 |
| enable_status | string | 文档启用状态 |
| file_name | string 或 null | 文件名 |
| folder_path | string | 分类目录路径 |
| file_type | string 或 null | 文件格式标识，例如 pdf |
| file_size | integer 或 null | 文件大小，字节 |
| file_hash | string 或 null | 已保存的文件内容校验值 |
| file_path | string 或 null | 保存的文件位置；不保证为前端可访问链接 |
| storage_size | integer | 文档记录的存储占用，字节 |
| metadata | object 或 null | 系统元数据；DARPA 材料中包含 document_type、program_nids、notice_ids 等，非封闭结构 |
| custom_metadata | object | 自定义元数据 |
| last_faq_import_result | object 或 null | 最近一次 FAQ 导入结果，动态结构 |
| created_at / updated_at | datetime 字符串 | 创建／最近更新时间 |
| processed_at | datetime 字符串或 null | 处理完成时间 |
| error_message | string 或 null | 处理错误信息 |
| deleted_at | datetime 字符串或 null | 删除时间；当前目录只查未删除文档 |

另有 GET `/api/knowledge-bases/{knowledge_base_id}/material-relations`，输入只有 KB 路径参数和鉴权上下文，输出 noticePrograms: Record<notice_key, program_nid[]>、programs: Record<program_nid, title>、notices: Record<notice_key, title>。这个关系 API 也尚未成为 Agent 工具。

## 为什么建议新增目录入口

下表说明现有内容搜索在关联枚举方面的能力缺口。benchmarking 的建议入口为按主体双向查询、分组返回标题和摘要的 `list_related`，具体字段与范围以[检索接口修订](/semantic/entities/projects/darpa/benchmarking-retrieval-design-20261014.md#按主体列出关联对象)为准；本节管理 API 仍用于描述现有源码。

| 要完成的动作 | 当前能力 | 所需改动 |
| --- | --- | --- |
| 按内容发现证据 | 搜索工具已有，最多返回 20 条相关片段 | 补标题、材料归属及来源链接 |
| 阅读命中处原文 | 阅读工具已有，只接收文档和分页位置 | 补 chunk 定位与来源信息 |
| 枚举项目相关材料 | 管理目录已有，Agent 无入口；搜索需要查询词、按相关度截取且没有目录分页 | 新增一个 Agent 工具，复用目录与关系查询 |

新增的是 Agent 调用入口和相应授权投影。管理目录当前枚举全库未删除文档，包括尚未解析或未启用的条目；Agent 入口须先限制 Thread scope、解析与启用状态，再生成目录、关系和计数。Agent 输出只需目录节点及选材、阅读必需字段，管理侧文件路径、存储占用、处理状态详情无需全部传给模型。

若把目录并入 knowledge_search，就必须增加一个无查询词、有层级分页、输出目录节点的分支，其输入与输出都不同于当前内容检索。独立工具可以保持两个动作的参数与返回结构明确。是否实现该入口应以用户需要按项目查全材料为依据；本次 OPTIMA FAQ 案例已经提供具体使用场景。

## 源码入口

后端路径均相对于上述仓库根目录：`app/modules/agent/applications/{contracts,registry}.py`；`app/modules/agent/sessions/{common,service}.py`；`app/modules/agent/harness/tools/registrants/knowledge_tools.py`；`app/modules/knowledge/retrieval/{search_service,agent_search_service,merge,search_context}.py`；`app/modules/knowledge/access/agent_scope_repository.py`；`app/modules/knowledge/management/{schemas,repository,material_directory}.py`；`app/modules/knowledge/router.py`。
