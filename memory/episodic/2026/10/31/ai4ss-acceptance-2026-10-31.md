---
type: Note
title: AI4SS 10月31日集成与续验记录
description: AI4SS 首轮真实会话集成跑通了研究创建、运行中干预、暂停继续、定点重发、跨重启恢复和同项目成果复用。续验还揭示了上下文压缩、事件断流及开发环境共用数据库带来的问题。
tags:
- wiki-curation
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/datgs/ai4ss/acceptance-2026-10-31.md
  title: AI4SS 10月31日集成与续验记录（重写前全文）
- resource: "/semantic/entities/projects/datgs/ai4ss/frontend-deployment-2026-10.md"
  title: "AI4SS 10月前端部署与验收历史"
- resource: "/semantic/entities/projects/datgs/ai4ss/ui/workspace-layout.md"
  title: "AI4SS 工作区布局与首轮修订"
- resource: "/semantic/entities/projects/datgs/ai4ss/ui/conversation-and-search.md"
  title: "AI4SS 对话、搜索与运行问题"
- resource: "/semantic/entities/projects/datgs/ai4ss/ui/files-and-previews.md"
  title: "AI4SS 文件清理与预览问题"
- resource: "/semantic/entities/projects/datgs/ai4ss-frontend-components.md"
  title: "AI4SS 前端页面与组件约定"
- resource: "/semantic/entities/projects/datgs/ai4ss-frontend-contract.md"
  title: "AI4SS 前端接口复用与 mock 开发约定"
- resource: "git://lifekernel/cabc4621e8e9e089c6c5e082abdcc20068530891/wiki/projects/datgs/ai4ss-development-plan.md"
  title: "AI4SS 10月31日集成与续验记录 · original-record-1"
- resource: "git://lifekernel/cabc4621e8e9e089c6c5e082abdcc20068530891/wiki/projects/datgs/ai4ss-ui-issues.md"
  title: "AI4SS 10月31日集成与续验记录 · original-record-2"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/935"
  title: "AI4SS 10月31日集成与续验记录 · B PR #935"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1318"
  title: "AI4SS 10月31日集成与续验记录 · PR1318"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1319"
  title: "AI4SS 10月31日集成与续验记录 · PR1319"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1320"
  title: "AI4SS 10月31日集成与续验记录 · PR1320"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1309"
  title: "AI4SS 10月31日集成与续验记录 · PR #1309"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/950"
  title: "AI4SS 10月31日集成与续验记录 · PR #950"
- resource: "http://localhost:5000/ai4ss"
  title: "AI4SS 10月31日集成与续验记录 · AI4SS"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1307"
  title: "AI4SS 10月31日集成与续验记录 · PR#1307"
---

# AI4SS 10月31日集成与续验记录

## 研究对话如何接续

少坤要求前后端并行开发，FE4 与 E/D 分别交付 PR #1309、#950。我把两边放进临时集成分支，在 Chrome 的专用空间用真实模型和合成材料验收，再运行受影响模块的定向测试。

从 Dashboard 发起研究会先建“未命名”项目，再建显式 v2 任务并发送首条消息。创建期间禁用正文和类别，失败保留草稿与已取得的资源 ID，响应不明时先刷新列表。项目内新对话沿用原项目。

一个 Inbox 按采用时机分成两队。实测后发的 B2 改为 `immediate` 后沿用原 ID，在本轮下一次模型调用前采用，先发的 `after_current` 消息 A2 留到下一轮。撤回的 W2 经暂停继续仍未进入上下文。初始输入采用前后都能空输入继续，沿用原轮次和 revision，耗时剔除等待。编辑第二条输入则升至 revision 2，模型仍答出了首条中的“松树731”。

## 压缩和断线后如何判断恢复成功

已 `delivered` 的输入即使被压缩移除也不重复投递。若仍为 `queued`、原 ID 消失且已有摘要，继续返回 409。重发若无法保留目标之前的真实上下文，也在停止运行或修改历史前拒绝。当时尚未实现历史 Checkpoint 重建。v1 冷恢复跳过历史终态遗留的运行身份，v2 保留严格收尾检查。

旧页曾每 5 秒收到正常 status，却收不到正文。前端 `e04b0ec7` 在 SSE 连续 45 秒无字节时取消并沿游标重连，15 秒注释心跳重置计时。原页跨后端重启后，M 的输入和答复各出现一次。首批前后端分别通过 114、54 项选测，续验分别通过 40、27 项，批次有重叠。

## 成果与剩余问题

任务 G 交付 Markdown，同项目新任务 H 从文件读出“青桐842”、60 份中通过 50 份、83.33%。PR #933 后续部署后图片预览成功，中文 Markdown 点击仍待复验。Chrome 文件权限挡住了附件上传和重发，真实运行失败后的 UI 重试及完整 SSE 录制回放也未覆盖。另一次研究运行失败源于 5006 与 6007 共用 PostgreSQL 却分用 Redis 锁，需隔离数据环境。

延伸阅读　[AI4SS 开发进展与历史入口](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/semantic/entities/projects/datgs/ai4ss-development-plan.md) · [AI4SS UI 问题入口](/semantic/entities/projects/datgs/ai4ss-ui-issues.md) · [AI4SS 10月29—30日集成记录](/semantic/entities/projects/datgs/ai4ss/integration-2026-10-29-30.md) · [DATGS 会话结束流程与客户端版本兼容](/semantic/entities/projects/datgs/ai4ss-harness-lifecycle-review.md)

[《AI4SS 10月31日集成与续验记录》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/datgs/ai4ss/acceptance-2026-10-31.md)
