---
type: Note
title: DATGS 后端目录重构与 develop 融合
description: 2026-10-26 前后端主仓库已收拢到开发机 datgs/，预览服务已关闭、两个工作树已回收；后端重构已合入 develop
tags: [work, datgs, backend, refactor]
status: stable
generated:
  by: agent:jarvis
  at: "2026-12-15T20:23:57+08:00"
sources:
  - resource: ssh://fayu-dev-tsk/home/tsk/projects/worktrees/datgs/backend-layout?ref=c4d682ebb6919f963d8d8d5cad04021669bb1d29
    title: DATGS 后端融合工作树、Git 提交与测试日志
  - resource: ssh://fayu-dev-tsk/home/tsk/projects/worktrees/datgs/backend-layout?ref=e4ffa336f82910bd974a098dbd0ac6572cd7fd3a
    title: 审验 API 测试合同修订与门禁日志
  - resource: https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/916
    title: 后端目录重构 PR 916
  - resource: https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1285
    title: 前端后端代理覆盖 PR 1285
  - resource: git://datgs-backend/17ecc5e66716cd468dabeeea8f411d7410626dd5
    title: 后端重构 PR 916 合入 develop 后的版本
  - resource: git://darpa_backend/2c2317f8de51fdaba4fa0a47a47a90ed885dd4d6
    title: 2026-10-26 架构比较使用的 DARPA main
  - resource: command://ssh/fayu-dev-tsk/2026-10-26-datgs-darpa-architecture-comparison
    title: 两仓当前源码与远端引用的只读比较
  - resource: conversation://codex/01a177ca-dc7d-7270-99cb-eb640b49fc6c
    author: human:tang-shaokun
    title: 2026-10-26 要求收拢 DATGS 前后端目录，随后关闭预览服务并回收两个工作树
  - resource: command://ssh/fayu-dev-tsk/2026-10-26-datgs-directory-relocation
    title: 主仓库目录迁移、Git 工作树修复与前后端服务验证
  - resource: command://ssh/fayu-dev-tsk/2026-10-26-datgs-preview-retirement
    title: 前后端预览停服、证据归档、工作树回收与端口释放核验
---

# DATGS 后端目录重构与 develop 融合

## 当前开发目录

2026-10-26，按汤少坤要求，将 `fayu-dev-tsk` 上的前后端主仓库统一移入 `/home/tsk/projects/datgs/`，保留两个独立 Git 仓库：

- 前端：`/home/tsk/projects/datgs/datgs-frontend`。
- 后端：`/home/tsk/projects/datgs/datgs-backend`。

旧入口 `/home/tsk/projects/datgs-frontend` 和 `/home/tsk/projects/datgs-backend` 保留为指向新目录的软链接，供既有 Codex 项目入口、Python 环境及历史路径继续使用。后端复盘信源的 `project_root` 同步为新目录；采集程序解析真实路径，旧会话路径仍归属于同一仓库。

迁移时通过 `git worktree repair` 修复了前端预览工作树 `/home/tsk/projects/worktrees/datgs/frontend-refactor-preview` 与后端工作树 `/home/tsk/projects/worktrees/datgs/backend-layout` 的关联。移动前后的 HEAD 与工作区状态一致：主仓库中的前端 `.env.local` 修改与后端四个未跟踪脚本均保留。

随后汤少坤明确授权关闭前后端预览并删除这两个工作树，已完成停服和回收。后端 API、10 类 Celery Worker、Beat、Flower 均已停止；确认 Sandbox 网络只有本次预览代理后，通过项目停止脚本关闭并移除了代理与网络。`5000/5006/5555` 端口已释放，两仓仅登记各自的主工作区。

两个工作树的源码均已推送，主题分支和提交继续保留：后端 `user/tangshaokun/20261026_refactor_backend_layout@e4ffa336`，前端 `user/tangshaokun/20261026_refactor_preview@97f5b698`。后端目录内的只读 Skill 缓存阻止普通文件删除，Git 工作树登记移除后，将残留目录移入开发机回收站；恢复记录为 `/home/tsk/.local/share/Trash/info/backend-layout.trashinfo`。测试报告、启动脚本和运行日志另存于主仓库忽略目录 `.test-impact/reports/retired-backend-layout-20261026/`，分别位于 `test-impact/`、`runtime/` 和 `logs/`。本次未改动数据库或其他开发者实例。

