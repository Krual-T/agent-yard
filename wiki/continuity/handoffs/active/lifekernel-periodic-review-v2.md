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
  - id: report-skill
    resource: ../../../../.agents/skills/generate-periodic-report/SKILL.md
    author: system:lifekernel
    last_modified: 2026-08-18
  - id: automation-ledger
    resource: ../../../../AUTOMATIONS.md
    author: system:lifekernel
    last_modified: 2026-08-17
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
  - id: august-15-facts
    resource: ../../../../feishu/logs/days/2026/08/2026-08-15/facts.md
    author: process:lifekernel-report
    last_modified: 2026-08-17
  - id: august-16-facts
    resource: ../../../../feishu/logs/days/2026/08/2026-08-16/facts.md
    author: process:lifekernel-report
    last_modified: 2026-08-17
  - id: august-17-facts
    resource: ../../../../feishu/logs/days/2026/08/2026-08-17/facts.md
    author: process:lifekernel-report
    last_modified: 2026-08-18
  - id: august-17-analysis
    resource: ../../../../feishu/logs/days/2026/08/2026-08-17/analysis.md
    author: process:lifekernel-report
    last_modified: 2026-08-18
  - id: august-18-facts
    resource: ../../../../feishu/logs/days/2026/08/2026-08-18/facts.md
    author: process:lifekernel-report
    last_modified: 2026-08-19
  - id: august-18-analysis
    resource: ../../../../feishu/logs/days/2026/08/2026-08-18/analysis.md
    author: process:lifekernel-report
    last_modified: 2026-08-19
  - id: august-18-writing-agent-meeting
    resource: ../../../../feishu/logs/evidence/daily/2026/08/2026-08-18/supplements/ai-writing-agent-planning-meeting.md
    author: human:tang-shaokun
    last_modified: 2026-08-18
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
  last_engaged_at: 2026-08-19T08:20:32+08:00
  promotion:
    status: resolved
    targets: []
    rationale: 周期复盘的稳定机制由 generate-periodic-report Skill、代码和正式飞书事实承担；本 handoff 只保留近期阅读验收和后续取舍。
  value:
    continuity: high
    durable: medium
    rationale: 精确时间窗口、迁移期处理、证据事务恢复和新版 Scheduled 端到端运行均已验证；当前价值集中在 08-14 至 08-18 可视化报告的真实阅读验收，以及据此决定遗留事项和信源扩展策略。
  card:
    current: 2026-08-19 的 08:05 Scheduled 已按新规则端到端完成 08-18 报告，采入 AI 写作智能体方案会 supplement，在说话人映射冲突下只记录可靠方向而未强行归责；全库校验 0 错误、0 警告，报告提交为 `b2d083b`，08:20 再查无到期日报。
    decision: "`list_due_periods.py` 返回的 target 是窗口闭合的最终判定；Last run 仅是上次执行元数据，Agent 不得再次用它或相对日期否决 target。此次不需要重启 app-server。"
    next: 汤少坤阅读 08-14 至 08-18 可视化日报，判断主线、零活动窗口和递归遗留是否具有阅读价值；据此决定日 facts 的遗留密度，以及是否继续 Codex 聊天与项目 Git/聊天信源的只读样本评估。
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
10. 2026-08-15 的失败线程曾把更早日期描述为“权威系统日期”并否决脚本目标；2026-08-18 首次新口径 Scheduled 又把 Automation 标头里的 `Last run: 2026-08-17...` 误当成当前日期。两次会话的实际环境日期和脚本时钟都正确，app-server 也正常运行。可控根因始终是 Agent 对日期文本做了脚本之外的第二次合法性判断；`101f57f` 已在原规则位置明确 `targets` 是最终闭合判定，`Last run` 只表示上一次执行时间。
11. 2026-08-15 11:16 起完成 08-14 正式补跑：新采集 manifest 为 complete，会议 supplement 进入 `draft_sources`，facts 保留个人与团队归因边界；报告提交为 `bd32a18`。
12. 2026-08-17 完成精确窗口改造并提交为 `32c5654`：日报固定为每天 08:05 边界，周报覆盖前一周六 08:05 至本周六 08:05 的七个日报窗口，月报和年报分别使用月初、年初 08:05 边界；Scheduled 的实际启动抖动不再改变范围。
13. 上级周期继续只读取下级 facts，不增加飞书边缘采集。精确窗口契约自 `2026-08-15T08:05:00+08:00` 生效，W33、2026-08 和 2026 年等跨越新旧口径的周期进入 `skipped_initial_incomplete`，避免把混合口径声明成完整覆盖。
14. 采集脚本已支持带时区 ISO 8601 到秒：消息、日历、会议和妙记按精确范围查询，任务改为按完整 `created_at` 做 `[start, end)` 客户端过滤；Drive 创建和打开支持精确时间，编辑和评论受上游小时级聚合限制。证据事务可通过 `--resume-only` 在窗口完全一致时恢复。
15. 08-15 和 08-16 两个欠缺日报已按新窗口重新采集并分别提交为 `270ad56`、`ab62dad`。两次采集均无接口失败，但授权范围内没有可见活动；报告明确将其解释为“飞书证据静默”，不推断个人没有实际活动。最终 35 项测试和全库校验均通过，日报到期列表为空。
16. 2026-08-18 的 08:05 Scheduled 已完成 08-17 窗口证据采集，但在生成前因上述 `Last run` 误判主动停止。完整证据事务通过 `--resume-only` 原地恢复，没有再次访问飞书；08-17 facts、analysis、visual、索引和 manifest 通过 35 项测试及全库校验，并以 `eeecf44` 独立提交。当前日报到期列表再次为空。
17. 2026-08-18，汤少坤主动提供当日下午 AI 写作智能体方案会的飞书智能纪要链接。系统通过 unified Note 逐字稿恢复完整对话，生成本机校订原文与独立解读，并将去除无关录音尾部、保留责任不确定性的可读版本保存到 08-18 `supplements/`。视频会议快照确认参会人为刘洋、汤少坤和陈泽；汤少坤随后确认原转写“邵峰”指本人、“龚宁 / 博宁”指伯宁、“梁”指刘洋，“刘安”仍待确认。用户指定的说话人映射与逐字称呼仍存在明显冲突；日报只能使用会议方向，不得把冲突标签直接提升为个人分工事实。
18. 2026-08-19 的 08:05 Scheduled 首次在 `Last run` 规则修复后端到端完成：`list_due_periods.py` 返回唯一 target `2026-08-18`，采集窗口严格为 `[2026-08-18T08:05:00+08:00, 2026-08-19T08:05:00+08:00)`；采集状态 complete，08-18 会议 supplement 正常进入 draft sources。Facts 与 analysis 保留说话人冲突、文档无可比快照、Drive 小时级精度和团队陈述边界，finalize 与全库校验通过，并以 `b2d083b` 独立提交；08:20 再查 targets 为空。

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
- Scheduled 只负责在窗口闭合后触发；目标与 `start/end` 只能来自脚本 runtime JSON，Agent 不得用“今天、昨天、自然周”或实际启动时间覆盖脚本结果。
- 日报标签 `D` 固定覆盖 `[D 08:05, D+1 08:05)`；周报窗口由周六至周五七份完整日报组成，月报和年报同理由完整下级窗口组成，不额外扩大飞书读取范围。
- 新口径迁移前后的历史不能直接拼成完整报告；跨越 `2026-08-15 08:05` 的周期自动跳过，除非以后明确批准一次历史重建。

