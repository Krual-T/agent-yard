# 月报定时任务

使用 `$generate-periodic-report` 执行周期为 `month` 的 Codex App 月度复盘自动化，完整遵循该 skill 的“Codex App 定时执行”流程。

Scheduled只负责在每月1日11:00后触发。月份 `YYYY-MM` 聚合当月全部日标签的已完成复盘且覆盖完整的facts，端点由脚本拼接实际日窗口；2026-10-02起日边界改为晚间23:30。遇到待聊或未finalize日报就报告依赖等待，不代写、跳日或按实际启动时间移动窗口，也不访问飞书补边缘数据。
