# 月报定时任务

使用 `$generate-periodic-report` 执行 Codex App 月度复盘自动化。完整遵循该 skill 的“Codex App 定时执行”，周期为 `month`。不要运行旧 systemd 回退脚本或任何 `codex exec`。处理全部到期 `targets`；自动化启用前的 `skipped_initial_incomplete` 只披露，不擅自补写。
