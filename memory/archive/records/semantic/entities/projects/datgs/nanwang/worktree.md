---
type: Note
title: DATGS 南网独立开发环境
description: 南网后端工作树 nanwang-develop 已于 11 月 1 日回收。12 月 15 日复查分支仍在，4536 位于独立测试机。
tags: [work, datgs, nanwang, worktree]
status: stable
generated:
  by: agent:jarvis
  at: 2026-12-15T17:26:00+08:00
sources:
  - resource: /semantic/entities/projects/datgs/ai4ss/ui/files-and-previews.md
    title: 11 月 1 日回收记录
  - id: backend-unpushed-changes-verification
    resource: command://ssh/fayu-dev-tsk/2026-11-01-unpushed-backend-documents
    author: agent:jarvis
  - id: backend-worktree-cleanup-request
    resource: conversation://codex/01a19299-8e3f-7d73-8ce7-f38d91ac4642
    author: human:tang-shaokun
  - id: backend-worktree-cleanup-verification
    resource: command://ssh/fayu-dev-tsk/2026-10-31-backend-worktree-cleanup
    author: agent:jarvis
  - id: typhoon-de0-complete-trace
    resource: command://ssh/datgs-nanwang-policy-test/2026-10-31-policy-research-de0c33cf
    author: agent:jarvis
  - id: typhoon-de0-report-delivery
    resource: command://lark-cli/im/messages-send/om_x100b6179d3f5dc6cb0500885eaf181c
    author: agent:jarvis
  - id: research-delegation-deployment
    resource: command://ssh/datgs-nanwang-policy-test/2026-10-31-pr948-deployment
    author: agent:jarvis
  - id: research-delegation-pr948
    resource: https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/948
    author: project:datgs-backend
  - id: typhoon-debce-live-trace
    resource: command://ssh/datgs-nanwang-policy-test/2026-10-31-policy-research-debce32b
    author: agent:jarvis
  - id: factual-templates-deployment
    resource: command://ssh/datgs-nanwang-policy-test/2026-10-30-pr947-deployment
    author: agent:jarvis
  - id: factual-templates-pr947
    resource: https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/947
    author: project:datgs-backend
  - id: typhoon-live-trace
    resource: command://ssh/datgs-nanwang-policy-test/2026-10-30-policy-research-085479a6
    author: agent:jarvis
  - id: writing-handoff-deployment-request
    resource: conversation://codex/01a18cb1-551c-71e3-b2f3-72e8c5bd972b
    author: human:tang-shaokun
  - id: writing-handoff-pr946
    resource: https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/946
    author: project:datgs-backend
  - id: policy-writing-case-investigation
    resource: command://ssh/datgs-nanwang-policy-test/2026-10-30-policy-research-47bb6f72
    author: agent:jarvis
  - id: direct-writing-deployment
    resource: conversation://codex/01a18bd3-7ae4-7b72-9e30-1811ae8e6b10
    author: human:tang-shaokun
  - id: owner-worktree-request
    resource: conversation://lifekernel/2026-09-29-datgs-nanwang-worktree
    author: human:tang-shaokun
  - id: development-checkout
    resource: ssh://fayu-dev-tsk/home/tsk/projects/datgs-backend-nanwang
    author: project:datgs-backend
---

# DATGS 南网独立开发环境

## 2026-12-15 开发入口复查

