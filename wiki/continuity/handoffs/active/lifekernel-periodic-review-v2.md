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
- 当前正式采集来源只有飞书。Codex 聊天、项目 Git 或其他新信源必须先做短期只读样本，证明会改变复盘判断，再决定是否持久接入。
- Scheduled 只负责触发。周期目标和 `start/end` 以脚本 runtime JSON 为唯一判定，`Last run` 只是上一次执行元数据，Agent 不再进行第二次日期合法性判断。
- 日报标签 `D` 覆盖 `[D 08:05, D+1 08:05)`；周、月、年由完整下级窗口组成。跨越 `2026-08-15 08:05` 新旧口径的周期保持 `skipped_initial_incomplete`，除非以后明确批准历史重建。
- 用户主动提供的可读材料可以进入相应日期的 `supplements/` 证据层，但仍需保留来源、AI 生成和责任归因边界。

## 当前状态

- 截至 2026 年 9 月 6 日，本地日报已有 09-05 的 facts 和 analysis；本轮修复后的补跑扫描未发现到期日报欠账，报告全库校验为 0 错误、0 警告。这是本地文件验收，不代表本轮重新采集或在线验证了飞书。
- 本轮已修复任务接口失败被当作成功、后续完整日报掩盖中间 partial/缺失，以及采集 profile 未强制绑定 `defaults.periodic_report` 三个实现问题。使用隔离回归验证错误传播、缺口重发现和账号边界；不把测试结果外推为既有报告曾受损。[测试](../../../../.agents/skills/generate-periodic-report/tests/test_periodic_report.py)
- 已按新规则整理 09-05 facts：移除无变化继承区，把两项影响当日判断的历史边界放回对应主题；当日事实、来源、analysis、原始证据及更早日报保留。新的自动生成阅读价值尚需真实使用反馈。[09-05 日事实](../../../../feishu/logs/days/2026/09/2026-09-05/facts.md)
- 周报 v2 已有真实产物，月报和年报尚无可评价的实际产物。W33 已因迁移期窗口不完整跳过。
- 当前没有已批准的 Codex 聊天、Fayu 项目历史或其他项目级信源采集器。
- “扩展 LifeKernel 日报信源：项目 Git 改动与聊天历史”任务已经建立，但尚未确定项目范围、来源、访问边界或正式接入方式。

## 未决事项

- 08-14 至 08-18 的报告能否快速恢复当天主线；零活动窗口是否仍有阅读价值。
- 新的状态变化式日 facts 能否减少阅读噪声，同时保留当日主线及必要的历史边界。
- 周报在个人生命管理中的独立职责，以及月报、年报是否值得继续四级并行。
- Codex 聊天和项目 Git 的短期样本能否稳定补充飞书缺失的信息，而不引入探索噪声、旧状态和责任混淆。
- 哪个飞书会话或载体适合作为本人主动记录入口，现有采集能力能否稳定取得正文。

## 下一步

1. 在下一次真实日报生成与阅读中确认：无变化事项不再逐日复制，关键变化和证据缺口仍完整；若来源部分失败，应如实标为 partial 并继续留在补跑目标中。
2. 根据真实阅读结果评估新遗留规则，并判断周、月、年各自是否具有独立消费价值。
3. 再决定是否对最近 7 天 Codex 聊天和候选项目 Git 做只读结构化回放；不预先建立正式采集器或新定时任务。
4. 若样本证明存在稳定增量，再逐项目确定数据来源、访问边界、语义提取方式和持久化合同。

## 资料

- [`generate-periodic-report` skill](../../../../.agents/skills/generate-periodic-report/SKILL.md)
- [`日报内容 profile`](../../../../.agents/skills/generate-periodic-report/references/day-report.md)
- [`08-18 日事实`](../../../../feishu/logs/days/2026/08/2026-08-18/facts.md)
- [`08-18 日分析`](../../../../feishu/logs/days/2026/08/2026-08-18/analysis.md)
- [`自动化总账`](../../../../AUTOMATIONS.md)
- [日报信源扩展任务](https://applink.feishu.cn/client/todo/detail?guid=fac4cd4f-3805-43d5-bf3a-f370cfb52ab9)