## 2026-10-26 确认状态

汤少坤授权整理后端重构分支、融合远端增量、完成回归，再启动前后端并提 PR 供验收；随后要求关闭 DARPA 开发服务、排查 DATGS 残留与整机内存。

- 开发机：`fayu-dev-tsk`。
- 原工作树：`/home/tsk/projects/worktrees/datgs/backend-layout`，已于当日按本人要求回收。
- 分支：`user/tangshaokun/20261026_refactor_backend_layout`。
- 基线：远端 `develop@764f857020e114f81217069bebafcc9a19737659`；融合前比重构分叉基线新增 21 个提交。
- 合并提交：`c4d682ebb6919f963d8d8d5cad04021669bb1d29`；两个父提交为 `764f8570` 和 `4dfe9618`。采用普通 merge，保留三轮重构历史。
- 测试修订提交：`e4ffa336f82910bd974a098dbd0ac6572cd7fd3a`，同步三份审验 API 测试与原有审验状态合同。
- 后端 PR 916 已合入远端 `develop@17ecc5e66716cd468dabeeea8f411d7410626dd5`。2026-10-26 再次抓取远端确认，合并版本与任务来源 `e4ffa336` 的受跟踪文件没有差异。
- 原主工作区仍为 `develop@4dfe9618`；原有四个未跟踪脚本保持原样。

## 已完成范围

三轮原始重构分别是：`ee24caa5` 将入口、基础设施和业务领域迁入 `app/`；`57916fb1` 收拢 chat/review/write/ai4ss 应用并改用工具对象、子角色定义类直接引用；`4dfe9618` 统一主/子助手目录、真实 `prompt_paths` 和配置归属。

本次解决目录迁移与远端增量的冲突，保留上下文压缩、用户原文来源标记、皮书审验 V2 与发现裁决、PPT/POTX、五月专业版权限下线和旧 checkpoint 恢复。Prompt 与 Skill 原文按新归属迁移。

这次工作处理后端目录与增量融合。AI4SS 4.0 的空间与知识网络需求仍需另行实现。

## DARPA 后端架构比较（2026-10-26）

比较开发机 DATGS `origin/develop@17ecc5e6` 与 DARPA `origin/main@2c2317f8`；两仓远端引用均已刷新。DATGS 任务树 `e4ffa336` 与本次 develop 的受跟踪文件相同。以下是源码核查结果，没有运行产品测试或模型会话，也没有操作服务。

目录分层 `app/core/modules`、Agent 应用与共享 Harness/Sessions 的目录归属、主/子助手定义与 Prompt 同包、静态工具对象和子角色定义类直接引用、有序真实 `prompt_paths` 已完成本次结构整理。仍有以下机制差异。表内源码位置默认相对于各仓库的 `app/modules/agent/`：

