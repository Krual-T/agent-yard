---
type: Technical Design
title: DARPA 开发流程改造方案：依赖复用与独立 PR
description: 独立主题 PR 方法论与 Docker 验证入口已实施；前后端依赖跨 worktree 复用，本地 develop 已集成，远端 main 尚未发布
tags: [darpa, git, worktree, docker, development]
status: stable
generated:
  by: agent:jarvis
  at: "2026-12-15T20:22:15+08:00"
sources:
  - id: container-implementation
    resource: command://ssh/fayu-dev-tsk/2026-10-23-container-validation
    author: agent:jarvis
  - id: methodology-implementation
    resource: command://ssh/fayu-dev-tsk/2026-10-22-independent-pr-workflow
    author: agent:jarvis
  - id: request
    resource: conversation://lifekernel/2026-10-22-worktree-practices
    author: human:tang-shaokun
  - id: research
    resource: /semantic/concepts/engineering/git-worktrees.md
    author: agent:jarvis
  - id: repository-inspection
    resource: command://ssh/fayu-dev-tsk/2026-10-22-development-workflow-design
    author: agent:jarvis
---

# DARPA 开发流程改造方案

本方案记录规则、Skill、脚本和环境的实际配置。用户明确并发开发，每个主题使用 `user/tangshaokun/*` 来源分支，直接向最终目标分支 F 提 PR；F 是目标分支的通称，DARPA 当前实际目标为 `main`。各任务从最新 F 创建独立 worktree，提交的差异只包含本主题。现有常驻 `develop` 服务用于组合验收，任务验证通过临时容器复用前后端依赖镜像。完整验收批次全部进入 F 后，核对跟踪文件与固定验收提交中的文件是否一致。

截至 2026-10-23，分支方法论和容器验证入口均已集成到开发机本地 `develop`。第二组全新 worktree 已证明前后端安装层复用，前端生产构建、类型检查和真实前后端联调通过。常驻开发服务继续使用原有环境，没有重启。环境主题尚未推送中央远端，也未创建或合并 PR；新分支从 `origin/main` 创建后要原生带有这些入口，仍需本主题进入远端 F。

2026-10-23 的[工作树盘点与执行链路](/episodic/2026/10/23/investigations/git-worktrees/2026-10-23-worktree-inventory.md)进一步核实：远端 main 的项目规则仍以 develop 为默认基线，后端 Hook 仍走宿主 uv，新 Docker 入口尚不存在。该页记录可回收候选、必须保留的活跃现场，以及 AGENTS、Skill、脚本和 Hook 各自如何生效；本轮仅盘点，没有批量清理旧工作树。

## 已有入口与修改范围

目标主机为 `fayu-dev-tsk`，fullstack 根目录为 `/home/tsk/projects/darpa_fullstack`，后端为其中独立仓库 `darpa_backend`。环境主题分别从当时最新 `origin/main` 的 fullstack `092546cb`、backend `e6525355` 创建。两个仓库使用 `user/tangshaokun/20261022_chore_container_validation`；只将本主题提交集成到 `develop`，没有将主线的其他变更整批带入验收分支。fullstack 原有 `.vscode/settings.json` 修改保持原样。

| 对象 | 已有能力 | 本轮结果或后续范围 |
| --- | --- | --- |
| LifeKernel `.agents/development.md` 与 DARPA 两份 `AGENTS.md` | 任务工作树、自动集成、服务更新与回收 | 已明确远端 F 基线、个人主题分支、本地组合验收及冲突归属 |
| `.agents/skills/fayu-team/generate-pr/` | 双仓库 PR、固定验收提交与最终文件比较 | 已核对来源前缀、目标 F 和单主题范围；区分单个 PR 候选与组合验收 |
| `.agents/skills/fayu-team/write-darpa-tests/` | 测试范围、真实依赖与本地门禁 | 已接入容器入口，复用 `quality_gate.py`、`change_impact.py` 的测试选择和政策 |
| 后端 `.githooks/pre-commit`、`pre-push` | 已启用的提交与推送门禁 | 已通过后端容器入口执行，保留参数、stdin 和退出码 |
| `service/` | 常驻服务构建、启停、锁和 HTTP 验证 | 已增加前端临时验证入口及 README 用法，常驻服务入口保持原有职责 |

