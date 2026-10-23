---
type: Note
title: DATGS 自动化测试与团队门禁治理
description: 恢复 DATGS 测试 Skill、测试实现和提交前自动化门禁的目标与当前判断
tags: [work, datgs, testing, pytest, quality-gate]
status: stable
generated:
  by: lifekernel-continuity/1
  at: 2026-09-12T11:48:47+08:00
sources:
  - id: governance-worktree-cleanup
    resource: command://ssh/fayu-dev-tsk/2026-10-23-datgs-worktree-cleanup
    author: agent:jarvis
  - id: datgs-test-governance-decision
    resource: conversation://lifekernel/2026-09-12-datgs-test-governance
    author: human:tang-shaokun
    last_modified: 2026-09-12T11:48:47+08:00
---

# DATGS 自动化测试与团队门禁治理

2026-10-23 已核实下文测试治理成果经整理提交进入 PR #765，并回收旧 `datgs-backend-test-governance` 工作树；原分支和忽略的依赖锁文件保留，当前主仓重构现场保持原样。交付映射与恢复位置见[开发机工作树回收记录](../../research/git-worktree/2026-10-22/2026-10-23-development-disk-audit.md)。以下保留治理决策与实现过程。

## 已确认目标

汤少坤在 2026-09-12 明确确认，DATGS 测试治理的目标不是继续堆积零散测试，而是形成以下闭环：

1. 在提交前或 push 前自动执行测试；
2. 自动化流程同时运行生产代码测试和测试规范审计，使测试本身也接受验证；
3. 测试规范必须成为团队门禁，而不是仅供参考的文档；
4. `write-datgs-tests` Skill 提供清晰的分层测试编写指导，覆盖当前已有原则和本轮审阅补出的权限矩阵、用例设计、风险追踪、失败副作用、并发幂等、迁移、可靠性与门禁规则；
5. 不通过断言 Prompt 自然语言句子验证 Agent 行为。Prompt 测试应转向结构化合同、能力装配、权限、阶段政策和实际运行行为。

## 当前判断

截至 2026-09-12，DATGS 测试治理已在隔离 worktree `/home/tsk/projects/datgs-backend-test-governance`、分支 `codex/datgs-test-governance` 完成本地闭环实现，基线为 `origin/develop@0ace66b8`，分支领先 5 个提交：

- `8aa198b0`：风险驱动、权限、Prompt/Eval 分工和分层测试规范；
- `e5cf0d17`：测试审计器、稳定 baseline、JSON 输出及审计器自身测试；
- `747668b6`：`audit`、`commit`、`push`、`ci` 统一门禁 profile；
- `d233088c`：仓库管理的 pre-commit、pre-push Hook 和安装管理脚本；
- `1842d589`：存量脆弱测试迁移、真实写作权限 API 合同及门禁稳定性修复。

Pytest 中已删除本轮识别到的 Prompt、Skill、工具说明和模型自然语言内容断言，审计器补充了 `_render_definition_prompt` 间接渲染识别；Prompt 质量明确转交 Agent Eval。写作 API 测试已迁入正式 `create_app()` 和真实权限方案，拒绝身份使用非空且不含写作权限的方案，并验证 403 后领域创建调用为零。

审计 baseline 已收缩为 60 个存量 allowance：`PRIVATE001` 46 个 scope、`TEXT001` 14 个 scope；完整审计只有 9 项 `READ001/READ002` 可读性 advisory，没有 error。门禁还增加了基础设施组 120 秒启动预算，以及动态二进制参数的稳定 Pytest ID 插件，分别修复 Testcontainer setup 假超时和 xdist worker collection mismatch。

提交后的 `push --base origin/develop` 已通过：治理测试 39 项、fast 1262 项、API 166 项、integration-core 82 项；integration-core 另有 124 项按 profile 的 Docker/process/serial/external 规则排除。

## 后续实施方向

