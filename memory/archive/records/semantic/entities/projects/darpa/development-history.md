---
type: Note
title: "DARPA 开发环境历史与提交映射"
description: "Git 身份修复、PR 提交映射、main 与 develop 的内容差异及初始部署历史"
status: stable
generated:
  by: agent:jarvis
  at: "2026-12-15T20:23:57+08:00"
sources:
  - id: owner-document-reader-pr-20261021
    resource: conversation://codex/01a15ca3-e11e-7811-bb73-854d1874f48b
    author: human:tang-shaokun
  - id: document-reader-frontend-pr-20261021
    resource: https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/18
    author: agent:jarvis
  - id: document-reader-backend-pr-20261021
    resource: https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/41
    author: agent:jarvis
  - id: develop-pr-publication-20261019
    resource: /episodic/2026/10/19/delivery/darpa/pr-20261019/README.md
    author: process:codex
  - id: pr-develop-branch-comparison-20261019
    resource: command://ssh/fayu-dev-tsk/2026-10-19-release-branch-comparison
    author: system:remote
  - id: main-release-heads-20261019
    resource: command://ssh/fayu-dev-tsk/2026-10-19-deployment-preflight
    author: system:remote
  - id: owner-pr-collaboration-reflection-20261018
    resource: conversation://codex/01a14a8a-b021-7880-80c6-1cafbd9796f1
    author: human:tang-shaokun
  - id: pr-writing-method-20261018
    resource: command://ssh/fayu-dev-tsk/2026-10-18-pr-writing-method
    author: process:codex
  - id: owner-pr-review-scope-20261017
    resource: conversation://codex/01a14a30-791e-79a2-a1fe-14dcdb5e69a5
    author: human:tang-shaokun
  - id: published-pr-description-audit-20261017
    resource: /episodic/2026/10/17/delivery/darpa/pr-20261017/published-description-audit.md
    author: process:codex
  - id: pr-preparation-20261017
    resource: /episodic/2026/10/17/delivery/darpa/pr-20261017/README.md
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

## 2026-10-21 文件阅读 PR

