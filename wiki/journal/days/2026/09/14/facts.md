---
type: Daily Fact Record
title: 2026-09-14 当日事实记录
description: 2026-09-14 固定窗口内飞书可见活动的可追溯事实
tags: [report, daily, personal]
status: stable
generated:
  by: lifekernel-report/2
  at: 2026-09-15T15:32:00+08:00
sources:
  - id: manifest
    resource: s3://lifekernel/data/daily_log/2026/09/14/runs/20260915T152923%2B0800/manifest.json?versionId=57894a4b-cadc-4e99-852f-0a7e709217e3
  - id: tasks
    resource: s3://lifekernel/data/daily_log/2026/09/14/runs/20260915T152923%2B0800/drafts/tasks.md
  - id: group-datgs
    resource: s3://lifekernel/data/daily_log/2026/09/14/runs/20260915T152923%2B0800/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md
  - id: p2p-liuyang
    resource: s3://lifekernel/data/daily_log/2026/09/14/runs/20260915T152923%2B0800/drafts/p2p_%E5%88%98%E6%B4%8B.md
  - id: p2p-pan
    resource: s3://lifekernel/data/daily_log/2026/09/14/runs/20260915T152923%2B0800/drafts/p2p_%E6%BD%98%E5%AD%9D%E6%9D%83.md
  - id: p2p-chen
    resource: s3://lifekernel/data/daily_log/2026/09/14/runs/20260915T152923%2B0800/drafts/p2p_%E9%99%88%E6%B3%BD.md
  - id: calendar
    resource: s3://lifekernel/data/daily_log/2026/09/14/runs/20260915T152923%2B0800/drafts/calendar.md
  - id: vc
    resource: s3://lifekernel/data/daily_log/2026/09/14/runs/20260915T152923%2B0800/drafts/vc.md
  - id: minutes
    resource: s3://lifekernel/data/daily_log/2026/09/14/runs/20260915T152923%2B0800/drafts/minutes.md
  - id: release-doc
    resource: s3://lifekernel/data/daily_log/2026/09/14/runs/20260915T152923%2B0800/drafts/doc__Release_0918_.md
  - id: frontend-doc
    resource: s3://lifekernel/data/daily_log/2026/09/14/runs/20260915T152923%2B0800/drafts/doc_%E6%99%BA%E8%83%BD%E6%92%B0%E5%86%99%E5%89%8D%E7%AB%AF_%E9%87%8D%E6%9E%84%E5%90%8E%E4%B8%8D%E5%8F%AF%E6%BB%A1%E8%B6%B3%E9%A1%B9%E4%B8%8E%E6%9B%BF%E4%BB%A3%E8%B7%AF%E5%BE%84.md
  - id: weekly-doc
    resource: s3://lifekernel/data/daily_log/2026/09/14/runs/20260915T152923%2B0800/drafts/doc_0907___0911__.md
  - id: untitled-doc
    resource: s3://lifekernel/data/daily_log/2026/09/14/runs/20260915T152923%2B0800/drafts/doc_Untitled_document.md
x-lifekernel:
  period: day
  period_id: 2026-09-14
  start: "2026-09-14T08:05:00+08:00"
  end: "2026-09-15T08:05:00+08:00"
  coverage: complete
  profile: periodic-review/v2
  evidence_run: 20260915T152923+0800
---

# 2026-09-14 当日事实记录

> 时间范围: 2026-09-14 08:05 ~ 2026-09-15 08:05（不含结束时刻，Asia/Shanghai）
> 生成时间: 2026-09-15 15:32

## 主题: Office 附件解析从转换设想到格式分流

### 时间线