1. 2026-09-13 已把 5 个治理提交以 `cherry-pick --no-commit` 展开到开发机日常目录 `/home/tsk/projects/datgs-backend`，全部改动仅作为未提交工作区内容供汤少坤 review。
2. 开发机日常仓库已把本地 `core.hooksPath` 配置为 `.githooks`；其他开发者仍需通过仓库命令显式安装 Hook。
3. 新增或修改测试继续执行“改动文件零违规、baseline 只能下降不能上升”；逐模块清偿剩余 46 个私有实现 scope 和 14 个语义文案 scope。
4. 后续权限测试继续补认证缓存失效、横向/纵向越权、多租户隔离、资源状态和批量操作，不把 operation code 字段替身当作真实权限证明。
5. 高风险纯逻辑再按风险引入分支覆盖和少量变异测试，不设置缺乏依据的全仓行覆盖率目标。

## 尚待确定

- 汤少坤在 2026-09-12 明确决定，远程 CI、Codeup Required Check 和供应商流水线本轮暂不实施；仓库仅保留 `ci` profile 作为未来统一调用入口，不能把当前 Hook 描述成不可绕过的远端合并门禁。

## 2026-09-13 人类可理解性复审

汤少坤指出当前 Skill、治理测试和 `*.case` 对人类开发者不够直观。复审确认：`*.case` 是只供审计器测试读取的 Python 源码样例，不会作为业务 Pytest 用例执行；治理测试会把它复制成临时 `.py` 文件，验证反模式能被命中、合法写法能被放行。当前目录没有说明文件，扩展名也未表达“Python 审计夹具”，需要补充人类入口、端到端需求示例和命名说明。

复审还发现一个实质缺口：`quality-gates.md` 要求每条审计规则至少有命中例、放行例、边界和报告合同测试，但现有 `tests/resources/test_audit_cases/` 与 `test_audit_tests.py` 只显式覆盖 `PROMPT001`、`API001` 至 `API004` 和 `PRIVATE001`。`ASYNC*`、`SOURCE*`、`TEXT001`、`NET001`、`PRIVATE002`、文件语法与可读性规则尚无对应成对用例，因此目前只能称为可运行的本地门禁，不能称为审计规则自身已经完整闭环。

另有三项待简化：Skill 与六份 reference 重复陈述核心禁令，缺少面向人的最短阅读路径；`profile + --group` 接口导致 `push --group unit` 这类 profile 实际被忽略的命令；Skill 展示的手动 `commit`、`push` 命令没有解释 `--staged`、`--base` 与 Hook 实际语义的差异。开发目录仍保持未提交、未暂存，未安装 Hook。

汤少坤进一步明确，测试 Skill 应以一棵从业务需求进入的 Workflow 决策树作为人类入口，显式呈现是否需要测试、身份选择、权限与归属维度、测试层级、用例组合、副作用以及门禁执行等决策；`*.case` 属于修改审计器时才需要理解的治理实现细节，不应进入普通业务开发者的主流程。现有身份基础设施提供匿名客户端、成员、管理员、超级管理员三个便捷身份，以及用于创建任意数量和状态身份的工厂；这些身份由 Pytest fixture 写入 PostgreSQL 测试容器，并非容器预置的固定账号。普通授权测试使用直接身份上下文，只有 Token、登录和认证缓存生命周期测试才通过真实登录入口。

2026-09-13 已按“业务规则 → 风险场景 → 层级与身份 → 测试 → 审计 → 门禁”重写开发目录中的 Skill 主入口和 UI prompt，明确当前范围不含远程 CI、发布和生产监控；权限参考改为 Actor、Permission、Resource、State、Action 决策模型，并说明标准角色 fixture、任意身份工厂和真实登录的选择边界；门禁参考区分测试设计、Pytest、审计器和门禁职责，补充完整 rule ID 目录和 `*.case` 说明。Makefile 的分层命令已改为直接使用 `--group`，移除误导性的 `push --group`、`ci --group` 和当前未实施的 `test-gate-ci` 目标。

