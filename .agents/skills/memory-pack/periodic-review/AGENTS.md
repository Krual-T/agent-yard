# LifeKernel 的复盘约定

[信源登记](Registry.md)决定可读范围；[项目规则](../../../../AGENTS.md)和当前会话决定其他操作权限。复盘依据具体事件与结果判断变化，不以数量换算工时或成果；行文中区分本人行动、团队进展、助手判断和待确认信息。

## 日摘要

日任务处理最近闭合日。日期 D 覆盖前一日 23:30（含）至 D 日 23:30（不含），备用定时配置在 23:31 触发。[report-day](references/instance-day-automation.md)只读已登记的 Codex、飞书和项目 PR/Git，生成 30–60 行 `data/daily_log/YYYY/MM/DD/summary.md`。正文概括进展、结论、卡点和待办，Codex、PR 和 Git 原文只留回查指针。

有已取得的易逝飞书原件时，同日额外保存一个 `snapshot.tar.zst`，并在摘要中链接已核验的版本。日任务不发通知、不写 Git 或 Wiki，不保留待聊状态或日锁。错误记入任务状态，来源覆盖由摘要说明。

## 周复盘与长周期

[report-week](references/instance-automation.md)读取最近闭合周的七个日期，备用定时配置在周日 23:55 触发。脚本标明缺失日期；有材料时生成简报并用 `fayu` 配置对应的 Jarvis 机器人只邀请本人一次。邀请只含周次和接续方式。简报与成功回执存于 `data/weekly_review/YYYY/YYYY-Www/`，重试沿用同一周次幂等键。

开始或续聊时，先读周简报和本次对话，用相关项目页恢复背景，仅回查会改变解释的材料。聚焦 1–3 项值得保留、停止或新增的做法；对本人已采纳的改进写清触发条件与验证办法。等待本人明确收尾后才写 `wiki/journal/weeks/YYYY/YYYY-Www/review.md`，保留简报版本、收尾会话、证据缺口和归因。

月、年无定时采集。按本人要求直接阅读周、月 `review.md`；缺失按日期标注，已有历史日报保持原样。

## Wiki整理

周复盘收尾时，按照 [Using Wiki](../using-wiki/SKILL.md)把已核实的长期结论、明确确认的偏好和项目变化合入现有常青页，在周页链接有效更新；同时接续在研 ingest 与实验，并盘点清理已结束任务留在根目录或 `tmp/` 的过期临时产物。同一事实保留一处权威记录，拆分、合并或归档后修正入链并执行 `wiki-index ensure`。历史 `wiki/log.md`、`wiki/journal/log.md` 不追加。

## 配置

对象存储默认配置是 `~/.config/lifekernel/object-storage.json`；实例或进程环境可用 `PERIODIC_REVIEW_OBJECT_CONFIG` 指定配置文件。对象按 [RustFS 使用与维护](../../../../scripts/rustfs/README.md)回读；日摘要的工作目录随任务退出清理。
