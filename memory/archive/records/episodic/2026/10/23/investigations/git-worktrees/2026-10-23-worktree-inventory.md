---
type: Audit
title: Worktree 回收盘点与开发规则执行链路
description: 盘点 DARPA、DATGS、RAG 与 LifeKernel 工作树，记录回收与恢复入口，核实 AGENTS、Skill、Hook 和 Docker 开发规则的执行链路
tags: [darpa, datgs, ragservice, lifekernel, git, worktree, docker, development]
status: stable
generated:
  by: agent:jarvis
  at: "2026-12-15T20:30:43+08:00"
sources:
  - id: local-branch-cleanup-20261023
    resource: conversation://codex/01a16830-bb8d-7dd0-82a6-88aaae63f351
    author: human:tang-shaokun
  - id: workspace-image-zoom-retirement
    resource: conversation://lifekernel/2026-10-23-workspace-image-zoom-retired
    author: human:tang-shaokun
  - id: workspace-image-zoom-cleanup
    resource: command://ssh/fayu-dev-tsk/2026-10-23-workspace-image-zoom-cleanup
    author: agent:jarvis
  - id: workspace-image-zoom-audit
    resource: command://ssh/fayu-dev-tsk/2026-10-23-workspace-image-zoom-audit
    author: agent:jarvis
  - id: development-disk-audit
    resource: command://ssh/fayu-dev-tsk/2026-10-23-datgs-worktree-cleanup
    author: agent:jarvis
  - id: persona-content-audit
    resource: command://ssh/fayu-dev-tsk/2026-10-23-persona-content-comparison-and-cleanup
    author: agent:jarvis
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

## 本地历史分支清理（2026-10-23 22:40）

按本人“清理一下”的明确授权，在 Fayu 开发机清理 DARPA 两仓本地历史分支。当前工作树占用的分支保留；已进入本地 main 历史的分支删除旧名称，未进入 main 的分支先创建本地归档标签，再删除旧名称。

| 仓库 | 清理前本地分支 | 删除 | 其中创建归档标签 | 清理后保留 |
| --- | ---: | ---: | ---: | --- |
| fullstack | 127 | 126 | 12 | `main` |
| backend | 119 | 117 | 21 | `main`、`user/tangshaokun/benchmarking-research-only` |

共删除 243 个历史分支，其中 210 个的提交已进入 main 历史，33 个转换为本地标签 `archive/20261023/<原分支名>`，包含两仓 develop、旧 Docker 测试主题及 8 个恢复快照。删除前核对每个分支的原提交和工作树占用，归档标签核对成功后执行删除；完成后核对 33 个标签仍指向各自原提交，保留分支均存在。两仓 main 仍为 fullstack `be5aee7b`、backend `49e8b632`，当前源码、暂存区、工作树和运行服务未因分支清理改变。fullstack 的 `.vscode/settings.json` 本地修改保留，backend 主工作区干净。远端分支、远端标签和 PR 未修改。

清单及执行脚本保存在开发机 `/home/tsk/projects/darpa_fullstack/service/.run/branch-cleanup-20261023.uQty8a/`，其中 `manifest.json` 记录全部原分支名、完整提交、归档标签和保留工作树；`cleanup.sh` 保存本次准确目标。需要找回已归档分支时，在对应仓库执行 `git branch <原分支名> archive/20261023/<原分支名>`。已进入 main 历史的分支可按清单中的原提交重建。归档标签仅保存在开发机本地。

下文旧工作树回收记录中的分支名是当时名称；恢复已清理分支时使用本节的标签或清单。benchmarking 新任务工作树保留在 `/home/tsk/projects/worktrees/darpa/benchmarking-research-only/darpa_fullstack/darpa_backend`。

## 此前的工作树回收记录

16:15 补充完成开发机 DATGS、RAG 与磁盘盘点：又回收六棵实际工作树，另清除三条失效登记。DATGS 当前只保留主开发仓库和南网长期环境，RAG 仅保留主工作区；DARPA 四个活跃主题继续保留。开发机可用约 10.0 GiB，使用率 97%。完整容量、交付依据、恢复快照及权限范围见[开发机磁盘与 DATGS 回收记录](/episodic/2026/10/23/investigations/git-worktrees/2026-10-23-development-disk-audit.md)。本会话累计回收二十七棵实际工作树，另清除三条失效登记。

