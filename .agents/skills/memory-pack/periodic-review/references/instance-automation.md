# LifeKernel 的周期复盘执行

来源范围、个人目标与调度由实际 AGENTS 和 Registry 维护。新的日常与周期复盘采用 Wiki 阅读与分析流程；历史封存证据的恢复见 [个人复盘流程](evening-review.md)的历史部分。

## 取材与分析

1. 明确目标时期与主题，从相关 Wiki 恢复事实、当时目标和历史状态。先查同一主题此前的判断、改进与验证约定，复用已知材料。定位方法见 [笔记阅读](../sources/notes/README.md)。
2. 找出会改变分析的具体缺口，在 Registry 已授权范围内定点回查：决策背景查对应对话或飞书记录，实现疑点查对应 PR 和相关差异。保留引用、事件时间与观察时间；不将来源启用范围等同于每次必读范围。
3. 按 [分析办法](review-guide.md)解释自身变化，比较可能机制，区分可控因素和外部条件。已说过的内容从资料恢复，提问仅用于改变判断或行动的重要未知。
4. 在现有周期目录中写 `review.md`，普通 OKF `Note`，保留时间范围、来源、事实／解释归因、改进状态和实际缺口。持续对话为 `draft`；明确收尾或直接要求报告后整理为 `stable`。不附加 `x-lifekernel` 封存报告字段，不宣称全来源覆盖。
5. 已采纳的改进说明负责人、时机与验证办法；方法和判断原则合入现有主题 Wiki。后续相关复盘检查其效果，必要时修正原页。遵循 Using Wiki 同步、校验并提交当前作用域。

日准备与通知按 [每日流程](instance-day-automation.md)；日交流与发布使用现有 `daily_review.py` 的文档入口。历史事实／分析报告可用来定位事实和旧判断，其原来源和覆盖语义保持不变。

## 周、月、年

周复盘采用既有周六至周五窗口，月与年按完整目标周期回看。日期边界复用 `report_common` 的 `latest_completed_week`、`previous_month`、`latest_completed_year` 及 `period_window_for_id`；以 Asia/Shanghai 解释。定时入口只处理最近一个到期周期，用户指定范围时按当前请求。

直接使用该时期的相关 Wiki、既有复盘和定点回查材料，连接跨期变化。缺少日报或月报时按实际材料说明缺口，不调用旧 `prepare_period.py` 将下级完整报告作为前置条件。已存在本期 `review.md` 时先恢复，不覆盖本人补充，不重复成稿。输出位置沿用 `wiki/journal/weeks/YYYY/YYYY-Www/review.md`、`months/YYYY/YYYY-MM/review.md`、`years/YYYY/review.md`。

周复盘同时执行 [Wiki整理](../AGENTS.md#wiki整理)中的 ingest 接续、主题提炼与流水整理；月复盘执行其中的明确结项归档与已核验暂存清理。整理结果及恢复入口写在本次 review 中，正文、引用和生成导航一并验证提交。

## 中断与历史处理

阅读中断时把已读来源、现有分析和具体缺口保存在 Wiki 草稿，下一轮沿原记录接续。网络错误或无进展恢复最多重试一次；巨型材料先判断与问题的关系，选定对象与连续范围后读取，持续扩大范围仍无结论时保留未知。

历史已封存的 run、latest、archive、brief 和通知回执保留原绑定。仅在用户明确要求处理历史封存报告时使用旧采集、accept/seal、归档、facts/analysis、finalize 链路；细节分别见 [历史报告契约](okf-profile.md)、[个人复盘流程](evening-review.md)及 [来源工具](../sources/README.md)。补旧日报仍按既有暂停决定执行。
