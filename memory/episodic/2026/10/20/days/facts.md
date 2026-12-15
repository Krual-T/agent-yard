---
type: Daily Fact Record
title: 2026-10-20 日事实记录
description: 10 月 20 日，DARPA 推进了会话修复、统一引用、Langfuse 评测迁移和 SSE 优化，停止后继续与工具容错尚未完成交付。蓝藻 ConvNeXtV2 恢复运行，LifeKit v0.1.0 公开发布。
tags:
- report
- daily
- work
- personal-reflection
status: stable
x-lifekernel:
  period: day
  period_id: '2026-10-20'
  start: '2026-10-19T23:30:00+08:00'
  end: '2026-10-20T23:30:00+08:00'
  coverage: complete
  profile: periodic-review/v2
  evidence_run: 20261020T233235+0800
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/episodic/2026/10/20/days/facts.md
  title: 2026-10-20 日事实记录（重写前全文）
---

# 2026-10-20 日事实记录

### DARPA 交付与交互

少坤向陈泽和刘洋谈到需求不清、评测反馈少、交期难估。人物顾问先做好局长，再复用资料包和固定人物会话的做法，当时只有 Stephen Winchell 的完整人物包。晚间他在《对标镜鉴-评测》中回应文件打开、报告形式和推断写成事实等问题。26 日他补充，后来沟通后撤下了一些超前开发的功能，控制用户预期。

独立 Thread 的沙箱与历史互不相通，Prompt 增加了按当前可见项目澄清的要求。首次搜索报错则通过提前初始化沙箱目录修复。研究、人物、综合和审验角色增加 `view_image`，实际读图效果待测。消息导航、折叠和原件预览已有开发更新，材料区按原件开独立标签，悬停查看摘要。

少坤要求发送、停止、继续共用一个按钮。另一次错误文档 ID 让整轮和并行读取一起中止，他要求工具捕获已知错误，让模型调整，未知错误记 warning 并简短提示类型。到 23:30，继续功能和 37 个工具的容错改动都未完成开发交付。

### 引用、评测与性能

网页与知识库已共用 SQLite 编号，聊天、预览、DOCX 和 PDF 可解析来源。四份摘录的样例仍有表格漏引、OPTIMA 的 MAM 精度条件扩大、HyDDENN 的 `better than` 被改成 `≥` 等问题。新 PostgreSQL 来源池设计只留 `index`、`desc`，取消补全和版本号，尚未实施。

助手报告历史题集、答卷和评审已迁入独立 Langfuse 项目。少坤随后要求收回单一 DARPA 项目，用 `eval` 区分，自动清理只覆盖 development/test，日末尚未切换完成。SSE 采用 TypeAdapter 复用和 httptools，实验限同机单 worker。GLM 实测报错曾暴露凭据，助手收缩了报错内容，轮换结果未确认。

### 研究与个人环境

旧 ConvNeXtV2 加载 `best.pt` 后复测 4,161 张图，五分类准确率 78.83%、Macro-F1 78.85%，有无蓝藻准确率 96.59%。带状易误为片状，颗粒易误为带状。旧划分缺失，614 张来源和日期不明，可能混入训练图。分类 MAE 尚未开训。

LifeKit `v0.1.0` 据报已公开发布，标题插件上游 PR 仍待处理。少坤恢复雾凇后确认中文候选更跟手，也确认 Chrome 切至 GTK 后重开仍保留红黄绿按钮。

延伸阅读　[2026-10-20 本人复盘补充](/episodic/2026/10/20/days/reflection.md)

[《2026-10-20 日事实记录》的完整记录与原始材料](/archive/records/episodic/2026/10/20/days/facts.md)