| 范围 | DATGS 当前实现与尚存差异 | 主要源码位置 |
| --- | --- | --- |
| 应用装配与每轮准备 | 角色仍通过全局字符串模块清单注册；写作和各审验 ID 显式绑定运行策略，chat/ai4ss 使用默认策略。已有每轮准备逻辑，但共享 Sessions 直接处理写作、审验业务分支。DARPA 将配置解析、每轮准备、上下文构造和 Skill 目录归入 `AgentApplication`，通过应用注册表接入共享执行路径。差异影响新增应用的维护范围，不代表当前业务无法运行。 | DATGS `bootstrap.py:25,95`、`harness/application.py:113`、`sessions/agent_session_service.py:242`；DARPA `applications/contracts.py:19`、`applications/registry.py:8`、`bootstrap.py:52`。 |
| 应用上下文构造 | DATGS 由共享 Harness 固定生成知识库与量化表使用说明；DARPA 通过 `ContextBuilder` 注入应用策略，将当前角色和实际工具集合交给应用生成业务片段。差异影响修改业务资料说明时是否需要修改共享运行机制。 | DATGS `harness/assistants/manager.py:336`、`harness/runtime_context/context_factory.py:303,324`；DARPA `harness/runtime_context/context_factory.py:303`。 |
| 工具使用条件 | DATGS 的共享 `ToolManager` 直接判断写作类型、审验助手与具体工具名；DARPA 在工具注册时声明 `available_when`。差异影响业务条件变更时是否需要修改共享管理器。 | DATGS `harness/tools/manager.py:126`；DARPA `harness/tools/manager.py:47,143,221`。 |
| 独立子任务与运行中消息 | DATGS 的 `spawn_agent` 等待 `subagent.ainvoke` 返回，已有并行工具与子 checkpoint。DARPA 创建独立子任务，持久化消息，提供收发、等待、完成通知和任务树恢复。DATGS 核查范围内没有对应的持久化消息队列和邮箱执行机制。 | DATGS `harness/tools/registrants/spawn_agent_tool.py:1113`；DARPA `sessions/agent_control.py:251,283,299`、`harness/middleware/agent_mailbox.py:22`。 |
| 普通工具执行异常反馈 | DATGS 已有非法参数处理，部分工具自行返回失败；普通执行异常的反馈与恢复仍由各工具处理。DARPA 在共享执行入口装配 `ToolErrorMiddleware`，统一简化模型错误反馈并保留服务端异常日志。 | DATGS `harness/orchestrator.py:574`、`harness/tools/manager.py:225`；DARPA `harness/orchestrator.py:109,766`、`harness/tools/error_feedback.py:8`。 |
| 文件写入后的引用检查 | DATGS 已有引用检查器和写作阶段检查；通用 write/edit 保存后尚未自动附带引用检查结果。DARPA 在 Markdown write/edit 中复用检查能力，返回 `citation_check`，检查失败保留正文。 | DATGS `harness/tools/registrants/sandbox_file_ops.py:378,525`、`harness/tools/registrants/citation_tools.py:187`；DARPA `harness/tools/write.py:131`、`edit.py:163`、`sandbox_file_mutation.py:65`。 |
| 公开工具结果与详情 | DATGS 已有公开投影和文件预览，公共工具结果仍缺统一的摘要、总量和详情分页。DARPA 分开保存完整公开结果与聊天预览，详情查询校验会话权限。 | DATGS `harness/public_projection/cells.py:43`、`projector.py:369`；DARPA `harness/presentation/cells.py:60`、`tool_details.py:286`、`sessions/service.py:307`。 |
| 容量和上下文整理状态 | DATGS 已有上下文压缩，且产生整理中、取消、失败和完成事件；当前 Projector 未消费这些事件，公开合同中也没有容量事件。DARPA 将容量与整理状态转换、持久化并用于历史恢复。差异集中在公开投影及持久化接入。 | DATGS `harness/middleware/context_compact.py:339`、`token_usage.py:155`、`public_projection/projector.py:78`、`events.py:87`；DARPA `harness/middleware/token_usage.py:161`、`presentation/event_projector.py:122`、`sessions/events/dispatcher.py:49`。 |
| 服务进程管理 | DATGS 在启动宽限期结束后检查进程是否存活，Supervisor 停止时处理记录的直接子进程。DARPA 等待 Worker 和 API 就绪，并按进程组及后代进程收尾。这里核查的是 Supervisor 的保证范围，未据此认定本次运行存在残留进程。 | DATGS 根目录 `startup.py:54,102`；DARPA `app/core/process_manager.py:216,245`。 |

另有评测接入差异：DARPA 的 `benchmark_evaluation/` 提供题集版本绑定、真实会话执行、收卷和复核发布。DATGS 已接入 Langfuse 观测，并有少量 Skill eval 文件；本次核查的 `app/` 与 `scripts/` 未见对应的完整评测执行模块。在线题集与人工评测实践未核查。

DATGS 后端已有 `pause_turn/continue_turn`，继续操作保留原 `turn_id`；通用聊天的按钮接入另属前端范围。Celery 与 Taskiq 的选择、业务应用种类，以及多工具同文件或每工具一个文件的组织方式，均需按实际消费者判断，不将形式差异直接登记为缺陷。

10 月 22 日的[迁移评估](/semantic/entities/projects/darpa/2026-10-22-datgs-migration/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md)保留当时的版本快照；其中旧 `server/agent_runtime` 路径已迁移，容量状态应以上述本次核查为准。本轮没有授权实施这些剩余机制变更。

## 验证与交付