## 当前状态

- 08-11、08-13 至 08-18 的 `facts.md`、编辑式 `analysis.md` 和 `visual.html` 均已完成并通过报告校验；用户尚未阅读验收。
- 首次包含真实飞书采集、报告生成、全库校验和本地提交的 App 计划运行已经成功，日报执行链路不再处于待验证状态。
- 周报 v2 已有真实产物，月报和年报尚无可评价的实际产物。
- 当前没有已批准的 Codex 聊天采集、Fayu 项目采集或新的日报投递入口。
- 08-14 会议纪要补充证据已通过正式日采集进入 manifest 和 facts；报告保留了“飞书 AI 纪要、执行人未区分、仅单次实验且未做消融”的边界，没有扩大个人归因。
- 日报自动化在北京时间 08:05 触发，报告窗口也以 08:05 为固定边界；日期与范围完全由脚本决定。2026-08-19 Scheduled 已验证 Agent 能直接采用 target，完成采集、生成、校验和提交，不再受 `Last run` 元数据干扰。
- 08-18 下午 AI 写作智能体方案会已通过 supplement 进入正式日报；本机另存完整校订原文与独立解读。报告使用了已确认的人名校正，并因说话人映射冲突没有把详细 Prompt 或流程开发责任固定归给汤少坤、刘洋或陈泽。
- 当前日报没有到期欠账。W33 已按迁移期不完整周期跳过；2026-08 和 2026 年会在各自到期时同样跳过，不阻塞后续完整新口径周期。
- 已创建“扩展 LifeKernel 日报信源：项目 Git 改动与聊天历史”个人任务并分配给汤少坤，未设置截止日期；当前尚无项目级 Git/改动历史或聊天历史采集器进入正式日报链路。

