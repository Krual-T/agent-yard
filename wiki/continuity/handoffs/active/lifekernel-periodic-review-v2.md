---
type: Continuity Handoff
title: LifeKernel 周期复盘 v2 改造
description: 恢复个人周期复盘的当前模型、已落地范围、真实验收项和仍待决定的信源边界
tags: [continuity, lifekernel, periodic-report]
status: stable
generated:
  by: lifekernel-continuity/1
  at: 2026-08-15T11:30:19+08:00
sources:
  - id: report-skill
    resource: ../../../../.agents/skills/generate-periodic-report/SKILL.md
    author: system:lifekernel
    last_modified: 2026-08-13
  - id: automation-ledger
    resource: ../../../../AUTOMATIONS.md
    author: system:lifekernel
    last_modified: 2026-08-15
  - id: day-profile
    resource: ../../../../.agents/skills/generate-periodic-report/references/day-report.md
    author: process:codex
    last_modified: 2026-08-13
  - id: august-11-facts
    resource: ../../../../feishu/logs/days/2026/08/2026-08-11/facts.md
    author: process:lifekernel-report
    last_modified: 2026-08-13
  - id: august-11-analysis
    resource: ../../../../feishu/logs/days/2026/08/2026-08-11/analysis.md
    author: process:lifekernel-report
    last_modified: 2026-08-13
  - id: august-14-facts
    resource: ../../../../feishu/logs/days/2026/08/2026-08-14/facts.md
    author: process:lifekernel-report
    last_modified: 2026-08-15
  - id: august-14-analysis
    resource: ../../../../feishu/logs/days/2026/08/2026-08-14/analysis.md
    author: process:lifekernel-report
    last_modified: 2026-08-15
  - id: codex-chat-source-question
    resource: conversation://lifekernel/2026-08-13-codex-chat-review-source
    author: human:tang-shaokun
    last_modified: 2026-08-13
  - id: project-development-sources-request
    resource: conversation://lifekernel/2026-08-14-project-development-sources
    author: human:tang-shaokun
    last_modified: 2026-08-14
  - id: project-development-sources-task
    resource: feishu-task://fac4cd4f-3805-43d5-bf3a-f370cfb52ab9
    author: human:tang-shaokun
    last_modified: 2026-08-14
x-lifekernel-continuity:
  thread_key: lifekernel-periodic-review-v2
  state: active
  protected: true
  last_engaged_at: 2026-08-15T11:30:19+08:00
  value:
    continuity: high
    durable: medium
    rationale: 日报内容模型、首次 App 正式运行和用户主动补充证据入口均已落地，但真实阅读价值、递归遗留规模和潜在新信源仍需用户验收与后续决定。
  card:
    current: 2026-08-14 日报已完成补跑，首次正式读取用户提供的会议纪要 supplement，并保留了团队归因和单次实验限制；全库校验通过。凌晨失败根因是 App 注入前一 UTC 日期，日报已改到北京时间 08:05。
    decision: 日报不得安排在北京时间 08:00 前，直到真实运行确认 App 日期注入已按项目时区修复；新信源仍须保留项目、日期、来源和责任边界，只提取会改变复盘判断的信息。
    next: 检查下一次 08:05 计划运行是否正常；汤少坤阅读 08-14 可视化日报并判断主线与密度；随后再盘点项目 Git/改动与聊天信源，做按日只读样本回放。
---

# Handoff

## 前因

旧周期报告虽然事实较全，但汤少坤明确表示难以判断哪些内容有用，也没有心情阅读。项目因此把周期复盘从团队活动汇总改为个人生命管理工具：事实层负责保真，阅读层负责恢复当天真正有分量的经历、关系和自然延续。

## 用户意图

日报应帮助汤少坤理解并收束已经发生的一天，而不是产出工作汇报、审计说明或固定模板。形式可以自由，但不能牺牲事实、责任、来源和不确定性。周、月、年是否继续投入，应由真实消费价值决定。

## 关键演进