通用开发约束由 `.agents/development.md` 维护，DARPA 的命令和部署位置由项目规则与 `service/README.md` 维护。现有 Skill 已覆盖测试和发布职责，继续在这些入口维护对应流程。

## 容器验证实现

主要入口如下；各路径相对其所属仓库：

| 仓库 | 新增文件 | 职责 |
| --- | --- | --- |
| fullstack | `service/Dockerfile.frontend` | 安装前端依赖并携带当前源码，基于后端依赖镜像执行检查、联调和构建 |
| fullstack | `frontend/.dockerignore` | 限定构建上下文，排除配置、宿主依赖和构建产物 |
| fullstack | `service/test.sh` | 构建或复用前端镜像，执行临时验证命令 |
| backend | `Dockerfile.test` | 安装后端第三方依赖，保留现有 dev 测试依赖组 |
| backend | `.dockerignore` | 排除配置、宿主依赖和运行数据 |
| backend | `scripts/test.sh` | 后端直接验证与 Git Hooks 共用的容器入口 |

两个仓库分别拥有验证入口，因为现场已有脱离 fullstack 目录的后端工作树。后端 Hook 必须能从自己的仓库独立运行。两个入口按脚本位置定位当前仓库，接受 `-- <命令及参数>`，使用本次构建返回的实际镜像 ID 执行，避免并发争用可变标签；返回原命令退出码。

后端另有 `docs/container-validation.md`、容器行为目录与系统测试；前端已有联调脚本支持 `DARPA_TEST_BACKEND_ROOT`，可以读取挂载的后端源码。前端通过后端 `--build-only` 获取镜像 ID，以该 ID 生成引用标签，完成组合镜像构建后委托后端 `--image` 入口运行，复用配置隔离、Git 元数据及 Testcontainers 设置。

PR 验证使用 `generate-pr` 中的现有 Git 命令：核对个人来源与最终目标，按实际方式构造合并候选，再检查必要测试。要求整批文件一致时才执行累计模拟和完整端点比较；模拟顺序不要求来源预先互相合入。当前方法论修改通过 Skill 正文和引用说明交付。

## 依赖与验证如何运行

本次复用开发机已有 Docker Server `26.1.3` 和 BuildKit。任务验证按需启动临时容器，无需再配置一套常驻应用环境。前端容器默认 3 GiB、2 CPU，后端默认 2 GiB、2 CPU；通过 `DARPA_TEST_MEMORY`、`DARPA_TEST_CPUS` 调整。Testcontainers 服务使用 fixtures 各自的资源配置。

基础镜像固定 digest。前端采用 Node.js `24.22.0`、pnpm `10.34.5`，后端采用 Python `3.12.12`、uv `0.11.11`。依赖层输入包括锁文件、包清单、运行时及实际影响安装的配置。同一 builder 复用已安装依赖层和 BuildKit 下载缓存；源码变化只更新后续层或挂载内容。pnpm 使用 npmmirror，Python 和 Debian 使用阿里云镜像；首次下载需要代理时使用主机现有 `proxy` 入口，构建接收标准 HTTP(S) proxy 变量。

首次准备、依赖变化和应用编译仍然有成本，镜像与缓存占用共享磁盘。当前入口面向本机 Linux Docker Engine；使用宿主网络及 Docker socket，未验证 macOS、远程 Docker daemon 或独立 CI 主机。缓存保存在当前 builder，迁移主机或清理缓存后需要重新准备。

### 前端

用法：

```bash
./service/test.sh -- pnpm exec tsc --noEmit
./service/test.sh -- pnpm test:agent
./service/test.sh -- pnpm build
```

