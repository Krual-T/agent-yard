---
type: Daily Fact Record
title: 2026-09-22 当日事实记录
description: 2026-09-22 固定窗口内飞书可见活动的可追溯事实
tags: [report, daily, personal]
status: stable
generated:
  by: lifekernel-report/2
  at: 2026-09-23T08:09:46+08:00
sources:
  - id: manifest
    resource: s3://lifekernel/data/daily_log/2026/09/22/runs/20260923T080753%2B0800/manifest.json?versionId=74ffa744-8fa8-4e4a-992f-d75b1e8fbc10
  - id: calendar
    resource: s3://lifekernel/data/daily_log/2026/09/22/runs/20260923T080753%2B0800/drafts/calendar.md
  - id: group-datgs
    resource: s3://lifekernel/data/daily_log/2026/09/22/runs/20260923T080753%2B0800/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md
  - id: group-dev
    resource: s3://lifekernel/data/daily_log/2026/09/22/runs/20260923T080753%2B0800/drafts/group_%E5%BC%80%E5%8F%91%E7%BE%A4.md
  - id: minutes
    resource: s3://lifekernel/data/daily_log/2026/09/22/runs/20260923T080753%2B0800/drafts/minutes.md
  - id: p2p-liuyang
    resource: s3://lifekernel/data/daily_log/2026/09/22/runs/20260923T080753%2B0800/drafts/p2p_%E5%88%98%E6%B4%8B.md
  - id: p2p-chenze
    resource: s3://lifekernel/data/daily_log/2026/09/22/runs/20260923T080753%2B0800/drafts/p2p_%E9%99%88%E6%B3%BD.md
  - id: tasks
    resource: s3://lifekernel/data/daily_log/2026/09/22/runs/20260923T080753%2B0800/drafts/tasks.md
  - id: vc
    resource: s3://lifekernel/data/daily_log/2026/09/22/runs/20260923T080753%2B0800/drafts/vc.md
  - id: period-baseline
    resource: /archive/records/episodic/2026/09/21/days/facts.md
x-lifekernel:
  period: day
  period_id: 2026-09-22
  start: "2026-09-22T08:05:00+08:00"
  end: "2026-09-23T08:05:00+08:00"
  coverage: complete
  profile: periodic-review/v2
  evidence_run: "20260923T080753+0800"
---

# 2026-09-22 当日事实记录

> 时间范围: 2026-09-22 08:05 ~ 2026-09-23 08:05（不含结束时刻，Asia/Shanghai）
> 生成时间: 2026-09-23 08:09

## 主题: 写作研究链从范围说明进入案例反馈

### 时间线

