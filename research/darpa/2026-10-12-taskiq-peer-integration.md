# DARPA Taskiq 并行接入实验

2026-10-12，汤少坤要求尝试把 Taskiq 接入 DARPA，与 Celery 同级存在，任务逻辑可以复制，不能影响当前 Celery。

## 实现位置与边界

开发机 `fayu-dev-tsk`，后端独立分支 `krual_taskiq-peer`，工作区：

`/home/tsk/projects/darpa_fullstack/darpa_backend/.test-impact/worktrees/taskiq-peer`

基于后端 `49b6f27` 创建。运行中的后端原目录、Celery 配置、worker、beat、Redis 75／76／77 及正式待办未切换，原目录其他主题的 `TODOS.md` 修改保持原样。

已提交 `0e0bc3b`（`feat(knowledge): add isolated Taskiq task runtime`），共 15 个文件，未推送。代码与测试保存在上述独立工作区。

- 新增同级 `app/core/taskiq/`，提供 broker、dispatcher、显式实验配置、worker／scheduler 和投递 CLI。
- `app/modules/knowledge/tasks/taskiq_tasks.py` 注册知识库的 12 个任务：文档提交、后处理提交、调度、独立执行，Wiki、配置、恢复、简介，chunk 索引及三个 FAQ 任务。后续投递继续进入 Taskiq。
- 复用现有文档数据库预留、token 领取、心跳、暂停、取消与全局并发上限。独立实验数据库必需：当前 Celery 的恢复会扫描全部文档待办，单独使用 Redis key 前缀不能隔离同一数据库中的任务归属。
- 运行目录与原件分开，启动拒绝与应用相同的数据库名称及与应用数据目录重叠的实验目录。
- 当前 API 继续使用 Celery。Taskiq 通过独立入口或注入 `TaskiqTaskDispatcher` 使用；Agent 附件、sandbox、skill 任务未接入。没有启动常驻 Taskiq 服务或复制正式业务数据。

## 依赖与运行

最终固定 Taskiq `0.12.1`、taskiq-redis `1.1.2`，保留项目 Redis Python 客户端 `6.4.0` 和所有原有依赖版本。Taskiq 0.13 移除了旧 adapter 所需的兼容接口；taskiq-redis 1.2 系列需要更高版本 Redis 客户端，因此本实验使用已通过真实 worker 测试的组合。

必填环境变量为 `TASKIQ_DATABASE_URL`、`TASKIQ_REDIS_URL`、`TASKIQ_RUNTIME_ROOT`。实验数据库须按现有 Alembic 迁移准备；模型与 ES 仍需实验配置。操作说明见分支内 `docs/taskiq.md`。

```bash
uv run --env-file .env.taskiq taskiq worker app.core.taskiq.worker:broker --workers 1 --max-async-tasks 6 --max-prefetch 6 --wait-tasks-timeout 30
uv run --env-file .env.taskiq taskiq scheduler app.core.taskiq.worker:scheduler
uv run --env-file .env.taskiq python -m app.core.taskiq.cli knowledge.housekeeping
```

一个执行进程最多六个协程任务，数据库继续限制五份文档，余量用于短调度任务。scheduler 每 30 秒执行恢复。Taskiq Stream 使用 `darpa:taskiq:` 前缀，从 ID `0` 建立 consumer group，结果保存 24 小时。

## 验证证据

专项共 12 项通过：Taskiq 9 项，现有 Celery 3 项。均在独立工作区执行，数据库和 Redis 使用测试容器。

| 验证范围 | 结果 |
| --- | --- |
| 数据库和原件目录隔离 | 3 项通过 |
| 终止错误持久化、定时恢复、Redis 消息隔离 | 4 项通过 |
| 单个 Taskiq 执行进程中的文档并发和重复 token | 1 项通过；首份摘要等待时，其他六份全部完成；最终共七次模型 HTTP 请求 |
| chunk 索引任务有限重试及失败结果 | 1 项通过；第四次尝试写入最终记录，Redis 返回失败结果 |
| 现有 Celery worker 文档并发及最终失败 | 3 项通过 |

首次专项 8 passed，88.83 秒；重试与 Celery 回归 4 passed，105.43 秒。日志位于工作区 `.test-impact/taskiq-targeted.log` 和 `.test-impact/taskiq-retry-celery.log`。摘要采用本地真实 HTTP 协议服务，只证明协议及并发行为，不代表真实供应商模型质量或大文件吞吐。

提交门禁通过：治理自测 17 passed；unit／contract 895 passed、1 skipped、6 deselected，161.81 秒。门禁日志为 `.test-impact/commit-gate.log`。独立环境已安装项目既有的 `knowledge-parsers`、`knowledge-storage` extras。

全部修改完成后的最终提交门禁再次通过：895 passed、1 skipped、6 deselected，176.09 秒，日志 `.test-impact/commit-gate-final.log`。提交仅包含 Taskiq 接入与上述 Celery 测试的队列订阅。

完整后端回归按失败位置接续，去重合计 **1,225 passed、22 skipped**。Celery 上传全流程测试的 worker 已同时订阅 `knowledge_core`、`knowledge_documents`；这是本轮唯一一处既有测试修改，业务代码没有改变。第一段保留 250 passed／1 skipped；修正该测试订阅后，包含该用例的后续 975 passed／21 skipped，续跑退出码 0、耗时 672.54 秒。完整日志为 `.test-impact/full-tests.log`、`.test-impact/full-tests-remaining.log`；续跑仅跳过第一段已完成的 251 个用例，没有替换测试行为。

