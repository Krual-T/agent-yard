---
type: Research Record
title: "DARPA Taskiq 并行接入实验"
description: "研究记录：DARPA Taskiq 并行接入实验；适用日期与验证范围见正文"
status: draft
sources:
  - id: original-research-record
    resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/2026-10-12-taskiq-peer-integration.md"
    author: project:lifekernel
generated:
  by: agent:jarvis
  at: "2026-12-15T20:30:44+08:00"
---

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
- 运行目录与原件分开，启动时拒绝使用与应用相同的数据库名称及与应用数据目录重叠的实验目录。
- 当前 API 继续使用 Celery。Taskiq 通过独立入口或注入 `TaskiqTaskDispatcher` 使用；Agent 附件、sandbox、skill 任务未接入。没有启动常驻 Taskiq 服务或复制正式业务数据。

## 依赖与运行

最终固定 Taskiq `0.12.1`、taskiq-redis `1.1.2`，保留项目 Redis Python 客户端 `6.4.0` 和所有原有依赖版本。Taskiq 0.13 移除了旧 adapter 所需的兼容接口；taskiq-redis 1.2 系列需要更高版本 Redis 客户端，因此本实验使用已通过真实 worker 测试的组合。

必填环境变量为 `TASKIQ_DATABASE_URL`、`TASKIQ_REDIS_URL`、`TASKIQ_RUNTIME_ROOT`。实验数据库须按现有 Alembic 迁移准备；模型与 ES 仍需实验配置。操作说明见分支内 `docs/taskiq.md`。

```bash
uv run --env-file .env.taskiq taskiq worker app.core.taskiq.worker:broker --workers 1 --max-async-tasks 6 --max-prefetch 6 --wait-tasks-timeout 30
uv run --env-file .env.taskiq taskiq scheduler app.core.taskiq.worker:scheduler
uv run --env-file .env.taskiq python -m app.core.taskiq.cli knowledge.housekeeping
```

一个执行进程最多六个协程任务，数据库继续将并发执行的文档数限制为五份，余量用于短调度任务。scheduler 每 30 秒执行恢复。Taskiq Stream 使用 `darpa:taskiq:` 前缀，从 ID `0` 建立 consumer group，结果保存 24 小时。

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

## 十并发与故障验证（2026-10-14）

汤少坤要求实际测试十个并发，检查取消等操作的可靠性，并核对 Celery 已有的错误处理是否覆盖 Taskiq。本轮验证版本为 `6c847ef`；相对上一轮 `c74a9f1`，只有 AGENTS 启动说明变化。

**判断：十份文档并发执行及数据库租约恢复可用；运行取消和任务级超时存在已复现的缺口，目前不宜切换正式业务。** 本轮是验证与分析，没有修复或部署业务代码。

### 实验范围与结果

原代码 `document_queue_repository.MAX_CONCURRENCY = 5` 同时限制全局预留和领取。因此，在隔离工作区临时将这一常量改成 10，启动一个 Taskiq 执行进程，设置 `max-async-tasks=12`、`max-prefetch=12`，保留短调度任务容量。每个测试使用独立数据库、Redis、ES 与原件目录，模型请求使用现有真实供应商。原有 120 秒租约、20 秒心跳和 30 秒 scheduler 周期保持不变。完成十并发实验后，用文件补丁将常量恢复为 5，工作区干净；默认工作区与正式服务参数没有改变。

四种原件沿用上轮 TXT、Markdown、PDF、DOCX，重复上传构成 15 个独立文档任务；其中一份在启动 worker 前取消。每 100 毫秒查询真实数据库领取记录，不能把入队数量或 worker 参数当作实际并发。

