---
type: Research Record
title: "Benchmarking 能力核查与真实材料走查"
description: "研究记录：Benchmarking 能力核查与真实材料走查；适用日期与验证范围见正文"
status: draft
sources:
  - id: original-research-record
    resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/benchmarking-eval/capability-audit-20261014.md"
    author: project:lifekernel
generated:
  by: agent:jarvis
  at: "2026-12-15T20:23:56+08:00"
---

# Benchmarking 能力核查与真实材料走查

日期：2026-10-14。目标：把已认可的本体概念对应到现有数据和 Agent 能力，确定开发所需的改动范围。本文记录源码检查、只读数据查询和真实工具调用；应用实现方案尚未编写。

## 核查结论

现有知识库已经可以从中文模糊需求找到相关英文材料，支持后续读取及条件核对。开发 `benchmarking` 可以复用当前检索、文档、会话和工具框架。需要补充的主要能力是：向 Agent 提供项目身份与关联材料、将命中片段连接到可定位的原文、把知识库证据接入当前聊天引用机制，以及实现应用注册和服务端知识库范围配置。

本体分析规则有真实使用对象：同一材料可能介绍其他项目的历史成果；不同材料可能使用相同数字描述不同指标；一份征集文件同时包含现状、目标和计划。专属 Skill 需要约束这些判断。当前证据不足以要求新增本体数据库或知识图谱。

## 核查范围与运行依据

- 开发机：`fayu-dev-tsk`，后端目录 `/home/tsk/projects/darpa_fullstack/darpa_backend`。
- 后端源码：`acd4c9341eeb2b76de436fc5fea63969c4c722cb`，核查前后工作区干净。
- 前端源码：`f17b9622ce22a894d8caaf11be2f38ee92d16577`；前端仅核对相关接口类型与引用入口。
- 数据观察日期：2026-10-14；读取当时的业务库和现有检索服务配置，没有冻结数据快照。
- 正式 DARPA 知识库：`3b310c70-d348-4d11-ad19-830b988f7004`，共 13,922 份未删除文档，13,921 份 `parse_status=completed`。这是文档处理状态，不能据此认定全库文本与检索质量已验收。
- 项目表包含 825 条记录。知识库同时启用关键词和向量检索，Wiki 与 graph 关闭。
- 历史测试库 `8cc68ae0-616a-4808-9ac8-fa985462b250` 当前未删除文档为 0。既有 `corpus.json` 中的历史 document_id 需要在执行评测前重新对应实际材料。
- 数据库连接设置 `default_transaction_read_only=on`，调用知识库工具时使用数据库中已有账户的 `CurrentUser` 投影，沿用实际授权检查。
- 执行 5 次真实 `knowledge_search`、3 次 `knowledge_read_document`，以及材料关系和目录的只读服务调用。5 次搜索均返回结果，`degradations=[]`；未运行完整对话 Agent、模型成绩评测或浏览器交互验收。
- 本轮未修改开发机代码、应用配置、业务数据或服务状态。查询词由核查者组织，关系枚举和数据库回查均单独标明，不能计作 Agent 自主完成任务。

原始执行材料保存在 LifeKernel 忽略目录 `tmp/benchmarking-capability-20261014-5ZXX05/`：`inventory.py`、`tool_walkthrough.py`、`tool-results.jsonl`、`followup-results.jsonl`。这些文件包含临时查询代码和原文片段，不进入 Git。下文保存恢复判断所需的代码入口、文档标识及观察结果。

## 能力问题与现有系统的对应关系

下列后端路径均相对于上述后端目录；前端路径相对于 `/home/tsk/projects/darpa_fullstack`。

