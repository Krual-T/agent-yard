# 每周人工复盘

## 定时准备

```bash
bash .agents/skills/memory-pack/periodic-review/scripts/run_codex_automation.sh week
```

默认选择最新闭合的 ISO 周（周一至周日）；也可在 `week` 后明确指定已闭合的 `YYYY-Www`。脚本直接读取七天的 RustFS `summary.md`，列出缺失日期，按进展、时间分布、卡点和建议沉淀形成简报。有材料时发送一次飞书邀请，成功后保存回执。定时调用不写 Wiki。

## 人工复盘和成稿

从项目根执行以下命令；把示例周次、文稿路径和会话地址换为实际值：

```bash
review=.agents/skills/memory-pack/periodic-review/scripts/review_cycle.py
uv run --locked python "$review" show-week --week 2026-W48
uv run --locked python "$review" publish-week --week 2026-W48 \
  --document tmp/periodic-review/review.md --conversation conversation://codex/实际收尾会话 --closed-by-user
```

先读简报和相关 Wiki 再接续对话。只在本人明确收尾后调用 `publish-week`；文稿采用稳定 OKF `Note`，带简报的版本 URI 和收尾会话。发布到 `wiki/journal/weeks/YYYY/YYYY-Www/review.md`，随后按 [Wiki整理](../AGENTS.md#wiki整理)蒸馏长期结论。

月复盘直接读当月涉及的周 `review.md`，年复盘直接读当年的月 `review.md`；说明缺项，不触发日报、通知或补齐操作。
