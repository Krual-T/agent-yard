---
type: Continuity Handoff
title: LifeKernel 周期复盘 v2 改造
description: 恢复个人周期复盘的当前模型、已落地范围、真实验收项和仍待决定的信源边界
tags: [continuity, lifekernel, periodic-report]
status: stable
generated:
  by: lifekernel-continuity/1
  at: 2026-08-19T08:20:32+08:00
sources:
  - id: project-dialogue-implementation-authorization
    resource: conversation://lifekernel/2026-09-06-project-dialogue-implementation
    author: human:tang-shaokun
  - id: project-dialogue-source-contract
    resource: ../../../../.agents/skills/generate-periodic-report/references/project-dialogue-sources.json
    author: process:jarvis
  - id: non-dsh-review-fix-authorization
    resource: conversation://lifekernel/2026-09-06-non-dsh-review-fixes
    author: human:tang-shaokun
  - id: periodic-regression-tests
    resource: ../../../../.agents/skills/generate-periodic-report/tests/test_periodic_report.py
    author: process:jarvis
  - id: report-skill
    resource: ../../../../.agents/skills/generate-periodic-report/SKILL.md
    author: system:lifekernel
  - id: automation-ledger
    resource: ../../../../AUTOMATIONS.md
    author: system:lifekernel
  - id: day-profile
    resource: ../../../../.agents/skills/generate-periodic-report/references/day-report.md
    author: process:codex
  - id: august-18-facts
    resource: ../../../../feishu/logs/days/2026/08/2026-08-18/facts.md
    author: process:lifekernel-report
  - id: august-18-analysis
    resource: ../../../../feishu/logs/days/2026/08/2026-08-18/analysis.md
    author: process:lifekernel-report
  - id: codex-chat-source-question
    resource: conversation://lifekernel/2026-08-13-codex-chat-review-source
    author: human:tang-shaokun
  - id: project-development-sources-request
    resource: conversation://lifekernel/2026-08-14-project-development-sources
    author: human:tang-shaokun
  - id: project-development-sources-task
    resource: feishu-task://fac4cd4f-3805-43d5-bf3a-f370cfb52ab9
    author: human:tang-shaokun
---

# LifeKernel 周期复盘 v2 改造

## 当前目标

周期复盘用于帮助汤少坤理解并收束已经发生的一天，而不是生成工作汇报或固定模板。事实层负责保真，阅读层负责恢复真正有分量的经历、关系与自然延续；周、月、年是否继续投入，由真实阅读价值决定。

## 已确认决定

