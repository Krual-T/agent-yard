---
type: Research Record
title: "DARPA PR 功能与设计覆盖复核"
description: "研究记录：DARPA PR 功能与设计覆盖复核；适用日期与验证范围见正文"
status: draft
sources:
  - id: original-research-record
    resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/pr-20261017/published-description-audit.md"
    author: project:lifekernel
generated:
  by: agent:jarvis
  at: "2026-12-15T20:19:16+08:00"
---

# DARPA PR 功能与设计覆盖复核

2026-10-17，Asia/Shanghai。按本人澄清，本轮检查近期改动主题、功能和设计是否体现在 PR 正文中，不讨论迁移。以最近的 DARPA Wiki 为查找线索，再根据 PR 固定版本及其相对 main 的差异确认实现。

| 对象 | 前端 | 后端 |
| --- | --- | --- |
| PR | [darpa_fullstack #11](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/11) | [darpa_backend #32](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/32) |
| main 基线 | `b881c4d414611c570cdf61b75c7577442db6c650` | `319b7f70f2a8b395d84ab16a784d1bb9560bd3ab` |
| PR HEAD | `4f8bd86cb28bec20a83e19d33f64ecc20e4d013b` | `6d55497de2d10e01be00fbad44d335503ce78769` |

审核主机为 `fayu-dev-tsk`；工作树为 `/home/tsk/projects/worktrees/darpa/pr-knowledge-agent-eval-20261017/darpa_fullstack` 及其下独立的 `darpa_backend` 仓库，两边分支均为 `user/tangshaokun/20261017_feat_darpa_platform`。以下源码位置均在该主机。审核以当时读回的云效正文为依据，下方保留修改前的缺漏与建议。

## 描述更新（2026-10-17 22:54）

本人要求简化表述并确认修改后，已更新前端 #11 和后端 #32：前端修改 5 条，后端修改 3 条、新增 2 条评测说明。最终文案以本目录的 [fullstack.md](s3://lifekernel/data/wiki/darpa/research-202610/pr-20261017/fullstack.md?versionId=26262a79-66e3-4dc7-b0d6-bb13bee644a8) 和 [backend.md](s3://lifekernel/data/wiki/darpa/research-202610/pr-20261017/backend.md?versionId=bae0dc1c-5285-4a45-b998-cd16aa4bb8a2) 为准，保留原有功能细节及一级分类。两份云效正文已读回并逐字核对，除首尾空白外与本地文案一致；标题、源分支、目标分支、审阅人及待合并状态保持一致。本次只更新 PR 描述和本地记录。

## 结论

没有发现整块一级改动主题被漏掉：Agent 分层与应用、异步协作和用户中途输入、知识库、评测、执行观察、服务管理及工程维护均有覆盖。需要补充的是一组用户操作，以及四组被概括后丢失含义的设计。

| 内容 | 修改前表述 | 判断及建议位置 |
| --- | --- | --- |
| 知识处理任务的操作能力 | 前端只写状态、错误和队列进度；后端已提暂停恢复 | 前端漏掉失败重提、恢复队列、任务筛选；补在知识库条目 |
| 可扩展的会话与工具展示设计 | 共用组件、汇总成功资源 | 没有说明组件替换、工具语义与 View 分离、摘要如何复用；补在前端共享会话条目 |
| 调研方法与角色职责 | 列出 research、orchestrate-subagents 和研究／综合角色 | 没有说明事实查证与系统调研的分流，以及方法、编排、产物大纲的职责；补在后端 Harness 条目 |
| 评测题集与主持方式 | 列出两套题号、真实运行和独立评审 | 没有充分说明模糊需求、开放候选、两套独立规则和执行上下文隔离；补在评测条目 |
| 面向业务结果的评分原则 | 列出完成度、事实质量、可核查性 | 没有说明这些指标怎样共同决定结果，以及人工裁决优先；补在评测条目 |

## 1. 知识处理任务：漏写了用户可以直接执行的操作

修改前，前端“处理诊断”只说明查看状态、时间线、错误和进度。新增任务页还允许按状态、材料名称和导入批次筛选，分页查看并自动刷新；失败文档可以重新入队，队列暂停时可以查看原因并恢复。这些操作不能从“展示进度”推知。

后端已提导入批次暂停恢复、重试与持久化队列，因此不属于后端整块遗漏。可以顺带点明失败的影响范围：单文档超时或临时失败不暂停全库，鉴权、配置、额度或索引禁写等全局故障才暂停领取。

建议替换前端“处理诊断”条目：

> **处理诊断与恢复**：查看文档状态、阶段时间线、错误及任务队列；支持按状态、材料名称和导入批次筛选、分页与自动刷新，可将失败文档重新入队，并在故障处理后恢复暂停的队列。

后端“文档队列与索引恢复”可补一句：

> 区分单文档失败与全局故障，前者保留失败记录并继续其他任务，后者暂停领取新任务并提供恢复入口。

依据：前端新增文件 `/home/tsk/projects/worktrees/darpa/pr-knowledge-agent-eval-20261017/darpa_fullstack/frontend/components/knowledge/document-tasks.tsx:77`、`:95`、`:100`、`:115`；后端 `/home/tsk/projects/worktrees/darpa/pr-knowledge-agent-eval-20261017/darpa_fullstack/darpa_backend/app/modules/knowledge/router.py:147`、`:155` 及 `/home/tsk/projects/worktrees/darpa/pr-knowledge-agent-eval-20261017/darpa_fullstack/darpa_backend/app/modules/knowledge/tasks/document_queue_service.py:24`。与[后台队列记忆](/semantic/entities/projects/darpa/task-queue.md)一致。

## 2. 前端重构：共享核心和应用扩展点没有写清楚

“共用组件”已覆盖复用，但尚未说明应用差异如何接入。AgentChatPage 可替换消息列表和输入组件；工具注册包含 presenter 与 View，应用覆盖 View 时保留既有语义解释。

工具组摘要也已有独立设计：展示器声明动作和成功对象，公共逻辑按资源身份去重、合并搜索与阅读以及写入与修改；搜索命中不计作已阅读，只有已确认成果参与成功摘要。新增工具可以复用公共汇总逻辑。修改前的文案描述了结果，没有体现这项可扩展设计。

建议扩充前端“组件重构”和“工具执行与引用”：

> **组件扩展**：共享会话状态和交互逻辑，应用可替换消息列表与输入组件；工具语义解释与 React 展示分离，允许应用定制工具视图并复用统一语义。
>
> **工具成果汇总**：各工具声明动作与已成功处理的对象，公共摘要按资源去重并合并相关动作，区分搜索命中与实际阅读，部分成功时保留已确认成果。

依据：相对基线新增的组件参数位于 `/home/tsk/projects/worktrees/darpa/pr-knowledge-agent-eval-20261017/darpa_fullstack/frontend/components/agent-chat/agent-chat-page.tsx:31`；注册及仅覆盖 View 的边界在 `/home/tsk/projects/worktrees/darpa/pr-knowledge-agent-eval-20261017/darpa_fullstack/frontend/components/agent-chat/tool-presentation.ts:26`、`:65`；公共汇总在 `/home/tsk/projects/worktrees/darpa/pr-knowledge-agent-eval-20261017/darpa_fullstack/frontend/components/agent-chat/tool-group-summary.ts:9`、`:71`。这项判断来自固定 PR 实现，不包含其他任务的新菜单。

## 3. 调研与写作：方法分流和职责拆分被压缩成了 Skill 名称

后端已写 research、orchestrate-subagents，也写了研究、综合和写作者角色，不能说整个调研主题缺失。但用户确认的核心设计还包括：事实查证直接答复，系统调研形成报告；系统调研先初查再决定是否分方向；调研方法、主智能体编排和不同角色的产物大纲分别维护。

建议扩充后端 Harness 的“共享行为与 Skill”：

> **调研与写作方法**：按用户意图区分事实查证与系统调研，分别交付直接答复或调研报告；系统调研先初查，再按问题依赖决定是否拆分方向。research 维护调研方法，orchestrate-subagents 维护协作编排，研究与综合角色的 Prompt 分别维护中间材料和调研报告大纲，通用写作者按目标文种加载相应 Skill。

依据：`/home/tsk/projects/worktrees/darpa/pr-knowledge-agent-eval-20261017/darpa_fullstack/darpa_backend/app/modules/agent/harness/skills/research/zh/SKILL.md:12`；`/home/tsk/projects/worktrees/darpa/pr-knowledge-agent-eval-20261017/darpa_fullstack/darpa_backend/app/modules/agent/harness/skills/research/zh/references/systematic-research.md:5`；研究角色 `/home/tsk/projects/worktrees/darpa/pr-knowledge-agent-eval-20261017/darpa_fullstack/darpa_backend/app/modules/agent/harness/assistants/builtin/researcher/prompts/zh.md:67`；综合角色 `/home/tsk/projects/worktrees/darpa/pr-knowledge-agent-eval-20261017/darpa_fullstack/darpa_backend/app/modules/agent/harness/assistants/builtin/synthesizer/prompts/zh.md:19`；通用写作者 `/home/tsk/projects/worktrees/darpa/pr-knowledge-agent-eval-20261017/darpa_fullstack/darpa_backend/app/modules/agent/harness/assistants/builtin/writer/prompts/zh.md:3`。用户确认与职责演进见[调研与写作记忆](/semantic/entities/projects/darpa/agent/research-and-writing.md)。

这是已落地的指引设计，不等于真实模型已经稳定遵循或内容质量已经验收。

## 4. 评测题集：题号已经写了，出题与执行设计没有充分体现

前端已列 S01–S06、B01–B18，但读者仍不知道主场景为何区别于普通资料问答。主场景从模糊需求出发，要求发现候选、核查材料并形成判断，接受有证据支持的替代答案；辅助诊断逐项检验局部能力。两套使用各自规则，不能把全部 24 题理解为同一种评分任务。

“真实执行、独立评审”也可以更具体：公开首问、主持可披露的用户事实与私有评分依据分开；执行视图不返回参考答案，主持通过事实 ID 应答，服务端生成实际回复。Skill 要求出题、主持和复核上下文隔离。这是实现与流程共同组成的隔离，不代表已分离不同账号的权限。

建议在前端评测主题补充：

> **题集设计**：S01–S06 以模糊需求下的发现、核验和决策支持为主场景，接受有原文支持的替代候选；B01–B18 用于局部能力诊断，两套题集分别使用主任务与诊断评分规则。

建议在前后端评测的执行条目分别按职责补充：

> **主持与评审分离**：公开问题、可披露用户事实和私有评分依据分别管理；执行视图不返回参考答案，主持按授权事实回应追问，独立上下文核查原文并评审。

依据：`/home/tsk/projects/worktrees/darpa/pr-knowledge-agent-eval-20261017/darpa_fullstack/evaluation/benchmarking/main/S05.json:20`；`/home/tsk/projects/worktrees/darpa/pr-knowledge-agent-eval-20261017/darpa_fullstack/evaluation/benchmarking/rubrics/main-task-v1.0.md:7`、`:35`；`/home/tsk/projects/worktrees/darpa/pr-knowledge-agent-eval-20261017/darpa_fullstack/.agents/skills/run-benchmarking-eval/SKILL.md:12`、`:15`、`:39`；执行视图和事实应答位于 `/home/tsk/projects/worktrees/darpa/pr-knowledge-agent-eval-20261017/darpa_fullstack/darpa_backend/app/modules/agent/benchmark_evaluation/service.py:29`、`:53`。

## 5. 评测判分：指标名没有表达用户确认的业务原则

修改前的正文已列完成度、事实质量和证据可核查性，也写了独立评审、家族等权和定稿条件。但这些名称不能解释结果怎样判断。用户逐项确认的原则已进入评分规则与后端校验：条件化建议可以算完成；非关键事实错误只扣事实质量；影响核心推荐的错误必须整题失败；内容正确但缺引用时单独降低可核查性；多个可行方向只介绍一个时只能部分完成。普通模型建议和正式复核分别保存，人工裁决优先。

建议在评测主题补充两句：

> **业务判分**：主场景按是否完成用户任务判定 pass、partial、fail 或待核查，事实质量与证据可核查性独立评分；有依据的条件化建议可以完成任务，非关键事实错误或引用不足分别扣对应质量分，误导核心判断的事实错误必须判失败。
>
> **裁决规则**：区分普通模型建议、受委托独立 Agent 复核和人工裁决，人工裁决优先；后端校验结论与判分依据的一致性。

依据：`/home/tsk/projects/worktrees/darpa/pr-knowledge-agent-eval-20261017/darpa_fullstack/evaluation/benchmarking/main/S01.json:44`；`/home/tsk/projects/worktrees/darpa/pr-knowledge-agent-eval-20261017/darpa_fullstack/evaluation/benchmarking/rubrics/main-task-v1.0.md:13`、`:22`；`/home/tsk/projects/worktrees/darpa/pr-knowledge-agent-eval-20261017/darpa_fullstack/.agents/skills/run-benchmarking-eval/SKILL.md:34`；后端 `/home/tsk/projects/worktrees/darpa/pr-knowledge-agent-eval-20261017/darpa_fullstack/darpa_backend/app/modules/agent/benchmark_evaluation/schemas.py:293`、`:314`；正式评分选择位于 `/home/tsk/projects/worktrees/darpa/pr-knowledge-agent-eval-20261017/darpa_fullstack/darpa_backend/app/modules/agent/benchmark_evaluation/metrics.py:13`。用户确认的边界与题集背景见[对标评测记忆](/semantic/entities/projects/darpa/agent/evaluation.md)。

## 已覆盖的主题与本轮范围之外的内容

- **已充分进入正文**：主子与同级通信、即时／轮后投递、等待取消和完成通知；用户排队、引导、采用反馈、编辑撤回和恢复；多题问询、思考字段与上下文整理状态；知识模型配置、Office／表格／图片处理、阶段恢复和范围检索；文件交付、Langfuse 观察及 Taskiq 运行管理。不需要再拆成新的一级主题。
- **应用与助手选择的新任务**：已读取用户引用的 chat `01a1478e-531e-7d91-8451-8c5dcee1664b`，随后用任务快照跟进。动态应用／助手目录、可读名称、`test → general`、二级菜单及切换保持草稿和附件属于该任务；快照显示已启动新版本并在验收，但这些变更不在本报告固定的两个 PR HEAD 中。以后纳入 PR 时应同步补充应用入口描述，目前不能算已有代码的正文遗漏。
- **资料准备与运行结果**：近期交付清单、来源盘点与补采、整包导入和真实评测成绩属于相关工作成果；PR 已描述相应接入和评测能力，没有必要把整段数据准备历史塞入代码说明。若希望 PR 同时充当阶段工作汇报，可以链接对应成果记录并标明数据时间。
- **仍属建议或未实现的设计**：全域预算／Award／成果实体扩展、完整增量资料更新、通用自定义 metadata 过滤，以及外部评测研究新增的裁判校准建议，不能写成当前 PR 已交付功能。依据为[实体模型](/semantic/entities/projects/darpa/entity-model.md)、[导入状态](/semantic/entities/projects/darpa/knowledge/import-status.md)与上述评测记忆。

本轮验证采用正文与固定源码、差异、Prompt、Skill 及评分资源交叉核对。未运行应用或业务测试；以上结论是内容覆盖审查，不宣称新增运行验收。
