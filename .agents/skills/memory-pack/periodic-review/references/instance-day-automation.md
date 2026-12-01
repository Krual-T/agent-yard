# 每日静默日摘要

从项目根运行：

```bash
bash .agents/skills/memory-pack/periodic-review/scripts/run_codex_automation.sh day
```

默认选最近闭合日；手动检查可在 `day` 后指定已闭合的 `YYYY-MM-DD`。从登记来源整理 30–60 行 `summary.md`，有易逝飞书原件才另外保存同日单个 `snapshot.tar.zst`。对象均按版本回读；同日已有合格摘要时直接退出。来源缺失写入覆盖说明；存储或输出格式失败由调度器记录。日任务不发通知、不建待聊、不写 Wiki。
