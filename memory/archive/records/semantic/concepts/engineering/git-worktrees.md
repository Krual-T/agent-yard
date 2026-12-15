---
type: Research Report
title: Git worktree 最佳实践与当前开发流程诊断
description: 对照官方文档与相关 skill，分析 worktree、Docker 依赖复用、独立 PR 冲突处理及 develop 与 main 的验收一致性
tags: [git, worktree, docker, codex, development, skills]
status: draft
generated:
  by: agent:jarvis
  at: 2026-10-22T20:05:04+08:00
sources:
  - id: owner-request
    resource: conversation://lifekernel/2026-10-22-worktree-practices
    author: human:tang-shaokun
  - id: current-development-rules
    resource: git://lifekernel/be48e26e6e905d2317c4d4f7e5f8f56a3059ab36/.agents/development.md
    author: project:lifekernel
  - id: darpa-environment
    resource: /semantic/entities/projects/darpa-dev-environment.md
    author: system:jarvis
  - id: historical-cleanup
    resource: /semantic/entities/infrastructure/fayu-storage-capacity.md
    author: system:jarvis
  - id: readonly-inspection
    resource: command://ssh/fayu-dev-tsk/2026-10-22-worktree-practices
    author: agent:jarvis
  - id: git-worktree
    resource: https://git-scm.com/docs/git-worktree
    author: project:git
  - id: git-workflows
    resource: https://git-scm.com/docs/gitworkflows
    author: project:git
  - id: codex-worktrees
    resource: https://learn.chatgpt.com/docs/environments/git-worktrees
    author: organization:openai
  - id: codex-environments
    resource: https://learn.chatgpt.com/docs/environments/local-environment
    author: organization:openai
  - id: superpowers-worktrees
    resource: https://github.com/obra/superpowers/blob/main/skills/using-git-worktrees/SKILL.md
    author: project:superpowers
  - id: superpowers-finishing
    resource: https://github.com/obra/superpowers/blob/main/skills/finishing-a-development-branch/SKILL.md
    author: project:superpowers
  - id: worktrunk
    resource: https://worktrunk.dev/
    author: project:worktrunk
  - id: worktrunk-skill
    resource: https://github.com/max-sixty/worktrunk/blob/main/skills/worktrunk/SKILL.md
    author: project:worktrunk
  - id: docker-cache
    resource: https://docs.docker.com/build/cache/optimize/
    author: organization:docker
  - id: docker-layers
    resource: https://docs.docker.com/get-started/docker-concepts/building-images/understanding-image-layers/
    author: organization:docker
  - id: docker-watch
    resource: https://docs.docker.com/compose/how-tos/file-watch/
    author: organization:docker
  - id: docker-project-name
    resource: https://docs.docker.com/compose/how-tos/project-name/
    author: organization:docker
  - id: docker-volumes
    resource: https://docs.docker.com/reference/compose-file/volumes/
    author: organization:docker
  - id: uv-docker
    resource: https://docs.astral.sh/uv/guides/integration/docker/
    author: organization:astral
  - id: git-merge
    resource: https://git-scm.com/docs/git-merge
    author: project:git
  - id: git-diff
    resource: https://git-scm.com/docs/git-diff
    author: project:git
  - id: backend-pr48
    resource: https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/48
    author: system:codeup
  - id: backend-pr49
    resource: https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/49
    author: system:codeup
---

# Git worktree 最佳实践与当前开发流程诊断

