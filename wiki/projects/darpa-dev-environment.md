---
type: Note
title: DARPA 开发机前后端联调环境
description: 恢复 Fayu 开发机上的 DARPA 仓库、70xx 端口、运行状态与管理员登录未决项
tags: [work, darpa, development, deployment]
status: stable
generated:
  by: lifekernel-continuity/1
  at: 2026-09-16T15:47:38+08:00
sources:
  - id: owner-research-skill-expression-20261015
    resource: conversation://lifekernel/2026-10-15-research-skill-expression
    author: human:tang-shaokun
  - id: research-skill-depth-merge-20261015
    resource: command://ssh/fayu-dev-tsk/2026-10-15-research-skill-depth-merge
    author: system:jarvis
  - id: owner-research-skill-implementation-20261015
    resource: conversation://lifekernel/2026-10-15-research-skill-implementation
    author: human:tang-shaokun
  - id: research-skill-depth-validation-20261015
    resource: command://ssh/fayu-dev-tsk/2026-10-15-research-skill-depth-validation
    author: system:jarvis
  - id: owner-context-percentage-20261015
    resource: conversation://lifekernel/2026-10-15-darpa-context-percentage
    author: human:tang-shaokun
  - id: context-percentage-validation-20261015
    resource: command://ssh/fayu-dev-tsk/2026-10-15-context-percentage-validation
    author: system:jarvis
  - id: git-test-identity-source-inspection-20261015
    resource: command://ssh/fayu-dev-tsk/2026-10-15-git-test-identity-source
    author: system:jarvis
  - id: owner-git-history-normalization-20261015
    resource: conversation://codex/01a13e22-61de-7c20-93b6-b65b96d1c9de
    author: human:tang-shaokun
  - id: git-history-normalization-20261015
    resource: command://ssh/fayu-dev-tsk/2026-10-15-git-history-normalization
    author: system:jarvis
  - id: owner-context-compaction-research-20261015
    resource: conversation://lifekernel/2026-10-15-darpa-context-compaction-research
    author: human:tang-shaokun
  - id: context-compaction-harness-research-20261015
    resource: ../../research/darpa/context-compaction-harness-research-20261015.md
    author: system:jarvis
  - id: owner-research-skill-depth-feedback-20261015
    resource: conversation://lifekernel/2026-10-15-research-skill-depth-feedback
    author: human:tang-shaokun
  - id: owner-development-location-policy-20261015
    resource: conversation://codex/01a13e13-0701-7523-84d9-051033eea512
    author: human:tang-shaokun
  - id: development-location-policy-deployment-20261015
    resource: command://ssh/fayu-dev-tsk/2026-10-15-development-location-policy
    author: system:jarvis
  - id: context-compaction-behavior-inspection-20261015
    resource: command://ssh/fayu-dev-tsk/2026-10-15-context-compaction-behavior-inspection
    author: system:jarvis
  - id: owner-context-service-restart-20261015
    resource: conversation://lifekernel/2026-10-15-darpa-context-service-restart
    author: human:tang-shaokun
  - id: context-service-deployment-20261015
    resource: command://ssh/fayu-dev-tsk/2026-10-15-context-service-deployment
    author: system:jarvis
  - id: owner-context-implementation-20261015
    resource: conversation://lifekernel/2026-10-15-darpa-context-implementation
    author: human:tang-shaokun
  - id: context-usage-implementation-20261015
    resource: command://ssh/fayu-dev-tsk/2026-10-15-context-usage-validation
    author: system:jarvis
  - id: research-orchestration-dev-sync-20261015
    resource: command://ssh/fayu-dev-tsk/2026-10-15-research-develop-sync
    author: system:jarvis
  - id: owner-context-status-ui-20261015
    resource: conversation://lifekernel/2026-10-15-darpa-context-status-ui
    author: human:tang-shaokun
  - id: owner-context-capacity-ui-20261015
    resource: conversation://lifekernel/2026-10-15-darpa-context-capacity-ui
    author: human:tang-shaokun
  - id: context-capacity-inspection-20261015
    resource: command://ssh/fayu-dev-tsk/2026-10-15-darpa-context-capacity-inspection
    author: system:jarvis
  - id: research-orchestration-implementation-20261015
    resource: command://local/darpa-backend/2026-10-15-research-skills
    author: system:jarvis
  - id: owner-generic-research-writing-20261015
    resource: conversation://lifekernel/2026-10-15-generic-research-writing
    author: human:tang-shaokun
  - id: owner-benchmarking-deliverables-citations-20261015
    resource: conversation://lifekernel/2026-10-15-benchmarking-deliverables-citations
    author: human:tang-shaokun
  - id: benchmarking-research-depth-20261015
    resource: ../../research/darpa/benchmarking-research-depth-20261015.md
    author: system:jarvis
  - id: owner-technology-project-analysis-20261015
    resource: conversation://lifekernel/2026-10-15-technology-project-analysis
    author: human:tang-shaokun
  - id: owner-context-builder-abc-20261014
    resource: conversation://lifekernel/2026-10-14-context-builder-abc
    author: human:tang-shaokun
  - id: owner-clarification-option-spacing-20261014
    resource: conversation://lifekernel/2026-10-14-darpa-clarification-option-spacing
    author: human:tang-shaokun
  - id: clarification-option-spacing-validation-20261014
    resource: command://ssh/fayu-dev-tsk/2026-10-14-clarification-option-spacing
    author: system:jarvis
  - id: owner-clarification-inline-input-20261014
    resource: conversation://lifekernel/2026-10-14-darpa-clarification-inline-input
    author: human:tang-shaokun
  - id: clarification-inline-input-validation-20261014
    resource: command://ssh/fayu-dev-tsk/2026-10-14-clarification-inline-input
    author: system:jarvis
  - id: owner-clarification-flow-20261014
    resource: conversation://lifekernel/2026-10-14-darpa-clarification-flow
    author: human:tang-shaokun
  - id: clarification-flow-validation-20261014
    resource: command://ssh/fayu-dev-tsk/2026-10-14-clarification-flow
    author: system:jarvis
  - id: owner-benchmarking-context-merge-20261014
    resource: conversation://lifekernel/2026-10-14-benchmarking-context-merge
    author: human:tang-shaokun
  - id: benchmarking-context-merge-validation-20261014
    resource: command://ssh/fayu-dev-tsk/2026-10-14-benchmarking-context-merge
    author: system:jarvis
  - id: owner-benchmarking-document-context-20261014
    resource: conversation://lifekernel/2026-10-14-benchmarking-document-context
    author: human:tang-shaokun
  - id: owner-clarification-layout-20261014
    resource: conversation://lifekernel/2026-10-14-darpa-clarification-layout
    author: human:tang-shaokun
  - id: clarification-layout-implementation-20261014
    resource: command://ssh/fayu-dev-tsk/2026-10-14-clarification-composer
    author: system:jarvis
  - id: benchmarking-context-implementation-20261014
    resource: command://ssh/fayu-dev-tsk/2026-10-14-benchmarking-context
    author: system:jarvis
  - id: owner-deepseek-reasoning-filter-20261014
    resource: conversation://lifekernel/2026-10-14-deepseek-reasoning-filter
    author: human:tang-shaokun
  - id: owner-benchmarking-static-context-20261014
    resource: conversation://lifekernel/2026-10-14-benchmarking-static-context
    author: human:tang-shaokun
  - id: benchmarking-instruction-responsibilities-20261014
    resource: ../../research/darpa/benchmarking-instruction-responsibilities-20261014.md
    author: system:jarvis
  - id: benchmarking-main-prompt-revision-20261014
    resource: conversation://lifekernel/2026-10-14-benchmarking-main-prompt-revision
    author: system:jarvis
  - id: benchmarking-presentation-review-20261014
    resource: ../../research/darpa/benchmarking-eval/presentation-review-20261014.md
    author: system:jarvis
  - id: owner-deepseek-reasoning-visibility-20261014
    resource: conversation://lifekernel/2026-10-14-deepseek-reasoning-visibility
    author: human:tang-shaokun
  - id: owner-deepseek-thinking-deploy-20261014
    resource: conversation://lifekernel/2026-10-14-deepseek-thinking-deploy
    author: human:tang-shaokun
  - id: owner-benchmarking-skill-context-20261014
    resource: conversation://lifekernel/2026-10-14-benchmarking-skill-context
    author: human:tang-shaokun
  - id: benchmarking-context-code-inspection-20261014
    resource: command://local/darpa-backend/6c847ef/benchmarking-skill-context
    author: system:jarvis
  - id: deepseek-thinking-implementation-20261014
    resource: command://ssh/fayu-dev-tsk/2026-10-14-deepseek-thinking
    author: system:jarvis
  - id: owner-deepseek-thinking-20261014
    resource: conversation://lifekernel/2026-10-14-deepseek-thinking
    author: human:tang-shaokun
  - id: owner-tools-by-name-model-20261014
    resource: conversation://lifekernel/2026-10-14-benchmarking-ontology
    author: human:tang-shaokun
  - id: owner-darpa-service-entry-20261014
    resource: conversation://lifekernel/2026-10-14-benchmarking-ontology
    author: human:tang-shaokun
  - id: darpa-service-build-start-20261014
    resource: command://ssh/fayu-dev-tsk/2026-10-14-service-build-start
    author: system:jarvis
  - id: owner-benchmarking-merge-develop-20261014
    resource: conversation://lifekernel/2026-10-14-benchmarking-ontology
    author: human:tang-shaokun
  - id: owner-benchmarking-implementation-20261014
    resource: conversation://lifekernel/2026-10-14-benchmarking-ontology
    author: human:tang-shaokun
  - id: owner-benchmarking-parsed-read-20261014
    resource: conversation://lifekernel/2026-10-14-benchmarking-ontology
    author: human:tang-shaokun
  - id: owner-benchmarking-no-chunk-edit-20261014
    resource: conversation://lifekernel/2026-10-14-benchmarking-ontology
    author: human:tang-shaokun
  - id: owner-benchmarking-grouping-confirmed-read-position-20261014
    resource: conversation://lifekernel/2026-10-14-benchmarking-ontology
    author: human:tang-shaokun
  - id: owner-benchmarking-search-grouping-20261014
    resource: conversation://lifekernel/2026-10-14-benchmarking-ontology
    author: human:tang-shaokun
  - id: owner-benchmarking-code-design-20261014
    resource: conversation://lifekernel/2026-10-14-benchmarking-ontology
    author: human:tang-shaokun
  - id: benchmarking-code-design-20261014
    resource: ../../research/darpa/benchmarking-code-design-20261014.md
    author: system:jarvis
  - id: owner-benchmarking-grouped-summaries-20261014
    resource: conversation://lifekernel/2026-10-14-benchmarking-ontology
    author: human:tang-shaokun
  - id: benchmarking-summary-coverage-20261014
    resource: command://ssh/fayu-dev-tsk/2026-10-14-benchmarking-summary-coverage
    author: system:jarvis
  - id: owner-benchmarking-related-materials-20261014
    resource: conversation://lifekernel/2026-10-14-benchmarking-ontology
    author: human:tang-shaokun
  - id: owner-benchmarking-tool-fields-20261014
    resource: conversation://lifekernel/2026-10-14-benchmarking-ontology
    author: human:tang-shaokun
  - id: benchmarking-retrieval-design-20261014
    resource: ../../research/darpa/benchmarking-retrieval-design-20261014.md
    author: system:jarvis
  - id: benchmarking-s01-judging-trial-20261014
    resource: ../../research/darpa/benchmarking-eval/s01/trial-report.md
    author: system:jarvis
  - id: owner-benchmarking-application-policy-20261014
    resource: conversation://lifekernel/2026-10-14-benchmarking-ontology
    author: human:tang-shaokun
  - id: benchmarking-tool-interfaces-20261014
    resource: ../../research/darpa/benchmarking-tool-interfaces-20261014.md
    author: system:jarvis
  - id: owner-benchmarking-basic-version-20261014
    resource: conversation://lifekernel/2026-10-14-benchmarking-ontology
    author: human:tang-shaokun
  - id: benchmarking-basic-version-plan-20261014
    resource: ../../research/darpa/benchmarking-mvp-plan-20261014.md
    author: system:jarvis
  - id: benchmarking-capability-audit-20261014
    resource: ../../research/darpa/benchmarking-eval/capability-audit-20261014.md
    author: system:jarvis
  - id: owner-benchmarking-ontology-20261014
    resource: conversation://lifekernel/2026-10-14-benchmarking-ontology
    author: human:tang-shaokun
  - id: owner-benchmarking-eval-20261014
    resource: conversation://lifekernel/2026-10-14-benchmarking-eval
    author: human:tang-shaokun
  - id: benchmarking-eval-draft-20261014
    resource: ../../research/darpa/benchmarking-eval/README.md
    author: system:jarvis
  - id: persona-scenario-chat-20261008
    resource: https://applink.feishu.cn/client/chat/open?openChatId=oc_05809d3bb61948234465ac840dbd4e5d&position=1424
    author: human:liuyang
  - id: persona-soul-proposal-20261008
    resource: https://applink.feishu.cn/client/chat/open?openChatId=oc_05809d3bb61948234465ac840dbd4e5d&position=1439
    author: human:liuyang
  - id: owner-persona-review-20261009
    resource: https://applink.feishu.cn/client/chat/open?openChatId=oc_05809d3bb61948234465ac840dbd4e5d&position=1441
    author: human:tang-shaokun
  - id: owner-application-scenarios-20261014
    resource: conversation://lifekernel/2026-10-14-darpa-application-scenarios
    author: human:tang-shaokun
  - id: liuyang-system-background-20260917
    resource: https://applink.feishu.cn/client/chat/open?openChatId=oc_05809d3bb61948234465ac840dbd4e5d&position=904
    author: human:liuyang
  - id: owner-agent-module-docs-20261014
    resource: conversation://lifekernel/2026-10-14-darpa-agent-module-docs
    author: human:tang-shaokun
  - id: agent-module-docs-implementation-20261014
    resource: command://ssh/fayu-dev-tsk/2026-10-14-darpa-agent-module-docs
    author: system:jarvis
  - id: main-merge-20261013
    resource: ../../research/darpa/2026-10-13-main-merge.md
    author: system:jarvis
  - id: darpa-yunxiao-repositories
    resource: command://yx/repositories/2026-09-16
    author: system:yunxiao
  - id: darpa-fayu-dev-setup
    resource: command://ssh/fayu-dev-tsk/2026-09-16-darpa-dev-setup
    author: system:remote
  - id: darpa-backend-env
    resource: attachment://400f9e3c-ed86-450c-a9b2-bb59c3b2a5e2/.env
    author: human:tang-shaokun
