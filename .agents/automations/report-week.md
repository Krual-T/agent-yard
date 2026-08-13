# 周报定时任务

使用 `$generate-periodic-report` 执行 Codex App 工作周复盘自动化。完整遵循该 skill 的“Codex App 定时执行”，周期为 `week`。不要运行旧 systemd 回退脚本或任何 `codex exec`。处理全部到期 `targets`；若出现 `blocked`，完成它之前的目标后明确报告缺失日报。
