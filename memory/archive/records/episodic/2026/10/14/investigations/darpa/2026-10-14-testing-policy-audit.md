---
type: Research Record
title: "DARPA 测试指导与门禁修改记录"
description: "研究记录：DARPA 测试指导与门禁修改记录；适用日期与验证范围见正文"
status: draft
sources:
  - id: original-research-record
    resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/2026-10-14-testing-policy-audit.md"
    author: project:lifekernel
generated:
  by: agent:jarvis
  at: "2026-12-15T20:20:18+08:00"
---

# DARPA 测试指导与门禁修改记录

2026-10-14。对象为开发机 `/home/tsk/projects/darpa_fullstack` 及其独立后端仓库 `darpa_backend`。本人授权“开始”后，已修改指导文件、测试 Skill 和推送门禁，并合入默认工作区。后端实现提交 `559d6a8`、说明整理提交 `c33604a`；fullstack 的 Skill 与根规则提交 `8fa2de1`、引用整理提交 `51f5b1a`。没有向外部仓库推送、部署或重启业务服务。

汤少坤确认：测试验证改动及其影响范围，AGENTS.md 承载开发规则或习惯，测试 Skill 统一维护测试指导，当前 CI 仅在本地。已按此分工实施：commit 保留暂存选测，push 使用累计差异选测，ci 保留本地完整回归入口；没有增加跨调用测试缓存。

## 审查时的证据

下表保留修改前的定位依据，路径以开发机 fullstack 根目录为基准，行号来自审查时的 `3f5df9f` 工作区；最终职责和验证结果见后文。

| 位置 | 事实与影响 | 建议 |
|---|---|---|
| `darpa_backend/app/AGENTS.md:13` | 无条件要求 `uv run python -m pytest -q tests`。继承该文件的业务模块因此收到整套测试命令，与 Skill 的影响范围选择冲突；裸命令也没有门禁的 `not external` 条件 | 改为引用统一测试执行规则，模块仅描述需要证明的行为和边界 |
| `darpa_backend/scripts/test_governance/quality_gate.py:21`、`:107`、`:182` | 只有 commit 使用选择器。push 固定执行 governance、unit、contract、api、integration，ci 再增加 system，均排除 external。push 的 `--base` 用于获取变更测试文件供规则检查，未用于选择业务测试 | 根据完整待推送／待合入范围选择，保留必要的广泛回归入口；不能仅修改文档宣称已有此能力 |
| `.agents/skills/fayu-team/write-darpa-tests/SKILL.md:116`；`references/quality-gates.md:23`、`:31`；`references/test-selection.md:64` | 明确保留 push／ci 完整层级回归。这些文字准确反映当前脚本，但把完整层级与 Git 阶段固定绑定 | 将阶段职责、风险选测和必要全量条件分别说明 |
| `darpa_backend/app/modules/agent/sessions/AGENTS.md:25`、`:26` | 推荐的 `tests/test_agent_harness.py`、`tests/test_module_architecture.py` 均不存在 | 从现有测试入口与行为定位更新引用 |
| `darpa_backend/app/modules/agent/attachment_runtime/AGENTS.md:17` | 推荐的 `tests/api/test_upload_flow.py`、`tests/unit/agent_harness/test_model_context.py` 均不存在 | 同上；失效命令容易让执行者扩大到整个 tests |
| `darpa_backend/tests/AGENTS.md:3`、`:5` | 要求读取安装的 `write-darpa-tests` 并以其为权威；app 规则没有共同路由。Skill 安装目录未出现在 fullstack Git 跟踪清单中 | AGENTS 只提供 Skill 入口；测试方法和执行政策集中在 Skill，版本化说明只描述脚本机制与维护边界；实施前确认 Skill 源码与安装副本的维护关系 |

现有 Skill 应保留的部分：直接行为加受影响消费者、最低有效层级、同一行为避免跨层完整重复、共享 fixture 尽量在一次 pytest 中复用、失败后定向复验、前提不变且必要检查通过就停止。`quality-gates.md:50` 已明确启用 Hooks 后不要手动预跑同一 profile，重复执行还可能来自没有遵循现有规则。