- **09-22 17:10–17:17** | DATGS 开发组、视频会议 | 陈泽询问撰写模块如何实现 deep research，汤少坤随即确认是否通话；会议列表记录了 17:17 左右的一场未命名会议，但没有妙记或会议内容，无法恢复具体交流结论。[开发组](s3://lifekernel/data/daily_log/2026/09/22/runs/20260923T080753%2B0800/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md) [会议](s3://lifekernel/data/daily_log/2026/09/22/runs/20260923T080753%2B0800/drafts/vc.md) [妙记](s3://lifekernel/data/daily_log/2026/09/22/runs/20260923T080753%2B0800/drafts/minutes.md)
- **09-22 20:17–21:18** | 与陈泽私聊 | 汤少坤确认内参体裁已改称专报，并表示可以开始优化专报；随后反馈两端对齐的版式效果不佳，倾向采用社科材料常见的左对齐。他还称运行了两个案例，其中一个再次出现大量“而非”表达，另一个没有出现。陈泽据此建议继续使用 DeepSeek V4 Pro；材料没有显示配置已经切换。[私聊](s3://lifekernel/data/daily_log/2026/09/22/runs/20260923T080753%2B0800/drafts/p2p_%E9%99%88%E6%B3%BD.md)
- **09-22 21:13** | DATGS 开发组 | 汤少坤分享[“完善写作研究链路与皮书分阶段运行机制”](s3://lifekernel/data/daily_log/2026/09/22/runs/20260923T080753%2B0800/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)（PR #795），说明模型分工、流式 usage、限额重试、并发委派格式、引用与图表反馈、篇幅及阶段产物校验、皮书阶段路由和意图合同等范围。该完成范围来自本人发布的 PR 摘要，日报没有读取代码平台或 Git，不能独立确认代码差异、合并或部署状态。

### 当前状态

- 状态: 相比上一窗口主要汇总重构范围，今天已经出现来自真实案例的语言与排版反馈，并把模型选择重新拉回实际输出质量；但一个案例仍重复出现“而非”，模型切换和左对齐调整都没有可观察的落地记录。[上期事实](/archive/records/episodic/2026/09/21/days/facts.md) [私聊](s3://lifekernel/data/daily_log/2026/09/22/runs/20260923T080753%2B0800/drafts/p2p_%E9%99%88%E6%B3%BD.md)
- 结果或产出: 一份新的 PR 范围说明，以及专报命名、正文对齐方式和模型选择的具体反馈线索。[开发组](s3://lifekernel/data/daily_log/2026/09/22/runs/20260923T080753%2B0800/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md) [私聊](s3://lifekernel/data/daily_log/2026/09/22/runs/20260923T080753%2B0800/drafts/p2p_%E9%99%88%E6%B3%BD.md)
- 待跟进: 明确写作主模型的最终配置，用同一案例复核“而非”表达、版式对齐和阶段交接；当前证据不足以判断 PR #795 已合并或案例问题已关闭。[开发组](s3://lifekernel/data/daily_log/2026/09/22/runs/20260923T080753%2B0800/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md) [私聊](s3://lifekernel/data/daily_log/2026/09/22/runs/20260923T080753%2B0800/drafts/p2p_%E9%99%88%E6%B3%BD.md)

## 主题: 百炼模型差异暴露配置与输出稳定性问题

### 时间线

- **09-22 19:33–20:07** | 与陈泽私聊 | 汤少坤排查百炼调用问题时，先怀疑额度或 Key 配置，随后确认 DeepSeek V4 Pro 与 V4.1 Flash 使用不同模型标识和细分配额。他表示此前没有意识到配额需要按模型区分。[私聊](s3://lifekernel/data/daily_log/2026/09/22/runs/20260923T080753%2B0800/drafts/p2p_%E9%99%88%E6%B3%BD.md)
- **09-22 20:27–20:40** | 开发群 | 汤少坤报告阿里云 DeepSeek 在关闭思考后仍偶发输出不完整的思考块，具体表现为标签缺少起始标记；陈泽建议核对 `enable_thinking` 的布尔值类型。汤少坤称其他位置未出现同类情况，因此影响范围尚不明确。[开发群](s3://lifekernel/data/daily_log/2026/09/22/runs/20260923T080753%2B0800/drafts/group_%E5%BC%80%E5%8F%91%E7%BE%A4.md)

### 当前状态

- 状态: 模型调用问题已从笼统的“百炼是否没额度”收敛为模型标识、细分配额和思考参数三个检查面；不完整思考块仍是偶发现象，尚无根因结论。[私聊](s3://lifekernel/data/daily_log/2026/09/22/runs/20260923T080753%2B0800/drafts/p2p_%E9%99%88%E6%B3%BD.md) [开发群](s3://lifekernel/data/daily_log/2026/09/22/runs/20260923T080753%2B0800/drafts/group_%E5%BC%80%E5%8F%91%E7%BE%A4.md)
- 待跟进: 固定模型标识和参数类型后复现异常，并将模型配额检查纳入部署或运行配置核对；本窗口没有后续验证结果。[私聊](s3://lifekernel/data/daily_log/2026/09/22/runs/20260923T080753%2B0800/drafts/p2p_%E9%99%88%E6%B3%BD.md) [开发群](s3://lifekernel/data/daily_log/2026/09/22/runs/20260923T080753%2B0800/drafts/group_%E5%BC%80%E5%8F%91%E7%BE%A4.md)

## 主题: 完整 API Key 再次通过聊天传递

### 时间线

- **09-22 19:35–19:37** | 与陈泽私聊 | 在排查百炼调用时，汤少坤把两项完整 DashScope API Key 直接发进聊天，对方随后也复述了其中一项。正式日报不复写任何凭据；本窗口没有看到撤回、禁用或轮换记录。[私聊](s3://lifekernel/data/daily_log/2026/09/22/runs/20260923T080753%2B0800/drafts/p2p_%E9%99%88%E6%B3%BD.md)

### 当前状态

- 状态: 动态鉴权信息已进入聊天记录和本机不可变证据层，且至少一项被重复发送；这些 Key 是否仍有效未知。[私聊](s3://lifekernel/data/daily_log/2026/09/22/runs/20260923T080753%2B0800/drafts/p2p_%E9%99%88%E6%B3%BD.md)
- 待跟进: 立即确认并轮换聊天中出现的两项 Key，检查近期调用记录，并把后续排障改为只传变量名、报错和脱敏标识。[私聊](s3://lifekernel/data/daily_log/2026/09/22/runs/20260923T080753%2B0800/drafts/p2p_%E9%99%88%E6%B3%BD.md)

## 主题: DARPA 两个变更明确保持 WIP

### 时间线

- **09-22 10:32–10:33** | 与刘洋私聊 | 刘洋分别询问 DARPA 后端 PR #27 和全栈 PR #3 是否需要合并，汤少坤均明确答复暂不合并，原因是仍处于 WIP。[私聊](s3://lifekernel/data/daily_log/2026/09/22/runs/20260923T080753%2B0800/drafts/p2p_%E5%88%98%E6%B4%8B.md)

### 当前状态

- 状态: 上一窗口尚未跑通的 DARPA/RAG 工作没有被误当作可合并成果；两个相关变更继续保持 WIP，实际运行状态仍待确认。[上期事实](/archive/records/episodic/2026/09/21/days/facts.md) [私聊](s3://lifekernel/data/daily_log/2026/09/22/runs/20260923T080753%2B0800/drafts/p2p_%E5%88%98%E6%B4%8B.md)
- 待跟进: 在端到端链路和验收条件明确后再决定合并，不应以代码已存在替代运行验证。[私聊](s3://lifekernel/data/daily_log/2026/09/22/runs/20260923T080753%2B0800/drafts/p2p_%E5%88%98%E6%B4%8B.md)

## 零散事实

- **09-22 12:24–12:58** | DATGS 开发组 | 汤少坤询问搜索是否本就独立、是否要供外包使用；揭熔阳说明计划将其拆成可被多个场景复用的独立微服务。该对话说明了团队意图，没有形成汤少坤负责的实施承诺。[开发组](s3://lifekernel/data/daily_log/2026/09/22/runs/20260923T080753%2B0800/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **09-22 18:56–19:14** | 与刘洋私聊 | 汤少坤询问 Codex 额度消耗是否与自己近期使用有关，刘洋称团队总体消耗较高、新账号购买受限且购买旧账号存在安全风险；双方没有形成资源分配决定。[私聊](s3://lifekernel/data/daily_log/2026/09/22/runs/20260923T080753%2B0800/drafts/p2p_%E5%88%98%E6%B4%8B.md)
- **09-22 11:28** | DATGS 开发组 | 陈泽提醒下午白山演示期间不要操作正式环境相关服务器；材料没有记录汤少坤随后对正式环境执行操作。[开发组](s3://lifekernel/data/daily_log/2026/09/22/runs/20260923T080753%2B0800/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)

## 数据覆盖与缺口

- 采集合同下的飞书来源成功封存；项目对话与 DATGS Git 的发布状态仍为 `pending-acceptance`，本日报的 `complete` 只表示当前启用来源采集完成，不代表代码差异、PR 合并、部署和全天生活均被完整观察。[manifest](s3://lifekernel/data/daily_log/2026/09/22/runs/20260923T080753%2B0800/manifest.json?versionId=74ffa744-8fa8-4e4a-992f-d75b1e8fbc10)
- 日历和任务为空；会议列表只有一场未命名会议，妙记为空，因此无法恢复 17:17 通话内容。[日历](s3://lifekernel/data/daily_log/2026/09/22/runs/20260923T080753%2B0800/drafts/calendar.md) [任务](s3://lifekernel/data/daily_log/2026/09/22/runs/20260923T080753%2B0800/drafts/tasks.md) [会议](s3://lifekernel/data/daily_log/2026/09/22/runs/20260923T080753%2B0800/drafts/vc.md) [妙记](s3://lifekernel/data/daily_log/2026/09/22/runs/20260923T080753%2B0800/drafts/minutes.md)
- 聊天图片未统一转写，群内 PR、模型行为和团队改动均主要来自参与者陈述；正式事实已排除聊天中出现的完整凭据。[manifest](s3://lifekernel/data/daily_log/2026/09/22/runs/20260923T080753%2B0800/manifest.json?versionId=74ffa744-8fa8-4e4a-992f-d75b1e8fbc10)