本人要求将[文件阅读器与知识来源展示](/semantic/entities/projects/darpa/agent/architecture.md#面向用户的文件阅读器2026-10-21)提交 PR。已创建[前端 PR #18「【Feat】在工作区阅读原件并展示双语摘要与文档归属」](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/18)和[后端 PR #41「【Feat】提供原件预览与双语摘要并统一文档结果计数」](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/41)，均以 `main` 为目标，来源分支为 `user/tangshaokun/20261021_feat_document_reader`，描述已互相链接。前端提交为 `d08750a8`，基线为 `5b1b2e67`，包括独立文件标签、连续 PDF 阅读、默认适合宽度、Ctrl＋滚轮缩放、按实际溢出显示摘要展开按钮，以及文件标签和项目／公告归属。后端提交为 `af0bd777`，基线为 `0a01dadf`，提供 Office 转 PDF、完整文件读取、中英文摘要接口和去重 documents 的展示计数与分页。

PR 工作树位于开发机 `fayu-dev-tsk:/home/tsk/projects/worktrees/darpa/document-reader-pr/darpa_fullstack`，后端为其中独立嵌套工作树。前端 PR 分支的 TypeScript、定向 ESLint 和 29 项回归通过，ESLint 有基线既存的 5 项未使用类型导入警告；生产构建记录来自已集成的开发版本，浏览器手势和视觉效果尚未验收。后端同一提交两次完整推送检查均为 48 项治理检查、914 项业务测试通过，3 项跳过、13 项 external 按规则未选择；检查完成后 SSH 推送两次以 141 退出。本人明确授权在确认同一提交测试通过后跳过本次重复 push 门禁，随后 HTTPS 推送成功，仓库门禁配置保持原样。两个 PR 尚未合并，远程 PR 工作树保留供审阅。

同日用户反馈运行中的会话资料一直显示加载，随后确认同时打开两个浏览器对话标签，刷新后恢复。对指定会话 `953dbe7d-edd8-4e53-8a22-ed3e0ef3f7f2` 进行了授权只读请求：会话仍在运行时，14 份资料的详情接口直连后端约 0.08 秒、经前端代理约 0.27 秒返回 200；后续文档信息、摘要和资源清单均返回 200，保持 SSE 连接时详情也能读取。当前没有可连接的浏览器会话，未取得故障发生时的浏览器请求记录，具体根因尚未确定；两个标签页和刷新恢复均不能单独证明连接耗尽。此次排查没有停止或重启后端，也没有据此修改运行代码。[本人反馈与排查](conversation://codex/01a15ca3-e11e-7811-bb73-854d1874f48b)

## 2026-10-19 develop 新增改动合并

按本人要求，将 develop 中尚未进入 main 的内容分别创建为[前端 PR #12「【Feat】完善 Agent 调试台历史筛选与会话归属」](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/12)和[后端 PR #33「【Opt】统一主助手显示名称并整理模块待办」](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/33)。前端覆盖跨应用历史筛选、会话内容与归属保留、助手选择保存及配套测试；后端覆盖主助手显示名称统一为“专业版”，以及模块待办规则和知识库验收状态。

复用开发机 `test-deploy-20261019` 嵌套工作树，两个 PR 分支分别整合 main，源码与原 develop 完全一致；来源提交为前端 `e6f37773`、后端 `e207d482`。本人随后授权合并并继续 test 部署，16:44 两个 PR 均以保留历史的方式合入 main，合并提交为前端 `1249476d`、后端 `d37c5e15`。合并后源码与已验证版本一致，两边来源分支保留。

test 已部署这两个 main 版本；运行与验收结果见[测试环境记录](/semantic/entities/projects/darpa/test-deployment-preflight.md)。开发主目录 develop 保留原位置，前端原有 `.vscode/settings.json` 修改保留。分支、完整验证结果和正文见[本次发布记录](/episodic/2026/10/19/delivery/darpa/pr-20261019/README.md)。

## 2026-10-17 前后端 PR

2026-10-19 为 test 部署预检时，通过开发机 `git ls-remote origin refs/heads/main` 和已存在的提交对象核对：前端 main 为 `f85000b7b49c439bb0bf4ad49f32ddafceea0b07`，提交说明为 `Merge #11 into main`；后端 main 为 `836867196a667810776ae2fa61fa1730d1a6a594`，提交说明为 `Merge #32 into main`，两条提交日期均为 2026-10-18。因此下文“待合并”仅描述当时发布记录；当前两个 main 已包含对应合入提交。test 的实际部署进展与运行状态集中见[测试环境部署准备](/semantic/entities/projects/darpa/test-deployment-preflight.md)。[远程核查](command://ssh/fayu-dev-tsk/2026-10-19-deployment-preflight)

同日追加核对分支关系：提交 PR 时，两个独立发布分支改名为 `user/tangshaokun/20261017_feat_darpa_platform`，开发主目录的 `develop` 保留。后续从 develop 挑选提交，以 `cherry-pick -x` 加入 PR；前端评测 UI、应用目录、知识工具展示的对应提交分别为 `b8c87acb → b7315793`、`7a820e6e → 5bf959ff`、`f9066402 → f9c72961`，后端应用目录与研究工具修复分别为 `e10dd55d → e83f5623`、`ba936aaf → f61ca9af`。提交号不同不能单独证明功能缺失，须结合最终文件内容判断。[PR 操作记录](/episodic/2026/10/17/delivery/darpa/pr-20261017/README.md#知识工具与研究者更新2026-10-18)

当时两套远程 main 与各自最终 PR 分支的文件内容完全一致。开发主目录的 develop 分别为前端 `f9066402`、后端 `ba936aaf`，仍有未纳入这两个 PR 的内容：前端 15 个文件的差异包括调试台历史按应用／助手筛选、隐藏助手 URL 参数、会话范围处理及对应测试和说明；后端 5 个文件的差异为两个主助手显示名称调整成“专业版”，以及模块待办与开发说明。该次核查确认 develop 保留额外开发成果，没有移动分支或重启服务；这些新增内容随后通过上节的 #12、#33 合入 main。[Git 历史与文件差异核查](command://ssh/fayu-dev-tsk/2026-10-19-release-branch-comparison)

2026-10-18 回顾 17 日几轮 PR 改写时，汤少坤明确将其理解为“在一起把这批工作的思路理清”。这补充了本人对协作过程的体验：讨论帮助组织这批工作的思路，不能仅凭多轮修改将其归为返工。本人没有逐轮评价效率，也未将本次经历推广为一般偏好。[本人复盘补充](conversation://codex/01a14a8a-b021-7880-80c6-1cafbd9796f1)

2026-10-18，知识工具与研究者修复已按本人要求追加到原 PR：前端 #11 更新为 `f9c72961`，后端 #32 更新为 `f61ca9af`，并纳入应用目录与 `general` 改名依赖。两个来源分支均已推送，Codeup、本地文案与[同一篇飞书文档](https://lawftech.feishu.cn/docx/YXU8dkQ3KoWjbXxSYi3ctMQDnYg)核对一致；两个 PR 仍为待合并且无冲突。前端 104 项本地检查、7 项真实后端场景及类型、Lint 检查通过，后端推送门禁通过 48 项治理检查、849 项业务回归。统一文档已于 02:16 由 Jarvis bot 发给本人并读回确认。提交对应关系、范围与回执见[PR 发布记录](/episodic/2026/10/17/delivery/darpa/pr-20261017/README.md#知识工具与研究者更新2026-10-18)；本轮无需再次重启已运行对应实现的开发服务。

2026-10-18，汤少坤要求将已完成的评测管理界面加入这两个 PR 并更新文案。前端 #11 的原来源分支追加 `b7315793`（来自开发分支的 `b8c87acb`），评测相关文件与已部署版本一致；后端 #32 的配套接口已具备，代码仍为 `6d55497d`。两份文案补充结果查看、问题与证据、复核、逐题比较、题目编辑、执行指令，以及正式评分和历史保留规则。PR 分支的类型、Lint、7 项定向测试及差异检查通过。更新范围与最新正文保存在[PR 发布记录](/episodic/2026/10/17/delivery/darpa/pr-20261017/README.md)；本轮保留原标题和分支，不合并至 `main`，不包含其他独立任务尚未加入 PR 的改动。

10 月 17 日晚间，本人澄清本次审核关注“其他改动主题、功能、设计有没有体现在 PR 里”，不考虑迁移，并要求结合近期 DARPA 记忆。Jarvis 据此重新对照正文与固定代码，范围为前端 `4f8bd86c`、后端 `6d55497d`：判断一级主题基本齐全，前端漏写知识处理任务的失败重提、队列恢复和筛选操作；组件与工具展示扩展、调研方法分流及角色职责、评测题集与主持方式、业务判分原则四组设计需要补充。源码依据见[功能与设计覆盖复核](/episodic/2026/10/17/delivery/darpa/pr-20261017/published-description-audit.md)。本人随后要求简化表述并确认修改，22:54 已更新两份云效正文：前端修改 5 条，后端修改 3 条并新增评分规则、评审与裁决 2 条；读回正文与本地文案一致，标题、分支、审阅人及待合并状态保持一致。用户引用的另一任务负责动态应用／助手目录、`test → general` 与二级菜单等，跟进快照显示已启动新版本并在验收，但不在上述固定 PR HEAD 中；以后实际纳入 PR 时再更新对应描述。本轮只修改 PR 描述与本地记录。

根据本人确认的文案，使用开发机的 `generate-pr` Skill 创建[前端 PR #11「【Feat】完善 DARPA 知识库、对标协作与评测交互」](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/11)和[后端 PR #32「【Feat】扩展 Agent Harness 与应用体系，完善知识库并新增评测能力」](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/32)。两个独立仓库的源分支均为 `user/tangshaokun/20261017_feat_darpa_platform`，目标均为 `main`，读回状态为待合并。本任务未执行合并。基线、完整文案、主题来源与接口依赖见[PR 发布记录](/episodic/2026/10/17/delivery/darpa/pr-20261017/README.md)。

发布使用 `fayu-dev-tsk` 的 `pr-knowledge-agent-eval-20261017` 嵌套工作树，前端 `4f8bd86c`、后端 `6d55497d`；两个版本均已包含在 `develop`。发布前补入[测试修复](/semantic/entities/projects/darpa/testing-governance.md)和助手显示名称调整。前端 95 项本地测试与 5 项真实后端场景通过；后端正式 pre-push 中 48 项治理测试、1,748 项业务测试通过，1 项跳过、33 项 external 按规则排除。两个远程分支与发布版本一致，工作树干净；本任务未修改 DARPA 运行代码、构建或重启服务。

本人此前已授权创建及飞书发送。最终完整文案、真实 PR 链接、分支、提交与验证结果分别于当日 19:17、19:18 由 Jarvis bot 发送至本人飞书工作账号，并读回确认标题、全文和链接完整；回执见上述发布记录。当日 01:16 的初稿消息保留。

同日本人要求复核遗漏，并按系统分层组织主题，让首次阅读者看清各层的重构、行为调整和新增能力。文案为后端 8 个主题：Agent 架构、Harness、Application、Sessions、知识库、评测、运行基础设施和工程验证；前端为共享会话界面、应用入口、知识库、评测、执行观察、服务运行和工程维护 7 个主题。主题先说明目的与直接效果，下面保留完整能力和操作规则，文件迁移归入所属模块。本人特别要求完整呈现异步子智能体配套的互相通信机制，以及用户中途插入消息的操作；文案展开投递、唤醒、等待、取消、完成通知，以及用户排队、引导、采用反馈、编辑撤回和恢复行为。远程后端基线已存在 Harness、Applications 和 Sessions，本次还包括业务上下文移交应用、应用配置与 Skill 接入、角色及工具组织变化。文案同时写明通用应用由 `chat` 调整为 `test`，以及顶层助手标识变化。代码依据、审阅范围和未提交实验的边界见[内容覆盖审阅](/episodic/2026/10/17/delivery/darpa/pr-20261017/review.md)。

## PR 表达方法（2026-10-18）

本人要求复用本次确认的 PR 表述方式，写作偏好见[工作输出偏好](/semantic/entities/you.md#工作输出偏好)。通用方法与范例保存在 [change-narratives.md](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/writing-pack/ai-writing-rules/references/change-narratives.md)，已由通用写作 Skill 和周期复盘入口引用。

开发机 `/home/tsk/projects/darpa_fullstack/.agents/skills/fayu-team/generate-pr/SKILL.md` 同步加入按职责与能力组织主题、分点说明机制及效果、核对完整差异和基线、区分初衷与观察结果的写法，并补充多主题范例。类型按主要交付能力判断，新增能力配套重构时仍可以使用 `Feat`；分支主题覆盖主要范围。[更新核对](command://ssh/fayu-dev-tsk/2026-10-18-pr-writing-method)

该 PR Skill 是开发机本地安装文件，受 `.agents/skills/.gitignore` 忽略；本次就地更新，未改变 Git 跟踪规则。原文备份为开发机 `/home/tsk/.local/share/lifekernel/backups/pr-writing-20261018-SBWk3p/SKILL.md`，需要恢复时通过文件编辑工具恢复对应段落。本次只更新写作方法，已发布 PR 的正文和分支保持原状态。[安装文件核对](command://ssh/fayu-dev-tsk/2026-10-18-pr-writing-method)

## 2026-10-15 Git 历史整理

身份来源核查：后端 `tests/governance/test_git_hooks.py:26–34` 的临时仓库 fixture 明确执行 `git config user.name "Test User"` 和 `git config user.email "test@example.com"`；另有测试通过单次命令参数使用 `Test`。结合[10 月 14 日已确认的 Hook 环境隔离故障](/episodic/2026/10/14/investigations/darpa/2026-10-14-testing-policy-audit.md#实际验证与边界)与本次整理前的 `.git/config`，判断测试继承真实仓库定位变量后误写了仓库身份配置，随后仓库配置持续覆盖全局常用身份。当前 `scripts/test_governance/quality_gate.py:149–157` 已在启动 pytest 前清除 Git 本地环境变量，并有真实嵌套仓库回归；身份配置残留在本次整理时清除。本次只读核对来源和现有修复，没有重新运行测试或修改测试代码。

汤少坤要求将开发机 DARPA 历史中的测试身份改为常用用户，将 `codex/` 分支前缀改为 `dev/`。在 `fayu-dev-tsk` 的 fullstack 和独立 backend 仓库完成：前端 10 条、后端 19 条分支更名；后端 36 个提交的作者或提交者由 `Test User`／`Test <test@example.com>` 统一为 `Shaokun.Tang <shaokun.tang@outlook.com>`，包括已有 stash 的两个内部提交；两个仓库各修正一条合并说明中的旧分支前缀。后端仓库的 `user.name`、`user.email` 已设置为上述常用身份。其他作者身份保持不变。

对候选范围内的全部 143 个提交逐项核对文件树、父提交映射、作者与提交者、日期和说明，实际产生 52 个新提交对象；代码内容、时间与合并关系保留。后端 24 个工作树的修改、暂存内容与暂存条目验证一致，原有一份 stash 保留原内容和数量。前端 8 个工作树保留：其中 6 个与备份一致，另两个由并行任务新增提交并推进至 `406ceda`，已核实新提交继承整理后的 `27c7a79`，没有恢复旧历史。后端 `develop` 整理后为 `854098c`；两个仓库的 Git 完整性检查通过，全部当前引用中均无测试身份或 `codex/` 合并说明。本次没有推送中央 Git 远程或操作业务服务。

完整备份及新旧提交映射保存在开发机 `/home/tsk/.local/share/lifekernel/backups/darpa-git-cleanup-20261015-JpQtOQ/`：`fullstack/original.git`、`backend/original.git` 保存原历史，两个子目录的 `commit-map.txt` 保存提交对应关系；`state.json` 保存原引用、工作树与分支更名记录，各 `worktree-*` 保存暂存条目及修改快照。本页此前的短提交号与分支名应按当时记录理解，当前定位可查询上述映射。其他未同步的独立副本仍持有旧历史，后续合并前需要先核对基线。[本人要求](conversation://codex/01a13e22-61de-7c20-93b6-b65b96d1c9de) [执行核对](command://ssh/fayu-dev-tsk/2026-10-15-git-history-normalization)

## 早期部署与合并

通过云效 `yx pr view` 实读元数据，确认汤少坤的[后端 PR #27「【Feat】完善知识库检索、解析与管理流程」](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/27)与[前端 PR #3「【Feat】完善 Agent 对话体验与知识库管理」](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/3)均已合入 `main`，最后更新时间分别为 2026-09-24 10:58:42、10:59:30（北京时间）。合并提交分别为 `104a2aa74d739956c6891adfeb0fbeea08e2c7d7`、`8f87428dce6cc4f0f4a88a493b47d9d602f39703`。

PR 描述覆盖知识库配置、文档与 FAQ 检索、重排、解析与后台任务，以及新会话选择知识库和已有会话固定范围。此次没有查询开发机当前运行版本、登录状态或端到端效果；以下 9 月 16 日环境快照须按其日期使用。

2026-09-16 在开发机建立 fullstack 与独立嵌套后端仓库，后端使用项目虚拟环境和 CPython 3.12，前端使用 pnpm 10.34.5；未初始化或重置业务数据库。本人指定使用 70xx 端口，正式前端 7000、后端 7006，同机 DATGS 的 6006 不属于该服务。凭据保存在受忽略的后端 `.env`，不进入 Wiki 或 Git。

当日 HTTP、公开数据和 CORS 检查通过；默认管理员凭据登录返回 401。此为 9 月 16 日核验结果，不代表现在的登录状态，也不构成重置账号授权。模拟器当日未启动，后续启动仍需核对代理与端口。

2026-10-13 已将远程 main 合入原开发分支；10 月 14 日前后端改用 `develop`，10 月 15 日统一 `dev/` 任务前缀。早期 main、`codex/` 和 Taskiq 实验分支描述均按历史理解。当前开发位置、启动入口见[开发环境](/semantic/entities/projects/darpa-dev-environment.md)，任务队列切换后的状态见[后台队列](/semantic/entities/projects/darpa/task-queue.md)。