审计器自身测试已从部分规则扩展为全部 19 个 rule ID 的命中或专用验证，并为常规规则提供相近合法样例；新增 `tests/resources/test_audit_cases/README.md`。新增测试暴露并修复了 `READ002/READ003` 把函数 scope 错报为 `<module>` 的定位缺陷。验证结果：Skill quick validation 通过，完整治理门禁 47 项通过，全仓审计无 error、保留 9 项 advisory，commit 等价门禁的 fast 组 1270 项通过。开发目录仍无暂存、无提交，Hook 未安装。

汤少坤进一步指出，开发者本人不应被要求预先知道 DATGS 的全部模块和依赖；测试 Workflow 必须先完成变更影响分析。Skill 已增加首步“确定影响范围”，要求从业务入口沿调用链定位被修改行为、直接消费者、下游依赖、共享 schema/错误码/数据库/Redis/Celery/事件/文件和已有测试，并输出“变更行为 → 公开入口 → 受影响消费者 → 共享状态或协议 → 回归测试”。`test-design.md` 同步增加按合同变化选择回归范围的规则，不维护容易过期的人工模块清单。现有测试具备完整层级和若干良好跨层案例，但此前没有按每次变更生成影响映射，因此不能整体声称符合新 Workflow。

## 2026-09-14 行为追溯与影响分析

开发目录已新增 `tests/behaviors/*.toml`、Pytest `behavior(id)` marker 和 `scripts/test_impact.py`。人工只维护权限、安全、跨模块公开合同、共享状态或协议、高代价回归等稳定业务事实，以及证明合同的测试 marker；Python import 关系和 `.test-impact/reports/current.md`、`current.json` 由脚本生成，报告不进入 Git。首批目录覆盖认证、研究权限、审验平台权限和写作任务，共 12 个行为、21 条测试证据，不代表全仓行为已经完成迁移。

影响分析从变更生产模块沿反向 import 找到消费者和测试，再通过相同 behavior ID 补入依赖注入等静态 import 无法直接发现的合同测试。报告记录生产文件和测试的选择理由，并明确声明动态导入、数据库、Redis、Celery、事件、文件和运行时 Coverage context 仍是未知边界；影响结果只扩大和解释回归范围，不缩小 commit/push profile。

`scripts/test_gate.py` 已把行为追溯纳入治理门禁，并在 `--staged`、`--base` 或 `--changed-file` 存在时生成影响报告。Skill 和测试设计、门禁参考已写明记录位置、维护时机和命令。治理机制自身测试增至 53 项。

完整本地 push profile 在修正 6 处不存在的 Starlette `HTTP_422_UNPROCESSABLE_CONTENT` 常量后通过：governance 53 项、fast 1276 项、API 166 项、integration-core 82 项；全仓审计仍为 0 error、9 advisory。

当前开发分支为 `private/tangshaokun/20260912_fix_write_task_admin_access`。2026-09-14 已 rebase 到 `origin/develop@906092b2`。测试治理改动随后提交为 `88b28748 test: establish local quality gates and behavior traceability`，分支相对 `origin/develop` 领先 1 个提交，工作树干净，尚未 push。仓库已包含 `.githooks/pre-commit`、`.githooks/pre-push` 和安装脚本，但开发机当前未配置 `core.hooksPath`，因此 Hook 尚未实际启用。rebase 后恢复改动时仅在 `tests/unit/agent_runtime/test_default_tool_contracts.py` 和 `tests/unit/agent_runtime/test_diagram_capabilities.py` 发生预期冲突。

2026-09-14 又完成并提交人类可理解性重构：`6b06c5d1 refactor(test): clarify governance tooling and rules`。四个治理脚本现集中在 `scripts/test_governance/`，分别命名为 `check_test_rules.py`、`quality_gate.py`、`change_impact.py`、`manage_hooks.py`；治理测试从 `tests/unit/governance` 独立到 `tests/governance`。审计样例已从平铺的 `*.case` 改为按 Rule ID 分组的 `tests/governance/fixtures/test_rules/<RULE_ID>/{reject,allow}_*.py.fixture`，并新增人类规则总表及同步测试。`audit` profile 改名为 `governance`，baseline 改名为 `.test-rule-baseline.json`，Hook、Makefile、Skill 和当前文档入口均已同步。完整 push profile通过：治理 54 项、fast 1229 项、API 166 项、integration-core 82 项；全仓规则检查为 0 error、9 advisory。暂存区 commit profile也通过。分支相对 `origin/develop` 领先 2 个提交，工作树干净，尚未 push，Hook 仍未安装。