以下为 15:26 完成的前三轮回收记录及规则执行链路。

截至 2026-10-23 15:26，本轮逐文件核对旧人物工作树后，又回收六个主题目录、十二个 worktree。加上此前两轮，本任务累计回收二十一个 Git 工作树登记：DARPA 十九个，LifeKernel 两个。原主题分支与提交均保留，尚未提交的旧现场另有恢复快照。

15:26 的 DARPA 清理后快照剩四个主题目录、七个临时 worktree，包括用户指定保留的 PDF 与图片缩放任务、继续被使用的 clean 主题，以及并发任务刚创建的 `model-token-config`。收尾时 LifeKernel 的其他任务登记为 `agents-projects` 与 `model-token-config` 两个工作树；旧 `agents-web-chat` 和模型预算研究工作树 `harness-token-budgets` 已由对应任务自行处理，不在最后的登记中。

最新远端 main 已包含人物文档 PR #32 与后端 PR #54，合并提交分别为 fullstack `a537feae`、backend `5b0bd6d6`；原交付来源 `8583b834`、`d38a49ee` 均在 main 历史中。此前的性能 PR #30/#52 和摘要 PR #50 也已合并。剩余目录按未提交内容、运行占用、仍需保留的证据及来源差异分别处理。

实际使用普通 `git worktree remove`，没有强制删除，也没有推送、创建或合并 PR、重启服务。Git 外的测试报告、日志、研究原件和未登记后端残留已移到开发机 `/home/tsk/projects/darpa_fullstack/service/.run/worktree-archive-20261023/`，按原主题保存，根目录权限为 `700`。可重建的依赖、构建缓存随工作树回收；本地 Wiki 派生索引也可重建。源码可从保留分支重新检出。

第二轮清理阶段开始与结束的文件系统可用空间分别为 4,041,314,304 和 6,667,157,504 字节。第三轮结束时可用 9,637,494,784 字节，约 9.0 GiB、使用率 97%。这些是文件系统快照，同期其他开发任务也在使用磁盘。

开发规则与容器入口的实现和验证见[开发流程改造方案](/semantic/entities/projects/lifekernel/development/development-workflow-design.md)；本页后半部分保存机制说明及其发布范围。

## 盘点范围与判断依据

DARPA 开发机为 `fayu-dev-tsk`，fullstack 与 backend 是两个独立 Git 仓库。最初临时工作树共 24 个：fullstack 13 个、backend 11 个，分布在 14 个主题目录。三轮回收 19 个，并发任务新建 2 个；当前 fullstack 4 个、backend 3 个，分布在 4 个主题目录。主工作区与本轮用于更新记录的临时文档工作树不计入临时数量。

各轮均检查 Git 登记、分支和 HEAD、未提交及忽略内容、进程与容器挂载，并查看活跃任务。第二轮确认中期和近期人物主题共 48 份交付文件与 main 一致；第三轮重新抓取两仓库远端 main，逐项比较暂存区、工作目录与已交付内容，并追踪实际差异的修订来源。

`git status` 的修改状态相对于各工作树自己的 HEAD。成果从整理后的 clean 分支进入 main 后，旧工作树的 HEAD、暂存区和文件不会自动随之更新。第三轮确认大多数暂存修改已包含在 main；其余内容包括已被后续修订替代的旧版本和明确没有纳入人物 PR 的测试调整。具体依据见下节。

DARPA 历史上存在整批功能撤销与重新整理独立提交，因此回收同时核对实际内容与交付记录。未跟踪证据、未提交修改、嵌套仓库和活跃任务分别判断；目录容量可能含嵌套目录或共享链接，不直接相加估算可释放空间。

## 回收清单

下表 DARPA 的主题名对应开发机绝对路径 `/home/tsk/projects/worktrees/darpa/<主题名>/darpa_fullstack`；后端位于其 `darpa_backend` 子目录。以下为第三轮盘点和清理后的状态。

