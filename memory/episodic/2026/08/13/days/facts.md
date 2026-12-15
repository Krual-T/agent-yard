---
type: Daily Fact Record
title: 2026-08-13 当日事实记录
description: 少坤与陈泽商定先熟悉近期变更，并展示了 DeepSeek Harness 在 LifeKernel 中的查询过程。演示前团队发现 Sandbox 容器池与 Docker 实例数量不符，潘孝权提出修复，刘洋同时公布了 Codex 周额度规则。
tags:
- report
- daily
- personal
status: stable
x-lifekernel:
  period: day
  period_id: 2026-08-13
  start: 2026-08-13
  end: 2026-08-14
  coverage: complete
  profile: periodic-review/v2
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/episodic/2026/08/13/days/facts.md
  title: 2026-08-13 当日事实记录（重写前全文）
---

# 2026-08-13 当日事实记录

### 两次联系陈泽

凌晨，少坤担心自己忘了开会，问陈泽前一天有没有改成线下同步。陈泽说他外出开会后，其他人也没开。他当时还在加班，打算有空再聊。少坤提出“这几天先熟悉一下变更”，陈泽同意了。

晚上 23:34，少坤又问陈泽有没有空，说“最近好像有点太忙了”。陈泽正在改东西，发来一张几个人对着电脑工作的照片。少坤问要不要帮忙，陈泽说暂时不用。两人又聊了几句照片里的贴纸，没谈到工作交接。

### 在 LifeKernel 里试用 DSH

凌晨少坤告诉陈泽“DeepSeek-V4-Pro-0813 出来了”。深夜他又发来 DeepSeek Harness 的界面截图，工作区是 `LifeKernel`，会话名为“dsh官方使用文档查询”。调用过程显示 DSH 查询了本地安装目录、README 和参考文档。这次试用尚未比较它和 Codex 的准确性、速度或权限控制。

### 演示前的 Sandbox 故障

陈泽转发了一个工具不断重试的 Agent Chat 案例。潘孝权发现容器池显示 `pool_size=8`、`active_sessions=8`，Docker 实际却只有一个实例，怀疑多进程间的状态不一致导致了重试。次日要演示，陈泽把问题定为 P0，要求上线前先通知他。他也提到自己可能修过这个问题，但修复尚未上线。

潘孝权下午介绍了针对多进程状态一致性的 PR #680，另把其他持续性错误引发的重复执行和刷屏列为待办。晚间的 PR #679 涉及工作区目录和文件按名称排序、中东平台英文映射，以及 `outputs` 中看不到文件的问题。陈泽两次发图反馈，潘孝权对第一张回复“可以了”，具体解决了哪项问题还不清楚。两份 PR 都缺合并、上线和实际案例复测结果。

### Codex 周额度

刘洋宣布，为给线上“金色版本”留足额度，Codex 暂按每人每周 800 美元限额使用，不足时视剩余总额度追加。公告没有说明何时起算、怎样查询消耗或申请追加。

延伸阅读　[当日事实记录](/episodic/2026/08/12/days/facts.md)

[《2026-08-13 当日事实记录》的完整记录与原始材料](/archive/records/episodic/2026/08/13/days/facts.md)