1. 周期产物已统一为独立目录中的 `facts.md`、`analysis.md`，来源 DAG 保持 raw/draft -> 日 facts -> 周/月 facts -> 年 facts；analysis 不作为上级事实输入。
2. Facts 保留高召回事实、责任归因、状态和证据缺口；analysis 根据整个周期自由组织主线、转折、片段与关系，不强制标题或栏目。
3. 每份报告可在自身目录生成 `visual.html`；可视化只负责阅读呈现，不跨日报和周报混排，也不替代上游语义判断。
4. 08-11 日报已按编辑式个人复盘重写。曾被误认为待跟进的 Prompt 备份已根据汤少坤说明修正为当天完成的一次性个人 Note。
5. 当前正式来源只有飞书。汤少坤愿意把希望系统看到的个人记录放到可采集的飞书入口，但具体入口和稳定采集尚未验证。
6. Fayu 项目信号已明确延后，不能声称当前日报已经覆盖；Codex 聊天可补充决策过程、纠正和未落地想法，但尚未获得接入批准。
7. 调度已迁至 Codex App Scheduled。2026-08-14 03:02 启动的首次真实负载运行成功采集 08-13 飞书证据，生成 facts、analysis 和 visual.html，通过全库校验，并以 `e6bd397` 创建范围正确的本地提交。
8. 2026-08-14 汤少坤主动提供当日下午会议的飞书智能纪要导出。材料已保存到当日 `supplements/` 本机证据层；采集器新增读取该目录 Markdown 的能力，使用户主动提供但 API 未必能恢复正文的飞书材料进入日报证据清单。
9. 汤少坤新增日报信源扩展开发任务，目标是采集各个项目当天的 Git 提交或其他可追溯改动历史，以及各项目当天相关的聊天历史，再分析提取完成事项、关键决定、问题、未决事项与下一步。飞书任务 `fac4cd4f-3805-43d5-bf3a-f370cfb52ab9` 已创建；这项记录表达开发目标，不代表具体项目、聊天路径或新增权限已经完成配置。
10. 2026-08-15 03:01 的日报计划运行完成了 08-14 飞书采集，但 Codex App 向 Agent 注入的系统日期仍是 UTC 对应的 08-14，而本地脚本已按 `Asia/Shanghai` 进入 08-15。系统日期优先导致 Agent 把正确的昨日目标误判为未来周期并停止；采集现场被保留在 `.lifekernel/quarantine/`。
11. 2026-08-15 11:16 起完成正式补跑：新采集 manifest 为 complete，会议 supplement 进入 `draft_sources`，facts 明确只把参会和主动保留材料归给汤少坤，不把团队调研、设计与测试结果归给个人；finalize、31 项测试和全库校验均通过，报告提交为 `bd32a18`。日报调度随后从 03:00 改为 08:05，修复提交为 `2b472b6`。

## 已确认决定

- 日报是汤少坤个人一天的复盘，不是工作日报或团队汇报。
- 当前阶段只使用飞书证据；来源未覆盖的内容只能表述为未知，不能写成“没有发生”。
- 日、周、月、年 analysis 的标题、顺序、栏目数量和详略自由；不使用固定问题、数量上限或穷举式纳入条件。
- 消息数量不能推断工时、精力或重要性；团队行动不能自动归因给汤少坤。
- 个人 Note、普通信息与需要跟进的承诺必须区分；没有后续证据不能自动把 Note 变成未闭环任务。
- 可视化与语义生成解耦，每份页面留在自身周期目录，HTML 由 Git 忽略并可重建。
- 日报负责理解过去一天；早间总控负责重新排序当前行动，两者不能互相替代。
- 新信源不能直接灌入 facts 或 handoff。先做短期只读回放，证明它提供了会改变复盘判断的增量信息，再决定是否持久化。
- 用户明确希望记录的当日可读材料可进入 `evidence/daily/<date>/supplements/`；它仍是证据而不是事实结论，必须保留 AI 生成、参与者陈述和责任归因边界。
- 日报后续应覆盖各项目当日 Git/改动历史和相关聊天历史，但必须按项目与日期组织并经过语义提取；原始记录不是日报正文，跨项目语境、个人责任和敏感信息边界不得因聚合而丢失。

## 当前状态

