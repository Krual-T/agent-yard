---
type: Daily Fact Record
title: 2026-09-29 当日事实记录
description: 2026-09-29 固定窗口内飞书可见活动的可追溯事实
tags: [report, daily, personal]
status: stable
generated:
  by: lifekernel-report/2
  at: 2026-09-30T08:08:23+08:00
sources:
  - id: manifest
    resource: s3://lifekernel/data/daily_log/2026/09/29/runs/20260930T080716%2B0800/manifest.json?versionId=0d839d80-720a-4f71-89e4-e10e47801c3e
  - id: calendar
    resource: s3://lifekernel/data/daily_log/2026/09/29/runs/20260930T080716%2B0800/drafts/calendar.md
  - id: doc-untitled-document
    resource: s3://lifekernel/data/daily_log/2026/09/29/runs/20260930T080716%2B0800/drafts/doc_Untitled_document.md
  - id: doc-0928
    resource: s3://lifekernel/data/daily_log/2026/09/29/runs/20260930T080716%2B0800/drafts/doc_%E5%8D%97%E7%BD%91%E6%B5%8B%E8%AF%950928.md
  - id: group-datgs
    resource: s3://lifekernel/data/daily_log/2026/09/29/runs/20260930T080716%2B0800/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md
  - id: group
    resource: s3://lifekernel/data/daily_log/2026/09/29/runs/20260930T080716%2B0800/drafts/group_%E5%BC%80%E5%8F%91%E7%BE%A4.md
  - id: minutes
    resource: s3://lifekernel/data/daily_log/2026/09/29/runs/20260930T080716%2B0800/drafts/minutes.md
  - id: p2p-jie
    resource: s3://lifekernel/data/daily_log/2026/09/29/runs/20260930T080716%2B0800/drafts/p2p_%E6%8F%AD%E7%86%94%E9%98%B3.md
  - id: p2p-deng
    resource: s3://lifekernel/data/daily_log/2026/09/29/runs/20260930T080716%2B0800/drafts/p2p_%E8%9B%8B%E7%82%92%E9%A5%AD.md
  - id: p2p-chen
    resource: s3://lifekernel/data/daily_log/2026/09/29/runs/20260930T080716%2B0800/drafts/p2p_%E9%99%88%E6%B3%BD.md
  - id: tasks
    resource: s3://lifekernel/data/daily_log/2026/09/29/runs/20260930T080716%2B0800/drafts/tasks.md
  - id: vc
    resource: s3://lifekernel/data/daily_log/2026/09/29/runs/20260930T080716%2B0800/drafts/vc.md
  - id: period-baseline
    resource: /archive/records/episodic/2026/09/28/days/facts.md
x-lifekernel:
  period: day
  period_id: 2026-09-29
  start: "2026-09-29T08:05:00+08:00"
  end: "2026-09-30T08:05:00+08:00"
  coverage: complete
  profile: periodic-review/v2
  evidence_run: "20260930T080716+0800"
---

# 2026-09-29 当日事实记录

> 时间范围: 2026-09-29 08:05 ~ 2026-09-30 08:05（不含结束时刻，Asia/Shanghai）
> 生成时间: 2026-09-30 08:08

## 主题: 南网问题从测评清单进入定位与修复

### 时间线