| 场景 | 实际结果 | 证明边界 |
| --- | --- | --- |
| 十份同时处理、完成后补充名额 | 有效领取峰值 10；14 份全部完成，约 54.93 秒；139 个数据库分块、122 条 1,024 维 ES 记录；最终失败记录为零 | 这是四种样本重复构成的短批次，不能推断长期成功率或相对 Celery 的速度提升；模型和解析器仍有独立并发限制 |
| 排队取消 | 取消项不生成分块，待办最终清除 | 从正式取消服务进入；前端任务列表根据 parse_status 展示 cancelled |
| 执行中及完成后重复提交 | 已运行项继续完成，已完成项的分块 ID、内容、metadata 与摘要不变 | 此轮测了文档提交入口；过期 execute token 由下述既有数据库测试覆盖 |
| 运行中取消 | **失败：取消后最终成为 completed** | 真实 PDF 任务已经领取，通过正式取消服务操作，结果提交覆盖了 cancelled |
| 整个 worker 进程组 SIGKILL 后启动替代进程 | 两份 Markdown 无人工重提，约 170.86 秒后全部完成，attempt 变为 2；30 个数据库分块、26 条索引，摘要未重复 | 等待真实租约过期，scheduler 自动重新投递；此轮没有终止 scheduler 或测试非文档 pending 接管 |
| ES 实际禁止写入，再解除限制 | 自动记录 `index.write_blocked` 对应的结构化错误并暂停该知识库；另一份文档保持 queued；resume 后手工 retry 失败项，两份完成；原完成文档内容保持 | 测试索引通过 `index.blocks.write` 产生真实 403 `cluster_block_exception`，没有替换错误结果 |
| 索引任务级超时耗尽重试 | **失败：Redis 返回 TimeoutError，chunk 仍为 processing，最终失败记录为零** | 真实 PostgreSQL 行锁等待，任务消息通过 Taskiq 支持的 timeout label 设置一秒预算；四次共约 4.18 秒，观测到真实锁等待。验证取消语义，未等待默认 1,650 秒预算 |

第一组真实实验为 **3 passed、1 failed，416.27 秒**，失败项为运行取消。独立超时复现为 **1 failed，107.10 秒**；环境准备与清理计入 Pytest 总耗时。两项失败代表发现缺陷，不能计作可靠性通过。

恢复原代码后，运行与本次问题直接相关的现有专项，**76 passed，138.55 秒**：

- `tests/integration/knowledge/tasks/test_document_queue_postgres.py`：全局容量、预留、重复 token、旧 owner、失败隔离、恢复与重试。
- `tests/integration/knowledge/tasks/test_taskiq_worker_postgres.py`：正式 worker 的终止错误、四次重试耗尽记录、scheduler 恢复与 Redis 隔离。
- `tests/integration/knowledge/documents/test_conversion_cleanup.py`：真实转换进程树、取消收尾及清理错误。
- `tests/contract/knowledge/model_factory/test_model_request_recovery.py`：HTTP 协议边界的限流、超时、预算、重试与取消。供应商故障响应来自既有协议测试服务，不能称为真实供应商故障注入。
- `tests/unit/knowledge/tasks/test_document_queue_policy.py`：哪些模型和 ES 错误暂停整库，哪些只影响当前文档。

这些既有测试通过，并未覆盖或消除本轮发现的两项失败。

### 两项已复现的问题

**运行取消的最终状态会被覆盖。** `management/repository.py:641` 的 `cancel_document` 设置 parse_status=cancelled；任务每 20 秒心跳检查一次。`replace_chunks` 取得行锁后只检查文档存在和未删除，没有检查 cancelled，随后在第 916 行写 completed。解析与写入在下一次心跳前完成时，取消状态被覆盖，后续摘要也可能继续。两套执行器共用此函数，因此属于共享业务缺口；本轮通过 Taskiq 实际复现，没有另跑 Celery 的相同时间窗口。

修复应让取消成为结果提交必须遵守的状态：提交分块、完成状态以及外部索引时检查有效执行权和取消状态，并处理取消与外部写入交错后的清理。仅缩短心跳间隔无法保证此行为。回归需要从正式取消入口进入，并覆盖解析阶段与结果提交阶段；现有“取消 asyncio 任务并等待转换清理”的测试不能替代该验证。

