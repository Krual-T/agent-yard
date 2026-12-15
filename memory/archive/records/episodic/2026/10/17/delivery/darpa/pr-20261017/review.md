---
type: Research Record
title: "DARPA PR 内容覆盖审阅"
description: "研究记录：DARPA PR 内容覆盖审阅；适用日期与验证范围见正文"
status: draft
sources:
  - id: original-research-record
    resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/pr-20261017/review.md"
    author: project:lifekernel
generated:
  by: agent:jarvis
  at: "2026-12-15T20:19:17+08:00"
---

# DARPA PR 内容覆盖审阅

2026-10-17。按本人“review 看看有没有缺漏”的要求，核对两份 PR 文案与开发机完整提交清单、净差异文件清单、业务分支、工作树及 stash，并实读疑似遗漏模块。以下记录文案审阅阶段的证据与范围；后续发布使用的版本和测试结果见末节。

## 审阅范围

开发主机为 `fayu-dev-tsk`。工作树根目录为 `/home/tsk/projects/worktrees/darpa/pr-knowledge-agent-eval-20261017/darpa_fullstack`，后端独立仓库为其下 `darpa_backend`。两仓库分支均为 `user/tangshaokun/20261017_feat_darpa_platform`。

| 仓库 | 重新 fetch 后的远程 main | 本次审阅 HEAD | 历史提交 | 净差异文件 |
| --- | --- | --- | ---: | ---: |
| fullstack | `b881c4d4` | `4e52c12e` | 102 | 157 |
| backend | `319b7f70` | `17161a73` | 171 | 768 |

文案审阅时两仓库 `develop` 与上述 HEAD 相同。范围包含 9 月 25 日起尚未进入远程的改动；不能仅从 10 月 12 日筛选。全部历史提交清单和 925 项净差异文件清单用于确定主题；代码实读集中在遗漏项、功能边界和版本关系，不能据此宣称 925 个文件均经过逐行正确性审查。

## 主题组织

一级主题按系统职责组织，开头说明目的与实现直接带来的效果；二级条目保留该职责内的结构重构、行为调整、新增能力及操作规则。后端采用 8 个主题，前端采用 7 个主题，均保留 `【Feat】`。Harness 的通用能力、Application 的业务行为、Sessions 的状态管理分别说明；文件迁移跟随所属模块，具体能力保留在各主题的分点中。

后端标题为“扩展 Agent Harness 与应用体系，完善知识库并新增评测能力”。前端标题为“完善 DARPA 知识库、对标协作与评测交互”。

| 后端主题 | 变更范围与责任边界 | 主要代码依据 |
| --- | --- | --- |
| Agent 架构 | 应用提供配置解析、业务上下文与专属 Skill；启动层注入实现；Harness 执行，Sessions 保存和分发状态 | `applications/contracts.py`、`bootstrap.py`、`harness/runtime_context/context_builder.py` |
| Harness | 内置角色、模型与 Prompt 配置、共享 Skill、独立异步执行、智能体互相通信、投递与唤醒、等待取消及完成通知、DeepSeek 思考、工具组织、连续阅读、稿件检查和公开事件转换 | `harness/assistants/`、`runtime_context/`、`tools/`、`skills/`、`presentation/`；协作实现由 `sessions/agent_control.py` 注入 |
| Application | 新增 benchmarking；通用与人物应用迁移；应用专属工具、角色、上下文和领域 Skill | `applications/benchmarking/`、`applications/test/`、`applications/persona/` |
| Sessions | 持久化收件箱与投递确认、用户中途发送、排队与即时引导、编辑撤回、停止后的未采用输入、轮次修订、SSE、历史分页、容量保存、工具详情和资源下载 | `sessions/agent_control.py`、`run_coordinator.py`、`models/`、`repositories/`、`workspace/`、`events/` |
| 知识库 | 源码与测试重构、模型配置、交付导入、资料关系、权限、文档处理、模型请求控制、持久化队列和索引恢复 | `app/modules/knowledge/`、`app/core/model_configs/`、相关迁移与脚本 |
| 评测体系 | 用例和参考版本、真实会话执行、证据、独立评审、评分与批次比较 | `agent/benchmark_evaluation/`、`sessions/repositories/evaluation_repository.py` 及 `agent_eval` 迁移 |
| 后台任务与运行基础设施 | Taskiq 接管共享任务、Celery 排空检查、API/worker/scheduler 进程管理、沙箱和退出处理 | `app/core/taskiq/`、`app.sh`、进程启动入口 |
| 工程验证与迁移维护 | 累计影响选测、隔离测试资源、Git 环境隔离、回归覆盖和迁移顺序 | `scripts/test_governance/`、Git hooks、对应测试和迁移 |