- 完整提交门禁：71 项治理测试、2085 项单元/Server/非外部合同测试通过。
- 普通集成回归：177 项通过。
- 应用导入与演示文稿部署脚本：22 项通过；按项目门禁的 120 秒时限运行。
- 旧 checkpoint 反序列化和续写、双语 Prompt 路径、助手模型路由、PPT Skill 递归装配已在回归范围内。
- 首轮 API 全量回归：324 项通过、14 项失败。14 项均已在原始远端 `764f8570` 的隔离环境中复现，失败原因相同；本次融合未发现新增回归。
- 首轮失败集中在三个文件：`test_review_excluded_extra.py` 1 项、`test_review_dynamic_risk_evidence.py` 4 项均为审验完成状态预期 `False`、实际 `True`；`test_review_tasks.py` 9 项为三个审验助手的报告 PDF 缺少测试期望的 `c1`。后续已按当前合同修订，根因与验证见下文。
- 修订后全量 API 338 项全部通过，普通集成回归 177 项通过；正常 `git commit`、`git push` 的本地门禁均通过。修订提交 `e4ffa336` 已推送至原 PR，复查目标仍为 `764f8570`，behind 0 / ahead 5，工作树干净。
- 后端 [PR 916](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/916) 已合入 `develop@17ecc5e6`，来源为上述重构分支，最初目标为 `develop@764f8570`。首次发布审阅分支使用了一次性 `git push --no-verify`，当时的门禁配置与 14 项失败均原样记录；本轮测试修订使用常规 Git 门禁。

测试日志原位于工作树 `.test-impact/reports/backend-layout-*.log`，回收后存于主仓库 `.test-impact/reports/retired-backend-layout-20261026/test-impact/reports/`。基线验证采用 detached `764f8570`、独立虚拟环境与 Testcontainers，未复制生产 `.env`；对照日志一并归档。

## 14 项 API 失败的原因与修订（2026-10-26）

继续核查三组测试、生产实现、已更新的单元测试和历史提交，定位到两类未跟进已发布合同的 API 断言：

| 用例文件 | 数量 | 首轮失败原因与变更依据 |
| --- | --- | --- |
| `tests/api/test_review_excluded_extra.py` | 1 | 公共测试辅助函数将 AI 特征分析登记为 `insufficient_evidence`；用例仍要求 `complete=False`。2026-10-15 的 `719de8fd` 已将覆盖完整、无执行失败的证据受限审验计为完成，当前实际为 `True`。额外发现、独立计数及无否决等此前断言已通过；失败发生在完成状态断言。 |
| `tests/api/test_review_dynamic_risk_evidence.py` | 4 | 同样使用上述 AI 特征分析候选；`verified`/`refuted` 携带证据、`unverifiable`/`conflicted` 无证据的四个分支仍要求聚合 `complete=False`，实际为 `True`。已核实或已反驳却无证据的另外两个分支正确被拒绝并通过测试。 |
| `tests/api/test_review_tasks.py` | 9 | 三个助手各三组状态，均要求 PDF 包含 `c1`、逐条标准结论和依据。API 与 Markdown 已保留这些记录，PDF 生成成功；2026-10-20 的 `29ed43fa` 已调整 PDF 展示规则，现有 `test_pdf_omits_internal_criteria_while_markdown_retains_audit_record` 和 `test_export_omits_internal_criterion_checklist` 明确要求 PDF 省略内部逐项核查清单，API 用例尚未同步，最先失败于 `c1` 缺失。 |

根因判断依据包括 `review_service.py` 对 `assessed`/`insufficient_evidence` 的完成状态计算、`review_api.py` 对证据受限旧快照的重投影，以及 `review_report_pdf.py` 的实际渲染。证据状态仍在结果中保留，`failed` 仍按未完成处理。基线对照日志 `.test-impact/reports/baseline-api-comparison.log` 确认 `c4d682eb` 与原 `develop@764f8570` 的 14 个失败 nodeid 完全相同。

汤少坤随后授权修订。提交 `e4ffa336` 同步三份 API 测试与 `tests/behaviors/review_plan_artifacts.toml`：合法候选的 registry、正式聚合和 HTTP 完成状态一致，AI 特征分析的证据不足状态继续保留；已核实或已反驳却无证据的候选仍须拒绝。报告检查覆盖 Markdown 的逐项记录、PDF 的摘要和状态，以及原生批注中的问题、建议、依据与核验材料；标准关联仍由 API 结果验证。

16 个定向场景全部通过，包含原先失败的 14 项和两个缺证拒绝场景。提交门禁的 71 项治理测试与 2085 项 Unit/Server/非外部 Contract 测试全部通过。