- 每个周期目录保存 `facts.md`、`analysis.md` 和可重建的 `visual.html`。上级周期只读取下级 facts，analysis 不作为事实输入。
- Facts 保留事实、责任归因、状态和证据缺口；analysis 可以自由组织主线、转折和片段，不强制栏目或数量。
- 消息数量不能推断工时、精力或重要性；团队行动不能自动归因给汤少坤；来源未覆盖的活动只能记为未知。
- 个人 Note、普通信息和需要跟进的承诺必须区分；没有后续证据不能把 Note 自动变成未闭环任务。
- 2026 年 9 月 6 日修正日报遗留规则：只记录当日有新证据的状态变化；已完成、已放弃和无变化条目留在历史事实中，按需回查。影响当日理解的旧状态在相关主题就近引用，注明当前未核验；省略条目不表示事项已完成。日报没有独立变化时可省略“遗留事项状态”，周、月、年的跨周期核对合同保持不变。[修复授权](conversation://lifekernel/2026-09-06-non-dsh-review-fixes) [日规则](../../../../.agents/skills/generate-periodic-report/references/day-report.md)
- 当前正式采集仍只有飞书。2026 年 9 月 6 日汤少坤已批准实现本地 LifeKernel 与开发机 DATGS 后端的 Codex 对话接入，并要求最近七个闭合窗口补写；LifeKernel 包括有意义的个人规划、生活和研究讨论，不只限代码。未授权扩到 Claude、其他项目或设备，也没有新增独立 Git 采集器。[本次授权](conversation://lifekernel/2026-09-06-project-dialogue-implementation)
- Scheduled 只负责触发。周期目标和 `start/end` 以脚本 runtime JSON 为唯一判定，`Last run` 只是上一次执行元数据，Agent 不再进行第二次日期合法性判断。
- 日报标签 `D` 覆盖 `[D 08:05, D+1 08:05)`；周、月、年由完整下级窗口组成。跨越 `2026-08-15 08:05` 新旧口径的周期保持 `skipped_initial_incomplete`，除非以后明确批准历史重建。
- 用户主动提供的可读材料可以进入相应日期的 `supplements/` 证据层，但仍需保留来源、AI 生成和责任归因边界。

## 当前状态

- 截至 2026 年 9 月 6 日，本地日报已有 09-05 的 facts 和 analysis；本轮修复后的补跑扫描未发现到期日报欠账，报告全库校验为 0 错误、0 警告。这是本地文件验收，不代表本轮重新采集或在线验证了飞书。
- 本轮已修复任务接口失败被当作成功、后续完整日报掩盖中间 partial/缺失，以及采集 profile 未强制绑定 `defaults.periodic_report` 三个实现问题。使用隔离回归验证错误传播、缺口重发现和账号边界；不把测试结果外推为既有报告曾受损。[测试](../../../../.agents/skills/generate-periodic-report/tests/test_periodic_report.py)
- 已按新规则整理 09-05 facts：移除无变化继承区，把两项影响当日判断的历史边界放回对应主题；当日事实、来源、analysis、原始证据及更早日报保留。新的自动生成阅读价值尚需真实使用反馈。[09-05 日事实](../../../../feishu/logs/days/2026/09/2026-09-05/facts.md)
- 周报 v2 已有真实产物，月报和年报尚无可评价的实际产物。W33 已因迁移期窗口不完整跳过。
- 已实现限定来源的标准库解析、48 KiB 正文及 8 KiB 背景分批、共享提取 prompt/schema、原生子任务协议、prepare/accept/fail/seal 事务、来源失败与续跑合同、facts 的 evidence_run 绑定及旧回退入口适配。开发机通过现有 SSH 只读执行解析器，无远端安装或文件写入。
- 代码阶段本地提交为 `0017761`；周期复盘测试共 132 项通过（既有 43、解析器 46、批次与事务 43），正式 bundle 校验 0 错误、0 警告。测试不等于全量语义验收，未 push。
- 发布状态为 `pending-acceptance`，不是已完成接入。七日范围固定为 2026-08-30 至 2026-09-05，首版隔离快照位于 `.lifekernel/experiments/project-dialogue/20260906-v1/`。两源取得 5,078 与 12,989 条标准化记录、约 79 MiB 正文，形成 2,207 个批次；这是初版真实盘点，后续解析修正后须重新盘点，不作为稳定吞吐保证。原始材料、批次及事件不进入 Git。
- 只执行了两个真实提取批次：09-05 LifeKernel 的 `codex-lifekernel-0001` 与 09-04 DATGS 的 `codex-datgs-backend-0001`，分别提取 3 和 10 条事件；引用及结构验收通过。发现截断工具输出不能支持“系统不存在某能力”的绝对断言，样本已收紧为可见片段范围并重新验收。两个批次不代表完整日报或七日语义验收。
- 规模验收未通过，未触发其余批次、未封存七日新事务、未覆盖正式日报或刷新上级报告。新来源发布闸关闭时，原有飞书自动化继续运行，触发时间未改变。手动隔离补写复用各日身份与窗口匹配的不可变飞书快照，避免当前文档倒灌历史。

## 未决事项

- 08-14 至 08-18 的报告能否快速恢复当天主线；零活动窗口是否仍有阅读价值。
- 新的状态变化式日 facts 能否减少阅读噪声，同时保留当日主线及必要的历史边界。
- 周报在个人生命管理中的独立职责，以及月报、年报是否值得继续四级并行。
- 如何减少大量工具输出与会话重放带来的提取成本，而不丢失决定、失败和验证证据；不能直接启动 2,207 个模型任务，也不能用未经证明的摘要或静默截断冒充完整提取。
- 哪个飞书会话或载体适合作为本人主动记录入口，现有采集能力能否稳定取得正文。

## 下一步

1. 在下一次真实日报生成与阅读中确认：无变化事项不再逐日复制，关键变化和证据缺口仍完整；若来源部分失败，应如实标为 partial 并继续留在补跑目标中。
2. 根据真实阅读结果评估新遗留规则，并判断周、月、年各自是否具有独立消费价值。
3. 继续项目对话接入时，先读取来源配置、共享提取 prompt、解析器及隔离 `backfill.json` 恢复状态；不要把七日 prepared 或 13 条样本事件当成正式日报已完成。首版快照包含后来发现的解析缺口，发布前要用修正后的解析器重新准备，不能静默改原快照。
4. 先解决规模与信息保真取舍，再完成七日逐批提取、内容验收和按日发布；之后刷新受影响的已发布上级周期。只有这些验收具备发布条件时才将 `rollout_status` 改为 `active`；不新增定时器。

## 资料

- [`generate-periodic-report` skill](../../../../.agents/skills/generate-periodic-report/SKILL.md)
- [`日报内容 profile`](../../../../.agents/skills/generate-periodic-report/references/day-report.md)
- [`08-18 日事实`](../../../../feishu/logs/days/2026/08/2026-08-18/facts.md)
- [`08-18 日分析`](../../../../feishu/logs/days/2026/08/2026-08-18/analysis.md)
- [`自动化总账`](../../../../AUTOMATIONS.md)
- [日报信源扩展任务](https://applink.feishu.cn/client/todo/detail?guid=fac4cd4f-3805-43d5-bf3a-f370cfb52ab9)
