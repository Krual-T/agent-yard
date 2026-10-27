---
type: Note
title: DATGS 自动化测试与团队门禁治理
description: 已授权独立对话实施按影响选测、业务用例优先、退役 behavior 登记及复用 DARPA 的 ISTQB 方法；主控跟进并审查验证与交付
tags: [work, datgs, testing, pytest, quality-gate]
status: stable
generated:
  by: process:codex
  at: 2026-10-24T10:55:26+08:00
sources:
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
| 按改动选择测试 | commit 按暂存改动、push 按 PR 累计改动及全部引用更新确定范围，选中的测试实际执行；真实失败能阻止提交或推送 |
| 去掉重复登记 | 退役 behavior TOML、marker 及有效消费者；业务用例继续由需求和实际测试表达，保留原有业务验证 |
| 取消固定手动预跑 | Hook 启用时自动执行门禁；手动入口用于排查或未安装 Hook 的情况，完整回归入口保留 |
| 复用 DARPA 测试方法 | 将 ISTQB CTFL 的场景设计与覆盖判断接入 DATGS 测试 Skill，并使用 DATGS 的实际入口和例子 |

2026-10-27，本人授权落实下述测试简化，并复用 DARPA 测试 Skill 中的方法参考；随后要求开独立对话实施，由当前主控监督。已建立并启动[🛠️ DATGS｜测试治理｜按影响选测并复用 ISTQB](conversation://codex/01a17ded-f9e4-7991-bccf-64745a97c175)。实现、验证和交付由该对话负责，主控维护[AI4SS Checklist](ai4ss-development-plan.md#第-0-项测试分工与本地组合验收)并审查结果。

已核对 DARPA 的 `write-darpa-tests/SKILL.md`：它通过 `references/istqb-methodology.md` 引用 ISTQB 方法，覆盖等价类、边界值、决策表、状态迁移与覆盖判断。迁入时沿用方法内容和出处，调整 DATGS 的入口与例子；DARPA 保持独立维护。

本次交付包括 Skill 及 references、behavior 登记的全部有效消费者、按改动选测与 Hook、相关治理回归；保留业务断言、DOC001 和按需 Testcontainers。进度以实施对话实际提交及执行结果为准，下面的基线检查保留为实施前证据。

## 2026-10-27 AI4SS 开工时重提测试分工

本人认为每个 worktree 复制一套完整开发容器过于繁琐，撤回该准备方向；重提各 worktree 直接向最终目标分支提 PR，在本地集成分支集中实际测试，并询问 worktree 内测试是否应简化。10/23 已确认的交付流程见[DARPA 开发环境](../darpa-dev-environment.md)，当前通用规则见[开发协作](../../../.agents/development.md)。这里“本地”沿用开发机上的 Git 工作区含义，本轮没有改换主机。

Jarvis 建议按下面的责任分配精简，保留每个主题对自身改动的验证：

| 位置 | 验证内容与停止条件 |
| --- | --- |
| 任务 worktree | 从业务用例确定本次改动的预期，执行相关静态检查、规则/状态测试；涉及数据库、Redis、接口或文件真实语义时，跑相应集成用例。共享合同改变时补受影响消费者。相同代码与适用环境已有结果时，省去无新增验证价值的手动重复运行 |
| 提交与 PR 更新 | commit 围绕本次提交，push/PR 围绕累计改动选择验证范围；Hook 与手动入口各有明确触发条件。具体 profile 和脚本尚需调整，不把提 PR 绑定到共享实例可用性 |
| 本地临时集成分支 | 从最新最终目标分支与选定 PR 构造组合，记录前后端来源，在一套允许使用的验收环境中完成产品交互、后台执行、真实模型与文件流程及必要组合回归。验收期间固定组合，发现问题回来源修复后更新组合 |

临时集成分支的做法对应 [Git 官方工作流](https://git-scm.com/docs/gitworkflows#_throw_away_integration)。主题分支继续以最终目标分支为基线，组合验收不改变各 PR 的来源；共享实例更新串行，其他 worktree 继续开发。开发位置、合并和服务更新授权沿已有规则执行。

现有 Testcontainers 可继续按用例提供临时 PostgreSQL、Redis；各 worktree 无需默认启动完整前后端与后台服务。需要直接观察页面或复杂运行行为的主题，按该项验证需要临时启动相应服务。完整 Docker 编排退出 AI4SS 的开工前置。

**实施前核对：** 10/27 静态读取后端 `origin/develop@17ecc5e6`，`quality_gate.py:26` 将 commit 定义为 governance + fast，push 定义为 governance + fast + API + integration-core；`:121` 执行 behavior-traceability。`write-datgs-tests/SKILL.md` 要求 behavior TOML、marker 和提交/推送前固定手动命令。10/24 的用例优先及退役登记方向当时尚未实施，随后按上方授权交给独立对话处理。

## 2026-10-24 业务用例优先的决定与改稿

汤少坤明确决定：去掉独立的 behavior 登记机制，从功能源头建立业务用例，再据此设计测试；计划下周回到 DATGS 优化现有 Skill。此决定替代下文 9 月引入独立行为目录、marker 和代码锚点的后续维护方向。

当时仅整理了替换草稿，尚未修改开发机的 Skill、业务测试或门禁；后续实施状态见上方。此次接续范围为 DATGS。关于行业实例与实际运行，直接复用[FastAPI 测试源码实例与一次实际运行](../../research/testing/2026-10-24-fastapi-code-examples.md)。

用例在需求或方案阶段就应出现：谁在什么条件下执行什么动作，预期返回什么、状态怎样变化、失败时保留什么。测试 Skill 接着把这些例子分配到合适的测试入口、数据和断言。已有需求或设计就在原处补足；简单改动在任务说明中写清，不增加用例登记文件、专用 ID 或新的校验体系。

### 现有 Skill 的具体删改

| 位置 | 改稿内容 |
| --- | --- |
| 功能需求与技术方案的入口 | 下周核实 DATGS 实际使用的上游 Skill/AGENTS，在开始实现前提取或补足业务用例；测试 Skill 复用已有用例 |
| `write-datgs-tests/SKILL.md` | 将“实现前明确用例”放到入口，删除 behavior TOML、marker、锚点登记指令；保留按实际调用链确认影响范围 |
| `references/test-design.md` | 删除重复的行为追溯说明，补上用例到测试边界、fixture 和断言的完整实例；保留等价类、边界值、决策表和状态迁移等已有方法 |
| `references/quality-gates.md` | 删除行为追溯职责与命令；Hook 已启用时，由提交、推送触发相应 profile，移除固定的手动预跑流程 |
| 主入口与 references 中的示例 | 按当前 `app/` 结构核对路径、入口和命令；使用现有真实测试和固定版本的开源实例 |

全测试强制 GWT docstring 是 9 月单独确认的 `DOC001` 约定，本次草稿仍沿用。是否精简该规则，后续结合测试可读性单独复审；它与移除 behavior 登记分别处理。

### `SKILL.md` 替换草稿

下面正文供同步退役追溯机制时替换现有入口；其中 references 路径相对于开发机的 Skill 目录。

````markdown
---
name: write-datgs-tests
description: 为 DATGS Python 后端新增功能、修复缺陷或评审变更时，从业务用例设计和编写 pytest 测试，并选择回归范围与本地门禁。
---

# DATGS 测试

## 实现前先明确用例

读取适用的 AGENTS、相关需求或设计、业务入口、最接近的测试及共享 fixture。先写清本次功能的具体例子：

调用者与前置状态 → 操作及输入 → 预期结果、最终状态和副作用。

按功能实际涉及的规则考虑正常路径、拒绝路径、输入边界、状态变化及失败恢复。结果由多项条件决定时，使用决策表选择有意义的组合。预期来自业务规则；影响实现的关键规则缺失时，先澄清该规则，同时继续独立部分。

用例补在已有需求、方案或当前任务说明中。已有明确用例就直接复用。实现前说明每类用例准备通过哪个入口验证、复用什么测试数据、观察什么结果。

沿实际调用链确认直接消费者、依赖注入装配，以及数据库、Redis、Celery、事件、文件或外部协议关系。共享合同变化时，把受影响的消费者纳入回归。

## 按用例选择测试对象

| 需要验证的内容 | 测试入口与依赖 |
| --- | --- |
| 纯计算、校验、业务决策或状态转换 | 直接调用承载规则的公开函数或 Service；使用可控制的输入 |
| SQL 查询、持久化、事务、锁或缓存语义 | 调用实际 Service/Repository，使用对应真实测试基础设施，归入集成测试 |
| HTTP 参数校验、认证授权、应用装配、响应和错误映射 | 通过正式 FastAPI 应用与共享客户端请求 |
| 任务投递、事件、外部协议或跨进程流程 | 在涉及的真实边界验证生产者、消费者与失败结果；依赖选择遵守相应 reference |

将复杂业务分支放在能验证它们的较小边界；API 测试补充请求、身份、装配和响应合同。按每层承担的职责分配用例。

新 Service 在方案中写清公开入参、返回值、错误和状态变化，优先复用现有类型及依赖入口。需要替换不可控依赖时，使用清晰的注入边界，并在其真实实现上验证协议或持久化语义。抽象接口按业务和依赖需要引入。

## 编写测试

- 复用现有异步客户端、数据库隔离、身份和对象工厂；根据业务关系显式准备数据。
- 每条测试围绕一个主要动作，名称写明决定结果的条件与预期结果；相同步骤和断言的输入组合可参数化。
- 断言返回结果、最终状态及必要副作用；拒绝或失败路径按风险检查资源保持、事务回滚、敏感数据和任务投递。
- 数据变更通过重新读取状态验证，选择能发现实际未生效操作的观察方式。
- 遵守当前测试规则，包括 DOC001 的结构化 Given/When/Then 要求；具体政策只在对应 reference 维护。
- Pytest 验证确定性的装配、权限、状态和协议；模型质量按 Agent Eval 流程验证。

真实 Service 与 PostgreSQL 的现有例子：`tests/integration/research/test_access_service.py`。阅读它使用的身份 fixture 和用户工厂，再按本次用例复用。

## 验证与报告

缺陷修复先写最小回归测试，在修复前运行并确认失败原因对应缺陷，再修复并重跑。新功能可先把已明确用例写成测试，再逐条实现。

开发中先运行与改动相关的目标测试。例如验证研究资源范围时：

```bash
uv run pytest tests/integration/research/test_access_service.py
```

根据合同和依赖变化追加消费者或集成回归。顺序、共享状态或并发问题，再补相应重复、乱序或并行验证。

确认当前工作树的 Git Hook 状态。Hook 已启用时，提交和推送由 Hook 执行对应 profile；手动门禁用于未安装 Hook、排查失败或明确需要提前验证的场景，命令与范围见 quality-gates.md。

交付时说明已验证用例、测试入口和依赖边界，报告实际命令、结果，以及未运行或仍待明确的部分。

## 按需参考

- 用例设计、分层、fixture 与完整实例：[references/test-design.md](references/test-design.md)
- 身份、授权、归属和身份工厂：[references/authorization.md](references/authorization.md)
- FastAPI、数据库、Redis、Celery、文件和 HTTP：[references/infrastructure.md](references/infrastructure.md)
- 断言和测试替身：[references/assertion-policy.md](references/assertion-policy.md)
- Agent Runtime、Prompt、工具和 Eval：[references/agent-testing.md](references/agent-testing.md)
- 测试规则、baseline、Hook 和门禁：[references/quality-gates.md](references/quality-gates.md)

按当前任务需要读取参考。
````

### 用现有 DATGS 代码落实一次

开发机现有 `tests/integration/research/test_access_service.py` 已直接调用真实 `research_access_service.resolve_scope`，使用 PostgreSQL、角色 fixture 和 `user_factory`，可以作为这次迁移的起点：

| 已有业务用例 | 现有测试 |
| --- | --- |
| 普通成员的范围仅包含本人 | `test_member_access_scope_contains_only_self` |
| 管理员的范围包含本人和有效直属成员 | `test_administrator_access_scope_contains_active_direct_subordinates` |
| 停用直属成员和无关成员被排除 | `test_administrator_access_scope_excludes_unrelated_and_disabled_users` |
| 超管保留本人，并返回按角色查询有效所有者的范围条件 | `test_super_administrator_access_scope_uses_lower_role_query` |

迁移时保留这四条用例的准备数据、调用和断言，移除其 behavior 装饰器及对应登记。第四条验证 Service 返回的查询范围条件；实际查询和 API 如何消费条件，由相应消费者用例验证。

该文件标记为 `docker`，当前常规 push 的 integration-core 排除此类测试。下周验证此功能时，应通过明确的目标命令执行并记录结果，不能把登记引用当作门禁已运行证据。本轮只读核对代码，未执行 DATGS 业务测试。

### 同步退役范围与门禁耗时

| 消费者 | 实施时的处理 |
| --- | --- |
| `tests/behaviors/*.toml` | 将仍有效的业务例子落实到原需求/设计与测试，删除独立登记 |
| 业务测试中的 `pytest.mark.behavior`、`pyproject.toml` 的 marker 注册 | 删除关联元数据，保留业务测试 |
| `scripts/test_governance/change_impact.py` | 移除目录加载、marker/锚点校验及行为关联字段；有用的静态依赖分析保留，动态关系继续结合当前代码审阅 |
| `scripts/test_governance/quality_gate.py` | 移除行为追溯步骤及对旧接口的调用，整理 validate 与 plan 的重复校验 |
| `tests/governance/` | 调整追溯机制专用测试和报告合同，保留其他治理工具的有效测试 |
| Skill references、适用 AGENTS、UI prompt、命令与文档消费者 | 在实施工作树中查找全部当前引用，同步更新有效入口；历史记录标清历史 |

现有 `commit` 执行 governance + fast；`push` 执行 governance + fast + API + integration-core。Skill 的手动预跑与 Hook 形成额外重复路径，先通过改稿消除固定预跑要求。commit 与 push 之间的范围重叠，再结合阶段耗时、pytest `--durations` 和 fixture 启动开销判断如何调整；本轮没有完整门禁计时，不设节省比例。

下周在开发机重新读取目标规则、核对最终目标分支后，从最新目标引用建立独立工作树。将 Skill、追溯消费者和相关治理测试作为一组改动验证；用一条真实功能走通“用例 → 测试边界与数据 → 断言 → 执行结果”，检查 Agent 是否能依照改稿完成。业务测试保留、相关治理检查通过后形成独立提交或 PR；需要回退时恢复该主题改动。

## 2026-09 至 10-23 历史记录

2026-10-23 已核实下文测试治理成果经整理提交进入 PR #765，并回收旧 `datgs-backend-test-governance` 工作树；原分支和忽略的依赖锁文件保留，当前主仓重构现场保持原样。交付映射与恢复位置见[开发机工作树回收记录](../../research/git-worktree/2026-10-22/2026-10-23-development-disk-audit.md)。以下保留治理决策与实现过程。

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

汤少坤进一步明确，测试 Skill 应以一棵从业务需求进入的 Workflow 决策树作为人类入口，显式呈现是否需要测试、身份选择、权限与归属维度、测试层级、用例组合、副作用以及门禁执行等决策；`*.case` 属于修改审计器时才需要理解的治理实现细节，不应进入普通业务开发者的主流程。现有身份基础设施提供匿名客户端、成员、管理员、超级管理员三个便捷身份，以及用于创建任意数量和状态身份的工厂；这些身份由 Pytest fixture 写入 PostgreSQL 测试容器，并非容器预置的固定账号。普通授权测试使用直接身份上下文，只有 Token、登录和认证缓存生命周期测试才通过真实登录入口。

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

冲突已按远端功能优先解决：`test_diagram_capabilities.py` 保留绘图专家装配 `view_image` 的新合同并删除 Prompt 文案断言；`test_default_tool_contracts.py` 保留重构后的公开工具 schema 和运行分类测试。实际工作区重新通过完整本地 push profile：治理 53 项、fast 1282 项、API 166 项、integration-core 82 项；全仓审计仍为 0 error、9 advisory。`server/` 相对 `origin/develop` 没有未提交差异。隐藏风险仍有三项：远端新增的 Prompt 路由、图片 Markdown 和源文件/PNG 交付语义在删除字符串断言后尚无 Agent Eval 接替；新的 Sandbox 图片访问与多图限制属于高风险稳定行为，但首批 `tests/behaviors` 目录尚未登记；影响分析会因中央装配模块反向传播产生较宽的回归范围，单改绘图专家定义会扩张到 205 个生产文件和 134 个测试，属于保守误报而非漏测保证。Sandbox Dockerfile 的字体安装变化未执行真实镜像构建验证。rebase 前的完整工作区快照暂保留在 `stash@{0}` 作为回滚备份。

### 2026-09-14 结构化测试合同门禁

汤少坤最终决定，结构化测试 docstring 不是只用于 `@pytest.mark.behavior(...)` 的重要合同测试，而是所有 Pytest 测试函数和方法的统一要求；缺失或结构错误按 `DOC001 error` 处理，不降级为 warning。合同格式要求有内容且顺序正确的 `Given:`、`When:`、`Then:`，`Boundary:` 仅在真实应用、数据库、缓存、文件、外部协议替身、Docker 或跨进程边界影响证明能力时可选填写。静态规则只验证结构，不假装判断自然语言质量。

1174 个 DOC001 缺口已全部清零：其中 1086 条由三个并行子智能体按互斥模块范围迁移，另 88 条在上一提交完成。三个分组均验证去除 docstring 后的 AST 与修改前一致，确认没有改变测试逻辑。`.test-rule-baseline.json` 已删除全部 DOC001 allowance，只保留 43 个 `PRIVATE001` scope、13 个 `TEXT001` scope，分别对应 63 和 16 条历史违规。

批量 docstring 迁移暴露出“改动文件完全禁用所有 baseline”会迫使无关改动同时清理其他历史债务。门禁已改为：DOC001 对改动文件保持绝对严格；其他 error 按 `规则 + 文件 + 测试 scope + 数量` 精确匹配既有 allowance，新 scope 或数量增长仍阻断。这样维持不新增债务，同时不把无关历史重构强加给当前改动。

行为目录进一步升级为 schema v3，除 Given/When/Then、触发入口、风险和非代码依赖外，每条稳定合同还登记少量可经 AST 验证的公开 `code_anchors`；影响分析可在锚点模块或反向消费者变化时选择该行为的全部测试证据。首批目录仍为 21 个行为、30 条 Pytest 证据。

开发分支新增三个提交：`a5408d58 test: require structured test contracts`、`0604c127 test: bind behavior contracts to code anchors`、`97c8ff1c test: document all pytest contracts`。分支相对 `origin/develop@906092b2` 领先 5 个提交，工作树干净且尚未 push。完整本地 push profile 已通过：governance 66 项、fast 1233 项、API 166 项、integration-core 82 项；最终 staged commit 门禁在 baseline 修正后通过 governance 67 项和 fast 1233 项。最终规则报告只有 5 条 READ001、6 条 READ002 warning，没有 error。开发机本地 `core.hooksPath=.githooks` 已生效。
