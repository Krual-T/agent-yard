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