**Taskiq 超时绕过业务最终失败记录。** `taskiq_tasks.py:104` 的 chunk wrapper 在 `except Exception` 中执行 `fail_index` 和最终失败持久化。Taskiq 0.12.1 receiver 在任务外部使用 `anyio.fail_after`：函数内部收到 CancelledError，退出后由外层转换为 TimeoutError。业务 wrapper 因而没有执行上述收尾；SimpleRetryMiddleware 仍将任务立即重投，第四次后只保存 Redis 错误结果。此轮观察到 `_retries=3`、TimeoutError、chunk processing、最终失败记录 0。

修复应在能观察最终 TimeoutError 的执行边界统一持久化终态，并区分需要重新领取的进程关闭与真正耗尽预算的失败。profile、FAQ wrapper 存在相同的 `except Exception` 模式，需要按各自状态模型核验；本轮仅复现 chunk，不把其他任务写成已实测。Celery 同条件超时是否也有异步封装问题尚未复验，不能据此宣称 Celery 所有超时都正确。

### Celery 与 Taskiq 的保护覆盖

| 保护 | 当前关系与判断 |
| --- | --- |
| 数据库去重、预留 token、owner 校验、租约、心跳、恢复完成项 | 共用 `document_queue_repository` 和 `document_queue_service`；已执行相关数据库测试，真实进程中断恢复通过 |
| 模型网络故障、超时、429 与部分 5xx 的有限退避 | 共用 model_factory；相关协议测试通过。永久错误和额度错误保留原分类 |
| ES 禁写、鉴权和额度不足暂停整库 | 共用 `should_pause_queue`；真实 ES 禁写暂停与恢复通过，鉴权及额度分类由专项测试覆盖 |
| Office 转换进程组清理、取消后等待清理、清理失败禁止自动重新领取 | 共用解析与文档执行服务；现有真实转换清理专项通过 |
| 普通异常耗尽重试后的 profile、chunk、FAQ 失败记录 | Taskiq wrapper 已有对应处理；普通 chunk 异常四次失败由现有跨进程测试验证，任务级超时另有上述缺口 |
| 框架级退避与随机延迟 | **未等价迁移**：Celery 配置 retry_backoff/retry_jitter；Taskiq SimpleRetryMiddleware 立即重投。任务层可能在依赖仍不可用时很快耗尽次数，业务模型内部的退避仍保留 |
| 跨进程模型限额与共享冷却 | **实验入口没有启用**：TaskiqSettings 将 application Redis 设置为 None，模型只用进程内 semaphore，share_cooldown 不写 Redis。此轮单进程十文档实验不能证明多 worker 共享限流 |
| 阻塞任务的强制终止 | Celery prefork 配置软、硬时间限制；Taskiq timeout 是协程取消，没有同等的每任务进程强制终止能力。共享转换器自身的子进程清理仍有效 |
| 非文档任务的进程异常恢复 | 部分依靠 Redis pending，当前接管阈值 30 小时；adapter 1.1.2 在 autoclaim 时创建无 TTL 的锁，持锁进程异常终止可能阻止后续接管。源码确认，本轮未故障注入这一锁窗口；文档有独立数据库恢复路径 |
| 长期队列容量 | Stream 的 ACK 不删除历史消息，当前没有自动裁剪；结果键保存 24 小时。尚无长期堆积与容量试验 |

不把“未等价”全部解释为 Celery 更可靠：Celery 同样设置了 30 小时 visibility_timeout，本轮也没有测其非文档进程丢失恢复。现有事实足以说明 Taskiq 还不能直接替换正式执行器。

### 操作范围与后续处理

公开入口已经支持上传入队、文档取消、失败重试、整库恢复、文档删除和 chunk 索引重试。需要注意以下语义：

- **暂停与继续**：本轮验证的是故障自动暂停和 resume。当前路由没有对称的手动 pause；resume 只开放领取，失败项仍需要 retry。
- **取消后重新开始**：当前 enqueue/retry 会跳过 cancelled 文档，没有独立撤销取消的入口，不能把 resume 当成取消恢复。
- **调整并发**：当前全局上限是代码常量 5；本轮临时改为 10 的结果不表示正式环境已支持通过界面调到 10。
- **执行中删除、禁用，以及配置重处理交错**：属于后续应覆盖的操作；本轮没有完成这些真实并发验收。处理流程先写 ES 后提交数据库，需要特别检查删除后是否留下旧执行产生的外部索引，暂不把它列为已复现缺陷。