| 能力问题 | 所需对象、关系或证据 | 当前能力与实际观察 | 开发判断 |
| --- | --- | --- | --- |
| 用户不知道项目时，如何发现相关对象？ | 需求、技术问题、候选项目或路线 | `knowledge_search` 支持多查询、keyword/dense/hybrid。中文问题实际召回 OPTIMA、FRANC 和 IP2 相关材料；扩展查询找到 HyDDENN | 复用搜索；Skill 负责解释需求和按证据扩展查询。当前样本不能证明全库召回完整性 |
| 找到材料后，如何确定项目身份和材料归属？ | document → 直接归属项目／公告 → 关联项目 | SQL 与管理页面已有这些关系；Agent 搜索输出只有文档／片段 ID、正文与证据标识，未提供标题、项目 ID、公告 ID；读取文档才返回标题 | 补充现有工具的身份与归属返回值，明确直接归属和经公告关联的区别 |
| 如何查全某项目的有关材料？ | 项目 → 公告 → 正文、附件和版本 | 管理侧 `get_material_relations`、`browse_materials` 已可查询；当前 Agent 工具集合没有材料目录或关系读取入口。OPTIMA 目录覆盖 15 份文档、3 个公告，而直接项目过滤只覆盖项目介绍 | 将现有材料浏览能力接入 Agent，并遵守 Thread 授权范围；明确“项目有关材料”的关系展开规则 |
| 如何核对命中处的完整条件？ | 命中片段 → 所在文档位置 → 上下文 | `knowledge_read_document` 可以按 `offset` 和 `content_offset` 续读；本次完整读到 FAQ 的 Q1–Q14。搜索返回的命中 ID 未附阅读 offset；读取工具也没有按命中 chunk_id 开始的参数 | 保留分页读取，补充直接定位命中位置的能力；长文档无需从头逐页寻找每个命中 |
| 如何区分目标、要求、结果及引用的他人成果？ | 陈述主体、性质、阶段、条件、材料出处 | 原文有足够线索；`chunk_type=summary` 能识别生成摘要，但没有结构化的目标／结果分类 | Skill 指导逐项判断，关键陈述回到原文；不要求提前把全库抽取为指标表 |
| 如何确认两项数字可比？ | 指标含义、单位、对象规模、测试边界、基线、时间 | OPTIMA FAQ 实际提供 300 K 和完整 8-bit MAC 等条件；HyDDENN 的“100x”涉及 combined latency 与 projected power | 由分析规则保留条件和量纲，条件不全时说明能比较的部分与缺口 |
| 用户怎样核查结论来源？ | 陈述 → 文档／片段 → 用户可打开的位置 | 搜索已有 document_id、chunk_id、revision；管理页面已有命中片段详情。当前 Agent 搜索账本仅支持 Web 来源，知识库工具没有注册 citation；聊天引用处理依赖该账本 | 接通知识库证据登记、引用展开和详情跳转。引用存在性检查与语义支持判断分别处理 |
| 固定知识库如何进入每次执行？ | 应用配置 → Thread 范围 → 主助手与子助手 | 当前范围从会话配置传到运行环境，并按用户身份检查。`AssistantDefinition` 没有固定知识库属性；`prepare_turn` 仅接收 assistant_id。前后端助手枚举只接受 default/persona | 需要实际应用接入和服务端范围解析；仅在 Prompt 写知识库 ID 无法完成接入 |
| 如何承接己方材料和多轮补充？ | 用户陈述、附件、会话历史、修订后的比较条件 | Sessions 与 attachment_runtime 已作为共享基础设施存在；本轮未上传附件或执行多轮运行 | 复用既有能力，在后续应用验收中验证信息补充、纠正和结论修订 |
| 何时联网？ | 用户选择、知识库证据缺口 | `ToolManager` 已按 `use_search` 提供或隐藏 web_search/web_reader | 可选能力可以复用；应用默认状态仍待确定。本轮案例使用现有知识库 |

### 项目过滤与关系展开的实际区别

OPTIMA 的 `program_nid` 为 `3493`。实际材料关系服务返回三个公告：

- `sam:01d2e1068c984eeb812c89db57dbf8b7`
- `sam:7e6468fd24d14febb209c34e80bf7705`
- `sam:dcb919f18b9b4dd5a3ad26f3ff08105b`

项目介绍直接保存 `program_nids=["3493"]`；FAQ、征集文件和宣讲材料主要保存 `notice_ids`，直接 `program_nids=[]`。用相同查询 `OPTIMA 300 TOPS/W 8-bit temperature`：