以当前工作树的 `frontend/` 为构建上下文，先复制依赖声明并安装，再复制源码。容器直接使用镜像内源码和 `node_modules`；PDF 资源与 Next.js 构建产物在容器内生成，结束后随容器回收。`.dockerignore` 排除 `.env*`、宿主依赖及构建产物，同时保留程序需要的 data 和 public。构建使用 `DARPA_TEST_API_URL`，缺省为 `http://127.0.0.1:7006/api`。

`pnpm test:agent` 包含真实 Python 后端、PostgreSQL 和 Redis 联调，因此前端采用包含两端依赖的组合镜像，fullstack 工作树需要嵌套的后端工作树。联调只验证请求受理，不执行模型；装配客户端需要 `DEEPSEEK_API_KEY`、`BIGMODEL_API_KEY`。开发机统一测试配置为 `/home/tsk/.config/darpa/test.env`，权限 `600`，当前只含上述两项。入口自动读取 `${XDG_CONFIG_HOME:-$HOME/.config}/darpa/test.env`，也支持 `--env-file <测试配置文件>`。配置仅在运行时注入，密钥不进入镜像、日志或 Git，新 worktree 无需复制配置。

临时验证不调用会停止共享前端的 `frontend-build.sh`。常驻 develop 的 `frontend-build.sh`、`frontend-start.sh`、`backend-start.sh`、`run.sh` 继续承担原有职责。

### 后端

用法：

```bash
./scripts/test.sh -- python -m pytest tests/<目标文件>
./scripts/test.sh -- python scripts/test_governance/quality_gate.py commit --staged
./scripts/test.sh -- python scripts/test_governance/quality_gate.py push --pre-push
```

镜像根据 `pyproject.toml`、`uv.lock` 等依赖输入，将第三方依赖及 dev 组安装到 `/opt/venv`；不安装指向某个工作树的 editable 项目。当前 backend 工作树按相同绝对路径挂载并设为工作目录，应用从当前源码解析。保留现有 `.test-impact/` 和 `TMPDIR` 约定，命令写出的报告仍可在任务目录查阅。

入口已覆盖以下调用要求：

- **Git 信息。** `quality_gate.py` 和 `change_impact.py` 读取索引、引用与历史。镜像包含 Git，当前 `git-dir` 与 `git-common-dir` 按原绝对路径只读可见，保留门禁所需 Git 环境变量；已被同一挂载覆盖的目录不重复挂载。
- **子进程环境。** `tests/integration/conftest.py` 会执行 `uv run alembic`。入口将 `/opt/venv/bin` 放在命令搜索路径首位，并设置 `VIRTUAL_ENV=/opt/venv`、`UV_PROJECT_ENVIRONMENT=/opt/venv`、`UV_NO_SYNC=1`，使子进程也使用镜像环境。
- **Hooks。** 修改现有 `.githooks/pre-commit` 和 `pre-push` 的最终调用，传入原参数。入口原样传递 stdin，Docker 使用 `-i` 且不分配 TTY，让 pre-push 的引用列表到达原门禁。
- **测试配置。** 工作树已有的普通或符号链接 `.env` 在容器内覆盖为空文件，宿主文件保持原样；不自动继承宿主业务变量。镜像默认 `ENV=test`、PostgreSQL 端口 `1`，fixtures 注入独立测试连接。后端显式外部配置通过 `--env-file` 传入，Docker env-file 可以覆盖镜像默认业务配置；后端普通入口不自动读取前端统一配置文件。
- **真实测试依赖。** 已有 Testcontainers fixtures 创建和回收数据库、Redis 等资源。验证使用宿主 Docker socket、当前用户及 socket 组权限；采用 host 网络，显式设置 `DOCKER_HOST=unix:///var/run/docker.sock`、`TESTCONTAINERS_HOST_OVERRIDE=127.0.0.1`、`TESTCONTAINERS_CONNECTION_MODE=docker_host`。显式 `DOCKER_HOST` 让 Testcontainers 连接宿主 daemon，测试服务可以使用各自的端口映射。真实 PostgreSQL 迁移、Redis 和前后端联调已通过。验证入口不启动常驻 API、worker 或调度器。