- **09-14 10:33–10:34** | 飞书任务 | 与汤少坤相关的两项任务记录分别提出 PPTX、XLSX 和图片上传的完成情况，以及 DOC、PPT、XLS 等旧版格式支持；采集时均显示未完成。任务相关人不等于独立负责人。[任务](s3://lifekernel/data/daily_log/2026/09/14/runs/20260915T152923%2B0800/drafts/tasks.md)
- **09-14 16:05–16:26** | DATGS 开发组 | 汤少坤提醒陈泽：图片型 PDF 目前不能被 PDF 解析链路支持，PPT 转 PDF 可能损失内容；他说明转 PDF 是在评估此前陈泽提出的处理方式。陈泽建议先调研，没有在这段对话中确认转 PDF 方案。[开发组](s3://lifekernel/data/daily_log/2026/09/14/runs/20260915T152923%2B0800/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **09-14 18:04** | DATGS 开发组 | 汤少坤发布[支持 XLS 和 PowerPoint 附件解析](s3://lifekernel/data/daily_log/2026/09/14/runs/20260915T152923%2B0800/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)（PR #766）的说明：上传与队列覆盖 XLS、XLSX、PPT、PPTX；旧版 XLS 用 xlrd，PPT 用 LibreOffice Impress 临时转 PPTX 后交给 python-pptx，PPT/PPTX 不转 PDF；图片、图表等视觉内容只给 warning。他还说明电子表格保留非空单元格、沿用文件大小限制，并提到部署脚本的 Impress 安装步骤。这些是发布者对 PR 的陈述，当前 run 没有 DATGS Git 差异或部署记录核实。[开发组](s3://lifekernel/data/daily_log/2026/09/14/runs/20260915T152923%2B0800/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **09-14 20:13–20:17** | DATGS 开发组 | 回答陈泽关于旧版 PPT 的问题时，汤少坤重申先用 Impress 转临时 PPTX；他称已在测试机运行文档转换器安装脚本，并提出合到 main 后也需运行。陈泽另提醒 sandbox 需要重新构建，并提出发版 summary 要交代变更及数据结构、环境变量。现有记录不验证测试机状态，也不证明 main 已合入或 sandbox 已重建。[开发组](s3://lifekernel/data/daily_log/2026/09/14/runs/20260915T152923%2B0800/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)

### 当前状态

- 状态: PR #766 的设计与交接说明已在群内发布；旧版演示文稿转换依赖部署和 sandbox 配套，尚无合入、发版或实际解析效果的独立证据。[开发组](s3://lifekernel/data/daily_log/2026/09/14/runs/20260915T152923%2B0800/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- 结果或产出: 一份明确区分电子表格文本、演示文稿结构和不可提取视觉内容的 PR 说明；不是 PDF 转换方案的验收结论。[开发组](s3://lifekernel/data/daily_log/2026/09/14/runs/20260915T152923%2B0800/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- 待跟进: 群内明确提出 main 合入后的转换器安装、sandbox 重建与发版变更说明；具体执行及旧版 Office 解析效果尚待证据确认。[开发组](s3://lifekernel/data/daily_log/2026/09/14/runs/20260915T152923%2B0800/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)

## 主题: 写作助手复测、前端体验与公文类型边界

### 时间线

- **09-14 14:10–14:23** | 私聊刘洋 | 刘洋询问写作助手当前工作及同步需求。汤少坤说自己暂时没有新增功能在做，下一步要让团队实际使用、测试撰写结果、发现功能和细节体验问题后修复；结果质量需要组织社科人员参与测试。他说当天在开发 PPT，公文类型预计明天再处理。这是当时的计划陈述，未证明后续实施。[刘洋对话](s3://lifekernel/data/daily_log/2026/09/14/runs/20260915T152923%2B0800/drafts/p2p_%E5%88%98%E6%B4%8B.md)
- **09-14 14:23–14:25** | 私聊刘洋 | 两人讨论 DARPA 问答需要云端数据库读取工具与输出定制。汤少坤问是调用 DATGS API 还是复制代码，随后同意先让 Codex 列出裁剪清单；对话没有确定接口复用、复制范围或实现结果。[刘洋对话](s3://lifekernel/data/daily_log/2026/09/14/runs/20260915T152923%2B0800/drafts/p2p_%E5%88%98%E6%B4%8B.md)
- **09-14 20:19–21:18** | 私聊陈泽 | 汤少坤转发一个公文写作 Skill 的链接，随后问是否真要增加公文写作类型、刘洋是否误解需求。陈泽建议与震宇确认；本窗口没有确认该类型的产品需求。[陈泽对话](s3://lifekernel/data/daily_log/2026/09/14/runs/20260915T152923%2B0800/drafts/p2p_%E9%99%88%E6%B3%BD.md)
- **09-14 21:10–21:14** | 私聊刘洋 | 刘洋发来一份以前端为主的写作体验问题清单，包括页面与排版一致性、阶段动画、研究方案查看及确认门、子智能体展示、批注交互等，并说明长期定位为独立系统、近期要替换深度智研。汤少坤补充返回 write 主页按钮、子 Agent 展开问题和名称展示，同时提出是否增加“公文写作”的待确认问题；刘洋表示收到。清单是体验反馈和产品意向，不是这些改动已经完成的证据。[刘洋对话](s3://lifekernel/data/daily_log/2026/09/14/runs/20260915T152923%2B0800/drafts/p2p_%E5%88%98%E6%B4%8B.md)

### 当前状态

- 状态: 写作助手进入实际使用与反馈修复的讨论阶段；公文类型和 DARPA 问答的接入路径均未定。[刘洋对话](s3://lifekernel/data/daily_log/2026/09/14/runs/20260915T152923%2B0800/drafts/p2p_%E5%88%98%E6%B4%8B.md)[陈泽对话](s3://lifekernel/data/daily_log/2026/09/14/runs/20260915T152923%2B0800/drafts/p2p_%E9%99%88%E6%B3%BD.md)
- 结果或产出: 刘洋的前端体验清单及汤少坤的三项补充，形成可供后续对齐的具体反馈；没有本窗口内的代码或 UI 验收记录。[刘洋对话](s3://lifekernel/data/daily_log/2026/09/14/runs/20260915T152923%2B0800/drafts/p2p_%E5%88%98%E6%B4%8B.md)
- 待跟进: 组织撰写结果复测、核对清单问题；公文类型先与需求方确认，DARPA 问答的代码裁剪清单尚未见到产物。[刘洋对话](s3://lifekernel/data/daily_log/2026/09/14/runs/20260915T152923%2B0800/drafts/p2p_%E5%88%98%E6%B4%8B.md)[陈泽对话](s3://lifekernel/data/daily_log/2026/09/14/runs/20260915T152923%2B0800/drafts/p2p_%E9%99%88%E6%B3%BD.md)

## 主题: 附件与模型线程关联的遗留缺陷

### 时间线

- **09-14 15:13–15:15** | 私聊潘孝权 | 潘孝权反馈上传附件解析仍绑定 `thread_id`，切换模型后附件与线程对不上，并质疑此前会上“可以了”的判断。汤少坤回应可能因兼容性未调整相关代码，建议改代码；他说自己改的是统一链路而非写作专属，又称相关 PR 已合且没有 pending PR。反馈与“已合”的陈述并存，当前 run 无工具或 Git 证据核对实现及合入状态。[潘孝权对话](s3://lifekernel/data/daily_log/2026/09/14/runs/20260915T152923%2B0800/drafts/p2p_%E6%BD%98%E5%AD%9D%E6%9D%83.md)

### 当前状态

- 状态: 模型切换后的附件关联问题由潘孝权报告为仍未解决，汤少坤认可需要改代码；不以他此前的合入陈述覆盖实际使用反馈。[潘孝权对话](s3://lifekernel/data/daily_log/2026/09/14/runs/20260915T152923%2B0800/drafts/p2p_%E6%BD%98%E5%AD%9D%E6%9D%83.md)
- 结果或产出: 一条明确的复现线索——上传附件与 `thread_id` 的绑定在模型切换后失配。[潘孝权对话](s3://lifekernel/data/daily_log/2026/09/14/runs/20260915T152923%2B0800/drafts/p2p_%E6%BD%98%E5%AD%9D%E6%9D%83.md)
- 待跟进: 核对统一附件链路的关联方式并修复模型切换场景；需要实际行为与代码证据判断修复完成。[潘孝权对话](s3://lifekernel/data/daily_log/2026/09/14/runs/20260915T152923%2B0800/drafts/p2p_%E6%BD%98%E5%AD%9D%E6%9D%83.md)

## 主题: 测试治理 PR 与审验报告交付接口

### 时间线

- **09-14 17:48** | DATGS 开发组 | 汤少坤发布[建立测试治理与行为追溯体系](s3://lifekernel/data/daily_log/2026/09/14/runs/20260915T152923%2B0800/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)（PR #765）的说明：测试规则检查、变更影响分析、质量门禁、Git Hooks，业务行为与测试证据关联，以及治理 Skill 和工具入口。群消息可证明说明已发布，不能替代代码差异核查、合入或运行效果。[开发组](s3://lifekernel/data/daily_log/2026/09/14/runs/20260915T152923%2B0800/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **09-14 21:10** | DATGS 开发组 | 邓采方发布[审验报告 PDF 下载与排版、解析页数修复](s3://lifekernel/data/daily_log/2026/09/14/runs/20260915T152923%2B0800/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)（PR #767）的说明，并向潘孝权交接前端下载接口：成功时返回 PDF Blob，错误时返回 JSON，需按 `Content-Type` 分流，旧 Markdown 报告接口保留。该 PR 由邓采方发布，不归因给汤少坤；采集没有核实代码、合入或实际导出表现。[开发组](s3://lifekernel/data/daily_log/2026/09/14/runs/20260915T152923%2B0800/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)

### 当前状态

- 状态: 两份独立 PR 的群内说明和接口交接可见，均无当前 run 的 DATGS Git 核验。[开发组](s3://lifekernel/data/daily_log/2026/09/14/runs/20260915T152923%2B0800/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- 结果或产出: PR #765 的行为追溯设计说明、PR #767 的 PDF 下载契约说明；后者属于邓采方的团队进展。[开发组](s3://lifekernel/data/daily_log/2026/09/14/runs/20260915T152923%2B0800/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- 待跟进: PDF 下载接口的前端 Blob/JSON 分流由群内交接给潘孝权；这不自动成为汤少坤的个人承诺。[开发组](s3://lifekernel/data/daily_log/2026/09/14/runs/20260915T152923%2B0800/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)

## 会议与文档线索

- **09-14 10:00–10:30、16:00–16:30** | 日历分别记录 DATGS & RAG 同步会、审验结果复盘；会议列表也出现对应的会议记录。另有陈泽组织的箴研撰写视频会议和一条约 20:18 开始的妙记入口。采集未提供会议逐字稿或妙记正文，不能恢复汤少坤是否参加及讨论结论。[日历](s3://lifekernel/data/daily_log/2026/09/14/runs/20260915T152923%2B0800/drafts/calendar.md)[会议](s3://lifekernel/data/daily_log/2026/09/14/runs/20260915T152923%2B0800/drafts/vc.md)[妙记](s3://lifekernel/data/daily_log/2026/09/14/runs/20260915T152923%2B0800/drafts/minutes.md)
- **本窗口内** | 汤少坤打开[智能撰写前端：重构后不可满足项与替代路径](s3://lifekernel/data/daily_log/2026/09/14/runs/20260915T152923%2B0800/drafts/doc_%E6%99%BA%E8%83%BD%E6%92%B0%E5%86%99%E5%89%8D%E7%AB%AF_%E9%87%8D%E6%9E%84%E5%90%8E%E4%B8%8D%E5%8F%AF%E6%BB%A1%E8%B6%B3%E9%A1%B9%E4%B8%8E%E6%9B%BF%E4%BB%A3%E8%B7%AF%E5%BE%84.md)、[0907 ↗ 0911 🎨](s3://lifekernel/data/daily_log/2026/09/14/runs/20260915T152923%2B0800/drafts/doc_0907___0911__.md)和[【Release/0918】](s3://lifekernel/data/daily_log/2026/09/14/runs/20260915T152923%2B0800/drafts/doc__Release_0918_.md)。当前正文是采集快照，未见可读文本行差异；Release 文档的采集时更新时间还晚于日报结束边界，不能把其中的待办或状态倒写为当日新决定。[前端文档](s3://lifekernel/data/daily_log/2026/09/14/runs/20260915T152923%2B0800/drafts/doc_%E6%99%BA%E8%83%BD%E6%92%B0%E5%86%99%E5%89%8D%E7%AB%AF_%E9%87%8D%E6%9E%84%E5%90%8E%E4%B8%8D%E5%8F%AF%E6%BB%A1%E8%B6%B3%E9%A1%B9%E4%B8%8E%E6%9B%BF%E4%BB%A3%E8%B7%AF%E5%BE%84.md)[周记录](s3://lifekernel/data/daily_log/2026/09/14/runs/20260915T152923%2B0800/drafts/doc_0907___0911__.md)[Release](s3://lifekernel/data/daily_log/2026/09/14/runs/20260915T152923%2B0800/drafts/doc__Release_0918_.md)
- **09-14 23:43** | 汤少坤创建并在窗口内编辑、打开一份标题为 “Untitled document” 的云文档；采集取得的可读正文只有标题符号，不能推断文档主题或实质产出。[文档](s3://lifekernel/data/daily_log/2026/09/14/runs/20260915T152923%2B0800/drafts/doc_Untitled_document.md)

## 数据覆盖与缺口

- manifest 将本次飞书采集标记为 `complete`、无采集失败；来源配置仍未正式发布项目证据，本 run 不含 LifeKernel 对话、DATGS 对话或 DATGS Git，因此 PR 的代码、合入和部署只能保留为群聊陈述。[manifest](s3://lifekernel/data/daily_log/2026/09/14/runs/20260915T152923%2B0800/manifest.json?versionId=57894a4b-cadc-4e99-852f-0a7e709217e3)
- 云文档过滤是小时级，边界附近可能混入相邻窗口活动；文档快照的正文与评论不等于该日编辑历史。群聊、私聊中的图片及妙记入口没有可读内容，不据此补写未见的论证或会议结论。[manifest](s3://lifekernel/data/daily_log/2026/09/14/runs/20260915T152923%2B0800/manifest.json?versionId=57894a4b-cadc-4e99-852f-0a7e709217e3)[妙记](s3://lifekernel/data/daily_log/2026/09/14/runs/20260915T152923%2B0800/drafts/minutes.md)