建议先修复取消状态提交和超时终态记录，再补齐任务级退避、独立 Redis 上的跨 worker 限流、pending 接管与 Stream 保留策略。验收应包括运行中删除、长任务退出、Redis/数据库断连和多 worker 故障；十并发短批次通过不能代替对这些行为的验收。

复现材料位于隔离工作区 `.test-impact/taskiq-reliability-20261014/`：`test_reliability.py`、`test_timeout.py`、三个通过场景的 JSON、`timeout-final-failure-observed.json`、`pytest.log`、`timeout-pytest.log`、`regression.log` 及各 worker/scheduler 日志。临时测试数据库和容器随 fixture 清理，worker 与 scheduler 退出；原始模型输出及连接配置不纳入 Git。

## 取消与超时失败修复（2026-10-14）

按本人“修复你说的两个问题”的要求，在 `codex/taskiq-cancel-timeout` 分支修改，并纳入同期 `develop` 的 `1894d47`。最终提交 `d584d30` 已快进合入开发机后端 `develop`，未推送；默认工作区原有测试助手 Prompt 未提交改动保持原样。修复范围如下：

- 正文、原文摘要和后处理提交在文档行锁内检查 `cancelled`，拒绝迟到结果。正文数据库提交因文档已取消而被拒绝时，清理本次 attempt 写入的 ES 索引；原有数据库分块和已完成阶段保留。
- 队列取消收尾时，结束仍为 running 的处理日志；Wiki 生成、完成和最终失败回调保持文档取消状态，取消文档不再开始生成 Wiki。
- Taskiq 的 chunk、FAQ 和简介任务由错误中间件执行最终失败收尾，能接收框架在业务协程外产生的 `TimeoutError`；普通错误共用此入口。保留现有尝试次数，文档提交和数据库租约恢复仍使用原有路径。

新增七项正式回归：正文／摘要／后处理迟到提交各一项，Wiki 生成／关闭／失败回调各一项，以及真实 worker 的连续超时失败收尾。旧代码先运行四项核心复现，全部因对应缺陷失败；修复后七项全部通过，57.10 秒。

在包含 `1894d47` 的修复工作区重新执行两个原始真实知识库场景，使用隔离 PostgreSQL、Redis、ES 与真实远端模型，结果为 **2 passed，210.17 秒**：

| 场景 | 结果 |
| --- | --- |
| 已领取 PDF 通过正式服务取消 | 7.07 秒完成清理，文档和任务均 cancelled，零数据库分块；同批另一份文档完成 |
| 真实文本索引重建被文档行锁阻塞 | 四次一秒超时，约 4.30 秒得到最终结果；chunk 为 failed，一条最终失败记录，Redis 为 TimeoutError，重试标签为 3 |

本轮超时故障注入对象为 chunk 索引任务，没有逐一对 FAQ 和简介进行超时注入。十并发吞吐与其他生产验收边界仍按前节记录，不能把这两项修复当作全部可靠性验收。正式并发上限保持 5，未部署或重启服务。

最终提交门禁：治理 **44 passed**；受影响业务 **648 passed、31 external deselected**，业务测试耗时 1,020.35 秒。覆盖 Celery／Taskiq 独立文档执行、重试与最终失败、摘要和 Wiki、检索、导入恢复，以及同期主干变更的关联消费者。新增七项回归已包含在这 648 项中。

复验日志为隔离工作区 `.test-impact/cancel-timeout-before.log`、`cancel-timeout-after.log`、`cancel-timeout-live-after.log`；提交门禁日志为 `.test-impact/cancel-timeout-commit.log`。真实测试进程和临时依赖在 fixture 结束时清理。

## 全仓替换范围核查（2026-10-14）