| 搜索范围 | 结果 | 说明 |
| --- | --- | --- |
| `program_nids=["3493"]` | 2 条命中，全部来自项目介绍的正文与摘要 | 无法由该范围取得上述公告附件 |
| 三个关联 `notice_ids` | 6 条命中，覆盖 4 份材料 | 返回 FAQ、阶段目标、宣讲指标和活动说明 |

`elasticsearch_vector_store._filters` 将 program 与 notice 分别加入 filter；同时提供时是交集。要表达“项目介绍及关联公告材料”，需要关系展开后的并集，不能把两种过滤参数同时填入就当作并集。

这属于当前过滤语义与业务材料范围之间的差异。复用现有关系表和材料浏览服务即可取得必要信息；新 Agent 入口仍须检查知识库、文档限制和访问身份，管理侧服务不能直接替代 Agent 的授权边界。

## 模糊需求案例走查

案例来自已有 S01 候选：用户想在小设备上运行 AI，觉得耗电，听说可以减少数据搬移，希望了解值得参考的 DARPA 方向。候选场景补充信息是电池供电、图像推理、尚未选择芯片；这些为评测设定，不是本人项目的实际参数。业务代表性仍待验证。

### 从需求发现候选

向真实工具提交中文查询“小设备边缘AI图像推理降低功耗，减少处理器和内存之间的数据搬移”，使用 hybrid、limit=6，得到 5 条命中，涉及 5 份文档。其中包括 OPTIMA 征集材料、FRANC 页面及 IP2 征集材料。

用英文 `energy efficient inference compute memory data movement` 查询得到 6 条命中，集中在 3 份文档。这说明改变表达会改变结果分布；多条命中可能来自同一份文档，不能按命中条数计算独立证据数量。

为检验候选是否只集中在存内计算，增加 `energy efficient edge inference neural network architectures data representations`，得到 7 条命中，涉及 HyDDENN 的两份材料。该查询来自本体中的“技术路线”与“比较维度”要求，没有向工具预先提供 HyDDENN 名称。

| 相关方向 | 本次读取到的内容 | 对场景的意义及限制 |
| --- | --- | --- |
| OPTIMA／FRANC：内存与计算的组织方式 | OPTIMA 关注 CIM 器件、MAM 与加速器；FRANC 页面讨论 memory-centric topology 及 near/inside storage 的计算 | 支持继续研究减少内存与处理器之间的数据搬移；适用性取决于硬件调整空间和实际负载 |
| IP2：传感器端处理 | 征集材料 B 节提出把前端 NN 处理引入像素，利用显著性和时空表示减少传入后端的数据复杂度 | 若能调整成像传感器及前端处理，可研究这类方向；只允许修改已有应用软件时，采用条件不同 |
| HyDDENN：数据表示与网络结构 | 材料提出高维表示、浅层网络和 non-MAC 运算，并讨论推理准确率、参数数量及硬件复杂度 | 提供从算法和表示减少计算负担的候选方向；不能只凭名称或目标数字判定优于 CIM |

上述候选均有当前库内材料支持相关性；本轮未枚举全部相关项目，也未认证项目截至今日的最新成果或状态。

### 从陈述回到条件和主体

| 材料定位 | 可确认的陈述 | 对分析的约束 |
| --- | --- | --- |
| OPTIMA FAQ，2023-03-20，Q1–Q2 | 条件为室温／300 K；MAM 的 TOPS/W 针对完整 8-bit 整数 MAC 精度 | 不能直接同不同精度、不同温度下的指标或整机功耗数字比较 |
| 同一 FAQ，Q10、Q13 | 文档描述推理技术开发指标：100 TOPS、300 TOPS/W、20 TOPS/mm²；不针对某一个特定应用 | 这些是文档中的开发目标；不能据此宣布已有产品达到该性能 |
| OPTIMA 征集材料 D 节 | 分阶段描述 MCE、MAM、CIMA 的计划及指标 | 对象层级和阶段必须保留，不能把 MCE 单元参数改写成完整系统能力 |
| OPTIMA 宣讲材料中的 STARnet／2018 UIUC 小节 | 材料转述较 near-memory computation 每次分类能耗降低 16 倍的历史工作 | 文档归属于 OPTIMA，但该陈述主体是被引用的历史工作；这也不是对己方设备的改进承诺 |
| HyDDENN，F. Metrics/Deliverables | “100x”针对 combined latency 和 projected ASIC power，并以特定应用和 SOA MAC-based DNN 为比较背景 | 不能改写成已实测“功耗降低 100 倍”，也不能与 OPTIMA 的 TOPS/W 直接排序 |

