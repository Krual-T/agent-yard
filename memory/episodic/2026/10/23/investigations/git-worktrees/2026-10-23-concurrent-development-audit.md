---
type: Audit
title: DARPA 并发开发冲突核查：规则版本、共享集成与 PR 入口
description: 10 月 23 日已退出后端 cherry-pick，保留未提交文件和暂存区；确认测试容器仅在本地 develop，main 仍使用宿主 uv
tags: [darpa, git, worktree, collaboration, testing, pr]
status: stable
generated:
  by: agent:jarvis
  at: "2026-12-15T20:20:18+08:00"
sources:
  - id: cherry-pick-quit
    resource: command://ssh/fayu-dev-tsk/2026-10-23-cherry-pick-quit
    author: agent:jarvis
  - id: repository-audit-request
    resource: conversation://codex/01a168b2-e43a-7e42-ac19-ee5d65a76453
    author: human:tang-shaokun
  - id: repository-audit
    resource: command://ssh/fayu-dev-tsk/2026-10-23-repository-state-audit
    author: agent:jarvis
  - id: request
    resource: conversation://codex/01a16830-bb8d-7dd0-82a6-88aaae63f351
    author: human:tang-shaokun
  - id: pdf-thread
    resource: conversation://codex/01a16619-3780-70d0-970f-b15e2b68e1a9
  - id: token-thread
    resource: conversation://codex/01a166ad-2f0d-7592-818c-3a42bb767fc0
  - id: persona-thread
    resource: conversation://codex/01a167b4-ba98-7ce0-83c6-6fe806430e2a
  - id: live-inspection
    resource: command://ssh/fayu-dev-tsk/2026-10-23-development-collaboration-audit
    author: agent:jarvis
  - id: general-rules
    resource: git://lifekernel/be48e26e6e905d2317c4d4f7e5f8f56a3059ab36/.agents/development.md
  - id: previous-delivery
    resource: /semantic/entities/projects/lifekernel/development/development-workflow-design.md
---

# DARPA 并发开发冲突核查

本页保存 2026-10-23 的核查与处理：20:51 按用户要求退出 cherry-pick；后续章节保留 20:25 后的主仓库复核和傍晚三个开发对话的协作记录。发布与运行状态继续变化时应重新读取。

## 20:51：退出 cherry-pick 并确认测试容器的分支归属

用户明确要求先取消 cherry-pick，再解释容器问题，并指出 main 尚未采用这套测试容器。操作前确认 backend 的 `CHERRY_PICK_HEAD` 仍为 `de38db32`，受跟踪文件和暂存区与恢复快照一致；随后执行 `git cherry-pick --quit`。

操作后 `CHERRY_PICK_HEAD` 已不存在，HEAD 仍为 `ab766f46`；工作目录与快照 `a54e4f5e` 完全一致，暂存区与快照第二父提交完全一致。后端 11 个未提交文件继续保留，没有恢复文件、创建产品提交、构建或重启服务。退出操作后，文件归属整理仍待处理。

重新抓取两仓 main，fullstack 仍为 `2c5ccb10`，backend 仍为 `2b8507a9`。main 没有后端 `Dockerfile.test`、`scripts/test.sh`、`docs/container-validation.md`，也没有前端 `service/Dockerfile.frontend`、`service/test.sh`。

backend main 的 pre-commit 直接调用宿主 `uv run python scripts/test_governance/quality_gate.py commit --staged`；本地 develop 的 pre-commit 调用 `scripts/test.sh`，由该脚本在 Docker 中执行同一个检查程序。容器入口分别由 backend `a78365d9`、fullstack `c44cd7b6` 集成到本地 develop；原始环境主题及验证范围见[开发流程改造方案](/semantic/entities/projects/lifekernel/development/development-workflow-design.md)。

因此，PDF 来源分支继承 main 的宿主测试方式，向 develop 集成时触发另一套容器入口，暴露文档工具、字体和目录挂载等问题。当前未提交的“容器修复”属于这项尚未发布到 main 的环境改造，需由该独立主题继续验证和交付。

## 20:25 后复核：主仓库现场与恢复方案

用户反馈开发机 DARPA 仓库不干净，要求检查处理方法。实读 `fayu-dev-tsk` 上的两个主仓库、四个已登记主题目录、Git 操作状态、相关对话和 Docker 挂载，并抓取最新远端 main。

### 已发布版本与主工作区

