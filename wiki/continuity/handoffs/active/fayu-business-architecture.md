---
type: Continuity Handoff
title: Fayu 业务与系统架构整理
description: 恢复 Fayu 架构文档、新写作与 AI4SS 及审验的 Harness 定位、已核实模块和后续补充范围
tags: [continuity, fayu, datgs, darpa, architecture]
status: stable
generated:
  by: lifekernel-continuity/1
  at: 2026-09-26T21:49:04+08:00
sources:
  - id: architecture-user-direction
    resource: conversation://lifekernel/2026-09-26-fayu-business-architecture
    author: human:tang-shaokun
  - id: architecture-document
    resource: https://lawftech.feishu.cn/docx/B90UdenHqoz5drxogNgc9NYonTf
    author: human:tang-shaokun
---

# Fayu 业务与系统架构整理

## 用户确认的方向

2026-09-26，汤少坤确认 Agent Harness 支撑**新写作、AI4SS、审验**三类业务能力，并要求整理已有架构图，结合仓库逐步补齐遗漏模块。这是业务定位；生产启用范围、迁移和流量状态需要另行核实。随后确定用一张大画板呈现整体，系统模块与 Agent 内部关系在同一画板分区展开，逐步完善细节。

2026-09-27，汤少坤补充：商务合规检查、AutoWrite、既有问答都依赖 AlgoFlow；报告、工具箱、既有问答与会话标记为弃用。弃用范围对应 `server/report/`、`server/toolbox/`、`server/chat/` 与 `server/conversation/` 业务模块，不外推到新写作正文、Harness 工具调用能力或 Agent Sessions。弃用标记保留既有问答对 AlgoFlow 的依赖关系，不表示代码已经删除或生产已停用。

同日，汤少坤说明会话附件的解析应依赖 RAGService；存储属于 Sandbox，与广义 Workspace 同级。广义 Workspace 是用户在 Sandbox 中可见的文件范围，包含 `outputs/`、`sqldata/`、`uploads/`、`workspace/`；最后一个目录是 Agent 命令执行区。根据这轮讨论，图中将会话附件与 Sandbox 放在 Harness 内，并将存储接口、文件空间与执行环境放在 Sandbox 内。图上采用“会话文件空间”称呼广义 Workspace，以“命令工作目录（workspace/）”称呼执行区；这是本图的消歧用语，尚不表示代码 API 已改名。能力归属不等于代码目录或部署边界。

随后，汤少坤要求直接放大 Harness 主体，不再分成独立的运行展开图与 Sandbox/会话资源展开图。主画板据此改成 DATGS 内一个完整的大 Harness 框，内部嵌套执行流程、会话附件与 Sandbox。之后按其反馈压缩过大的方框、统一卡片文字居中、删减重复说明；知识库放到 DATGS 右侧、量化库放左侧，缩短知识库到 RAGService 的连线。

同日，汤少坤进一步提出将 Harness 分成 Agent Session 与 Agent Runtime，明确两者调用关系，并纠正 Sandbox 不应属于 Session。经讨论确认，Sandbox 在 Harness 内作为与 Session、Runtime 并列的能力区域：上排 Runtime 放能力装配、Orchestrator、Projector 和工具调用，Session 放 API/Service、RunCoordinator、持久化与事件分发、会话附件；下排 Sandbox 放会话文件空间、存储接口、执行与隔离。Session 关联 Sandbox、校验权限并提供文件访问 API；Runtime 通过工具读写文件、执行命令。会话关联不等于模块包含；此处独立表示职责边界，不表示独立部署服务。

## 当前文档与证据

