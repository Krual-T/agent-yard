---
type: Audit
title: Worktree 回收盘点与开发规则执行链路
description: 盘点 DARPA 与 LifeKernel 临时工作树，区分回收候选和活跃现场，核实 AGENTS、Skill、Git Hook、Docker 脚本的职责与 main 发布缺口
tags: [darpa, lifekernel, git, worktree, docker, development]
status: stable
generated:
  by: agent:jarvis
  at: 2026-10-23T14:26:33+08:00
sources:
  - id: cleanup
    resource: command://lifekernel/2026-10-23-worktree-cleanup
    author: agent:jarvis
  - id: inventory
    resource: command://ssh/fayu-dev-tsk/2026-10-23-worktree-inventory
    author: agent:jarvis
  - id: local-inventory
    resource: command://lifekernel/2026-10-23-worktree-inventory
    author: agent:jarvis
  - id: request
    resource: conversation://lifekernel/2026-10-23-worktree-inventory
    author: human:tang-shaokun
  - id: agents-discovery
    resource: https://learn.chatgpt.com/docs/agent-configuration/agents-md
  - id: skills-discovery
    resource: https://learn.chatgpt.com/docs/build-skills
---

# Worktree 回收盘点与开发规则执行链路

2026-10-23 14:26，按用户要求完成快速清理：已回收 LifeKernel 的 `hhu-login-triggers` 和 `pr-scope-audit` 两个工作树，分支及提交保留。性能优化工作树已被新的 PDF 任务复用，前后端都有未提交修改，后端测试正在运行，因此保留。摘要压缩与路径规范主题仍需整理遗留材料；人物开发与图片缩放现场继续保留。

本次用普通 `git worktree remove` 删除两个已交付、干净且没有占用的工作树，随后确认目录和 Git 登记均已移除，两个来源分支仍在。删除的 Git 外内容仅为可重建的 `wiki/.okf` 索引；源码可从保留分支重新检出。没有推送、创建或合并 PR，没有重启服务。

10:24 的机制核查显示：开发机本地 develop 已有新机制，远端 main 仍有旧分支规则且缺少 Docker 验证入口。新 agent 从 origin/main 开分支后，尚不能直接获得完整的新机制。14:26 的清理没有重新核查发布状态。实现细节和上一轮验证结果见[开发流程改造方案](开发流程改造方案.md)，本页保存回收结果与机制核查快照。

## 盘点范围与判断依据

DARPA 开发机为 `fayu-dev-tsk`，fullstack 与 backend 是两个独立 Git 仓库。10:24 登记的临时工作树共 24 个：fullstack 13 个、backend 11 个；按嵌套目录合计 14 个主题目录，14:26 清理复查时数量未变。主工作区不计入临时数量。LifeKernel 当时列出的两个旧工作树现已回收；新出现的 `agents-web-chat`、`harness-token-budgets` 属于正在推进的任务，保留。

10:24 逐项核对 Git 登记、分支和 HEAD、未提交内容、与 develop / origin/main 的提交关系，以及忽略文件和配置链接。14:26 对三个优先候选复查内容、进程和容器占用，并查看活跃任务：两个 LifeKernel 候选仍符合回收条件，性能优化目录已有 PDF 工作进程与新修改。人物任务仍活跃，其工作树保留。

“HEAD 已是主线祖先”只证明提交进入过历史。DARPA 曾撤销整批功能，因此它不证明当前主线仍保留该功能；未跟踪证据、未提交修改、嵌套仓库和活跃任务要分别判断。目录大小含嵌套目录或共享链接，部分扫描超时，本页不把它们相加成可释放空间。

## 回收清单

下表 DARPA 的主题名对应开发机绝对路径 `/home/tsk/projects/worktrees/darpa/<主题名>/darpa_fullstack`；后端位于其 `darpa_backend` 子目录。性能优化条目已更新至 14:26，其余条目保留 10:24 的详细盘点快照。

