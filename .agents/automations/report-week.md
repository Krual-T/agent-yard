# 周报定时任务

使用 `$generate-periodic-report` 执行周期为 `week` 的 Codex App 工作周复盘自动化，完整遵循该 skill 的“Codex App 定时执行”流程。

Scheduled只负责在周六10:00后触发。每个 `YYYY-WNN` 聚合周六至周五七份已完成复盘且覆盖完整的日报facts，端点由脚本拼接实际日窗口；2026-10-02起日边界改为晚间23:30。遇到待聊或未finalize日报就报告依赖等待，不代写、跳日或按实际启动时间移动窗口，不访问飞书补边缘数据。
