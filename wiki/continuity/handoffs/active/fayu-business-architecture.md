---
type: Continuity Handoff
title: Fayu 业务与系统架构整理
description: 恢复以用户手绘调整为基线的 Fayu 主画板、Agent Runtime 装配与执行细节及 Session/Sandbox 边界
tags: [continuity, fayu, datgs, darpa, architecture]
status: stable
generated:
  by: lifekernel-continuity/1
  at: 2026-09-27T18:55:17+08:00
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

用户持续要求一张大画板、紧凑卡片、文字居中、减少冗余，并纠正 Sandbox 不属于 Session。Sandbox 提供文件空间、存储接口、Docker 执行与隔离，由 Session 和 Runtime 使用；会话关联不等于模块包含，职责独立不表示独立部署服务。

2026-09-27，汤少坤确定从顶层业务开始：并列写作、AI4SS、审验、量化库、知识库，先不画 DARPA。前三个依赖 Agent Session；Session 依赖 Runtime 和 Sandbox；Runtime 的 Context 构建与工具执行都使用 Sandbox，工具执行还依赖量化库与知识库。随后亲自调整云端布局并提供截图，明确要求后续修改以这张新图为基线，开始展开 Agent Runtime 内部细节。用户图中的 Context → 执行循环方向、右侧背景外的 RAGService 位置及其知识库依赖线必须保留；不能用此前全图生成器覆盖手动修改。

## 当前文档与证据