| 主题 | 本次判断 | 现场依据与处理条件 |
| --- | --- | --- |
| data-loading-performance-isolated | 保留，PDF 任务正在复用 | 前后端已产生新提交 `7c2ad8c5`、`de38db32`，PDF 任务仍在开发和验证 |
| context-compact-pr | 已回收一个后端 worktree | `41ae2c1e` 已进入 main；报告、运行材料、日志和 `data/knowledge` 已归档。删除已退出的 `drawio-preview-faee171564034b7aaa5d01a900106070` 测试容器，移除外层配置链接与空目录 |
| workspace-canonical-paths | 已回收一个外层 worktree 及后端残留 | 外层 `68b64a63`、原后端分支 `ecb11566` 均在 main 历史中；未登记的后端目录整体归档，其 `.git` 保存为 `archived-git-pointer.txt`，避免旧指针指向已被其他工作树使用的 Git 登记。主工作区的 node_modules 保持原样 |
| persona-director-souls-clean | 保留，新文档及容器挂载 | 原来源已合入 main；本轮期间又新增 `fd0a5fa7`，更新八位人物清单和研究方法的三份文档，尚未进入所核对的 main。`sandbox-squid-proxy` 仍挂载其中后端 `docker/sandbox/squid.conf` |
| persona-director-souls-main | 已回收两个 worktree | 后端 123 个改动路径中 121 个与 main 完全相同，另两个是旧会话读取逻辑和旧冒烟入口；前端文档保留的是旧交付状态。两仓未提交现场均保存快照 |
| persona-director-souls-release | 已回收两个 worktree | 后端 19 个改动路径中 15 个与 main 完全相同；其余为旧应用导入、旧验证输出、旧说明。暂存内容保存快照，原验收资料归档 |
| persona-validation | 已回收两个 worktree | 后端 41 个改动路径中 32 个与 main 完全相同；另外八个为旧实现或资料，一个为未纳入人物 PR 的知识库测试初始化调整。两仓未提交内容及未跟踪 ownership 文档均保存 |
| persona-sample-packages | 已回收两个 worktree | 本主题后端 137 个路径中 133 个与 main 相同，其余为旧冒烟入口、测试说明及两份未纳入人物 PR 的知识库测试调整；源码提交保留，真实连续对话与摘要失败证据归档 |
| persona-context-memory | 已回收两个 worktree | 旧摘要实现已由 main 中的 `ContextCompactMiddleware` 替代；知识库 fixture 调整保留在 `9babbc48`。新文档任务曾调用此树的编辑工具，待该任务结束后才归档工具与证据并回收 |
| persona-directors-early | 已回收两个 worktree | 28 份人物文件中 25 份与 main 相同；Roy Johnson 三份差异来自后续 `b3a49ec9` 的证据范围修订，修订后的三份文件与 main 完全一致。旧来源提交保留，原始测试资料归档 |
| persona-directors-middle | 已回收前后端两个 worktree | 本主题 24 份人物文件与 main 相同；Git 外测试材料已归档，来源分支与提交保留 |
| persona-directors-modern | 已回收前后端两个 worktree | 本主题 24 份人物文件与 main 相同；Git 外测试材料已归档，来源分支与提交保留 |
| persona-director-research | 已回收一个 worktree | 干净、已进入 main；主题目录外层的 `duncan-raw.9TaMsK` 研究原件也已归档，主题目录已移除 |
| workspace-image-zoom | 21:20 已按本人要求回收 | 本人确认不再需要阅读区内连续缩放；三份草稿保存于快照 `e68ffa7b`，原分支保留，创建时间、main 差异与恢复入口见下方专项核查 |
| model-token-config | 保留，并发任务新建 | 后端分支 `user/tangshaokun/model-token-config` 正在修改模型配置、输入输出预算、中间件与测试；外层 fullstack 是配套工作树 |

LifeKernel 的两个旧工作树在删除前均干净，HEAD 已进入本地 main，忽略项仅为可重建的 `wiki/.okf`：

