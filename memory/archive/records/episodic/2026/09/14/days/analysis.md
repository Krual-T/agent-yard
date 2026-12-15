---
type: Daily Analysis
title: 2026-09-14 日分析
description: 基于 2026-09-14 当日事实形成的个人复盘
tags: [report, daily, analysis]
status: stable
generated:
  by: agent:jarvis
  at: "2026-12-15T19:30:35+08:00"
sources:
  - id: period-facts
    resource: /archive/records/episodic/2026/09/14/days/facts.md
    title: 2026-09-14 当日事实记录
x-lifekernel:
  period: day
  period_id: 2026-09-14
  start: "2026-09-14T08:05:00+08:00"
  end: "2026-09-15T08:05:00+08:00"
  coverage: complete
  profile: periodic-review/v2
---

# 2026-09-14 日分析

## 把文件格式问题落到实际解析路径

这一天的工作重心是附件进入系统之后究竟能保留什么。上午的任务仍把 PPTX、XLSX、旧版 Office 和图片放在同一组需求里；下午你先向陈泽指出“PPT 转 PDF”会丢内容，而且图片型 PDF 本来就不在现有解析能力内。傍晚发布的[支持 XLS 和 PowerPoint 附件解析](/archive/records/episodic/2026/09/14/days/facts.md)说明则换成按格式分流：电子表格读单元格，演示文稿先保住标题、正文、表格和备注，旧 PPT 经 Impress 转临时 PPTX，不可提取的视觉内容给 warning。这里形成了具体的技术取舍，飞书里有你发布的方案说明，PR 的实际改动和解析效果还有待核实。[事实](/archive/records/episodic/2026/09/14/days/facts.md)

这个取舍的后半段还在交接中。你说测试机运行过转换器脚本，提出 main 合入后也要安装；陈泽提醒 sandbox 重新构建，并要求发版时写清依赖和环境变更。若部署链路没跟上，格式支持的 PR 说明不足以让使用者真正上传并解析旧 PPT。这是今天明确暴露的接续点，而不是已完成的发布结论。[事实](/archive/records/episodic/2026/09/14/days/facts.md)

## 写作体验进入使用反馈，需求边界仍要确认

与刘洋的两轮对话把写作助手从“还要增加什么”拉回实际使用：撰写结果需要社科人员测试，细节体验也要在使用时逐项发现。晚间刘洋给出前端问题清单，你补上返回入口、子 Agent 展开和名称显示；这些是可以对照页面逐项处理的反馈，尚不是验收结果。公文类型也没有因为收到一个 Skill 链接就成为已定需求——你向陈泽追问是否误解，得到的是先找震宇确认。DARPA 问答同样只走到“先列代码裁剪清单”，复用 DATGS API 还是复制代码没有定论。[事实](/archive/records/episodic/2026/09/14/days/facts.md)

潘孝权报告的模型切换后附件仍与 `thread_id` 失配，是比样式清单更直接的行为缺陷：它反驳了此前“可以了”的使用判断。你承认可能为了兼容未调整统一链路，虽然同时说相关 PR 已合，但这份日报缺少运行结果和 Git 记录，暂时无法确认问题是否“已修复”。这条问题应以切换模型后的实际附件关联为验收对象。[事实](/archive/records/episodic/2026/09/14/days/facts.md)

晚些时候你还发布了[测试治理与行为追溯 PR 说明](/archive/records/episodic/2026/09/14/days/facts.md)，邓采方则给审验 PDF 下载做了独立的前端接口交接。它们与今天的主线相接：一个要求变更能追到行为证据，另一个要求前端正确区分 PDF 成功与 JSON 错误；两者都是群内说明，不能从中推出代码已合入或发版。日历、会议入口和文档打开记录说明当天还有团队协作场景，但没有可读会议内容，不能替你补出会议结论。[事实](/archive/records/episodic/2026/09/14/days/facts.md)