随后正常推送触发完整 pre-push 门禁：治理 71 项、快速回归 2085 项、API 338 项及 integration-core 177 项全部通过。日志为 `.test-impact/reports/review-api-expectations-targeted-final.log`、`review-api-expectations-commit.log` 和 `review-api-expectations-push.log`。测试前后运行中的 Testcontainers 均为同一组 23 个既有容器，本次没有新增残留。后端应用代码继续使用原部署的 `c4d682eb`；本次修订范围为测试与原有行为合同。

## 前端配套与开发机预览（已关闭）

以下为关闭前的部署记录；当前服务与工作树状态见[当前开发目录](#当前开发目录)。

- 前端工作树：`/home/tsk/projects/worktrees/datgs/frontend-refactor-preview`；分支 `user/tangshaokun/20261026_refactor_preview`，基于最新 `develop@b8c97f35`，来源提交 `97f5b698`。
- 普通 DATGS 的 `server.js` 现在支持 `BACKEND_PROXY_TARGET`，显式配置后将前端 `/api` 请求代理到指定后端的根路径。未配置时沿用原默认目标；南网继续要求显式配置。改动已推送并创建 [PR 1285](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1285)，目标为 `develop`，尚未合并。
- 语法检查和 17 项定向测试通过；`yarn build:custom` 生产构建成功。项目原配置跳过 TypeScript 与 Lint，构建结果不包含这两项检查。
- 预览入口：[DATGS 登录页](http://182.92.185.42:5000/login)。前端运行上述提交，端口 `5000`，代理到 `http://127.0.0.1:5006`；后端运行 `c4d682eb`，使用既有 `datgs_test` 与 Redis DB 40/41/42。
- 原后端运行入口为后端任务树的 `.tmp/start-preview.sh`，前端入口为同树 `.tmp/start-frontend-preview.sh`。两份脚本已移入上述归档的 `runtime/` 目录，保存原启动参数；恢复服务时需改用现存主仓库或新工作树路径。原环境配置与主仓库 `.env` 一致，启动所需密钥与业务文件沿用固定目录。
- 已验证后端 `/openapi.json`、前端 `/login` 和 `/api/openapi.json` 返回 200；两端 OpenAPI 内容一致，包含 210 个路径。未登录 `/api/users/me` 返回预期的 401，公网登录页可达。
- 内存处置后已完整启动单 API Worker、10 类 Celery Worker（各 1 并发）、Beat 与 Flower。10 类 Worker 均回应 ping，覆盖全部 10 个队列，PID 均属于本次工作树的 supervisor；Flower 未认证请求返回预期的 401。前后端合计 PSS 约 4.12 GiB，整机可用约 8.1 GiB，Swap 已用约 0.5 GiB。业务交互交由汤少坤人工验收。

## 共享内存与关闭范围

2026-10-26 排查确认：DARPA 开发前后端及其后台子进程已通过 `service/run.sh stop` 关闭，`7000/7006` 释放；Docker 共享依赖保留。`tsk` 原 DATGS 未发现运行中的应用服务；`dcf` 的 DATGS 为同机其他开发者正在运行的实例，保留。

完整 DATGS 启动前，整机约 30 GiB 内存中已用约 25 GiB、可用约 4.2 GiB，Swap 已用约 0.5 GiB。按 cgroup 和 PSS 区分归属，主要占用为 6 个 Elasticsearch 测试容器约 6.2 GiB、`dcf` 的 DATGS 约 4.6 GiB与 RAG 服务约 4.4 GiB、Langfuse 全套约 2.6 GiB；`tsk` 会话约 2.1 GiB，其中 VS Code/Pylance 约 1.7 GiB。容器内的 Langfuse Node 进程不重复计入用户会话。内核日志存在多次整机 OOM。

那 6 个 Elasticsearch 容器均标记为 Testcontainers，已运行 2～9 天。汤少坤明确允许停止后，已停止 `vigorous_jackson`、`stupefied_swirles`、`priceless_jones`、`priceless_chebyshev`、`frosty_taussig`、`exciting_payne`，保留容器与数据；需要时可用原名称 `docker start` 恢复。停止后可用内存一度回到约 11 GiB，随后完成上述完整后台部署。当轮保留了其他开发者的 DATGS/RAG、Langfuse 与当时的共享 Sandbox 代理。