| 仓库 | 主工作区与 HEAD | 最新 origin/main | 已确认进入 main 的 PR |
| --- | --- | --- | --- |
| fullstack | `/home/tsk/projects/darpa_fullstack`，develop `36a7134e` | `2c5ccb10` | PDF #33、人物 #34 |
| backend | `/home/tsk/projects/darpa_fullstack/darpa_backend`，develop `ab766f46` | `2b8507a9` | PDF #55、token #56、人物 #57 |

合入状态来自最新 Git 提交历史。20:25 后核查时，后端存在 `CHERRY_PICK_HEAD=de38db32`，冲突条目已经清空，提交阶段尚未结束；20:51 已按上节退出操作。源码的发布与共享开发实例的更新已经分离；本次没有执行构建或重启，运行版本未重新确认。

### 未提交文件的归属

前端有 2 个未提交文件，后端有 11 个；主仓库普通 `git status` 未报告其他未跟踪文件。

| 范围 | 文件 | 核查结论 |
| --- | --- | --- |
| backend，PDF，5 个文件 | `app/core/document/preview.py`、`app/modules/agent/sessions/workspace/service.py`、`app/modules/knowledge/router.py`、`tests/integration/test_pdf_linearization.py`、`tests/behaviors/workspace_delivery.toml` | 前四个文件与最新 main 内容完全一致；行为目录的差异仅为 markdown-export 条目的排列位置。功能已由 PR #55 交付 |
| backend，容器环境，6 个文件 | `.dockerignore`、`Dockerfile.test`、`scripts/test.sh`、`docs/container-validation.md`、`tests/governance/test_selective_gate_cli.py`、`tests/system/test_container_validation.py` | 增加文档工具与字体、修正软件源、挂载共享 Skill，并调整真实容器测试；属于尚未完成验证的环境修复 |
| fullstack，容器说明，1 个文件 | `service/README.md` | 配套更新软件源说明 |
| fullstack，编辑器设置，1 个文件 | `.vscode/settings.json` | 增加后端 Python 环境识别配置；作为独立设置修改保留 |

直接执行 `cherry-pick --continue` 会把已暂存的 `scripts/test.sh`、部分容器说明与 PDF 功能一起提交，继续混合两个主题。容器环境此前的失败记录仍需由环境主题处理，本次未重跑业务测试。

### 已建立的恢复快照

两个仓库均创建了本地分支 `user/tangshaokun/archive-20261023-repository-state`：

| 仓库 | 快照提交 | 原 HEAD |
| --- | --- | --- |
| fullstack | `4492e822` | `36a7134e` |
| backend | `a54e4f5e` | `ab766f46` |

快照通过 `git stash create` 生成，再由上述分支保留；没有执行 stash push、检出、回退或清理。逐仓核对当前受跟踪文件与快照完全相同，当前暂存区与快照的第二父提交完全相同。第一父提交保存原 HEAD，第二父提交保存原暂存区。可从归档分支创建独立工作树恢复源码现场；后端待完成操作的来源为 `de38db32`，本段另行记录该操作状态。

这些是恢复快照，未作为通过验证的产品提交交付。被忽略的配置、依赖、数据及日志仍保存在原位置，没有进入快照。

### 建议的恢复顺序

1. 保留上述恢复分支与当前配置。将七个容器相关未提交文件连同原有容器入口整理到独立环境主题；开发规则另按已有主题整理。编辑器设置独立处理。
2. 在隔离的整合工作树准备主工作区的验收版本。业务文件采用最新 main 已发布结果，按普通合并保留历史，逐项保留所需的开发规则和容器入口，再完成与改动相称的验证。
3. 候选准备完成后，集中处理共享 develop 保留的 PDF 文件修改和验收分支更新；按照既有规则确认业务任务、进程及服务锁，再执行必要的构建、重启和健康检查。
4. 业务主题工作树按已交付内容、未提交成果和实际占用分别回收；保留分支和提交。

第二步有实际必要：`git merge-tree --write-tree --name-only develop origin/main` 在 fullstack 报告 3 个冲突文件，在 backend 报告 11 个。前端集中于人物文档；后端包括人物 Prompt 与画像、token 配置说明、摘要、工作区导出及相关测试。模拟合并未改变工作目录、暂存区或分支。旧 develop 含有历史集成及重复提交，直接 pull 仍会进入这些冲突。

最新 main 的 fullstack AGENTS 仍写默认从 develop 开始任务，后端 pre-commit 仍通过宿主 uv 执行；develop 保存独立 PR 规则与容器 Hook。当前业务 PR 的合并没有发布这些流程和环境改造，因此恢复版本需要明确保留它们的主题来源。