| 主题 | 本次判断 | 现场依据与处理条件 |
| --- | --- | --- |
| data-loading-performance-isolated | 保留，PDF 任务正在复用 | 14:26 fullstack HEAD 为 `03acd79a`，backend HEAD 为 `8a9b3641`；前端 PDF 阅读器、依赖锁文件及集成测试已有修改和未跟踪文件，后端有已暂存的 PDF 线性化实现与测试，测试进程正在占用目录 |
| context-compact-pr | 整理材料后回收，只有后端登记 | backend `41ae2c1e` 干净且已进入远端 main，#50 已交付；仍有 `.test-impact`、日志、运行目录及 `data/knowledge`。先确定要保留的真实验证材料，再处理可重建 `.venv` 等产物 |
| workspace-canonical-paths | 整理残留后回收，只有外层登记 | fullstack `68b64a63` 干净且已入两条分支；`frontend/node_modules` 是指向主工作区的链接。嵌套 backend 已不在登记中，却仍有 `.git`、文档和 `.test-impact` 等残留，需先核对保留材料，不能当成完整、干净的嵌套工作树直接删除 |
| persona-director-souls-clean | 保留，活跃交付现场 | 外层 `c47c1b12` 尚有未入 main 的提交；后端盘点时有 124 条暂存/工作区状态记录 |
| persona-director-souls-main | 保留，未提交内容 | 外层两份文档修改；后端盘点时有 123 条状态记录，并有尚未进入 main 的提交 |
| persona-director-souls-release | 保留，未提交内容 | 后端有 19 条暂存状态记录；外层仍有尚未交付的提交 |
| persona-validation | 保留，验证与归属现场 | 外层有文档修改和未跟踪 ownership 记录；后端有 41 条暂存状态记录与真实测试材料 |
| persona-sample-packages | 保留，组合验收证据 | 两端均有未进入目标分支的提交；后端 `.test-impact` 保留真实验证材料，尚未完成主题交付 |
| persona-context-memory | 保留，等人物主题收尾再整理 | 外层历史已进入 main；后端有 2 个不在当前 develop / origin/main 历史中的提交和测试材料，不能仅检查外层回收 |
| persona-directors-early | 保留，等人物主题收尾再整理 | 外层历史已入 main；后端有 6 个不在当前 develop / origin/main 历史中的提交及 `.test-impact` |
| persona-directors-middle | 保留，等人物主题收尾再整理 | 外层历史已入 main；后端有 8 个不在当前 develop / origin/main 历史中的提交及 `.test-impact` |
| persona-directors-modern | 保留，等人物主题收尾再整理 | 外层历史已入 main；后端有 7 个不在当前 develop / origin/main 历史中的提交及 `.test-impact` |
| persona-director-research | 人物任务结束后可回收 | 单仓库、干净、已入 main、无忽略文件；暂与仍活跃的人物任务一起保留，收尾时确认不再引用此目录 |
| workspace-image-zoom | 保留，未提交功能 | HEAD 虽已在主线历史中，但 `document-reader.tsx` 有修改，`image-reader.tsx`、`test-image-reader.mjs` 未跟踪 |

LifeKernel 的两个旧工作树在删除前均干净，HEAD 已进入本地 main，忽略项仅为可重建的 `wiki/.okf`：

| 绝对路径 | HEAD | 判断 |
| --- | --- | --- |
| `/home/Shaokun.Tang/.codex/worktrees/hhu-login-triggers/LifeKernel` | `4217438f` | 14:26 已回收；`dev/hhu-login-triggers` 分支保留 |
| `/home/Shaokun.Tang/Projects/worktrees/lifekernel/pr-scope-audit` | `6a3e652d` | 14:26 已回收；`user/tangshaokun/20261022_pr_scope_audit` 分支保留 |

旧 `dev/*` 分支作为已有历史保留，不因新命名约定批量改名。实际执行回收时重新检查内容与占用；使用普通 `git worktree remove`，不使用强制删除。嵌套登记先内后外，未登记残留单独核实。分支与提交保留，Git 外证据需要先保存，不能假定删掉目录后也能从 Git 恢复。

## 新 agent 从哪里获得规则

