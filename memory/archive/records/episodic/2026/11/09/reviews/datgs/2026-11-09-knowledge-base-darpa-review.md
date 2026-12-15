---
type: Review
title: DATGS 知识库 v2 与 DARPA 的能力审阅（2026-11-09）
description: 保留DARPA能力比较与三项P2原审阅证据；11月9日三项已修复合入，通用能力差异继续保留
tags: [datgs, ai4ss, darpa, knowledge-base, review]
status: draft
generated:
  by: agent:jarvis
  at: 2026-11-09T22:48:02+08:00
sources:
  - id: parity-fixes-delivery-20261109
    resource: /archive/records/semantic/entities/projects/datgs/knowledge-base-v2/implementation-2026-11-06.md
    author: agent:jarvis
    title: 后续三项P2修复、验证和两仓PR普通合入记录
  - id: datgs-backend
    resource: command://ssh/fayu-dev-tsk/datgs-backend/02cdac4b743ff789997e4955012acc43ab7bed5e
    title: 读取最新远端develop的知识库、生成器、仓储、API和现有测试
    author: project:datgs-backend
  - id: datgs-frontend
    resource: command://ssh/fayu-dev-tsk/datgs-frontend/e078949f141c6e09748b07ee6d627d0e9e2292cd
    title: 读取最新远端develop的Wiki页面和服务调用
    author: project:datgs-frontend
  - id: darpa-backend
    resource: command://ssh/fayu-dev-tsk/darpa-backend/2c2317f8de51fdaba4fa0a47a47a90ed885dd4d6
    title: DARPA main的通用知识库与Wiki实现
    author: project:darpa-backend
  - id: development-runtime
    resource: command://ssh/fayu-dev-tsk/2026-11-09/datgs-knowledge-runtime
    title: 5006监听进程、启动时间、进程工作目录与当前Git版本的只读核查
    author: agent:jarvis
  - id: compatibility-method
    resource: https://google.aip.dev/180
    title: Google AIP-180的源码、协议与语义兼容区分
---

# DATGS 知识库 v2 与 DARPA 的能力审阅

2026年11月9日，按汤少坤要求，审阅上次开发的DATGS／AI4SS知识库v2是否完整保留DARPA知识库能力。判断为：**整体能力尚未完整一致，分层Wiki生成的主要算法已经迁入。** 本轮确认三项P2代码问题，并确认开发机共享实例仍使用迁入前版本。资料输入、解析配置和运维操作还存在通用能力差异，具体见下文。

以下原审阅为只读源码审阅，固定版本、行号与发现保留为历史证据。审阅阶段使用两端现有测试理解已保护的行为，没有执行应用测试、调用模型、修改业务数据、重启服务或实施修复。生成质量与真实研究语料的端到端效果继续需要实际运行验证。

