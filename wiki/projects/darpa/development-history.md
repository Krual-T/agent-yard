---
type: Note
title: "DARPA 开发环境历史与提交映射"
description: "Git 身份修复、旧提交映射及初始部署的历史边界"
status: stable
generated:
  by: process:codex
sources:
  - id: pr-preparation-20261017
    resource: ../../../research/darpa/pr-20261017/README.md
    author: process:codex
  - id: owner-git-history-normalization-20261015
    resource: conversation://codex/01a13e22-61de-7c20-93b6-b65b96d1c9de
    author: human:tang-shaokun
  - id: git-history-normalization-20261015
    resource: command://ssh/fayu-dev-tsk/2026-10-15-git-history-normalization
    author: system:jarvis
  - resource: git://lifekernel/263ccb9/wiki/projects/darpa-dev-environment.md
    author: process:codex
---

# DARPA 开发环境历史与提交映射

## 2026-10-17 PR 准备

根据本人要求，已读取开发机的 `generate-pr` Skill，结合远程 `main`、提交时间与 worktree，分别生成前后端 PR 标题和按主题组织的摘要。两个独立仓库的发布分支均已改名为 `user/tangshaokun/20261017_feat_darpa_platform`，两个标题均采用 `【Feat】`。嵌套工作树固定已进入 `develop` 的前端 `4e52c12e`、后端 `17161a73`。基线、完整文案、主题来源与接口依赖见[PR 准备记录](../../../research/darpa/pr-20261017/README.md)。

本人已授权创建与飞书发送。2026-10-17 推送验证发现：前端 100 项测试中 95 项通过、5 项因测试加载入口缺少新增历史模块而失败；后端报告的 `unknowns` 长度为 18，pre-push 在业务测试前停止，远程分支未创建。两个 PR 仍未创建；本 PR 准备会话未修改运行代码或重启开发服务。按 `generate-pr` 的失败处理规则暂停后续仓库发布，后续需先修复测试入口与覆盖关联，再验证和发布。

两份完整 PR 文案与阻塞说明已于当日 01:16 发送本人飞书工作账号，读回确认两条消息完整；回执见上述 PR 准备记录。

同日本人要求复核遗漏，并按系统分层组织主题，让首次阅读者看清各层的重构、行为调整和新增能力。文案当前为后端 8 个主题：Agent 架构、Harness、Application、Sessions、知识库、评测、运行基础设施和工程验证；前端为共享会话界面、应用入口、知识库、评测、执行观察、服务运行和工程维护 7 个主题。主题先说明目的与直接效果，下面保留完整能力和操作规则，文件迁移归入所属模块。本人特别要求完整呈现异步子智能体配套的互相通信机制，以及用户中途插入消息的操作；文案已根据固定版本展开投递、唤醒、等待、取消、完成通知，以及用户排队、引导、采用反馈、编辑撤回和恢复行为。完整提交、净差异清单及关键新旧代码支持覆盖说明；远程后端基线已存在 Harness、Applications 和 Sessions，本次重点还包括业务上下文移交应用、应用配置与 Skill 接入、角色及工具组织变化。文案同时写明通用应用由 `chat` 调整为 `test`，以及顶层助手标识变化。代码依据和未提交实验的范围见[内容覆盖审阅](../../../research/darpa/pr-20261017/review.md)；新版文案尚未补发飞书，历史回执只对应初稿。

## 2026-10-15 Git 历史整理