## 未决事项

- 08-13 页面能否让汤少坤迅速恢复当天“重新接入团队、忙碌感与 DSH 试探”的关系和重心。
- 哪个飞书会话或载体适合作为本人主动记录入口，现有采集器能否稳定获取正文。
- 日 facts 是否应继续递归携带大量待确认项，还是减少遗留密度并在需要时通过 OKF/continuity 直接检索。
- 日报验证后，周报在个人生命管理中的独立职责是什么；月报和年报是否值得继续四级并行。
- Codex 聊天在 7 天样本中能否稳定补充“已决定但未落地、纠正、推理理由、个人想法”等飞书缺失信息，而不会带来大量探索噪声和旧状态污染。
- 哪些项目进入日报覆盖范围，各项目的仓库、非 Git 改动历史和聊天历史分别从哪里读取，以及是否需要新增账号、数据源或权限。
- 连续零活动窗口是周末真实静默、现有飞书信源覆盖不足，还是查询行为仍存在未发现缺口；当前只能确认接口完整返回，不能解释原因。

## 下一步

1. 汤少坤阅读 08-14 至 08-18 周期目录中的 `visual.html`，判断 08-14/08-17/08-18 主线是否准确、零活动窗口是否有阅读价值，以及遗留事项密度是否仍像工作汇报。
2. 根据实际阅读决定日 facts 是否继续递归携带大量待确认项，或降低遗留密度并在需要时从 OKF/continuity 检索。
3. 再决定是否对最近 7 天 Codex 聊天做一次只读结构化回放；不先建立正式采集器或新定时任务。
4. 盘点需要覆盖的项目和可用信源，为每个项目明确 Git/改动来源、聊天来源、访问边界和缺失状态；先做按日只读样本，验证能否稳定提取有用增量，再设计正式接入。

## 深入资料

- [`generate-periodic-report` skill](../../../../.agents/skills/generate-periodic-report/SKILL.md)
- [`日报内容 profile`](../../../../.agents/skills/generate-periodic-report/references/day-report.md)
- [`08-11 日事实`](../../../../feishu/logs/days/2026/08/2026-08-11/facts.md)
- [`08-11 日分析`](../../../../feishu/logs/days/2026/08/2026-08-11/analysis.md)
- [`08-13 日事实`](../../../../feishu/logs/days/2026/08/2026-08-13/facts.md)
- [`08-13 日分析`](../../../../feishu/logs/days/2026/08/2026-08-13/analysis.md)
- [`08-14 日事实`](../../../../feishu/logs/days/2026/08/2026-08-14/facts.md)
- [`08-14 日分析`](../../../../feishu/logs/days/2026/08/2026-08-14/analysis.md)
- [`08-15 日事实`](../../../../feishu/logs/days/2026/08/2026-08-15/facts.md)
- [`08-16 日事实`](../../../../feishu/logs/days/2026/08/2026-08-16/facts.md)
- [`08-17 日事实`](../../../../feishu/logs/days/2026/08/2026-08-17/facts.md)
- [`08-17 日分析`](../../../../feishu/logs/days/2026/08/2026-08-17/analysis.md)
- [`08-18 日事实`](../../../../feishu/logs/days/2026/08/2026-08-18/facts.md)
- [`08-18 日分析`](../../../../feishu/logs/days/2026/08/2026-08-18/analysis.md)
- [`自动化总账`](../../../../AUTOMATIONS.md)
- [`Codex App 自动化迁移`](lifekernel-codex-app-automations.md)
- [日报信源扩展任务](https://applink.feishu.cn/client/todo/detail?guid=fac4cd4f-3805-43d5-bf3a-f370cfb52ab9)