上表中 Harness、Application、Sessions 的路径相对 `app/modules/agent/`；其他路径已写出所属目录。通用调研与协作 Skill 归 Harness，科技项目分析 Skill 归 benchmarking。模型并发控制和文档队列归知识库；跨模块 Taskiq 调度归运行基础设施。异步子智能体的执行工具归 Harness，消息保存、唤醒协调和输入状态归 Sessions。

| 前端主题 | 变更范围 | 主要依据 |
| --- | --- | --- |
| 共享 Agent 会话界面与交互 | 共享组件、历史阅读、子智能体、异步输入、多题问询、思考与容量、工具和引用、工作区交付、布局反馈 | `frontend/components/agent-chat/`、相关 hooks；`c9d7a566`、`7aefaeaa`、`2862654b`、`09cc3480`、`49c415db` |
| Application 应用入口与业务接入 | 对标助手入口、建议问题、知识来源，以及通用助手选择和人物场景接入 | 应用页面；`a858b925`、`ea146682` |
| 知识库管理、检索与阅读 | 配置、目录、范围检索、原件与解析结果、处理诊断 | `frontend/components/knowledge/`、`frontend/lib/api.ts`；`31e04751`、`928468d6` |
| 评测体系 | 管理页面、题集与诊断材料、真实执行和独立评审 Skill、评分及比较 | 评测页面、`evaluation/benchmarking/`、`run-benchmarking-eval`；`7d060c63`、`ed315966`、`4e52c12e` |
| Agent 执行观察 | Langfuse 轨迹查询、调用关系、错误与用量、采集边界 | `observe-darpa-agents`；`ad987278` |
| 开发服务运行 | 构建和启动入口、SSE 连接下的前端退出 | `service/`；`350f40b0`、`73962e1b` |
| 工程验证与代码维护 | 测试 Skill、回归脚本、协作规则、编辑器配置和预算反演共享定义 | `scripts/test-*.mjs`、开发 Skill、页面共享定义；`4d4031ae`、`5b9c9873` |

具体能力通过二级条目保持可查：多题问询、稿件检查、模型请求重试、上下文容量和资源交付均在所属主题中展开。评测页面、题集、执行与评审流程按同一用途归组。两端分别按自身职责组织内容。

## 首次审阅所需的变化说明

2026-10-17，依据固定版本的新旧代码对照写明结构变化；功能条目说明操作、结果及边界。后端首先交代 Agent 分层的实际变化，再分别说明每层能力。

