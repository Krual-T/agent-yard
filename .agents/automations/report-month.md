# 月报定时任务

使用 `$generate-periodic-report` 执行周期为 `month` 的 Codex App 月度复盘自动化，完整遵循该 skill 的“Codex App 定时执行”流程。

Scheduled 只负责在每月 1 日 11:00 后触发。月份 `YYYY-MM` 固定覆盖当月 1 日 08:05 至次月 1 日 08:05，聚合该范围内完整日报 facts；不得按实际启动时间移动窗口，也不得访问飞书补边缘数据。