### 现有工作树的处理边界

PDF、token 与人物三个主题的前后端工作树普通 Git 状态均干净。图片缩放工作树仍有 `document-reader.tsx` 修改，以及未跟踪的 `image-reader.tsx`、`test-image-reader.mjs`。`sandbox-squid-proxy` 仍挂载人物工作树中的 `docker/sandbox/squid.conf`。这些未交付内容及运行挂载需要继续保留。

此次复核完成现场归属核查、最新远端抓取、模拟合并与恢复快照。复核时共享源码、暂存区和未完成的 cherry-pick 保持原样，没有删除工作树或业务数据，也没有合并、推送、构建或重启服务。

## 傍晚协作核查的背景

傍晚共同阻塞集中在共享 `develop`：PDF 集成未完成，测试环境修复持续占用主工作区，token 配置因此等待集成，人物任务也报告共享工作区有未交付运行修改。同时，远端 `main` 仍携带旧开发规则和宿主测试 Hook；新规则与容器入口只存在于本地验收分支。不同阶段读到的规则、运行的测试入口实际不同。以下版本与对话状态均对应傍晚核查时刻。

## 涉及对话与版本

| 对话原题 | 来源工作树主题与提交 | 核查时行为 |
| --- | --- | --- |
| 🤔 文件工作区｜DARPA｜分析｜PDF Range：实现与线性化需求 | `data-loading-performance-isolated`；fullstack `7c2ad8c5`、backend `de38db32` | 主题提交已完成；backend 集成停留在共享 develop；用户要求停止测试后，两仓来源分支已推送，对话报告后端 PR #55 已创建、前端 PR 正在创建 |
| 🤔 Agent｜DARPA｜分析与文档｜模型 token 预算：输出上限与压缩阈值计算 | `model-token-config`；backend `e571719b`、`0e3f23b1` | 来源提交与测试已完成；多次等待 PDF 释放 develop；用户要求直接提 PR 后，对话报告后端 PR #56 已创建、待合并 |
| 🛠️ 平行对话｜DARPA｜实现与验收｜八位人物：研究画像与组织图入口 | `persona-director-souls-clean`；fullstack `37e80989`、backend `2d8bbf63` | 工程提交完成，后续 Prompt 仍在修改和真实复验；曾调查 refs/for 入口，用户纠正后停止该路线 |

实际主机为 `fayu-dev-tsk`。主工作区是 `/home/tsk/projects/darpa_fullstack`，backend 是其下的独立仓库；主题工作树位于 `/home/tsk/projects/worktrees/darpa/<主题>/darpa_fullstack`。

## 规则与执行入口存在两个版本

通过 `git ls-remote` 读取，fullstack 远端 main 为 `a537feae`，backend 为 `5b0bd6d6`，与当时本地 `origin/main` 相同。

| 对象 | 远端 main 与由其继承的来源版本 | 共享 develop |
| --- | --- | --- |
| 两仓 AGENTS | 默认基线为 develop；fullstack 仍描述整批 develop 验收与顺序发布 | 从最新 origin/main 建立独立主题；单个 PR 独立向 main 提交 |
| backend pre-commit | `uv run python scripts/test_governance/quality_gate.py commit --staged` | 通过 `scripts/test.sh` 进入 Docker，再执行同一门禁 |
| 容器验证文件 | backend 没有 `Dockerfile.test`、`scripts/test.sh`；fullstack 没有新前端验证入口 | 已有容器脚本、Dockerfile、测试 Skill 和文档 |

通用规则 `.agents/development.md` 已要求从最新远端最终分支创建主题，并明确本地验收与独立 PR 的区别。旧项目文件与当前通用规则同时可见，增加了执行歧义。三个任务实际仍使用独立主题工作树，不能据此认定它们已经把 develop 合回来源。

共享 Git 配置为 `core.hooksPath=.githooks`，每个工作树读取自己检出的 Hook。PDF 在来源工作树使用宿主环境通过门禁，进入 develop 后触发容器门禁，因此会遇到另一套依赖与挂载条件。[开发流程改造方案](/semantic/entities/projects/lifekernel/development/development-workflow-design.md)已记录新规则和入口尚未发布；本轮确认该缺口仍然存在。

## PDF 集成如何阻塞其他任务