Codex 启动时加载用户级和项目路径上的 AGENTS 指令；Skill 先提供名称、描述和路径，选中后才读取完整正文。文件中的普通链接不会自动展开，链接要求由 agent 主动读取。[官方 AGENTS 说明](https://learn.chatgpt.com/docs/agent-configuration/agents-md)与[Skill 说明](https://learn.chatgpt.com/docs/build-skills)分别描述了这两种加载机制。

本机入口是 `/home/Shaokun.Tang/.codex/AGENTS.md`，要求读取 `/home/Shaokun.Tang/Projects/LifeKernel/.agents/development.md`。在开发机直接启动 Codex 时，入口是 `/home/tsk/.codex/AGENTS.md`，指向 `/home/tsk/.codex/lifekernel/development.md`；本次比对两份协作规则内容一致。仅通过 SSH 执行命令，不会让远端 AGENTS 自动进入本地会话，因此本地协作规则明确要求读取 DARPA 开发机入口。

```mermaid
flowchart TD
    G["Codex 启动<br/>加载宿主用户级 AGENTS.md"] -->|要求主动读取| D["LifeKernel development.md<br/>主机、独立主题、集成、回收"]
    D -->|要求主动读取| P["目标工作树的 AGENTS.md<br/>fullstack → backend → 更近模块"]
    P -->|按开发任务读取| T["write-darpa-tests<br/>选测试范围与执行入口"]
    P -->|用户显式调用时读取| R["generate-pr<br/>独立 PR、候选验证与发布"]
    D --> A["Agent 执行 Git 与服务命令"]
    T --> A
    R --> A
    A -->|git commit / git push| H["后端 Git Hooks 自动触发"]
    H --> C["scripts/test.sh<br/>容器运行 quality_gate.py"]
    C --> I["change_impact.py + 对应测试<br/>退出码与报告决定能否继续"]
```

AGENTS 与 Skill 是对 agent 的文字要求，Git Hook 才是在特定 Git 操作上运行的程序。当前 Hook 没有负责整个工作树生命周期；本次没有核实服务器分支保护，不能把本地 Hook 视为服务器会强制保证每个 PR 都只含一个主题的证据。

| 层次 | 实际位置 | 负责什么、怎样生效 |
| --- | --- | --- |
| 通用规则 | `/home/Shaokun.Tang/Projects/LifeKernel/.agents/development.md` | 要求新任务从最新远端 F 开个人主题，develop 只做验收；F 前进后在来源分支解冲突；交付后更新必要服务并回收 |
| 项目规则 | `/home/tsk/projects/darpa_fullstack/AGENTS.md`、`/home/tsk/projects/darpa_fullstack/darpa_backend/AGENTS.md` | 开发主机、双仓库边界、测试及服务入口；新工作树读取的是自己检出版本的文件 |
| 测试 Skill | `/home/tsk/projects/darpa_fullstack/.agents/skills/fayu-team/write-darpa-tests/SKILL.md` | 项目规则明确要求读取；选择真实测试、门禁 profile 和容器命令。Hook 已启用时不为同一次提交手动重复运行相同 profile |
| PR Skill | `/home/tsk/projects/darpa_fullstack/.agents/skills/fayu-team/generate-pr/SKILL.md` | 当前描述要求用户显式调用 `$generate-pr`；其 `references/independent-pr-workflow.md` 规定来源、F、冲突归属、单 PR 候选与整批验收 |
| 后端 Hook | `/home/tsk/projects/darpa_fullstack/darpa_backend/.githooks/pre-commit`、`pre-push` | 已通过共享 Git 配置启用 `core.hooksPath=.githooks`；提交/推送时自动调用。每个 worktree 运行自己检出的 Hook 内容 |
| 门禁程序 | `/home/tsk/projects/darpa_fullstack/darpa_backend/scripts/test_governance/quality_gate.py`、`change_impact.py` | 按暂存/推送版本检查规则、计算测试影响并运行必要验证；报告落入任务工作树 `.test-impact/reports` |

fullstack 当前没有配置 `core.hooksPath`，前端类型检查、测试与构建由 agent 通过项目入口调用。没有发现一键创建、集成、回收 worktree 的专用脚本；这些步骤目前仍由 agent 执行 Git 命令。

## 一个主题怎样完成开发与交付

```mermaid
flowchart TD
    F["抓取最新远端 F<br/>DARPA 当前为 main"] --> A["Agent 创建任务 worktree<br/>user/tangshaokun/A"]
    A --> DEV["修改本主题代码<br/>按 Skill 选择必要验证"]
    DEV --> TEST["前端 service/test.sh<br/>后端 scripts/test.sh"]
    TEST --> COMMIT["提交<br/>后端 Hook 自动执行提交门禁"]
    COMMIT --> LOCAL["Agent 集成本主题到本地 develop<br/>组合验收，必要时更新服务"]
    COMMIT --> CAND["固定 F、来源提交、合并方式<br/>验证单个 PR 的合并候选"]
    CAND --> PR["按发布授权推送并提 PR<br/>主题直接合入 F"]
    PR --> B["仍在开发的 B 同步最新 F<br/>冲突在 B 解决并重新验证"]
    B --> CAND
    LOCAL --> CLEAN["交付完成且现场不再使用<br/>Agent 检查后回收 worktree"]
    PR --> CLEAN
```

本地 develop 可以暂时含 A、B 等多个未发布主题，不能合回 A/B，也不能整批推到 main。只在 develop 解决的组合冲突不能代替来源分支的正式解决。A 进入 F 后，B 通过普通 merge 同步最新 F；B 的 PR 差异仍相对新 F 计算，因此已进入 F 的 A 不再算作 B 的新增内容。

本地验收分支可以叫 develop，也可以叫 F；能否代表正式合并结果取决于基线提交、来源提交和合并方式，名称不能保证一致。独立 PR 验证要从同一个远端 F 构造候选；只有全部主题都发布后，才比较真实 F 与固定组合验收提交的完整文件内容。任务工作树不必一直保留到远端发布：本地交付已完成、发布材料与来源分支可恢复且无人再使用时即可回收，必要时从保留分支重新创建。

## Docker 如何避免重复准备环境

```mermaid
flowchart TD
    SRC["任务工作树中的测试命令"] --> ENTRY["前端 / 后端 test.sh"]
    ENTRY --> BUILD["Docker BuildKit 构建依赖镜像"]
    LOCK["锁文件、包清单、运行时配置"] --> BUILD
    CACHE["同一开发机共享<br/>下载缓存与已安装依赖层"] -->|输入未变则复用| BUILD
    BUILD --> RUN["启动临时验证容器"]
    FE["前端当前源码<br/>复制到依赖层之后"] --> RUN
    BE["后端当前源码<br/>挂载任务工作树"] --> RUN
    CONF["显式测试配置<br/>与任务源码分离"] --> RUN
    RUN --> TC["需要时由 Testcontainers<br/>创建独立 PostgreSQL / Redis"]
    RUN --> RESULT["返回测试退出码<br/>结束后移除验证容器"]
```

共用的是镜像和下载缓存，任务并不共用可写的 `.venv` 或 `node_modules`。前端依赖在镜像中，源码变化只更新后面的源码层；后端第三方依赖在镜像 `/opt/venv`，应用从当前挂载工作树读取。依赖变化、缓存丢失或换主机仍需准备环境，应用构建本身也仍需执行。

常驻 develop 前后端仍由宿主机服务入口运行。Docker 改造提供按需启动的任务验证容器，没有再启动一整套常驻测试应用。前端入口自动读取开发机 `/home/tsk/.config/darpa/test.env`，也可显式传入测试配置；后端入口遮蔽工作树 `.env`，按需通过 `--env-file` 注入测试配置。

| 便捷入口 | 用法与边界 |
| --- | --- |
| `/home/tsk/projects/darpa_fullstack/service/test.sh` | 在对应任务工作树运行 `./service/test.sh -- pnpm exec tsc --noEmit`、`-- pnpm test:agent` 或 `-- pnpm build`；前后端联调需要配套后端工作树 |
| `/home/tsk/projects/darpa_fullstack/darpa_backend/scripts/test.sh` | 在对应后端工作树运行 `./scripts/test.sh -- python -m pytest tests/<目标文件>`；Hook 也使用该入口 |
| `/home/tsk/projects/darpa_fullstack/darpa_backend/scripts/test_governance/manage_hooks.py` | `python3 scripts/test_governance/manage_hooks.py status` 查看门禁是否启用；`install` 是显式修改配置的安装入口 |
| `/home/tsk/projects/darpa_fullstack/.agents/skills/fayu-team/generate-pr/scripts/load-pr-env.sh` | PR Skill 加载既有双仓库发布配置；不负责新建工作树或依赖安装 |
| `/home/tsk/projects/darpa_fullstack/service/frontend-build.sh`、`frontend-start.sh`、`backend-start.sh`、`run.sh` | 集成后的常驻服务构建与启停，带已有服务锁。前端 build 会停止共享前端，调用前必须确认占用，不能当任务树的独立验证入口 |

## 当前发布缺口与下一步

2026-10-23 10:24（Asia/Shanghai）再次读取远端 main，确认下表引用；本地名为 main 的旧引用没有用于判断发布状态。

| 仓库 | 本地 develop | 远端 main |
| --- | --- | --- |
| fullstack | `c44cd7b6` | `03acd79a` |
| backend | `a78365d9` | `8a9b3641` |

远端 main 的 fullstack AGENTS 仍写“默认基线为 develop”，并允许沿用 develop 的整合历史。它与用户当前独立 PR 约定冲突。远端 main 不含前端 `service/test.sh`、`service/Dockerfile.frontend` 和后端 `scripts/test.sh`、`Dockerfile.test`。main 的后端 Hook 仍调用宿主 `uv run`；共享配置启用 Hook，不会自动把 Hook 正文升级到 develop 版本。

最直接的后续行动是先将已经完成的“独立 PR 方法论”和“容器验证”两个主题分别按现有发布流程进入 F，核对两仓库的配套顺序。其来源分支、主题提交和本地集成提交保存在[改造方案](开发流程改造方案.md#实施记录和验证)。此后新分支从 F 创建，才能同时带上正确的规则、Skill 和测试入口；不要为取得新入口而把整个 develop 合回主题分支。

清理按上表执行即可，人物主题收尾后再集中处理其研究与验证工作树。当前缺口有明确的现成改动可发布，本次没有新增总控 Skill、自动回收框架或额外常驻环境。
