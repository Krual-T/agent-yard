---
type: Research Report
title: AI4SS 新页面模块与 API 清单
description: 2026-10-27 按新页面需求核对研究领域、项目、任务、资源、执行历史、文件及成果接口，区分现成 API、扩展基础与结构化状态缺口
tags: [ai4ss, datgs, api, frontend]
status: draft
generated:
  by: agent:jarvis
  at: "2026-12-15T20:25:38+08:00"
sources:
  - resource: conversation://codex/01a17b42-b401-7250-91d5-d4c46cc775ec
    author: human:tang-shaokun
    title: 新页面按模块与 API 开展；旧页面适配退出当前范围
  - resource: conversation://codex/01a17b47-d51c-70e2-b6f0-ef0daaf86e16
    title: 2026-10-27 新页面后端源码盘点；主控从授权宿主的本对话最终回复取回
  - resource: https://lawftech.feishu.cn/docx/QswJdzZxdoGiwyxd3OYcCjbPnJb
    title: AI4SS 任务交互与字段设计，主控读取 revision 1745
  - resource: /semantic/entities/projects/datgs/ai4ss-development-plan.md
    title: 当前开发范围、目录命名与后续讨论安排
---

# AI4SS 新页面模块与 API 清单

本页由现状工作对话完成源码调查，主控整理并核对需求来源。源码路径均位于 Fayu 开发机，结论对应下面标注的固定提交。各模块是否全部进入首批页面，等待界面讨论；工具接入与架构优先级以[开发计划](/semantic/entities/projects/datgs/ai4ss-development-plan.md)为准。

已按全新 AI4SS 页面范围完成源码盘点。**现有后端已经具备研究领域、项目、任务线程、通用执行与历史、资源选择、附件和项目共享文件能力；文档中的候选方案、批量执行、文稿编辑、审验问题清单、领域 Todo/里程碑等，尚未形成对应的完整业务状态与独立 API。**

