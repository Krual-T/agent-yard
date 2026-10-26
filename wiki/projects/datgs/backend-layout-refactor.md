---
type: Note
title: DATGS 后端目录重构与 develop 融合
description: 2026-10-26 后端重构与前端代理已提 PR，14 项审验 API 断言已修订、全量 API 338 项通过；记录预览部署、验证与内存处置
tags: [work, datgs, backend, refactor]
status: stable
generated:
  by: agent:jarvis
sources:
  - resource: ssh://fayu-dev-tsk/home/tsk/projects/worktrees/datgs/backend-layout?ref=c4d682ebb6919f963d8d8d5cad04021669bb1d29
    title: DATGS 后端融合工作树、Git 提交与测试日志
  - resource: ssh://fayu-dev-tsk/home/tsk/projects/worktrees/datgs/backend-layout?ref=e4ffa336f82910bd974a098dbd0ac6572cd7fd3a
    title: 审验 API 测试合同修订与门禁日志
  - resource: https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/916
    title: 后端目录重构 PR 916
  - resource: https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1285
    title: 前端后端代理覆盖 PR 1285
---

# DATGS 后端目录重构与 develop 融合

## 2026-10-26 确认状态

汤少坤授权整理后端重构分支、融合远端增量、完成回归，再启动前后端并提 PR 供验收；随后要求关闭 DARPA 开发服务、排查 DATGS 残留与整机内存。

- 开发机：`fayu-dev-tsk`。
- 工作树：`/home/tsk/projects/worktrees/datgs/backend-layout`。
- 分支：`user/tangshaokun/20261026_refactor_backend_layout`。
- 基线：远端 `develop@764f857020e114f81217069bebafcc9a19737659`；融合前比重构分叉基线新增 21 个提交。
- 合并提交：`c4d682ebb6919f963d8d8d5cad04021669bb1d29`；两个父提交为 `764f8570` 和 `4dfe9618`。采用普通 merge，保留三轮重构历史。
- 测试修订提交：`e4ffa336f82910bd974a098dbd0ac6572cd7fd3a`，同步三份审验 API 测试与原有审验状态合同。
- 原主工作区仍为 `develop@4dfe9618`；原有四个未跟踪脚本保持原样。

## 已完成范围

三轮原始重构分别是：`ee24caa5` 将入口、基础设施和业务领域迁入 `app/`；`57916fb1` 收拢 chat/review/write/ai4ss 应用并改用工具对象、子角色定义类直接引用；`4dfe9618` 统一主/子助手目录、真实 `prompt_paths` 和配置归属。

本次解决目录迁移与远端增量的冲突，保留上下文压缩、用户原文来源标记、皮书审验 V2 与发现裁决、PPT/POTX、五月专业版权限下线和旧 checkpoint 恢复。Prompt 与 Skill 原文按新归属迁移。

这次工作处理后端目录与增量融合。AI4SS 4.0 的空间与知识网络需求仍需另行实现。

## 验证与交付

- 完整提交门禁：71 项治理测试、2085 项单元/Server/非外部合同测试通过。
- 普通集成回归：177 项通过。
- 应用导入与演示文稿部署脚本：22 项通过；按项目门禁的 120 秒时限运行。
- 旧 checkpoint 反序列化和续写、双语 Prompt 路径、助手模型路由、PPT Skill 递归装配已在回归范围内。
- 首轮 API 全量回归：324 项通过、14 项失败。14 项均已在原始远端 `764f8570` 的隔离环境复现相同原因；本次融合未发现新增回归。
- 首轮失败集中在三个文件：`test_review_excluded_extra.py` 1 项、`test_review_dynamic_risk_evidence.py` 4 项均为审验完成状态预期 `False`、实际 `True`；`test_review_tasks.py` 9 项为三个审验助手的报告 PDF 缺少测试期望的 `c1`。后续已按当前合同修订，根因与验证见下文。
- 修订后全量 API 338 项全部通过，普通集成回归 177 项通过；正常 `git commit`、`git push` 的本地门禁均通过。修订提交 `e4ffa336` 已推送至原 PR，复查目标仍为 `764f8570`，behind 0 / ahead 5，工作树干净。
- 后端已创建 [PR 916](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/916)，来源为上述重构分支，目标为 `develop@764f8570`；尚未合并。首次发布审阅分支使用了一次性 `git push --no-verify`，当时的门禁配置与 14 项失败均原样记录；本轮测试修订使用常规 Git 门禁。

