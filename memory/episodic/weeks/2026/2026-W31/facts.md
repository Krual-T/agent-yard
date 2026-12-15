---
type: Weekly Fact Record
title: 2026-W31 周事实记录
description: 7 月 27 至 31 日，少坤推进 DATGS 统一会话、SSE 续传与子智能体进度展示，团队同步改造 RAG 索引和写作助手 V3。历史重建后的权限异常、800 次执行的原因、发布分支切换和请假期间的具体评审分工仍待确认。
tags:
- report
- weekly
- work
status: stable
x-lifekernel:
  period: week
  period_id: 2026-W31
  start: 2026-07-27
  end: 2026-08-01
  coverage: complete
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/episodic/weeks/2026/2026-W31/facts.md
  title: 2026-W31 周事实记录（重写前全文）
- resource: "/episodic/2026/07/28/days/facts.md"
  title: "2026-07-28 当日事实记录"
- resource: "/episodic/2026/07/29/days/facts.md"
  title: "2026-07-29 当日事实记录"
- resource: "/episodic/2026/07/30/days/facts.md"
  title: "2026-07-30 当日事实记录"
- resource: "/episodic/2026/07/31/days/facts.md"
  title: "2026-07-31 当日事实记录"
---

# 2026-W31 周事实记录

### 会话迁移和进度显示

27 日少坤提交前端 #1065、后端 #641，要求成对合并后执行 `backfill_public_projection`。解决冲突后的前端 #1066 把混合智研、项目会话和写作助手统一到 Public Cell，需先部署后端。群内报告前端 708/708、后端 87/87 测试通过。历史重建后仍出现管理员看不到其他用户、附件绑定和金色版权限异常，#643、#644、#646 陆续有修复反馈。

少坤随后介绍，澄清改用 `askuserquestion` 和 LangGraph 中断，FastAPI 负责 SSE 心跳与重连，Redis Stream 保存事件。发起对话与消费事件分开，详情从 Cell 投影表分页读取。#651 允许删除等待澄清的会话，运行中的仍受保护。

子 Cell 当时已写数据库，没写 Redis。潘孝权解释，界面停在并行任务时后台仍在跑。团队讨论先轮询任务摘要和活动时间线，再接 `subagent_activity` 通知。次日群里反馈已能看到进度，统计合并主、子智能体且不展示 token。线上限制 500 次、本地 200 次，一次跑到 800 次的原因未查明。

### 检索与写作

ragservice #325 从三个测试库扩到全量共享索引。王岚鑫报告 ES 索引由 636 降至 126，期间线上检索一度受影响。#327 按用户分桶、按容量扩展，查询按 `kb_id` 隔离，#328 按知识库定位 GraphRAG 重建。他还交接了 AlgoRAG、MinerU、PDF 调度和附件解析等工作。

写作助手 V3 支持三类任务独立存储、审校修订和恢复。后端 #648、前端 #1075 分别报告通过 105、248 项测试。专报改动涉及标点、摘要密度和无依据的套话。测评包缺七月金色版和普通版，黑色版还需重跑。

### 发布与交接

当时给 `develop` 打 tag 会自动部署。30 日后端服务已报部署到测试环境，改名 `main` 的日期未定。陈泽要求停止用超级管理员账号测试，少坤请潘孝权迁移到独立账户。周五又有人反馈 VIP 管理员缺少用户管理入口、疑似能看到过多数据。少坤请假至下周五，告知刘洋可由陈泽、刘洋或潘孝权代审，尚未逐项分配。

延伸阅读　[当日事实记录](/episodic/2026/07/27/days/facts.md)

[《2026-W31 周事实记录》的完整记录与原始材料](/archive/records/episodic/weeks/2026/2026-W31/facts.md)
