# 每周人工复盘

## 定时准备

```bash
bash .agents/skills/memory-pack/periodic-review/scripts/run_codex_automation.sh week
```

默认选择最新闭合的 ISO 周（周一至周日）；也可在 `week` 后明确指定已闭合的 `YYYY-Www`。脚本直接读取七天的 RustFS `summary.md`，列出缺失日期，按进展、时间分布、卡点和建议沉淀形成简报。有材料时发送一次飞书邀请，成功后保存回执。定时调用不写 Mneme。

## 人工复盘和成稿

从项目根执行以下命令；把示例周次、文稿路径和会话地址换为实际值：

```bash
review=.agents/skills/memory-pack/periodic-review/scripts/review_cycle.py
uv run --locked python "$review" show-week --week 2026-W48
uv run --locked python "$review" plan-mneme-week --week 2026-W48 \
  --document tmp/periodic-review/review.md --conversation conversation://codex/实际收尾会话 --closed-by-user
```

先读简报和相关 Mneme 再接续对话。只在本人明确收尾后调用 `plan-mneme-week`；文稿采用稳定 OKF `Note`，带简报的版本 URI 和收尾会话。目标路径为 `memory/episodic/weeks/YYYY/YYYY-Www/review.md`，随后按 [记忆整理](../AGENTS.md#记忆整理)蒸馏长期结论。

月复盘直接读当月涉及的周 `review.md`，年复盘直接读当年的月 `review.md`；说明缺项，不触发日报、通知或补齐操作。

命令只生成 proposed 方案。用 mneme_read_page 确认目标，按 [using-mneme](../../using-mneme/SKILL.md) 将周页、近期入口与相关认识在同一批 mneme_save_pages 中保存。已有页面按实际版本合并，冲突时重读，保留其他会话的修改。保存后核对来源和检索结果。
