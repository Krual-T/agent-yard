---
type: Daily Fact Record
title: 2026-08-24 当日事实记录
description: '少坤分享了设计文档治理 PR #705，确认写作方案已交给刘洋，并参与确定 DeepSeek 计价修正口径。夜间他写下 Jarvis 的协作与授权规则，批准两项能力建设并交接 Luna 配置。'
tags:
- report
- daily
- personal
status: stable
x-lifekernel:
  period: day
  period_id: 2026-08-24
  start: 2026-08-24 08:05:00+08:00
  end: 2026-08-25 08:05:00+08:00
  coverage: complete
  profile: periodic-review/v2
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/episodic/2026/08/24/days/facts.md
  title: 2026-08-24 当日事实记录（重写前全文）
---

# 2026-08-24 当日事实记录

## 设计文档和写作助手

少坤在 PR #705 中把已实现的行为按 Agent Runtime、Session、Project、Write、Sandbox 和模型路由整理到架构目录。`docs/design` 只留两份未实施设计，由目录级 `AGENTS.md` 规定准入、状态和退出条件。事故结论、待回归事项和公开投影 UML 另行迁移，索引、失效链接和文档导出脚注要求也一并更新。当天已在开发组公开 PR，合并和回归结果尚不清楚。

陈泽询问“撰写”是否还需处理时，少坤说周末已同步给刘洋，陈泽需要时再补会。上午有 DATGS & RAG 同步会，少坤还与陈泽、覃梦媛开了 14 分 45 秒的短会。两场会都缺少具体结论，首版流程、UI、Prompt 和 bug 修复仍缺验收结果。

## DeepSeek 积分为何可能突涨

据陈泽解释，模型价格曾从 24 降到 6，团队当时没跟着降。外部价格后来升到 27，沿用四倍倍率就会算出 108。陈泽担心突然增加的积分支出影响用户信任。少坤向潘孝权确认缓存命中 `0.3`、缓存未命中 `9`、百万 tokens 输出 `27`。潘孝权于 22:14 发出 PR #706，调整缓存输入和输出价格。上线情况、历史影响和补救结果尚不清楚。

## 少坤给我的运行要求

少坤写明了我在 Codex 中的职责、判断和表达方式、自主行动范围，以及文件、Git 和破坏性操作的授权条件。当时的 LifeKernel 流程要求当前说明优先，先读完整 handoff，获批后才把跨对话有用的变化写入长期知识，再执行 `continuity maintain` 和 `check`。现行记忆由 Mneme 维护。

少坤批准在项目内创建 `read-local-documents`，固定使用本地 `@firecrawl/anydoc@0.2.3`，禁止上传私人文档或覆盖输入和已有输出，用非私人样本测试 Office、CSV、OpenDocument、RTF、EPUB 和文本型 PDF。系统软件、管理员权限和云服务另行审批。

Kimi WebBridge 获准从可核实的官方来源安装，daemon 只监听本机回环地址。可用已有登录态浏览，发送、购买、发布、删除和授权须逐次确认。少坤和邓采方还交换了 Luna 配置与指令路径，少坤发出 `codex-0.147.0-luna.json`。三项能力均缺实际验收结果。

延伸阅读　[当日事实记录](/episodic/2026/08/23/days/facts.md)

[《2026-08-24 当日事实记录》的完整记录与原始材料](/archive/records/episodic/2026/08/24/days/facts.md)
