# 周报定时任务

使用 `$generate-periodic-report` 执行周期为 `week` 的 Codex App 工作周复盘自动化，完整遵循该 skill 的“Codex App 定时执行”流程。

Scheduled 只负责在周六 10:00 后触发。每个 `YYYY-WNN` 目标的覆盖范围由脚本固定为前一周六 08:05 至本周六 08:05，聚合周六至周五七份完整日报 facts；不得按实际启动时间移动窗口，也不得访问飞书补边缘数据。