工作文档为[《Fayu 业务与系统架构》](https://lawftech.feishu.cn/docx/B90UdenHqoz5drxogNgc9NYonTf)。2026-09-26 已在文档顶部发布[全景主画板](https://lawftech.feishu.cn/docx/B90UdenHqoz5drxogNgc9NYonTf?blockId=doxcnzJSgn5jmpHBgFRL6ydVQHf)，2026-09-27 精简为 3600 × 2440。左侧 DATGS 内直接展示完整 Harness：上排 Agent Runtime 在左、Agent Session 在右，二者之间标明启动/恢复与公开事件；下排为独立的 Sandbox，Runtime 和 Session 分别以文件读写/命令执行、关联/授权/文件访问两条连线接入。画板右侧放 DARPA 及外部依赖和数据资源。原来两个独立展开区的内容已经合并到 Harness 主框内。卡片统一居中，图内只保留模块名、关键职责与关系，详细术语与边界说明保留在正文。画板支持原生节点编辑与放大阅读，后续继续补充同一张图。

本次在相同 DATGS 源码提交复核：`agent_session_run_coordinator.py::_run_segment` 创建 Runtime、调用 `astream_events` / `astream_continue` / `astream_resume`，驱动 `Projector.handle` 后分发公开事件；Projector 的代码属于 `agent_runtime/public_projection/`。`public_event_dispatcher.py::StoreSink` 先持久化公开 Cell/Turn 状态到 PostgreSQL，Redis 承担实时流；图中已修正原来只写 Redis 的简略表达。前端不再画成 Harness 内部组件，由 Session API 的 HTTP/SSE 合同表示外部访问。

文档下方保留原始手绘图、系统关系图和 Harness 运行关系图，以及 DATGS 14 组和 DARPA 12 组模块表、知识与解析边界、后续补充顺序及源码证据。

全景主画板根据 2026-09-27 的补充修正三类 AlgoFlow 业务依赖，以及报告、工具箱、既有问答与会话的弃用标记。DARPA Knowledge 后台任务嵌入知识平台框内，表达其内部异步处理职责；Celery、Redis 仍列为运行资源。对应正文模块说明同步维护。

服务与数据资源区采用三列两排：上排依次为 RAGService、文档解析后端、AlgoFlow；下排为 RAGService、DARPA、DATGS 各自的数据资源。RAGService 到解析后端用短横线连接，DARPA 的解析调用从上方接入，避免在卡片之间长距离绕线。

独立审阅在现状模块地图范围内通过。原有文档的标题、7 个章节、6 张表格与 3 张画板（含原图）已经回读验证；本轮主画板新增到文档首部，回读确认位置正确。本地布局检查通过，无文字溢出、节点重叠或文字遮挡；飞书预览用于核对实际显示。未核验生产运行状态或前端入口。

本次只读核查使用 `fayu-dev-tsk` 开发机：

- DATGS：`/home/tsk/projects/datgs-backend@16796d0de57b527ecd567cf730b29fde2a69a8a7`；`server/algoragservice/rag_sdk.py` 有原有未提交修改，架构证据采用已提交代码。
- DARPA：`/home/tsk/projects/darpa_fullstack/darpa_backend@71f14169566366534d683a172ab5dbf35370fca8`。
- RAGService：`/home/tsk/projects/ragservice@2c69898f384a3b1f6023bf1d271efb727bd6c11c`。

代码核查的关键边界：DATGS 的 AI4SS 包含研究业务管理和专用助手；QT 是表格与 SQL 能力；Commerce 合规审查与 Harness 审验分别管理；AutoWrite / AlgoFlow 与统一 Agent 写作入口并存。DATGS 接入 RAGService；DARPA 的 Knowledge 和 Harness 在自身仓库实现。以上为指定提交的源码现状，持续变化时以仓库复核结果更新文档。

## 工具依赖与画板表达

2026-09-27，汤少坤指出工具调用不只连接 Sandbox。对上述 DATGS 提交继续实读后的依赖如下；随后经用户确认已补入主画板。

| 工具类别 | 实际依赖与关键证据（路径相对 DATGS 仓库） |
| --- | --- |
| 文件与命令 | `tools/registrants/sandbox_file_ops.py`、`sandbox_bash.py` 等访问 Sandbox；不能因此把所有工具调用都画成 Docker 执行。下列工具文件均位于 `server/agent_runtime/`。 |
| 知识与文档 | `tools/registrants/search_impl.py::_hybrid_search_impl_async` 的知识检索分支调用 `sync_hybrid_search_batch`；`document_tools.py` 列文档与分块调用 RAG SDK。概念上连接知识库能力，技术依赖为 RAGService。 |
| 量化数据 | `qt_tools.py::get_qt_schema/execute_sql_query` 调用 `QTServiceFactory`；SQL 结果可导出至 Sandbox。因此 QT 是查询目标，Sandbox 是结果落点，不能互相替代。 |
| 联网与学术来源 | `search_impl.py` 的联网分支、`web_reader_tools.py` 分别调用 `server/web_search/service.py::search_web/fetch_web_content`；当前实现包含 Jina、Tavily 等适配。`academic_source_tools.py` 调用学术来源接口。不能把所有检索都归到 RAGService。 |
| 业务状态 | `write_complete_stage.py` 调用 `server.write.stage_service` 提交写作阶段及处理确认；`review_domain_tools.py` 调用 `review_service` 更新阶段、提交正式结果。新写作与审验既调用 Harness，也会被工具调用其业务服务。 |
| 产物发布 | `publish_artifact.py` 读取 Sandbox 文件，通过 `server.storage` 上传对象，并调用 `artifact_repository.add_artifact` 登记元数据；不是单纯文件写入。 |
| 模型辅助 | `image_tools.py::image_reader` 读取 Sandbox 图片再调用视觉模型；`web_reader_tools.py` 调用轻量模型处理网页内容。模型服务既被主运行循环使用，也被部分工具使用。 |
| 内部协作与交互 | `spawn_agent_tool.py` 解析子 Bundle 并执行子图；`create_subagent_tool.py` 创建动态角色；`task_board_tools.py` 返回 Command 更新图状态；`ask_user_question.py` 触发 interrupt，再由 Session/公开事件链路交互。这些不应都画成独立外部服务。 |

`tools/manager.py::resolve_allowlist` 按 Assistant 白名单、运行上下文、知识库/量化库选择与联网开关筛选实际工具；`assistants/manager.py::_build_bundle_tree` 将其装入 Bundle。注册不代表每个助手都可用，Skill 也不直接授予工具权限。例如 `neo4j_cypher_query` 虽已注册，本轮未在静态 Assistant/子智能体定义中找到引用，不将其画成默认启用能力。

主画板已把 Runtime 的“工具调用”作为多出口节点：实线连接 Sandbox、知识库与文档、QT，后两者的依赖线从工具节点引出，不再仅从 Harness 外框引出。跨区调用采用成对编号：① 联网与学术，② 写作阶段/确认与审验阶段/结果，③ 产物发布，④ 模型服务；图上明确同号标记表示跨区调用。右下补充联网与学术、产物发布、模型服务三张卡片。Orchestrator 也标有④，表明主循环与部分工具都调用模型。Runtime 内增加 ToolManager 的白名单与上下文筛选，子智能体、任务板和用户确认作为内部协作说明保留，不拆成独立外部服务。产物发布是已核实职责的图示，不新增代码模块或独立部署承诺。

该版写入返回成功，已回读云端 234 个节点，局部 SVG 检查无错误与警告；基于回读数据渲染整图并检查布局。飞书图片导出在多次查询后仍为占位图，尚未完成本版飞书实际预览核验。最新快照与本地整图预览为临时目录下 `tool-edges-after.json`、`tool-edges-full.png`；`session-runtime.mjs` 已更新为本版局部生成器，后续仍须先回读云端再合并。

## 后续补充

1. 前端菜单与后端模块对应关系，三类 Harness 业务的可用范围与正式名称。
2. 新写作阶段与正文修订、AI4SS 研究与分析、审验场景与专家协作的各自流程。
3. Knowledge、QT、会话附件和审验原文解析的数据与任务生命周期。
4. 账户权限、额度运营、Commerce 的业务边界；报告与工具箱已标记弃用。
5. AlgoFlow 服务端、解析服务实例、实际数据库与索引、Worker 和部署关系。
6. 业务情报数据如何采集、更新并进入 Knowledge，以及本次仓库之外的 Fayu 系统。

后续恢复时直接读取飞书文档与对应仓库。云端节点已有与历史 SVG 不同的布局调整；修改前应回读云端节点并保留任务范围外的调整，不能用历史 SVG 全量重建覆盖。临时 XML、SVG、节点 JSON 和 PNG 位于 LifeKernel 忽略目录 `tmp/fayu-architecture-20260926/`，用于本次发布与校验，不作为长期唯一事实源。
