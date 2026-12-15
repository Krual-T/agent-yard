---
type: Weekly Fact Record
title: 2026-W37 周事实记录
description: 少坤为皮书设计统一搜索账本，推进学术检索、引用校验和图像理解，团队暂缓 Dify Qwen3.8 接入。无锡出差当晚，他和陈泽讨论了怎样让业务评价、开发复现和修复更顺畅地接上。
tags:
- report
- weekly
- work
status: stable
x-lifekernel:
  period: week
  period_id: 2026-W37
  start: '2026-09-05T08:05:00+08:00'
  end: '2026-09-12T08:05:00+08:00'
  coverage: complete
  profile: periodic-review/v2
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/episodic/weeks/2026/2026-W37/facts.md
  title: 2026-W37 周事实记录（重写前全文）
- resource: "/episodic/2026/09/05/days/facts.md"
  title: "2026-09-05 当日事实记录"
- resource: "/episodic/2026/09/07/days/facts.md"
  title: "2026-09-07 当日事实记录"
- resource: "/episodic/2026/09/11/days/facts.md"
  title: "2026-09-11 当日事实记录"
- resource: "/episodic/weeks/2026/2026-W36/facts.md"
  title: "2026-W36 周事实记录"
---

# 2026-W37 周事实记录

### 写作 1.0 的质量问题

专报经过 AI 润色仍频繁自我限定、机械澄清，DeepSeek 也有类似表现。少坤怀疑 Prompt 在强化这些表达，赶工形成的皮书 Skill 也需要改。团队暂缓 Dify Qwen3.8，集中处理现有写作能力。

少坤设计用 SQLite 统一保存搜索结果，合并论文身份，把 citation 补全、权限和写作 checkpoint 接起来。产品不主动展示内部渠道，但若用正则一律抹掉“知网”“万方”，用户自己写进问题的意思也会被改掉。少坤随后发布 #752、#754、#756，分别处理搜索与写作运行时、Web Reader 与引用校验、皮书写作与审验，另以 #761 响应线上文件名问题。

比较内容覆盖、长度和速度后，少坤决定继续用 DeepSeek V4.1 Flash，偶发英文仍缺足够样本。他还复现了任务结束后页面仍显示运行中，发现 develop 的 Web Reader 异常。刘洋提交前端 #1167 修正状态和子任务展示，目标环境尚待复验。

### 图片和研究工作台

少坤担心上传 PPTX 会让用户期待直接编辑，与陈泽确认需求后将其和图片拆开。图片理解 #741 采用 GLM 主调用、DeepSeek 单级回退，要求校验输入、检查授权、隐藏宿主路径。陈泽随后报告 `view_image` 容易在60秒超时，接手排查推理配置。计费、前端粘贴上传和用户产物进入顶层成果目录仍待落实。

揭熔阳介绍的 AI4SS #738 按研究领域、项目、任务组织，同项目共享 Sandbox。少坤弄清八个入口各通向专门功能后，提出按冷启动、正常推进、补充材料三种情形，用项目目标或意图识别引导用户。工作台和个人分工未定。他也决定新模块开发前先用接口、状态、伪代码及必要图示写轻量设计。

### 无锡出差当晚

少坤发现写作子智能体用了 Codex，反复要求的测试只看到少量结果。陈泽说撰写由刘洋负责，计划下周接手组织，中午前更新、下午测试、16点汇总、晚上修复。少坤希望社科人员维护评分规则并给题，自己直接测试，在群里收反馈。过了午夜，他说颈部已经疼了三天，右侧痛到后脑勺。

延伸阅读　[2026-09-06 当日事实记录](/episodic/2026/09/06/days/facts.md) · [2026-09-08 当日事实记录](/episodic/2026/09/08/days/facts.md) · [2026-09-09 当日事实记录](/episodic/2026/09/09/days/facts.md) · [2026-09-10 当日事实记录](/episodic/2026/09/10/days/facts.md)

[《2026-W37 周事实记录》的完整记录与原始材料](/archive/records/episodic/weeks/2026/2026-W37/facts.md)