| 说明对象 | 已核实的变化 | 依据 |
| --- | --- | --- |
| Agent 分层基线 | 远程基线 `319b7f70` 已有 `harness/`、`applications/` 和 `sessions/`。本次完善分层边界和接入方式：业务上下文从共享运行逻辑移交应用，并扩展配置解析及 Skill 接入 | 两版本 `app/modules/agent/` 目录；`applications/contracts.py`、`bootstrap.py` |
| 业务上下文迁移 | 原 Harness 的助手装配按角色注入知识库目录和人物资料；现由应用 `ContextBuilder` 按角色与实际工具返回业务内容，Harness 继续授权和装配 | `harness/assistants/manager.py`、`runtime_context/context_factory.py`；`applications/{test,persona,benchmarking}/context.py` |
| 既有应用与标识 | `chat` 调整为 `test`，`default` 改为 `test/default`，人物助手使用 `persona/default`；独立 SQL 调整新会话默认值 | `applications/chat/` 与 `applications/test/` 对照、`applications/persona/__init__.py`、`migrations/2026-10-14_update_agent_assistant_default.sql` |
| 助手定义与 Prompt | 应用角色在 `applications/<app>/assistants/` 维护定义和 Prompt，内置角色归入 `harness/assistants/builtin/<role>/`；模型配置改为 `model_id`，提示词改为有序 `prompt_paths`，启动时校验资源 | `harness/assistants/base.py`、`manager.py`、角色目录、`bootstrap.py` |
| 工具组织与能力 | `tools/registrants/sandbox_file_ops.py` 中的操作分别进入 `read.py`、`write.py`、`edit.py`；连续阅读返回行号和后续位置，`check_manuscript` 返回字数和带位置的提示 | 新旧工具文件、`harness/manuscript.py`、`app/shared/text_lines.py`；`5115bd24`、`a31d4a31` |
| 公开事件与会话服务 | `public_projection/` 更名为 `presentation/`；`EventProjector` 转换公开内容，Sessions 保存和分发，授权接口按需读取工具详情及历史 | `presentation/event_projector.py`、`sessions/events/dispatcher.py`；`560f5b93`、`5ed2ddad` |
| 知识库目录 | 平铺的 `parsers.py` 迁入 `documents/parsing/`，`search_service.py` 迁入 `retrieval/`，对应测试、调用方和其他职责分别迁移 | `319b7f70...17161a73` 的文件迁移清单及 `app/modules/knowledge/` 新旧目录 |
| 表格解析与处理恢复 | XLS/XLSX 原生读取，保留行列与 XLSX 公式，XLS 使用缓存结果；模型错误分类控制重试，文档阶段接续和取消时清理进程 | `knowledge/documents/parsing/providers/`、`model_factory/request_control.py`、任务实现；`d04d9285`、`7182f814`、`507a4f7e` |
| Taskiq 切换 | 共享后台任务经 Redis Streams 调度，切换检查旧 Celery worker、队列和未确认消息 | `app/core/taskiq/cutover.py` 及任务入口 |
| 前端读取与操作边界 | 项目和公告范围同时选择取交集，目录展开状态独立；子智能体面板呈现任务、状态、公开过程与结果；问询保留逐题答案并统一提交 | `knowledge-bases-manager.tsx`、`subagent-panel.tsx`、`clarification-card.tsx`、`use-clarification.ts` |
| 评测比较 | 分别保留完成度、事实质量、证据可核查性、诊断项与引用覆盖；区分执行次数与家族等权统计 | 前端 `benchmark-evaluation/run-statistics.tsx`、后端 `benchmark_evaluation/metrics.py`；`ed315966`、`ed6bb130` |

本次只读确认两仓库 PR 工作树仍为固定 HEAD，未重新 fetch。完整日志和净差异清单用于范围覆盖，关键文件的新旧内容用于确认分层及行为事实；本轮未执行业务测试，验证与发布状态保持下文记录。

## 协作通信与中途输入的完整行为

2026-10-17，按本人要求，在说明目的与效果的同时保留整套能力和操作规则。本次读取两仓库既有 PR 工作树，HEAD 分别仍为 `4e52c12e`、`17161a73`。下表中的后端路径相对 `app/modules/agent/`，前端路径相对 `frontend/`。

| 能力 | 已核实的操作与效果 | 代码依据 |
| --- | --- | --- |
| 独立执行与相互通信 | 创建子会话后启动独立轮次；发信目标必须属于同一会话树，支持主子双向及子智能体之间传递任务、信息和结果 | 后端 `sessions/agent_control.py` 的 `spawn_agent`、`_require_target`、`send_message`；`harness/tools/send_message.py` |
| 消息采用与闲置唤醒 | `immediate` 在下一次模型调用前采用，`after_current` 等当前轮次结束；闲置时 `start_queued` 领取消息并启动新一轮 | 后端 `sessions/agent_control.py`、`sessions/repositories/agent_message_repository.py` 的 `claim_next_turn`、`claim_for_turn` |
| 等待、取消与完成通知 | 等待支持任意或全部任务、因非系统新消息提前返回和超时；取消处理目标与后代；完成或失败时通知父智能体，保存摘录截断标记及存在的结果文件入口 | 后端 `sessions/agent_control.py` 的 `wait_agent`、`cancel_agent`、`notify_parent_completion` |
| 持久化与采用确认 | 消息保存身份、投递方式、状态、附件与轮次；即时输入按入队顺序领取，checkpoint 确认后更新投递状态和公开用户消息 | 后端 `sessions/models/agent_message_model.py`、`sessions/repositories/agent_message_repository.py` 的 `acknowledge` |
| 会话运行中用户发送与引导 | 普通发送使用 `after_current`；“引导”把同一消息改为 `immediate`，界面显示“待查看”，采用后按同一消息 ID 显示正式内容 | 后端 `sessions/service.py` 的消息与输入接口；前端 `hooks/use-agent-chat.ts`、`lib/agent/protocol.ts`、`components/agent-chat/message-list.tsx` |
| 编辑、撤回与停止 | 编辑排队输入须先成功撤回，再恢复正文、附件和已有草稿；活跃即时输入保留执行归属；停止保留尚未形成公开消息的未采用即时用户输入，供之后编辑或重发 | 后端 `update_pending_input`、`cancel_queued`；前端 `hooks/use-chat-input.ts`、`components/agent-chat/message-delivery.tsx`、`canEditPendingInput` |