身份来源核查：后端 `tests/governance/test_git_hooks.py:26–34` 的临时仓库 fixture 明确执行 `git config user.name "Test User"` 和 `git config user.email "test@example.com"`；另有测试通过单次命令参数使用 `Test`。结合[10 月 14 日已确认的 Hook 环境隔离故障](../../../research/darpa/2026-10-14-testing-policy-audit.md#实际验证与边界)与本次整理前的 `.git/config`，判断测试继承真实仓库定位变量后误写了仓库身份配置，随后仓库配置持续覆盖全局常用身份。当前 `scripts/test_governance/quality_gate.py:149–157` 已在启动 pytest 前清除 Git 本地环境变量，并有真实嵌套仓库回归；身份配置残留在本次整理时清除。本次只读核对来源和现有修复，没有重新运行测试或修改测试代码。

汤少坤要求将开发机 DARPA 历史中的测试身份改为常用用户，将 `codex/` 分支前缀改为 `dev/`。在 `fayu-dev-tsk` 的 fullstack 和独立 backend 仓库完成：前端 10 条、后端 19 条分支更名；后端 36 个提交的作者或提交者由 `Test User`／`Test <test@example.com>` 统一为 `Shaokun.Tang <shaokun.tang@outlook.com>`，包括已有 stash 的两个内部提交；两个仓库各修正一条合并说明中的旧分支前缀。后端仓库的 `user.name`、`user.email` 已设置为上述常用身份。其他作者身份保持不变。

全部 143 个候选范围内提交逐项核对文件树、父提交映射、作者与提交者、日期和说明，实际产生 52 个新提交对象；代码内容、时间与合并关系保留。后端 24 个工作树的修改、暂存内容与暂存条目验证一致，原有一份 stash 保留原内容和数量。前端 8 个工作树保留：其中 6 个与备份一致，另两个由并行任务新增提交并推进至 `406ceda`，已核实新提交继承整理后的 `27c7a79`，没有恢复旧历史。后端 `develop` 整理后为 `854098c`；两个仓库的 Git 完整性检查通过，全部当前引用中均无测试身份或 `codex/` 合并说明。本次没有推送中央 Git 远程或操作业务服务。

完整备份及新旧提交映射保存在开发机 `/home/tsk/.local/share/lifekernel/backups/darpa-git-cleanup-20261015-JpQtOQ/`：`fullstack/original.git`、`backend/original.git` 保存原历史，两个子目录的 `commit-map.txt` 保存提交对应关系；`state.json` 保存原引用、工作树与分支更名记录，各 `worktree-*` 保存暂存条目及修改快照。本页此前的短提交号与分支名应按当时记录理解，当前定位可查询上述映射。其他未同步的独立副本仍持有旧历史，后续合并前需要先核对基线。[本人要求](conversation://codex/01a13e22-61de-7c20-93b6-b65b96d1c9de) [执行核对](command://ssh/fayu-dev-tsk/2026-10-15-git-history-normalization)

## 早期部署与合并

通过云效 `yx pr view` 实读元数据，确认汤少坤的[后端 PR #27「【Feat】完善知识库检索、解析与管理流程」](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/27)与[前端 PR #3「【Feat】完善 Agent 对话体验与知识库管理」](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/3)均已合入 `main`，最后更新时间分别为 2026-09-24 10:58:42、10:59:30（北京时间）。合并提交分别为 `104a2aa74d739956c6891adfeb0fbeea08e2c7d7`、`8f87428dce6cc4f0f4a88a493b47d9d602f39703`。

PR 描述覆盖知识库配置、文档与 FAQ 检索、重排、解析与后台任务，以及新会话选择知识库和已有会话固定范围。此次没有查询开发机当前运行版本、登录状态或端到端效果；以下 9 月 16 日环境快照须按其日期使用。

2026-09-16 在开发机建立 fullstack 与独立嵌套后端仓库，后端使用项目虚拟环境和 CPython 3.12，前端使用 pnpm 10.34.5；未初始化或重置业务数据库。本人指定使用 70xx 端口，正式前端 7000、后端 7006，同机 DATGS 的 6006 不属于该服务。凭据保存在受忽略的后端 `.env`，不进入 Wiki 或 Git。

当日 HTTP、公开数据和 CORS 检查通过；默认管理员凭据登录返回 401。此为 9 月 16 日核验结果，不代表现在的登录状态，也不构成重置账号授权。模拟器当日未启动，后续启动仍需核对代理与端口。

2026-10-13 已将远程 main 合入原开发分支；10 月 14 日前后端改用 `develop`，10 月 15 日统一 `dev/` 任务前缀。早期 main、`codex/` 和 Taskiq 实验分支描述均按历史理解。当前开发位置、启动入口见[开发环境](../darpa-dev-environment.md)，任务队列已切换状态见[后台队列](task-queue.md)。
