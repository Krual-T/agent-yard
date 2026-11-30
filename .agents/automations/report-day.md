# 静默日摘要定时入口

读取 [每日摘要流程](../skills/memory-pack/periodic-review/references/instance-day-automation.md)，在项目根执行 `bash .agents/skills/memory-pack/periodic-review/scripts/run_codex_automation.sh day`。结束后不生成到期提醒、不发飞书、不建待聊、不写 Wiki 或 Git；失败仅保留任务的错误状态。
