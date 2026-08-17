# 年报定时任务

使用 `$generate-periodic-report` 执行周期为 `year` 的 Codex App 年度复盘自动化，完整遵循该 skill 的“Codex App 定时执行”流程。

Scheduled 只负责在次年 1 月 2 日 12:00 后触发。年份 `YYYY` 固定覆盖当年 1 月 1 日 08:05 至次年 1 月 1 日 08:05，聚合十二份完整月报 facts；不得按实际启动时间移动窗口，也不得访问飞书补边缘数据。