| 绝对路径 | HEAD | 判断 |
| --- | --- | --- |
| `/home/Shaokun.Tang/.codex/worktrees/hhu-login-triggers/LifeKernel` | `4217438f` | 14:26 已回收；`dev/hhu-login-triggers` 分支保留 |
| `/home/Shaokun.Tang/Projects/worktrees/lifekernel/pr-scope-audit` | `6a3e652d` | 14:26 已回收；`user/tangshaokun/20261022_pr_scope_audit` 分支保留 |

LifeKernel 在第二轮盘点时保留 `agents-web-chat`；第三轮收尾登记已变为 `/home/Shaokun.Tang/Projects/worktrees/lifekernel/agents-projects` 与 `/home/Shaokun.Tang/Projects/worktrees/lifekernel/model-token-config`，由对应活跃任务管理，本次未清理。`harness-token-budgets` 在第二轮收尾期间完成交付并回收；14:55 核对其成果已进入本地 main，提交 `a4c7ebfb` 及来源分支均保留，目录和 Git 工作树登记均已移除。

开发机归档目录保存已回收的十一项 DARPA 主题材料。前两轮沿用各主题的 `darpa_backend/` 等子目录；本轮六个人物主题按 `fullstack/`、`backend/` 分仓保存。原报告、日志、运行材料、配置与未跟踪文件通过同一文件系统移动保存，没有进入 Git；`.test-impact` 内可能包含原路径引用，重放时按保留分支恢复源码并使用对应归档材料。

17:34 按本次后续清理授权，已删除十个归档主题中的 `pytest-of-tsk` 临时测试目录，约 2.98 GiB。17:56 又按用户明确要求删除包含五份旧异步任务仓库的 `async-copies/repositories.tar.gz`，约 0.91 GiB，并回收空目录；五份副本的原目录也已确认不存在。归档剩余约 147 MiB，保留报告、patch、人物原件及诊断日志。副本来源、删除范围与最新磁盘结果见[开发机清理记录](/episodic/2026/10/23/investigations/git-worktrees/2026-10-23-development-disk-audit.md)。

## workspace-image-zoom 核查（2026-10-23）