调研日期：2026-10-22，Asia/Shanghai。汤少坤提出，感觉当前开发使用 worktree 的方式存在明显问题，要求上网调查最佳实践和相关 skill。本文对照公开一手资料与本机 LifeKernel、Fayu 开发机 DARPA 的现场。独立主题 PR 方法论随后按本人要求修改并同步规则与 Skill，实施范围见[开发流程方案](/semantic/entities/projects/lifekernel/development/development-workflow-design.md#实施记录和验证)；环境改造仍待实施。

同日后续明确的要求：不能接受每个工作树反复下载、安装和配置环境；每个 PR 使用独立分支；本批 PR 全部合入后的 `main` 应与本批 `develop` 验收版代码一致。用户提出包含前端的 Docker 开发方案，并要求评价另一位 agent 关于 Docker 与 worktree 的分析。Docker 及正式流程改造仍在讨论，本文没有实施这些改造。

具体需要修改的 Skill、脚本、配置和实施顺序见[开发流程改造方案](/semantic/entities/projects/lifekernel/development/development-workflow-design.md)。方案采用一套常驻 develop 环境兼顾开发联调与人工验收，任务验证按需运行。

用户随后明确：并发开发，各主题必须由 `user/tangshaokun/*` 分支直接向最终目标 F 提 PR；A 先合入 F，B 有冲突时在 B 分支同步最新 F 并处理。F 是目标分支的通称，DARPA 当前为 `main`。新主题从最新 F 创建，不继承整个 develop，也不默认建立主题之间的前置关系。

## 并发主题与 PR #48 核对（2026-10-22 22:03）

通过开发机现有 `yx pr view`、`yx pr list` 与远端 Git 引用核对，后端 [PR #48](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/48) 的来源为 `user/tangshaokun/20261022_feat_workspace_download`，目标为 `main`，当前状态为 `MERGED`。来源提交 `07b71c5c` 的直接历史依次包含执行恢复 `23e3a133`、上下文整理 `3c6d62db`、上下文验证记录 `8cfa3f2f`，最后才是工作区下载提交 `07b71c5c`。

PR #47 合入后的 main 为 `882c9763`。相对该提交，#48 来源仍新增上下文整理、其验证记录和下载三项提交。因此，执行恢复已经属于目标分支，而上下文整理仍随下载 PR 一起进入范围。PR #48 描述也明确列出累计能力；这能证明来源包含多个主题，尚不能仅凭提交关系认定下载功能必须依赖上下文整理。

同时核实了 [PR #49](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/49)：来源为 `develop`，目标为 `main`，更新时间为 21:56:49，状态为 `MERGED`。它与 #48 都登记合并结果 `9a47873bc6563dfd93505cbd6b84861daa2dc376`。该 Git 提交的两个父提交是 main `882c9763` 和 develop `d4fb0e85`；后者在 #48 来源之上还包含资料读取性能改动及测试资源清理。本次读取的远端 main、develop、下载来源分支分别指向 `9a47873b`、`d4fb0e85`、`07b71c5c`。Git 与平台记录共同说明实际进入 main 的范围比 #48 的来源更大；不能把 #48 的 `MERGED` 状态解释为平台单独只合入了下载主题。

现有项目规则与 `generate-pr/references/develop-to-main.md` 仍要求从 develop 创建主题，并在主题中合入最新 develop。这会自然产生累计来源。后续流程应明确：从 F 创建独立个人主题分支，只同步 F；develop 只承载选定主题的组合验收。所有 PR 可以并发开发和审阅，向同一 F 的合并依次执行；后合入者适配最新 F。只有真实代码依赖才要求先发布某个能力。

上述记录是 22:03 的发布快照。此后其他任务完成整批发布撤销，本轮方法论工作树分别从 fullstack `0b32ecdb`、backend `fe54f7e7` 创建；PR 范围整理另见[独立 PR 恢复记录](/archive/records/semantic/entities/projects/darpa/2026-10-22-pr-scope-recovery.md)。旧提交仍在祖先链上，不能据此认定被撤销的功能仍在 F 中。后续发布从最新 F 检查完整功能和实际差异；只有完整批次全部合入后，才比较最终 F 与该批固定验收版。本任务只提交和同步方法论文件，没有推送中央远端或操作 PR。

## 判断与依据

**现行流程需要调整，优先处理分支的基线与发布关系，以及任务隔离后的环境准备和回收责任。** 并行修改使用独立工作目录有充分理由。当前规则把“所有开发任务使用工作树、合入开发分支、更新共享服务、回收工作树”连成统一完成条件，任务各自验证、共享分支集成和运行服务的执行责任需要进一步明确。

其中，DARPA 同时要求从 `develop` 派生任务、吸收最新 `develop`，以及把任务按多个 PR 发布到 `main`。后面的任务会继承前面其他主题的提交，多个 PR 因此形成累计发布关系。用户已明确要求每个 PR 使用独立分支；还需区分分支各自存在、PR diff 只包含本主题，以及改动可以任意顺序发布。真实依赖存在时，不能仅凭独立分支承诺任意顺序合并。

调研初始读取的[开发协作规则](git://lifekernel/be48e26e6e905d2317c4d4f7e5f8f56a3059ab36/.agents/development.md)已说明未跟踪配置、依赖、端口、数据库和容器的边界，也要求复用当前任务工作树与保护未交付内容。这些原则继续保留。当时需要修订的部分包括规则适用范围、发布目标与任务基线不一致，以及环境准备缺少可重复执行的项目入口。

## 当前现场

本节是 2026-10-22 约 20:00 的本地状态快照，没有执行 fetch，不能解释为中央仓库或生产部署的实时状态。

| 对象 | 只读核对结果 | 能说明什么 |
| --- | --- | --- |
| DARPA fullstack | 19 个登记工作树，包含 1 个主工作区 | 有 18 个辅助检出，包含开发、研究和 PR 用途 |
| DARPA backend | 16 个登记工作树，包含 1 个主工作区 | 有 15 个辅助检出；与前端部分嵌套，不能把 33 个辅助检出当作 33 项独立任务 |
| Fayu 根文件系统 | ext4，295 GiB，普通用户可用约 3.4 GiB；随后复查约 3.6 GiB，均为 99% | 已存在实际容量约束；尚不能把整盘使用量归因于工作树 |
| fullstack `develop` | `dd172e3dd3b0d945c01fe2f23d719c93f97b522a` | 最近第一父历史连续出现三次 `Merge branch 'develop' into dev/workspace-download` |
| backend `develop` | `07b71c5cede364dbbd93a41e6aeb714b98c45a2b` | 本次核对的开发基线，工作区 Git 状态干净 |
| LifeKernel | 主工作区外有 3 个辅助工作树；其 HEAD 均已在 `main` 历史中，Git 状态干净 | 存在可以进一步核对生命周期的对象；未检查全部忽略文件和进程，不能直接判为可删除 |

DARPA 本地 `main...develop` 的仅右侧提交数分别为 364、349，本地 `main` 均为相应 `develop` 的祖先。这些是历史提交数量，包含整合提交，不能解释为独立功能数量。连续 merge 证明任务分支参与累计集成；没有逐项核对每次整合需要，不能据此断定这三次操作均属多余。fullstack 主工作区原有 `.vscode/settings.json` 修改保持原样。

[10 月 18 日清理记录](/semantic/entities/infrastructure/fayu-storage-capacity.md)记载累计移除 73 个工作树登记，整盘可用空间净增加约 32.2 GiB。记录还确认共享 Squid 容器曾挂载临时任务目录中的配置，以及一处任务目录保留真实业务解析数据。历史问题早于 10 月 19 日统一规则，不能反过来归因于后来的规则。

读取的开发机依据包括两仓库 `AGENTS.md`、`generate-pr/SKILL.md`、`generate-pr/references/develop-to-main.md`、Git 工作树与分支历史。这里只将 PR skill 当作研究对象，没有调用其发布流程。

## 一手资料支持的做法

### 用独立工作目录保护并行修改

Git worktree 为同一仓库提供多个检出，每个检出有独立的 `HEAD`、index 和文件目录，提交对象与多数引用仍然共享。同一分支通常只能在一个工作树中检出；临时比较、测试可以使用 detached HEAD。[Git 官方说明](https://git-scm.com/docs/git-worktree)

据此，我建议按**需要独立交付的改动与并行写入者**确定隔离范围。同一功能的后续反馈继续使用原工作树；阅读、研究、代码问答无需仅为了流程建立检出。单个写入者串行完成的小型修改，在能够独占当前目录与任务分支时也可以原地完成。已经处于合适的隔离目录时复用，避免重复创建。两个并行写入者各用自己的目录；只读审阅可以直接读取已有提交。我们经常并行开发，独立工作树仍是多数代码任务的合理选择。

“已经是 linked worktree”只证明 Git 结构，仍需核对它是否属于当前任务、基线是否适用、是否有其他写入者。无法仅凭目录路径判断所有权。

### 让任务分支适合最终发布目标

Git 的官方工作流建议主题分支从最终需要接收它的较稳定分支派生，并提醒只有明确依赖、接口变化或冲突等理由时才把集成分支合回主题。官方也提供临时集成分支，用于组合测试多个主题，并明确不在这种临时分支上继续派生开发。[Git 官方工作流](https://git-scm.com/docs/gitworkflows)

这不意味着从 `develop` 开发普遍错误。不同发布目标对应不同关系：

| 发布目标 | 合适的分支关系 |
| --- | --- |
| 多个主题分别向目标 F 提 PR，并保留选择合并的能力 | 从 F 创建个人主题分支；把主题合入 `develop` 做组合验证；前置能力发布后从 F 同步 |
| 一批开发成果整体发布 | 从 `develop` 持续集成，固定验收版本，以整批 PR 发布；多个累计 PR 需要明确先后依赖 |

根据用户明确的并发与独立 PR 要求，新主题从最终目标 F 创建，来源使用 `user/tangshaokun/*`。任务仅同步 F；真实依赖的能力先进入 F 后，后续主题再更新自己的基线。现有累计 PR 规则需要相应替换。既有分支保留已交付历史，PR 范围重新按当前 F 判断；整合冲突导致的兼容修改进入对应主题并重新验证。

### 使用宿主提供的工作树管理

Codex 官方提供在 worktree 中直接验证与 Handoff 到 Local 两种路径，也区分由 Codex 管理的临时工作树和永久工作树。永久环境适合长期使用；临时环境由宿主管理其恢复与回收。[Codex 官方说明](https://learn.chatgpt.com/docs/environments/git-worktrees)

当前会话确实提供原生 `create_worktree` 工具；它在当前 chat 的主机创建，并要求用配套 archive 工具回收。其默认基线是远端默认分支，且不复制未提交内容。项目的 `develop` 需求必须显式指定；通过本机会话 SSH 管理 Fayu 时，也不能假定这个本机工具会在 Fayu 创建目录。

因此，优先使用**目标开发主机上可用的宿主原生管理**；宿主不支持目标环境时，使用该主机现有的 Git 或统一工具。创建、附着、交接、回收应使用同一管理方式，并在既有任务记录中说明负责人。目录名含有 `.codex`、`worktrees` 或 `.worktrees` 均不足以证明管理归属。

### 让环境准备可以重复执行

Codex 的 Local environments 支持在创建工作树时执行 setup，并把启动、构建、测试定义为项目操作。[官方环境说明](https://learn.chatgpt.com/docs/environments/local-environment)

DARPA 已确认的宿主机依赖准备入口是后端 `uv sync --locked` 与前端 `pnpm install --frozen-lockfile`。沿用宿主机方案时，在项目既有入口中串联必要配置和依赖，复用包管理器缓存；只准备本任务涉及的仓库和组件。Python 环境、可写依赖目录和构建产物按工作树隔离，业务数据与共享服务配置继续使用固定位置。后续 Docker 候选方案进一步复用镜像中已安装的依赖，见下节。

Codex 官方还支持用 `.worktreeinclude` 选择复制被 Git 忽略的配置，但该说明限定于本地宿主管理的工作树，不能据此假定 Fayu 上通过 SSH 手动创建的工作树会自动得到配置。[适用范围](https://learn.chatgpt.com/docs/environments/git-worktrees)

需要运行预览的任务为自身确定端口、允许使用的数据库或 schema、Redis 命名空间、队列、Docker project 与挂载目录。只改端口不能隔离会消费同一任务队列的 worker。代码或文档任务也不需要自动启动整套服务。

“验证任务改动”“将提交集成到 develop”“更新共享运行实例”“回收任务目录”分别记录实际状态。开发者继续承担整合与交付责任，具体操作遵循服务占用和版本要求；共享服务尚不能重启时，已提交源码的保存与不再使用的目录回收可独立判断。

### Docker 能省掉哪些重复工作

**Docker 与 worktree 可以组合，二者不存在固有的结构性冲突。** worktree 为并行改动提供各自的源码检出与暂存区，共享 Git 对象库，其机制不要求工作文件依赖硬链接。容器提供运行进程的环境。只需编辑的工作树可以不启动容器，需要运行测试或预览时才启动相应服务；容器数量由同时运行的任务决定，不必等于工作树数量。[Git worktree](https://git-scm.com/docs/git-worktree)

需要分开处理三种成本：

| 成本 | 复用手段 | 仍需处理的部分 |
| --- | --- | --- |
| 重复下载依赖 | 包管理器缓存、BuildKit cache mount | 环境重建时仍可能需要安装、链接或复制文件 |
| 重复安装相同依赖 | 将依赖安装放在源码之前，复用命中的镜像层 | 依赖输入、运行时或安装配置变化时重建相关层 |
| 重复手工配置 | 项目统一启动入口与配置注入 | 运行实例各自的端口、可写目录和数据资源归属 |

Docker 可以复用不可变镜像层；缓存命中时可以跳过对应安装步骤。缓存目录则支持安装步骤重新执行时复用下载内容。这两者的收益不同。[Docker 构建缓存](https://docs.docker.com/build/cache/optimize/) uv 官方同时推荐缓存挂载与分离第三方依赖安装层，后者避免应用源码变化触发全部依赖重装。[uv Docker 指南](https://docs.astral.sh/uv/guides/integration/docker/#intermediate-layers)

前端可在容器内运行开发服务器并保留热更新。源码通过选择性挂载或 Compose Watch 同步，依赖保留在容器环境中；避免源码挂载遮蔽镜像里的依赖目录。`node_modules` 按工作树绑定到宿主机只是可选做法，会保留每份独立安装的成本，也有原生模块平台兼容问题，不能视为默认最佳方案。Docker 官方的 Watch 示例明确排除 `node_modules`，源码修改触发同步，依赖输入变化触发重建。[Compose Watch](https://docs.docker.com/compose/how-tos/file-watch/)

在我们的 Linux 开发机上，我倾向一个长期 `develop` 集成环境，任务测试或预览按需启动前后端容器，相同依赖复用镜像层；`.next` 等可写产物按运行实例隔离。数据库、Redis 和队列只在有明确命名空间及写入边界时共享；迁移或隔离性测试按需要使用独立资源。首次拉取、依赖变化和应用构建仍有成本；Docker 也会占用磁盘，不应在未测量前承诺整体更快或更省空间。

### 对另一位 agent 分析的核对

共享数据库、队列和卷可能互相影响，这项提醒成立；但其中几项表述需要收窄：

- **Compose 项目名。** 并发运行多套环境应确保项目名不同，可用 `-p` 或 `COMPOSE_PROJECT_NAME`。默认名来自 Compose 项目目录，并非不显式设置就必然冲突。DARPA 任务目录末级经常同名，显式命名在这里尤其有价值。项目名不会隔离固定宿主机端口，显式 `name:`、`external` 卷及相同宿主机绑定目录也需要分别确认。[项目名](https://docs.docker.com/compose/how-tos/project-name/)、[卷命名](https://docs.docker.com/reference/compose-file/volumes/)
- **槽位。** 编号和固定端口公式是一种可选的分配策略；当前证据不足以把它认定为 Docker 与 worktree 组合的必要前提。只有确实需要稳定编号及地址时，再考虑维护槽位分配与回收。
- **安装慢 5–6 倍。** 用户提供的分析没有对应基准、机器、版本和挂载条件。macOS 文件共享的性能不能直接外推到当前 Linux 主机；本轮不采信该倍数作为选型依据。
- **与生产完全一致。** 镜像可以固定其包含的运行时与系统依赖；环境变量、挂载、数据库状态及宿主内核等仍影响实际运行，不能承诺环境差异彻底消除。

因此，原生共享缓存值得保留，但它只解决了部分重复成本。用户的要求还包括减少重复安装和手工配置，依赖镜像层与统一启动入口仍值得小范围验证。后续若获准试验，应比较相同依赖下新增任务的准备时间、是否仍下载或安装，以及依赖变更后的正确重建；退出时停止试验容器并恢复原有启动入口，保留原生开发方式。

### A、B 独立 PR 与冲突解决的归属

从 `main` 派生 A、B，依次合入 `develop` 并解决冲突时，解决结果 R 保存在 `develop` 的合并提交中。原始 A、B 分支没有因此改变。分别把原始 A、B 合向 `main`，不会自动带入只在 `develop` 上的 R。[Git merge](https://git-scm.com/docs/git-merge#_true_merge)

针对已确认目标，建议的简单顺序是：

1. 保存本批 `develop` 验收提交，确定 A、B 的实际版本和 A → B 的发布顺序。
2. A 自身验证通过后，将 PR A 合入 `main`。
3. 在 B 分支整合最新 `main`，按已验收的冲突解决方式处理 A、B 的冲突，让必要兼容修改进入 B。
4. 用当前 `main` 和更新后的 B 重新组成本批验收候选，确认与原验收版的差异并完成必要验证，固定最终验收提交 T。候选使用独立分支，保留现有 `develop` 历史与其他任务内容。
5. 合并 PR B。此时 A 已在 `main`，B 相对 `main` 的改动仍是 B 及其必要兼容修改，PR 和分支各自独立。

A、B 的开发和审阅可以并行；A 合入 F 后，B 吸收的是已经成为目标分支内容的 A，B 相对 F 的差异仍应只有 B。提前组合验收的冲突可以在 develop 中记录，但正式发布仍需由 B 适配最新 F，并用最终来源重新验收。不要把整个 develop 合回主题。相同冲突可用 `git rerere` 辅助复用已记录的解决结果，仍需验证业务含义。

本批完成后，对实际 `main` 与固定验收提交 T 做两端点比较，例如 `git diff --exit-code <T> <main-sha> --`。无差异且退出码为 0，才能说明 Git 跟踪的文件一致；不要求提交 SHA 相同，也不用三点 diff 代替。实际 PR 使用 merge、squash 或 rebase 时，候选按同样方式构造；期间 `main` 又前进就重新对齐验收。持续变化的 `develop`、未提交文件与运行数据不能代替本批固定基准。[Git diff](https://git-scm.com/docs/git-diff)

### 依据可恢复性与使用情况回收

原生 Git 使用 `git worktree remove` 删除工作目录；`prune` 清理已不存在目录的登记。需要保留提交时用分支或其他明确引用保持可达，detached HEAD 中的独有提交应先保存到可恢复位置。[Git 官方说明](https://git-scm.com/docs/git-worktree)

建议创建时就在当前任务记录工作树路径、分支或提交、目标基线、管理者和涉及的运行资源。交付时检查源码与必要文件已保存、没有其他任务或进程使用、没有唯一配置或业务数据；符合条件后由其管理者回收。PR 需要继续修改时可以保留，纯候选审阅目录完成用途后可以删除目录并保留分支。Git 状态干净或提交已经合入，均不能单独证明删除条件成立。

## 相关 skill 的调查与选择

以下均读取了作者仓库的 skill 正文；本轮没有安装或执行这些外部 skill。

| Skill | 可以复用的内容 | 在我们这里的取舍 |
| --- | --- | --- |
| [Superpowers：using-git-worktrees](https://github.com/obra/superpowers/blob/main/skills/using-git-worktrees/SKILL.md) | 创建前识别已有隔离；优先原生工具；遵循已声明的目录选择 | 值得吸收这些原则。通用 `npm install`、`poetry install` 示例需替换为项目真实入口；还需核对已有工作树是否适合当前任务 |
| [Superpowers：finishing-a-development-branch](https://github.com/obra/superpowers/blob/main/skills/finishing-a-development-branch/SKILL.md) | 按环境区分合入、PR、保留与回收 | 可以参考生命周期区分。其反复菜单确认不适合本人已授权自动收尾的习惯，且当前回收归属仍有下述具体问题 |
| [Worktrunk 官方 skill](https://github.com/max-sixty/worktrunk/blob/main/skills/worktrunk/SKILL.md) | 配套 `wt` CLI，集中查询、目录选择、setup、合入和回收 hook | SSH 开发场景值得考虑的工具候选。先满足项目发布与环境约束，再决定采用；不能直接套用默认合入行为 |
| [wtflow：worktrunk-workflows](https://github.com/Sylearn/wtflow/blob/main/SKILL.md) | 对 Worktrunk 的服务、数据库、hook、交接和排障提供流程参考 | 需要特定场景说明时查阅；选择 Worktrunk 时优先使用工具作者维护的 skill，减少重复规则 |

Superpowers 当前 `finishing-a-development-branch` 按 `.worktrees/`、`worktrees/` 路径判断回收归属，可能误判用户自定义位置。作者于 2026-09-26 提交的 [Issue #2397](https://github.com/obra/superpowers/issues/2397)在本次查阅时仍为 Open；读取的 `main` 正文也保留这一逻辑。这是当前文本可核对的缺陷，不能因为 skill 较流行就将其当作完整答案。

Worktrunk 的默认 `wt merge` 包含 squash、rebase、合入与删除工作树及分支，还可能纳入未提交内容。[官方 merge 说明](https://worktrunk.dev/merge/) 这些默认行为与本项目保留共享历史、只提交当前任务文件、回收目录时保留分支的要求存在冲突，需要显式选择操作及参数。其 [remove 说明](https://worktrunk.dev/remove/)提供保留分支的选项，不能直接把示例命令当作现行规则执行。

Worktrunk 的 setup、验证和回收 hook 可以集中维护，但同一工作树中的 Git 写入与修改相同文件的 hook 需要按依赖串行。[官方 hook 说明](https://worktrunk.dev/hook/)

还有一项与机器直接相关的限制：Worktrunk 的依赖与构建目录快速复制依赖文件系统 reflink；官方说明 ext4 会执行完整复制，Python `.venv` 则不应复制，使用 `uv sync`。[copy-ignored 说明](https://worktrunk.dev/step/#wt-step-copy-ignored) 因此不能预期安装 Worktrunk 就能消除当前服务器上的依赖和构建目录容量问题。

## 建议采用的流程

1. **进入任务时决定隔离范围。** 只读任务直接查阅；需要写入时复用本任务合适的工作树，或为独立并行改动创建工作树。串行小改动可以使用独占的当前目录与任务分支。按项目实际运行位置选择主机。
2. **从最终目标建立个人主题分支。** 各主题从最新 F 创建 `user/tangshaokun/*` 分支，直接向 F 提 PR，develop 用于组合验收。后合入的任务同步最新 F，并在自己的分支处理冲突；真实前置能力先发布到 F。
3. **准备任务需要的环境。** 使用项目现有包管理与 setup 入口，分配确实需要的预览和数据资源，记录访问方式；避免每次重复准备无关组件。
4. **共享集成由一个明确执行者串行推进。** 各任务提交并完成必要验证后，集成操作依据当时的目标状态执行，验证最终组合，再按已有授权更新共享服务。独立工作树不能代替共享资源协调。
5. **交付与回收分别核对状态。** 报告源码提交、开发分支集成、PR、实际运行版本和目录是否仍有用途。宿主管理的目录交由宿主回收；手动目录由创建方安全回收，提交与必要文件保持可恢复。

LifeKernel `.agents/development.md`、DARPA 两份 `AGENTS.md` 和现有 `generate-pr` 已同步独立来源、远端 F 基线、冲突归属与验收规则。本地验收分支可沿用 develop 或同名 F；相同目标、来源与合并方式对应具体 PR 的候选，本地另含未发布主题时只证明组合结果。环境准备入口按[方案](/semantic/entities/projects/lifekernel/development/development-workflow-design.md)另行实施。

若进一步采用 Worktrunk，需要在目标主机用一个独立小改动验证：正确基线与管理归属、锁文件依赖准备、前后端配套、运行资源隔离、合入时无关内容保护，以及保留分支后的回收。通过后再决定是否安装为常用能力；退出方案是保留标准 Git 工作树与分支，移除相关 hook 和工具入口。选择外部工具不要求重新克隆仓库或改变现有 Git 历史。

## 结论的边界

本次证据足以支持按并行和隔离需要选择工作树、按发布目标选择任务基线，并明确工作树和共享运行资源各自的责任。没有逐项恢复 33 个辅助检出的全部任务、忽略文件与占用关系，因此没有给出删除清单；也没有测量采用新流程后的工时或磁盘收益。目录体积扫描耗时较长，本轮终止了自身发起的该项只读统计，未取得当前工作树目录的完整占用数字。

相关官方说明及 skill 会更新，本文记录 2026-10-22 读取到的内容。个人来源分支、直接向 F 提 PR 和后合入者处理冲突的要求已由本人明确；方法论已经同步到规则与 Skill，运行环境尚未改造，依赖复用收益尚未测量。
