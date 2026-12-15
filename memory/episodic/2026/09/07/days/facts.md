---
type: Daily Fact Record
title: 2026-09-07 当日事实记录
description: '少坤发布 DATGS 图片理解后端 PR #741，与陈泽商定将 PPTX 单独处理。AI4SS 的讨论形成了三类使用场景，Sandbox 则因旧路径依赖暂缓进一步改名。'
tags:
- report
- daily
- personal
status: stable
x-lifekernel:
  period: day
  period_id: 2026-09-07
  start: '2026-09-07T08:05:00+08:00'
  end: '2026-09-08T08:05:00+08:00'
  coverage: complete
  profile: periodic-review/v2
  evidence_run: 20260908T131422+0800
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/episodic/2026/09/07/days/facts.md
  title: 2026-09-07 当日事实记录（重写前全文）
---

# 2026-09-07 当日事实记录

### 图片理解如何发布

少坤担心开放 PPTX 上传会让用户以为系统也能编辑演示文稿。陈泽说明确有上传需求后，两人决定将 PPTX 与图片支持拆成两个 PR。

下午核价时，群里一度接受 GLM 输出价按 2.8 处理，但模型选型表、当前工作树和 DeepSeek 的价格口径仍待统一。少坤在《DATGS 图像理解能力技术设计（评审稿）》里还改了三处关键要求。

- 视觉请求先走 GLM，失败后只回退一级到 DeepSeek。
- 遇到非法输入，公开的 Tool Cell 要返回失败，隐藏原始路径。
- 首轮和后续附件提示都要根据 Agent 实际获准使用的工具生成，并分别测试授权和未授权情形。

少坤下午说开发和测试已做完，正在自行评审。21:37 他发布后端 PR #741《新增 Agent 图片理解与多模态回退能力》，介绍了图片内容校验、`view_image`、模型路由、Agent、子智能体及写作流程接入、本地化和测试，也请前端支持粘贴和上传图片。上述发布条件的验证结果尚未见到。

### AI4SS 的八个入口

揭熔阳发布的 PR #738 将 AI4SS 分为研究领域、研究项目、研究任务三层，同一研究项目共享 Sandbox，并清理旧接口、旧 Proposal 流程和项目任务与会话的多对多关系。

少坤起初觉得左侧八个对话入口让用户承担了判断项目进度的工作。和陈泽聊过后，他拆出了冷启动、正常推进、补充材料三个场景，考虑通过项目 goal 或意图识别选择路径。陈泽提醒，引导式和高自由度模式对进度的假设不同。

晚间会上少坤了解到八项入口分别服务于专门功能。会后他请陈泽以后多邀自己参与讨论，并记下如何区分相似功能、找出主要矛盾、缩短操作步骤，以及按真实需求和性价比排优先级。工作台具体怎么改还没定。

### Sandbox 的两类命名问题

目录名带日期原为区分版本，却给辨认和 diff 添了麻烦。少坤接受改用稳定的默认名，版本交给 Git 或 CHANGELOG 追溯。

中文化先改 workspace tree API。`workspace`、`upload`、`sql_data`、`output` 牵涉旧会话、宿主机映射和 Skill、Prompt 中写死的路径。前端当时可用，少坤和陈泽决定暂缓其余改名。

当天列出的五项任务涵盖写作助手 Bug 与联调、AI4SS、`view_image`、学术搜索和 Dify Qwen3.8。其中三项到次日 11:34–11:35 才标记完成。

[《2026-09-07 当日事实记录》的完整记录与原始材料](/archive/records/episodic/2026/09/07/days/facts.md)