后续按本人要求，三项P2已全部修复，通过后端PR1017与前端PR1393合入`develop`；实际回归、独立审阅、来源与合入提交统一见[三项修复交付](/archive/records/semantic/entities/projects/datgs/knowledge-base-v2/implementation-2026-11-06.md#11月9日三项p2修复与合入)。开发机5006此前已更新重启到包含PR1001的版本，三项修复合入后本轮未再更新共享5000/5006。下文通用能力差异仍保留。

## 审阅来源与方法

| 对象 | 固定提交 | 开发机仓库 |
| --- | --- | --- |
| DATGS后端最新远端develop | `02cdac4b743ff789997e4955012acc43ab7bed5e` | `/home/tsk/projects/datgs/datgs-backend` |
| DATGS前端最新远端develop | `e078949f141c6e09748b07ee6d627d0e9e2292cd` | `/home/tsk/projects/datgs/datgs-frontend` |
| DARPA后端main | `2c2317f8de51fdaba4fa0a47a47a90ed885dd4d6` | `/home/tsk/projects/darpa_fullstack/darpa_backend` |

DATGS两仓已抓取最新develop；DARPA main通过远端引用核对未变化。DATGS后端上述版本与已合入生成器的`1b52a9c1`之间，知识库目录没有修改。以下DATGS源码行号对应最新develop，通过`git show origin/develop:<路径>`读取；开发机后端主工作区的HEAD为旧版，不能用其当前文件代表已合入代码。

审阅按用户操作和可观察结果比较，同时核查配置、状态、引用与失败恢复。参考[Google AIP-180](https://google.aip.dev/180)对源码、协议和语义兼容的区分。本次任务是两个产品之间的能力比较；字段名称、鉴权和任务系统的必要适配分别判断。

## 原审阅确认的代码问题（已修复）

### P2：Wiki搜索缺少字段、相关度排序和归档过滤

**触发与影响：** 创建一篇标题和正文均未出现某个简称、但`aliases`保存该简称的页面，Agent通过`list_wiki_pages(query=简称)`无法找到该页。仅在`summary`或部分`slug`中出现的文字也无法命中。同一查询匹配多页时，DATGS按创建时间排序；归档页面也会进入查询结果，Agent仍可能取用过期知识。

DATGS通过页面列表承担查询功能，`query`条件仅检查`title`和`content`；查询条件中没有`status`过滤，排序为`created_at DESC, id`。DARPA独立Wiki搜索检查`title / aliases / slug / summary / content`，按字段匹配等级排序，并排除`archived`。

- DATGS：`app/modules/agent/applications/ai4ss/knowledge/repositories/wiki_repository.py:558`，条件与排序见`:571`、`:581`、`:594`。
- Agent入口：`app/modules/agent/applications/ai4ss/tools/knowledge_tools.py:55`，实际将`query`传到该列表。
- DARPA：`app/modules/knowledge/wiki/search/wiki_search_repository.py:24`，字段、等级、归档过滤与排序见`:25`、`:30`、`:42`、`:55`。

原审阅建议补回DARPA的Wiki查询行为，并给Agent接入；保留用于管理归档页的普通浏览能力。验证包含仅别名命中、仅摘要命中、标题命中优先和归档页面排除，后续实现与结果见交付记录。

### P2：超过10,000个有效分块时，生成成功仍无法提交Wiki

**触发与影响：** 一份资料含10,001个有效分块时，摘要页引用全部分块。写入阶段复用手工建页schema，`chunk_refs`最多10,000项，导致整批候选被拒绝。即使模型调用全部成功，本次Wiki操作仍失败；原输入不变时重试会再次遇到相同限制。

合法配置允许`chunk_tokens=1, overlap_percent=0`。按当前纯文本分块规则，10,001个连续中文字即可产生10,001块，约30KB，远低于默认文件大小上限；较长资料使用常规分块配置也可能达到该数量。此处为源码可确定的触发条件，本轮未发起这份资料的真实模型生成。

- DATGS摘要全量引用：`app/modules/agent/applications/ai4ss/knowledge/wiki_generation.py:197`，引用集合见`:204`。
- 写入复用手工schema：`app/modules/agent/applications/ai4ss/knowledge/repositories/wiki_repository.py:1203`。
- 引用数量上限：`app/modules/agent/applications/ai4ss/knowledge/schemas.py:228`。
- 合法分块配置：`app/modules/agent/applications/ai4ss/knowledge/processing_service.py:107`。
- 分块计算：`app/modules/agent/attachment_runtime/parse_gateway.py:26`、`:30`、`:139`。
- DARPA生成写入：`app/modules/knowledge/wiki/generation/wiki_pending_repository.py:243`、`:247`、`:260`，直接接收`WikiPageDraft`并检查引用归属，自动生成路径没有这项10,000条限制。

原审阅建议让自动生成结果的可提交规模与资料处理支持范围一致，同时保留引用身份和版本校验。后续已覆盖10,000与10,001个有效分块的实际生成提交边界，结果见交付记录。

### P2：Wiki链接只能打开已加载到浏览器的页面

**触发与影响：** Wiki页数超过一次加载数量，当前页面的双链指向后续分页中的页面。点击链接只在`loadedPages`中查找，页面存在时仍显示“该链接的页面尚未加载”，要求用户手动加载目录后重新操作。页面越多，正常阅读所需的额外操作越多。

后端已支持按`slug`定位页面，前端列表服务未暴露该参数，点击处理也没有请求服务器。该问题属于DATGS新增阅读界面的使用缺陷；DARPA当前没有同等Wiki阅读界面可作逐项比较。

- 前端：`src/components/ai4ss/KnowledgeWiki.tsx:262`，仅查已加载页面的逻辑见`:263`、`:264`。
- 前端服务：`src/services/ai4ssKnowledgeService.ts:137`。
- 可复用的后端入口：`app/modules/agent/applications/ai4ss/knowledge/router.py:380`、`:383`及`repositories/wiki_repository.py:576`。

原审阅建议在用户点击未加载的slug时通过现有接口定位并打开，以目标页面位于第二页及更后分页的场景验证；后续实现与回归见交付记录。

## 生成器与页面维护的对应情况

| 能力 | 源码核查结果 |
| --- | --- |
| 长文分段 | 已保留每段12,000字符、超长分块继续切分和分段引用 |
| 实体与概念提取 | 已保留候选结构、原文事实details、按slug归组 |
| 分层摘要 | 已保留逐段摘要、逐层合成和无法收敛时失败 |
| 逐条目撰写 | 已保留候选事实汇集后独立撰写 |
| 固定摘要页 | 已保留`knowledge/{资料ID}` |
| 页面上限 | `max_pages=0`不限；正数包含摘要页，与源算法对应 |
| 并发与模型 | map/reduce并发配置已保留；改用DATGS的`summary_model_id`及JSON mode，使用TaskGroup处理同组失败取消 |
| 配置改变后重新生成 | 已有配置更新、资料重新处理及Wiki生成任务接续入口 |
| 来源贡献、别名与版本 | 已有按资料汇集贡献、来源身份与分块版本验证、历史及恢复 |
| 人工与Agent页面保护 | DATGS保留正文并登记out_of_date问题；DARPA遇到同slug人工页使该次生成失败，属于行为差异 |
| 双链 | 两端从正文提取`[[slug]]`并维护入链；自动生成Prompt均未保证稳定输出连接网络 |
| 多资料综合 | 两端按slug汇集贡献；实体消歧、矛盾裁决、统一研究综合仍需另行处理 |

生成主体对应文件为两端的`wiki_generation.py`，分别位于DATGS知识库目录和DARPA的`app/modules/knowledge/wiki/generation/`。DATGS配置重新处理见`repositories/knowledge_repository.py:965`及`:910`，生成贡献写入和人工保护见`repositories/wiki_repository.py:1087`、`:1106`、`:1169`。

两端同一候选的details汇集后都直接送给模型，候选本身过长仍可能触及模型上下文限制。schema验证负责结构和引用身份；语义准确性需要原文审阅及真实语料评测。上述为共同限制。

## 其他通用能力与产品范围

本节记录功能范围差异。明确延期或产品专属能力按既有意向处理，未承诺与DARPA相同的行为不直接列为代码缺陷。

| 操作或配置 | 当前差异 |
| --- | --- |
| 网页URL作为资料输入 | DARPA普通document库支持URL接收、下载和排队处理；DATGS当前为上传、收藏与笔记入口 |
| 图片和VLM处理 | DATGS上传白名单没有图片或音频，PDF读取已有文字，扫描页记录警告；非空`image_processing_config`、`vlm_config`被拒绝。DARPA有图片与PDF OCR、image_ocr／image_caption分块，依赖对应解析器和模型可用 |
| 文档格式与音频 | DATGS没有承接DARPA AnyDoc支持的`.doc / .docm / .ppt / .pptm / .xlsm`。DARPA另有需要启用ASR的音频转录处理 |
| 取消资料处理 | DATGS有状态与重试；DARPA另有取消入口，提交分块时检查cancelled状态并拒绝继续发布 |
| 分块配置与预览 | DATGS接受`chunk_tokens / overlap_percent`；DARPA另有分块策略、分隔符、语言、父子分块、解析器选择和实际预览计算 |
| 分块历史管理 | 两端都支持调整启用状态，正文均为只读；DARPA另有修订历史、diff、回退和单块重建索引入口 |
| 检索策略 | 两端均有关键词及向量检索；DARPA支持每次请求选择keyword／dense／hybrid、多知识库、阈值、融合参数及rerank；DATGS请求接受query／knowledge_ids／collection／limit，模式随库配置决定，直接提交ES query／knn |
| 子配置部分更新 | DATGS用提交的字典整体替换原子配置，DARPA合并子字段。仅提交`overlap_percent`时，DATGS会丢失原`chunk_tokens`并采用解析默认值。DATGS是否承诺递归部分更新尚需按其接口定义判断 |
| Wiki删除、类型与状态筛选 | DARPA有页面删除及按类型、状态筛选；DATGS当前没有删页接口，也未提供相同列表筛选。主动删页政策此前已记录为待定 |
| 任务调度 | DATGS沿用自身Celery、持久pending与租约；DARPA现行使用Taskiq并有批次及库级并发控制。DATGS已记录按单份资料并发限制，不能将任务系统不同本身认定为缺陷 |
| 研究空间与知识回流 | DATGS增加空间权限、收藏会话与计算成果、原件分析和Wiki编辑器，适配AI4SS的研究过程 |
| CSV／XLSX专项流程 | 本人此前明确优先级不高，当前可由Agent读取原件分析 |
| DARPA专属材料、FAQ与外部服务 | 项目／公告关系、交付包、FAQ和外部RAG属于各自产品范围，迁用需求需单独定义 |

表中通用资料处理与检索差异的对应源码如下。DATGS知识库路径前缀为`app/modules/agent/applications/ai4ss/knowledge/`，DARPA为`app/modules/knowledge/`。

| 差异 | DATGS依据 | DARPA依据 |
| --- | --- | --- |
| URL接收 | `schemas.py:21`及`router.py`的上传、收藏、笔记入口 | `management/service.py:504`、`documents/processing_service.py:146` |
| 图片／扫描件 | `material_service.py:24`、`processing_service.py:121`；附件模块`app/modules/agent/attachment_runtime/providers/pdf_local.py:39` | `management/knowledgebase_config.py:17`、`documents/multimodal.py:214` |
| 更多格式／ASR | `material_service.py:24` | `documents/parsing/parsers.py:654`、`documents/processing_service.py:380` |
| 取消 | `router.py:310`起为状态与重试入口，完整路由没有取消 | `router.py:468`、`management/repository.py:688`、`:929` |
| 分块配置／预览 | `processing_service.py:107` | `management/schemas.py:119`、`management/service.py:283` |
| 分块历史 | `router.py:247`为列表、`:271`为启停 | `documents/chunks/chunk_router.py:48`起；正文只读见`chunk_schemas.py:16` |
| 检索控制 | `schemas.py:118`、`search_index.py:190` | `retrieval/search_service.py:30`、`:81`、`:224` |
| 子配置更新 | `repositories/knowledge_repository.py:992` | `management/repository.py:245` |

后台恢复主链两端均已具备。DATGS每60秒扫描pending，支持过期claim接管、失败退避及五次失败进入dead letter，依据为`app/core/celery/topology.py:112`、`repositories/task_repository.py:184`及`:351`。DARPA对应持久恢复见`management/configuration/configuration_pending_service.py:33`。禁用分块后自动撤回既有Wiki内容、配置重处理后保留分块禁用状态这两项，两端均存在限制。

## 开发机运行版本（审阅时快照）

开发机`fayu-dev-tsk`的5006由Gunicorn进程`2642504`及四个worker提供服务，均于北京时间2026年11月6日22:38:06启动。worker的cwd为`/home/tsk/projects/datgs/datgs-backend`，该目录HEAD为`108260f7c9a35c08ae88c5df8ec02b43e97cb24b`，当前生成代码仍为单调用实现。已核对的Celery进程`2642621`、`2642641`同样使用该目录，于11月6日22:38:08启动。

审阅时开发机共享5006尚未使用已通过PR1001合入的分层生成版本。此项与[11月8日测试机部署流水线恢复成功](/archive/records/semantic/entities/projects/datgs/knowledge-base-v2/implementation-2026-11-06.md#11月8日部署流水线恢复)分别记录；审阅阶段没有连接测试机核查其进程、源码或业务流程，也未修改两边运行状态。随后按本人要求，开发机5006已更新重启，最新运行与验证结果见[11月9日开发机更新](/archive/records/semantic/entities/projects/datgs/knowledge-base-v2/implementation-2026-11-06.md#11月9日开发机5006更新)。

## 后续处理依据

已确认的搜索、生成引用上限和页面链接问题均已修复合入，代码与验证记录见页首链接；本轮未执行这三项修复的共享服务更新。其他通用能力按上表逐项决定是否纳入完整迁用范围。后续使用同一批真实资料比较两端的处理结果、可检索内容、引用完整性与失败恢复，保留AI4SS新增的空间及研究来源语义。

前次交付和既有需求仍以[知识库v2入口](/semantic/entities/projects/datgs/knowledge-base-v2.md)及[生成链路说明](/semantic/entities/projects/datgs/knowledge-base-v2/wiki-generation-and-concurrency.md)为准。本报告新增本次审阅结论，不代表业务人工验收。