---

# DARPA 开发机前后端联调环境

## Git 历史整理（2026-10-15）

身份来源核查：后端 `tests/governance/test_git_hooks.py:26–34` 的临时仓库 fixture 明确执行 `git config user.name "Test User"` 和 `git config user.email "test@example.com"`；另有测试通过单次命令参数使用 `Test`。结合[10 月 14 日已确认的 Hook 环境隔离故障](../../research/darpa/2026-10-14-testing-policy-audit.md#实际验证与边界)与本次整理前的 `.git/config`，判断测试继承真实仓库定位变量后误写了仓库身份配置，随后仓库配置持续覆盖全局常用身份。当前 `scripts/test_governance/quality_gate.py:149–157` 已在启动 pytest 前清除 Git 本地环境变量，并有真实嵌套仓库回归；身份配置残留在本次整理时清除。本次只读核对来源和现有修复，没有重新运行测试或修改测试代码。

汤少坤要求将开发机 DARPA 历史中的测试身份改为常用用户，将 `codex/` 分支前缀改为 `dev/`。在 `fayu-dev-tsk` 的 fullstack 和独立 backend 仓库完成：前端 10 条、后端 19 条分支更名；后端 36 个提交的作者或提交者由 `Test User`／`Test <test@example.com>` 统一为 `Shaokun.Tang <shaokun.tang@outlook.com>`，包括已有 stash 的两个内部提交；两个仓库各修正一条合并说明中的旧分支前缀。后端仓库的 `user.name`、`user.email` 已设置为上述常用身份。其他作者身份保持不变。

全部 143 个候选范围内提交逐项核对文件树、父提交映射、作者与提交者、日期和说明，实际产生 52 个新提交对象；代码内容、时间与合并关系保留。后端 24 个工作树的修改、暂存内容与暂存条目验证一致，原有一份 stash 保留原内容和数量。前端 8 个工作树保留：其中 6 个与备份一致，另两个由并行任务新增提交并推进至 `406ceda`，已核实新提交继承整理后的 `27c7a79`，没有恢复旧历史。后端 `develop` 整理后为 `854098c`；两个仓库的 Git 完整性检查通过，全部当前引用中均无测试身份或 `codex/` 合并说明。本次没有推送中央 Git 远程或操作业务服务。

完整备份及新旧提交映射保存在开发机 `/home/tsk/.local/share/lifekernel/backups/darpa-git-cleanup-20261015-JpQtOQ/`：`fullstack/original.git`、`backend/original.git` 保存原历史，两个子目录的 `commit-map.txt` 保存提交对应关系；`state.json` 保存原引用、工作树与分支更名记录，各 `worktree-*` 保存暂存条目及修改快照。本页此前的短提交号与分支名应按当时记录理解，当前定位可查询上述映射。其他未同步的独立副本仍持有旧历史，后续合并前需要先核对基线。[本人要求](conversation://codex/01a13e22-61de-7c20-93b6-b65b96d1c9de) [执行核对](command://ssh/fayu-dev-tsk/2026-10-15-git-history-normalization)

## 开发位置与工作树约定（2026-10-15）

汤少坤反馈 DARPA 开发经常误写本地副本，随后授权修改。DARPA 在 `fayu-dev-tsk`（用户 `tsk`）编辑、创建工作树、验证和提交；主工作区为 `/home/tsk/projects/darpa_fullstack`，后端是其下 `darpa_backend` 的独立 Git 仓库。本地副本仅供查阅，开发机不可达时报告阻塞；本人当前明确指定其他环境时按其指令执行。

新任务默认从目标仓库的 `develop` 创建 `dev/<任务名>` 分支。自行创建的工作树使用 `/home/tsk/projects/worktrees/darpa/<任务名>/darpa_fullstack`，后端工作树放在其中的 `darpa_backend`，分别由各自仓库创建。前后端需要共用 Skill、构建或测试入口时保留嵌套结构，当前任务已有工作树时复用。

本机 `/home/Shaokun.Tang/.codex/AGENTS.md` 和开发机 `/home/tsk/.codex/AGENTS.md` 保存通用开发规则及 DARPA 开发机规则入口；两台机器的 `config.toml` 均设置 `[desktop].git-branch-prefix = "dev/"`。开发机 fullstack 与后端的根 `AGENTS.md` 保存项目规则，提交分别为 `53108b6` 和 `75e0416`。配置解析、其余设置一致性、两份用户级规则一致性及文档提交门禁通过；后端两份主 Prompt 的原暂存修改保留。没有推送、部署或重启服务；跨任务遵循效果需从后续真实开发任务观察，不能据配置写入认定已消除误写。

规则变更的观察范围和恢复方式见[开发位置与分支命名改进项](../../improvements/items/development-location-and-branch-naming.json)。[本人授权](conversation://codex/01a13e13-0701-7523-84d9-051033eea512) [实施核对](command://ssh/fayu-dev-tsk/2026-10-15-development-location-policy)

## 上下文容量与压缩事件展示（2026-10-15）

汤少坤要求在 DARPA UI 展示当前对话记忆容量与自动整理事件，并明确面向完全不了解 Agent 的用户。本人选择参考截图中的小圆环和 hover 黑色浮层，要求实际用量为 0 或为空时隐藏，只在请求返回实际用量后展示；不保留 `model_id`，不标注“上次请求”。随后授权“开始改，要同步到开发机”。

本人进一步确定：去掉 `· 158.7K / 256K`，百分比按实际输入量除以 `256,000 × 90% = 230,400` 计算，最高显示 99%，分母不在前端展示。158,700 对应约 69%；达到或超过阈值也显示 99%。浮层继续使用“本次对话记忆”“已用 XX%”“内容较多时会自动整理”。[本人要求](conversation://lifekernel/2026-10-15-darpa-context-percentage)

实现使用 `agent_sessions_thread.context_usage` 保存可空 JSONB 快照，仅包含 `input_tokens` 和 `context_limit_tokens`。输入用量来自正常对话模型返回的 usage metadata，容量取本次实际调用模型配置的 `token_limit`，主助手与子助手分别保存。公开的 `ContextUsage` 增加后端计算的 `used_percentage`，不将派生百分比写入线程快照，已有会话读取时自动按当前阈值补算。现有 `GET /threads/{thread_id}/status` 返回该字段，每次正常模型请求完成后通过 SSE 更新；摘要生成不会覆盖容量。数据库写入检查当前回合与修订，拒绝迟到的旧请求。

整理过程使用 `context_compaction` Cell 保存 running、completed、failed、cancelled，刷新可恢复。摘要已经应用到图状态、后续模型调用开始时发布完成事件；取消、异常及子任务结束会终结未完成记录。公开投影器过滤摘要模型的内部文本。主、子助手共用运行入口，整理阈值为 230,400，近期消息保留预算为 25,600，总量还包含摘要与系统说明。百分比和整理使用同一个阈值常量；触发继续使用原有计数机制，UI 仅使用请求返回的实际输入用量。

前端圆环位于发送按钮旁，黑色浮层只展示百分比与自动整理说明。通用聊天、对标镜鉴和平行对话均接入；聊天历史用普通中文显示整理状态。最初的容量组件提交 `2001992` 已合入本地及开发机 `develop`，当时类型检查、改动文件 ESLint、26 项聊天回归和生产构建通过。

后端提交 `d2ccedb` 已合入本地及 `fayu-dev-tsk` 的 `develop`，基于同期调研改动合并提交 `3358511`。隔离版本通过 44 项治理检查与 414 项相关回归，5 项 external 从普通门禁排除；另行运行的真实 DeepSeek 模型验证通过，确认整理状态、实际用量与内部摘要过滤。门禁日志位于开发机 `/home/tsk/projects/context-usage-work/darpa_fullstack/darpa_backend/.test-impact/context-usage-gate.log`。开发机两份主 Prompt 的已暂存修改经同步前后比较保持一致。

同日汤少坤进一步要求“重启服务”。2026-10-15 13:39，开发机已构建前端、同步锁定依赖，将业务数据库从 `20261012_0049` 迁移至 `20261015_0050`，并通过 `service/run.sh` 启动前后端。运行版本为前端 `2001992`、后端 `d2ccedb`，开发机两份主 Prompt 的已暂存修改保留。容量字段与自动整理界面已启用；刷新页面后，完成正常模型请求取得实际用量才显示圆环。未推送中央 Git 远程。

本次同时完成已合入代码的 Taskiq 切换：暂停旧 API 和 beat 投递后，旧 Celery 的所有队列、unacked、active、reserved、scheduled 均为 0，再停止旧进程。新 API、业务 worker、维护 worker 和 scheduler 全部就绪，九个 Taskiq Stream 的长度、pending、lag 均为 0，数据库无待办；维护任务已由 scheduler 投递并执行。检查时保留 37 条历史失败任务记录及 1 份失败文档，最近失败时间均为 2026-10-14 01:28，早于本次重启。

前端7000登录页、后端7006文档与 OpenAPI、访问入口 `http://100.92.227.64:15016/login` 均返回200，运行中的 `ThreadStatusResponse` 已包含 `context_usage`，数据库字段确认为可空 JSONB。此次验证覆盖部署、进程、队列和 HTTP 入口，未新增正式业务文档或附件验收，也未执行浏览器交互验收。构建、排空、迁移、重启和只读检查记录保存在开发机 `service/.run/context-usage-*-20261015.*`。

同日按本人提问只读核查整理机制：每次模型调用前检查消息计数，达到配置容量的70%且存在可整理部分时，调用模型生成摘要，随后将当前图状态的旧消息替换为摘要与近期原文。近期原文以容量10%为保留预算，并调整工具调用与结果的边界；摘要和系统说明另占空间。计数使用 usage metadata 校准的估算，并可参考供应商匹配的上一条模型回复的 `total_tokens`；UI 使用正常请求的实际 `input_tokens`，两者不能作为同一触发刻度。摘要默认提取目标、重要结论与决策、文件或资源、后续步骤；公开聊天历史、附件和知识库不因此删除。

开发机实装 `langchain 1.4.0`、`langchain-core 1.6.3`。其 `SummarizationMiddleware` 默认 `trim_tokens_to_summarize=4000`，主、子助手均未覆盖此参数：送入摘要模型前，对待整理旧消息按 `strategy="last"` 裁剪至约4,000 token，再用所得摘要替换整个旧消息区间。该值限制摘要输入，不能解释为摘要输出长度。长会话中，更早的目标、约束和上一份摘要可能未参与总结就退出当前模型上下文；这是实读代码确认的缺口，尚未抽样判定具体业务会话丢失了哪些信息。本轮仅分析，未修改整理实现。

### 按整理阈值显示百分比（2026-10-15）

本轮在 `fayu-dev-tsk:/home/tsk/projects/worktrees/darpa/context-usage-percentage/darpa_fullstack` 及其独立后端工作树完成，分支均为 `dev/context-usage-percentage`。前端 `7eab1f8e`、后端 `3437ee03` 已合入开发机 `develop`；后端合并了同期异步智能体改动，主、子助手共用同一整理入口。主工作区原有两份主 Prompt 的暂存修改及 `evidence-research/.gitignore` 删除保持完整，未推送远程 Git。

最终后端通过 44 项治理检查与 529 项相关回归，5 项 external 排除，未追加真实模型验收。前端容量用例、TypeScript、改动文件 ESLint 与生产构建通过；聊天回归为 24 项通过、2 项切换会话测试失败。这两项在修改前的 `406ceda6` 也能复现，属于既有回归脚本问题，本轮未修改其行为。没有进行浏览器交互验收。

通过 `service/` 完成构建及前后端重启，API 与 Taskiq 就绪。数据库处于 `20261015_0051`；前端7000登录页、后端7006文档与 OpenAPI、访问入口 `http://100.92.227.64:15016/login` 均返回200。运行接口的 `ContextUsage.used_percentage` 上限确认为99。构建、迁移和重启日志位于主 fullstack 的 `service/.run/context-percentage-*-20261015.log`；最终门禁记录位于上述隔离后端的 `.test-impact/context-percentage-merge.log`。[实施与验证](command://ssh/fayu-dev-tsk/2026-10-15-context-percentage-validation)

### 整理策略对照研究（2026-10-15）

汤少坤要求调研 Pi、DSH、Claude Code、智谱 Z Code、Codex 的整理机制，明确“GLM”指智谱 Z Code；本人选择“256K + 90%”，并确定以整理阈值作为显示百分比的分母，最高显示 99%。

当日开发机实读：对标主助手使用的模型配置 `token_limit=1048576`、`max_tokens=384000`，前者进入模型 `profile.max_input_tokens`。调研时的70%整理点约为734,003 token；256,000×90%为230,400，会更早整理。256K是应用对话预算，模型容量元数据保持原义。本轮修改预算、阈值与百分比展示；摘要输入只覆盖末尾约4K的缺口、估算触发与实际输入用量的差别，仍需单独处理。

五家机制、固定源码版本、官方链接及参数计算保存在[上下文整理调研](../../research/darpa/context-compaction-harness-research-20261015.md)。报告中的显示方案已按本人最终决定更新。

## 通用调研与写作方向（2026-10-15）

在 `research 2.0.0` 合并后，汤少坤继续指出指引表述生硬，并给出“目标与产出”的改写示例：先明确用户实际意图，再整理为具体调研问题，将交付大致分为简单事实查证和较为全面的系统调研。简单查证查找并核实材料后直接回答；系统调研按意图划分多个方向，一般不超过 5 个，汇总为经过交叉检验的调研报告。后续维护应沿着这一顺序自然说明如何开展工作。[本人示例](conversation://lifekernel/2026-10-15-research-skill-expression)

同日后续，汤少坤反馈当前 `research/zh/SKILL.md` 对原有方法简化过多，要求参考 DATGS 的 `evidence-research`，以及写作流程中的深度调研和子智能体 Prompt。本人特别指出，曾出现调研产出的表述影响后续成稿的问题；调研阶段应避免反复使用“无法判断”“不能据此”等防御性表达，对确定性的要求应与实际用途相称。[本人反馈](conversation://lifekernel/2026-10-15-research-skill-depth-feedback)

后续方案讨论中，本人指定资料目录使用 `调研资料/<方向>/`，要求纳入每个方向产出的 `调研中间材料.md` 大纲，以及综合产物 `调研报告.md` 的大纲，随后授权开始编写，并明确将方法与标题中的“研究”统一改为“调研”，例如“调研问题与范围”。入口保留通用要求，方向调研和综合报告分别放入按职责读取的 reference；简单查证可直接回答，单方向按用途交付，多方向再进行跨方向综合。[本人要求](conversation://lifekernel/2026-10-15-research-skill-implementation)

2026-10-15 已在 `fayu-dev-tsk:/home/tsk/projects/worktrees/darpa/research-skill-depth/darpa_fullstack/darpa_backend` 的 `dev/research-skill-depth` 分支完成 `research 2.0.0`，主实现提交 `65bd5d12`，转述要求补充提交 `4bc2ad17`。入口、两份 reference、大纲及调研和综合角色指引已更新，方向产物为 `调研资料/<方向>/调研中间材料.md`。主实现通过 44 项治理与 397 项相关回归，增量通过 44 项治理与 21 项回归，最终运行副本、Prompt 加载和 wheel 资源检查通过。给定原文摘录的真实模型采样能生成中间材料、报告和文章，但仍将材料未覆盖的成果推成技术发展状态，内容质量尚未验收通过；本轮未验证端到端工具检索和多智能体协作。实现及评测记录见该工作树 `docs/experience/benchmarking-application.md`。[实施验证](command://ssh/fayu-dev-tsk/2026-10-15-research-skill-depth-validation)

随后按本人要求，与开发机 `develop` 的记忆百分比改动合并为 `52d0e50e`，主工作区 `/home/tsk/projects/darpa_fullstack/darpa_backend` 的 `develop` 已快进到该提交。合并版本通过 44 项治理检查与 463 项相关回归，5 项 external 排除、5 项警告；日志在上述任务工作树 `.test-impact/research-develop-merge/gate.log`。更新前后逐字比较暂存区、未暂存差异与状态列表，确认两份主 Prompt 的暂存修改和旧 `evidence-research/.gitignore` 的暂存删除完整保留。本次未推送中央远程仓库或重启服务，模型质量继续沿用前述未通过状态。[合并验证](command://ssh/fayu-dev-tsk/2026-10-15-research-skill-depth-merge)

汤少坤在比较 `deep research＋写作子智能体` 与主智能体完成全部工作的方案时，明确当前关注长期整体架构。随后指出 `evidence-research` 不够通用，希望重新设计为通用调研 Skill，并明确其产出、调整名称；询问 Deep Research 的含义及是否具有学术倾向。

本人随后明确采用主智能体负责编排、多个子智能体分别调研不同方向的组织方式，希望复制适配已有 `orchestrate-subagents`。调研方法论只需约定问题分解、材料分别存放、交叉校验和产出报告，具体查询、来源与执行方式交给智能体自主判断。写作智能体保持通用，通过加载不同 Skill 撰写不同类型的文章。

初次实现采用 `research`（调研分析）和 `orchestrate-subagents`（子智能体协作），当时默认在任务目录保存 `方向材料/<方向>/` 与 `调研报告.md`；这些具体名称和路径是 Jarvis 的实现选择。benchmarking 主角色组织应用调研者、通用综合角色和应用写作者，调研者与写作者加载现有领域 Skill。本人随后要求合并到 `develop` 并同步开发机。

2026-10-15 已将本地调研提交 `2e63341` 与开发机 Taskiq 提交 `0f0ae10` 合并为 `3358511`，本地和 `fayu-dev-tsk` 后端 `develop` 均已更新到该提交。本地工作区干净；开发机保留 benchmarking 和 test 两份主 Prompt 的已暂存修改。被新 Skill 替换的 `evidence-research` 只有未提交排版变化，原始三份修改已保存在开发机 Git stash `5c1083d` 和 `.test-impact/research-sync-sDa6Gk/` 的备份 patch，可恢复。此次没有重启服务、切换 Taskiq 或推送中央 Git 远程仓库。

含开发机两份 Prompt 修改的最终运行内容通过 44 项治理检查和 433 项相关测试，排除 4 项 external，5 项既有弃用警告；同步后代码与测试文件差异和验证副本完全一致。日志为开发机 `.test-impact/research-sync-sDa6Gk/sync-gate.log`，本地副本为后端 `.test-impact/research-sync-gate.log`。实现与验证范围见后端 `docs/experience/benchmarking-application.md` 的同日合并验证与协作章节。此前真实模型首轮发生无内容超时，未执行子任务或生成报告，本次未重复调用，调研与写作效果仍未验证通过。

## 科技项目发现与对标分析 Skill（2026-10-15）

汤少坤此前授权按研究方法与交付要求分别组织 Skill：保留调研答复，区分用于系统了解情况的调研报告和支持明确判断的专题分析报告。具体交付方法由 Skill 承担，主 Prompt 保留稳定角色责任。该阶段尚未启用多智能体，之后确认的组织方式见上方通用调研与写作章节。

本轮后端实现提交为 `bb100eb`，Skill `2.1.0`。新增两份报告 reference，完善机制、条件变化与证据判断；Harness 统一注入 Skill 读取语义，文件工具说明读取路径和成果交付位置。开发机隔离版本通过 44 项治理检查与 412 项相关测试，4 项 external 排除；正式 `read` 成功读取入口及四份 reference。两次真实模型调用均在第一轮未返回内容时超时，未执行三种交付场景，效果验证仍未完成；运行预检确认已装配 `ask_user_question`。未推送、部署或重启，具体证据见后端 `docs/experience/benchmarking-application.md` 同日交付章节。

本人另提出前端引用展示需求：引用某项知识时，希望能显示可点击卡片，点击后以小窗口查看，并考虑关联到项目或公告。卡片、窗口及实体映射的具体形式尚未确定；本人认为现有引用似乎还不能让智能体有效引用，原因与实际链路待核实。本轮明确只记录，不实施前端或引用协议改造。

汤少坤认为 `benchmarking` 和“对标镜鉴”作为 Skill 名称难以看出用途，确认先修改为 `technology-project-analysis`，本轮暂不引入 `evidence-research`。中文名称为“科技项目发现与对标分析”；入口维护共同证据方法，项目发现与比较分析放入 `reference/` 按需读取，可随研究进展组合使用。应用与助手仍为 `benchmarking`、`benchmarking/default`。具体职责见[职责设计](../../research/darpa/benchmarking-instruction-responsibilities-20261014.md)，实现与验证以对应后端 `docs/experience/benchmarking-application.md` 为准。

本地后端已提交 `07b83fd`，Skill 版本 `2.0.0`，未推送、部署或重启。开发机隔离工作区通过 44 项治理检查与 338 项相关测试。真实模型两轮均完成但没有读取 Skill，仍存在指标含义和成熟度判断问题；本次只确认资源装配和运行副本，尚未证明新方法改善回答。通用 Skill 读取语义和实际调用效果仍待单独处理。

同日针对研究深度开展定向调研，形成[方法、相似系统与采用建议](../../research/darpa/benchmarking-research-depth-20261015.md)。报告结合 DARPA Heilmeier、NASA 决策分析、GAO 技术成熟度评估及 STORM、Co-STORM、PaperQA2 等研究，建议沿现有 reference 加强瓶颈与技术机制、条件性取舍、证据更新和研究停止条件，并将事实支持、分析深度与表达质量分别评测。这些是 Jarvis 的研究建议，尚未由本人逐项确认，也未据此修改应用或接入 `evidence-research`。

## Agent 提问与回答布局（2026-10-14）

汤少坤通过界面截图说明，希望 DARPA Agent 对话采用左侧追加问题、右侧显示已选回答的布局。左侧问题应呈现为模型的普通消息，右侧回答气泡中每项答案上方以灰色显示对应题目；本人已授权合并部署。

验收时本人要求单选后自动进入下一题，支持第一题手写、第二题选择选项，清楚区分提交回答与发送普通消息，并避免把选项文字复制进输入框。同日随后明确，“其他”使用原来的题内样式，自行填写的输入框不要放在最底部。

当前交互在题目选项下方提供“告诉 Agent 其他意见”，点击后在题目卡片内展开输入框，提问期间不再显示独立的底部聊天输入框。按题独立保存选项、手写内容和输入区域的展开状态，前后切换或收起后内容保留。单选选中后自动进入下一题，最后一题等待明确提交；多选与手写回答通过“下一题”继续。选项文字不进入输入框，同一题可同时选择选项和补充说明。问题卡片显示“已回答 n / m”“上一题”“下一题”和“提交回答”，全部题目回答后才允许提交；输入框内 Enter 换行，整组答案通过“提交回答”发送。提交期间禁用编辑和重复提交，失败保留内容。历史问答保持可见，其他处理过程可以折叠。

本轮复用既有回答接口、Textarea 和 useClarification，单选的“选项加补充”使用已有自由回答字段保存完整文字，后端无需修改。七项提问交互测试、TypeScript 与改动文件 ESLint 已通过，覆盖单选自动前进、按题混合回答、返回修改、多选补充、提交失败保留和防止重复提交。

同日本人通过截图指出两个“其他”及选项灰底的间距、缩进和形状问题。代码核查确认，“其他（我来说明）”来自模型提交的普通选项，服务端另加固定“其他”，前端将固定项显示为“告诉 Agent 其他意见”；当前校验只排除完整标签“其他”或“other”，会接受附带括号的标签。本轮保留模型原始选项，统一普通选项与手写入口的宽度、12px 圆角、12px 水平内边距和8px 垂直内边距，图标均为24px，选项之间留6px 间隔；悬停采用较浅背景，选中状态保持完整背景色。

2026-10-14 23:04，本地 `projects/fayu/benchmarking-work/darpa_fullstack` 与开发机 `/home/tsk/projects/darpa_fullstack` 的前端 `develop` 已统一到 `8c97ee5`。本轮样式修改通过 TypeScript 与文件 ESLint；开发机原目录通过 `service/frontend-build.sh` 生产构建，再由 `service/frontend-start.sh` 启动。前端7000登录页、后端7006文档及访问入口 `http://100.92.227.64:15016/login` 均返回200，后端进程正常；检查时后端仓库为 `084c2b9`，本轮只更新前端，没有修改或重启后端，也未推送远程Git。构建日志为 `service/.run/clarification-spacing-build.log`；尚未进行浏览器交互验收。

## DeepSeek 思考内容与展示（2026-10-14）

汤少坤报告 DeepSeek 在 LangChain 中出现 400，要求比较 `langchain-deepseek` 与所提供文章的自定义修复，并适配 DARPA Agent 展示层。代码核查发现，原公开投影只读取正文；既有回传只覆盖工具调用消息，没有覆盖带工具请求中的全部历史助手消息。

Jarvis 选择 `langchain-deepseek 1.1.1`，由库处理流式、非流式响应和 DeepSeek 消息格式，补充一个只负责回传全部助手 `reasoning_content` 的客户端子类。隔离实验确认单独使用该版本仍会丢失请求中的思考字段。公开消息增加独立思考字段与增量类型，复用现有 JSON payload、事件流和前端折叠组件；复制、下载使用正文，旧记录缺少字段时按空值读取。没有数据库迁移，也无法补回历史上已经丢失的思考文本。实现说明在后端 `docs/experience/deepseek-thinking.md`。

工作区为本地 `projects/fayu/deepseek-work/darpa_fullstack` 和开发机 `/home/tsk/projects/darpa-deepseek-work/darpa_fullstack`，前后端均使用 `codex/deepseek-thinking`。后端适配提交为 `f9c5a59`；前端本地提交为 `be3dc64`，开发机同内容提交为 `98d5428`。

真实 DeepSeek 的流式、非流式两轮工具调用和 checkpoint 恢复通过，token 用量保留；真实 PostgreSQL／Redis 的思考保存与回读通过。后端适配提交检查为 44 项治理测试通过、1397 项业务测试通过、1 项跳过、32 项 external 测试排除；上述 DeepSeek 真实协议测试已单独执行。前端 15 项检查、TypeScript、改动文件 ESLint 和生产构建通过，未做浏览器交互验收。

工作分支通过 `f2291db` 纳入工具目录与 Taskiq 更新后，完整提交检查为 44 项治理测试通过、1406 项业务测试通过、1 项跳过、32 项 external 测试排除。日志保存在开发机后端工作区 `.test-impact/deepseek-merge-commit.log`。

汤少坤随后明确要求前后端合入 `develop`、将对标镜鉴切换为思考模型并重启。`benchmarking/default` 当前使用 `deepseek/deepseek-v4-pro-thinking`。checkpoint 快照和增量写入完整保留 `additional_kwargs.reasoning_content` 字符串，包括超过默认 1 MiB 外置阈值的思考；普通附加大文本继续使用外置存储。新增真实 PostgreSQL 测试先复现字段变成引用对象，再验证修复后的完整文本恢复。最终增量门禁通过 44 项治理测试、324 项业务测试，排除 4 项 external。另用真实 DeepSeek API 验证旧普通模型答复可继续进入 thinking 工具调用，结果与思考字段均正确。

2026-10-14 21:05 左右，本地 `projects/fayu/benchmarking-work/darpa_fullstack` 和开发机 `/home/tsk/projects/darpa_fullstack` 的前后端 `develop` 已同步：前端 `d18676a`，后端 `1894d47`。开发机执行锁定依赖同步、`service/frontend-build.sh` 生产构建及 `service/run.sh` 重启完成。7000 前端登录页、7006 后端文档与 OpenAPI 均返回 200，运行 API 的消息 Schema 已含 `reasoning_content`；未执行浏览器交互验收。工作区干净，没有推送远程 Git，也没有执行正式业务数据库迁移。后端提交检查日志为隔离后端 `.test-impact/benchmark-thinking-commit.log`，发布日志为默认 fullstack 的 `service/.run/deepseek-frontend-build.log` 和 `service/.run/deepseek-restart.log`。

同日，汤少坤明确要求前端以一个参数控制思考过程显示，暂时固定为不显示，不增加控制按钮，并要求隐藏时丢弃前端的思考内容。`useAgentChat` 的 `showReasoning` 默认设为 `false`，同一个值传入 API 接收层和 `MessageList`。历史消息逐页去除 `reasoning_content` 后再汇总，SSE 完整消息去除该字段，纯思考增量不调用消息回调，不进入 React 状态更新；SSE 游标仍正常推进。正文、工具记录、结束状态与处理中提示继续更新；参数设为 `true` 可恢复思考接收和展示。后端思考保存与模型请求回传继续保留。

前端提交 `5833c13` 已同步到本地和开发机 `develop`，17 项 Agent 测试、TypeScript、改动文件 ESLint 与生产构建通过。开发机通过 `service/frontend-start.sh` 启动前端后，7000 登录页和7006 后端文档均返回200，既有后端进程正常；此次仅重启前端，检查时后端仓库 HEAD 为 `d584d30`。构建日志为 `service/.run/reasoning-filter-build.log`。

## 构建与启动固定入口（2026-10-14）

汤少坤明确日常“构建前端，然后启动前后端”应复用已封装的 `service/` 操作，并指出 DARPA 仓库缺少稳定指引入口。当前 fullstack 根 `AGENTS.md` 指向 `service/README.md`，后端根 `AGENTS.md` 也引用同一说明；脚本和 README 纳入 Git，`service/.run/` 日志、PID 与锁继续忽略。日常操作在开发机 `/home/tsk/projects/darpa_fullstack` 执行 `./service/frontend-build.sh && ./service/run.sh`，具体行为以仓库说明为准：构建前停止所管理的正式前端，构建成功后重启后端并启动前端；端口读取既有配置，缺省为前端7000、后端7006。单独重启后端使用 `./service/backend-start.sh`。

本次已完成前端生产构建与服务启动。开发机前端 `/login`、后端 `/docs` 和 `/openapi.json` 均返回200；公开项目接口直接读取和经前端代理读取均返回200，后端 supervisor 报告就绪。构建保留 Next.js 多 lockfile 的 workspace root 提示，没有构建失败。后端提交门禁同步锁定依赖后再次通过 service 重启后端。此记录证明进程与上述 HTTP 入口可用，不代表全部业务验收；本机直连开发机7000端口超时，未验证外部网络可达。

指引与脚本提交为 fullstack `f9f85b0`、后端 `6c847ef`，本地和开发机均使用 `develop`。前端业务代码为 `7ac3430`，后端业务代码为已含工具重构与 Taskiq 合并的 `c74a9f1`；未推送或执行数据库迁移。

## Benchmarking 本体方向（2026-10-14）

汤少坤准备开发 `benchmarking`，要求用本体工程指导开发前的信息梳理，并认可讨论中的概念模型作为后续分析起点。用途为：围绕用户的决策目标，在明确条件下，依据证据比较相关对象，形成差距判断和可借鉴经验。核心概念包括对标任务、对标对象、比较维度、带条件的陈述、可定位的证据，以及比较结论与建议。

已认可的语义边界：标杆是对象在某次任务和维度中的角色；项目、技术路线、系统及子系统须区分比较粒度；目标、要求与实测结果属于不同性质的陈述，可在同一项目中并存。指标须结合单位、基线、负载、环境、阶段和时间理解，证据支持具体陈述；未知、未找到与不存在不能混同。没有己方材料时，仍可发现候选、分析路线及提出比较维度，不强制补造己方对象或指标。

该认可不等于已确定数据库、知识图谱或新增实体实现。应用应按当前问题所缺的信息选择检索、澄清和分析动作，普通问答只展开必要部分。下述核查已用一个候选场景验证现有能力和部分语义边界，未覆盖全部业务场景；基本版方案见后续章节。

## Benchmarking 能力核查（2026-10-14）

按本人“开始”的指令，Jarvis 只读核对开发机源码、正式知识库和现有 Agent 工具，完成[能力映射与真实材料走查](../../research/darpa/benchmarking-eval/capability-audit-20261014.md)。正式库当时有 13,922 份未删除文档，13,921 份解析完成；5 次真实搜索和 3 次文档读取成功，搜索未报告降级。围绕模糊的边缘 AI 节能需求，手工组织工具调用，找到存内计算、传感器端处理和数据表示／网络结构三类方向，并核对目标与成果、文档归属与陈述主体、指标条件等区别。这不是完整 Agent 自主评测，也未建立成绩基线。

当前主要缺口是 Agent 侧项目身份与关联材料入口、搜索命中到完整原文的定位、知识库证据接入聊天引用，以及应用注册和服务端固定知识库配置。OPTIMA 直接项目过滤只取得项目介绍，沿已有公告关系才能检索 FAQ 等附件；底层关系与管理侧材料目录可以复用，但接入 Agent 时须保留现有授权边界。当前证据支持将本体判断写入专属 Skill，尚不支持为此新增本体数据库或知识图谱。

历史测试库当时未删除文档为 0，既有评测文档 ID 须在执行前重新对应正式材料。普通用户权限和联网默认状态仍未确定；本轮未修改远端应用代码、配置、业务数据或服务状态。

## Benchmarking 基本版方向（2026-10-14）

汤少坤明确可以先开发基本版本，把框架建立后逐步优化，并要求先盘点具体修改模块，判断应新增工具还是完善现有工具。Jarvis 已形成[基本版模块与工具方案](../../research/darpa/benchmarking-mvp-plan-20261014.md)，建议新增材料目录工具、完善搜索与原文阅读两个工具，配合专属应用、服务端固定知识库范围、一个对标 Skill 及现有聊天页面。原文追溯先复用知识库详情页和 Markdown 来源链接；统一引用编号另行完善。以上为方案建议，具体审阅状态以文档为准，应用尚未实现。

同日，汤少坤建议根据 `benchmarking/default` 中类似 `benchmarking` 的应用前缀选择对应策略，并要求先看三个工具现有输入、输出的具体结构字段及含义，再分析新增的必要性。Jarvis 据此修订应用策略方案，并保存[现有工具字段说明](../../research/darpa/benchmarking-tool-interfaces-20261014.md)。当时只有搜索与文档阅读是已注册 Agent 工具；材料目录已有管理端 API，拟新增的是带 Thread 授权范围的 Agent 入口。应用负责默认值与固定约束、Sessions 通用调用策略等细节属于当前设计建议，尚未实现，不视为本人已批准全部细节。

本人随后明确要求给 chat 应用改名，提出 test/default 并允许 Jarvis 选择具体名称；persona 主助手改为 persona/default；知识库搜索删除单条 query 参数、统一使用 queries。Jarvis 选择 test／test/default 表达当前测试应用定位。本人同时询问检索阈值、版本／哈希、片段类型、证据清单、定位 ID、降级、短标识和重复标记的用途，并要求参照 WeKnora 与行业实现。已保存[源码参照与接口修订](../../research/darpa/benchmarking-retrieval-design-20261014.md)，其中字段删留是 Jarvis 的设计建议，尚未视为本人全部批准；当前尚未更名远端应用、修改工具或迁移会话。

本人继续明确倾向模型只接收一种标识：短标识由系统映射，或直接不用短标识；并询问 benchmarking 固定 KB、搜索返回项目／公告 ID 后是否还需独立工具，以及能否从项目、公告、文档双向查询关联资料。本人提出对象需要 title、summary，并讨论 group 和项目—公告结构；明确关联工具叫 list_related，无需应用前缀。同日进一步澄清，group 指 search_knowledge 的返回是否需要分组。随后认可按文档聚合命中片段、项目和公告各返回一次标题摘要并用关联字段连接的方案；先取最终命中再分组，limit 继续统计命中项。Jarvis 已设计的 list_related 分组属于助手建议，不能归为本人指定的分组要求。

本人同时询问 read_document 的 offset、limit、content_offset 含义，建议参考 read 并要求查看源码；随后明确不限定行数，讨论 chunk 顺序、父子关系、分块大小限制和已保存的解析全文。本人进一步明确新设计不打算允许编辑 chunk。Jarvis 据此建议搜索使用 chunk，阅读解析全文并按行定位；这属于助手建议，阅读契约和不允许编辑的实际边界尚未定稿，现有运行代码仍支持编辑。源码依据和后续阅读方案统一见[代码设计 §5.2](../../research/darpa/benchmarking-code-design-20261014.md#52-read_document)。

随后本人认可父块自动替换、命中位置预览与关键结论读原文的规则说明，确认 read_document 读取 parsed.md，并要求设计参数、考虑将通用 read 的 offset 同步更名为 line_offset。最新“ok,可以开始改了”授权实施：两个读取入口统一使用 line_offset=0、line_limit=2000（上限5000），按完整行输出并提供 next_line_offset；chunk 正文不可编辑，启停影响召回，文档全文保留原文。

同日，汤少坤回复“ok”，要求开始设计具体代码结构，明确文件、目录、类、方法与接口细节。Jarvis 据此形成[代码结构与接口设计](../../research/darpa/benchmarking-code-design-20261014.md)，覆盖 Application 配置处理、Sessions 创建与更新、三个工具及知识库仓储、主助手资源、前端来源导航和实现验证；审阅状态以文档为准。此次认可用于推进详细设计，新增的方法及具体实现选择仍为助手设计；尚未修改远端运行代码或完成旧会话迁移。

2026-10-14，Jarvis 以只读事务核查正式 KB 的可读集合（completed、enabled、未删除）：825 份 program_page、4,712 份 notice_page、8,384 份 notice_attachment，共 13,921 份文档全部有启用且未删除的 summary chunk，以及 completed 的中文摘要。该快照支持复用现有摘要，不保证后来新增或重新处理的材料始终具备摘要；本轮未触发摘要生成或修改数据。

### 已授权实现与验证现场（2026-10-14）

基本代码已写入独立分支 `codex/benchmarking-mvp`：本地源码位于 `projects/fayu/benchmarking-work/darpa_fullstack` 及其独立后端仓库 `darpa_backend`。后端主提交 `c5c8a1d` 在开发机隔离 worktree 通过治理 44 项、业务 1390 项，另有3项跳过、30项排除；模式错误处理提交 `dc04f2f` 的增量门禁通过治理44项、业务322项，另有2项排除。前端 `a858b92` 通过12项会话／链接测试、TypeScript、改动文件 ESLint 与生产构建；后续 `7ac3430` 修正历史导航移除来源参数后的详情状态，通过 TypeScript 和单文件 ESLint，未重复构建或运行浏览器交互验收。运行说明见源码 `darpa_backend/docs/experience/benchmarking-application.md`，最终接口与验证边界见[代码设计](../../research/darpa/benchmarking-code-design-20261014.md)。

实现包含 `test/default`、`persona/default`、`benchmarking/default`，以及 `search_knowledge`、`read_document`、`list_related`。固定知识库配置只为新会话注入；更新和继续使用保存范围。搜索按文档分组、返回已有标题摘要和关联ID，正文命中给出原文行范围；检索前应用 Thread 文档范围，最终校验完整 evidence 后再隐藏内部字段。

v4 评测采用已有 `deepseek/deepseek-v4-pro-thinking`，在独立依赖与四份官方英文摘录上完成同会话两轮问答，97.36／71.60秒。Skill、全文读取和13个来源地址正确；仍将交付要求推断成实际成熟度、扩大“聚焦推理”的含义并加入缺少依据的机制，分析质量未通过。本轮停止继续修改 Prompt 和采样；该结果不证明全库召回、向量效果、非空关联关系或浏览器导航。模式错误工具消息通过真实集成测试，模型这次没有触发该错误后的修正路径。当时按本人要求切换到普通 Pro；当前模型选择与部署状态见本页「DeepSeek 思考内容与展示」。协议修复和模型切换不代表上述分析质量问题已经通过验收。

本次没有推送、重启或部署，没有对正式数据库执行迁移。配套 SQL 只描述新记录默认助手变更；旧 Thread、checkpoint 和在途工具调用的存量迁移仍须发布前检查。代码验证不代表完整模型效果或业务验收通过。

随后本人要求“合并到当前分支，并改名为 develop”。已将开发机 `/home/tsk/projects/darpa_fullstack` 的当前分支快进至 `7ac3430`、独立后端 `darpa_backend` 的当前分支快进至 `ea4a2bc`，两者均改名为 `develop`；LifeKernel 下本任务的前后端本地克隆也改为 `develop`，提交一致且工作区干净。原分支分别为 `user/tangshaokun/20260918_opt_agent_chat_interactions` 和 `user/tangshaokun/20260918_feat_knowledge_rag_agent`。合并没有冲突或新增代码，保持已验证版本，没有重复业务测试；未推送远端仓库、重启服务或执行正式数据库迁移。

### 工具按名称组织（2026-10-14）

汤少坤要求工具独立为 tools 模块，每个工具一个文件且文件名与工具名一致，Harness 内置工具采用相同规则。应用工具位于 `applications/benchmarking/tools/`：`search_knowledge.py`、`read_document.py`、`list_related.py`，单库校验共用 `context.py`。30 个内置工具位于 `harness/tools/<工具名>.py`，共享辅助逻辑按职责保留；`__init__.py` 显式列出模块并延迟注册。当前模型选择见本页「DeepSeek 思考内容与展示」。

后端实现提交 `a584280` 在开发机隔离 worktree 通过 44 项治理检查与 392 项业务测试，另有 2 项 external 排除；33 个工具的名称、参数 Schema、描述与注册属性同重构前一致，独立审阅未发现行为差异。测试覆盖应用装配、会话、公开投影、工作区文件、知识库搜索阅读和搜索计费等消费者。本轮没有新增真实模型质量采样。本地与开发机后端 `develop` 均已快进至验证记录提交 `57da8fa`，工作区干净；前端保持 `7ac3430`。没有推送、重启服务或迁移正式数据。

### Skill 与知识库上下文的分工（2026-10-14）

汤少坤要求开始实现应用上下文与 Skill 解耦：工具能力、数据关系及跨工具查询方法由应用构造并注入，Skill 负责比较对象、条件、证据判断和结论组织。本人提出统一的上下文构造策略接口，由应用显式提供实现，公共工厂只依赖接口。benchmarking 按当前固定单库设计，不需要库名称、描述、选库说明或库短标识，多库需求出现后再讨论。

本人进一步纠正上下文的表述顺序：先说明系统提供知识库、以文档为基本单位及文档之间的归属关系，再告诉模型可以用哪些工具进行什么查询。实现中的关系通过文档归属项目或公告、项目与公告关联来表达。

当日后续本人明确：`prompts/zh/knowledge.md` 可以直接写知识库名称，XML 只保留最外层 `darpa_knowledge_base`；三个查询工具为确定存在的能力，因此不需要 Jinja 条件渲染。名称采用已确认的“DARPA 项目与公告知识库”。该要求更新了本节较早关于不提供名称及按工具选择正文的设计。

本人随后确认该正文只说明知识库名称、三个工具各自的一句话用途，以及文档、项目和公告的关系与资料分布，并要求按此修改。正文不再展开工具参数、返回结构、分页、行偏移、查询覆盖或降级说明；本轮仅精简正文，不同时改写工具定义。

本地后端 `develop` 已提交 `186851e`：正文改为单层标记与静态文本，构造器直接读取资源，保留现有资源路径校验。开发机独立工作区通过 44 项治理检查、338 项相关测试，另有 4 项 external 排除；未新增真实模型评测，未部署或重启。实现与验证见后端 `docs/experience/benchmarking-application.md`，本地日志为 `.test-impact/knowledge-static-gate.log`。

本人随后要求 `ContextBuilder` 使用 `ABC` 抽象基类，由各应用显式继承并实现异步 `build`。benchmarking 的实现只声明使用到的 `context`，通过 `**_` 接收其余关键字参数；通用接口继续声明当前角色与实际工具，供 test、persona 等实现使用。

实现基于后端 `1894d47`，位于独立分支 `codex/benchmarking-context`：本地目录为 `projects/fayu/benchmarking-context-work/darpa_fullstack/darpa_backend`；开发机隔离目录为 `/home/tsk/projects/darpa_fullstack/darpa_backend/.test-impact/worktrees/benchmarking-context`。`AgentApplication` 必填异步 `ContextBuilder`、可选单个 `skills_dir`；bootstrap 将策略传给 Orchestrator、AssistantManager 与 ModelContextFactory。策略接收当前角色、运行上下文及实际工具，返回有序文本片段；Harness 维护授权与时间、附件、工具 Schema、Skill 清单等通用装配。

`benchmarking` 的数据关系和三个查询动作说明位于应用 `context.py` 与 `prompts/zh/knowledge.md`；专属 Skill 迁至 `applications/benchmarking/skills/benchmarking/`，版本 `1.0.2`，运行路径保持 `/mnt/skills/对标镜鉴/SKILL.md`。`test` 与 `persona` 共用应用侧知识库目录构造，通用工具继续使用原有短标识；人物资料仅注入 `persona/default` 主角色。benchmarking 不登记知识库短标识，关闭 Skill 时查询说明仍可独立装配。

实现提交 `5d89cd8` 通过提交门禁：44 项治理检查、412 项相关测试，另有 4 项 external 排除；安装包已验证应用注册、模板与 Skill 加载。真实 DeepSeek thinking 在四份已核实英文摘录和隔离依赖上完成两轮对话，84.53／46.63 秒，Skill 读取、搜索、四份原文读取和关系查询均可执行。答案质量仍未通过：把最低仿真交付要求推断为实际成熟度，把未定图像负载视为 8-bit，并改写联合指标及补充无出处的机制。关联结果为空、仅启用关键词索引，不能据此验收非空关系展开、向量检索或全库效果。详细记录保存在该后端 `.test-impact/benchmarking-context-eval.json`、`benchmarking-context-eval.prompt.json` 与 `benchmarking-context-review.md`。

文档表述修订提交 `6ce9326` 通过 44 项治理检查和 59 项相关测试；真实模型两轮完成，99.22／78.82 秒，搜索、阅读及空关联查询可用。模型仍扩大摘录结论、由最低交付要求推断成熟度，并改写来源路径；这次只确认装配与查询运行正常，没有证明分析质量提升。新记录为该后端 `.test-impact/benchmarking-context-documents-eval.json`、对应 `.prompt.json` 和 `benchmarking-context-documents-review.md`。

汤少坤随后要求完成后合入 `develop`。合并版本在 `codex/benchmarking-context-merge` 组合本地 `154c76c` 的主助手定位与表达、开发机 `d584d30` 的任务取消与超时修复及 `24907be` 的应用上下文与 Skill；主 Prompt 保持最新版本。

合并提交 `529fbb0` 通过 44 项治理检查和 412 项相关测试，另有 4 项 external 排除。本地与开发机后端 `develop` 均已快进至验证记录提交 `084c2b9`。本地工作区干净；开发机原有测试助手 Prompt 的未提交修改保持原样。本次未推送、重启服务或修改业务数据。

合并版本的真实模型两轮完成，72.71／52.13 秒；首轮搜索 5 次、读取三份正文并查询四份文档的关联，第二轮沿用历史。Skill 已正确挂载，但模型本次没有读取；两轮没有来源链接，仍出现无依据的模拟计算机制、成熟度排名及用户负载假设。运行可用，答案质量未通过，记录为该后端 `.test-impact/benchmarking-context-merge-eval.json`、对应 `.prompt.json` 和 `benchmarking-context-merge-review.md`。非空关系和全库效果仍未验收。

对标镜鉴对话页按汤少坤要求统一使用 `/simulator/blueteam/benchmarking`；页面文件位于 `frontend/app/(demo)/simulator/blueteam/benchmarking/page.tsx`，模拟器首页和蓝队首页的导航使用相同路径。

## Benchmarking 评测准备（2026-10-14）

汤少坤要求为未来的 `benchmarking` 应用构建 benchmark 和测试集，并明确优先评估端到端对标能力：找资料、比较差距、形成结论。Jarvis 已在 LifeKernel 保存[评测草案与18道开发种子题](../../research/darpa/benchmarking-eval/README.md)，使用四个项目的五份历史资料，部分己方指标明确标为评测设定。题集覆盖项目发现、条件比较、目标与成果区分、信息缺失、多轮纠正和完整报告；包含来源定位、必需判断、严重错误和执行判分方法。

同日，汤少坤质疑场景是否为测试而测试，并明确主要难度包括用户不知道对标项目、不了解具体情况，甚至描述模糊，要求题目不能过于简单。评测草案据此将18题定位为辅助局部能力检查，新增[6个模糊需求主场景候选](../../research/darpa/benchmarking-eval/discovery-scenarios.json)。新场景须由Agent理解需求、按需澄清、发现与区分候选、核对证据并形成判断；不预先限定唯一正确项目。这6个场景仍是助手编写的候选，尚待真实业务验证与参考证据标注。

汤少坤随后认可该query风格，并要求继续考虑答案、数据结构、数据扩充、运行、结果验证、判分和前端管理。本人明确：评测只针对当前 `benchmarking`；知识库、Chat及各正式业务模块联动同一套评测管理，暂不测试页面操作，也不扩展为其他应用的评测。已保存[专项技术设计](../../research/darpa/benchmarking-eval/system-design.md)及[S01 结构示例](../../research/darpa/benchmarking-eval/case-format.example.json)。设计以参考证据包容纳合理替代候选，分开公开问题、用户可披露事实与私有判分依据；样本、题集、运行和审阅均保留版本。技术设计的审阅状态以文档为准；用户认可题目风格不等于验收参考答案或批准全部实现细节。

同日本人进一步提出：使用Codex Skill操作这套评测，制作便于Codex与DARPA系统交流的工具，包括发起会话、回复模型提问等动作。专项设计据此改为Codex主持、工具执行动作、系统运行benchmarking并保存记录；前端继续管理同一套数据。薄CLI、具体工具契约及执行/评审上下文分离是当前技术方案，尚未创建或安装Skill、实现工具，也未改变远端系统。

本人随后要求先完成一个小而关键的成果：S01答案评审样板；说明另一Agent正在开发业务Agent使用的查询工具，本工作流先复用现有能力，不接管工具开发。Jarvis已完成[S01评审包](../../research/darpa/benchmarking-eval/s01/review-pack.md)、10份助手编写的练习回答及[两轮试判报告](../../research/darpa/benchmarking-eval/s01/trial-report.md)。首轮两个独立上下文在8份回答的总判上全部一致，分项31/32一致；修订事实归属等规则并补证后，7份复核回答的总判及28个分项一致。原评审保留各自首轮上下文复核，属于回归复核。未收录的3DSoC候选补充官方依据后由待核查转通过；虚构用户条件、只介绍不支持选择、目标当成果等边界均保留实例。结果只支持该评审样板的初步可用性，不代表真实用户场景、业务人工验收、跨模型可靠性或应用成绩；下一步需用真实完整会话试评。

首版草案编写时只读核对开发机的应用说明，`benchmarking` 尚未注册；该状态是当日早期快照，后续实现与运行见本页其他记录。此批 gold 为助手草案，未经过独立业务审阅；当时未运行模型、建立成绩基线或完成封存测试集。正式盲测须另选项目及文档家族，与公开开发题隔离。

当日晚间，汤少坤明确要求评测内容组织风格，并反馈刚使用的三段benchmarking对话标题跳脱、不专业、不正式。Jarvis只读审阅三段真实会话的四份主要答复，其中一份来自本人要求“用项目名+描述来回复 这样有点乱”后的改写。已保存[原句分析与改写方向](../../research/darpa/benchmarking-eval/presentation-review-20261014.md)、公开答复开发样本和表达评审草案：分别检查标题语气、组织是否响应用户要求、信息层次与重复、证据边界及引用呈现。当前标签为Jarvis作者试评，未经过独立校准，也未全面复核技术事实。用户要求适用于本benchmarking的专业表达，不推广为所有聊天的固定模板。本轮没有修改运行中的应用Prompt或Skill。

### 主 Prompt 角色与表达调整（2026-10-14）

汤少坤要求删除主 Prompt 中强制读取 Skill、指定澄清工具、引用格式与行号、交付路径等操作说明，希望提高角色定位，并授权开始修改。本地主 Prompt 已采用“面向国家战略科技布局的高级分析师”，按具体技术、项目对标或战略问题选择分析尺度；保留证据边界与必要澄清，要求正式克制的标题、项目名加描述、减少重复及服从用户最新格式要求。

后端本地 `develop` 提交 `154c76c` 修改主 Prompt、Changelog 和应用经验记录，正式渲染及提交门禁通过（44 项治理、23 项相关测试）。同会话两轮固定资料表达探针耗时 40.98／10.51 秒，标题正式、未过度拔高，第二轮按要求改成项目名加描述；首轮仍重复概括、作依据不足的相关度比较，两轮均缺少来源链接，并把章节标记混入项目名称。探针无工具或 Sessions，输入已提示事实限制，无旧 Prompt 同条件对照，不构成端到端或回复质量验收。详见后端 `docs/experience/benchmarking-application.md`；本轮未部署、重启或修改正式会话，Skill 与模型配置未改。

本人随后要求统筹主 Prompt、对标镜鉴 Skill 和应用注入上下文的职责，说明上下文功能由另一 Agent 实现。Jarvis 已形成[职责设计](../../research/darpa/benchmarking-instruction-responsibilities-20261014.md)：主 Prompt 维护业务责任与答复要求，Skill 维护研究方法，应用上下文维护资料关系、跨工具查询及资料链接约定，Harness 维护通用环境和 Skill 使用机制。文档逐项说明现有内容的保留、转移与验证要求；这是助手提出的职责方案，尚未据此统一修改运行内容，也未接管另一条工作线。

## Agent 模块开发说明（2026-10-14）

汤少坤决定为 DARPA 的 Harness 和 Applications 增加 AGENTS.md，说明两者的运作关系及每个 Application 的具体使用场景，帮助 coding agent 理解模块用途。

开发机后端已维护 `app/modules/agent/AGENTS.md`、`harness/AGENTS.md`、`applications/AGENTS.md` 及 `chat`、`persona`、`benchmarking` 各应用目录的 AGENTS.md。文档说明启动注册、Sessions 会话与运行管理、Harness 能力解析和公开事件流转，并记录本人确认的应用场景及代码入口。当前注册的应用为 `chat`（顶层助手 `default`）和 `persona`（顶层助手 `persona`，通过 `persona_id` 选择人物资料）；`benchmarking` 仅建立场景说明文档，应用、专属 Skill、固定知识库配置和启动注册尚未实现。

汤少坤要求通过讨论逐个确定应用定位、使用场景和预期行为，确认后再修改，不能仅凭当前代码确定业务意图。本次应用场景已经讨论确认并写入文档；机制说明依据开发机实际源码核对，文档引用与提交差异检查通过。纯开发说明文档按项目门禁规则不运行业务回归，后端提交 `acd4c93` 已通过提交门禁，未推送。本次未修改运行时 Prompt、应用代码或服务状态。

本人新增统一要求：所有 AGENTS.md 以中文为主体，面向中文母语读者，允许英文关键词、技术术语、代码标识符、命令和路径。该规则已写入 fullstack 与独立后端仓库的根 AGENTS.md，原全英文的 `app/AGENTS.md` 已翻译为中文；Skill 维护说明也按实际中文运行配置更新。

同日讨论中，本人明确：`chat` 目前用于测试，属于较通用的场景，大多数任务是“信息获取和知识加工”；后续将新增独立的“对标镜鉴”应用，并授权 Jarvis 起英文名，采用 `benchmarking`。本人要求通过与刘洋的聊天及相关文档理解业务；已找到刘洋于 2026-09-17 分享的《系统介绍与业务背景》（文件日期 2026-09-16）及[对标镜鉴检索主线](https://lawftech.feishu.cn/wiki/DU16wSeOBios7CkV1ZlcZfUCn6e)。前者描述“DARPA 具体做到哪、我们差在哪”的对标目标，后者描述资料检索流程。

本人进一步明确：无法确定用户是否会提供己方项目、方案或指标，因此应用须同时考虑提供和未提供己方材料两种情况。目前设计打算通过增加一个对标镜鉴 Skill，并固定知识库 ID 来完成。对于联网补充资料，本人表示“应该是可选的，暂时不固定”，因此按可选能力考虑，开启条件与默认状态尚未确定。本人确认产出支持日常问答、局部分析和完整对标报告，由用户需求决定，每次对话不必生成报告。以上为已讨论的应用定位与设计意图，尚未实施；具体 Skill 内容继续讨论。

2026-10-14 按本人要求回查与刘洋的聊天，恢复 `persona` 的业务背景：刘洋在 10 月 8 日说明正式名称为“平行对话”，用户从组织结构图中选择人物，站在 DARPA 局长或办公室负责人的角度回答问题。同日分享的《顾问 agent 与可插拔 soul 方案》提出共用一个顾问 Agent，人物的身份、判断方式、表达习惯和已知观点由各自 soul 提供，references 按需查阅，并结合联网核实当前事实。本人随后确认文档定位：用户选择 DARPA 人物作为咨询顾问，围绕自己的问题交流；应用结合公开资料、判断框架与表达习惯回答，按需查阅资料、联网或调研；已知事实和观点需要依据，新情境判断属于人物视角推演。该描述已写入 `persona/AGENTS.md`。

本人在 10 月 9 日的方案反馈中明确：人物资源放在 `app/modules/agent/harness/personas/`；使用 `PersonaManager`；按需增加子 Agent 与 Skill，并保留使用 `knowledge_scope` 的能力；通过 `assistant_id`、`persona_id` 筛选会话。后续说明须采用这些反馈，不能直接沿用 10 月 8 日旧方案中的能力限制。10 月 13 日刘洋又提出整理其他主任及关键项目经理的材料，当时本人表示仍在处理对标镜鉴，尚未查看人物材料和确定编写标准；不能据此认为这些人物包均已完成。

## 开发分支同步 main（2026-10-13）

按汤少坤要求，已将前端远程 `main` 的 `b881c4d` 合入原分支 `user/tangshaokun/20260918_opt_agent_chat_interactions`，合并提交 `b7b1cd7`；将后端远程 `main` 的 `319b7f7` 合入原分支 `user/tangshaokun/20260918_feat_knowledge_rag_agent`，合并提交 `d23d46d`。两个仓库都在原开发目录，均未 push。

前端处理了预算反演页面迁移与共享类型的三处冲突；后端自动合并后补齐人物顾问测试的 fixture／模块路径，以及既有文档和真实 embedding 测试的队列参数。前端构建、TypeScript、7 项聊天测试通过，ESLint 无错误；后端分段去重 1,237 passed、28 skipped，发现的失败均修正并复测。详细范围和证据见[同步记录](../../research/darpa/2026-10-13-main-merge.md)。

后端原主提示词和 `TODOS.md` 的未提交内容与暂存状态均已核对保留。前端原本地 `AGENTS.md` 保留并追加远程截图规则，因远程开始跟踪该文件，当前显示本地修改；原文件备份在前端 `.test-impact/AGENTS.before-main-merge-20261013.md`。Taskiq 仍为独立实验分支。

本轮只同步代码和前端依赖，未重启服务、执行业务数据库迁移或重提正式任务。后续部署需核对 main 新增的项目详情 PDF／profile 两张表及数据；`dev.sh` 默认后端端口现为 6016，本人的 70xx 环境仍须显式使用 `BACKEND_PORT=7006 FRONTEND_PORT=7000` 并指定 `prod`。

## 历史 PR 合入状态（2026-09-26 核对）

通过云效 `yx pr view` 实读元数据，确认汤少坤的[后端 PR #27「【Feat】完善知识库检索、解析与管理流程」](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/27)与[前端 PR #3「【Feat】完善 Agent 对话体验与知识库管理」](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/3)均已合入 `main`，最后更新时间分别为 2026-09-24 10:58:42、10:59:30（北京时间）。合并提交分别为 `104a2aa74d739956c6891adfeb0fbeea08e2c7d7`、`8f87428dce6cc4f0f4a88a493b47d9d602f39703`。

PR 描述覆盖知识库配置、文档与 FAQ 检索、重排、解析与后台任务，以及新会话选择知识库和已有会话固定范围。此次没有查询开发机当前运行版本、登录状态或端到端效果；以下 9 月 16 日环境快照须按其日期使用。

## 初始部署记录（2026-09-16）

- 2026-09-16，通过本机已登录的云效 CLI `yx` 确认两个私有仓库：后端 `DARPA/darpa_backend`（仓库 ID `6040224`）和包含前端的 `DARPA/darpa_fullstack`（仓库 ID `6073068`），默认分支均为 `main`。
- 两个仓库已拉到 Fayu 开发机 `fayu-dev-tsk`。fullstack 位于 `/home/tsk/projects/darpa_fullstack`；后端作为独立嵌套 Git 仓库位于 `/home/tsk/projects/darpa_fullstack/darpa_backend`，该目录已被 fullstack 的 `.gitignore` 忽略。
- 用户提供的后端 `.env` 已放在 `/home/tsk/projects/darpa_fullstack/darpa_backend/.env`，权限为 `0600`，且被后端 Git 忽略。不得把其内容写入 Wiki、日志或 Git。
- 运行依赖已经安装：后端使用项目 `.venv` 与 CPython 3.12，前端使用 `pnpm 10.34.5`。未执行数据库初始化、建表或重置。
- 用户明确要求本次服务端口均使用 `70xx`。当前正式前端运行于 `0.0.0.0:7000`，后端运行于 `0.0.0.0:7006`；此前误用的 `6016` 已停止。项目原有的 `6006` 被同机其他用户的 DATGS 后端占用，禁止接管。
- fullstack 保持 `main`，当前提交为 `17ad132`。后端为本地分支 `codex/dev-70xx-cors`，提交 `9b3d162` 仅增加 localhost/127.0.0.1 的 `7000`、`7001` CORS 来源，尚未推送云效。

## 已验证结果

- `http://127.0.0.1:7000/login` 返回 `200`。
- `http://127.0.0.1:7006/docs` 返回 `200`。
- `GET /api/project-inverse/public/v1/records` 返回 `200` 并能读取云端数据，说明后端、配置和数据库读取链路已接通。
- 从 `http://127.0.0.1:7000` 到后端的 CORS 预检返回 `200`，并返回对应的 `access-control-allow-origin`。
- fullstack 与后端工作区均干净；运行日志未发现 traceback、exception 或 error。

## 未决事项与继续方式

- 使用 `.env` 中的 `DEFAULT_ADMIN_USERNAME` 和 `DEFAULT_ADMIN_PASSWORD` 请求 `/api/auth/login` 返回 `401`。这说明附件里的默认凭据不能登录当前云端数据库；不得据此初始化数据库或擅自重置账号。需要登录验收时，应由汤少坤提供当前有效账号，或明确授权检查账号数据与重置方案。
- 当前只启动正式前端 `7000`；模拟器前端未启动。若后续需要模拟器，也应使用 `70xx` 端口，例如 `7001`，并先处理其 Next.js 代理仍默认指向 `6006` 的配置，不能让请求误入同机 DATGS 服务。
- 当前构建、启动与状态检查使用上方“构建与启动固定入口”，详细命令统一维护于 DARPA 仓库 `service/README.md`。