1. PDF 来源形成前后端提交后，fullstack 已 cherry-pick 到 develop。backend 执行 `git cherry-pick de38db32` 时，`tests/behaviors/workspace_delivery.toml` 出现文本冲突。
2. 解决该文本冲突后执行 `cherry-pick --continue`，develop 的 Hook 启动容器门禁，先后暴露容器挂载和文档工具问题。已有日志显示一次运行得到 `14 failed, 468 passed, 35 skipped, 21 deselected`，多处错误为 `Pandoc 3.8.2 or newer is required`。
3. 任务继续在主工作区修改 `Dockerfile.test`、`scripts/test.sh`、容器说明与测试。随后镜像准备又遇到下载 TLS 错误和 Pandoc 文件路径错误，集成操作一直没有结束。
4. 现场检查时，backend HEAD 仍是 `ab766f46`，`CHERRY_PICK_HEAD` 为 `de38db32`；未解决冲突文件列表已为空，但暂存区保留业务及环境修改，工作目录还保留额外容器修改。
5. token 对话反复读取这个现场并等待；人物记录也将共享主工作区的 PDF 未交付修改列为服务更新阻塞。暂停其他任务的集成与重启符合已有保护规则。

主工作区的部分修复只存在于 develop：例如 fullstack `1b0982b2` 修改容器安装 PDF.js 补丁的步骤，后续 `36a7134e` 修改软件源说明；backend 容器修复仍有未提交内容。PDF 来源分支当时仍分别为 `7c2ad8c5`、`de38db32`。后续交付必须按环境主题与业务主题的归属整理这些修改。

服务脚本已有 `frontend`、`backend`、`run` 锁，读取到的锁覆盖各自服务命令。此次集成直接调用 Git；“进入共享工作区、长时间测试、修复环境、完成提交”仍由各对话自行管理。其他任务遇到未完成操作后会等待，没有覆盖该现场。

## 测试与 PR 的判断

来源测试通过后，组合版本仍可能需要验证；这次 develop 同时改变了代码组合和运行环境，确实出现了环境故障。需要纠正的执行边界是：把这些耗时的环境修复持续留在共享主工作区，会阻塞所有需要该分支的任务。

测试 Skill 已规定按影响范围验证、同阶段避免手动与 Hook 重复运行，并明确当前 Hook 每次调用都会执行、没有跨调用结果缓存。因此，源码提交、develop 集成和分支推送分别触发门禁仍可能产生重复成本。不能将所有重跑统一判定为无意义，也不能把测试通过数量当成业务验收结论。

token 来源测试记录为 1702 项通过，人物工程提交记录为 1056 项通过；人物真实咨询仍有条件归属、引用、篇幅和摘要后保持问题，继续复验有实际依据。PDF 与 token 在用户明确要求“把测试停了，直接从工作树提 PR 到 main”后，都已转向独立来源的推送与 PR 准备。该要求是用户在对应对话中的本次执行指令。

人物对话曾因 PR 账号入口未就绪，调查通过 Git SSH 使用 `refs/for` 的评审方式。用户再次明确普通分支向 main 提 PR 后，对话确认停止该路线，当时没有执行该推送。这里存在明确的流程执行问题；既有授权下应继续使用指定来源分支，处理正常 PR 入口的具体阻塞。

PR 配置的实际位置也已核对：开发机已安装 `yx`；主工作区 `.agents/skills/fayu-team/generate-pr/pr.env` 存在，权限为 `600`，三个任务工作树内均无该文件。现有 Skill 已支持 `PR_ENV_FILE` 指向既有配置，并在操作前把 `GIT_REPO_DIR` 指定为同一仓库的任务工作树。此布局需要任务正确复用已配置入口；本轮仅检查文件存在与权限，没有读取或展示令牌，也没有自行调用创建接口。

本轮通过远端分支查询确认 PDF 来源提交已更新；PR #55、#56 来自随后读取的对应对话进展，未独立调用平台 API 核实。PR 的具体后续状态由对应对话继续报告。

## 对既定流程的裁决

既定目标仍是各主题独立开发、验证并向 main 提 PR，本地 develop 承担组合验收。此次失败发生在规则发布未完成、共享集成持续占用，以及 PR 入口的执行选择三个位置。

恢复该流程需要完成已有工作：将开发规则与容器入口的独立主题交付到 main；将环境修复在对应来源工作树完成；共享 develop 只在集成准备就绪后进入短时间的串行操作，并明确未完成操作的处理责任；具备授权的独立 PR 继续按自身来源和目标推进。以上是傍晚协作核查的判断，该次核查没有修改 DARPA 代码、规则、分支、测试进程或服务，也没有向其他对话发送指令。