本人追问修复后能否完整替换 Celery。按开发机后端 `d584d30` 实读任务注册、投递调用和进程入口，结论为：**当前 Taskiq 只提供知识库的独立执行入口，尚不能完整替换 Celery。**

| 能力 | 当前实际依赖 | Taskiq 覆盖 |
| --- | --- | --- |
| 知识库文档、摘要、Wiki、FAQ、索引和恢复 | API 默认 `CeleryTaskDispatcher`；整包导入 CLI 也默认 Celery | 对应 12 个任务已注册，主要流程已验证；默认入口未切换 |
| Agent 会话附件解析 | 附件服务投递到 `agent_attachments_fast/heavy`；任务注册仅在 Celery | 尚未接入任务和队列 |
| Sandbox 会话清理 | Celery beat 每 5 分钟清理不活跃会话，每小时清理旧会话状态 | 尚未接入 |
| Skill runtime digest 清理 | Celery beat 每天投递清理任务 | 尚未接入 |
| 正式进程管理 | `process_manager.py` 启动 API、Celery worker 和 beat，并检查就绪 | 尚未管理 Taskiq worker／scheduler |

`sandbox.execute_code` 和 `sandbox.install_packages` 仍有 Celery 注册，但仓内未发现生产投递调用；当前 Agent 的 Bash 工具直接通过线程调用 `pool.execute_code`，会话主循环使用 `asyncio.create_task`。因此不能据任务注册就断言停止 Celery 会让全部 Agent 执行停止。`sandbox.cleanup_workspace_cache` 为已禁用的兼容入口，不列入实际迁移需求。

完整替换还受运行配置限制：`TaskiqSettings` 要求数据库名、原件及运行目录与当前应用分离；worker 禁用当前应用的 Redis runtime、对象存储和 checkpointer 初始化。不能仅修改默认 dispatcher 就接管现有正式数据。任务级退避、跨 worker 模型限流、非文档 pending 接管及 Stream 保留策略也仍有差异或验收缺口。

本轮只读核查，未修改后端或切换服务。证据入口：`app/core/resources.py:449`、`app/core/process_manager.py:362`、`app/core/celery/topology.py:68`、`app/core/taskiq/{worker,settings,factory,dispatch}.py`、`app/modules/agent/sessions/attachments/{api,dispatch,celery_tasks}.py`、`app/modules/agent/harness/tools/bash.py:340`、`app/modules/agent/sessions/run_coordinator.py:267`。

## 正式全面接管准备（2026-10-14）

本人要求准备让 Taskiq 全面接管，并确认交付边界为“完成实现与验证，切换正式服务前再确认”。本轮在开发机后端隔离工作区的 `codex/taskiq-production` 分支完成准备，正式服务继续运行原版本。正式设计、任务地图和操作步骤以该分支的 `docs/taskiq-production.md` 为准。

实现包括 API 与导入 CLI 默认投递、生产资源装配、知识库任务、附件解析、Skills 与 Sandbox 定时清理，以及 API、业务 worker、维护 worker、scheduler 的统一进程管理。Agent 主循环与 Bash 工具继续使用原执行路径。Celery 依赖和旧适配器保留用于排空与恢复旧部署；准备版本的默认入口只启动 Taskiq。

Redis Streams 增加消息续租、原子接管、保存结果成功后确认并删除、过期任务处理，以及重投或结果写入失败时保留 pending。FAQ 同 task_id 在知识库行锁下仅提交一次，通过已有审计记录保存结果与后续索引任务；重放保留后续用户编辑。文档执行预算在持有业务 owner 的服务范围内管理，耗尽记录 failed，外部取消保留恢复路径。附件使用数据库领取、原件文件锁、独立解析进程与周期恢复，重复投递不覆盖终态。

阶段性真实依赖验证已通过：附件及维护 10 项，附件执行并发峰值 10；FAQ 新增 6 项与既有 2 项；文档预算、用户取消竞争、外部中断恢复 3 项；旧知识库 worker 6 项；完整生产进程组合 1 项，通过 HTTP 上传、Taskiq 解析及 HTTP 读取终态；Settings 与只读 Celery 排空检查 9 项。进程组合使用可丢弃资源，只证明实际覆盖的附件 HTTP 流程与进程装配。外部模型质量和长期生产负载未在这组测试中验证。