需求依据采用主控已核对的[任务交互与字段文档](https://lawftech.feishu.cn/docx/QswJdzZxdoGiwyxd3OYcCjbPnJb)，revision **1745**，以及转交的群记录。以下不推演具体页面交互或未来接口。

源码基线固定为后端 `origin/develop` 的 **`17ecc5e66716cd468dabeeea8f411d7410626dd5`**。下文“可直接调用”表示该提交已实现并注册接口，运行环境验收情况在末尾单列。路径为 FastAPI 实际注册路径，部署代理可能另加 `/api`。

为缩短表格，使用以下可完整展开的路径记号：

```text
D = /research-domains/{domain_id}
P = D/projects/{research_project_id}
T = /agent-sessions/threads/{thread_id}
U = T/turns/{turn_id}
V = U/revisions/{revision}
H = /agent-sessions/upload-sessions/{upload_session_id}
```

**领域、项目和任务管理接口可以直接调用。** Research 成功响应使用 `{code,status,msg,data}`；下表响应列描述 `data`，创建接口的 HTTP 状态为 `201`。

| Method / Path | 关键请求 | 关键响应及约束 |
|---|---|---|
| `GET /research-project-types` | 无 | `[{project_type_key,version,name}]`；当前启用 `general_research`、`academic_paper`，均为 v1 |
| `POST /research-domains` | `domain_name`、`description?`、`resources?` | Domain |
| `GET /research-domains` | `page=1`、`page_size=20`，最大 100；`query?` | `{items,total,page,page_size}` |
| `GET D` | 无 | Domain |
| `PATCH D` | `revision`；`domain_name?`、`description?`，至少修改一项 | 更新后的 Domain；检查版本 |
| `PUT D/resources` | `revision`、`base_resource_version`、`resources` | 更新后的 Domain；检查资源权限及版本 |
| `DELETE D` | 无 | `{domain_id}`；软删除后隐藏其项目和任务 |
| `POST D/projects` | `project_type_key`、`title`、`objective?`、`expected_outputs?` | Project |
| `GET D/projects` | `page=1`、`page_size=20`，最大 100；`include_archived=false` | `{items,total,page,page_size}` |
| `GET P` | 无 | Project |
| `PATCH P` | `version`；可改 `title/objective/expected_outputs/status/progress_summary/blocked_reason` | 更新后的 Project |
| `POST P/archive` | `{version}` | 更新后的 Project；保留历史，归档后不能新建任务或启动运行 |
| `POST P/tasks` | `name?`、`task_type_key="free_chat"`、`resource_subset?` | Task；助手由后端按项目类型与任务类型决定 |
| `GET P/tasks` | `page=1`、`page_size=20`，最大 100 | `{items,total,page,page_size}`；只列顶层任务 |
| `GET P/tasks/{thread_id}` | 无 | Task |
| `PATCH P/tasks/{thread_id}/resources` | `{resource_subset}` | Task；资源冻结后拒绝修改 |
| `DELETE P/tasks/{thread_id}` | 无 | `{thread_id}`；软删除任务及其嵌套子线程 |

关键对象字段如下，三类对象均返回创建和更新时间：

| 对象 | 已公开的主要字段 |
|---|---|
| Domain | `id,owner_user_id,domain_name,description,resource_scope,resource_version,revision` |
| Project | `id,domain_id,project_type_key,project_type_version,title,objective,expected_outputs,status,progress_summary,blocked_reason,version,archived_at` |
| Task | `id,domain_id,research_project_id,task_type_key,task_type_version,assistant_id,user_id,name,config,resource_frozen_at` |

`resources/resource_subset` 的结构为 `{kb_ids:[],qt_ids:[],use_search:false}`。这里的 `qt_ids` 是量化库 ID。项目状态已有独立字段：`not_started/in_progress/completed/blocked/cancelled`；Task 响应没有与其对应的业务进度字段，执行状态通过会话接口读取。

目前没有任务类型查询接口，也没有项目删除、取消归档接口。`blue_book/decision_report` 虽在枚举中，尚未进入启用目录。

源码：[Research 路由](/home/tsk/projects/datgs/datgs-backend/app/modules/agent/applications/ai4ss/router.py)、[请求与响应模型](/home/tsk/projects/datgs/datgs-backend/app/modules/agent/applications/ai4ss/schemas.py)、[类型目录](/home/tsk/projects/datgs/datgs-backend/app/modules/agent/applications/ai4ss/type_catalog.py)。

**研究任务本身就是会话线程，执行与历史复用 `/agent-sessions`。** AI4SS 应先通过 Research 接口创建任务，再向已有 `thread_id` 发起 Turn；通用 Turn 创建入口禁止绕过 Research 直接创建研究线程。

| Method / Path | 关键请求 | 关键响应 |
|---|---|---|
| `GET /agent-sessions/threads` | `page_number=1,page_size=20`，最大 100；`query?,assistant_id[]?,assistant_group?,domain_id?,folder_id?` | 裸对象 `{total,threads}`；条目含 `thread_id,name,config,domain_id,state,turn_id,revision` 等。没有 `research_project_id` 筛选参数 |
| `PATCH T` | `name?,config?,folder_id?`；可选 query `assistant_id` | BaseResponse；任务改名可使用 `name` |
| `DELETE T` | 可选 query `assistant_id` | BaseResponse；活跃计算先中断。研究任务删除应使用前表 Research 入口 |
| `POST /agent-sessions/turns` | `thread_id,content,msg_id:UUID`；`attachment_ids?,upload_session_id?,config?` | HTTP 202，裸对象 `{thread_id,turn_id,revision,state:"pending"}` |
| `POST U/resend` | `content,msg_id,expected_revision`；附件相关字段可选 | HTTP 202，同 Turn 接收响应 |
| `POST U/resume` | 必填 `cell_id`；`response` 与 `questions` 二选一 | HTTP 202，同 Turn 接收响应 |
| `POST V/pause` | 无请求体 | `{thread_id,turn_id,revision,state:"pausing"或"paused"}` |
| `POST U/continue` | 无请求体 | HTTP 202，同 Turn 接收响应 |
| `POST V/cancel` | 无请求体 | HTTP 202，`state:"cancelling"` |
| `GET V/events` | `cursor?`、`type=current或all`；支持 `Last-Event-ID` | SSE |
| `GET T/turns` | 不透明 `cursor?`；`limit=3`，范围 1–10 | `{thread:{thread_id,config},turns,next_cursor,has_more}` |
| `GET T/execution-tree` | 无 | `{root,invocations}`；包含子智能体线程及其 Turn 历史，无分页 |
| `GET T/status` | 无 | `{name,state,turn_id,revision}` |

事件和历史需要按以下现有合同接入：

- SSE 仅有 `cell_state`、`cell_delta`、`stream_end` 三类事件，共同携带 `thread_id/turn_id/revision`。`cell_state` 的 `kind` 为 `message` 或 `tool_execution`；工具 payload 包含 `tool_name,input,output,child_thread_id,attempts`。
- SSE 的 `id` 是续传游标；query `cursor` 优先于 `Last-Event-ID`。`type=all` 包含后代线程事件，**不表示读取全部历史或全部 revision**。
- 订阅从当前执行段起点或更晚的游标之后开始；实时段过期返回 `410 stream_expired`，历史应从 `/turns` 或 `/execution-tree` 恢复。
- `/turns` 读取各 Turn 当前 revision。分页先取最近回合，单页按回合序号正序排列，`next_cursor` 用于继续读取更早回合；Cell 按 `position` 排列。
- 线程状态为 `idle/pending/running/pausing/paused/waiting_for_input/completed/failed/cancelled`。这些是执行状态，不能直接等同于候选方案采纳、文稿审验通过等业务状态。
- `resume.questions` 已支持结构化澄清回答：问题含 `question,header,options,multi_select`，选项含 `label,description,selected`。这可支撑助手提问与回答，但没有独立的审验问题清单模型。

辅助能力也已注册：文件夹使用 `GET/POST /agent-sessions/folders`、`PATCH/DELETE /agent-sessions/folders/{folder_id}`；消息文档导出使用 `GET /agent-sessions/chat/{thread_id}/messages/{message_id}/download/doc`，支持 `output_format=docx/pdf/html/rtf/odt`。`GET /agent-sessions/suggest_query` 虽已实现，当前返回的 `suggestions` 固定为空数组。

源码：[会话 API](/home/tsk/projects/datgs/datgs-backend/app/modules/agent/sessions/agent_session_api.py)、[会话模型](/home/tsk/projects/datgs/datgs-backend/app/modules/agent/sessions/agent_session_schemas.py)、[公开事件](/home/tsk/projects/datgs/datgs-backend/app/modules/agent/harness/public_projection/events.py)、[回放与游标逻辑](/home/tsk/projects/datgs/datgs-backend/app/modules/agent/sessions/public_event_dispatcher.py)。

**资源选择和基础检索已有通用接口。** 下面列出与 AI4SS 直接相关的查询入口；知识库与量化库的通用管理功能仍属于各自模块。

| Method / Path | 关键请求 | 关键响应 |
|---|---|---|
| `GET /algorag/list_kbs` | `query?,page_number=1,page_size=10` | BaseResponse；`data` 透传上游，代码读取 `kbs/total`，本层未固定每项响应模型 |
| `GET /algorag/get_kb` | query `kb_id` | BaseResponse；`data` 透传知识库详情 |
| `GET /algorag/kbs/{kb_id}/docs` | `keywords?,page=1,page_size=15,orderby="update_time",desc=true,run_status?,types?` | BaseResponse；`data` 透传文档列表 |
| `POST /algorag/multikb_retrieval` | JSON `question`；可选 `kb_ids,doc_ids,page=1,size=10,similarity_threshold,vector_similarity_weight,use_kg,top_k,rerank_id,keyword,highlight,group_by_kb` | BaseResponse；`data` 为上游检索结果，本层未声明固定结果项模型 |
| `GET /algorag/kbs/{kb_id}/get_knowledge_graph` | `graph_kind?` | BaseResponse；`data` 透传知识图谱 |
| `GET /qt/list_qts` | `query?,page_number=1,page_size=10` | `{total_num,total_file_num,qts}`；条目含 `id,name,desc,file_count,conv_count` 等 |
| `GET /qt/get_qt` | query `qt_id` | `{qt_id,name,desc}` |
| `GET /qt/v2/list_files` | `qt_id,query?,page_number=1,page_size=10` | `{total_num,files}`；文件含 `id,qt_id,file_name,file_ext,data_size,description` 等 |
| `GET /qt/v2/file/get_metadata` | `qt_id,file_id` | 文件描述、`column_count,columns`，以及描述生成状态等 |

这些接口可以提供资源目录、检索结果和库级图谱；研究领域的结构化检索方案、已保存结果集、知识网络业务对象，尚未由这些通用接口直接表达。

源码：[知识库查询](/home/tsk/projects/datgs/datgs-backend/app/modules/knowledge/kb_api.py)、[文档查询](/home/tsk/projects/datgs/datgs-backend/app/modules/knowledge/kb_doc_api.py)、[检索](/home/tsk/projects/datgs/datgs-backend/app/modules/knowledge/chunk_api.py)、[量化库](/home/tsk/projects/datgs/datgs-backend/app/modules/qt/qt_api.py)、[量化文件](/home/tsk/projects/datgs/datgs-backend/app/modules/qt/qt_file_api.py)。这些路径在固定提交的 [app/router.py](/home/tsk/projects/datgs/datgs-backend/app/router.py) 注册。

**附件、文件读取和成果下载已有接口，同一研究项目下的任务共享文件空间。**

| Method / Path | 关键请求 | 关键响应 |
|---|---|---|
| `POST /agent-sessions/upload-sessions` | `{assistant_id?}` | `{upload_session_id,assistant_id,status,expires_at}` |
| `POST H/attachments` | multipart `files[]`，兼容 `file` | 单文件返回附件对象；多文件返回 `{upload_session_id,attachments,total}` |
| `GET H/attachments` | 无分页 | `{upload_session_id,status,bound_thread_id,attachments,total}` |
| `GET H/attachments/{attachment_id}/download` | 无 | 原文件 |
| `POST T/attachments` | 同上传会话的附件上传接口，使用 multipart | 单文件返回附件对象；多文件返回 `{thread_id,attachments,total}` |
| `GET T/attachments` | 无分页 | `{thread_id,attachments,total}` |
| `GET T/attachments/{attachment_id}` | 无 | 附件对象，可轮询解析状态 |
| `POST T/attachments/{attachment_id}/reparse` | 无请求体 | 重新解析后的附件对象 |
| `GET T/attachments/{attachment_id}/download` | `original_only=false` | AI4SS 原附件下载 |
| `GET T/workspace/tree` | 无分页 | `{thread_id,session_ids,root,total_dirs,total_files}` |
| `GET T/workspace/files/{file_id}` | 字节 `offset=0,limit=49152`，limit 最大 524288 | 文件内容、`encoding,is_binary,truncated,next_offset,etag,download_url` 等 |
| `GET T/workspace/files/{file_id}/download` | `output_format?`，兼容 `format?`；`filename?,toc?,include_footnotes=true` | Markdown 可导出 `md/docx/word/pdf`；其他类型下载原文件 |
| `GET T/workspace/files/{file_id}/presentation-preview` | 无 | PPT/PPTX 转 PDF 预览 |
| `GET T/workspace/download` | `format?=md/docx/word`；`include_footnotes=true` | 文件空间 ZIP |

附件对象包含身份、名称、MIME、大小、校验值、解析状态、阶段、进度、页数/章节数、告警和错误等。解析状态为 `queued/parsing/available/partial/failed`。草稿附件通过发起 Turn 时的 `upload_session_id + attachment_ids` 绑定，没有单独的 HTTP 绑定接口。

2026-10-28 更正上传额度：`GET /agent-sessions/upload-limits` 返回当前部署的有效限制，应以该接口为准。固定基线 `d229f33e` 的 `EnvironmentInput` 默认每次 10 个文件、单文件 20 MiB、空间附件总数 10 个及总量 200 MiB，经 `_build_upload_settings` 装配，可由部署配置覆盖。此前记录的每次 3 个、单文件 10 MiB 和总量 150 MiB 来自内部 `UploadSettings` 类型默认值，未反映实际配置装配链。研究任务按项目共享空间，附件数量与体积额度由 `AttachmentService.validate_batch(sandbox_id=...)` 在该空间内校验；这里统计附件，不包含 Agent 生成的所有工作区文件。

同空间同名且内容相同的附件在创建时复用已有记录；新增附件通过既有文件名分配器保存。当前迁入建议保留这些上传规则，先接入按需文件读取与无需 OSS 的交付；未读取部署环境变量或调用线上额度接口。

文件树节点已有 `id,name,path,raw_path,type,parent_id`，文件还带大小、修改时间和 MIME；二进制内容用 Base64，文本用 UTF-8。部分文本、文档及图片预览会完整读取，不能假定所有类型都严格按 `limit` 截断。

成果发布另有 **Agent 工具** `publish_artifact`，可输出 `url/source_path/display_name/artifact_type`，并在有发布 URL 时登记交付物；目前没有对应的 AI4SS 成果清单、业务状态或管理 HTTP API。文件读取接口也没有用户直接编辑保存、重命名、删除或版本管理入口。

源码：[上传 API](/home/tsk/projects/datgs/datgs-backend/app/modules/agent/sessions/upload_api.py)、[文件 API](/home/tsk/projects/datgs/datgs-backend/app/modules/agent/sessions/workspace/api.py)、[文件响应实现](/home/tsk/projects/datgs/datgs-backend/app/modules/agent/sessions/workspace/service.py)、[成果发布工具](/home/tsk/projects/datgs/datgs-backend/app/modules/agent/harness/tools/registrants/publish_artifact.py)。

**与 revision 1745 的对照，应按“已有业务标识、可复用基础、未实现的独立状态”区分。**

| 文档方向 | 已有后端事实 | 当前独立结构化状态缺口 |
|---|---|---|
| 研究决策型：思路规划、文献综述、研究设计 | 已有 `topic_planning/literature_review/research_design` 任务类型；共用学术助手、检索工具、结构化澄清与会话历史 | 候选方案及其选择/确认状态、领域检索方案和已保存结果集尚无独立模型/API；基础需扩展 |
| 执行型：知识加工、实证分析 | 已有 `knowledge_processing/empirical_analysis` 任务类型；可用文件、代码执行、子智能体与执行树 | 面向页面的批量作业、批次条目状态和汇总结果尚无独立 API；不能将工具调用状态直接当作批处理业务状态 |
| 成果型：撰写、审验、润色 | 已有 `research_writing/outcome_review/editing_polish` 任务类型；助手具备写入、编辑、审阅与发布文件工具 | 用户文稿编辑保存与版本状态、结构化审验问题及处理状态尚无 AI4SS 独立 API |
| 领域 Todo / 里程碑 | 项目已有状态和进展摘要；Agent 的 `update_task_board` 已有 `{content,status}` 结构化输出，状态为 `pending/in_progress/completed` | 任务板属于助手运行上下文；领域级 Todo、里程碑及用户维护接口尚未实现 |
| 知识网络 | 已有库级知识图谱查询和知识检索基础 | 研究领域知识网络的节点、关系及维护状态尚无独立 API |
| 成果管理 | 已有成果文件、下载导出、Agent 发布及登记基础 | 可独立查询和管理的 AI4SS 成果业务对象尚未公开为 HTTP 合同 |

上述任务类型在学术论文项目中可创建，均路由到 `ai4ss_academic`；通用研究项目当前只支持 `free_chat`。任务分类标识已经持久化，但分类本身没有带来各类页面专属的请求与响应模型。源码见[任务路由目录](/home/tsk/projects/datgs/datgs-backend/app/modules/agent/applications/ai4ss/type_catalog.py)、[学术助手能力声明](/home/tsk/projects/datgs/datgs-backend/app/modules/agent/applications/ai4ss/assistants/main/academic/definition.py)、[内部任务板工具](/home/tsk/projects/datgs/datgs-backend/app/modules/agent/harness/tools/registrants/task_board_tools.py)。

鉴权、响应和目录还有几项需要保留在接入合同中：

- **鉴权**：上述入口使用 Bearer Token。研究数据按领域所有者及用户上下级范围校验；资源写入和运行有效范围按领域所有者的知识库/量化库权限校验。上传草稿只允许其创建用户访问。Research 路由没有额外显式检查 `PROJECT_RESEARCH` 操作权限。
- **响应差异**：Research 使用 BaseResponse 包装，核心执行/状态/历史使用裸对象。Research 领域错误为实际 HTTP 错误及 `{error:{code,details}}`；会话领域错误通常含 `message`。线程 `PATCH/DELETE` 及部分通用资源接口可能以 HTTP 200 返回业务失败，仍需检查 `code/status`。
- **版本与忙碌状态**：领域 `revision`、资源 `resource_version`、项目 `version` 各自独立。研究写操作与运行存在领域级互斥，可能返回 `409 RESEARCH_DOMAIN_BUSY`；资源冻结返回 `THREAD_RESOURCE_FROZEN`。
- **现有合同一致性问题**：Research 资源修改入口检查冻结状态，Research 删除入口递归处理子线程；通用线程 `PATCH config` 和 `DELETE` 没有经过相同逻辑。该差异已由源码确认，尚未运行复现。新页面应通过 Research 入口修改任务资源和删除任务。依据为[通用线程修改](/home/tsk/projects/datgs/datgs-backend/app/modules/agent/sessions/repositories/agent_session_repository.py:441)与[研究任务修改/删除](/home/tsk/projects/datgs/datgs-backend/app/modules/agent/applications/ai4ss/repositories/research_repository.py:432)。
- **目录名称与路径**：当前通用 Sandbox 源码将 `uploads/workspace/outputs` 展示为“上传文件 / 工作区 / 成果”，`raw_path` 和沙箱协议目录仍使用英文名称。依据为[名称映射](/home/tsk/projects/datgs/datgs-backend/app/modules/agent/sandbox/business_naming.py:37)和[固定目录常量](/home/tsk/projects/datgs/datgs-backend/app/modules/agent/harness/constants.py:6)。AI4SS 的具体中文名称与路径改动范围仍待确认，产品资料及来源纠正见[开发计划](/semantic/entities/projects/datgs/ai4ss/scope-2026-10-27.md#新页面资料与目录中文名)。

任务类型发现、按项目聚合执行状态、领域概览以及专门按领域所有者筛选资源的便利接口，目前没有直接提供。它们是否需要扩展，留待具体界面资料确认，不在本轮列为必做页面需求。

本轮验证范围为固定提交的只读源码核对，未运行测试或发起业务写调用。仓库已有权限、版本冲突、资源冻结、归档、子线程删除和同项目文件共享等 [API 测试用例](/home/tsk/projects/datgs/datgs-backend/tests/api/test_research.py)，后续按实际接入范围执行。此前 4006 的 OpenAPI 可见研究接口；运行提交 SHA、真实研究执行、SSE 恢复与共享文件链路仍待个人环境验收。

文件链接对应 Fayu 的现有检出，以上合同均按固定提交读取。