测试日志位于工作树 `.test-impact/reports/backend-layout-*.log`。基线验证采用 detached `764f8570`、独立虚拟环境与 Testcontainers，未复制生产 `.env`；对照日志随工作树测试报告保留。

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

## 前端配套与开发机预览

- 前端工作树：`/home/tsk/projects/worktrees/datgs/frontend-refactor-preview`；分支 `user/tangshaokun/20261026_refactor_preview`，基于最新 `develop@b8c97f35`，来源提交 `97f5b698`。
- 普通 DATGS 的 `server.js` 现在支持 `BACKEND_PROXY_TARGET`，显式配置后将前端 `/api` 请求代理到指定后端的根路径。未配置时沿用原默认目标；南网继续要求显式配置。改动已推送并创建 [PR 1285](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1285)，目标为 `develop`，尚未合并。
- 语法检查和 17 项定向测试通过；`yarn build:custom` 生产构建成功。项目原配置跳过 TypeScript 与 Lint，构建结果不包含这两项检查。
- 预览入口：[DATGS 登录页](http://182.92.185.42:5000/login)。前端运行上述提交，端口 `5000`，代理到 `http://127.0.0.1:5006`；后端运行 `c4d682eb`，使用既有 `datgs_test` 与 Redis DB 40/41/42。
- 后端运行入口：在后端任务树执行 `bash .tmp/start-preview.sh`；前端入口：同树 `.tmp/start-frontend-preview.sh`。配置、依赖、构建与运行日志保存在任务树忽略目录，启动所需密钥与业务文件沿用原固定目录。
- 已验证后端 `/openapi.json`、前端 `/login` 和 `/api/openapi.json` 返回 200；两端 OpenAPI 内容一致，包含 210 个路径。未登录 `/api/users/me` 返回预期的 401，公网登录页可达。
- 内存处置后已完整启动单 API Worker、10 类 Celery Worker（各 1 并发）、Beat 与 Flower。10 类 Worker 均回应 ping，覆盖全部 10 个队列，PID 均属于本次工作树的 supervisor；Flower 未认证请求返回预期的 401。前后端合计 PSS 约 4.12 GiB，整机可用约 8.1 GiB，Swap 已用约 0.5 GiB。业务交互交由汤少坤人工验收。

## 共享内存与关闭范围

2026-10-26 排查确认：DARPA 开发前后端及其后台子进程已通过 `service/run.sh stop` 关闭，`7000/7006` 释放；Docker 共享依赖保留。`tsk` 原 DATGS 未发现运行中的应用服务；`dcf` 的 DATGS 为同机其他开发者正在运行的实例，保留。

完整 DATGS 启动前，整机约 30 GiB 内存中已用约 25 GiB、可用约 4.2 GiB，Swap 已用约 0.5 GiB。按 cgroup 和 PSS 区分归属，主要占用为 6 个 Elasticsearch 测试容器约 6.2 GiB、`dcf` 的 DATGS 约 4.6 GiB与 RAG 服务约 4.4 GiB、Langfuse 全套约 2.6 GiB；`tsk` 会话约 2.1 GiB，其中 VS Code/Pylance 约 1.7 GiB。容器内的 Langfuse Node 进程不重复计入用户会话。内核日志存在多次整机 OOM。

那 6 个 Elasticsearch 容器均标记为 Testcontainers，已运行 2～9 天。汤少坤明确允许停止后，已停止 `vigorous_jackson`、`stupefied_swirles`、`priceless_jones`、`priceless_chebyshev`、`frosty_taussig`、`exciting_payne`，保留容器与数据；需要时可用原名称 `docker start` 恢复。停止后可用内存一度回到约 11 GiB，随后完成上述完整后台部署。其他开发者的 DATGS/RAG、Langfuse 与共享 Sandbox 代理继续运行。
