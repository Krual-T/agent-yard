---
type: Daily Fact Record
title: 2026-09-03 当日事实记录
description: '少坤发布后端 PR #731，取消附件公开数据中的环境相关下载地址，并为历史消息增加清理迁移。他还试改了写作 Prompt，刘洋则报告批注与候选改稿交互已合入 develop。'
tags:
- report
- daily
- personal
status: stable
x-lifekernel:
  period: day
  period_id: 2026-09-03
  start: 2026-09-03 08:05:00+08:00
  end: 2026-09-04 08:05:00+08:00
  coverage: complete
  profile: periodic-review/v2
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/episodic/2026/09/03/days/facts.md
  title: 2026-09-03 当日事实记录（重写前全文）
---

# 2026-09-03 当日事实记录

## 附件下载改由 ID 定位

少坤在 test 环境点开既有附件时下载失败。潘孝权刚上传的文件一度能下，刷新后也失败了。两人发现刚上传时拿的是本地缓存，刷新后才请求远端。少坤转述 Codex 的判断，下载路径多了 `/api` 前缀。域名访问有 Nginx 代理这一段路径，直连 IP 就会出错。

潘孝权提议前端按附件 ID 下载，少坤同意移除后端返回的 URL。晚间发布的 #731 从用户消息快照及附件上传、列表、详情响应中去掉 `download_url`，保留身份与元数据。前端用 `thread_id` 或 `upload_session_id` 搭配 `attachment_id` 调既有下载接口。迁移 `20260903_0002` 清理历史消息 URL，PR 还补了公开数据、HTTP 接口和 PostgreSQL 迁移回归测试。当晚合入与部署情况未明，旧消息和上传会话都还要在域名、直连 IP 下试下载。

## 写作措辞和批注

陈泽说 dfiy 中长篇、短篇常用“不是、而是”，建议给 Prompt 加补丁。少坤说在自己的日常对话里试过，频率反而上升。考虑到模型不同，他在 13:52 确认已改当前场景，尚无前后样本和频率统计。下午他还拿到了陈泽自用的 Codex Skill。

刘洋深夜报告 #1155 已合入 develop。成稿正文高亮批注，宽屏右侧按原文位置排列，可前后跳转。改稿时保留批注显示、禁用划词，正文引用改为上标编号，候选对照也增加了前后导航。少坤尚未复验。稍早陈泽另请少坤次日处理一个 Bug，日志链接和图片之外缺少可读的错误描述。

## 团队夜间讨论

潘孝权发布 RAG #329，为审验 PDF 单设 MinerU 解析流程，解析模式和非知识库逻辑仍在调整。开发群另有成员报告 Codex 短暂中断，约 23:25 恢复，期间讨论了金色版本失败时切换 DeepSeek 的做法。刘洋提到 SLA 降至 41%，没有说明统计时段和算法。

延伸阅读　[当日事实记录](/episodic/2026/09/02/days/facts.md)

[《2026-09-03 当日事实记录》的完整记录与原始材料](/archive/records/episodic/2026/09/03/days/facts.md)
