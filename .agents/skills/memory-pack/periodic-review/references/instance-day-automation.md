# LifeKernel 静默日摘要

北京时间每日 23:31，`report-day` 在项目根运行：

```bash
bash .agents/skills/memory-pack/periodic-review/scripts/run_codex_automation.sh day
```

1. 选择最近一个闭合日 D：从前一日 23:30（含）到 D 日 23:30（不含）。先检查当日的 `s3://lifekernel/data/daily_log/YYYY/MM/DD/summary.md`；已存在就结束，不覆盖、不重复采集。不开启自动回补。
2. 沿 [Registry](../Registry.md) 采集登记的飞书、Codex、项目 PR/Git。用阅读器的窗口和身份核对，过滤当前自动化线程和既有排除名单；只把对话中的用户消息、明确的助手结论以及精简 PR/Git 记录交给摘要模型。保留实际缺口，来源失败不等于没有活动。
3. 生成 30–60 行 Markdown，包含项目推进、关键结论、卡点、待办线索和采集覆盖。校验标题、日期与篇幅，写入一个对象并按返回版本回读核验。日源材料只在临时目录使用，运行结束清理；本流程不上传原始快照。
4. 不创建待聊状态，不发送通知，不将日报写入 Wiki 或 Git。失败返回任务错误，不改历史日报或旧 S3 归档。

日、周脚本共用本机锁，周任务在已启动的当日日摘要之后读取。新日摘要不走 `daily_review.py`、`archive_daily.py` 或旧 seal 流程。
