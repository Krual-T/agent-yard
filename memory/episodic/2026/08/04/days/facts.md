---
type: Daily Fact Record
title: 2026-08-04 当日事实记录
description: '8 月 4 日，陈泽报告 `datgs-backend` #657 已合入 `develop`，揭熔阳提交了外部搜索内容写库修复 #655。团队还讨论了 SSE 重复订阅、项目协作权限、Agent 行为和产品评估。'
tags:
- report
- daily
- work
status: stable
x-lifekernel:
  period: day
  period_id: 2026-08-04
  start: 2026-08-04
  end: 2026-08-05
  coverage: complete
  profile: periodic-review/v2
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/episodic/2026/08/04/days/facts.md
  title: 2026-08-04 当日事实记录（重写前全文）
---

# 2026-08-04 当日事实记录

## 后端两项变更

陈泽 22:58 表示 #657 已合入 `develop`，涉及四处调整。

- 写作审验为 `blocked` 时，仍将风险最低的可用稿写入 `outputs/<文件名>_待完善稿.md`，说明遗留问题并确认文件存在。deep-research 的 `reports/` 稿仍属中间产物。
- `get_expired_sessions` 检查容器归属，避免容器已释放的保留会话反复进入清理列表。
- API 统一用 Gunicorn，移除 `USE_GUNICORN`、`FORCE_GUNICORN` 和开发单进程分支，直接读取 `API_WORKERS`，本地调试设 `API_WORKERS=1`。
- Sandbox 新增 mesa 3.3.1、liteparse 2.8.0，Pandoc 固定为经 SHA-256 校验的官方二进制 3.8.2。镜像需重建，部署和回归结果未知。

揭熔阳分享的 #655 在写入 PostgreSQL JSONB 前清除外部搜索结果中的 Unicode NUL，将 NaN、Infinity 转为 `null`，避免写入错误使整条对话失败。PR 补充了单元、写库和历史数据处理测试，尚无合并消息。

## SSE 与 Agent

陈泽解释，同一 revision 的订阅各自从 cursor 读取 Redis Stream，四个存活连接都收到完整结束流符合当时实现。客户端为何订阅 12 次仍待查。可能有重复挂载或计时器未清、断网后新旧连接并存、重连丢失 cursor、服务端缺少连接替换或去重。还缺请求时间、连接 ID、cursor 和前端日志来核对 `Last-Event-ID`。

潘孝权说已调整陈泽指出的不当并行行为，陈泽回复“ok”。另一处修复尚未发布，具体对应哪个案例不明。陈泽提到登录默认进入 smart chat，又请刘洋修复侧栏问题，附件缺失。潘孝权公布了后续测试入口和 PostgreSQL 配置，连通性、环境隔离和凭据轮换结果未知。

## 权限与评估

揭熔阳指出项目归属人、对话归属人和操作人可能不同，用户上下级关系也有别于项目协作关系。成员查看、发送、配置、启动任务及共享对话和结果文件的权限待定。普通用户能搜索、选择管理员创建的知识库，勾选配置却报错。陈泽因单人使用居多，暂把协作模式排在较低优先级。

覃梦媛分享《2026-07-31 DATGS 产品使用分析报告》和“审校会话筛选报告.md”，前者新增高价值用户分析并细化分类。陈泽提出结合审验系统做评估，具体指哪份材料、采用哪些指标尚未明确。

延伸阅读　[当日事实记录](/episodic/2026/08/03/days/facts.md)

[《2026-08-04 当日事实记录》的完整记录与原始材料](/archive/records/episodic/2026/08/04/days/facts.md)
