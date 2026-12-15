---
type: Research Record
title: "Benchmarking 基本版：模块与工具改动方案"
description: "研究记录：Benchmarking 基本版：模块与工具改动方案；适用日期与验证范围见正文"
status: draft
sources:
  - id: original-research-record
    resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/benchmarking-mvp-plan-20261014.md"
    author: project:lifekernel
generated:
  by: agent:jarvis
  at: "2026-12-15T20:25:39+08:00"
---

# Benchmarking 基本版：模块与工具改动方案

日期：2026-10-14。状态：基本代码已实现。search_knowledge 按文档分组并返回项目／公告卡片；read_document 读取 parsed.md 并按行定位，read 同步使用 line_offset／line_limit。程序验证结果见[代码设计 §8](/semantic/entities/projects/darpa/benchmarking-code-design-20261014.md#8-验证范围与实施顺序)；真实模型完成两轮调用，分析质量仍未通过验收。未部署，历史会话迁移未执行。

目录、文件、类、方法签名及完整接口见[代码结构与接口设计](/semantic/entities/projects/darpa/benchmarking-code-design-20261014.md)；本文保留模块范围和业务调用说明。

需求来源：汤少坤要求先开发基本版本，建立框架后逐步优化；先盘点需要修改的模块，确定新增工具与完善现有工具的范围。后续建议按应用前缀选择策略，要求逐字段说明工具输入输出，并提出更名、统一 queries 及参照 WeKnora。已确认的应用用途和本体边界见[项目记录](/semantic/entities/projects/darpa-dev-environment.md)，数据依据见[能力核查](/episodic/2026/10/14/investigations/darpa/benchmarking-eval/capability-audit-20261014.md)，当前字段见[工具现状](/semantic/entities/projects/darpa/benchmarking-tool-interfaces-20261014.md)，本轮取舍及建议合同见[检索接口修订](/semantic/entities/projects/darpa/benchmarking-retrieval-design-20261014.md)。本文讨论应用基本版；评测管理系统另见既有专项设计。

代码基线：开发机 `fayu-dev-tsk`，后端 `/home/tsk/projects/darpa_fullstack/darpa_backend`，提交 `acd4c9341eeb2b76de436fc5fea63969c4c722cb`；前端 `/home/tsk/projects/darpa_fullstack/frontend`，所属仓库提交 `f17b9622ce22a894d8caaf11be2f38ee92d16577`。本次读取时两个仓库工作区均干净。下文 Agent 路径相对后端 `app/modules/agent/`，`knowledge/...` 相对后端 `app/modules/`，前端路径相对 `frontend/`。

## 基本版交付范围

用户从“对标镜鉴”页面发起专属会话。服务端为会话配置正式 DARPA 知识库。助手能从模糊问题检索候选、浏览相关项目和公告的材料、读取命中原文，并给出附来源链接的回答；需要时澄清问题、读取附件、输出 Markdown 分析或报告。历史、取消、重试和多轮补充沿用 Sessions。

模型使用 search_knowledge、read_document、list_related 三个工具。搜索与阅读完善现有实现，新增业务能力为按项目、公告或文档分组列出关联对象，并附标题和摘要；三个注册入口绑定应用的固定知识库，模型使用真实 ID。本体规则写入一个专属 Skill，原文查看复用现有知识库页面，通过普通 Markdown 来源链接完成追溯。

首版使用当前已有权限的活跃超级管理员账户。联网保留 `use_search` 开关及当前默认关闭行为；这沿用现有配置，不宣称用户已经确定正式产品的联网默认政策。

## 模块改动

| 模块 | 操作 | 基本版具体内容 | 依据与主要入口 |
| --- | --- | --- | --- |
| Benchmarking Application | 新增应用实现 | APPLICATION、主助手定义、中文 Prompt；顶层 `assistant_id=benchmarking/default`；注册到现有启动流程 | `applications/benchmarking/`、`bootstrap.py` |
| 既有应用命名 | 更名并同步消费者 | test 应用使用 test/default、test/researcher，persona 主助手使用 persona/default；同步注册、引用、人物资料注入判断、前端默认值／人物判断；存量会话迁移另列发布条件 | `applications/test/`、`applications/persona/`、`bootstrap.py`、`harness/assistants/manager.py`、Sessions、前端 Agent 类型／入口与 `hooks/use-agent-chat.ts` |
| Applications 与 Sessions 配置 | 完善现有配置 | 按注册的应用归属选择配置策略；Application 负责默认值与固定约束，Sessions 通用处理校验、权限和持久化；已有会话沿用保存配置 | `applications/{contracts,registry}.py`、`sessions/service.py`、`sessions/common.py`、`sessions/repositories/agent_session_repository.py` |
| 知识库搜索 | 完善现有实现，注册 `search_knowledge` | 统一 queries、移除模型阈值；隐藏版本／哈希／evidence，id 明确为 chunk_id，补材料元数据与来源；取消搜索时跨调用清空正文的做法，保留内部校验；专用入口从 scope 取得固定 KB，只返回真实 ID | `applications/benchmarking/tools/search_knowledge.py`、`harness/tools/knowledge_search.py`、`knowledge/retrieval/agent_search_service.py`、`knowledge/retrieval/agent_retrieval_repository.py` |
| 知识库阅读 | 完善现有实现，注册 `read_document` | 读取文档绑定的 parsed.md，使用 line_offset／line_limit 返回完整行及 next_line_offset；专用入口注入 KB，模型侧只传文档 ID 和行窗口 | `applications/benchmarking/tools/read_document.py`、`harness/tools/knowledge_read_document.py`、`knowledge/access/agent_document_service.py`、`agent_scope_repository.py`、`app/shared/text_lines.py` |
| 片段正文边界 | 约束编辑入口 | 拒绝正文 chunk 编辑及正文历史恢复；启停继续控制召回，全文保留原始文档内容 | 知识库 chunk 管理与阅读路径 |
| 关联材料 | 新增 `list_related` | 按项目、公告或文档分组返回对象卡片，提供 id、title、summary 和直接／经公告关联路径，支持反查；权限过滤后分组分页 | `applications/benchmarking/tools/list_related.py`、`knowledge/access/agent_directory_repository.py`、从 `knowledge/management/repository.py` 提取的共享关系查询 |
| 对标分析规则 | 新增 Skill | 模糊需求澄清、候选发现、比较对象与粒度、目标／成果区分、条件比较、材料归属与陈述主体、结论范围；按问题选择问答或报告 | `harness/skills/benchmarking/skill.yaml`、`harness/skills/benchmarking/zh/SKILL.md`；`applications/benchmarking/assistants/main/` |
| 对标镜鉴页面 | 完善现有页面 | 页面传入专属 assistant_id，显示应用名称；隐藏知识库选择，保留附件和联网开关；列表按 assistant_id 筛选 | 修改 `app/(demo)/simulator/blueteam/benchmarking/page.tsx`、`components/agent-chat/agent-chat-page.tsx`、`lib/agent/types.ts`；复用 `hooks/use-agent-chat.ts` 与 ChatComposer |
| 来源查看 | 完善现有链接与详情页 | 来源链接直接打开文档并定位片段；聊天识别该应用内地址；继续使用现有鉴权 API | 修改 `lib/agent/workspace-links.ts`、`app/knowledge-bases/[id]/page.tsx`、`components/knowledge/knowledge-bases-manager.tsx`；复用 WorkspaceMarkdown 与 `components/knowledge/document-detail.tsx` |

`sessions/common.py` 的 `TOP_LEVEL_CHAT_ASSISTANT_IDS` 及 `sessions/thread_title.py` 的标题生成助手集合也应纳入检查，保证新应用能出现在对应列表并使用既有标题功能。沿用当前 `chat` 文件夹分组；专属会话由 assistant_id 区分。

## 为什么新增一个工具、完善两个工具

### 搜索负责按内容找证据

模型结果按文档聚合片段，另返回去重的项目和公告卡片及关联字段；每个对象包含标题和摘要。同一文档信息只出现一次，项目—公告的多对多关系由映射表达。limit 仍统计分组前的最终命中项数量，分组保持现有相关性顺序。完整返回类型和授权摘要读取流程见[代码设计 §5.1](/semantic/entities/projects/darpa/benchmarking-code-design-20261014.md#51-search_knowledge)。

保持现有 keyword、dense、hybrid、多查询、结果数量及降级提示。Agent 输入仅保留 queries，阈值使用既有后端默认及文档范围分支；Thread 的 scope.document_ids 在召回前参与过滤。最终输出前完整核对代表片段、实际命中及上下文 evidence 的可用状态和版本，随后模型投影隐藏 content_hash、content_revision、evidence，将代表片段 id 命名为 chunk_id；再次搜索仍返回本次正文预览。保留 chunk_type、matched_chunk_ids。benchmarking 入口使用真实 ID，KB 由运行范围提供，通用工具的既有句柄继续支持其他消费者。在同一投影增加：

- `title`、`document_type`：选择材料和生成来源名称。
- `program_nids`、`notice_ids`：从命中文档进入关联查询；两者表示文档直接 metadata，不把公告关联项目冒充直接归属。
- `source_url`：由服务端用已校验的 KB、document、chunk 标识生成的应用内链接。
- `line_ranges`：实际命中正文映射到 parsed.md 的行范围，供 read_document 定位；无法映射的摘要等派生内容返回空数组。

搜索链接定位 `matched_chunk_ids[0]`，没有命中列表时使用内部 id（模型字段 chunk_id），与管理页面的定位规则一致。父块预览通过实际命中的原文坐标选择窗口，相同正文不会被错误定位到首次出现的位置；合并结果无法唯一定位重复正文时直接展示实际命中片段。关键结论通过 read_document 核实对应行，并引用文档 source_url；涉及多个依据时分别阅读并引用。

补充信息从 SQL 按本次命中文档批量取得，复用现有身份、文档范围和证据有效性检查。一条或多条 queries 都在完成检索、合并及归因后的统一 Agent 投影阶段补充，内部字段不提前删除。保留现有摘要类型和正文截断标记；关键判断仍须阅读原文。当前多查询用第一条统一重排，同批查询表达同一需求；独立问题分开调用。通用服务对不支持 mode 而被排除的知识库补充范围提示；全部不支持时抛出领域错误，search_knowledge 将此错误转换为包含 available_modes 的标准错误工具消息，具体字段见检索接口修订。

`program_nids` 与 `notice_ids` 继续表示交集，前者只匹配文档直接 metadata。查项目相关公告时，由关联工具取得 notice_ids，再单独搜索公告范围或选定 document_ids。现有 100 项文档限制继续生效，关联结果按页返回。

### 阅读继续负责查看正文和上下文

`read_document(document_id, line_offset=0, line_limit=2000)` 读取文档绑定的 parsed.md。知识库来自 Thread 保存的唯一范围，仓储校验文档权限、完成状态、启用状态及解析资源有效性。完整接口见[代码设计 §5.2](/semantic/entities/projects/darpa/benchmarking-code-design-20261014.md#52-read_document)。

line_offset 表示跳过的行数，line_limit 范围为 1–5000。返回带行号的完整行、start_line、returned_lines、total_lines、next_line_offset 和文档 source_url；到达末尾时 next_line_offset 为 null。通用 read 使用相同参数和行窗口函数，文件大小准入沿用原有规则。

阅读不依赖父子片段顺序或 overlap。正文 chunk 不允许编辑，正文历史恢复也被拒绝；片段启停只影响召回，不删除 parsed.md 的对应原文。文档级启停仍控制整份原文是否可读。历史已编辑片段的 content 与 source_content 不一致时，搜索拒绝生成其原文映射。

### 关联工具枚举材料并支持反查

`list_related(entity_type, entity_id, group?, page, page_size)` 接受 program、notice 或 document。项目按 documents、notices 分组；公告按 body、attachments、other_documents、programs 分组；文档按 notices、programs 分组，项目组同时保留直接及经公告关联的路径。查询项目后，使用公告 ID 调用同一工具展开正文和附件。正文和附件均为文档，以 document_type 区分。

返回 subject 与 groups；主体及每个对象卡片包含 type、id、title、summary、summary_source，关系项另有 direct 和 via_notice_ids，文档另有 document_type 和 source_url。每组独立保存 key、title、items、page、page_size、total、has_more，组内去重并保留关联路径。默认每组 10 项、最大 20；不指定 group 时仅返回全部适用组的第一页，后续页指定 group；非法组拒绝，超界页为空。字段、关系及摘要来源的权威定义见[检索接口修订](/semantic/entities/projects/darpa/benchmarking-retrieval-design-20261014.md#按主体列出关联对象)。

摘要复用项目记录或授权范围内已有的文档 summary chunk，优先可用中文摘要；公告只从公告正文取得摘要，返回实际来源文档 ID。摘要预览最多 400 字符，缺失为 null；查询不生成摘要、不新增副本。当前正式库 13,921 份可读文档均已有中文摘要，核查口径见接口修订。摘要用于选材，结论核对使用原文。

Agent 查询入口在 knowledge/access/agent_directory_repository.py 完成身份校验，筛选固定 Thread 范围内已解析、启用且未删除的文档。使用同一批文档 metadata 和已有公告—项目查询生成双向关联。主体及结果限于该集合可达对象，空结果只表示当前授权集合中没有可返回关系。

共享关系查询位于 knowledge/persistence/material_relations.py，管理和 Agent 各自传入经过筛选的 metadata。管理界面继续使用 build_directory/directory_page，Agent 使用主体 ID 访问关联集合。

三个入口在 `applications/benchmarking/tools/` 的同名文件中使用现有 ToolManager.register 注册，由包入口和 bootstrap 导入，通过主助手 allowlist 提供。模型可调用的工具名称为 search_knowledge、read_document、list_related，不包含应用前缀；代码归属由目录表达。`context.py` 共用单库 scope 校验，工具继续执行身份和文档授权；固定 UUID 只保存在应用配置处。调用现有知识库 service/repository，共有准备逻辑原位提取复用；ToolManager 无需动态 Schema 改写或新增别名层。benchmarking 不注册短标识，无需新增映射或恢复白名单。Harness 内置工具采用相同规则，分别放在 `harness/tools/<工具名>.py`。

## 会话与应用接入

`benchmarking/default` 中，benchmarking 是 application_id，default 是应用内主助手标识。复用现有应用及助手归属注册表；注册有命名空间的顶层助手时校验前缀与 application_id 一致，再登记完整 assistant_id。Sessions 通过 get_application 取得所属应用，只有已注册的完整助手 ID 才能启动。测试与人物应用相应使用 test/default、persona/default；子智能体不会因前缀匹配自动成为顶层助手。旧 ID 的实际存量迁移和恢复验证是实施任务，不能只改新会话入口。

在现有 `AgentApplication` 增加纯配置处理入口 `resolve_config`，实现位于各应用内，不执行数据库或网络操作。输入为调用方显式提供的配置字段，以及更新场景下的既有配置；输出最终配置字典，由 Sessions 使用 `AgentSessionConfig` 校验。使用 `model_dump(mode="json", exclude_unset=True)` 后，按 `model_fields_set` 补回显式传入的 None：现有 persona_id、knowledge_scope 的 `exclude_if` 会省略 null，必须补回才能区分未传、显式 false 与显式 null。服务授权与仓储锁内复算使用同一份显式输入。应用入口替代 Sessions 当前写死的 persona 搜索规则，不新增策略管理器或继承体系。

benchmarking 新建会话时补入正式 DARPA KB `3b310c70-d348-4d11-ad19-830b988f7004`；这个 scope 属于固定约束，显式传入相同值可接受，不同值或 null 返回配置冲突。use_search 首次未传时沿用 false，显式 true／false 均接受，属于可覆盖默认值。test 沿用原 chat 的配置行为，persona 仍强制 use_search=true。所有应用均须以当前身份通过 `_ensure_runtime_access`，成功才保存 Thread 并启动运行。

普通后续轮次及恢复使用 thread.config，不重新填默认值。更新时 benchmarking 以已有 Thread 的 scope 为固定范围；未传 scope 保留，显式不同值拒绝，应用后来更换默认 KB 也不迁移旧 Thread。服务层先读取可见 Thread，调用所属应用的纯 resolve_config，校验结果并完成权限检查。repository 在现有 Thread 行锁内，用同一份显式输入和当前保存配置再次调用同一应用入口，并校验返回配置；结果必须与服务层已授权配置一致，不一致时返回现有配置冲突，不保存更新。固定 scope 和 persona 强制搜索规则只在应用入口维护，repository 保留通用身份、归属及原子保存检查；配置入口不执行 I/O，且只处理字典，不依赖 Sessions 模型或仓储。test、persona 沿用更名前的配置替换语义，名称和文件夹仍按原流程更新。

`AgentSessionConfig.assistant_id` 和前端 `AgentConfig`／Thread 类型统一为 test/default、persona/default、benchmarking/default。`AgentChatPage` 接受少量明确属性（assistantId、应用显示名、是否显示知识库选择），默认指向 test/default 并沿用原通用交互。当前 benchmark 路由已经渲染 AgentChatPage，只需传入专属配置。`useAgentChat` 复用现有会话与列表结构，并将默认助手改为 test/default、人物助手判断改为 persona/default；benchmarking 页面隐藏并停止请求可选知识库目录。后端 `harness/assistants/manager.py` 的人物资料注入判断也同步改为 persona/default，继续调用现有 PersonaManager；不新建人物能力接口或 Hook。

主助手复用 Harness 执行、read／write 等附件及 Markdown 文件能力、ask_user_question，以及这三个知识库工具。联网工具继续按 use_search 开关提供。基本版由主助手完成分析，不新增专属子智能体。Prompt 声明应用职责与 Skill 使用条件，Skill 保存本体判断规则，已有通用交互规则继续复用。

Skill 位于现有加载根目录的直接子目录 `harness/skills/benchmarking/`。manifest 使用 `schema_version: 1`、`skill_version: 1.0.1`、`id: benchmarking`，仅声明 `zh`；中文 runtime_name 与 zh/SKILL.md 的 frontmatter name 一致。主助手声明 `skill_allowlist=("benchmarking",)`，复用现有加载器。

## 来源链接的完整路径

文档阅读与材料卡片使用 `source_url=/knowledge-bases/{kb_id}?document={document_id}`；搜索命中链接追加 `&chunk={chunk_id}`。后端工具生成地址，助手在回答中以标题链接引用。

```mermaid
flowchart LR
    A[知识库搜索或阅读返回来源链接] --> B[回答中的 Markdown 链接]
    B --> C[聊天识别知识库应用地址]
    C --> D[知识库详情页读取 document 和 chunk 参数]
    D --> E[现有 DocumentDetail 加载原文并定位片段]
```

`isKnowledgeSourceLink` 识别上述知识库路径，`isWorkspaceLink` 将其交给应用内导航。知识库页面解析参数并传给 manager，manager 在知识库加载完成后打开 DocumentDetail；关闭时清除来源查询参数，定时刷新不重复打开，重新点击来源可以再次进入详情。

原文读取使用现有知识库鉴权接口。无权访问 KB、文档或片段，或相应对象已删除或失效时显示读取失败／不可定位，不自动换成其他材料。链接指向当前可用内容，基本版不承诺历史版本快照；正文标注来源时间和目标／成果性质仍由分析规则负责。

这条路径满足“用户能核对依据”。现有 `search_ledger.py`、`citation_hydration.py` 继续负责既有 Web 编号引用；知识库统一编号、引用卡片和自动语义校验列为后续完善，不作为基本版依赖。基本版的 Markdown 来源链接没有经过账本编号验证，验收时必须检查关键结论的链接是否指向正确依据。

## 开发顺序与验收

1. **应用与会话接入**：统一 test/default、persona/default 命名，注册 benchmarking/default、应用配置策略、固定 scope、中文 Skill、页面传入 assistantId。确认注册前缀一致、未注册助手不能启动、默认值只补缺失项、固定 scope 保持不变；persona/default 仍注入选定人物资料，Hook 默认创建 test/default，人物会话保持既有联网语义；完成旧会话迁移验证，列表、恢复与重试继续保留身份及配置语义。
2. **知识库工具**：搜索元数据、真实命中坐标与行范围、parsed 全文阅读、分组关联查询与摘要预览。确认可以从 OPTIMA 项目逐层展开公告附件，并从 FAQ 反查公告和项目；分组独立分页，标题和摘要足以选材；限制文档范围时，关系、摘要、计数、召回和阅读都不能扩大范围。
3. **来源查看与场景验收**：接通应用内来源链接，检查从回答进入命中原文；验证无己方材料的候选发现、有附件的条件比较，以及后续纠正信息后的回答修订。

确定性验证复用现有 Sessions、knowledge scope、材料目录及前端链接测试；共享改动检查 test、persona 的搜索／阅读与工作区链接。工具验证覆盖参数统一、完整 evidence 校验、召回前文档范围、重复正文的真实坐标、派生内容无行范围、模型字段收窄、双向关系和分组分页。阅读覆盖完整行、换行、超长行、末尾及超界、解析资源失效、正文编辑拒绝与片段停用后的全文读取。配置覆盖未传与显式 false／null、scope 修改拒绝、保存范围延续及锁内复算冲突。实际通过范围与提交统一记录在[代码设计 §8](/semantic/entities/projects/darpa/benchmarking-code-design-20261014.md#8-验证范围与实施顺序)。历史 Thread／checkpoint 和在途调用的发布迁移尚未执行。

已用四份官方英文摘录，围绕模糊节能需求和后续图像推理问题进行问答，验证模型效果。最终两轮调用完成，Skill、原文阅读与来源地址可用；仍出现目标与实际成熟度混淆、限定词含义扩大及无依据机制描述，分析质量未通过。完整材料、全库检索、非空关系与更多真实场景仍需单独验收；本轮不继续重复采样。

本版复用现有 SQL 关系、检索索引、会话 JSON 和文件存储，无新增业务表或 ES 重建。后续优化由实际失败决定，主要候选是检索召回与摘要、关系展开的查询效率、统一引用和复杂任务协作。普通业务用户访问权限另行确定，基本版不修改现有权限规则。
