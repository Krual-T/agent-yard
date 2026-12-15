---
type: Daily Fact Record
title: 2026-09-14 当日事实记录
description: '少坤发布了 Office 附件解析 PR #766 和测试治理 PR #765 的说明，并收到切换模型后附件与线程失配的反馈。写作助手积累了一批前端体验问题，公文体裁和 DARPA 问答的实现方式仍待确认。'
tags:
- report
- daily
- personal
status: stable
x-lifekernel:
  period: day
  period_id: 2026-09-14
  start: '2026-09-14T08:05:00+08:00'
  end: '2026-09-15T08:05:00+08:00'
  coverage: complete
  profile: periodic-review/v2
  evidence_run: 20260915T152923+0800
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/episodic/2026/09/14/days/facts.md
  title: 2026-09-14 当日事实记录（重写前全文）
---

# 2026-09-14 当日事实记录

### XLS 和 PowerPoint 各走哪条解析路径

上午关联到少坤的两项任务涉及 PPTX、XLSX、图片上传和 DOC、PPT、XLS 等旧格式，均显示未完成。下午少坤向陈泽解释，之前提议的 PPT 转 PDF 可能丢内容，现有解析器也读不了图片型 PDF。陈泽建议先调研。

18:04，少坤发布后端 PR #766 的说明。上传和队列覆盖 XLS、XLSX、PPT、PPTX，沿用文件大小限制。电子表格保留非空单元格，旧 XLS 用 `xlrd` 读取。旧 PPT 由 LibreOffice Impress 临时转成 PPTX，再交给 `python-pptx`，两种演示文稿都跳过 PDF 转换，图片、图表等视觉内容只给出警告。

少坤说测试机已跑过转换器安装脚本，合到 `main` 后也要执行。陈泽提醒重建 sandbox，并在发版说明中写明改动、数据结构和环境变量。当天尚缺部署与实际解析结果。

### 附件换模型后仍会失配

潘孝权反馈，附件解析仍绑定 `thread_id`，切换模型后附件和线程对不上。少坤说自己改的是各模块共用的附件流程，相关 PR 已合，手上没有待合 PR。他怀疑有些代码为兼容旧行为而保留，认为还得改。切换模型后能否继续使用原附件，仍待复验。

### 写作助手如何试用

少坤告诉刘洋，撰写质量需要社科人员实测，功能和交互问题也要在使用中逐项找。晚间刘洋列出页面与排版一致性、阶段动画、研究方案查看与确认、子智能体展示、批注交互等问题，并谈到近期替换深度智研、长期做成独立系统的设想。少坤补充了返回 `write` 主页的按钮、子 Agent 展开和名称显示问题。

少坤下午原打算次日处理公文类型，晚上又向陈泽追问需求是否传偏了。陈泽建议找王震宇确认。DARPA 问答需要读取云端数据库并定制输出，少坤与刘洋同意先让 Codex 列代码裁剪清单，尚未选定调用 DATGS API 或复制代码。

### 两份独立的工程交接

少坤发布的 PR #765 涵盖测试规则检查、变更影响分析、质量门禁、Git Hooks、业务行为与测试证据的关联，以及配套 Skill 和工具。

邓采方发布 PR #767，涉及审验报告 PDF 下载、排版和解析页数。他交代潘孝权按 `Content-Type` 分流，成功接收 PDF Blob，出错读取 JSON，旧 Markdown 报告接口保留。两份 PR 当天都缺少合入和运行结果。

[《2026-09-14 当日事实记录》的完整记录与原始材料](/archive/records/episodic/2026/09/14/days/facts.md)
