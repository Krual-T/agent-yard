---
type: Research Record
title: "DARPA 前后端 PR 发布记录与主题来源"
description: "研究记录：DARPA 前后端 PR 发布记录与主题来源；适用日期与验证范围见正文"
status: draft
sources:
  - id: original-research-record
    resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/pr-20261017/README.md"
    author: project:lifekernel
---

# DARPA 前后端 PR 发布记录与主题来源

2026-10-17（Asia/Shanghai）。依据开发机当前 `generate-pr` Skill、重新抓取的远程 `main`、完整提交范围、现有 worktree 和最终文件差异生成。

已按本人确认的文案创建[前端 PR #11](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/11)和[后端 PR #32](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/32)，均以 `main` 为目标，读回状态为 `TO_BE_MERGED`，本任务未执行合并。两份正文采用“系统职责＋该职责下的具体变更”两层无序列表，第一行作为标题，其余列表作为云效 description。文案分别见 [fullstack.md](s3://lifekernel/data/wiki/darpa/research-202610/pr-20261017/fullstack.md?versionId=26262a79-66e3-4dc7-b0d6-bb13bee644a8) 和 [backend.md](s3://lifekernel/data/wiki/darpa/research-202610/pr-20261017/backend.md?versionId=bae0dc1c-5285-4a45-b998-cd16aa4bb8a2)；云效标题与正文均已逐字核对一致。前端为 7 个、后端为 8 个主题；覆盖依据、职责边界及保留现场见 [内容覆盖审阅](/episodic/2026/10/17/delivery/darpa/pr-20261017/review.md)。

2026-10-18，汤少坤要求将评测界面改动加入现有 PR，并修改文案。本轮复用原 PR 工作树和来源分支，将评测 UI 提交 `b8c87acb` 通过 `cherry-pick -x` 应用为前端 `b7315793`，已推送至 #11；仅增加该提交的 16 个文件，评测相关文件与已部署版本一致。后端 #32 保持 `6d55497d`，配套评测与评分接口已包含在该版本中。应用选择菜单、通用应用改名及其他独立任务的提交不在本次更新范围内。

两份正文的评测部分按最终行为更新：前端描述结果入口、问题筛选、回答与依据、人工复核、逐题比较、普通表单和执行指令；后端补充正式评分选择、版本隔离、历史保留与结果统计。前端工程验证部分增加 7 项评测界面测试，两个标题保持一致。前端 PR 分支的类型检查、相关目录 ESLint、7 项测试及差异检查通过；原有服务部署见[评测 UI 实施记录](/episodic/2026/10/17/investigations/darpa/benchmarking-eval/evaluation-ui-implementation-20261017.md)，本轮没有再次重启服务或合并 PR。

本轮正文更新时间分别为 2026-10-18 00:06:24、00:06:47（北京时间）。云效读回与两份本地文案一致，标题、来源分支、目标分支和审阅人保持一致；两个 PR 均为 `TO_BE_MERGED`，冲突检查为 `NO_CONFLICT`。远程来源分支分别为 `b7315793e3b3ef555ee580940b26c2e2f51220f4`、`6d55497de2d10e01be00fbad44d335503ce78769`，两个 PR 工作树干净。

同日晚间，本人明确本次复核关注改动主题、功能和设计的内容覆盖，不考虑迁移。结合近期 DARPA 记忆与固定 PR 源码，一级主题基本齐全；前端漏写知识处理任务的失败重提、队列恢复和筛选操作，组件与工具展示扩展、调研方法分流及角色职责、评测题集和主持方式、业务判分原则四组设计需要补充。具体代码依据及另一个应用选择任务的范围见[功能与设计覆盖复核](/episodic/2026/10/17/delivery/darpa/pr-20261017/published-description-audit.md)。本人要求简化表述并确认修改后，于 22:54 更新云效正文：前端修改 5 条，后端修改 3 条并新增“评分规则”“评审与裁决”2 条。读回正文与本目录两份文案一致；标题、源分支、目标分支、审阅人及待合并状态保持一致。

正文面向首次接触这批改动的审阅者：主题开头交代目的与直接效果，下面保留完整能力、交互规则和技术变化；重构写具体迁移与前后关系。后端先说明 Agent 分层，再分别展开 Harness、Application、Sessions、知识库、评测、运行基础设施和工程验证；文件组织调整归入各自模块。前端按共享会话界面、应用入口、知识库、评测、执行观察、服务运行和工程维护组织。相关新旧代码依据见[首次审阅说明](/episodic/2026/10/17/delivery/darpa/pr-20261017/review.md#首次审阅所需的变化说明)。

异步协作分别说明独立执行、主子及同级智能体通信、消息采用时机、闲置唤醒、等待与取消、完成通知；用户输入分别说明运行中发送、排队与引导、采用反馈、编辑撤回、停止与会话恢复。实际消息与队列规则见[协作和输入核对](/episodic/2026/10/17/delivery/darpa/pr-20261017/review.md#协作通信与中途输入的完整行为)。

远程后端基线已存在 Harness、Applications 和 Sessions，本次文案据差异描述业务上下文归属、应用接入与资源组织的变化。后端标题为“【Feat】扩展 Agent Harness 与应用体系，完善知识库并新增评测能力”，前端标题为“【Feat】完善 DARPA 知识库、对标协作与评测交互”。

## 知识工具与研究者更新（2026-10-18）

本人要求将知识工具与研究者修复加入现有两个 PR，同步 Codeup 和本地文案，并把两份完整文案放入同一篇飞书文档。复用开发机原 PR 工作树和 `user/tangshaokun/20261017_feat_darpa_platform` 分支，通过 `cherry-pick -x` 加入本次实现与应用目录、`general` 改名依赖。

| 仓库 | 追加前 | 本次依赖 | 本次修复 | 更新后 |
| --- | --- | --- | --- | --- |
| fullstack | `b7315793` | `7a820e6e` → `5bf959ff` | `f9066402` → `f9c72961` | `f9c72961b859a0f6daec1e12fda25406ecadb0ec` |
| backend | `6d55497d` | `e10dd55d` → `e83f5623` | `ba936aaf` → `f61ca9af` | `f61ca9af17d1b0040be4720db48c28f91127058c` |

后端追加应用研究者继承、工具归属与更名、工具对象和角色类声明、历史工具读取与恢复，以及 Agent 模块完成状态；前端同步工具名称、中文标签、图标和历史展示。配套纳入应用／助手目录及通用应用改名，迁移链的唯一 head 为 `20261018_0058`。独立的历史筛选、隐藏 URL 和助手显示名称调整不在这次追加范围内。

文案在既有职责主题内更新这些变化，保留两个标题、原有评测界面说明及完整功能范围。飞书文档为 [DARPA 前后端 PR 文案｜2026-10-18](https://lawftech.feishu.cn/docx/YXU8dkQ3KoWjbXxSYi3ctMQDnYg)，以本人用户身份创建；revision 5 读回后，两个标题及前端 44 个、后端 66 个列表项均与本地文案一致。

PR 工作树验证：前端 104 项本地检查与 7 项真实后端场景通过，外层 Node 报告 105 项（其中一项包装后端集成场景）；完整 TypeScript 检查、相关文件 ESLint 与差异检查通过。后端提交门禁通过 48 项治理检查和 814 项业务回归，业务测试耗时 1,046.94 秒；正常推送按 `6d55497d..f61ca9af` 累计范围再通过 48 项治理检查和 849 项业务回归，业务测试耗时 1,185.63 秒。两次业务测试均为 5 项 external 按规则排除、5 项警告。

两个远程来源分支已更新到表中提交，`git ls-remote` 核对一致，两个 PR 工作树干净。Codeup 正文分别于北京时间 01:49:28、02:15:12 更新；读回标题与本地完全一致，正文除文件结尾换行外逐字一致，来源分支、目标分支和审阅人保持一致。两个 PR 均为 `TO_BE_MERGED`、`NO_CONFLICT`，没有合并至 `main`。

日志保存在两个 PR 工作树的 `.test-impact/pr-tools-update/`，包括前端测试、类型、Lint、推送，以及后端提交与推送记录。开发服务已在上一阶段运行本次实现，本轮更新 PR 分支与文案，无需再次构建或重启；两个 PR 保留待合并状态。

北京时间 02:16:07，使用 `work-report` 的 Jarvis bot 将统一文档链接、两个 PR 的版本与验证结果发送本人工作账号。消息为 `om_x100b620ff8b974a4b0879f0189629a1`，[打开飞书消息](https://applink.feishu.cn/client/chat/open?openChatId=oc_cfc2eaa4ae94b2ed3dc243c025d12cdd&position=46)；通过 `im +messages-mget` 读回后与发送正文完全一致。

## 首次发布的仓库、基线与版本

| 项目 | fullstack（含 frontend） | backend |
| --- | --- | --- |
| 开发主机 | `fayu-dev-tsk`，SSH 用户 `tsk` | 同左 |
| 主仓库 | `/home/tsk/projects/darpa_fullstack` | `/home/tsk/projects/darpa_fullstack/darpa_backend` |
| 远端 | `origin`，`DARPA/darpa_fullstack` | `origin`，`DARPA/darpa_backend` |
| PR 目标 | `main` | `main` |
| 远程基线 | `b881c4d414611c570cdf61b75c7577442db6c650` | `319b7f70f2a8b395d84ab16a784d1bb9560bd3ab` |
| 基线提交时间 | 2026-10-12 19:57:00 +08:00 | 2026-10-12 19:57:50 +08:00 |
| 发布版本 | `4f8bd86cb28bec20a83e19d33f64ecc20e4d013b` | `6d55497de2d10e01be00fbad44d335503ce78769` |
| 最新提交标题 | `test: validate agent chat hooks against real backend services` | `fix(agent): clarify benchmarking assistant display name` |
| 最新提交时间 | 2026-10-17 09:38:35 +08:00 | 2026-10-17 10:12:59 +08:00 |
| 历史差异 | 远程独有 0，本地独有 103 条提交 | 远程独有 0，本地独有 174 条提交 |
| 净文件差异 | 162 个文件，新增 14,867 行、删除 1,432 行 | 770 个文件，新增 43,033 行、删除 11,563 行 |
| PR 分支 | `user/tangshaokun/20261017_feat_darpa_platform` | `user/tangshaokun/20261017_feat_darpa_platform` |

两份配置均通过 Skill 的 `load-pr-env.sh` 分别加载，组织与仓库路径经 `yx repo view` 核对。按本人要求，两个标题均采用 `【Feat】`，两个分支均已实际改名；发布分支使用 `generate-pr` 的个人命名格式，主题采用覆盖整体改动的 `darpa_platform`。主仓库 `develop` 保留。

新建的独立工作树位于开发机：

- fullstack：`/home/tsk/projects/worktrees/darpa/pr-knowledge-agent-eval-20261017/darpa_fullstack`。
- backend：`/home/tsk/projects/worktrees/darpa/pr-knowledge-agent-eval-20261017/darpa_fullstack/darpa_backend`。

两边直接引用既有完整提交。此次未改写历史、未新增 DARPA 代码提交。源版本已经包含在各自主仓库的 `develop` 中。

发布前将工作树快进到上述版本：前端补入 `4f8bd86c` 的真实后端集成测试；后端补入 `9b35c638`、`b00a4169` 的测试关联与 fixture 修复，以及 `6d55497d` 的“对标镜鉴专业助手”显示名称调整。补入内容均来自已合入 `develop` 的提交，该次补入保持已确认正文；后续描述修订见上文。测试修复说明见[测试与提交门禁](/semantic/entities/projects/darpa/testing-governance.md)。

两个 PR 工作树均干净；主仓库和其他工作树的原有修改保持原状。

## 时间范围的判定

两个仓库的远程 `main` 均为发布版本的祖先，因此采用 `origin/main...<发布版本>` 的最终净差异。远程基线虽然提交于 10 月 12 日，尚未合入的本地提交最早分别为 9 月 25 日的 `9a1162a5`、`71f14169`。10 月 13 日两边整合过远程 `main`，单纯从 10 月 12 日筛选日志会漏掉此前的知识库改动。

后端历史同时包含合并和部分同名提交。103 / 174 是历史提交数量，不表示独立功能数量；正文以最终代码、接口和资源状态归纳。主题日期可以重叠，代表相关工作发生时间。

现有 worktree 多次吸收 `develop` 更新，因此工作树用于追溯任务来源，不能仅凭分支名确定独占改动。

## 前端主题与 worktree

表中使用工作树名称标识来源；标准任务根目录为 `/home/tsk/projects/worktrees/darpa/`，其下结构为 `<任务名>/darpa_fullstack`。历史非标准位置另外写出。

| 主题 | 日期范围 | 主要来源 | 代表提交与审阅入口 |
| --- | --- | --- | --- |
| 知识库配置、文档阅读与材料目录 | 09-25、10-08—10-12 | `/home/tsk/projects/darpa-kb-config-frontend`，早期主开发分支 | `9a1162a5`、`31e04751`、`9b98375d`、`928468d6`、`7998fa2f`；`frontend/components/knowledge/`、`frontend/lib/api.ts` |
| 对标入口、来源阅读与思考展示 | 10-13—10-14 | `.test-impact/worktrees/benchmarking-mvp`、`/home/tsk/projects/darpa-deepseek-work/darpa_fullstack` | `a947f42c`、`a858b925`、`98d5428e`、`5833c131`；应用入口、Agent API 与消息协议 |
| 问询、异步输入与主子协作 | 10-14—10-16 | `async-agent-messaging`、`subagent-header`、`clarification-footer`；早期 clarification 工作树 | `09cc3480`、`bb2fff93`、`2862654b`、`b929ab33`、`9094c008`；输入、问询、子会话与队列 |
| 上下文容量与整理状态 | 10-15 | `context-usage-percentage`，context-usage 历史工作树 | `2001992d`、`406ceda6`、`7eab1f8e`；容量指示器、会话快照恢复 |
| 共享会话界面、工具摘要与历史加载 | 10-15—10-16 | `agent-conversation-ui`、`agent-ui-composition`、`agent-ui-fixes`、`chat-scrollbar-position`、`chat-history-lazy-loading` | `c9d7a566`、`7aefaeaa`、`ea146682`、`64528796`、`e902174d`、`49c415db`；组件、hooks 与工具展示器 |
| 评测管理、数据与评审 Skill | 10-16—10-17 | `benchmarking-evaluation`、`benchmark-dataset-release` | `7d060c63`、`a6e5f698`、`1b1ccb00`、`7d8319ff`、`4e52c12e`；评测页面、API、`evaluation/benchmarking/`、`run-benchmarking-eval` |
| 服务、开发规则与检查工具 | 10-08、10-13—10-16 | `unified-startup`、`worktree-integration-policy`、`agent-ui-fixes`、主开发分支 | `5b9c9873`、`350f40b0`、`ad987278`、`4d4031ae`、`73962e1b`；`service/`、开发 Skill、规则、预算反演共享定义 |

## 后端主题与 worktree

标准任务位置为 `/home/tsk/projects/worktrees/darpa/<任务名>/darpa_fullstack/darpa_backend`；早期 `.test-impact/worktrees/` 位于后端主仓库内。

| 主题 | 日期范围 | 主要来源 | 代表提交与审阅入口 |
| --- | --- | --- | --- |
| 知识模块、模型与配置 | 09-25—10-09 | 早期主开发分支、`darpa-delivery-ingestion` | `71f14169`、`1998a7bc`、`edc2b7b9`；`app/core/model_configs/`、知识模块和对应测试迁移 |
| 交付导入、权限与材料关系 | 10-08—10-12 | `.test-impact/worktrees/darpa-delivery-ingestion`、主开发分支 | `6ed7d377`、`34a8489d`、`c558651b`、`21fc2f8f`、`4f2d3a7c`；ingestion、access、material_directory |
| 文档解析、执行预算与恢复 | 10-09—10-14 | `model-concurrency-retry`、`knowledge-content-safety`、`office-conversion-budget`、`conversion-cleanup-validated` | `69c690c0`、`d04d9285`、`7182f814`、`f86294de`、`761e4c2f`、`507a4f7e`；解析、模型请求、索引与任务 |
| Taskiq 与附件后台任务 | 10-13—10-15 | `.test-impact/worktrees/taskiq-peer`、`merge-taskiq-develop-20261014` | `0e0bc3b3`、`26c22029`、`95e992c9`、`82c62f4c`；`app/core/taskiq/`、附件解析与任务注册 |
| Agent 应用、对标工具与研究 Skill | 10-13—10-15 | `tools-by-name`、`benchmarking-mvp`、`benchmarking-context`、`research-skill-depth`、`reuse-orchestration-skill`、`benchmarking-research-specialist` | `a018014b`、`291eaa63`、`feebf40f`、`a31d4a31`、`af4b4cca`、`65bd5d12`、`42778dfb`、`c450fbed`、`0f22d9fa`；applications、上下文、Prompt 与 Skill |
| 异步协作、上下文与思考 | 10-14—10-16 | `deepseek-thinking`、`async-agent-messaging`、`context-usage-percentage`、`agent-message-identity`、`subagent-usage-prompt` | `56c858a1`、`e5fdb2d7`、`48c096a1`、`b007ff3b`、`941a43bd`、`14e28b8d`；协调器、消息、checkpoint 与会话事件 |
| 工具公开内容与会话加载 | 10-16 | `agent-conversation-ui`、`chat-history-lazy-loading` | `560f5b93`、`5ed2ddad`、`a50fa8dc`；presentation、tool details、会话快照与历史 API |
| 评测、版本化证据与评分 | 10-16—10-17 | `benchmarking-evaluation`、`benchmark-dataset-release` | `c50d9e82`、`07f5d92f`、`de2579d3`、`715feb4b`、`17781d97`、`17161a73`；benchmark_evaluation、evaluation_repository、deployment 与迁移 |
| 启动管理、测试治理与开发规则 | 10-12—10-16 | `unified-startup`、`selective-test-gate`、`test-policy-validated-20261014`、`worktree-integration-policy` | `10f1f0c9`、`2b204878`、`8204ba16`、`6934c586`、`67ae6f33`；进程管理、hooks、影响分析与治理测试 |

## worktree 范围检查

前端既有工作树的 HEAD 均已进入 `develop`。后端业务工作树也已进入 `develop`；以下三处存在额外历史，已核实用途：

- `.test-impact/delivery-methods.9HvET8` 的 `e4ca0249` 是旧调研验证提交。与已合入的 `af4b4cca` 比较，只差 `docs/experience/benchmarking-application.md` 的 8 行文档变化，运行代码相同。
- `.test-impact/worktrees/conversion-cleanup` 和 `.test-impact/worktrees/test-policy-20261014` 的额外提交标题为 `initial` / `baseline`，提交树只有最小 `app/domain` 与治理测试夹具。这些临时仓库历史不属于待提业务改动。
- context-usage 和部分知识上下文验证工作树仍有原有暂存或未提交内容。本次保留原状，PR 只覆盖已确认进入 `develop` 的提交。
- 前端主工作区原有 `.vscode/settings.json` 未提交修改继续保留；PR 使用固定提交中的版本。后端主工作区干净。
- 另检查无工作树的后端 `dev/presentation-naming-20261013` 与两仓库 stash；其主要能力已经进入当前版本，具体代码对照及未提交实验边界见 [内容覆盖审阅](/episodic/2026/10/17/delivery/darpa/pr-20261017/review.md#未合入引用与保留现场)。未自动应用这些旧引用。

## 主题间的接口与发布关系

| 配套改动 | 关系 |
| --- | --- |
| 前端资料目录、诊断和阅读 | 依赖后端相应知识查询、资源和权限接口 |
| 前端异步输入、子会话与工具对象 | 与后端消息、Turn/revision、公开事件和工具详情结构配套 |
| 思考内容增量 | 旧前端会把新增思考增量当作正文；正式切换需先具备前端识别能力，再启用后端新事件，完整切换期间控制新旧接口的混用 |
| 评测页面、主持 Skill 和参考数据 | 依赖后端 benchmark_evaluation API、实际服务版本及对应迁移 |
| `service/` 与后端进程管理 | 前端仓库的入口调用后端 `app.sh`；Taskiq 切换按后端文档检查旧任务并完成排空 |

后端包含 `0048` 至 `0058` 的新迁移及对既有迁移的调整。最终评测使用既有知识库；`0055`、`0056` 共同保留历史升级顺序，`0057` 迁移通用应用标识，`0058` 迁移对标研究者恢复配置。部署时按完整迁移链执行。独立 SQL `migrations/2026-10-14_update_agent_assistant_default.sql` 调整新会话的助手默认值。

## 本次检查与发布状态

- 用户确认继续创建后，先只读确认两边远程均无同名分支、无打开的 PR，再分别加载 Skill 配置、执行 `git fetch origin main`，基线仍为表中版本。
- `yx repo view` 的组织与仓库路径和 Git 远端一致；两边 `yx doctor` 各 5 项通过。两边 `git diff --check origin/main...HEAD` 通过。
- 前端在发布工作树执行 `npm run test:agent`：95 项本地测试与 5 项真实后端场景全部通过。外层 Node 结果为 96 项通过，其中一项调用包含 5 个场景的集成测试，不能把两层计数相加为 101。
- 后端通过正式 `git push origin HEAD:refs/heads/user/tangshaokun/20261017_feat_darpa_platform` 触发 pre-push，累计范围为 `319b7f70..6d55497d`：48 项治理测试通过；业务测试为 1,748 项通过、1 项跳过、33 项 external 按规则排除，业务测试用时 1,711.29 秒。测试关联、规则检查和推送均成功。
- 测试复用 `/home/tsk/projects/worktrees/darpa/test-gate-repair/darpa_fullstack/darpa_backend/.test-impact/venv` 的完整依赖，通过 `UV_PROJECT_ENVIRONMENT` 指定，并设置 `UV_NO_SYNC=1 UV_OFFLINE=1`；未修改共享环境。前端集成测试通过 `DARPA_FRONTEND_TEST_ENV` 使用已有模型配置，PostgreSQL、Redis 与文件资源独立。
- 两个远程分支均已创建；`git ls-remote` 确认其提交与上表一致，两个 PR 工作树干净，`develop` 均包含发布提交。
- 使用 `yx pr create` 创建后端 #32、前端 #11；通过 `yx pr view` 读回并逐字核对标题、完整正文、源分支和目标分支。两份正文保留已确认的目的、效果、异步通信和中途输入机制。
- 本任务未新增 DARPA 代码提交，未执行前端构建、业务数据库迁移、开发服务重启或 PR 合并。自动测试验证其覆盖行为，不代表模型生成质量已完成评测。

推送日志与云效回执保存在后端发布工作树受忽略的 `.test-impact/pr-release/`：`backend-push.log`、`backend-created.json`、`backend-readback.json`、`fullstack-created.json`、`fullstack-readback.json`。生成依据为开发机 `/home/tsk/projects/darpa_fullstack/.agents/skills/fayu-team/generate-pr/SKILL.md`。

## 飞书交付

2026-10-17，使用本人工作账号对应的 `work-report` 应用，以 Jarvis bot 身份发送两份完整标题、正文、实际 PR 链接、分支、提交与验证结果。接收方为该应用下本人 `ou_d87d4d7e6ed5e68f04f5cebc1f20bc75`。

- 前端：19:17:35，`om_x100b6201da3d94b0cffff059e8399c7`，[打开消息](https://applink.feishu.cn/client/chat/open?openChatId=oc_cfc2eaa4ae94b2ed3dc243c025d12cdd&position=44)。
- 后端：19:18:13，`om_x100b6201d99e38a4ce5c189717f6ec8`，[打开消息](https://applink.feishu.cn/client/chat/open?openChatId=oc_cfc2eaa4ae94b2ed3dc243c025d12cdd&position=45)。

通过 `im +messages-mget` 读回两条消息，确认标题、完整正文和 PR 链接均存在；正文与确认稿逐字一致。

当日 01:16 的两条初稿消息仍保留，位置分别为 42、43；本次使用新的去重键发送最终内容。