冲突已按远端功能优先解决：`test_diagram_capabilities.py` 保留绘图专家装配 `view_image` 的新合同并删除 Prompt 文案断言；`test_default_tool_contracts.py` 保留重构后的公开工具 schema 和运行分类测试。实际工作区重新通过完整本地 push profile：治理 53 项、fast 1282 项、API 166 项、integration-core 82 项；全仓审计仍为 0 error、9 advisory。`server/` 相对 `origin/develop` 没有未提交差异。隐藏风险仍有三项：远端新增的 Prompt 路由、图片 Markdown 和源文件/PNG 交付语义在删除字符串断言后尚无 Agent Eval 接替；新的 Sandbox 图片访问与多图限制属于高风险稳定行为，但首批 `tests/behaviors` 目录尚未登记；影响分析会因中央装配模块反向传播产生较宽的回归范围，单改绘图专家定义会扩张到 205 个生产文件和 134 个测试，属于保守误报而非漏测保证。Sandbox Dockerfile 的字体安装变化未执行真实镜像构建验证。rebase 前的完整工作区快照暂保留在 `stash@{0}` 作为回滚备份。

## 2026-09-14 结构化测试合同门禁

汤少坤最终决定，结构化测试 docstring 不是只用于 `@pytest.mark.behavior(...)` 的重要合同测试，而是所有 Pytest 测试函数和方法的统一要求；缺失或结构错误按 `DOC001 error` 处理，不降级为 warning。合同格式要求有内容且顺序正确的 `Given:`、`When:`、`Then:`，`Boundary:` 仅在真实应用、数据库、缓存、文件、外部协议替身、Docker 或跨进程边界影响证明能力时可选填写。静态规则只验证结构，不假装判断自然语言质量。

1174 个 DOC001 缺口已全部清零：其中 1086 条由三个并行子智能体按互斥模块范围迁移，另 88 条在上一提交完成。三个分组均验证去除 docstring 后的 AST 与修改前一致，确认没有改变测试逻辑。`.test-rule-baseline.json` 已删除全部 DOC001 allowance，只保留 43 个 `PRIVATE001` scope、13 个 `TEXT001` scope，分别对应 63 和 16 条历史违规。

批量 docstring 迁移暴露出“改动文件完全禁用所有 baseline”会迫使无关改动同时清理其他历史债务。门禁已改为：DOC001 对改动文件保持绝对严格；其他 error 按 `规则 + 文件 + 测试 scope + 数量` 精确匹配既有 allowance，新 scope 或数量增长仍阻断。这样维持不新增债务，同时不把无关历史重构强加给当前改动。

行为目录进一步升级为 schema v3，除 Given/When/Then、触发入口、风险和非代码依赖外，每条稳定合同还登记少量可经 AST 验证的公开 `code_anchors`；影响分析可在锚点模块或反向消费者变化时选择该行为的全部测试证据。首批目录仍为 21 个行为、30 条 Pytest 证据。

开发分支新增三个提交：`a5408d58 test: require structured test contracts`、`0604c127 test: bind behavior contracts to code anchors`、`97c8ff1c test: document all pytest contracts`。分支相对 `origin/develop@906092b2` 领先 5 个提交，工作树干净且尚未 push。完整本地 push profile 已通过：governance 66 项、fast 1233 项、API 166 项、integration-core 82 项；最终 staged commit 门禁在 baseline 修正后通过 governance 67 项和 fast 1233 项。最终规则报告只有 5 条 READ001、6 条 READ002 warning，没有 error。开发机本地 `core.hooksPath=.githooks` 已生效。