直接验证、提交和推送共用同一个后端入口。前端联调同样复用后端的 Docker socket 和测试资源配置。运行结束后回收临时验证容器、临时 HOME 和空配置文件，报告留在当前工作树的 `.test-impact/` 或 `service/.run/`。

## 并发分支和发布的完整顺序

1. 读取远端 F 的最新提交，分别创建 `user/tangshaokun/<A主题>`、`user/tangshaokun/<B主题>` 与各自 worktree。A、B 可以同时实现、测试、审阅，PR 的目标始终为 F。
2. 各主题只提交自身改动。本地验收沿用现有 `develop`，用户选择与远端同名的本地 F 时也可使用；无需为此改名。本地验收分支汇集选定主题，不合回主题分支，也不把尚未合入 F 的 A 作为 B 的默认基线。
3. 准备合并某个 PR 时，读取最新 F，核对来源相对 F 的实际差异、测试结果和业务依赖。A 先通过审阅并获得合并授权时，直接将 A 合入 F。
4. B 随后同步最新 F，通过普通 merge 处理冲突，兼容修改提交在 B 中并重新验证。此时 A 已属于 F，B 相对 F 的 PR 差异仍应只包含 B 及必要兼容修改。F 又前进时，对新变化重新检查。
5. B 的实际来源变化后，更新组合验收候选；全部主题完成后，读取真实 F，与同一批最终验收提交做完整端点比较。目标只合入本批部分主题时，不声明与完整 develop 一致。

合并 F 有先后次序，开发与审阅保持并发。只有代码确实依赖尚未发布的能力时才记录前置条件；不能把从 develop 继承了其他提交解释成必要的业务依赖。含有真实前置能力的任务，等该能力进入 F 后再更新自己的基线和验证范围。

提前组合 A、B 时若在 develop 处理了冲突，这只是预览组合结果。正式发布时，仍由后合入的 B 对最新 F 处理冲突，并使用 B 的最终提交重新验收；仅存在于 develop 的修复不能算作 B 已提交。相同冲突可以复用 Git 已记录的解决结果，但仍需验证最终行为。

本地 F 与远端 F 的名称相同不代表提交相同。本地从同一个 F 提交合入同一个 A，且实际合并方式一致时，可验证该 PR 的候选文件；本地已经包含未发布 B 时只能证明 A+B 的组合。正式 PR 始终为个人 A 分支到远端 F，不将本地验收 F 直接推送。远端 F 或 A 前进后，重新检查受影响部分。

F 撤销过功能时，旧提交仍可能在祖先链上，原来源的 PR 差异可能只剩后续补丁。整理来源时检查当前 F 与候选的完整功能，恢复需要的能力形成新的有效修改；祖先检查不能代替内容验证。

人工验收固定两个仓库的提交，并暂停共享主工作区的合入、检出、构建和重启。其他任务继续在自己的 worktree 工作；验收结束后恢复集成。分别报告完整批次的预测文件和实际 F 文件是否与验收文件一致，两个仓库独立比较，并核对接口配套关系。

已有来源先与当前 F 比较。其他主题已经进入 F 时，不再把它们计入本 PR；仍有额外未发布主题时，从最新 F 建立新的个人主题分支，只选择本主题提交并处理必要适配，保留原分支与历史。#48、#49 曾经合入，随后发生整批发布撤销；本轮以包含该变化的最新 F 为基线，不凭 PR 的历史合并状态推断当前功能仍然存在。

## 实施记录和验证

方法论修改已经完成，提交与集成结果如下。三个仓库使用个人分支 `user/tangshaokun/20261022_chore_independent_pr_workflow`。

| 仓库 | 主题提交 | 实际生效入口 |
| --- | --- | --- |
| fullstack | `ef047b82` | 开发机 develop 的 `4f644fef`，包含项目规则、Skill 正文、独立 PR 流程与 UI 描述 |
| backend | `d1ca3969` | 开发机 develop 的 `6a3bd7e1`，更新后端项目规则 |
| LifeKernel | 本页同批规则提交 | `.agents/development.md` 与开发机 `/home/tsk/.codex/lifekernel/development.md` 部署副本 |