- 08-11、08-13 与 08-14 的 `facts.md`、编辑式 `analysis.md` 和 `visual.html` 均已完成并通过报告校验；用户尚未阅读验收。
- 首次包含真实飞书采集、报告生成、全库校验和本地提交的 App 计划运行已经成功，日报执行链路不再处于待验证状态。
- 周报 v2 已有真实产物，月报和年报尚无可评价的实际产物。
- 当前没有已批准的 Codex 聊天采集、Fayu 项目采集或新的日报投递入口。
- 08-14 会议纪要补充证据已通过正式日采集进入 manifest 和 facts；报告保留了“飞书 AI 纪要、执行人未区分、仅单次实验且未做消融”的边界，没有扩大个人归因。
- 日报自动化已从北京时间 03:00 调整到 08:05，以避开 App 系统日期按 UTC 跨日造成的冲突；下一次真实计划运行仍需验证该调度修复。
- 已创建“扩展 LifeKernel 日报信源：项目 Git 改动与聊天历史”个人任务并分配给汤少坤，未设置截止日期；当前尚无项目级 Git/改动历史或聊天历史采集器进入正式日报链路。

## 未决事项

- 08-13 页面能否让汤少坤迅速恢复当天“重新接入团队、忙碌感与 DSH 试探”的关系和重心。
- 哪个飞书会话或载体适合作为本人主动记录入口，现有采集器能否稳定获取正文。
- 日 facts 是否应继续递归携带大量待确认项，还是由个人总控只维护少量活跃承诺与等待项。
- 日报验证后，周报在个人生命管理中的独立职责是什么；月报和年报是否值得继续四级并行。
- Codex 聊天在 7 天样本中能否稳定补充“已决定但未落地、纠正、推理理由、个人想法”等飞书缺失信息，而不会带来大量探索噪声和旧状态污染。
- 08:05 调度在下一次真实计划运行中能否稳定获得与 `Asia/Shanghai` 一致的系统日期，并在 08:30 个人总控前完成报告提交。
- 哪些项目进入日报覆盖范围，各项目的仓库、非 Git 改动历史和聊天历史分别从哪里读取，以及是否需要新增账号、数据源或权限。
- 如何统一“当天”的时间边界、处理未提交改动和被改写的 Git 历史，并在多个信源重复描述同一事项时可靠去重。

## 下一步

1. 检查下一次北京时间 08:05 的日报计划运行，确认 Agent 系统日期、本机日期和 `list_due_periods.py` 的 `today` 一致，并能在 08:30 个人总控前完成。
2. 汤少坤阅读 08-14 周期目录中的 `visual.html`，判断“从重新接入到 PR #683”的主线是否准确，以及会议和遗留事项的密度是否仍像工作汇报。
3. 根据实际阅读决定日 facts 是否继续递归携带大量待确认项，或将活跃承诺与等待项更多交给个人总控维护。
4. 再决定是否对最近 7 天 Codex 聊天做一次只读结构化回放；不先建立正式采集器或新定时任务。
5. 盘点需要覆盖的项目和可用信源，为每个项目明确 Git/改动来源、聊天来源、访问边界和缺失状态；先做按日只读样本，验证能否稳定提取有用增量，再设计正式接入。

## 深入资料

- [`generate-periodic-report` skill](../../../../.agents/skills/generate-periodic-report/SKILL.md)
- [`日报内容 profile`](../../../../.agents/skills/generate-periodic-report/references/day-report.md)
- [`08-11 日事实`](../../../../feishu/logs/days/2026/08/2026-08-11/facts.md)
- [`08-11 日分析`](../../../../feishu/logs/days/2026/08/2026-08-11/analysis.md)
- [`08-13 日事实`](../../../../feishu/logs/days/2026/08/2026-08-13/facts.md)
- [`08-13 日分析`](../../../../feishu/logs/days/2026/08/2026-08-13/analysis.md)
- [`08-14 日事实`](../../../../feishu/logs/days/2026/08/2026-08-14/facts.md)
- [`08-14 日分析`](../../../../feishu/logs/days/2026/08/2026-08-14/analysis.md)
- [`自动化总账`](../../../../AUTOMATIONS.md)
- [`Codex App 自动化迁移`](lifekernel-codex-app-automations.md)
- [日报信源扩展任务](https://applink.feishu.cn/client/todo/detail?guid=fac4cd4f-3805-43d5-bf3a-f370cfb52ab9)