停止计时独立于执行槽位，30 秒后进入取消清理，20 秒为协作清理预算，Supervisor 的 60 秒总窗口负责最终强制退出。真实五槽满负载停止测试确认 worker 正常退出、5 条未完成消息保持 pending、5 份文档均能重新领取；空队列停止后没有残留协程。文档专项最终 4 项通过，broker 专项 12 项通过，正式 worker 的 SIGKILL 恢复也通过。独立审阅最终通过，没有剩余阻断。

实现期间已快进纳入最新 `develop` 的 `084c2b9`，没有文本冲突。提交门禁的自动选测覆盖全部 164 个业务测试文件，与 `ci` 的 unit、contract、api、integration、system 文件集合一致，均排除 external；本轮由该门禁同时承担完整回归，没有重复执行同一集合。

最终门禁：**1,468 passed、32 external deselected**，业务测试耗时 1,269.17 秒；治理自测 **44 passed**，行为关联和测试规则检查通过，未扩大 baseline。实现提交 `95e992c`，验收文档提交 `12be768`；分支 `codex/taskiq-production` 工作区干净。fullstack 的服务操作说明以独立提交 `9ede9b1` 更新为后台 worker 与调度进程入口，并指向 Taskiq 切换步骤。

截至 2026-10-14 验收完成，后端实现保存在隔离工作区 `/home/tsk/projects/darpa_fullstack/darpa_backend/.test-impact/worktrees/merge-taskiq-develop-20261014`，当日未合入正式工作区、未推送、未部署或重启。正式工作区原有测试助手 Prompt 修改保留。准备版本的业务 worker 默认并发 5、维护 worker 默认并发 2；附件十并发验收不改变正式配置。次日源码合并结果见下节。

正式切换仍等待本人确认：暂停生产者与 beat，运行只读旧队列检查并排空 Celery；停止旧消费者后，确认部署工作区使用已验收版本，通过 fullstack `./service/backend-start.sh` 启动 Taskiq 组合；核对真实知识库与附件任务后恢复写入。旧消息没有排空或消费者状态不明时保留现场，不删除队列。完整验收日志在上述隔离工作区的 `.test-impact/taskiq-production-commit.log`，定向日志保留在同一忽略目录。

## 全面接管实现合入 develop（2026-10-15）

本人授权“合并进来”。本次完成源码合并，正式服务切换仍按此前约定另行确认。

合并时正式 `develop` 为 `0ee7188`，比准备版本的基线新增 `186851e`（固定知识上下文）与 `0ee7188`（ContextBuilder 抽象基类）。在隔离分支 `codex/taskiq-production` 纳入这两次提交，生成合并提交 `6192e5b`；没有文本冲突，也没有重叠修改文件。

最终源码通过提交门禁：自动选中 48 个测试文件，**398 passed、4 external deselected**，业务测试耗时 464.72 秒；治理 **44 passed**，行为关联和测试规则检查通过。验证包括 Agent 上下文与能力装配、会话及知识库权限、检索、API 资源生命周期、Taskiq 完整服务装配和启动停止。前一日完整回归已通过的 Taskiq 并发与故障恢复代码未受这两次 Agent 改动影响，本次没有重复完整测试集合。日志为隔离工作区的 `.test-impact/taskiq-production-merge-20261015.log`。

正式工作区 `develop` 已从 `0ee7188` 快进至合并提交 `6192e5b`，并纳入状态说明提交 **`0f0ae10`**。原有 `app/modules/agent/applications/test/assistants/main/prompts/zh.md` 未提交差异在合并前后逐字相同，未提交到本任务；隔离工作区干净。

本次未推送、重启或切换正式服务，没有改变生产并发参数。下一次正式启动应遵循后端 `docs/taskiq-production.md` 的暂停生产者、排空 Celery、停止旧消费者和启动 Taskiq 流程，并在执行前取得本人确认。