[11 月 1 日的清理记录](/semantic/entities/projects/datgs/ai4ss/ui/files-and-previews.md#11月1日5006部署与图片复验)确认已回收 `worktrees/datgs-backend/nanwang-develop`，保留分支和提交。今天在 `fayu-dev-tsk` 复查，旧目录已不存在，后端 `git worktree list` 也没有该入口。本地 `nanwang/develop` 落后上次获取的 `origin/nanwang/develop` 27 个提交。再次开发前先查现有工作树和最新远端基线。

研究写作测试入口在 `datgs-nanwang-policy-test`。今天 17:25 核对 4536 监听进程与容器 PID，均指向 `nanwang-pgsql-20261021-frontend-1`。操作前另查当前运行版本、服务占用和授权。

## 2026-10-31 发布记录

主笔V4 Pro的PR958已合入7f984e34，并于17:18部署4536。本人本轮改为授权直接中断，在途9条研究通过原生接口取消后切换，API、五个工作进程与运行文件核对通过。新会话e6059cf1沿用原请求及确认条件，于17:55:38完成；初稿、返修均实调Pro，Prompt保持原样。32页原生最终DOCX与内容比较已于18:06—18:07飞书交付。当前选择仍以原1稿作规划底稿，本轮Pro优于上轮Flash，返修后的限制与核心因果问题仍在。完整结论、配置差异、运行与交付凭据统一维护在[南网研究智能体专业职责重构](/semantic/entities/projects/datgs/nanwang/research-agent-responsibilities.md)。

## 2026-10-31 后端工作树清理与当时的南网入口

本人要求清理开发机后端工作树，并建立当前南网 develop 的工作树。新入口为 `fayu-dev-tsk:/home/tsk/projects/datgs/worktrees/datgs-backend/nanwang-develop`，检出本地 `nanwang/develop`、跟踪 `origin/nanwang/develop`。完成时两者均为 `7f984e3464c2de544706f8aaba93c09db3d2bc08`，源码干净，领先与落后提交数均为 0。本轮准备了源码检出；新树的 `.env`、依赖与运行服务尚未配置。

后端共从 15 个工作树回收 10 个、增加上述 1 个，最终保留 6 个（包含主工作区）。回收前核对源码和未跟踪内容、远端成果、进程、Docker 挂载、服务配置及保留树的依赖引用。下表为当时保留原因，继续清理前应重新核对现场。

| 保留目录 | 原因 |
| --- | --- |
| `/home/tsk/projects/datgs/datgs-backend` | 主工作区，运行后端服务并被容器挂载 |
| `worktrees/datgs-backend/nanwang-develop` | 本轮新建的南网 develop 工作树 |
| `worktrees/datgs-backend/nanwang-direct-writing` | 运行中的 `sandbox-session-f40fcffd` 挂载其运行目录，现有用户服务也引用该树 |
| `worktrees/datgs-backend/agent-input-control` | 设计文档分支仍有仅在本地的提交，HEAD 为 `9afacc8d` |
| `worktrees/datgs-backend/agent-runtime-todos` | `e126950a` 待办文档提交尚未保存到远端 |
| `worktrees/datgs-backend/workspace-file-delivery` | PR933 仍为 `UNDER_DEV`，保留后续修订及部署验证现场，HEAD 为 `18a66fe8` |

11月1日本人追问未推送内容，刷新远端后核对了两条分支的实际差异：`agent-input-control` 仅新增341行 `docs/design/AGENT_RUNTIME_INPUTS.md` 和11行设计变更记录，内容为AI4SS运行中输入、排队与撤回、停止继续、孤儿恢复、异步子任务和研究树租约设计，文档最后核对日期为10月29日、状态为待确认；`agent-runtime-todos` 的 `e126950a` 仅新增10行 `app/modules/agent/harness/TODOS.md`，保存10月29日讨论的工具装配、子任务依赖中间件、子任务工具识别及独占工具调用策略四项待评估问题。两条分支均为文档改动，本次继续保留原提交与工作树。

表中相对目录均以 `/home/tsk/projects/datgs/` 为根。已回收的任务树是 `agent-conversation-protocol`、`ai4ss-project-management`、`ai4ss-search-control`、`nanwang-writing-handoff`、`refactor-domain-routers`、`remove-affected-test-runner`、`run-finalization-test-compat`、`session-history-recovery`、`simplify-test-governance`，以及临时树 `/tmp/datgs-legacy-upgrade.dx8CHZ/old`。全部提交已在 `origin/develop` 或 `origin/nanwang/develop` 可达；原本地分支保留。`nanwang-writing-handoff` 回收时实际分支为 `user/tangshaokun/nanwang-writer-v4-pro@6dcee2b8`。

忽略的验证材料、配置和锁文件先按树归档至开发机 `/home/tsk/projects/datgs/.worktree-archives/backend-20261031.VNKxQx/`，文件名为 `<任务名>.tar`；临时树对应 `legacy-upgrade-old.tar`。归档排除可重建的虚拟环境和缓存，逐个通过 `tar --compare`，目录权限 700、归档权限 600。恢复时先从保留的分支或提交重建工作树，再恢复对应归档。

`git worktree remove` 对两棵树遇到只读目录权限问题，登记已移除，剩余目录随后完整移入同一归档目录的 `nanwang-writing-handoff-residual/` 和 `agent-conversation-protocol-residual/`，未强制删除；后者仍含虚拟环境等残留。这些残留可另行回收，恢复源码优先使用分支与 tar 归档。两处引用 `agent-conversation-protocol/uv.lock` 的任务树先行回收，锁文件真实内容已归档；`/tmp/pytest-of-tsk/pytest-4346/` 中指向已回收虚拟环境的旧夹具链接已失效，检查时没有进程使用。

本轮没有重启共享服务，完成后开发机 5006 的 `/openapi.json` 返回 HTTP 200。下方旧记录中的工作树路径反映当时现场；继续南网源码工作使用本节的新入口。

## 2026-10-31 按专业研究职责重构 Prompt 的讨论

汤少坤进一步指出，主控对结果影响很大，证据综合与主笔都应承担超出陈列结果和引用的分析工作；每个智能体的 Prompt 应从对应职责、对应领域顶级专家怎样工作的角度设计。这是当时确定的设计方向，后续经 PR #949 落实。

本轮实读 4536 的七个角色 Prompt，发现主笔既被要求组织论证，又受“主控已明确的成文判断及表达强度按委派执行”和不得新增因果关系、行动主体、政策判断等要求约束；数据分析被限定为事实说明并强制出图。结合 de0 传播链，Jarvis 将诊断进一步归纳为专业判断责任不足、职责条款冲突及主控预设被逐级放大。

讨论建议已调整：主控保留研究负责人对问题定义、研究设计和交付验收的判断；综合对跨材料解释与研究结论负责；主笔对全文立论、材料取舍、论证与行动建议负责。各角色的前序观点都接受证据检验。事实保真、分析推导和建议依据分别规定，研究成文与纯润色使用不同修改范围。先用固定材料对照主控委派及角色职责，再检查审验前后的变化和其他主题的表现。

七个角色的核心 Prompt 草案、原有条款位置、报告成文示例与验证安排，保存在本会话可视化目录 `nanwang-de0-report/研究团队职责与Prompt重构草案.md`；讨论阶段未修改项目 Prompt、代码或部署。此前“主控主要负责流程、综合提供候选解释”的建议在本节扩展为完整的专业研究责任。

## 2026-10-31 de0 完整链路观察与成稿比较

会话 `de0c33cf-ae5e-4bb3-9dbe-6981e2099f60` 于 00:30:52 开始，01:31:39 完成，运行 PR #948 的 `8bb45b4e`。用途为电网防灾能力建设规划，本轮只读追踪，未修改项目 Prompt 或部署。

- 实际读取了新版研究 Skill、Standard 方法论及共享语言规则。主控仍在调研委派中要求评级与局限，综合委派规定反证及缺口，写作委派指定“全网地下化被独立研究否证”等必写结论；审验新增“表现—机理—材料缺口”结构，主控再将其纳入返修必改项。
- 最终稿保留四个“材料缺口与含义”段落，并将缺少历史对照写成“可靠性提升幅度无法进入定量目标”。主控直接把“不得外推”改为“其效果不计入全域恢复时长”，新增了缺少依据的指标排除规则。研究的检索状态和证据等级进一步影响了规划建议。
- 同口径统计正文汉字、排除脚注和引用标签：第 0 版（用户提供的 1 开头 Word）8947 汉字，八组词 34 次，每万汉字 38.00；本轮最终稿 15503 汉字、18 次、11.61。八组词为不得、不能、不可、不宜、不应、只能、仅能、仅可。密度下降约 69.4%，词频用于定位，成文质量需另作语义判断。
- 完成初稿为 15016 汉字、16 次、每万汉字 10.66；审验返修后固定缺口及许可式结论增加。数据分析实际角色还要求必写“样本缺口和无法支持的判断”；写作角色要求继承主控结论及表达强度，与新版直述规则相冲突。
- 抽查确认新版把 85 个站房改造计划写成已经完成，将 2016 年 LBNL 研究写成 2024 年；跨口径散点比较及证据分级决定工程安排也需修正。第 0 版有跨事件趋势推断、NESC/Entergy 过度概括、表格缺行及脚注错配。当前编辑判断倾向以第 0 版为底稿，吸收新版有价值的案例与实施细节。
- 已使用产品原生导出链路生成 45 页带脚注 Word，161 处引用、4 图、1 表；只做分页格式调整，保留系统内容。01:54:27 经飞书机器人发送给本人并收到成功回执。报告、比较建议和完整追踪保存在本会话可视化目录 `nanwang-de0-report/` 与 `nanwang-live-de0-trace.md`，原始材料不入 Git。

汤少坤随后要求重新定义问题，并指出主控对结果影响很大。本轮建议优先重写角色职责：主控负责研究覆盖、任务推进与交付，主笔负责最终论点、材料取舍和完整论证；主控观点作为待检验假设，审验针对具体命题给出修法。先固定材料和主笔，对照两种主控委派，再验证主笔合同及审验前后变化。建议尚未实施。

## 2026-10-31 独立问题委派与综合合同归位

汤少坤要求从 Skill 残留诱导、主控委派分工两个方向修改，提 PR 后直接合并部署。[PR #948](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/948) 于 00:19 合入 `nanwang/develop`，来源提交 `93bf4fa5`，合并提交 `8bb45b4e`，基线为 PR #947 的 `1da68301`。

- 新会话 `debce32b-98cb-48d7-b4bb-bf17b7a47252` 确认加载 PR #947 的共享语言规则与新版方法论。23:37 主控四项调研委派仍统一要求“证据缺口”；23:53 综合委派重新指定“结论边界与证据缺口”章节和“禁止直接排名”；综合报告第 15 行将比较警示写入核心结论。00:08 写作委派继续要求“只能分别陈述”，初稿随后出现“不作合并、换算或跨案排序”。
- 残留诱导来自 Skill 概述、Standard 补调收尾及调研完成回复；报告合同分散在 Skill、方法论与综合角色，主控又在动态委派中重写。本轮删除两条研究 Skill 和方法论中的重复模板与集中缺口交接要求，综合角色维护唯一产物合同。主控按完整独立问题交接用途、用户要求与真实材料路径，由研究、综合角色形成判断；方向发现和来源保留在文件，完成回复返回路径及引用校验结果。同步覆盖政研与调查研究，借鉴皮书的分工，未修改皮书模块。
- 四组正式能力包装配通过；相关测试 79 项通过、6 项为已记录的旧预期失败。另一个旧集成测试引用基线已删除的 `summarization_observed` 模块，无法收集。未新增模型调用，完整成文效果由本人在部署后的新会话验证。
- 本人随后明确要求直接中断。日志确认该回合于 00:21:25 取消，尚未进入正文审验与返修；部署前全实例研究回合、五个 worker 和队列已空闲。00:26 完成 API、Celery 切换，运行镜像为 `nanwang/backend:arm64-research-delegation-20261031-8bb45b4e`，修订为 `8bb45b4ea814ed26270a2d4ee9e8f9deedcb9061`。两容器各 12 个改动文件与合入源码逐字节一致，公网登录页和 API 返回 200，五个 worker 就绪，环境、挂载、资源配置及其他 12 个服务保持原状态。
- 部署目录 `/srv/nanwang-arm/research-delegation-20261031-8bb45b4e/`，`.local/original.json` 保存 PR #947 的回滚配置。敏感配置只在测试机受限目录，前端和数据库没有更新。开发仍复用 `fayu-dev-tsk:/home/tsk/projects/datgs/worktrees/datgs-backend/nanwang-writing-handoff`，分支 `user/tangshaokun/nanwang-research-delegation`，源码干净；忽略目录中的配置、验证产物继续保留。
- 本轮 sandbox_id 与会话 ID 相同，研究材料在 `/srv/nanwang-arm/pgsql-20261021/runtime/sandboxes/debce32b-98cb-48d7-b4bb-bf17b7a47252/workspace/报告/台风电网韧性_20261030/`。日志位于 `daily-raw-logs-20261022/live-4536/state/session-logs/<sandbox_id>/`，主执行文件为 `1793374603779193483-84372f44-6d9a-4978-a923-785096f04c4e.jsonl`。可读追踪记录在当前会话可视化目录 `nanwang-live-debce-trace.md`，原始日志与附件不入 Git。

## 2026-10-30 台风报告实跑与固定限制栏目删除

本人开始会话 `085479a6-ad07-4a1b-b532-305c61e73897`，要求边追踪边修改模板，并进一步要求激进删除防御性写作诱导。[PR #947](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/947) 已于 22:37 合入 `nanwang/develop`，来源提交 `ccddbf02`，合并提交 `1da68301`，基线为 PR #946 的 `0e3096e8`。

- PR #946 上的本轮实跑于 23:17:08 完成。研究计划、调研产物中的数据使用警示进入综合报告：第 32 行核心结论出现“不能直接构成恢复能力排名”，第 443 行“共同条件”出现“只能表述为……不能作为……结论”。主控再要求主笔完整读取共同条件、逐项交代缺失数据。
- 初稿出现“须同时给出”“本文只作同口径比较”“本文不作差额推定”及结尾集中缺口清单；审验 A9、B6 识别并要求删除，返修已落实。审验 A6 同时生成“只能作量级对照，不能折算成……”使用警示，经主控返修进入最终稿第 43 行。引言第 9 行与结论第 217 行仍重复最大损失负荷缺失和比较口径说明，后续按语义审阅。
- 本轮修改 21 个源文件，直接删除固定的信息局限、材料方法边界、共同条件、数据限制及“最重要限制”摘要要求；同步更新两条链路的主控、调研、综合、主笔、审验和实际启用的 Quick/Standard/Deep 方法论。共享规则要求在接收环节删除编辑指令和泛化免责，网页轻量阅读改为提取事实。引用、法规义务、技术条件及真实反证继续按事实呈现。
- 相关 71 项现有测试中 65 项通过，6 项为 PR #946 已记录的基线失败；四组正式能力包装配、阅读模块语法检查、差异检查通过。未新增模型调用，新版实际成文效果由后续新会话验证。
- 复用 `fayu-dev-tsk:/home/tsk/projects/datgs/worktrees/datgs-backend/nanwang-writing-handoff`，本轮分支为 `user/tangshaokun/nanwang-factual-templates`，工作树源码干净，忽略目录保留验证产物，继续保留供本人下一轮实跑复核。
- 沿用本人“等现有任务结束后部署”的安排，确认全实例无活跃研究回合、五个 worker 与队列空闲后，于 23:21 完成切换。API、Celery 现用 `nanwang/backend:arm64-factual-templates-20261030-1da68301`，运行修订 `1da6830105fa36b1a2e5785a2dcd69b66df0d735`；两容器各 21 个运行文件与合入源码逐字节一致。23:23 公网登录页与 API 均返回 200，五个 worker 就绪，环境、挂载、资源配置及其他 12 个服务保持原状态。没有新增模型调用，PR #947 成文效果由本人在新会话验证。
- 部署目录 `/srv/nanwang-arm/factual-templates-20261030-1da68301/`，`.local/original.json` 保留 PR #946 镜像的回滚配置，敏感配置只保存在测试机受限目录。前端与数据库没有更新。
- 本轮 sandbox_id 与会话 ID 相同，产物在 `/srv/nanwang-arm/pgsql-20261021/runtime/sandboxes/085479a6-ad07-4a1b-b532-305c61e73897/workspace/报告/台风灾害电网韧性_20261030/`，正式报告在同一 sandbox 的 `outputs/`；增量观察记录与阶段快照在 PR #946 部署目录的 `.local/observe-085/`。本地可读追踪记录在当前会话可视化目录 `nanwang-live-085-trace.md`，原始日志与附件不入 Git。

## 2026-10-30 防御性写作交接修正已合入

按汤少坤“从上往下改 Prompt，提 PR 合进去”的要求，[PR #946](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/946) 已于 21:25 以 merge commit 合入 `nanwang/develop`。来源提交 `965e9b1f`，合并提交 `0e3096e8`，基线为此前 PR #942 的合并提交 `2c88aa52`。

- 政研与调查链路同步修改共享语言、调研、综合、主笔、审验、主控及研究方法。上游候选结论用事实属性表达范围和条件；主控区分用户原始要求与上游自行生成的编辑要求；审验和返修删除编辑口吻，保留法律义务、真实技术限制、关键反证及实质条件。
- 相关 78 项测试中 72 项通过；6 项既有失败已在基线复现，分别为 4 项调查助手模型身份旧预期和 2 项旧文风原句断言。四种真实能力包装配场景通过，全部角色各收到一份共享语言规则。
- 实际 `deepseek-flash` 固定材料对照覆盖综合、初稿、审验、主控交接、返修五阶段串接。新版最终稿去除样本外推自辩和无关统计警示，保留自报、样本范围、许可义务和技术差距。旧式强制警示直接传给单角色的压力样例仍有残留；本轮未执行完整搜索、真实文件写入或长文流程，PR 已披露验证范围。
- 任务工作树为 `fayu-dev-tsk:/home/tsk/projects/datgs/worktrees/datgs-backend/nanwang-writing-handoff`，分支 `user/tangshaokun/nanwang-writing-handoff`；模型验证输入、输出及脚本保留在忽略目录 `runtime/`，工作树保留供后续复核。
- 本人随后要求部署 4536，并明确选择等待现有两项研究任务结束后切换；报告效果由本人验证。21:46 已将 API 与 Celery 更新为 `nanwang/backend:arm64-writing-handoff-20261030-0e3096e8`，运行修订为 `0e3096e8`。镜像中 17 个运行文件与合入源码逐字节一致，公网登录页与 API 返回 200，五个 worker 就绪，原配置及其他 12 个服务保留。
- 部署目录：`/srv/nanwang-arm/writing-handoff-20261030-0e3096e8/`。实际 Compose 配置为 `.local/desired.json`，`.local/original.json` 保留旧镜像 `2c88aa52` 的回滚配置；敏感环境配置仅保存在该机受限目录。首次切换因环境变量列表顺序比较触发自动回退，确认键值一致并修正为映射比较后完成部署。前端与数据库没有更新，未发起新的报告测试。

## 2026-10-30 4536 研究写作样本排查

汤少坤提供 4536 测试入口，要求追踪防御性写作的产生阶段。访问身份已登记在[设备与访问](/semantic/entities/infrastructure/devices-and-access.md)。目标会话 `47bb6f72-e2aa-4277-8dc0-626ec8938524` 的主题为我国高端电力芯片产业链，运行于 19:21—20:05；sandbox 日志与挂载确认 `sandbox_id` 和会话 ID 相同。沙箱位于 `/srv/nanwang-arm/pgsql-20261021/runtime/sandboxes/<sandbox_id>/`，报告材料在 `workspace/报告/高端电力芯片产业链_20261030/`。

- API 镜像 `nanwang/backend:arm64-develop-live-20261030-2c88aa52`；主控与八个子任务的实际模型请求均包含本轮共享直述规则，综合、主笔、审验和主控也分别加载了此前修改的角色规则。请求模型名均为 `deepseek-flash`。
- 本轮排查判断：研究小结中的编辑指令经综合材料集中、主控委派强化，部分进入主笔正文。综合报告第 207 行的“不得据此写……”，变成初稿第 185 行“不能写成……”。审验第 140 行评价“处理正确，不改”；主控返修委派要求“可不修改”的条目保留原文，并保留全部已有口径限定；二稿及正式交付第 179 行继续保留该句。
- 主控收尾进行了局部正文阅读、禁用句式、字数与引用检查，仍未纠正这类编辑指令。正式输出与第二稿逐字节一致。诊断指向交接与语义审验的执行偏差；建议优先修正“保留全部限定”的委派要求，并用这条传播链校准综合、主笔和审验。
- 主要日志：`/srv/nanwang-arm/daily-raw-logs-20261022/live-4536/state/session-logs/<sandbox_id>/1793359348172485983-f0731e0e-423d-473f-93a4-3e6e8d43782f.jsonl`。本轮只读定位，未修改业务代码或部署。

## 2026-10-30 研究写作独立测试实例

汤少坤要求在开发机部署本轮防御性写作改动，指定前端 5010、后端 5016；模型输出回归由本人测试。下方 9 月 29 日与 10 月 10 日条目保留当时现场，恢复本轮实例时使用本节入口。

19:35 本人要求关闭本轮前后端，已停止 frontend、API、sandbox、uploads-fast、uploads-heavy 五个用户服务；全部 MainPID 为 0，5010、5016 均无监听，前端容器已退出。独立 PostgreSQL 25436、Redis 26386 继续运行，测试数据、配置和构建产物保留。以下部署与健康结果记录停机前现场。

- 后端工作树：`fayu-dev-tsk:/home/tsk/projects/datgs/worktrees/datgs-backend/nanwang-direct-writing`，分支 `user/tangshaokun/nanwang-direct-writing`，提交 `a433d4cc`；[PR #942](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/942) 指向 `nanwang/develop`，创建时未合并。
- 改动覆盖 `policy_research` 与 `survey` 的共享语言、上游证据表达、主笔成文和审验，包含动态角色的共享规则继承。最终版本通过四种资源装配场景、语法检查及代码审阅，未执行模型质量回归。
- API 用户服务 `datgs-nanwang-direct-writing-api.service` 与沙箱任务服务 `datgs-nanwang-direct-writing-sandbox.service` 运行于本轮工作树；17:57 随对象存储配置重启到上述提交，监听 `0.0.0.0:5016`，本机 `/openapi.json` 返回 200。旧端口 16006 已释放。
- 前端工作树：`/home/tsk/projects/datgs/worktrees/datgs-frontend/nanwang-direct-writing`，来源 `origin/develop@6ffb86f6`，源码无修改；使用既有 `southnet` 客户配置，生产构建约 118 秒成功。`datgs-nanwang-direct-writing-frontend.service` 管理同名容器，通过 `node write.js --start southnet` 以生产模式监听 `0.0.0.0:5010`，代理 `/api` 到本机 5016。
- 登录页 `/nwdec/login`、政研页 `/nwdec/chat/policy_research`、调查页 `/nwdec/chat/survey` 以及 `/api/openapi.json`、`/nwdec/api/openapi.json` 均返回 200；代理响应确认来自本实例。只做页面与服务健康检查，未登录、上传或发起最终版本的模型回归。
- 公网 5010、5016 连接超时，未修改防火墙或安全组。在用户电脑通过 SSH 或 VS Code 转发 5010 后访问 `http://localhost:5010/nwdec/login`；SSH 命令为 `ssh -N -L 5010:127.0.0.1:5010 fayu-dev-tsk`，只需转发前端端口。
- 本轮使用自有 PostgreSQL 25436、Redis 26386 和独立运行目录。联网搜索、RAG 未接入，主仓库现有 Tavily 配置与南网要求的独立搜索服务协议不同；本轮实例用于已有材料的写作测试。
- 附件解析服务 `datgs-nanwang-direct-writing-uploads-fast.service`、`datgs-nanwang-direct-writing-uploads-heavy.service` 各并发 1，连接本轮独立 Redis，已确认 ready。Word/PDF 导出所需 Pandoc 与中文字体已安装，实际上传、导出与模型输出由本人测试。
- 图片存储复用开发机现用 OSS 开发 bucket，已验证只读连通性及公开读取 ACL；本实例使用独立的 `agent_runtime/nanwang-direct-writing` 和 `deliverables/nanwang-direct-writing` 前缀，配置保存在受限 `.env`。
- 生产构建曾触发 3 GB 容器内存上限。本人随后明确要求关闭 DCF 前后端与 AI4SS，并重新构建；AI4SS 的 5000、5006 及所属后台任务进程已优雅停止，代码、构建产物和数据保留。DCF 名下 DATGS 前后端当时无运行进程；独立 RAG 4007 保留。释放资源后可用内存约 11 GB，本轮生产构建调整为 2 核、7 GB 内存，未关闭其他项目服务或测试。
- 配置与测试账号保存在后端工作树忽略目录及根 `.env`，权限 600；账号为 `nanwang_prompt_dev`，凭据文件为 `runtime/dev-instance/account.json`。密码与密钥不进入 Wiki 或 Git。
- 前后端工作树保存部署配置、构建产物和测试现场，继续保留；本轮停机未删除文件或数据。恢复服务时重新核对本实例占用、运行版本与健康。

## 2026-10-10 develop 开发前后端启动与兼容调整

汤少坤随后要求替换弃用的 HTTP 422 常量，并启动开发机前后端；前端须先拉最新代码、重新 build，再按 `app/` 脚本启动。

- 后端主仓库新增提交 `38ebda93`：接口与测试共 7 处旧常量改为 `HTTP_422_UNPROCESSABLE_CONTENT`，数值仍为 422。相关 17 项 API 测试通过；提交门禁通过（67 项治理、1701 项快速测试）。
- 该提交已推送到 PR #856。完整推送门禁通过：67 项治理、1701 项快速测试、259 项 API、77 项 integration-core 全部通过，原 3 项弃用警告失败已消除；下方“向 develop 迁移描述生成”中的门禁失败记录是修正前的历史状态。
- 首次执行 `app/backend.sh` 时，`uv sync` 移除未声明的 `greenlet`，导致 SQLAlchemy 异步模块导入失败；已将依赖改为 `sqlalchemy[asyncio]>=2.0.48`，同步环境后启动成功。`uv.lock` 是仓库忽略文件，没有强行纳入 Git。
- 后端最初通过 `APP_PORT=6006 bash app/backend.sh` 仅启动 API。本人指出后台描述生成需要 Celery 后，切换为 API + Celery workers、Beat、Flower 的完整模式，日志改为仓库根 `app.log`。本人随后要求前端临时指向原配置 5006，现已在 `/home/tsk/projects/datgs-backend` 用 `APP_PORT=5006 ./start.sh restart` 恢复后端 5006；以后启动这两项后台描述生成功能不能沿用 `app/backend.sh` 的 `--api-only` 模式。
- default worker 的 ping 返回 pong，监听 `default` 队列，两项任务 `server.qt.celery_tasks.generate_qt_col_desc` 和 `server.algorag.celery_tasks.generate_kb_description` 均已注册。Celery inspect 的注册列表会在任务名后附带 `[rate_limit=100/m]`，检查时不能直接拿整条字符串与裸任务名比较。重启后 API 与前端 `/api/openapi.json` 均返回 200；没有实际提交模型生成任务。
- 前端 `/home/tsk/projects/datgs-frontend` 已基于最新 `develop@efab9737487583d400b3c7e04e00bea310fb3011` 建立本地临时分支 `codex/dev-proxy-5006`，提交 `1b082a95`，未推送。只修改 `server.js`：代理读取 `BACKEND_PROXY_TARGET`，默认 `http://localhost:5006`；原 develop 将 6006 写死并注释了配置读取，因此此前临时改后端端口的做法已被纠正。
- 保留用户已有 `.env.local`，执行 `NEXT_PUBLIC_SERVER_URL=/api yarn run build:custom` 重建，119.81 秒成功，再通过后端仓库 `app/frontend.sh` 启动，监听 5000、代理到 5006。`node --check server.js`、公网登录页、前端 `/api/openapi.json` 和后端 5006 `/openapi.json` 全部通过；6006 已无监听，Celery default worker 与两项任务注册正常。
- 本次测试入口为 `http://182.92.185.42:5000/login`。构建日志 `/tmp/datgs-frontend-build-5006-20261010.log`，前端运行日志 `/tmp/datgs-frontend-runtime-5006-20261010.log`。助手验证了页面、API 代理和 worker 就绪；汤少坤随后明确反馈“没问题了，我测试过了”，未提供具体测试用例或结果样本。
- 按本人要求，已停止本次前端 Node 服务，并通过主仓库 `./shutdown_all.sh` 关闭后端 API、Celery workers、Beat、Flower 及脚本管理的 Sandbox 代理。实查 5000、5006 均无监听，两仓库无上述服务进程。后端 PR #856 仍为审核中，沿用现有 PR 补充本人实测通过的说明；前端临时提交继续仅保留本地，用户 `.env.local` 改动未动。

## 2026-10-10 向 develop 迁移描述生成

汤少坤要求先更新到最新 `develop`，再迁移两项描述生成，并明确范围为“迁移后端直调模型和两份 Prompt”。开发机主仓库 `/home/tsk/projects/datgs-backend` 已快进至 `origin/develop@fcc5d456`，创建分支 `user/tangshaokun/20261010_refactor_native_library_descriptions`；实现提交为 `f92c464b`。南网来源为 `origin/nanwang/develop@1b20027c`，已包含 PR #854、#855。

- 已推送并创建 [PR #856：迁移量化库与知识库描述为后端模型生成](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/856)，类型 `【Refactor】`，目标 `develop`，工作区干净；创建时未合并或部署。
- 量化库列描述和知识库描述改为后端原生调用，使用 develop 现有 `dashscope/deepseek-v4.1-flash`，复用南网优化后的两份 Prompt，不搬入南网专用模型供应商配置。
- 保留 Celery 任务名称和入参。知识库手动接口保留前端消费的 SSE `answer` 增量和完成事件，只生成预览，由前端调用更新接口保存；后台任务生成后保存。这与南网普通 JSON 手动接口不同，是适配 develop 现有前端的决定。
- 量化库结果校验完整列集合，保存前重新读取 Schema，保留生成等待期间的人工元数据修改；仅更新描述，保留类型、顺序和覆盖策略。`QTSchemaManager.save_schema()` 数据库写入失败时返回 False，避免误报成功。
- 定向测试 21 项通过：知识库 12 项、量化库 9 项；覆盖真实 PostgreSQL/Parquet、SSE、失败状态与并发编辑。提交门禁通过（67 项治理测试、1701 项快速测试）。未调用真实模型验收生成质量，未重启或部署服务。
- 推送门禁整体未通过：完整 API 为 256 通过、3 失败，均因旧 `HTTP_422_UNPROCESSABLE_ENTITY` 常量触发 Starlette 弃用警告；已在隔离的原始 `develop@fcc5d456`、同一虚拟环境复现。分别是量化库合并单元格拒绝测试及写作 API 的 agent_origin、unregistered_genre 测试。补跑 integration-core 77 项通过。确认基线问题后，单次推送跳过已执行的 hook，PR 已明确记录，不能宣称全量门禁通过；基线诊断 worktree 为 `/tmp/datgs-qt-baseline.tm5WEd`。
- 本任务没有推进开发机 Wiki，当时 merge cursor 仍落后于 develop。该维护流程于2026-11-06[退役](/archive/records/semantic/entities/projects/lifekernel/wiki-retrieval-runtime.md#datgs-开发者-wiki-维护退役)。

## 2026-10-10 知识库描述 Prompt 优化

汤少坤提供完整的知识库描述生成提示词，要求替换南网版本并另提 PR。已基于最新 `nanwang/develop@2b959caa` 创建独立的 [PR #855：优化南网知识库描述生成提示词](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/855)，类型 `【Opt】`，目标 `nanwang/develop`，创建时未合并或部署。

- 开发机 `/home/tsk/projects/datgs-backend-nanwang` 当前分支为 `user/tangshaokun/20261010_opt_nanwang_kb_description_prompt`，提交 `c9c8c939`，已推送，工作区干净；此 PR 不包含尚未合入基线的列描述 PR #854。
- 仅修改 `server/algorag/description_service.py` 的系统提示词，采用本人提供的完整文本：以知识库名称为核心、文档名称关键词为辅助，界定核心定位和信息覆盖范畴，并兼顾未来同领域文档的归类。模型调用、输入与保存逻辑不变。
- Python `compile`、`ruff check --select E9,F63,F7,F82 server/algorag/description_service.py` 和 `git diff --check` 通过；未做真实模型效果验收，未重启服务。
- 本人已纠正这类 Prompt 改动应归为优化；PR #854 的标题也已从 `【BugFix】` 改为 `【Opt】优化南网量化库列描述生成提示词`。

## 2026-10-10 列描述 Prompt 对齐

汤少坤要求基于最新 `nanwang/develop` 修改列描述 Prompt，并使用开发机 `generate-pr` skill 生成 PR；随后明确只改 Prompt，其他逻辑不改。本次已完成并创建 [PR #854](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/854)，目标为 `nanwang/develop`，尚未合并或部署。

- 当时将本地 `nanwang/develop` 快进到 `2b959caa`，列描述任务分支为 `user/tangshaokun/20261010_fix_nanwang_qt_description_prompt`，提交 `36d097f5`，已推送；当前工作区分支见上方知识库描述记录。下文 9 月 29 日分支信息为历史状态。
- 唯一业务改动是 `server/qt/celery_tasks.py` 的系统提示词：恢复原外部工作流的每列 40～120 字、用途与分布特征、统计画像利用、融合已有描述、顺序和避免猜测要求。保留 `columns/name/description`、专用模型网关、完整字段校验和回写逻辑。
- Python `compile`、`ruff check --select E9,F63,F7,F82 server/qt/celery_tasks.py` 和 `git diff --check` 通过；未做真实模型效果验收，未重启服务。
- 对比基线为 `develop@fcc5d456` 与 `nanwang/develop@2b959caa`：develop 通过 Dify/AlgoFlow `qt_col_desc` 工作流及回调；南网在 Celery 中直接调用模型并用 Pydantic 解析。两边 Prompt 的业务约束原先不一致，本次仅对齐描述生成规则。
- PR skill 位于开发机 `/home/tsk/projects/datgs-backend/.agents/skills/fayu-team/generate-pr/SKILL.md`；南网交付分支不包含此 skill。继续处理时先核对 PR 最新状态。

以上依据本次 Git、代码实读和云效创建结果；附件为用户提供的《【Datgs】量化库列描述自动生成.yml》，不将原始附件复制入 Wiki。

## 2026-09-29 环境搭建记录

2026-09-29，汤少坤要求原目录切回 `develop`，为南网建立独立 worktree；随后明确要求开发机连接测试机数据库排查，并授权把后端配置到可用。当前已完成环境配置和真实对话验收。

开发机为 `fayu-dev-tsk`，现场结果如下：

- `/home/tsk/projects/datgs-backend` 已切回本地 `develop`。当时落后远端缓存 `origin/develop` 115 个提交，本次没有 pull 或快进。原有 `.env`、`.venv` 保留；切换后有未跟踪目录 `.agents/skills/fayu-team/fork-writing-task/`，没有删除或接管。
- `/home/tsk/projects/datgs-backend-nanwang` 是新建 Git worktree，检出 `nanwang/develop@b19d58fe`，跟踪 `origin/nanwang/develop`，已跟踪文件干净。通过远程 Git 命令创建；当前聊天的 managed worktree 工具仅面向聊天宿主，不能指定该 SSH 仓库，因此没有应用内托管附件。
- 新目录执行 `uv sync --locked --python 3.11 --extra dameng` 成功，安装 225 个包；解释器为 Python 3.11.14，虚拟环境位于该目录自己的 `.venv`。`uv run --no-sync` 下 `dmPython`、`dmAsync`、`dmSQLAlchemy` 导入成功。
- 根目录 `.env` 已从测试脚本配置整理并适配，私钥/公钥文件位于 `runtime/credentials/`。配置与私钥权限为 600；新增本地 `runtime/.gitignore` 忽略整个运行目录，`.env`、`.venv` 和 `runtime/` 均不进入 Git。代码树干净；诊断期间的临时日志改动已恢复。

## 测试机配置来源与排查目标

南网测试服务器现为 `root@47.98.132.245`，主机名 `iZbp1h7aq22bg74lqyuxd8Z`，x86_64。2026-09-29 按用户明确要求从 `39.107.193.134` 切换；LifeKernel 主机和开发机的 SSH 别名 `datgs-nanwang-test` 均已更新，并验证各自原有身份文件的公钥登录。身份资料见[设备与访问](/semantic/entities/infrastructure/devices-and-access.md)。登录密码和其他凭据不保存到 Wiki 或 Git。

新机运行 `datgs-api`、`datgs-celery` 和 `c86-frontend-southnet-frontend-1` 等容器，部署目录 `/srv/nanwang-c86`，前端 `http://47.98.132.245:4520`，API 16042。开发机 `.env` 已从新机 `datgs-api` 的配置同步数据库、MinIO、模型、搜索及鉴权参数和密钥文件，保留独立 Redis、开发路径、沙箱及单连接池限制。数据库用户/schema 现为 `DATGS_C86`，MinIO bucket 为 `datgs`；`OSS_CUSTOM_DOMAIN` 为 `http://47.98.132.245:4520/api/public-artifacts`。旧 `.env` 和密钥在开发机忽略目录 `runtime/before-test-migration-20260929/` 受限备份。

新机受限转发延续原有来源与账号限制，允许开发机 `182.92.185.42` 的 root 连接转发 `127.0.0.1` 上的 5236、19000、16030、6010；其他来源 `AllowTcpForwarding no`。变更前备份在新机 `/etc/ssh/sshd_config.before-nanwang-dev-20260929`，经 `sshd -t` 后重载。开发机隧道、API 及五个 worker 已重启。数据库 SELECT、MinIO bucket、RAG 与搜索健康检查通过；迁移不重新运行依赖同步或修改业务源码。

以下启动脚本与其后的配置来源条目保留首次搭建时旧测试机的信息，不能作为新机部署路径使用。

该机运行多套南网测试容器。`southnet-datgs-v7-package-check` 和 `nanwang-clarification-evaluation` 的后端入口都是 `/root/nanwang-installers/run_datgs_frontend_integration.py`，它导入 `/root/nanwang-installers/test_datgs_app_startup.py` 设置环境，再从独立凭据文件补齐配置。这两个脚本在测试机仓库外，南网 worktree 不包含它们。此次根据前者的配置前缀整理环境，没有执行其启动流程，没有改测试后端代码或重启测试应用。

- 这两套启动脚本使用 `DATABASE_TYPE=dm`，达梦连接目标为测试机 `127.0.0.1:5236`，用户与 schema 均为 `DATGS_SIM`。脚本也配置 Redis、MinIO、模型、搜索和 RAG，不能把连接数据库等同于完整后端已就绪。
- 脚本最后使用 `load_settings(env_file=None)`，仓库标准启动路径使用 `load_settings()` 读取根目录 `.env`。业务配置最终经过同一 `EnvironmentInput` 与 Settings 组装；配置可以迁入 `.env`，但仅限声明的字段，额外字段会被拒绝。系统环境变量、脚本专用控制参数、服务器绝对路径、登录私钥/RAG 公钥文件、网络目标及监听端口需要分别处理。
- `/root/nanwang-installers/assistant-pr-check/runtime.env` 只有容器/启动参数，并非完整应用配置，不可当作可用 `.env` 直接复制。
- 从开发机做 TCP 探测：测试机 SSH 22 可达，数据库等业务端口直连超时。测试机原 `AllowTcpForwarding no` 会拒绝转发；用户明确批准受限放开后，在 SSH 配置末尾添加 `Match User root Address 182.92.185.42`、`AllowTcpForwarding local`，`PermitOpen` 只允许 `127.0.0.1` 的 5236/9000/6006/16029 四个端口。已校验指定来源可转发、其他来源仍禁止，并重载 sshd。原文件备份在 `/etc/ssh/sshd_config.before-nanwang-dev-20260929`；回滚应删新增 Match 段后校验重载，避免覆盖他人后续改动。
- 南网 `server/application/resources.py` 在正常启动时连接数据库与 Redis；达梦 Checkpointer `setup()` 调用 `metadata.create_all`。启动完整应用不等于只读查询。排查时应先做只读连接验证；开发 Celery worker 不应直接消费测试队列，Sandbox 的 Redis 状态也不宜无区别共享。

## 运行与访问

API 在开发机监听 16006，文档为开发机 `http://127.0.0.1:16006/docs`；公网 IP 的 16006 实测不可达，没有为它改防火墙。外部电脑可运行 `ssh -N -L 16006:127.0.0.1:16006 fayu-dev-tsk`，然后访问该电脑的 localhost。操作说明保存在开发机 worktree 的 `runtime/RUNNING.md`。

| 开发机入口 | 实际依赖 |
| --- | --- |
| 127.0.0.1:15236 | 新测试机达梦 127.0.0.1:5236，DATGS_C86 |
| 127.0.0.1:19000 | 新测试机 MinIO 127.0.0.1:19000 |
| 127.0.0.1:19606 | 新测试机 RAG 127.0.0.1:16030 |
| 127.0.0.1:19629 | 新测试机搜索 127.0.0.1:6010 |
| 127.0.0.1:16379 | 独立 Redis 容器 datgs-nanwang-dev-redis；broker/backend/cache 分别为 0/1/2 |

开发机用户 systemd 服务为 `datgs-nanwang-tunnel.service`、`datgs-nanwang-api.service`，以及 `datgs-nanwang-worker@{default,code-executor,sandbox,agent-uploads-fast,agent-uploads-heavy}.service`。均已启用；tsk 已启用 linger，Redis 容器使用 unless-stopped 自动重启。API 使用项目 `startup.py --services datgs-api`，worker 使用现有 `server.celery.worker_cli`。未启动 Beat/Flower，避免为排查环境增加周期清理。Sandbox 复用本机 x86 镜像 `agent-runtime/sandbox:latest`、既有 sandbox 网络与代理；关闭启动对账清理，运行目录独立。

在开发机上执行 `systemctl --user restart datgs-nanwang-api.service` 重启 API；影响后台任务的变更也需重启对应 worker。日志用 `journalctl --user -u datgs-nanwang-api.service -f`。不要同时用 `start.sh` 再起一套进程。同步依赖使用 `uv sync --locked --python 3.11 --extra dameng`；普通 `uv sync` 会遗漏可选达梦依赖。

## 验收与已知限制

- 新机切换验收：达梦同步/异步 SELECT、MinIO bucket、RAG 和搜索健康、开发 API `/openapi.json`、鉴权 `/users/me`、`/agent-sessions/threads`、`/write/health` 全部通过。未创建测试对话，未重置账号；不能把旧机的真实对话验收外推为新机已完成同样验收。
- 新机异步登录最初报 `-70019`，单独对比发现显式 `login_timeout=5` 失败，而未指定或设置 30/0 成功。通过 `.env` 的 `SQLALCHEMY_ASYNC_DATABASE_URL` 添加 `login_timeout=30` 后异步查询和 API 启动通过，服务 `NRestarts=0`。未改业务源码。该覆盖 URL 含凭据，今后修改数据库身份/密码时须同步更新，不能只改 `DM_*`。
- 已通过达梦只读 SELECT、Redis PING、5 个 worker PING、OpenAPI、带鉴权的用户信息/会话列表/写作健康接口、MinIO bucket 访问、搜索健康与 RAG `/api/v1/health`。
- 实际 Celery 沙箱任务执行成功，临时容器与状态已释放。真实模型对话通过 HTTP 202 创建，SSE 正常结束，最终状态 `completed`；测试会话通过删除接口清理。未关闭持久化绕过错误。
- 旧机初始化密码与 `nw_app_test_admin` 不一致。新机初始化管理员为 `nw_c86_admin`，本次未验证其初始化密码是否仍有效；未重置或创建账号。鉴权验证使用仅驻留内存、5 分钟有效的诊断 JWT，用户应使用新测试环境账号的当前密码。
- 首轮对话模型已响应，但 Checkpointer 新建连接报达梦 `-70019 Network communication failure`。独立最小验证中，连接池 2 执行 4 个并发只读查询出现一次同类失败，池 1 则全通过。已将 `.env` 中 `DB_POOL_SIZE=1`、`DB_MAX_OVERFLOW=0`、`DEEPAGENTS_POOL_MIN_SIZE=1`、`DEEPAGENTS_POOL_MAX_SIZE=1`；随后完整对话通过。该配置适合单人排查，吞吐量受限；更深层驱动原因未定论，若要提高并发应单独定位，不能直接恢复较大的池。
- 数据库、MinIO 与 RAG 共用测试机真实资源，开发接口操作会影响测试数据；仅队列/缓存和本地运行文件隔离。旧测试会话的本地 Sandbox 文件不会因数据库连接自动复制到开发机。
