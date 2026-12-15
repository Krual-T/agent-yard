---
type: Note
title: DATGS 自动化测试与团队门禁治理
description: PR 925 已合入 develop，交付轻量 Hook、显式按影响测试和 ISTQB 清单；325 个存量测试文件按模块迁移，CI 后置
tags: [work, datgs, testing, pytest, quality-gate]
status: stable
generated:
  by: agent:jarvis
  at: "2026-12-15T20:37:30+08:00"
sources:
  - resource: https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/925
    author: agent:jarvis
    title: 2026-10-28 测试治理与模块目录交付，来源 8a7e96e9，目标 develop
  - resource: command://ssh/fayu-dev-tsk/2026-10-28-test-layout-migration
    author: agent:jarvis
    title: 329 文件独立审阅、迁移前后收集对应、治理与12实例定向验证，证据在原工作树 .test-impact/layout-*
  - resource: command://ssh/fayu-dev-tsk/2026-10-28-shutdown-real-processes
    author: agent:jarvis
    title: 本人授权改用真实 Gunicorn 与 Python 子进程，主控实施、独立复审及 3 项和 14 项定向验证
  - resource: git://datgs-backend/f6b5799df994480fa5f6793ea222b3d8b794ce11/tests/system/test_shutdown_all_script.py
    title: 2026-09-18 加入已知辅助进程归属用例，包含当前被拦的 spawn_main 参数
  - resource: git://datgs-backend/9b99620ff4ae873df941331a52e52d1155aa2ae5/scripts/test_governance/quality_gate.py
    title: 本次改动前默认 commit 与 push 不含 system 组，ci 包含 system 组
  - resource: command://ssh/fayu-dev-tsk/2026-10-28-alihips-execve-block
    author: agent:jarvis
    title: 主控按本人授权排查，核对 AliHips data.3 三次 Bash 拦截及系统调用中的精确 PID
  - resource: https://www.alibabacloud.com/help/en/security-center/user-guide/malicious-behavior-defense
    title: 阿里云安全中心进程防御告警与自定义命令行放行规则官方说明
  - resource: https://docs.python.org/3.11/library/multiprocessing.html#contexts-and-start-methods
    title: Python 3.11 的 spawn 上下文、Process 与资源跟踪进程
  - resource: command://ssh/fayu-dev-tsk/2026-10-28-test-governance-gate4-and-execve
    author: agent:jarvis
    title: 主控只读核对完整 gate-4、修后目标运行、系统调用证据及现有日志权限
  - resource: conversation://codex/01a17ded-f9e4-7991-bccf-64745a97c175
    title: 2026-10-27 按本人要求建立的独立测试治理实施对话
  - resource: conversation://codex/01a17d26-829d-7963-ad5a-447ffb75889e
    author: human:tang-shaokun
    title: 2026-10-27 AI4SS 开工讨论中撤回每个 worktree 完整容器化，回看独立 PR、本地集成验收及测试精简
  - resource: git://datgs-backend/17ecc5e66716cd468dabeeea8f411d7410626dd5
    title: 10 月 27 日静态核对 quality_gate.py 与 write-datgs-tests Skill，旧 behavior 及门禁范围仍在
  - id: use-case-first-decision
    resource: conversation://codex/01a169a9-dc19-7b21-a571-917e30311114
    author: human:tang-shaokun
  - id: current-skill-inspection
    resource: command://ssh/fayu-dev-tsk/2026-10-24-datgs-test-skill-inspection
    author: agent:jarvis
  - id: governance-worktree-cleanup
    resource: command://ssh/fayu-dev-tsk/2026-10-23-datgs-worktree-cleanup
    author: agent:jarvis
  - id: datgs-test-governance-decision
    resource: conversation://lifekernel/2026-09-12-datgs-test-governance
    author: human:tang-shaokun
    last_modified: 2026-09-12T11:48:47+08:00
---

# DATGS 自动化测试与团队门禁治理

## 当前实施

2026-10-28，本人在重新核对目标后明确要求继续推进，直到完成以下四项。各 worktree 定向验证后独立提 PR，多个 PR 的完整产品流程在本地临时集成分支验收。

| 目标 | 交付时要确认的结果 |
| --- | --- |
| 按改动选择测试 | 保留暂存、工作树和累计改动的影响分析，由显式 affected 入口执行相关测试并传播失败；commit 仅静态检查，删除 pre-push Hook |
| 去掉重复登记 | 退役 behavior TOML、marker 及有效消费者；业务用例继续由需求和实际测试表达，保留原有业务验证 |
| 消除重复验证 | commit 只做静态检查，push 恢复普通 Git 推送；开发时只补仍有必要的目标验证，复用仍适用的结果；完整回归入口保留，PR CI 后置 |
| 复用 DARPA 测试方法 | 将 ISTQB CTFL 的场景设计与覆盖判断接入 DATGS 测试 Skill，并使用 DATGS 的实际入口和例子 |

同日，本人补充两项要求：本次退役的旧测试机制连同无用配置、兼容分支及有效文档入口一起删除；测试前先列完整的真实用例 Checklist，供本人逐项核对。用例写清规则来源、身份与数据前提、真实操作和输入、预期结果及状态/副作用、验证入口与依赖边界，覆盖本次范围内适用的正常、拒绝、边界和失败恢复场景。用户核对状态与测试执行结果分别记录。既有需求、方案或任务说明承载清单，不另建登记系统；当前已启动测试的清单如实标为补记。

