# 日报定时任务

使用 `$generate-periodic-report` 执行周期为 `day` 的 Codex App 日报自动化，完整遵循该 skill 的“Codex App 定时执行”流程。

该任务固定安排在 `Asia/Shanghai` 08:05 或更晚，避免 Codex App 在本地凌晨仍注入前一 UTC 日期。若需要调整到 08:00 之前，必须先用一次真实计划运行确认 Agent 的系统日期、本机 `date` 和 `list_due_periods.py` 的 `today` 一致。