Skill `SKILL.md:88` 默认全部相关修改完成后集中验证，适合避免逐文件运行昂贵测试。但正常开发还应允许一个可运行行为单元完成后进行快速反馈；仅允许缺陷复现或决定实现方式的假设验证，限制得过窄。

## 审查时的执行链

`core.hooksPath` 当前为 `.githooks`。`pre-commit:9` 执行 `quality_gate.py commit --staged`；`pre-push:27` 执行 `quality_gate.py push --base <sha>`。Git 本身不会自动运行项目测试，自动执行来自已安装的 Hooks。[Git 官方说明](https://git-scm.com/docs/githooks)

执行以下预览，仅打印命令，退出 0：

```bash
.venv/bin/python -B scripts/test_governance/quality_gate.py push --base HEAD --list
```

即使已提交差异为空，业务步骤仍为：

```text
python -m pytest tests/unit tests/contract tests/api tests/integration -m "not external" --durations=20
```

这是脚本固定范围的证据，不是测试通过证据。2026-10-14，汤少坤明确当前远程没有 CI，CI 仅在本地运行。因此本项目的提交、推送、合并及发布验证均须由本地流程承担，不能把必要回归交给不存在的远程流水线。

现有选择器通过修改前后 import、行为登记、资源依赖、fixture 目录作用域选择测试文件。它能保守发现依赖，无法自动判断所有业务语义；传递 import 也可能扩大候选范围。不能把“存在 import”直接解释成业务一定变化，也不能因为公开签名未变就断言消费者一定不受影响。

## 行业实践与本项目取舍

行业资料支持快速反馈、按影响选择、分阶段扩大验证，没有统一要求每次 commit 或 push 都运行全量。Fowler 的持续集成实践把快速构建与更慢的广泛验证分开；后者可在后续阶段执行，并把发现的缺陷补进适当的早期回归。[Continuous Integration](https://martinfowler.com/articles/continuousIntegration.html)

测试的层级取决于需要证明的机制。纯规则适合局部测试；真实数据库事务、队列投递和跨进程取消需要对应集成验证。流水线按速度与证明范围组织，避免不同层级重复穷举同一规则。[The Practical Test Pyramid](https://martinfowler.com/articles/practical-test-pyramid.html)

Nx 的官方实践通过 Git 变更与依赖图选择受影响项目，CI 基线推荐使用主分支最近成功的提交，防止忽略尚未验证的累计变化；共享依赖和依赖锁文件变化可能合理地选中大部分项目。这里借鉴机制，不建议为了选测引入 Nx。[Nx Affected](https://nx.dev/docs/features/ci-features/affected)

Google 的工程实践强调测试速度、确定性与隔离，并保留探索性测试用于发现尚未编码的风险；已发现且适合自动化的缺陷再纳入回归。[Software Engineering at Google，第 11 章](https://abseil.io/resources/swe-book/html/ch11.html)

fullstack 根 AGENTS 还全面禁止 mock/fake。这属于项目明确约束，不能自行取消；但它不代表行业统一最佳实践。行业会根据证明目标选择真实依赖或测试替身，替身本身不等于伪造测试通过。DARPA 继续遵循当前约束时，应利用纯函数、隔离的真实组件和 session fixture 控制成本，不能让所有局部规则都经由整条业务链验证。

## 当前执行安排

| 时机 | 自动执行负责什么 | 开发者／Agent 判断什么 |
|---|---|---|
| 开发中 | 可按需运行相关文件或 node ID；缺陷先用最小场景复现 | 一个可运行行为单元完成时，快速测试能否尽早改变后续实现；不按每次保存机械执行 |
| 准备本地提交 | 已启用 pre-commit 时，由其完成暂存变更选测与所需规则检查 | 检查选测理由和隐式依赖；补充漏掉的边界；同阶段不预跑同一集合 |
| 推送开发分支 | pre-push 自动读取全部引用更新，合并累计变更对应的测试 | 新增合并内容、基线变化、外部资源或关键流程是否需要额外验证 |
| 合入主干 | 在本地隔离环境验证包含主干更新的最终合并版本，覆盖累计变更与关键流程 | 主干更新、冲突处理和版本组合是否使已有验证失效；远程当前不承担检查 |
| 发布／广泛维护 | 对发布候选执行必要广泛回归、迁移和启动检查；昂贵或外部测试安排到明确环境 | 业务风险、真实材料、性能、模型质量、环境配置及可恢复性是否得到证据 |

每个验证目标安排一个主要执行入口。手动调用自动化测试通常用于开发诊断；人工／Agent 验收用于交互、真实材料和难以机械判定的质量。稳定、重复、高价值的检查优先自动化。自动选测提供默认集合，人工／Agent 补充语义关系；长期反复补充的依赖应进入既有选择规则。

### 范围如何扩大

- 局部计算变化：直接行为和有关边界值；已有测试充分时不强制新增。
- 返回值、错误、权限或状态语义变化：提供方及依赖该变化的消费者；继续传播时继续追踪。
- 数据库、消息、缓存或文件格式变化：生产者和消费者、兼容性、事务及相关重试／幂等行为。
- 共享 fixture、框架依赖、全局配置或应用装配变化：按实际使用范围扩大；无法可靠限定且影响广泛时执行全量。
- 普通说明文档：检查内容、引用及格式。运行时 Prompt／Skill：资源与装配测试；改变模型行为时，增加代表任务 Eval。
- 与本次风险直接相关的慢测试：仍须执行，放在能承担其环境和耗时的阶段；不能只凭 slow 标记省略。

全量回归适用于影响广泛或边界不清的改动、关键依赖升级、重大合并，以及需要覆盖未知关联的周期／发布验证。选测能力修改应验证其选择机制、代表性影响边界和失败传播，影响无法可靠限定时扩大业务回归。全量能帮助发现选测遗漏，但不能自动覆盖缺失的业务场景。

### 什么时候需要重测

代码、测试、配置、依赖、数据前提和验证目标未变且结果可信时，同一环境内停止重复执行。修复导致测试失败的问题后，验证失败项、修复影响范围和此前未完成部分。合并主干、环境改变、重新构建安装包、外部服务状态变化，均可能使已有证据不再适用。

本地开发验证与本地 CI 验证同一场景可能有独立价值：隔离环境、最终合并版本及可追溯执行结果提供了新增证据。稳定性、并发和模型评估中的重复采样也可以有明确统计目标。不要以“已经运行过”为由取消这些检查。

现在的 Hooks 没有结果复用机制，不能让 Agent 因为先前手动跑过测试就绕过门禁。立即可执行的是让最终验证由现有门禁承担，减少手动预跑。若以后增加跨阶段复用，必须有足够信息证明测试输入、依赖和环境适用；当前不建议先增加一套缓存系统。

## 已实施的文件职责

2026-10-14，汤少坤进一步明确：AGENTS.md 应保存开发规则或习惯，内容不应与 Skill 重复。按此边界安排：

- AGENTS 保留目录归属、依赖方向、异步数据库约束、开发环境与协作习惯。新增后端入口引用测试 Skill；子目录继承入口，删除通用测试流程、全量命令和失效测试路径。重复入口 `tests/AGENTS.md` 已删除，可从 Git 历史恢复。
- 模块特有的不变量继续由模块 AGENTS 维护，例如事务归属、事件顺序和资源生命周期。测试 Skill 引用这些约束，不再复制一份模块规则。
- `write-darpa-tests` 及其 references 唯一维护测试方法、时机、范围扩大与停止条件、手动与自动执行分工。现有项目专用 Skill 已纳入 fullstack Git，安装路径直接作为维护源；删除不存在的 `qa-manual-istqb` 依赖链接，保留自包含的方法说明。
- `quality_gate.py`、Hooks 和选择器实现确定性规则；已有 experience 文档只解释实现和维护边界，通用测试政策链接至 Skill。治理目录 README 引用实现说明。

后端统一入口的测试指导为：

> 后端开发中的验证、测试编写与评审，按 `.agents/skills/fayu-team/write-darpa-tests/SKILL.md` 执行。

该路径以 fullstack 根目录为基准，实际编辑时使用所在文件能解析的相对链接。最终政策只在 Skill 维护：按行为及受影响消费者选择最低有效范围，开发中按反馈价值运行，阶段门禁统一承担已有检查，通过且前提未变即停止；共享影响或发布风险需要时扩大范围。

`pre-push` 将 Git 提供的引用更新完整传入门禁：已有引用以远端当前提交为基线，新引用使用 HEAD 与 `DARPA_TEST_GATE_BASE`（默认 `origin/main`）的共同基线；缺失历史或共同基线明确报错。删除引用不测试，待推送对象必须对应 HEAD，暂存、未暂存或未跟踪运行文件与推送版本不一致时停止。多个范围分别分析后合并测试集合，两端直接比较覆盖历史替换中的删除。

本地执行入口沿用现有脚本：commit 根据暂存变更选测；push 根据完整待推送变更选择集成验证范围，移除固定全层要求；现有 ci profile 继续提供本地完整回归，供广泛共享改动、影响无法可靠限定及发布验收使用。受影响的 system 测试可进入选测，external 测试按明确真实依赖单独执行。纯说明文档与运行资源继续分别处理。

避免重复首先落实已有规则：由即将发生的提交／推送门禁承担最终验证，Agent 不提前手动再跑相同集合。commit 与 push 检查的版本、范围或环境不同，需要各自证据；确实相同的验证不应仅因阶段名称变化就重跑。当前脚本没有结果复用能力，跨调用去重须另行明确可信结果与失效条件，不能仅凭上次日志或一个成功标志跳过。此处不承诺通过调整 profile 就能消除所有重叠执行。

修改门禁的验收重点是：纯文档不启动业务回归、局部变化选择直接与必要消费者、共享 fixture 扩大到使用方、资源与删除／移动能关联、未知影响不会静默通过、累计提交和真实推送版本正确、失败传播正确。使用隔离仓库和现有治理测试，Git 推送仅写入隔离的本地临时仓库，指导文案无需整套业务测试。若修改共享业务 fixture，则追加其真实使用方回归。

## 实际验证与边界

实现提交由真实 pre-commit 执行：行为追溯 113 条行为／438 处测试引用通过，governance **44 passed**，自动选中的 `tests/unit/agent/test_capabilities.py` **5 passed**，规则检查退出 0。验证覆盖文档／空变更、累计提交、多引用合并执行、新分支基线、版本不一致、历史替换删除、失败传播，以及真实 pre-push 向隔离的本地 bare 仓库推送时失败阻止引用更新、修复后放行。没有操作项目外部远端。

说明整理提交的 Hook 再次执行 governance，44 passed；这是当前无跨调用缓存及测试目录 README 保守分类的实际行为，不计为新增覆盖。没有预先手动运行相同 profile，也没有执行全套业务回归。Skill 的 `quick_validate.py` 通过，文档相对链接与引用已检查。

首次验证暴露既有 Git 环境隔离问题：Hook 继承的仓库变量使测试临时仓库误用了调用方 Git 元数据，影响了独立测试分支和共享的 `core.bare`／`core.hooksPath`。已恢复 `core.bare=false`、`core.hooksPath=.githooks`，保留原独立工作区作为现场，并从更新后的默认分支创建干净工作区。默认分支同期合入的 `21c55ab` 已包含 pytest 子进程清理 Git 本地变量的修复及真实嵌套仓库回归，本次保留并验证了该修复；原异常分支未合并。

后端最终以 fast-forward 合入 `c33604a`，默认工作区干净；Hooks 启用。合并后的 `push --base d61836e --list` 只列出治理测试和上述相关业务文件，没有固定追加完整业务目录；该预览不作为测试通过证据。fullstack 工作区也已确认干净，同期其他任务的提交保留。

当前自动选择仍是保守静态分析，人工／Agent 负责补充业务语义和隐式依赖。external 与模型 Eval 仍按真实环境独立安排。commit／push 每次实际调用仍可能重叠执行；本次调整不承诺跨调用去重。