该工作树已于 **2026-10-23 21:20（北京时间）** 按本人要求回收。本人确认不再需要草稿中的阅读区内连续缩放功能。[本人决定](conversation://lifekernel/2026-10-23-workspace-image-zoom-retired)

原工作树位于 `fayu-dev-tsk:/home/tsk/projects/worktrees/darpa/workspace-image-zoom/darpa_fullstack`，分支为 `dev/workspace-image-zoom`。分支 reflog 与目录创建时间共同确认：它于 **2026-10-21 12:55:39（北京时间）** 从当时的 `develop` 创建，HEAD 为 `d4f896dc`；三份草稿文件的最后修改时间均为当日 **13:00:02**。原分支没有新增提交，全部已提交历史均已包含在远端 main 中；回收前，功能修改保存在工作目录。

2026-10-23 20:49，通过 `git ls-remote` 确认远端 main 为 `2c5ccb10`，与本机 `origin/main` 一致。源码比较结果如下：

| 内容 | 工作树草稿 | 最新远端 main |
| --- | --- | --- |
| 图片查看交互 | `ImageReader` 在原件阅读区内提供加减按钮、25%～400% 缩放、恢复适合宽度及 `Ctrl + 滚轮` 缩放 | `ZoomableImage` 点击图片后打开大弹窗，提供适应窗口与原始尺寸切换、滚动查看和 Escape 关闭 |
| 接入范围 | `DocumentReader` 的原件图片分支 | 原件图片、工作区 Markdown 图片和对话 Markdown 图片 |
| 交付状态 | 核查时 `document-reader.tsx` 未提交，`image-reader.tsx` 与 `test-image-reader.mjs` 未跟踪；回收时三份文件均已保存快照 | 实现提交 `06f9b201`，经 PR #23 的 `84042136` 于 2026-10-21 23:31:59 合入 main，当前仍保留 |

main 已覆盖图片放大查看需求；草稿的阅读区内连续缩放交互未包含在 main 中，文件内容也不相同。上述判断来自 Git 记录和源码比较。[核查来源](command://ssh/fayu-dev-tsk/2026-10-23-workspace-image-zoom-audit)

同次以未提交草稿、原 HEAD 和最新 `origin/main` 执行 `git merge-file --object-id -p`，确认 `document-reader.tsx` 存在两处文本冲突：组件导入区域，以及原件图片使用 `ImageReader` 还是 `ZoomableImage` 的分支。另两份新增文件在 main 中没有同名文件。该检查只输出合并结果，未执行功能整合。

回收前未发现进程或容器挂载占用，忽略内容仅为可重新安装的 `frontend/node_modules`。三份草稿以 `git stash create` 保存为快照 `e68ffa7bb6a45b2cccc39990bdf6c16ccf4c8d53`，备份分支为 `user/tangshaokun/archive-20261023-workspace-image-zoom`。核对快照内容后，普通切换至备份分支，再从工作树外执行 `git worktree remove`，并移除空主题目录。原分支 `dev/workspace-image-zoom` 继续指向 `d4f896dc`；备份分支可重新检出恢复全部草稿。目录与 Git 登记均已移除，DARPA fullstack 此时仅登记主工作区。[回收核验](command://ssh/fayu-dev-tsk/2026-10-23-workspace-image-zoom-cleanup)

## 未提交现场的恢复与实际差异

本轮五份有未提交内容的工作树使用 `git stash create` 生成快照，并建立下面的本地备份分支。该操作先保留完整工作内容与原暂存区；随后核对快照内容与当前文件一致，暂存已有文件并普通切换到同内容快照，再使用普通 `git worktree remove` 回收。原来源分支的提交没有变化，工作文件没有恢复成旧版本。备份仅用于恢复现场，没有作为产品提交交付到 main。

下表分支统一加前缀 `user/tangshaokun/archive-20261023-`：

| 仓库 | 分支后缀 | 工作内容快照 |
| --- | --- | --- |
| fullstack | persona-director-souls-main | `66e85a74` |
| backend | persona-director-souls-main | `44177990` |
| backend | persona-director-souls-release | `c69e1f2a` |
| fullstack | persona-validation | `56dd4726` |
| backend | persona-validation | `3d9525d3` |

使用对应备份分支重新创建 worktree 即可恢复受跟踪文件；快照的第二父提交保存原暂存区，第一父提交保存原 HEAD。有快照的归档目录还有 `original-branch.txt`、`original-head.txt`、`original-status.txt`、`staged.patch`、`unstaged.patch` 与 `snapshot.txt`；仅有已提交内容的工作树由原主题分支恢复。`persona-validation/fullstack/untracked/` 保存未跟踪的 ownership 文档。

两份没有纳入人物 PR 的知识库测试调整是 `tests/integration/knowledge/access/test_knowledge_agent_scope_postgres.py` 中的 `ApplicationDeployment.capture()` 初始化与断言，以及 `tests/integration/knowledge/retrieval/test_agent_search_reading_postgres.py` 中的 DARPA fixture、flush 与业务结果断言。main 的人物交付记录明确说明保留范围仅为应用迁移所需导入，相关 main 基线选测已通过。旧测试调整由 sample/context 原分支和 validation 快照保存，可单独复用。

其余差异都有明确的后续版本：main 已包含性能优化后的批量会话读取、提前返回的启动验证、应用级 Persona 导入、新摘要实现、Dugan 补充经历及更完整的归属规则。旧文档中的“门禁执行中”“待发布”属于当时进度；main 中已有最终来源与验证记录。Roy Johnson 的 J4／NRO 内容由 `b3a49ec9` 主动修订，当前三份文件与该修订相同。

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

最直接的后续行动是先将已经完成的“独立 PR 方法论”和“容器验证”两个主题分别按现有发布流程合入 F，核对两仓库的配套顺序。其来源分支、主题提交和本地集成提交保存在[改造方案](/semantic/entities/projects/lifekernel/development/development-workflow-design.md#实施记录和验证)。此后新分支从 F 创建，才能同时带上正确的规则、Skill 和测试入口；不要为取得新入口而把整个 develop 合回主题分支。

本轮安全范围内的清理已完成。剩余目录按回收清单中的未提交内容、运行挂载、验收证据与来源差异处理；人物主题收尾后继续回收其研究与验证工作树。开发规则与容器入口已有独立主题成果，后续按现有发布流程交付。
