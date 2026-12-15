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

## Mneme 独占样例

明确指定 Mneme 样例时，先读 [using-mneme 的接续与回顾](../../using-mneme/references/continuity.md)。简报、来源和通知只用本例提供的材料与模拟回执。列出已整理和待确认事项，逐条写明依据、影响的入口和怎样找回。本人明确收尾后，用与正式周报相同的日期、简报版本和收尾对话核对周稿。

隔离测试可用模拟存储调用 `plan_mneme_week`。命令行的 `plan-mneme-week` 与 `publish-week` 参数相同，会按实例配置读取简报。它返回拟新增的周页，状态为 `proposed`。先查周页是否存在，核实后把周页、发生变化的认识和近期摘要放在同一批 `mneme_save_pages` 中。新建页用空版本，现有页用刚读到的版本。冲突时重新读取相关页面，核对并行修改。保存后按周次和改进事项分别检索，确认能从长期认识回到本周的依据。样例流程只写指定的样例包。
