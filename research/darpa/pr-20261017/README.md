# DARPA 前后端 PR 草稿与主题来源

2026-10-17（Asia/Shanghai）。依据开发机当前 `generate-pr` Skill、重新抓取的远程 `main`、完整提交范围、现有 worktree 和最终文件差异生成。

前端和后端各准备一份 PR，正文采用“系统职责＋该职责下的具体变更”两层无序列表。正文文件第一行作为标题，其余列表作为云效 description。文案分别见 [fullstack.md](fullstack.md) 和 [backend.md](backend.md)。当前前端为 7 个、后端为 8 个主题；覆盖依据、职责边界及保留现场见 [内容覆盖审阅](review.md)。

正文面向首次接触这批改动的审阅者：主题开头交代目的与直接效果，下面保留完整能力、交互规则和技术变化；重构写具体迁移与前后关系。后端先说明 Agent 分层，再分别展开 Harness、Application、Sessions、知识库、评测、运行基础设施和工程验证；文件组织调整归入各自模块。前端按共享会话界面、应用入口、知识库、评测、执行观察、服务运行和工程维护组织。相关新旧代码依据见[首次审阅说明](review.md#首次审阅所需的变化说明)。

异步协作分别说明独立执行、主子及同级智能体通信、消息采用时机、闲置唤醒、等待与取消、完成通知；用户输入分别说明运行中发送、排队与引导、采用反馈、编辑撤回、停止与会话恢复。实际消息与队列规则见[协作和输入核对](review.md#协作通信与中途输入的完整行为)。

远程后端基线已存在 Harness、Applications 和 Sessions，本次文案据差异描述业务上下文归属、应用接入与资源组织的变化。后端标题为“【Feat】扩展 Agent Harness 与应用体系，完善知识库并新增评测能力”，前端标题为“【Feat】完善 DARPA 知识库、对标协作与评测交互”。

## 仓库、基线与待提版本

| 项目 | fullstack（含 frontend） | backend |
| --- | --- | --- |
| 开发主机 | `fayu-dev-tsk`，SSH 用户 `tsk` | 同左 |
| 主仓库 | `/home/tsk/projects/darpa_fullstack` | `/home/tsk/projects/darpa_fullstack/darpa_backend` |
| 远端 | `origin`，`DARPA/darpa_fullstack` | `origin`，`DARPA/darpa_backend` |
| PR 目标 | `main` | `main` |
| 远程基线 | `b881c4d414611c570cdf61b75c7577442db6c650` | `319b7f70f2a8b395d84ab16a784d1bb9560bd3ab` |
| 基线提交时间 | 2026-10-12 19:57:00 +08:00 | 2026-10-12 19:57:50 +08:00 |
| 待提版本 | `4e52c12ed21198cf276baf77250d053aba340a5c` | `17161a73868590ed0d1117451ea8a0fd080d196e` |
| 最新提交标题 | `docs(eval): review complete reports from original session files` | `fix(eval): answer public questions and preserve invalid session evidence` |
| 最新提交时间 | 2026-10-17 00:26:39 +08:00 | 2026-10-17 00:19:38 +08:00 |
| 历史差异 | 远程独有 0，本地独有 102 条提交 | 远程独有 0，本地独有 171 条提交 |
| 净文件差异 | 157 个文件，新增 14,486 行、删除 1,234 行 | 768 个文件，新增 42,888 行、删除 11,378 行 |
| PR 分支 | `user/tangshaokun/20261017_feat_darpa_platform` | `user/tangshaokun/20261017_feat_darpa_platform` |

两份配置均通过 Skill 的 `load-pr-env.sh` 分别加载，组织与仓库路径经 `yx repo view` 核对。按本人要求，两个标题均采用 `【Feat】`，两个分支均已实际改名；发布分支使用 `generate-pr` 的个人命名格式，主题采用覆盖整体改动的 `darpa_platform`。主仓库 `develop` 保留。

新建的独立工作树位于开发机：

- fullstack：`/home/tsk/projects/worktrees/darpa/pr-knowledge-agent-eval-20261017/darpa_fullstack`。
- backend：`/home/tsk/projects/worktrees/darpa/pr-knowledge-agent-eval-20261017/darpa_fullstack/darpa_backend`。

两边直接引用既有完整提交。此次未改写历史、未新增 DARPA 代码提交。源版本已经包含在各自主仓库的 `develop` 中。

两个 PR 工作树均干净；主仓库和其他工作树的原有修改保持原状。

## 时间范围的判定

两个仓库的远程 `main` 均为待提版本的祖先，因此采用 `origin/main...<待提版本>` 的最终净差异。远程基线虽然提交于 10 月 12 日，尚未合入的本地提交最早分别为 9 月 25 日的 `9a1162a5`、`71f14169`。10 月 13 日两边整合过远程 `main`，单纯从 10 月 12 日筛选日志会漏掉此前的知识库改动。

后端历史同时包含合并和部分同名提交。102 / 171 是历史提交数量，不表示独立功能数量；正文以最终代码、接口和资源状态归纳。主题日期可以重叠，代表相关工作发生时间。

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
- 另检查无工作树的后端 `dev/presentation-naming-20261013` 与两仓库 stash；其主要能力已经进入当前版本，具体代码对照及未提交实验边界见 [内容覆盖审阅](review.md#未合入引用与保留现场)。未自动应用这些旧引用。

## 主题间的接口与发布关系

| 配套改动 | 关系 |
| --- | --- |
| 前端资料目录、诊断和阅读 | 依赖后端相应知识查询、资源和权限接口 |
| 前端异步输入、子会话与工具对象 | 与后端消息、Turn/revision、公开事件和工具详情结构配套 |
| 思考内容增量 | 旧前端会把新增思考增量当作正文；正式切换需先具备前端识别能力，再启用后端新事件，完整切换期间控制新旧接口的混用 |
| 评测页面、主持 Skill 和参考数据 | 依赖后端 benchmark_evaluation API、实际服务版本及对应迁移 |
| `service/` 与后端进程管理 | 前端仓库的入口调用后端 `app.sh`；Taskiq 切换按后端文档检查旧任务并完成排空 |

后端包含 `0048` 至 `0056` 的新迁移及对既有迁移的调整。最终评测使用既有知识库；`0055`、`0056` 共同保留历史升级顺序。部署时按完整迁移链执行。独立 SQL `migrations/2026-10-14_update_agent_assistant_default.sql` 调整新会话的助手默认值。

## 本次检查与发布状态

- 两个仓库已分别执行 Skill 配置加载与 `git fetch origin main`。
- `git merge-base` 与 `git rev-list --left-right --count` 确认基线和包含关系；完整日志、最终 diff、worktree 和关键接口已用于归纳主题。
- 两边 `git diff --check origin/main...develop` 通过。
- `yx repo view` 的组织和仓库路径与 Git 远端一致；两边 `yx doctor` 各 5 项通过。
- `yx pr list --state opened` 两边均为空。
- 本人已明确授权创建两个 PR，并将完整内容发往本人飞书工作账号。
- 前端执行 9 个 `scripts/test-*.mjs` 脚本，共 100 项：95 项通过、5 项失败。失败均为 `test-agent-chat.mjs` 无法加载 `@/lib/agent/history`；源码检查还发现测试入口未接入 `use-history-pagination`，且仍提供旧的 `getAllTurns`，正式 Hook 已改用 `getTurnsPage`。构建尚未执行。
- 后端实际 `git push origin HEAD:refs/heads/user/tangshaokun/20261017_feat_darpa_platform` 被 pre-push 阻止：相对 `origin/main` 的累计变更有 18 个文件缺少测试关联，业务测试尚未开始。范围报告保存在该工作树的 `.test-impact/reports/current.json`，数量以 `unknowns` 数组长度为准。
- 测试依赖分别通过 `frontend/node_modules`、`darpa_backend/.venv` 符号链接复用主工作区；后端命令设置 `UV_NO_SYNC=1 UV_OFFLINE=1`，没有修改共享虚拟环境。AnyDoc、MarkItDown 可选依赖目前缺失，后续完整验证需要明确报告或补齐隔离环境。
- 失败后只读复核两个新分支均未出现在远程，两边打开的 PR 仍为空。未修改 DARPA 代码、未执行构建、数据库迁移或服务重启。

生成依据：开发机 `/home/tsk/projects/darpa_fullstack/.agents/skills/fayu-team/generate-pr/SKILL.md`。该 Skill 要求“一边失败时停止后续外部写操作”，并要求用户提出继续后先检查远程状态；本次按该要求暂停两仓库发布。

后端的 18 项关联缺口为 `.gitignore`，5 个知识库 Alembic migration，`scripts/knowledge/` 下的索引更新和 Wiki 对照脚本，`scripts/test_support/` 下的 5 个脚本，AnyDoc 夹具目录的 LICENSE、README、XLS，以及重构前后路径中的两份模型配置夹具。部分辅助脚本没有当前测试调用，需要核对实际用途与覆盖关系；不能以随意关联测试替代验证。

## 飞书交付

以下回执对应 01:16 发送的初稿。完成覆盖审阅及主题组织调整后的文案尚未补发，不能把这些历史回执当作新版交付凭据。

2026-10-17 01:16，使用本人工作账号对应的 `work-report` 应用，以 Jarvis bot 身份发送两份完整标题、主题摘要、分支和验证状态；均明确注明云效 PR 尚未创建。通过 `im +messages-mget` 读回两条完整消息，标题和全部主题均已确认。

- 前端：`om_x100b6211f354bca4cef8974e1c42671`，[打开消息](https://applink.feishu.cn/client/chat/open?openChatId=oc_cfc2eaa4ae94b2ed3dc243c025d12cdd&position=42)。
- 后端：`om_x100b6211f0b014a0cf108af35820991`，[打开消息](https://applink.feishu.cn/client/chat/open?openChatId=oc_cfc2eaa4ae94b2ed3dc243c025d12cdd&position=43)。
