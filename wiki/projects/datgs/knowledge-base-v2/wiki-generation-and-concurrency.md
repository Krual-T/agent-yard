---
type: Technical Note
title: DATGS Wiki 的生成链路、并发与冲突
description: 按108260f7源码核对上传、持久任务、索引、单资料生成、页面保护及14类使用边界
tags: [datgs, ai4ss, wiki, concurrency, knowledge-base]
status: draft
generated:
  by: agent:jarvis
sources:
  - id: backend-source
    resource: command://ssh/fayu-dev-tsk/datgs-backend/108260f7c9a35c08ae88c5df8ec02b43e97cb24b
    author: project:datgs-backend
    title: 2026年11月7日只读源码与现有测试核查
  - id: frontend-source
    resource: command://ssh/fayu-dev-tsk/datgs-frontend/d37e817401e6b3e46c82a35bf5caec3bac8766d9
    author: project:datgs-frontend
    title: 2026年11月7日只读编辑器、请求身份与轮询核查
  - id: generation-explanation-request
    resource: conversation://codex/01a1b17b-8d7a-7f33-81dd-50e15f4f0ec6
    author: human:tang-shaokun
    title: 11月6日跨日复盘中要求深入了解Wiki怎样生成
---

# DATGS Wiki 的生成链路、并发与冲突

2026年11月7日，按本人要求重新梳理上传至生成页面的全链路，并制作交互HTML。只读核对开发机当前部署源码与相关现有测试，未修改业务代码、业务数据或服务，未重跑业务测试或压测。项目现行部署与历史交付见[知识库v2](../knowledge-base-v2.md)。

下文后端路径前缀为 `app/modules/agent/applications/ai4ss/knowledge/`，前端路径前缀为 `src/`；行号对应上述提交。

## 上传至页面

1. **接收与保存原件。** 上传、成果收藏和笔记共用接收流程。先登记临时资源，再写对象存储或本地文件；最终在知识库锁内，一次事务接受资料、持久原件及计算证据绑定、审计和 `knowledge.document` pending。资料初态为 `unprocessed`。同一知识库、用户及 `ingest_request_id` 是接收幂等身份；相同接收内容返回原资料，内容变化返回409。新请求ID、另一用户或同名文件均允许新资料。依据：`material_service.py:87,131`、`resource_service.py:35`、`repositories/knowledge_repository.py:228`、`models/materials.py:136`。
2. **通知与领取。** 事务结束后通知Celery，通知最多等待2秒；失败保留数据库pending，Beat每60秒补扫。每个drain逐项串行、最多10项，多drain／worker可以并行。领取按知识库→pending→资料加锁，使用 `SKIP LOCKED`；长解析、ES和模型调用均在事务外。依据：`processing_service.py:60,486`、`repositories/task_repository.py:193`、仓库根 `app/core/celery/topology.py:112`。
3. **解析与提交分块。** 读取原件、说明和数据字典，复用附件解析器，保存完整解析Markdown和带定位的分块。领取解析任务时资料为 `processing`。提交前复查领取权和输入快照，再同事务替换分块、排入 `knowledge.wiki`、删除document pending，将资料置 `finalizing`。依据：`processing_service.py:246`、`repositories/task_repository.py:278`、`repositories/knowledge_repository.py:837–925`。
4. **索引后再生成。** Wiki后处理先加载分块、可选embedding、ES bulk、清旧revision、数据库索引ready，再调用模型。每次输入单份资料的全部分块、标题、说明与字典；必须生成summary，可选entity／concept，至多30页，采用JSON mode并校验结构及引用。索引失败时模型尚未调用。当前无长文分层或独立上下文预算。依据：`processing_service.py:355–419,423`。
5. **页面事务与完成事务。** 校验领取权、资料仍为 `finalizing` 和输入快照后提交页面、历史、来源绑定及双链；随后另一次事务将资料置 `completed` 并删除Wiki pending。两次事务之间存在恢复窗口；相同候选页面的重放已有幂等测试，重新调用模型可能产生不同结果。依据：`repositories/wiki_repository.py:1183`、`repositories/knowledge_repository.py:945`；现有 `tests/apps/ai4ss/integration/test_knowledge_pipeline.py:395`。
6. **阅读与研究回流。** 前端从Wiki API读取正文、版本、来源和链接；原件按页面／历史绑定及空间权限下载。研究对话通过显式收藏结果、文件、选段或委托Agent维护回流，普通对话不自动全部写入Wiki。

## 模型怎样决定页面

11月7日本人在复盘中要求进一步了解具体生成过程。本节再次只读核对开发机后端 `108260f7` 的提示词、生成函数与写回实现，补充模型和程序各自的职责；未执行模型请求或读取业务正文。

### 输入怎样准备

每次Wiki任务处理一份资料。原件已被解析为Markdown和带身份的分块；索引成功后，`_generate_wiki`按顺序读取该资料全部未删除分块，构造下列JSON证据：