文案按实现写出能力与直接效果；独立执行、消息排队及状态恢复的描述均保留相应时机和适用条件。此次核对没有执行模型请求、业务测试、构建或服务重启。

## 未合入引用与保留现场

- 后端 `dev/presentation-naming-20261013` 的 `3cd96605` 不在当前 HEAD 的祖先链中。其 `presentation` 目录、事件分发目录及公开 Cell/Turn repository 与已合入的 `a018014b` 对比无差异；后续版本继续保留 `EventProjector`、`PublicStateWriter`、`append_to_stream` 等命名。本次把这项重构写进摘要，未重复合并该分支。
- 前端 `stash@{0}` 包含 8 个工具展示及测试文件；当前版本已经具备其 SourceReference、组摘要等主要能力，且包含后续执行对象和回归改动。该 stash 仍保留，未直接应用。
- 后端 `stash@{0}` 包含 3 个 Prompt/Skill 文件；`575e046a` 已包含当前主助手的需求澄清和能力边界说明，原 `evidence-research` 已在当前版本演进为 `research`。旧 stash 仍保留。
- `context-usage-work` 仍有前后端未提交内容；后端 `.test-impact/` 下还保留上下文、知识说明及技术项目分析的实验修改。这些目录对应的主要主题已在 PR 中体现，未提交文本本身不属于本次发布范围。本次未逐行证明所有实验残留与当前版本等价，也未把它们自动纳入。
- `conversion-cleanup`、`test-policy-20261014` 的额外 HEAD 为治理测试使用的最小 `baseline` 历史。独立 `delivery-methods.9HvET8` 的额外记录见 [README 的 worktree 检查](/episodic/2026/10/17/delivery/darpa/pr-20261017/README.md#worktree-范围检查)。
- 前端主工作区 `.vscode/settings.json` 的原有未提交修改保持原状。

在本次核对范围内，已确认的缺漏集中在文案：问询、稿件检查等能力已在待提代码中。对未提交实验的未决状态保留上述边界，不把“分支主题已覆盖”扩展成“所有本地文件均已纳入”。

## 发布与验证状态

本人确认按此文案创建后，发布分支分别快进到前端 `4f8bd86c`、后端 `6d55497d`，补入已进入 `develop` 的测试修复和助手显示名称调整。两份确认稿保持原文。最终前端 95 项本地测试及 5 项真实后端场景通过；后端正式 pre-push 中 48 项治理测试、1,748 项业务测试通过，1 项跳过、33 项 external 排除。

已创建[前端 PR #11](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/11)和[后端 PR #32](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/32)，云效标题和正文读回后与本地确认稿逐字一致。完整文案及实际链接已发送本人飞书；本任务未执行 PR 合并、构建或服务重启。

完整标题和正文见 [前端文案](s3://lifekernel/data/wiki/darpa/research-202610/pr-20261017/fullstack.md?versionId=26262a79-66e3-4dc7-b0d6-bb13bee644a8)、[后端文案](s3://lifekernel/data/wiki/darpa/research-202610/pr-20261017/backend.md?versionId=bae0dc1c-5285-4a45-b998-cd16aa4bb8a2)；其功能描述以代码范围为依据，验证与发布结果以 [准备记录](/episodic/2026/10/17/delivery/darpa/pr-20261017/README.md#本次检查与发布状态) 为准。
