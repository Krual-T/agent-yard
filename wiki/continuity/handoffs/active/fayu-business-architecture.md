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

## 后续补充

1. 前端菜单与后端模块对应关系，三类 Harness 业务的可用范围与正式名称。
2. 新写作阶段与正文修订、AI4SS 研究与分析、审验场景与专家协作的各自流程。
3. Knowledge、QT、会话附件和审验原文解析的数据与任务生命周期。
4. 账户权限、额度运营、Commerce 的业务边界；报告与工具箱已标记弃用。
5. AlgoFlow 服务端、解析服务实例、实际数据库与索引、Worker 和部署关系。
6. 业务情报数据如何采集、更新并进入 Knowledge，以及本次仓库之外的 Fayu 系统。

后续恢复时直接读取飞书文档与对应仓库。云端节点已有与历史 SVG 不同的布局调整；修改前应回读云端节点并保留任务范围外的调整，不能用历史 SVG 全量重建覆盖。临时 XML、SVG、节点 JSON 和 PNG 位于 LifeKernel 忽略目录 `tmp/fayu-architecture-20260926/`，用于本次发布与校验，不作为长期唯一事实源。