2026-10-27，本人授权落实下述测试简化，并复用 DARPA 测试 Skill 中的方法参考；随后要求开独立对话实施，由当前主控监督。已建立并启动[🛠️ DATGS｜测试治理｜按影响选测并复用 ISTQB](conversation://codex/01a17ded-f9e4-7991-bccf-64745a97c175)。10 月 28 日该对话在拦截处暂停；本人批准真实进程修法后，主控核对原工作树无运行测试，直接接续实施与交付，由原独立审阅者复核。主控继续维护[AI4SS Checklist](/semantic/entities/projects/datgs/ai4ss/scope-2026-10-27.md#第-0-项测试分工与本地组合验收)。

已核对 DARPA 的 `write-darpa-tests/SKILL.md`：它通过 `references/istqb-methodology.md` 引用 ISTQB 方法，覆盖等价类、边界值、决策表、状态迁移与覆盖判断。迁入时沿用方法内容和出处，调整 DATGS 的入口与例子；DARPA 保持独立维护。

本次交付包括 Skill 及 references、退役 behavior 登记的全部有效消费者、按改动选测与 Hook、相关治理回归；保留业务断言、DOC001 和按需 Testcontainers。进度以实施对话实际提交及执行结果为准，下面的基线检查保留为实施前证据。

### 10 月 28 日交付状态

**10 月 28 日续核：** 本轮后端核查刷新 `origin/develop` 至 `d229f33e`（Merge #925），确认来源 `8a7e96e9` 已进入目标分支。PR 已合并；本轮没有部署、服务更新或重复运行测试。以下保留提交 PR 时的验证与现场记录。[本轮会话](conversation://codex/01a18048-6c27-7bf3-b916-114a3fc66fdb)

已推送并更新 [PR #925](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/925)，来源 `user/tangshaokun/simplify-test-governance@8a7e96e9`，目标 `develop@9b99620ff4ae873df941331a52e52d1155aa2ae5`。工作树为 `fayu-dev-tsk:/home/tsk/projects/datgs/worktrees/datgs-backend/simplify-test-governance`。最新提交将 325 个测试文件按模块迁移，包含入口与文档同步，共 365 文件、525 行新增、400 行删除；已跟踪工作区干净。此前 `6da5a68f` 完成轻量 Hook，最新真实 commit 继续只运行静态检查，普通 push 成功且未启动测试。独立代码审阅无阻断；尚未合并或部署，原工作树与忽略的日志保留供 PR 修订。

已实现按源码和 fixture 依赖显式选测、静态 commit 与普通 push 的真实 Git 回归，退役 pre-push、push profile、37 份 behavior TOML 与 555 处 marker，迁入 ISTQB CTFL v4.0.1 方法和测试前完整用例要求。`docs/experience/20261028_test_governance_simplification_checklist.md` 含 141 个用户核对框，全部留空；历史部分为补记，后续修法和目录迁移场景在运行前列出。必要修正包括既有测试前提与当前正式合同对齐，以及 Python 3.11 下共享配置的 `typing_extensions.TypedDict` 兼容修复；共享配置使当时的实际业务回归范围扩展至 329 个测试文件。本人明确要求复用仍适用的已测结果，轻量 Hook 与目录迁移均未重复运行 3355 项业务测试。

| 已核对的运行 | 实际结果与边界 |
| --- | --- |
| 模块迁移收集与内容对应 | 3506→3513 项；原业务 3372 个实例全部保留，其中环境 2 项归入治理，一条既有 uuid4 参数的动态 ID 单列。治理 134→143：10 个重命名、12 个新增、5 个旧组实例退役、环境 2 项迁入。329 文件无遗漏，56 条 baseline 仅换路径；收集与静态核对不计运行通过 |
| 本轮治理与代表入口 | 治理首轮 98 passed、5 failed / 59.88 秒；5 项旧路径排序预期修正后定向 5 passed / 0.47 秒。12 个代表实例全部通过 / 36.11 秒，覆盖真实 PostgreSQL/Redis、HTTP、脚本、跨测试 fixture 及确定性装配。日志为 layout-governance.log、layout-governance-order.log、layout-representatives.log |
| 新完整回归范围 | 静态核对 143 治理＋1997 unit＋1356 integration＝3496，external 17，每个非 external 实例恰好一次；未运行完整 CI。harness、AI4SS、Sandbox 三个提供方分别选择 329、58、329 个迁移后文件，unknowns 为空；目录组织没有消除原有共享装配依赖 |
| 轻量 Hook 与显式选测 | 两份治理文件 38 passed / 45.89 秒；参数边界收紧后定向 8 passed / 6.24 秒。两轮有重叠，分别记录；日志 light-hooks-governance.log、light-hooks-arguments.log。最新真实 commit 静态检查通过、push 成功 |
| 代理拓扑修订的真实提交门禁 | 治理 121 passed / 59.74 秒；仅选择代理文件，4 passed / 129.94 秒，形成 37e4997a。seed 3867625857 与首次推送业务阶段相同；完整日志 `.test-impact/proxy-bridge-commit.log` |
| 首次真实推送门禁 | 治理 121 passed / 56.10 秒；严格收集 3476/3493、17 deselected / 5.60 秒；业务 3354 passed、1 failed、17 deselected / 1923.18 秒，push 退出 1。唯一失败为代理 HTTP 参数连接重置，日志 `.test-impact/push-gate.log` |
| gate-6 完整提交门禁 | 治理 121 passed / 45.62 秒；严格收集 3476/3493、17 deselected / 5.96 秒；业务 3355 passed、17 deselected / 1765.78 秒。真实 git commit 退出 0，形成 6a0981d0；严格收集不另计通过数 |
| gate-4 治理阶段 | 121 passed，38.39 秒；规则检查通过 |
| 严格收集 | 3493 项发现、3476 项选中、17 deselected，10.41 秒；收集不计通过 |
| gate-4 业务执行 | 3355 项实际选中；3347 passed、8 failed、17 deselected，2099.43 秒；selected-tests exit 1，提交被拦截 |
| 关停与受污染 API 的修后组合 | 13 passed、1 failed，54.88 秒；保留 3 秒、不误杀和业务断言，无 Popen 警告 |
| 附件容量配置修正 | 默认 200 MiB、显式 150 MiB 覆盖两项通过，1.86 秒；依据既有提交 b0a675bc，未改变生产默认 |
| 真实 Gunicorn 与 Python 辅助进程三实例 | 3 passed，13.42 秒；tracker、spawn 整组退出并释放端口，无关子进程使原组保留，原安全拦截未再现 |
| 真实构造后的完整关停文件与 Copilot API | 14 passed，39.53 秒；seed 464722172，保留原 3 秒、不误杀及业务断言，无警告输出 |
| gate-5 完整提交门禁 | 治理 121 passed / 34.51 秒；严格收集 3476/3493、17 deselected / 5.06 秒；业务 3353 passed、2 failed、17 deselected / 1855.77 秒。停服 13 项和网络 4 项全部通过，门禁仍退出 1 |
| 监督器清理修复与原受污染权限参数 | 11 passed，36.64 秒；seed 851121448，与 gate-5 相同；原并发启动及权限断言保留，无警告输出 |

此前最后未过目标为 `tests/system/test_shutdown_all_script.py::test_force_shutdown_attributes_only_known_helpers_to_owned_listener` 的 `multiprocessing.spawn` 辅助进程参数。对旧构造的单参数取证显示测试失败：`setsid()` 成功，`execve("/usr/bin/bash", ...)` 返回 `EPERM`。采证时间为开发机北京时间 2026-10-28 02:41–02:43，PID 649184。证据在该工作树 `.test-impact/shutdown-spawn-helper-syscalls.log` 第 34、42 行及 `shutdown-spawn-helper-traced-pytest.log`；完整门禁日志为 `.test-impact/commit-gate-4.log`。

本人随后授权主控排查受限日志。**拒绝来源已确认是阿里云 AliHips 的进程拦截。** 开发机 `/usr/local/aegis/globalcfg/AliHips/log/data.3` 第 5232 行记录：`2026-10-28 02:42:28`、`path:/usr/bin/bash`、`pid 649184`、`ppid 647898`、`ope execute`、`action block`；完整命令包含同一工作树的 Python、Gunicorn 命令行名称及 `spawn_main() --multiprocessing-fork` 辅助进程名称，与上述 syscall 证据吻合。同文件第 5099 行（02:03:43，PID 555480）和第 5173 行（02:38:24，PID 640085）记录此前两次同场景拦截。

这条测试用真实进程组验证关停脚本只清理项目自有服务及已知 multiprocessing 辅助进程，并保留无关进程；它通过 `exec -a` 设置测试进程的命令行名称。拦截发生在创建 listener 的 Bash 启动阶段，尚未执行 `shutdown_all.sh`。日志没有给出命中规则编号或具体条件，不能据此认定是某个参数单独触发。系统审计/内核日志确实受权限限制，但最终的 `data.3` 普通 tsk 账号可读；此前遗漏了 AliHips 的 `log/data.N` 文件。测试继续使用普通账号，排查授权没有转化为 root 测试要求。

本人进一步追问具体用例、作者、目的及修法。Git 历史确认上述用例与 spawn 参数于 2026-09-18 的 `f6b5799d` 加入，作者和提交者均登记为 **Codex**；同次提交修改了正式关停脚本，让已知 Python 辅助进程依据父子关系及同组关系归属于项目服务。10 月 22 日 `ee24caa5` 随目录重构将 Gunicorn 入口名从 `server.asgi:app` 改为 `app.asgi:app`。

原用例保护的是无 `app.pid`、服务仍监听端口时的关停合同：本项目服务带 resource_tracker 或 spawn 辅助进程，执行 `shutdown_all.sh --force` 后整组退出；同组带无关 Python 进程时返回失败并保留整组。初版创建真实进程组和监听端口，但把 `sleep 60` 的命令行改成 Python 辅助进程名称，也给监听进程设置 Gunicorn 名称；它覆盖命令行归属与信号清理，真实 Python 辅助进程的创建方式未进入该测试。

本轮之前的默认 commit 只运行治理与 fast，push 再加 API 和 integration-core，均不包含 `tests/system`；只有显式定向执行或完整 ci 等入口会跑到该用例。本次按实际影响扩大选测，gate-4 执行了该文件并首次在本轮记录到拦截；首个 EPERM 出现在添加 PYTHONHOME 修正之前。现存 AliHips 日志中匹配该 spawn 命令的三次拦截均发生在 10 月 28 日；更早的成功执行及安全规则生效时间尚无本轮证据。

主控据此调整此前优先处理安全规则的建议：先修正这组测试的进程构造。本人明确回复“那你改吧”后，已复用已有 Gunicorn 依赖、配置与系统测试启动方式，在临时目录和随机本地端口运行一个真实 Gunicorn worker 与最小 ASGI 应用；通过 `multiprocessing.get_context("spawn").Process` 创建真实子进程，删除这组用例内给 `sleep` 及监听 Python 设置假命令行名称的代码。现有 `tests/support/gunicorn_probe.py` 启动后会自行停止 Gunicorn，不能原样复用于存活场景；新增专用于这三个实例的最小 `shutdown_probe.py`，未增设通用测试框架。

独立只读审阅确认应保留原三种场景：tracker 场景先启动短命 spawn 子进程，检查成功退出并正常 join/close，留下 Python 自动创建的真实 tracker；spawn 场景保持真实子进程及 tracker 存活；无关场景运行由 worker 启动、继承同组的普通 Python 脚本。辅助进程在 ASGI lifespan 启动阶段创建，spawn target 位于模块顶层。前两种执行正式 `shutdown_all.sh --force` 后须退出并释放端口，第三种须返回失败且原 PID 对应的进程保持存活，端口保持监听。除端口就绪外，还须确认 master、worker、辅助进程的实际父子关系、进程组和工作目录；master 启动成功后立即纳入 finally，失败清理只作用于测试创建的进程组并回收 master。无需为了单独启动 tracker 创建命名信号量或共享内存，避免整组 SIGKILL 时它们残留；生产停止识别与同文件既有的三秒用例不变。

该修法已实施并通过独立代码复审；三实例及完整停服文件与原受污染 API 节点的结果见上表，日志为 `.test-impact/shutdown-real-helpers.log`、`shutdown-real-and-copilot.log`。本轮已更新执行前 Checklist，用户核对框继续留空；未单独注入夹具启动失败，不把 finally 源码审查写成该分支运行通过。主机安全策略和正式停服脚本均未改变。

gate-5 的两处失败来自另一条测试资源回收问题：`test_concurrent_app_start_is_rejected` 已完成第二次启动拒绝、原 PID 保持及原实例存活的断言，但 finally 等待 PID 1071078 退出超过 5 秒；随后权限用例的失败精确指向同一 PID 的 Popen ResourceWarning。主控仅给首实例增加独立会话，将 try/finally 提前覆盖启动后的全部操作，finally 清理测试自有 PGID 并 wait 回收；保留原三个断言，生产 supervisor 和权限测试不变。原独立审阅者确认修法与目录锁合同一致，SIGINT、SIGTERM 和超时关停仍由既有专门用例验证。修后组合结果见上表，日志 `.test-impact/supervisor-cleanup-and-permission.log`。

历史完整提交结果见 `.test-impact/commit-gate-6.log`，首次推送失败记录见 `.test-impact/push-gate.log`；后续代理四项修订已通过，最新政策删除 pre-push 并复用仍适用的结果。此前宿主端口路径的代理连接 RST 和更早的附件迁移 ResourceWarning 仍未独立定因；完整 `ci` 入口、外部真实服务/模型及多 PR 组合验收未运行。

### 10 月 28 日：按通用底座和应用查看测试

本人提出测试主要应围绕基础 harness 和衍生应用，询问目前模块是否清楚。主控读取当前工作树的 Agent 模块规则、源码目录及测试入口后判断：源码已有通用底座与应用的划分，测试目录和公共准备尚未完全对齐。

现有 `app/modules/agent/AGENTS.md` 要求 `harness/` 不依赖 `applications/`、`sessions/` 或 `bootstrap.py`；会话、Sandbox、附件属于底座外围的共享能力，Chat、审验、写作、AI4SS 各自承载业务。迁移前测试以 unit、integration、api、system 为第一层，`agent_runtime` 混有应用专属用例。根 `tests/conftest.py` 的 `pytest_configure` 每次注册所有应用，共享 `config.py` 也引用审验助手与写作体裁，仍有实际跨应用依赖；本次目录整理保留该装配语义。

本人随后给出 `support/`、`harness/{unit,integration/api}`、`apps/{ai4ss,review}/{unit,integration/api}` 与 `e2e/` 的模块优先目录草图。采用该方向；按现有生产边界补充 `shared/` 容纳会话、Sandbox、附件、用户权限及数据库等公共模块，`governance/` 保留测试工具本身的回归。`support/` 只放复用的准备和清理工具，业务 fixture 就近放在对应应用 conftest，e2e 留给完整用户流程。[pytest 已有按目录限定 fixture 的机制](https://docs.pytest.org/en/stable/reference/fixtures.html)，无需另建框架。

已由独立审阅者只读盘点 329 个测试文件：review、write 各归对应应用；research 已有源码归属为 AI4SS，迁入 apps/ai4ss；聊天、学术检索、调查与演示文稿工具归 apps/chat；现存 autowrite、commerce、qt、knowledge 继续保留自身应用。agent_runtime 混有多应用，必须逐文件按断言对象分配，只有通用执行、工具管理、重试和上下文归 harness。会话和上传 API、持久化归 shared/sessions；附件与 Sandbox 分别归 shared/attachments 和 shared/sandbox。system 中的启停、脚本和运行依赖测试归对应模块 integration，保留 process/docker 标记；不改名成 e2e。

本人确认“整理一下”后，已在同一 PR 实际迁移 325 个文件，保留另外 4 个原治理文件；删除旧层级目录的 10 个空占位。新增 `tests/README.md` 作为模块入口，同步分组命令、56 条 baseline 路径、跨测试导入、Path(__file__) 相对资源和当前文档。没有新增兼容转发或持久路径映射。根 conftest、support、resources、pyproject 与生产代码没有本轮改动，两个收集期消费者 test_dynamic_subagent_model_routing、test_tool_localization 的原参数集合保持；共享数据库、Redis、身份设施仍复用一份。当前没有完整用户旅程用例，不创建空 e2e 目录。

运行入口按真实模块目录发现：unit 与 fast 选择相同非 external 单元测试，前者串行、后者并行；integration 包含其中的 api，进程与容器用例按原标记串行。ci 为 governance、fast、integration，API 不重复运行。server、contract、system、integration-core 及已无成员的 special 组删除；显式空组拒绝执行，避免空参数退化为全仓测试。原业务测试输入、断言、marker 和超时均保留，验证结果见上表。目录整理完成，公共装配的依赖收敛仍需结合后续底座开发另行处理。

影响分析与目录组织分别负责识别实际依赖和方便查找测试：Git diff 确定 changed files，Python import 反向依赖及 fixture 使用关系找消费者；删除、重命名结合历史源码。conftest 变化覆盖其作用域，运行依赖与 Pytest 配置变化按公共范围处理。动态加载、运行时配置等静态关系不足时在报告列出 unknowns，由显式 --test 补真实消费者，不依靠手工登记模块表推断覆盖。

### 10 月 28 日：成熟项目的 Hook、CI 与目录参考

本人要求跳过已经测试过的部分，并提出“commit 低成本静态检查、push 可选快速测试、PR CI 统一回归、集成环境验证组合”的分工，要求核对 FastAPI 等维护项目的实际做法。核对后本人明确选择“先缩轻本地 Hook，CI 后置”，进一步明确删除 pre-push；已落实到 PR #925。同日进一步授权存量目录整理，已按上述模块结构实施。以下为当日读取官方仓库的对照依据。

| 项目与固定版本 | 本地提交与 CI | 测试目录实例 |
| --- | --- | --- |
| FastAPI `79cab5bed28b24d92c185d236feb33f5783dfeb3` | [提交配置](https://github.com/fastapi/fastapi/blob/79cab5bed28b24d92c185d236feb33f5783dfeb3/.pre-commit-config.yaml) 包括 Ruff、类型及文件检查；[CI](https://github.com/fastapi/fastapi/blob/79cab5bed28b24d92c185d236feb33f5783dfeb3/.github/workflows/test.yml) 在 PR、主分支 push 和定时任务运行系统/Python/依赖矩阵，并按路径判断测试任务是否需要执行 | [tests](https://github.com/fastapi/fastapi/tree/79cab5bed28b24d92c185d236feb33f5783dfeb3/tests) 按功能组织，如 `test_dependency_cache.py`、`test_request_params/`、`test_tutorial/`，另有性能目录 |
| Pydantic AI `ca2e78a9c192d55203f1e993ac280c877f0f611e` | [贡献规则](https://github.com/pydantic/pydantic-ai/blob/ca2e78a9c192d55203f1e993ac280c877f0f611e/AGENTS.md#when-to-verify) 明确本地针对性验证，仓库级类型、测试、覆盖率交给 CI；[提交配置](https://github.com/pydantic/pydantic-ai/blob/ca2e78a9c192d55203f1e993ac280c877f0f611e/.pre-commit-config.yaml) 主要为静态检查，也有定向 CLI 帮助输出校验；[CI](https://github.com/pydantic/pydantic-ai/blob/ca2e78a9c192d55203f1e993ac280c877f0f611e/.github/workflows/ci.yml) 根据改动分类，并区分 PR 与 merge queue 的矩阵范围 | [tests](https://github.com/pydantic/pydantic-ai/tree/ca2e78a9c192d55203f1e993ac280c877f0f611e/tests) 分为 `harness/`、客户端 `clai2/`、`models/`、`graph/`、`evals/`、`durable_exec/` 等 |
| pytest `a7b2446ee41a7298d3a0bc22c52f3b8bacae1566` | [提交配置](https://github.com/pytest-dev/pytest/blob/a7b2446ee41a7298d3a0bc22c52f3b8bacae1566/.pre-commit-config.yaml) 为 Ruff、类型、拼写及文档规则；[CI](https://github.com/pytest-dev/pytest/blob/a7b2446ee41a7298d3a0bc22c52f3b8bacae1566/.github/workflows/test.yml) 构建包并执行多系统/Python/插件矩阵 | [testing](https://github.com/pytest-dev/pytest/tree/a7b2446ee41a7298d3a0bc22c52f3b8bacae1566/testing) 包括 `python/`、`logging/`、`io/`、`plugins_integration/` 与功能测试文件 |

应用级参考为 FastAPI 官方全栈模板 `f4bcfaba7c85be3c6332cc74a20819f586dcdbc6`：[后端 CI](https://github.com/fastapi/full-stack-fastapi-template/blob/f4bcfaba7c85be3c6332cc74a20819f586dcdbc6/.github/workflows/test-backend.yml) 启动 PostgreSQL、迁移并测试；[Playwright CI](https://github.com/fastapi/full-stack-fastapi-template/blob/f4bcfaba7c85be3c6332cc74a20819f586dcdbc6/.github/workflows/playwright.yml) 已在 PR 阶段构建组合、运行浏览器测试并上传报告。因此关键端到端流程可以进入 PR CI，发布前再验证部署与具体环境。

主控判断：上述分工适合 DATGS。当前 commit 与 push 同时执行较大回归偏重；先前只去掉固定手动预跑，没有消除两个 Hook 之间的重复。建议 commit 保留格式、静态和测试规则检查，worktree 按改动执行相关测试，push 不重复运行结果仍适用的测试，长期由 PR CI 统一验收。此前远端 CI 被明确后置，当前只有本地 `ci` 命令；过渡期仍需在 PR 留下对应代码版本和测试范围，合入前完成必要回归。目录以通用底座和各应用为主、跨模块流程另列，避免每个应用重复验证相同底座合同。

复用结果应核对测试本身、被测实现、共享 fixture、依赖和环境是否仍适用；变化或已知失败需要重跑对应范围。统一 CI 验证提交与受控环境，和本地相同来源的重复运行承担不同责任。没有把当前实现描述为已具备自动结果复用缓存，也未为本轮新增缓存登记系统。

## 2026-10-27 AI4SS 开工时重提测试分工

本人认为每个 worktree 复制一套完整开发容器过于繁琐，撤回该准备方向；重提各 worktree 直接向最终目标分支提 PR，在本地集成分支集中实际测试，并询问 worktree 内测试是否应简化。10/23 已确认的交付流程见[DARPA 开发环境](/semantic/entities/projects/darpa-dev-environment.md)，当前通用规则见[开发协作](git://lifekernel/be48e26e6e905d2317c4d4f7e5f8f56a3059ab36/.agents/development.md)。这里“本地”沿用开发机上的 Git 工作区含义，本轮没有改换主机。

Jarvis 建议按下面的责任分配精简，保留每个主题对自身改动的验证：

| 位置 | 验证内容与停止条件 |
| --- | --- |
| 任务 worktree | 从业务用例确定本次改动的预期，执行相关静态检查、规则/状态测试；涉及数据库、Redis、接口或文件真实语义时，跑相应集成用例。共享合同改变时补受影响消费者。相同代码与适用环境已有结果时，省去无新增验证价值的手动重复运行 |
| 提交与 PR 更新 | commit 围绕本次提交，push/PR 围绕累计改动选择验证范围；Hook 与手动入口各有明确触发条件。具体 profile 和脚本尚需调整，不把提 PR 绑定到共享实例可用性 |
| 本地临时集成分支 | 从最新最终目标分支与选定 PR 构造组合，记录前后端来源，在一套允许使用的验收环境中完成产品交互、后台执行、真实模型与文件流程及必要组合回归。验收期间固定组合，发现问题回来源修复后更新组合 |

临时集成分支的做法对应 [Git 官方工作流](https://git-scm.com/docs/gitworkflows#_throw_away_integration)。主题分支继续以最终目标分支为基线，组合验收不改变各 PR 的来源；共享实例更新串行，其他 worktree 继续开发。开发位置、合并和服务更新授权沿已有规则执行。

现有 Testcontainers 可继续按用例提供临时 PostgreSQL、Redis；各 worktree 无需默认启动完整前后端与后台服务。需要直接观察页面或复杂运行行为的主题，按该项验证需要临时启动相应服务。完整 Docker 编排不再是 AI4SS 的开工前置条件。

**实施前核对：** 10/27 静态读取后端 `origin/develop@17ecc5e6`，`quality_gate.py:26` 将 commit 定义为 governance + fast，push 定义为 governance + fast + API + integration-core；`:121` 执行 behavior-traceability。`write-datgs-tests/SKILL.md` 要求 behavior TOML、marker 和提交/推送前固定手动命令。10/24 的用例优先及退役登记方向当时尚未实施，随后按上方授权交给独立对话处理。

## 2026-10-24 业务用例优先的决定与改稿

汤少坤明确决定：去掉独立的 behavior 登记机制，从功能源头建立业务用例，再据此设计测试；计划下周回到 DATGS 优化现有 Skill。此决定替代下文 9 月引入独立行为目录、marker 和代码锚点的后续维护方向。

当时仅整理了替换草稿，尚未修改开发机的 Skill、业务测试或门禁；后续实施状态见上方。此次接续范围为 DATGS。关于行业实例与实际运行，直接复用[FastAPI 测试源码实例与一次实际运行](/semantic/concepts/engineering/fastapi-testing.md)。

用例在需求或方案阶段就应出现：谁在什么条件下执行什么动作，预期返回什么、状态怎样变化、失败时保留什么。测试 Skill 接着把这些例子分配到合适的测试入口、数据和断言。已有需求或设计就在原处补足；简单改动在任务说明中写清，不增加用例登记文件、专用 ID 或新的校验体系。

当时的替换草稿已由本次实施接续，完整规则统一维护在 DATGS 仓库 `.agents/skills/fayu-team/write-datgs-tests/SKILL.md` 及其 references。原草稿留在 Git 历史；这里保留决定和依据，避免与实际 Skill 重复维护。

保留的要求包括：从真实业务规则设计用例、沿实际消费者补充回归、在合适层级验证公开结果，以及全测试的 Given/When/Then docstring（DOC001）。研究项目访问范围的四条真实 PostgreSQL 用例 `tests/integration/research/test_access_service.py` 用作迁移实例。

## 2026-09 至 10-23 历史记录

2026-10-23 已核实下文测试治理成果经整理提交进入 PR #765，并回收旧 `datgs-backend-test-governance` 工作树；原分支和忽略的依赖锁文件保留，当前主仓重构现场保持原样。交付映射与恢复位置见[开发机工作树回收记录](/episodic/2026/10/23/investigations/git-worktrees/2026-10-23-development-disk-audit.md)。以下保留治理决策与实现过程。

### 2026-09-12 已确认目标

汤少坤在 2026-09-12 明确确认，DATGS 测试治理的目标不是继续堆积零散测试，而是形成以下闭环：

1. 在提交前或 push 前自动执行测试；
2. 自动化流程同时运行生产代码测试和测试规范审计，使测试本身也接受验证；
3. 测试规范必须成为团队门禁，而不是仅供参考的文档；
4. `write-datgs-tests` Skill 提供清晰的分层测试编写指导，覆盖当前已有原则和本轮审阅补出的权限矩阵、用例设计、风险追踪、失败副作用、并发幂等、迁移、可靠性与门禁规则；
5. 不通过断言 Prompt 自然语言句子验证 Agent 行为。Prompt 测试应转向结构化合同、能力装配、权限、阶段政策和实际运行行为。

### 2026-09-12 实现状态

截至 2026-09-12，DATGS 测试治理已在隔离 worktree `/home/tsk/projects/datgs-backend-test-governance`、分支 `codex/datgs-test-governance` 完成本地闭环实现，基线为 `origin/develop@0ace66b8`，分支领先 5 个提交：

- `8aa198b0`：风险驱动、权限、Prompt/Eval 分工和分层测试规范；
- `e5cf0d17`：测试审计器、稳定 baseline、JSON 输出及审计器自身测试；
- `747668b6`：`audit`、`commit`、`push`、`ci` 统一门禁 profile；
- `d233088c`：仓库管理的 pre-commit、pre-push Hook 和安装管理脚本；
- `1842d589`：存量脆弱测试迁移、真实写作权限 API 合同及门禁稳定性修复。

Pytest 中已删除本轮识别到的 Prompt、Skill、工具说明和模型自然语言内容断言，审计器补充了 `_render_definition_prompt` 间接渲染识别；Prompt 质量明确转交 Agent Eval。写作 API 测试已迁入正式 `create_app()` 和真实权限方案，拒绝身份使用非空且不含写作权限的方案，并验证 403 后领域创建调用为零。

审计 baseline 已收缩为 60 个存量 allowance：`PRIVATE001` 46 个 scope、`TEXT001` 14 个 scope；完整审计只有 9 项 `READ001/READ002` 可读性 advisory，没有 error。门禁还增加了基础设施组 120 秒启动预算，以及动态二进制参数的稳定 Pytest ID 插件，分别修复 Testcontainer setup 假超时和 xdist worker collection mismatch。

提交后的 `push --base origin/develop` 已通过：治理测试 39 项、fast 1262 项、API 166 项、integration-core 82 项；integration-core 另有 124 项按 profile 的 Docker/process/serial/external 规则排除。

### 2026-09 后续实施方向

1. 2026-09-13 已把 5 个治理提交以 `cherry-pick --no-commit` 展开到开发机日常目录 `/home/tsk/projects/datgs-backend`，全部改动仅作为未提交工作区内容供汤少坤 review。
2. 开发机日常仓库已把本地 `core.hooksPath` 配置为 `.githooks`；其他开发者仍需通过仓库命令显式安装 Hook。
3. 新增或修改测试继续执行“改动文件零违规、baseline 只能下降不能上升”；逐模块清偿剩余 46 个私有实现 scope 和 14 个语义文案 scope。
4. 后续权限测试继续补认证缓存失效、横向/纵向越权、多租户隔离、资源状态和批量操作，不把 operation code 字段替身当作真实权限证明。
5. 高风险纯逻辑再按风险引入分支覆盖和少量变异测试，不设置缺乏依据的全仓行覆盖率目标。

### 2026-09 远程 CI 范围决定

- 汤少坤在 2026-09-12 明确决定，远程 CI、Codeup Required Check 和供应商流水线本轮暂不实施；仓库仅保留 `ci` profile 作为未来统一调用入口，不能把当前 Hook 描述成不可绕过的远端合并门禁。

### 2026-09-13 人类可理解性复审

汤少坤指出当前 Skill、治理测试和 `*.case` 对人类开发者不够直观。复审确认：`*.case` 是只供审计器测试读取的 Python 源码样例，不会作为业务 Pytest 用例执行；治理测试会把它复制成临时 `.py` 文件，验证反模式能被命中、合法写法能被放行。当前目录没有说明文件，扩展名也未表达“Python 审计夹具”，需要补充人类入口、端到端需求示例和命名说明。

复审还发现一个实质缺口：`quality-gates.md` 要求每条审计规则至少有命中例、放行例、边界和报告合同测试，但现有 `tests/resources/test_audit_cases/` 与 `test_audit_tests.py` 只显式覆盖 `PROMPT001`、`API001` 至 `API004` 和 `PRIVATE001`。`ASYNC*`、`SOURCE*`、`TEXT001`、`NET001`、`PRIVATE002`、文件语法与可读性规则尚无对应成对用例，因此目前只能称为可运行的本地门禁，不能称为审计规则自身已经完整闭环。

另有三项待简化：Skill 与六份 reference 重复陈述核心禁令，缺少面向人的最短阅读路径；`profile + --group` 接口导致 `push --group unit` 这类 profile 实际被忽略的命令；Skill 展示的手动 `commit`、`push` 命令没有解释 `--staged`、`--base` 与 Hook 实际语义的差异。开发目录仍保持未提交、未暂存，未安装 Hook。

汤少坤进一步明确，测试 Skill 应以一棵从业务需求进入的 Workflow 决策树作为人类入口，显式呈现是否需要测试、身份选择、权限与归属维度、测试层级、用例组合、副作用以及门禁执行等决策；`*.case` 属于修改审计器时才需要理解的治理实现细节，不应进入普通业务开发者的主流程。现有身份基础设施提供匿名客户端，以及成员、管理员、超级管理员三个便捷身份，以及用于创建任意数量和状态身份的工厂；这些身份由 Pytest fixture 写入 PostgreSQL 测试容器，并非容器预置的固定账号。普通授权测试使用直接身份上下文，只有 Token、登录和认证缓存生命周期测试才通过真实登录入口。

2026-09-13 已按“业务规则 → 风险场景 → 层级与身份 → 测试 → 审计 → 门禁”重写开发目录中的 Skill 主入口和 UI prompt，明确当前范围不含远程 CI、发布和生产监控；权限参考改为 Actor、Permission、Resource、State、Action 决策模型，并说明标准角色 fixture、任意身份工厂和真实登录的选择边界；门禁参考区分测试设计、Pytest、审计器和门禁职责，补充完整 rule ID 目录和 `*.case` 说明。Makefile 的分层命令已改为直接使用 `--group`，移除误导性的 `push --group`、`ci --group` 和当前未实施的 `test-gate-ci` 目标。

审计器自身测试已从部分规则扩展为全部 19 个 rule ID 的命中或专用验证，并为常规规则提供相近合法样例；新增 `tests/resources/test_audit_cases/README.md`。新增测试暴露并修复了 `READ002/READ003` 把函数 scope 错报为 `<module>` 的定位缺陷。验证结果：Skill quick validation 通过，完整治理门禁 47 项通过，全仓审计无 error、保留 9 项 advisory，commit 等价门禁的 fast 组 1270 项通过。开发目录仍无暂存、无提交，Hook 未安装。

汤少坤进一步指出，开发者本人不应被要求预先知道 DATGS 的全部模块和依赖；测试 Workflow 必须先完成变更影响分析。Skill 已增加首步“确定影响范围”，要求从业务入口沿调用链定位被修改行为、直接消费者、下游依赖、共享 schema/错误码/数据库/Redis/Celery/事件/文件和已有测试，并输出“变更行为 → 公开入口 → 受影响消费者 → 共享状态或协议 → 回归测试”。`test-design.md` 同步增加按合同变化选择回归范围的规则，不维护容易过期的人工模块清单。现有测试具备完整层级和若干良好跨层案例，但此前没有按每次变更生成影响映射，因此不能整体声称符合新 Workflow。

### 2026-09-14 行为追溯与影响分析

开发目录已新增 `tests/behaviors/*.toml`、Pytest `behavior(id)` marker 和 `scripts/test_impact.py`。人工只维护权限、安全、跨模块公开合同、共享状态或协议、高代价回归等稳定业务事实，以及证明合同的测试 marker；Python import 关系和 `.test-impact/reports/current.md`、`current.json` 由脚本生成，报告不进入 Git。首批目录覆盖认证、研究权限、审验平台权限和写作任务，共 12 个行为、21 条测试证据，不代表全仓行为已经完成迁移。

影响分析从变更生产模块沿反向 import 找到消费者和测试，再通过相同 behavior ID 补入依赖注入等静态 import 无法直接发现的合同测试。报告记录生产文件和测试的选择理由，并明确声明动态导入、数据库、Redis、Celery、事件、文件和运行时 Coverage context 仍是未知边界；影响结果只扩大和解释回归范围，不缩小 commit/push profile。

`scripts/test_gate.py` 已把行为追溯纳入治理门禁，并在 `--staged`、`--base` 或 `--changed-file` 存在时生成影响报告。Skill 和测试设计、门禁参考已写明记录位置、维护时机和命令。治理机制自身测试增至 53 项。

完整本地 push profile 在修正 6 处不存在的 Starlette `HTTP_422_UNPROCESSABLE_CONTENT` 常量后通过：governance 53 项、fast 1276 项、API 166 项、integration-core 82 项；全仓审计仍为 0 error、9 advisory。

当前开发分支为 `private/tangshaokun/20260912_fix_write_task_admin_access`。2026-09-14 已 rebase 到 `origin/develop@906092b2`。测试治理改动随后提交为 `88b28748 test: establish local quality gates and behavior traceability`，分支相对 `origin/develop` 领先 1 个提交，工作树干净，尚未 push。仓库已包含 `.githooks/pre-commit`、`.githooks/pre-push` 和安装脚本，但开发机当前未配置 `core.hooksPath`，因此 Hook 尚未实际启用。rebase 后恢复改动时仅在 `tests/unit/agent_runtime/test_default_tool_contracts.py` 和 `tests/unit/agent_runtime/test_diagram_capabilities.py` 发生预期冲突。

2026-09-14 又完成并提交人类可理解性重构：`6b06c5d1 refactor(test): clarify governance tooling and rules`。四个治理脚本现集中在 `scripts/test_governance/`，分别命名为 `check_test_rules.py`、`quality_gate.py`、`change_impact.py`、`manage_hooks.py`；治理测试从 `tests/unit/governance` 独立到 `tests/governance`。审计样例已从平铺的 `*.case` 改为按 Rule ID 分组的 `tests/governance/fixtures/test_rules/<RULE_ID>/{reject,allow}_*.py.fixture`，并新增人类规则总表及同步测试。`audit` profile 改名为 `governance`，baseline 改名为 `.test-rule-baseline.json`，Hook、Makefile、Skill 和当前文档入口均已同步。完整 push profile通过：治理 54 项、fast 1229 项、API 166 项、integration-core 82 项；全仓规则检查为 0 error、9 advisory。暂存区 commit profile也通过。分支相对 `origin/develop` 领先 2 个提交，工作树干净，尚未 push，Hook 仍未安装。

冲突已按远端功能优先解决：`test_diagram_capabilities.py` 保留绘图专家装配 `view_image` 的新合同并删除 Prompt 文案断言；`test_default_tool_contracts.py` 保留重构后的公开工具 schema 和运行分类测试。实际工作区重新通过完整本地 push profile：治理 53 项、fast 1282 项、API 166 项、integration-core 82 项；全仓审计仍为 0 error、9 advisory。`server/` 相对 `origin/develop` 没有未提交差异。隐藏风险仍有三项：远端新增的 Prompt 路由、图片 Markdown 和源文件/PNG 交付语义在删除字符串断言后尚无 Agent Eval 接替；新的 Sandbox 图片访问与多图限制属于高风险稳定行为，但首批 `tests/behaviors` 目录尚未登记；影响分析会因中央装配模块反向传播产生较宽的回归范围，单改绘图专家定义会扩张到 205 个生产文件和 134 个测试，属于保守误报，不能保证没有漏测。Sandbox Dockerfile 的字体安装变化未执行真实镜像构建验证。rebase 前的完整工作区快照暂保留在 `stash@{0}` 作为回滚备份。

### 2026-09-14 结构化测试合同门禁

汤少坤最终决定，结构化测试 docstring 不是只用于 `@pytest.mark.behavior(...)` 的重要合同测试，而是所有 Pytest 测试函数和方法的统一要求；缺失或结构错误按 `DOC001 error` 处理，不降级为 warning。合同格式要求有内容且顺序正确的 `Given:`、`When:`、`Then:`，`Boundary:` 仅在真实应用、数据库、缓存、文件、外部协议替身、Docker 或跨进程边界影响证明能力时可选填写。静态规则只验证结构，不假装判断自然语言质量。

1174 个 DOC001 缺口已全部清零：其中 1086 条由三个并行子智能体按互斥模块范围迁移，另 88 条在上一提交完成。三个分组均验证去除 docstring 后的 AST 与修改前一致，确认没有改变测试逻辑。`.test-rule-baseline.json` 已删除全部 DOC001 allowance，只保留 43 个 `PRIVATE001` scope、13 个 `TEXT001` scope，分别对应 63 和 16 条历史违规。

批量 docstring 迁移暴露出“改动文件完全禁用所有 baseline”会迫使无关改动同时清理其他历史债务。门禁已改为：DOC001 对改动文件保持绝对严格；其他 error 按 `规则 + 文件 + 测试 scope + 数量` 精确匹配既有 allowance，新 scope 或数量增长仍阻断。这样维持不新增债务，同时不把无关历史重构强加给当前改动。

行为目录进一步升级为 schema v3，除 Given/When/Then、触发入口、风险和非代码依赖外，每条稳定合同还登记少量可经 AST 验证的公开 `code_anchors`；影响分析可在锚点模块或反向消费者变化时选择该行为的全部测试证据。首批目录仍为 21 个行为、30 条 Pytest 证据。

开发分支新增三个提交：`a5408d58 test: require structured test contracts`、`0604c127 test: bind behavior contracts to code anchors`、`97c8ff1c test: document all pytest contracts`。分支相对 `origin/develop@906092b2` 领先 5 个提交，工作树干净且尚未 push。完整本地 push profile 已通过：governance 66 项、fast 1233 项、API 166 项、integration-core 82 项；最终 staged commit 门禁在 baseline 修正后通过 governance 67 项和 fast 1233 项。最终规则报告只有 5 条 READ001、6 条 READ002 warning，没有 error。开发机本地 `core.hooksPath=.githooks` 已生效。