工作文档为[《Fayu 业务与系统架构》](https://lawftech.feishu.cn/docx/B90UdenHqoz5drxogNgc9NYonTf)，[主画板](https://lawftech.feishu.cn/docx/B90UdenHqoz5drxogNgc9NYonTf?blockId=doxcnzJSgn5jmpHBgFRL6ydVQHf)为《Fayu 核心业务与 Agent 依赖》。当前版本基于用户手动调整后的 74 个节点，仅展开 Runtime、下移 Sandbox 700 px 并调整相关连线，最新共 114 个可编辑节点，浅色背景高度扩展为 2210。顶层五个业务模块、Session、QT、知识库和右侧背景外的 RAGService 保留原位置。RAGService 原分组及四个子节点保留，组位置为约 (2694, 420)。工具到 QT、知识库仍为直接连线，不用编号跳转；Session 的附件解析调度与知识库依赖都指向 RAGService。

Runtime 上半部展开 AssistantDefinition 与 RuntimeContext → AssistantManager（使用 ToolManager、SkillManager）→ AssistantBundle；下半部保留 Context 构建 → 执行循环 → 工具执行，并补 Middleware、Checkpoint、Projector。Runtime 框以 Orchestrator 标注运行准备、执行与恢复；虚线表示配置或约束，内部实线表示上下文、执行和事件流。Projector 标明由 Session Coordinator 驱动，公开事件回传 Session。Context 从 Sandbox 获取附件信息与可读路径，工具另有文件读写与命令执行依赖；Sandbox 仍不属于 Session 或 Runtime。

随后汤少坤纠正交叉线应使用飞书原生“跳线”，不要拼接分段模拟缺口。已将事件回传的三段线合为一条，节点数从 116 减为当前 114；六条涉及交叉的外部依赖/事件连接线已启用原生 Line Jumps。飞书最新导出图片 `jumps-native-final.jpg` 已确认跳线显示。后续沿用整条连接线加原生跳线的方式。

DARPA、旧业务与弃用模块、完整数据资源清单仍不在当前图展示；这不表示模块或既有源码结论被删除。文档下方的原始手绘及早期参考图、模块表仍保留。本轮用户手动调整后的完整基线保存在临时目录的 `user-runtime-before.json`；发布前再次回读确认云端与该基线完全一致。合并检查确保 38 个任务范围外节点逐字节保留，其他改动限于 Runtime、Sandbox 位移、背景高度和相关连线/标签。

本轮源码核实附件边界：`agent_session_service.py::_resolve_attachments` 校验并绑定附件；`orchestrator.py::build_attachment_context_for_query` 调用附件服务 `runtime_items`，按 `sandbox_id` 获取附件信息；`runtime_context/context_factory.py::render_attachments` 将名称、解析状态、原文件与文本路径渲染进模型上下文，正文再由工具按需读取。审验助手在通用附件构建函数直接返回空列表，使用自身上下文准备流程，不能把通用链路外推为所有业务的唯一实现。图中 Session → RAGService 表示解析调度的概念依赖，不省略附件服务的实际实现边界。

本次在相同 DATGS 源码提交复核：`agent_session_run_coordinator.py::_run_segment` 创建 Runtime、调用 `astream_events` / `astream_continue` / `astream_resume`，驱动 `Projector.handle` 后分发公开事件；Projector 的代码属于 `agent_runtime/public_projection/`。`public_event_dispatcher.py::StoreSink` 先持久化公开 Cell/Turn 状态到 PostgreSQL，Redis 承担实时流；图中已修正原来只写 Redis 的简略表达。前端不再画成 Harness 内部组件，由 Session API 的 HTTP/SSE 合同表示外部访问。

Runtime 展开依据同一 DATGS 提交：`server/agent_runtime/orchestrator.py::_prepare_agent` 准备本轮附件上下文、构造 `AssistantRuntimeContext`、调用 `AssistantManager.resolve_bundle`、构建系统提示词并创建 Agent。`assistants/manager.py::_build_bundle_tree` 通过 `SkillManager.resolve_specs` 与 `ToolManager.resolve_allowlist` 形成包含模型、Prompt、工具、Skill 解析结果和子 Bundle 的 `AssistantBundle`。`orchestrator.py::_create_agent` 将模型、工具、middleware、state_schema、checkpointer 交给 `langchain_create_agent`。Middleware 包含上下文更新、步数预算、阶段约束、摘要、工具错误重试、子智能体约束、模型回退与用量统计。Checkpoint 保存图状态和中断恢复信息，不等同于 Session 的公开 Turn/Cell 持久化。

文档正文保留 DATGS 14 组和 DARPA 12 组模块表、知识与解析边界及源码证据。此前独立审阅覆盖模块地图，不等于当前图经过独立审阅。Runtime 局部 SVG 检查为 0 errors、0 warnings，整图本地预览已检查并修正原依赖线被新背景遮挡、文件操作标签压线的问题。两次发布均先通过 dry-run；Runtime 展开后核对全部文本与坐标，合并事件线后最终回读确认 114 个节点，RAGService 分组仍完整。飞书实际图片导出本轮已正常刷新，已查看 `jumps-native-final.jpg` 核验云端布局与原生跳线。未核验生产运行状态或前端入口。

本次只读核查使用 `fayu-dev-tsk` 开发机：

- DATGS：`/home/tsk/projects/datgs-backend@16796d0de57b527ecd567cf730b29fde2a69a8a7`；`server/algoragservice/rag_sdk.py` 有原有未提交修改，架构证据采用已提交代码。
- DARPA：`/home/tsk/projects/darpa_fullstack/darpa_backend@71f14169566366534d683a172ab5dbf35370fca8`。
- RAGService：`/home/tsk/projects/ragservice@2c69898f384a3b1f6023bf1d271efb727bd6c11c`。

代码核查的关键边界：DATGS 的 AI4SS 包含研究业务管理和专用助手；QT 是表格与 SQL 能力；Commerce 合规审查与 Harness 审验分别管理；AutoWrite / AlgoFlow 与统一 Agent 写作入口并存。DATGS 接入 RAGService；DARPA 的 Knowledge 和 Harness 在自身仓库实现。以上为指定提交的源码现状，持续变化时以仓库复核结果更新文档。

## 已核实工具依赖（超出简图的细节待按需补充）

2026-09-27，汤少坤指出工具调用不只连接 Sandbox。对上述 DATGS 提交继续实读后的依赖如下；当前简图只突出 Sandbox、QT 和知识库，其他已核实依赖保留在这里。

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

本轮局部生成与合并脚本为临时目录下 `user-runtime.mjs`；它输出的是跳线纠正前的 116 节点版本。`merge-return-line.mjs` 基于再次回读的 `jumps-before.json` 合并事件线，输出 114 节点的 `jumps-publish.json`，最终回读为 `jumps-after.json`。最新权威视觉预览为飞书导出的 `jumps-native-final.jpg`。

本次查阅的 OpenAPI Connector 规范没有跳线字段，实际 raw 回读也未反映跳线开关；通过浏览器画板自身的 `LineCross` 命令设置 `lineProps.crossLine`，沿正常编辑动作保存。原生跳线依赖交叉双方的层级，已对 Session → Sandbox、Session → RAGService、工具 → QT/知识库/Sandbox、Projector → Session 六条线启用。因此 raw JSON 不是完整视觉状态备份，后续全量覆盖可能清掉跳线设置，必须保留或重新设置并核验。不要把拼接线段当作替代方案。

`business-first-*`、`tool-edges-*`、`sandbox-peer-*`、`session-runtime.mjs` 等均为旧版；本轮脚本也绑定本轮基线，后续须先回读云端，不能直接重新运行后覆盖用户的新编辑。

## 后续补充

1. 前端菜单与后端模块对应关系，三类 Harness 业务的可用范围与正式名称。
2. 新写作阶段与正文修订、AI4SS 研究与分析、审验场景与专家协作的各自流程。
3. Knowledge、QT、会话附件和审验原文解析的数据与任务生命周期。
4. 账户权限、额度运营、Commerce 的业务边界；报告与工具箱已标记弃用。
5. AlgoFlow 服务端、解析服务实例、实际数据库与索引、Worker 和部署关系。
6. 业务情报数据如何采集、更新并进入 Knowledge，以及本次仓库之外的 Fayu 系统。

后续恢复时直接读取飞书文档与对应仓库。云端节点已有与历史 SVG 不同的布局调整；修改前应回读云端节点并保留任务范围外的调整，不能用历史 SVG 全量重建覆盖。临时 XML、SVG、节点 JSON 和 PNG 位于 LifeKernel 忽略目录 `tmp/fayu-architecture-20260926/`，用于本次发布与校验，不作为长期唯一事实源。