## 使用限制

当前实现提供隔离实验入口。文档的执行恢复继续依靠数据库 120 秒租约与 scheduler。Redis pending 自动接管阈值设为 30 小时，长于文档 106500 秒预算；该 adapter 的接管锁没有自动过期，进程在持锁期间异常退出可能影响对应 Stream 的自动接管。其他任务的进程异常恢复尚未完成生产验收。

Stream 当前保留已确认消息，长期运行需制定保留策略。框架层重试使用立即重新投递，模型与 ES 继续采用原业务退避。协程取消不能强制停止阻塞同步解析器或线程。当前实验没有接管正式 13,922 份任务，也没有证明全量解析效果或资源节省比例。

## 合入 develop（2026-10-14）

按汤少坤要求，将 `krual_taskiq-peer` 的 `0e0bc3b` 合入开发机后端当前 `develop`，最终提交为 `c74a9f1`，默认工作区干净，原 Taskiq 分支及其工作区保留。未推送、未重启服务，也未启动常驻 Taskiq。

三方合并唯一文本冲突位于 `uv.lock` 的两处依赖列表：同时保留 `develop` 新增的 `tinycss2` 与 `taskiq`、`taskiq-redis`。其余内容自动合并，现有依赖版本保持不变；`uv lock --check --offline` 通过。相对最终合入前的 `develop`，共改动 14 个文件，新增 930 行，无删除；旧 Taskiq 分支中的 Celery 测试队列修正已存在于 `develop`。

验证在独立工作区 `/home/tsk/projects/darpa_fullstack/darpa_backend/.test-impact/worktrees/merge-taskiq-develop-20261014` 完成，使用 Python 3.12、隔离数据库与 Redis，安装全部项目 extras：

- 基于 `ea4a2bc` 的合并提交 `5e074b6`：治理检查 44 passed；完整非 external 业务回归 1,402 passed、30 deselected，耗时 1,045.81 秒。包含 Taskiq 9 项，以及 Celery 并发和失败记录回归。
- 测试期间 `develop` 新增工具目录重构 `a584280` 和验证文档 `57da8fa`。将这两笔提交自动合入已验证版本，治理检查再次 44 passed；按新增改动选择 47 个测试文件，392 passed、2 deselected，耗时 433.77 秒，形成 `c74a9f1`。
- 默认工作区从 `57da8fa` 快进到 `c74a9f1`，确认包含原 Taskiq 分支。没有重复执行第一轮中不受新增工具重构影响的测试；被排除的 external 项不计为通过。

两次提交门禁日志分别为该工作区下 `.test-impact/merge-commit-gate.log` 与 `.test-impact/latest-develop-commit-gate.log`。原实验的数据隔离要求及生产验收限制继续适用。

## 真实测试知识库验收（2026-10-14）

按汤少坤要求，在已合并版本 `c74a9f1` 上运行独立 Taskiq worker 和 scheduler，使用临时 PostgreSQL、Redis、Elasticsearch 与原件目录。通过正式知识库创建和上传服务注入 `TaskiqTaskDispatcher`，沿用现有解析及真实远端模型配置，四份输入来自已有 DARPA 原件包。

| 原件 | 格式 | 最终结果 |
| --- | --- | --- |
| RE2: Robust Electronics for Radiative Environments | TXT | 1 个正文分块、1 个摘要 |
| DARPA SBIR Topic 9747 | Markdown | 12 个正文分块、2 个父分块、1 个摘要 |
| DARPA-SN-24-52 | PDF | 16 个正文分块、3 个父分块、1 个摘要 |
| Proposal Template: Milestones and Deliverables | DOCX | 1 个正文分块、1 个图片文字分块、1 个图片描述分块、1 个摘要 |

四份原件的解析、摘要及文档任务均为 completed，中文摘要非空，待办和失败记录均为零。共保存 41 个数据库分块，36 条 ES 索引记录；每条索引向量均为 1,024 维，embedding 使用 `qwen3.7-text-embedding`。关键词检索使用 `radiation-hardened nonvolatile memories`，向量和混合检索使用“面向辐射环境的抗辐射非易失存储器”；三种检索都命中 RE2 文档，均无降级。重复投递已完成的 RE2 文档后，全部分块 ID、正文、metadata 与摘要保持不变。

最终真实专项 1 passed，包含环境准备和清理共 128.95 秒，实际上传、处理、检索及重复提交验证为 43.35 秒。首次执行的四份入库亦成功，检索验收因临时脚本的 ES 用户名类型配置错误停止；修正脚本后重跑通过，未修改业务代码。

临时知识库 ID 为 `664e56a8-af9a-4b6d-ae3b-3d94adedcce0`；其数据库及 Redis、ES 随 fixture 清理，worker 和 scheduler 已退出。现有 API 继续使用 Celery，正式数据和服务未切换。该结果证明这四份真实材料的正常处理与检索流程，未覆盖大批量吞吐、进程崩溃恢复和长期运行。

验收脚本及结果位于上述合并工作区的 `.test-impact/taskiq-live-20261014/`：`test_live.py`、`result.json`、`pytest.log`、`worker.log`、`scheduler.log`。原始日志与模型输出保留在忽略目录，不进入 Git。