- **09-29 10:12-13:31** | 私聊 | 汤少坤为进入南网环境询问管理员、配置文件和服务器信息；揭熔阳随后提供了访问资料。正式事实不复述聊天中的账号、口令和服务器凭据。[与揭熔阳私聊](s3://lifekernel/data/daily_log/2026/09/29/runs/20260930T080716%2B0800/drafts/p2p_%E6%8F%AD%E7%86%94%E9%98%B3.md)
- **09-29 12:15** | DATGS 开发组 | 揭熔阳分享南网后端 PR #832，说明意图澄清新增七类任务类型、强化业务判断问题，并修复引用版 Word 中同一脚注标题与网址跨页的问题；这是团队进展，当前材料没有显示汤少坤参与该提交。[DATGS 开发组](s3://lifekernel/data/daily_log/2026/09/29/runs/20260930T080716%2B0800/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **09-29 14:48-16:15** | 私聊与云文档 | 揭熔阳告知测评文档新增问题并请汤少坤先定位原因。汤少坤在文档中分别判断：生图中断源于 `view_image` 并发调用，可复用主仓库中间件；中英文混杂属于模型问题；自拟字数可能来自 Skill 默认值；无图可能是图片地址未交接；MinIO 服务可能位于该机 9000 端口。他还追问意图澄清是否已修复、引注问题的对话地址和“没有报告”的准确含义，并提出导出三线表的线宽标准。[南网测试0928](s3://lifekernel/data/daily_log/2026/09/29/runs/20260930T080716%2B0800/drafts/doc_%E5%8D%97%E7%BD%91%E6%B5%8B%E8%AF%950928.md) [与揭熔阳私聊](s3://lifekernel/data/daily_log/2026/09/29/runs/20260930T080716%2B0800/drafts/p2p_%E6%8F%AD%E7%86%94%E9%98%B3.md)
- **09-29 16:18** | 私聊 | 汤少坤分享 [修复南网独占工具混合调用导致的任务中断](s3://lifekernel/data/daily_log/2026/09/29/runs/20260930T080716%2B0800/drafts/p2p_%E6%8F%AD%E7%86%94%E9%98%B3.md)（PR #833）；当前飞书证据只记录了 PR 链接和标题，没有独立读取代码变更或上线效果。
- **09-29 17:12-17:32** | 视频会议 | 汤少坤与揭熔阳开始讨论南网问题，会议列表保留了对应文档会议记录，但当前没有妙记，无法恢复讨论内容和决定。[与揭熔阳私聊](s3://lifekernel/data/daily_log/2026/09/29/runs/20260930T080716%2B0800/drafts/p2p_%E6%8F%AD%E7%86%94%E9%98%B3.md) [视频会议](s3://lifekernel/data/daily_log/2026/09/29/runs/20260930T080716%2B0800/drafts/vc.md) [妙记](s3://lifekernel/data/daily_log/2026/09/29/runs/20260930T080716%2B0800/drafts/minutes.md)
- **09-29 22:32-22:33** | 私聊 | 汤少坤说明百分号标题来自检索引擎并询问是否仍需修改；揭熔阳决定不改，汤少坤确认。[与揭熔阳私聊](s3://lifekernel/data/daily_log/2026/09/29/runs/20260930T080716%2B0800/drafts/p2p_%E6%8F%AD%E7%86%94%E9%98%B3.md)

### 当前状态

- 状态: 南网测评问题已经从清单进入逐项定位；独占工具混合调用中断形成了 PR，百分号标题明确不改，其余模型、意图澄清、字数默认值、图片交接、引注与格式问题仍需分别确认。[南网测试0928](s3://lifekernel/data/daily_log/2026/09/29/runs/20260930T080716%2B0800/drafts/doc_%E5%8D%97%E7%BD%91%E6%B5%8B%E8%AF%950928.md) [与揭熔阳私聊](s3://lifekernel/data/daily_log/2026/09/29/runs/20260930T080716%2B0800/drafts/p2p_%E6%8F%AD%E7%86%94%E9%98%B3.md)
- 结果或产出: 汤少坤完成一轮原因分类，提交了针对独占工具并发冲突的修复入口，并通过追问把“生图失败且没有报告”澄清为最终回答缺少失败说明，而非没有生成研究报告。[南网测试0928](s3://lifekernel/data/daily_log/2026/09/29/runs/20260930T080716%2B0800/drafts/doc_%E5%8D%97%E7%BD%91%E6%B5%8B%E8%AF%950928.md)
- 待跟进: 验证 PR #833 的实际效果；确认意图澄清修复范围、Skill 默认字数、图片地址交接、引用格式与三线表规范；当前文档还记录了政治表述、长耗时、来源立场和交付格式不统一等未闭环问题。[南网测试0928](s3://lifekernel/data/daily_log/2026/09/29/runs/20260930T080716%2B0800/drafts/doc_%E5%8D%97%E7%BD%91%E6%B5%8B%E8%AF%950928.md)

## 主题: Wiki 版本控制先排除本地 Git 路线

### 时间线

- **09-29 08:39-09:32** | 私聊 | 揭熔阳询问 Wiki 版本控制方案。汤少坤建议使用数据库控制版本，说明把 sandbox 本地目录变成 Git 仓库会影响开发；他还提出将 sandbox 存储迁至 MinIO 的备选思路，但明确表示尚未细想。汤少坤建议参考 DARPA 已实现的部分，同时说明该实现尚未跑通、可能不完善。[与揭熔阳私聊](s3://lifekernel/data/daily_log/2026/09/29/runs/20260930T080716%2B0800/drafts/p2p_%E6%8F%AD%E7%86%94%E9%98%B3.md)

### 当前状态

- 状态: 当前建议倾向数据库版本控制，本地 Git 路线因开发环境冲突被排除；MinIO 只是一项未展开的备选。[与揭熔阳私聊](s3://lifekernel/data/daily_log/2026/09/29/runs/20260930T080716%2B0800/drafts/p2p_%E6%8F%AD%E7%86%94%E9%98%B3.md)
- 结果或产出: 给出了可供 Wiki 团队继续调查的方向，并诚实标明 DARPA 参考实现尚未跑通。[与揭熔阳私聊](s3://lifekernel/data/daily_log/2026/09/29/runs/20260930T080716%2B0800/drafts/p2p_%E6%8F%AD%E7%86%94%E9%98%B3.md)
- 待跟进: 若 Wiki 团队继续采用数据库方案，需要核实 DARPA 现有实现的可运行程度和缺失环节；MinIO 路线尚未形成可比较方案。[与揭熔阳私聊](s3://lifekernel/data/daily_log/2026/09/29/runs/20260930T080716%2B0800/drafts/p2p_%E6%8F%AD%E7%86%94%E9%98%B3.md)

## 主题: 写作模型和 DARPA 任务边界得到局部澄清

### 时间线

- **09-29 10:40-10:42** | 私聊 | 陈泽介绍百炼 `deepseek-v4-pro-0813` 的价格和动态限流信息，并建议写作切换 V4；汤少坤说明当前已切的是 4.1。当前对话没有汤少坤接受写作切换建议的记录。[与陈泽私聊](s3://lifekernel/data/daily_log/2026/09/29/runs/20260930T080716%2B0800/drafts/p2p_%E9%99%88%E6%B3%BD.md)
- **09-29 17:36-17:45** | 私聊 | 汤少坤询问自己在 DARPA 是否还有其他任务，陈泽说明“对标镜鉴”和问答是同一事项，汤少坤确认。[与陈泽私聊](s3://lifekernel/data/daily_log/2026/09/29/runs/20260930T080716%2B0800/drafts/p2p_%E9%99%88%E6%B3%BD.md)

### 当前状态

- 状态: 写作模型切换仍是陈泽提出的建议，未形成汤少坤的明确决定；DARPA 的对标镜鉴与问答已被确认是同一事项，避免重复计算任务。[与陈泽私聊](s3://lifekernel/data/daily_log/2026/09/29/runs/20260930T080716%2B0800/drafts/p2p_%E9%99%88%E6%B3%BD.md)
- 结果或产出: 模型现状和任务边界各澄清了一处，但都没有新增可独立验证的交付结果。[与陈泽私聊](s3://lifekernel/data/daily_log/2026/09/29/runs/20260930T080716%2B0800/drafts/p2p_%E9%99%88%E6%B3%BD.md)
- 待跟进: 写作是否改用 V4 仍需结合上一日已经提出的稳定性与写作质量评估再决定。[与陈泽私聊](s3://lifekernel/data/daily_log/2026/09/29/runs/20260930T080716%2B0800/drafts/p2p_%E9%99%88%E6%B3%BD.md) [上一日事实](/archive/records/episodic/2026/09/28/days/facts.md)

## 零散事实

- **09-29 10:07-11:37** | 私聊与云文档 | 汤少坤邀请邓采方通话，创建并分享一份未命名文档，随后发送 MinerU 与 RAGService 的本地端口到外部服务地址映射；文档采集时正文仅有标题标记，无法恢复通话内容或文档用途。[与邓采方私聊](s3://lifekernel/data/daily_log/2026/09/29/runs/20260930T080716%2B0800/drafts/p2p_%E8%9B%8B%E7%82%92%E9%A5%AD.md) [未命名文档](s3://lifekernel/data/daily_log/2026/09/29/runs/20260930T080716%2B0800/drafts/doc_Untitled_document.md)
- **09-29 18:51** | DATGS 开发组 | 邓采方分享审验队列重构 PR #834：材料解析和输入快照准备前置，材料就绪后再申请全局审验名额，并细分 `preparing`、`queued`、`running` 状态；这是团队进展，当前材料没有显示汤少坤参与该提交。[DATGS 开发组](s3://lifekernel/data/daily_log/2026/09/29/runs/20260930T080716%2B0800/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)

## 数据覆盖与缺口

- 本次证据事务标记为完整，正式 draft 来源为飞书消息、文档、日历、任务、会议与妙记；没有项目对话或 DATGS Git 事件草稿，因此本文不据此判断这些来源范围内没有活动。[证据清单](s3://lifekernel/data/daily_log/2026/09/29/runs/20260930T080716%2B0800/manifest.json?versionId=0d839d80-720a-4f71-89e4-e10e47801c3e)
- 日历、任务和妙记均未采集到记录；会议列表有三条未命名会议，但缺少精确时间和妙记，无法恢复通话与会议决定。[日历](s3://lifekernel/data/daily_log/2026/09/29/runs/20260930T080716%2B0800/drafts/calendar.md) [任务](s3://lifekernel/data/daily_log/2026/09/29/runs/20260930T080716%2B0800/drafts/tasks.md) [视频会议](s3://lifekernel/data/daily_log/2026/09/29/runs/20260930T080716%2B0800/drafts/vc.md) [妙记](s3://lifekernel/data/daily_log/2026/09/29/runs/20260930T080716%2B0800/drafts/minutes.md)
- 云文档搜索按小时筛选，边界附近活动可能来自相邻窗口；“南网测试0928”没有上一份可比快照，正文摘录不能视为当日新增内容。[证据清单](s3://lifekernel/data/daily_log/2026/09/29/runs/20260930T080716%2B0800/manifest.json?versionId=0d839d80-720a-4f71-89e4-e10e47801c3e) [南网测试0928](s3://lifekernel/data/daily_log/2026/09/29/runs/20260930T080716%2B0800/drafts/doc_%E5%8D%97%E7%BD%91%E6%B5%8B%E8%AF%950928.md)
- 部分群聊和私聊只有图片，文档评论中的图片也缺少可用本地锚点；这些材料没有被转写，不能用于恢复问题细节、会议内容或晚间开发群上下文。[开发群](s3://lifekernel/data/daily_log/2026/09/29/runs/20260930T080716%2B0800/drafts/group_%E5%BC%80%E5%8F%91%E7%BE%A4.md) [南网测试0928](s3://lifekernel/data/daily_log/2026/09/29/runs/20260930T080716%2B0800/drafts/doc_%E5%8D%97%E7%BD%91%E6%B5%8B%E8%AF%950928.md)
