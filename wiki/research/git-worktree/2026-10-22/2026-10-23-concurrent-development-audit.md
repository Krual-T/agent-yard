---
type: Audit
title: DARPA 并发开发冲突核查：规则版本、共享集成与 PR 入口
description: 2026-10-23 傍晚核查三个开发对话，确认 main 与 develop 的规则和 Hook 不同、PDF 集成停留在共享工作区及 PR 入口执行问题
tags: [darpa, git, worktree, collaboration, testing, pr]
status: stable
generated:
  by: agent:jarvis
sources:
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
    resource: ../../../../.agents/development.md
  - id: previous-delivery
    resource: 开发流程改造方案.md
---

# DARPA 并发开发冲突核查

核查时间为 2026-10-23 傍晚，覆盖三个活跃开发对话、开发机 Git 工作树、远端分支、规则文件、Hook 和已有测试日志。以下状态是当时快照；发布与运行状态继续变化时应重新读取。

本轮共同阻塞集中在共享 `develop`：PDF 集成未完成，测试环境修复持续占用主工作区，token 配置因此等待集成，人物任务也报告共享工作区有未交付运行修改。同时，远端 `main` 仍携带旧开发规则和宿主测试 Hook；新规则与容器入口只存在于本地验收分支。不同阶段读到的规则、运行的测试入口实际不同。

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

共享 Git 配置为 `core.hooksPath=.githooks`，每个工作树读取自己检出的 Hook。PDF 在来源工作树使用宿主环境通过门禁，进入 develop 后触发容器门禁，因此会遇到另一套依赖与挂载条件。[开发流程改造方案](开发流程改造方案.md)已记录新规则和入口尚未发布；本轮确认该缺口仍然存在。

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

恢复该流程需要完成已有工作：将开发规则与容器入口的独立主题交付到 main；将环境修复在对应来源工作树完成；共享 develop 只在集成准备就绪后进入短时间的串行操作，并明确未完成操作的处理责任；具备授权的独立 PR 继续按自身来源和目标推进。以上是核查判断，本次没有修改 DARPA 代码、规则、分支、测试进程或服务，也没有向其他对话发送指令。