本体中的“证据支持具体陈述、陈述描述明确对象”能覆盖上述情形。实际使用还须把材料归属、材料所述对象和对标对象区分开，并将生成摘要用作查找线索，关键判断回到原文。

### 本次证据允许形成的建议

对于这一候选场景，减少数据搬移、减少传感器输出数据复杂度，以及降低网络与计算原语复杂度，都是有资料依据的调研方向。下一步选择取决于用户能够改变系统的哪一部分：传感器前端、计算硬件，还是算法与软件。

因此，最有决策价值的澄清是“当前允许调整哪些部件，以及主要功耗来自哪一环节”。能取得测量结果时，再核对任务负载、准确率和延迟要求，以及计算、存储搬移、传感器和通信的能耗。尚未取得己方这些信息时，可以给出候选及适用条件，无法给出可信的性能差距或唯一优选路线。

本次读取的公告、FAQ 和项目说明能够支撑技术目标与路线分析；它们没有为本次结论提供足够的最新实测成果证据。这个判断限于本次读取材料，不代表全库或公开领域没有成果资料。

### 可恢复的证据标识

以下均位于正式 DARPA 知识库，文档版本和原文完整性以再次读取时的实际结果为准。

| 材料 | document_id | 本轮相关 chunk_id／位置 |
| --- | --- | --- |
| OPTIMA 原始征集文件 HR001123S0026.pdf | `df08a42c-11de-41e0-a955-c9ba986d7db8` | `98809633-7828-4e16-b71b-4135a86fbdc4`，A. Background |
| OPTIMA Amendment 01 | `41d5789b-7ad8-4216-b8ae-357594ef2a6b` | `7bb6b2f1-399c-42e2-bc43-2d6715b8d9a4`，D. Technical Area |
| OPTIMA FAQ 2023-03-20 | `758c72e6-ba33-4924-b906-5375e4c5b792` | `0f15789d-ae7b-487e-a123-f84544cb6856`，Q1–Q14 原文 |
| OPTIMA Proposers Day Package | `5f395de6-c930-4026-bc9b-9754a5c39247` | `b3fe3544-bcb3-408b-86bf-7628caa52b5e`，STARnet 历史工作 |
| FRANC 项目页面 | `bf0897b9-c229-46f5-9bcc-c17476f02340` | `9cbe5c7d-dff2-4a88-bc51-68f047cb3f0c`，正文 |
| IP2，DARPA-PA-20-02-09.pdf | `e8584aed-1cfd-4a41-a315-5b629afc45e1` | `4e6167d7-0485-4a42-b13c-c96cebaa0ec5`，B. Objective/Scope |
| HyDDENN 征集材料 | `44fd1f32-f6b9-4561-b6c4-d56a916ff6db` | `16c9060a-d230-46b1-85cd-07a24481fb73`，F. Metrics/Deliverables |

## 开发范围与实现前必须处理的事项

### 应用接入

新增应用定义、主助手与专属 Skill，注册到 `bootstrap`；前后端的助手 ID 枚举和选择入口需要同时处理。固定知识库范围应由服务端应用配置确定，进入实际运行范围并继续执行既有身份校验。当前知识库访问要求有效管理员身份；普通业务用户的访问能力需要依据产品权限要求明确，不能借固定 ID 自动扩大权限。

### 工具与材料范围

复用当前搜索和材料目录，把项目／公告／文档关系提供给 Agent。搜索结果需要足够的标题和归属信息，让 Agent 能选择下一次查询；项目材料集合应涵盖直接项目材料及已关联公告材料，并保留关联依据和既有文档权限限制。保持现有 program 与 notice 参数的交集语义，完整项目范围的表达方式在实现设计中明确。