开发机本轮来源基线分别为 fullstack `0b32ecdb`、backend `fe54f7e7`，两者已包含整批发布撤销。向 develop 集成时只移入本主题文档提交，保留运行代码；项目分支前缀的并行修改引发文档冲突，处理后逐文件比较与主题来源一致。后续远端状态需重新读取。

已通过 `skill-creator` 的 `quick_validate.py`、Git 空白检查、旧流程引用检查和后端文档提交门禁。后端门禁通过 `UV_NO_SYNC=1` 和既有 `UV_PROJECT_ENVIRONMENT` 复用主工作区解释器，只执行文档检查；没有安装任务依赖，也没有运行业务回归。规则审阅覆盖同一 F+A、本地已含 B、F 前进后来源解决冲突及功能撤销后完整性检查。旧引用文件由 `references/independent-pr-workflow.md` 接替，历史版本保存在 Git。

2026-10-23 的环境主题使用两个仓库各自的独立提交，集成对应关系如下：

| 仓库 | 主题提交 | 本地 develop 集成提交 |
| --- | --- | --- |
| fullstack | `1187ea1e` | `c44cd7b6`，通过 `cherry-pick -x` 集成 |
| backend | `ad12e9dd` | `a78365d9`，通过 `cherry-pick -x` 集成 |

已完成的验证：

- 后端配置与资源测试 13 项通过；真实 PostgreSQL 迁移和 Redis 测试 2 项通过，无跳过。
- 后端实际提交门禁完成 48 项 governance 测试及 3 项容器系统测试。系统测试覆盖 linked worktree 的 Git 索引与 HEAD、pre-commit / pre-push、stdin、退出码、uv 子进程、普通与符号链接 `.env` 遮蔽、显式测试配置覆盖。
- 前端 151 项纯前端测试通过；真实联调的 2 项 Python 测试通过，包含 14 项聊天交互场景和图片更新，无跳过。`pnpm exec tsc --noEmit` 与 `pnpm build` 均退出 `0`。
- 在第二组全新 worktree 中，两端安装层均为 `CACHED`，得到同一后端镜像 `9510447af70f…` 和前端镜像 `6f4de5999588…`。Python 从新工作树加载应用，Node 从镜像加载依赖；宿主未创建 `.venv` 或 `node_modules`。
- 在第二组工作树临时改变 React 依赖声明，安装步骤重新执行并以 `ERR_PNPM_OUTDATED_LOCKFILE` 拒绝不一致的锁文件，没有使用旧安装层。随后通过文件编辑恢复声明，确认工作区干净。

这些结果证明当前主机的依赖复用与真实调用链可用；没有将所有业务测试记为已通过，也未测量冷启动与热启动的性能倍数。依赖版本未改变，常驻服务没有重启。

验证材料保存在开发机 `/home/tsk/projects/darpa_fullstack/service/.run/container-validation-20261023/`，分为 `frontend/`、`backend/`，包含成功构建、联调、门禁、缓存复用及锁文件不一致检查日志；该目录由 Git 忽略。任务工作树与第二组验证工作树均已回收，主题分支及提交保留。已删除本任务废弃的 Alpine 试验镜像，保留当前依赖镜像与 BuildKit 缓存。

完成回收时，开发机根文件系统可用约 **6.8 GiB，使用率 98%**。后续大量增加依赖版本或镜像前，需要处理磁盘容量；当前没有清理其他任务的镜像、容器或缓存。

若需要恢复宿主验证方式，通过普通文件修改恢复原 Hook 调用，保留提交历史；常驻 develop 的宿主依赖与服务入口仍在。镜像、缓存和测试材料只能在确认归属与占用后单独回收，不执行全局 prune。远端发布需要另外获得授权，两仓库的入口应配套进入 F。
