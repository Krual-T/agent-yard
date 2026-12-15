---
type: Daily Fact Record
title: 2026-09-09 当日事实记录
description: 少坤完成皮书学术检索与统一搜索账本的技术设计，提出保留用户主动提及的渠道名称。晚间写作测试出现英文输出，图像工具也有配置问题，皮书上线时间仍未确定。
tags:
- report
- daily
- personal
status: stable
x-lifekernel:
  period: day
  period_id: 2026-09-09
  start: '2026-09-09T08:05:00+08:00'
  end: '2026-09-10T08:05:00+08:00'
  coverage: complete
  profile: periodic-review/v2
  evidence_run: 20260914T150940+0800
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/episodic/2026/09/09/days/facts.md
  title: 2026-09-09 当日事实记录（重写前全文）
---

# 2026-09-09 当日事实记录

### 论文如何从检索结果进入报告

少坤创建了《皮书学术检索与统一搜索账本技术设计》。方案采用 SQLite 保存搜索账本，合并同一论文的不同检索记录，统一结果格式，并规定论文获取、citation 补全、写作 checkpoint、工具权限、迁移顺序和验证方法。这样不同 Agent 可以共享检索所得，写作恢复时也有地方找回引用。

下午新增了包装学术工具、隐藏知网和万方等检索渠道的任务。晚上少坤向陈泽指出，若用正则一律替换渠道名称，用户自己提到“知网”时，模型的正常回应也会被改写。陈泽建议再找潘孝权核对。当天这项实现仍未完成。

### 次日能否上线皮书撰写

陈泽晚上询问上线时间。少坤预计次日才开始改 Skill，进度取决于有没有其他工作插入，实际效果还得验证。两人随后核对了 Dify 皮书研报 Prompt 的经验。陈泽另发 PR #747，介绍了专报 Skill 命名、模型配置、绘图专家、结构图与图表校验、工作区术语和审验约束等改动。

少坤在中文写作测试中发现，个别 DeepSeek V4.1 Flash 子智能体偶尔会输出英文，暂时找不到规律。他提出 GPT 5.6 Luna 的性价比可能更好。群里也有人担心 V4.1 Flash 的线上稳定性。次日凌晨，陈泽建议先切回 DeepSeek V4 Pro，并继续处理 GLM-5.3-Flash 关闭思考模式时的 `view_image` 问题。当晚没有敲定最终模型，也没看到修复结果。

### 协作与出差

上午安排了 DATGS & RAG 同步会，下午安排了审验结果复盘，两场都缺少可读的会议结论。少坤还告诉陈泽，周五将随老师去无锡出差。

[《2026-09-09 当日事实记录》的完整记录与原始材料](/archive/records/episodic/2026/09/09/days/facts.md)
