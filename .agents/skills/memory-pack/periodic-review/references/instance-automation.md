# LifeKernel 每周复盘

## 定时准备

北京时间每周日 23:55，`report-week` 在项目根执行：

```bash
bash .agents/skills/memory-pack/periodic-review/scripts/run_codex_automation.sh week
```

脚本按 ISO 周次取最近已闭合周的周一至周日，逐天直读日摘要。有文档时将进展、时间分布、卡点和建议沉淀清单汇为一份简报；时间分布只写有证据的日期或活跃日，不估算工时。简报逐日列出日摘要的版本链接或“缺少日摘要”。无权限、连接失败或格式异常会报错；七天全无时不生成简报或通知，可以等日摘要恢复后再运行。

简报保存到 `s3://lifekernel/data/weekly_review/YYYY/YYYY-Www/brief.md`。回读验收后，通过账号表登记的 `work-report` bot 只给本人发一次邀请，保存 `notified.json` 回执。重复运行复用原简报和回执；发送失败沿同一幂等键重试。定时器不会写 Wiki 草稿或代替本人收尾。月、年回顾只按本人需求发起。

## 人工复盘和成稿

1. 按邀请指定的周次在项目根运行：

   ```bash
   uv run --locked python .agents/skills/memory-pack/periodic-review/scripts/review_cycle.py show-week --week 2026-W48
   ```

   先检查返回的 `document` 是否已成稿，再读 `brief` 和真正影响判断的原始材料；`brief_uri` 是报告所引用的版本。只有用户未指定周次、无未完对话且意图明确时才用默认最近闭合周。
2. 沿 [分析办法](review-guide.md)和原对话接续。保留事实、助手判断、本人补充及具体缺口的边界。沉默、离开或结束某个话题不算收尾。中断时用原对话和周简报恢复，不预写正式周页。
3. 本人明确收尾后，在临时位置起草普通 OKF `Note`，标题带周次，设置 `status: stable`，在 `sources` 中保留 `brief_uri` 与真实收尾 `conversation://` 来源。正文写本周变化、卡点、确认的改进与验证时机；保留实际覆盖范围。然后用下方入口创建 `wiki/journal/weeks/YYYY/YYYY-Www/review.md`，已有页面不覆盖：

   ```bash
   uv run --locked python .agents/skills/memory-pack/periodic-review/scripts/review_cycle.py publish-week \
     --week 2026-W48 --document /临时路径/review.md \
     --conversation conversation://实际收尾会话 --closed-by-user
   ```

4. 按 [Wiki 整理](../AGENTS.md#wiki整理)把已核实的结论、本人确认的长期偏好及项目状态合入权威常青页。在周复盘中链接这些页面，运行 `wiki-index ensure` 并按当前任务授权处理 Git。旧日报、旧周报和对象归档照原入口回查，不从新摘要逆向重建。

## 调度切换

生产入口由 [Codex Yard 的 Scheduled](../../../../../wiki/projects/codex-yard/independent-scheduling.md)管理。切换时保留已登记的项目、模型和运行历史；日任务设为每日 23:31，周任务设为周日 23:55，时区 `Asia/Shanghai`。Yard 任务不另附通知，由周脚本负责唯一一次外部提醒。暂停月、年任务；同一台机器只启用一套调度。仓库的 systemd 日、周样板为可选入口，本次工作区验证不更新生产 Yard、Codex App 或用户 systemd 配置。
