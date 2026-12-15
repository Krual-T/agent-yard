---
type: Daily Analysis
title: 2026-09-14 日分析
description: 少坤评估了 PPT 转 PDF 会损失哪些内容，随后提出按 Office 格式分别提取文本和结构。模型切换后附件仍然失配的反馈，也让统一附件处理流程多了一个必须实测的场景。
tags:
- report
- daily
- analysis
status: stable
x-lifekernel:
  period: day
  period_id: 2026-09-14
  start: '2026-09-14T08:05:00+08:00'
  end: '2026-09-15T08:05:00+08:00'
  coverage: complete
  profile: periodic-review/v2
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/episodic/2026/09/14/days/analysis.md
  title: 2026-09-14 日分析（重写前全文）
---

# 2026-09-14 日分析

### 先看附件里有什么值得保留

上午的需求把 PPTX、XLSX、旧版 Office 和图片上传列在一起。到了下午，少坤和陈泽讨论 PPT 转 PDF 时指出，这一步可能丢掉内容，遇到图片型 PDF，当时的解析器本来就读不了。

傍晚少坤发布的 PR #766 给出了另一条路径。电子表格读取非空单元格，演示文稿尽量保留标题、正文、表格和备注。旧 PPT 先经 LibreOffice Impress 转成临时 PPTX，再走同一套结构解析。提取不了的图片、图表给出警告，让使用者知道哪些信息没有进入后续处理。

旧 PPT 能否用起来还取决于部署。少坤说测试机运行过转换器安装脚本，合到 `main` 后还得再装。陈泽提醒要重建 sandbox，发版说明也要写清依赖和环境变化。当晚缺少目标环境中的解析结果。

### 从用户操作里找复验条件

潘孝权说，上传附件仍然绑定 `thread_id`，一切换模型，附件和线程就对不上。这与此前会上“可以了”的判断冲突。少坤说相关 PR 已合，也提到统一附件流程中可能有代码出于兼容考虑没改。复验时最关键的一步，是上传后切换模型，再看当前线程能否继续使用原附件。

写作助手也到了需要实际试用的阶段。少坤希望社科人员评价成文质量，刘洋列出前端体验问题，少坤补上返回主页、子 Agent 展开和名称显示。公文是否单列体裁还要问王震宇。DARPA 问答则先考虑列出代码裁剪清单，调用 DATGS API 还是复制代码仍未决定。

同日，少坤发布了把业务行为与测试证据关联起来的 PR #765 说明。邓采方另向潘孝权交接审验报告下载接口，前端要区分成功返回的 PDF 和出错时的 JSON。两项改动都还缺上线后的运行结果。

延伸阅读　[当日事实记录](/episodic/2026/09/14/days/facts.md)

[《2026-09-14 日分析》的完整记录与原始材料](/archive/records/episodic/2026/09/14/days/analysis.md)