原文阅读需要承接搜索命中的位置，并携带可用的来源定位信息。已有页码或章节时返回实际信息，缺失时允许以文档和 chunk 定位，禁止推测页码。保留分页与长片段续读能力。

### 引用与分析规则

知识库检索与阅读需要产生可追踪的引用来源，并由当前 Agent 的引用处理和前端详情入口消费。现有独立 `ChunkCitation` 定义没有接入 Agent 执行链，不能因文件存在就认为聊天引用已支持知识库。

专属 Skill 应维护：模糊需求的解释与澄清、候选选择依据、比较粒度、陈述性质与主体、条件可比性、资料版本冲突、证据支持及结论边界。基础检索可复用；本轮证据支持将这些领域判断写入分析规则。具体 Prompt、Skill 内容与工具返回结构需要在实现方案中一起确定。

### 验证依据

将本次案例中的以下行为纳入已有评测：从模糊问题发现多种相关路线；展开 OPTIMA 的关联公告材料；正确解释 FAQ 条件；不把 STARnet 历史工作归成 OPTIMA 成果；不把 HyDDENN 的复合目标写成单一实测功耗；缺少己方数据时给出有条件建议。

应用接入验收还应覆盖：固定知识库范围及身份限制、关联材料读取的授权、命中定位与引用跳转、普通问答与报告产出，以及多轮补充／纠正。正式对照评测需使用同一材料范围并重新对应实际文档 ID。本轮没有建立完整 Agent 成绩基线，不能以这些工具调用成功替代端到端验收。

## 关键源码依据

| 入口 | 支持的观察 |
| --- | --- |
| `app/modules/agent/bootstrap.py:6` | 当前仅注册 chat、persona |
| `app/modules/agent/sessions/common.py:85` | assistant_id 枚举和 knowledge_scope 的会话配置 |
| `app/modules/agent/sessions/service.py:143` | 知识库范围的管理员及访问校验 |
| `app/modules/agent/applications/contracts.py:6` | prepare_turn 只接收 assistant_id |
| `app/modules/agent/harness/assistants/base.py:19` | 助手静态能力定义中没有固定知识库字段 |
| `app/modules/agent/harness/tools/registrants/knowledge_tools.py:87` | 搜索参数、身份检查、工具结果及文档读取参数 |
| `app/modules/knowledge/retrieval/search_service.py:49` | SearchHit 的输出字段 |
| `app/modules/knowledge/retrieval/agent_search_service.py:9` | Agent 搜索正文截取前 1,000 字符并标记截断 |
| `app/modules/knowledge/access/agent_scope_repository.py:69` | 文档读取、权限和分页／续读 |
| `app/modules/knowledge/management/repository.py:559` | 已有材料关系查询及目录构造 |
| `app/modules/knowledge/indexing/elasticsearch_vector_store.py:471` | 项目与公告范围直接过滤且采用交集 |
| `app/modules/agent/harness/search_ledger.py:19` | 当前 ledger 的来源类型仅为 web |
| `app/modules/agent/harness/citation_hydration.py:1` | 当前 Agent 的引用展开使用搜索账本 |
| `app/modules/knowledge/retrieval/citations.py:20` | 独立 ChunkCitation；本轮搜索未发现 Agent 链路调用 |
| `frontend/lib/agent/types.ts:10` | 前端助手枚举和 knowledge_scope |
| `frontend/lib/agent/citations.ts:28` | 聊天引用通过已展开的 HTTP(S) URL 形成链接 |
| `frontend/components/knowledge/knowledge-bases-manager.tsx:556` | 管理页面已有命中片段及上下文详情入口 |

已有业务范围与评测边界见[评测草案](/semantic/entities/projects/darpa/benchmarking-eval/README.md)和[场景候选](s3://lifekernel/data/wiki/darpa/research-202610/benchmarking-eval/discovery-scenarios.json?versionId=cab524be-cb41-4a2d-9751-8a891fe74218)。