| 输入字段 | 内容与来源 |
| --- | --- |
| `title` | 资料当前标题 |
| `description` | 本次任务输入快照中的资料说明 |
| `chunks` | 该资料的全部分块，每块包含`id`和`text` |
| `codebooks` | 关联的数据字典或说明文件，经解析得到的Markdown及资源身份 |

选用模型来自该知识库的`summary_model_id`配置。一次生成调用同时输入系统提示词、输出格式和整份证据JSON；这条调用没有加载既有Wiki正文或其他资料。分块用于定位与引用，生成请求会将它们共同交给模型，当前没有分层摘要或单独的上下文预算。此前太湖方案得到33个分块、10页的处理结果见[故障恢复记录](implementation-2026-11-06.md#蓝藻文档故障与es切换2026-11-06)；33是证据分块数，10是当次最终页面数，均不构成固定生成数量。

依据：`processing_service.py:355–389`、`repositories/chunk_repository.py:164–179`。

### 哪些选择交给模型

现行`prompts/wiki.md`只有五行正文：要求研究知识库编辑依据输入分块整理可引用页面，生成一篇`summary`；资料明确涉及可复用概念或实体时，可另生成`concept`或`entity`。每页提供简洁标题、稳定的中英文slug、Markdown正文、简短摘要和实际支持该页的`chunk_ids`，保留研究对象、口径、时间及适用条件。统计结论采用已提供的分析输出，只有文件描述时说明文件及用途。

因此页面的具体选题、标题、正文、slug和所引分块由模型在一次回复中提出。`summary`覆盖资料整体，`concept`围绕可复用概念，`entity`围绕具体对象；例如“蓝藻水华”作为概念、“太湖”作为实体可用于解释类型，此处仅为示意，未查询实际10页的标题和类型。当前生成请求没有逐页工具调用或跨资料综合步骤。

返回结构为`pages`数组，每项包含`slug`、`title`、`content`、`summary`、`page_type`和非空`chunk_ids`。结构允许1至30页，类型限定三种；代码要求至少存在一篇`summary`，按摘要优先排列后应用知识库`max_pages`配置。提示词要求一篇摘要，代码的硬校验为至少一篇。

依据：`prompts/wiki.md:1–5`、`processing_service.py:36–48,390–419`。

### 程序怎样接住结果

程序检查输出结构、摘要是否存在、引用身份是否都来自本次输入，以及slug是否合法、同批是否重复。对每个被引用分块，程序补入资料身份、分块身份、内容revision、分块全文和来源定位；页面另绑定原件等资料来源，随后通过数据库事务保存正文、历史与引用关系。现有校验覆盖结构和来源身份，事实表述、概念选取及覆盖质量仍需内容审阅与研究语料评测。

`slug`是同一知识库内页面的唯一标识。程序会将空格改成连字符并统一小写，再按slug查找现有页：新slug创建页面；相同slug且仍由管道维护时，按资料ID分别保存贡献，同一资料重跑替换自己的贡献，多份资料的贡献按ID排序拼接正文和摘要。跨资料的同义名称归并、实体消歧、矛盾辨别和综合改写仍需人或受托Agent维护。人工／Agent编辑过的页面及已有待处理来源变化问题的页面保留正文、版本，后台登记`out_of_date`并指明变化来源。

页面正文中写出的`[[slug]]`会被解析为出链，再计算反向链接；现行生成提示词未要求稳定产出此类链接，页面数量和网络连通程度需要分别观察。正文、页面属性和来源关系经API提供给前端阅读。

依据：`processing_service.py:400–419`、`wiki_rules.py:10–36`、`repositories/wiki_repository.py:327–343,1087–1149,1183–1276`。

## 各层并发保护

| 对象 | 当前机制与范围 |
| --- | --- |
| Wiki写入口 | 启用空间运行保护时，Redis检查活跃研究run及其他写入；占用返回 `RESEARCH_DOMAIN_BUSY/409`。当前Agent可携服务端核验的自身 `allowed_run_id`，随后仍检查页面版本；后台生成另用数据库claim与锁。依据：`wiki_service.py:27–65`、上级 `write_guard.py:15`、`run_guard.py:22`。 |
| 上传请求 | 知识库＋用户＋请求ID唯一；相同接收内容重放，同身份变内容409；文件名或文件字节不提供全局去重。 |
| 后台任务 | owner、dispatch_token、claimed_at、attempt；租约900秒，无心跳续约。提交复查领取权，旧结果与旧失败回报不能改变新任务。 |
| 输入变化 | 快照实际只有原件ID、说明、排序后的字典资源ID，不含标题、目录或配置版本。说明／字典／处理配置变化先令资料 `unprocessed`，阻止旧Wiki的状态门禁；新解析提交后换Wiki领取权。 |
| 同库提交 | 短事务取得知识库锁；生成提交还按ID锁全库现有页并重算链接。模型与解析可以并行，同库提交排队；本轮未测吞吐。 |
| 同slug自动页 | 以资料ID保存各自贡献，按资料ID排序直接拼接正文、摘要，标题和页类型取第一个贡献，汇集引用。一个活跃slug只有一篇页。 |
| 人工／Agent编辑 | 锁内检查 `expected_version`，不匹配返回 `wiki.version_conflict/409`；成功保留历史并增版本。恢复历史产生新版本。 |
| 受保护页 | `last_edit_source != pipeline`，或有 pending `out_of_date` 的页保留正文及版本，后台登记来源变化问题，提供变化资料身份；该分支不保存候选新正文或diff。 |
| 检索有效性 | ES文档ID包含chunk UUID和revision；返回候选前回数据库复核资料completed、未删、启用及chunk存在、启用、ready、revision一致。外部ES副作用独立于数据库事务。 |

关键依据：`repositories/task_repository.py:41,139–171`、`repositories/wiki_repository.py:496,1087–1141,1183–1264`、`repositories/chunk_repository.py:227–277`、`search_index.py:145`、`models/wiki.py:96`。输入变化后，旧Wiki仍持有效claim时的失败回报可能暂将资料标为 `failed`；新document pending仍保留，后续解析可继续（`repositories/task_repository.py:315–337`）。

业务重试由数据库pending实现：失败1至4次分别延后2、4、8、16秒，第5次进入死信。退避是最早可领取时间，实际执行还受补扫与worker空闲影响。Celery本身 `max_retries=0`、`acks_late=True`，整个drain的软／硬时限为840／900秒。依据：`repositories/task_repository.py:315–377`、`celery_tasks.py:24–34`。

## 使用中需要留意的边界

- **草稿冲突由用户合并。** 前端409后保留草稿、禁用保存；载入最新版本只展示新正文并更新基准版本，草稿原样。用户需先手工合并，直接重交旧草稿仍可能覆盖前一个人的修改。没有三方自动合并。依据：`components/ai4ss/KnowledgeWiki.tsx:125–153`。
- **跨资料语义需要审阅。** 同slug会拼接贡献，不同slug分别成页；当前无跨资料矛盾裁决、同名实体消歧或同义归并。`contradictory_facts`、`mixed_entities` 是可报告问题类型；管道自动创建的是来源变化类 `out_of_date`。依据：`repositories/wiki_repository.py:1106–1141`、`schemas.py:285–293`。
- **只改页面属性也会进入保护。** 修改标题、目录等页面属性也会把维护身份置user／agent；解决问题不会恢复pipeline身份。后续正文由人或受托Agent维护。依据：`repositories/wiki_repository.py:513–528,1087`。
- **停用分块后，检索移除，Wiki留待维护。** 停用增revision并排INDEX_TASK，检索马上过滤旧候选；已有Wiki正文和引用保留，当前没有自动Wiki问题。删除资料则使旧任务失效并令相关页登记 `out_of_date`，页面及历史绑定继续保留。依据：`repositories/chunk_repository.py:94–204,239–264`、`repositories/knowledge_repository.py:608–685`。
- **资料元数据使用后提交值。** 资料PATCH没有 `expected_version`，同字段后提交覆盖先提交；说明和字典改变还会重排处理。仅改资料标题不触发重生成，模型页可能沿用旧标题。更正原件会创建新资料并记录 `source_knowledge_id`，旧资料贡献仍需显式核对。依据：`repositories/knowledge_repository.py:508–604`、`material_service.py:131`。
- **长任务及外部副作用有恢复成本。** 失去租约后提交会拒绝，但模型或ES操作可能已经发生；ES残留旧候选由读取复核排除。长文一次输入全部分块可能超上下文。失败应查具体span及错误，修复依赖后重试，通常无需重新上传原件。
- **解析状态的前后端合同有缺口，待修。** 后端领取document后写 `processing`；前端活跃列表只有 `unprocessed/parsing/indexing/finalizing`，未包含该状态，文案也未映射。前端恰好读到它时，详情3秒轮询会停；列表和侧栏在没有其他认可活跃资料时也停。后台继续执行。手动刷新可重新查询。本轮仅静态核验，未业务复现。依据：`repositories/task_repository.py:278–279`、`components/ai4ss/KnowledgeMaterials.tsx:45,102–105,161`、`components/ai4ss/SpaceKnowledge.tsx:23–24`、`services/ai4ssKnowledgeService.ts:194–198`。

HTML包含完整链路、11个并发情景与14类使用冲突，位于会话目录 `/home/Shaokun.Tang/.codex/visualizations/2026/11/06/01a1b1d5-c83f-7b62-accd-2cf9977bb5ed/datgs-wiki-mechanism.html`。机制与边界以本页登记的源码快照为准，后续实现变化需重新核对。
