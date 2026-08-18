# 日报定时任务

使用 `$generate-periodic-report` 执行周期为 `day` 的 Codex App 日报自动化，完整遵循该 skill 的“Codex App 定时执行”流程。

该任务按 `Asia/Shanghai` 的固定窗口契约运行。日报标签 `D` 始终覆盖 `[D 08:05, D+1 08:05)`；实际触发晚一两分钟不改变范围。目标只能采用 `list_due_periods.py` 返回的已闭合 `targets`，并将它视为最终时间判定。Automation 标头中的 `Last run` 是上一次执行时间，不是当前日期；不得用它、会话创建日期或 Agent 对“今天/昨天”的解释重新判断 target 是否闭合，更不得据此否决脚本结果。

如果 `feishu/logs` 只有最早 target 的已完成证据事务未提交，先运行 `collect_day.py --date <target> --resume-only`。只有该命令成功返回与窗口一致的 runtime JSON 时才允许续跑；否则保持现场并停止。
