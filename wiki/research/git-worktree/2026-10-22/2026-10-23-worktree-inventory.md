---
type: Audit
title: Worktree 回收盘点与开发规则执行链路
description: 盘点 DARPA 与 LifeKernel 临时工作树，区分回收候选和活跃现场，核实 AGENTS、Skill、Git Hook、Docker 脚本的职责与 main 发布缺口
tags: [darpa, lifekernel, git, worktree, docker, development]
status: stable
generated:
  by: agent:jarvis
  at: 2026-10-23T14:55:05+08:00
sources:
  - id: remaining-cleanup
    resource: command://ssh/fayu-dev-tsk/2026-10-23-remaining-worktree-cleanup
    author: agent:jarvis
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

截至 2026-10-23 14:55，本任务已完成两轮清理：LifeKernel 回收两个旧工作树，DARPA 回收五个主题目录中的七个 worktree。合计移除九个 Git 工作树登记，分支与提交均保留。DARPA 还剩九个主题目录、十七个临时 worktree；LifeKernel 另有一个正在开发的主题工作树。收尾期间，模型预算研究任务自行交付并回收了 `harness-token-budgets` 工作树。

最新远端 main 已包含人物文档 PR #32 与后端 PR #54，合并提交分别为 fullstack `a537feae`、backend `5b0bd6d6`；两份 clean 来源提交均在 main 历史中。此前的性能 PR #30/#52 和摘要 PR #50 也已合并。剩余目录按未提交内容、运行占用、仍需保留的证据及来源差异分别处理。

实际使用普通 `git worktree remove`，没有强制删除，也没有推送、创建或合并 PR、重启服务。Git 外的测试报告、日志、研究原件和未登记后端残留已移到开发机 `/home/tsk/projects/darpa_fullstack/service/.run/worktree-archive-20261023/`，按原主题保存，根目录权限为 `700`。可重建的依赖、构建缓存随工作树回收；本地 Wiki 派生索引也可重建。源码可从保留分支重新检出。

开发机清理阶段开始与结束的文件系统可用空间分别为 4,041,314,304 和 6,667,157,504 字节，结束时约 6.2 GiB、使用率 98%。同期还有其他开发任务，不把空间差额全部归因于本轮删除。

开发规则与容器入口的实现和验证见[开发流程改造方案](开发流程改造方案.md)；本页后半部分保存机制说明及其发布范围。

## 盘点范围与判断依据

DARPA 开发机为 `fayu-dev-tsk`，fullstack 与 backend 是两个独立 Git 仓库。清理前临时工作树共 24 个：fullstack 13 个、backend 11 个，分布在 14 个主题目录。清理后分别为 9 个、8 个，分布在 9 个主题目录。主工作区与本轮用于更新记录的临时文档工作树不计入临时数量。

两轮均检查 Git 登记、分支和 HEAD、未提交及忽略内容、进程与容器挂载，并查看活跃任务。第二轮重新抓取两仓库远端 main，检查剩余全部登记与主题目录中的 `.git`。中期和近期人物主题共 48 份交付文件与 main 逐文件比较一致；早期主题 28 份文件中 25 份相同，Roy Johnson 的 3 份文件不同，继续保留早期来源。

DARPA 历史上存在整批功能撤销与重新整理独立提交，因此回收同时核对实际内容与交付记录。未跟踪证据、未提交修改、嵌套仓库和活跃任务分别判断；目录容量可能含嵌套目录或共享链接，不直接相加估算可释放空间。

## 回收清单

下表 DARPA 的主题名对应开发机绝对路径 `/home/tsk/projects/worktrees/darpa/<主题名>/darpa_fullstack`；后端位于其 `darpa_backend` 子目录。以下为第二轮盘点和清理后的状态。

| 主题 | 本次判断 | 现场依据与处理条件 |
| --- | --- | --- |
| data-loading-performance-isolated | 保留，PDF 任务正在复用 | 前端已产生新提交 `7c2ad8c5`；后端盘点时有 PDF 线性化实现及测试的暂存内容，测试进程正在占用目录 |
| context-compact-pr | 已回收一个后端 worktree | `41ae2c1e` 已进入 main；报告、运行材料、日志和 `data/knowledge` 已归档。删除已退出的 `drawio-preview-faee171564034b7aaa5d01a900106070` 测试容器，移除外层配置链接与空目录 |
| workspace-canonical-paths | 已回收一个外层 worktree 及后端残留 | 外层 `68b64a63`、原后端分支 `ecb11566` 均在 main 历史中；未登记的后端目录整体归档，其 `.git` 保存为 `archived-git-pointer.txt`，避免旧指针指向已被其他工作树使用的 Git 登记。主工作区的 node_modules 保持原样 |
| persona-director-souls-clean | 保留，容器挂载 | 两端干净，来源 `8583b834`、`d38a49ee` 已合入 main；`sandbox-squid-proxy` 正在挂载其中后端的 `docker/sandbox/squid.conf`，本轮没有重启或迁移该服务 |
| persona-director-souls-main | 保留，未提交内容 | 外层两份文档修改；后端有 123 条状态记录，并且任务记录明确要求保存该验证现场 |
| persona-director-souls-release | 保留，未提交内容 | 后端有 19 条暂存状态记录，任务记录要求保存原始验收现场 |
| persona-validation | 保留，验证与归属现场 | 外层有文档修改和未跟踪 ownership 记录；后端有 41 条暂存状态记录与真实测试材料 |
| persona-sample-packages | 保留，组合验收证据 | 后端 `.test-impact` 保存未通过的真实连续对话及摘要证据；人物任务记录明确要求保留该现场 |
| persona-context-memory | 保留，独立修复尚需核对 | 后端的历史修复与测试提交 `bd722b71`、`9babbc48` 不在 main 历史中；知识库测试文件也与 main 不同，涉及 fixture 和额外断言，保留来源待确认这些旧改动的去向 |
| persona-directors-early | 保留，三份来源材料有差异 | 28 份主题文件中 25 份与 main 相同；Roy Johnson 的 soul 和两份 references 在旧树中还含 J4／NRO 预算重排材料，main 没有这部分，保留来源待业务判断 |
| persona-directors-middle | 已回收前后端两个 worktree | 本主题 24 份人物文件与 main 相同；Git 外测试材料已归档，来源分支与提交保留 |
| persona-directors-modern | 已回收前后端两个 worktree | 本主题 24 份人物文件与 main 相同；Git 外测试材料已归档，来源分支与提交保留 |
| persona-director-research | 已回收一个 worktree | 干净、已进入 main；主题目录外层的 `duncan-raw.9TaMsK` 研究原件也已归档，主题目录已移除 |
| workspace-image-zoom | 保留，未提交功能 | HEAD 虽已在主线历史中，但 `document-reader.tsx` 有修改，`image-reader.tsx`、`test-image-reader.mjs` 未跟踪 |

LifeKernel 的两个旧工作树在删除前均干净，HEAD 已进入本地 main，忽略项仅为可重建的 `wiki/.okf`：

| 绝对路径 | HEAD | 判断 |
| --- | --- | --- |
| `/home/Shaokun.Tang/.codex/worktrees/hhu-login-triggers/LifeKernel` | `4217438f` | 14:26 已回收；`dev/hhu-login-triggers` 分支保留 |
| `/home/Shaokun.Tang/Projects/worktrees/lifekernel/pr-scope-audit` | `6a3e652d` | 14:26 已回收；`user/tangshaokun/20261022_pr_scope_audit` 分支保留 |

LifeKernel 仍保留活跃主题 `/home/Shaokun.Tang/Projects/worktrees/lifekernel/agents-web-chat`，其中有 `.gitignore` 修改和未跟踪的工作台代码。`/home/Shaokun.Tang/Projects/worktrees/lifekernel/harness-token-budgets` 在本轮收尾期间由对应任务完成交付并回收；14:55 核对其成果已进入本地 main，提交及来源分支保留于 `a4c7ebfb`，目录和 Git 工作树登记均已移除。

开发机归档目录下保留 `context-compact-pr`、`workspace-canonical-paths`、`persona-directors-middle`、`persona-directors-modern`、`persona-director-research` 五个主题子目录。资料通过同一文件系统移动保存，没有进入 Git；`.test-impact` 内可能包含原路径引用，重放时按保留分支恢复源码并使用对应归档材料。

旧 `dev/*` 分支作为已有历史保留，不因新命名约定批量改名。实际执行回收时重新检查内容与占用；使用普通 `git worktree remove`，不使用强制删除。嵌套登记先内后外，未登记残留单独核实。分支与提交保留，Git 外证据需要先保存，不能假定删掉目录后也能从 Git 恢复。

## 新 agent 从哪里获得规则

以下机制说明来自 10:24 的规则、Hook 与脚本核查；发布状态已在末节按 14:49 读取结果更新。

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

2026-10-23 14:49（Asia/Shanghai）再次抓取远端 main 并读取本地 develop，确认下表引用：

| 仓库 | 本地 develop | 远端 main |
| --- | --- | --- |
| fullstack | `1b0982b2` | `a537feae` |
| backend | `ab766f46` | `5b0bd6d6` |

远端 main 的 fullstack AGENTS 仍写“默认基线为 develop”，并允许沿用 develop 的整合历史。它与用户当前独立 PR 约定冲突。远端 main 不含前端 `service/test.sh`、`service/Dockerfile.frontend` 和后端 `scripts/test.sh`、`Dockerfile.test`。10:24 核查时，main 的后端 Hook 调用宿主 `uv run`；各工作树运行自身检出的 Hook 正文，共享 Git 配置负责指定 Hook 路径。

最直接的后续行动是先将已经完成的“独立 PR 方法论”和“容器验证”两个主题分别按现有发布流程进入 F，核对两仓库的配套顺序。其来源分支、主题提交和本地集成提交保存在[改造方案](开发流程改造方案.md#实施记录和验证)。此后新分支从 F 创建，才能同时带上正确的规则、Skill 和测试入口；不要为取得新入口而把整个 develop 合回主题分支。

本轮安全范围内的清理已完成。剩余目录按上表的未提交内容、运行挂载、验收证据与来源差异处理；人物主题收尾后继续回收其研究与验证工作树。开发规则与容器入口已有独立主题成果，后续按现有发布流程交付。
