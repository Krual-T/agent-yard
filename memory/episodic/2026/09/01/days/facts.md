---
type: Daily Fact Record
title: 2026-09-01 当日事实记录
description: 少坤发布了统一写作 Runtime、正文版本管理和皮书 Skill 的后端 PR，并完成前端体裁与会话配置适配。联调中发现双方前端版本不同，刘洋把其中一次深度调研失败判断为 DeepSeek 内容风控拒绝。
tags:
- report
- daily
- personal
status: stable
x-lifekernel:
  period: day
  period_id: 2026-09-01
  start: 2026-09-01 08:05:00+08:00
  end: 2026-09-02 08:05:00+08:00
  coverage: complete
  profile: periodic-review/v2
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/episodic/2026/09/01/days/facts.md
  title: 2026-09-01 当日事实记录（重写前全文）
---

# 2026-09-01 当日事实记录

## 写作助手换用通用运行时

陈泽原本担心学术工具需要代理，会影响审验、撰写和 AI4SS。少坤正在修写作故障，两人商量后决定优先做写作。阶段设计还在变，少坤向刘洋转述了简化中间件、允许灵活退回的想法，也说反复变化的需求让他有些摸不着头绪。两人先约定前端不展示阶段中间文件。

少坤晚间发布后端 PR #722。按他的介绍，写作接入通用 Agent Session Runtime，九阶段状态机通过策略和中间件控制工具、子智能体与 Workspace 权限。正文版本由任务、checkpoint、blob 三张表管理，反馈修订先生成候选差异。此次还重写了 `/write` HTTP 接口，删除旧链路和 27 张业务表，66 项会话与项目测试、11 项迁移测试通过。

少坤另提了前端 PR #1152，合入刘洋的分支。体裁标识从 `bluebook_article` 改为 `pishu_report`，创建任务时去掉会触发 `extra="forbid"` 422 的空 `export_metadata`。更新 Thread 配置会整份替换，必须带上 `genre`，否则体裁丢失，下一轮请求会被拒绝。

## 皮书写作如何体现体裁要求

刘洋提供了四份样本，陈泽发来《皮书手册（第四版）》，与少坤确认皮书研报属于中长篇研究报告。#722 中的 `pishu-report-writing` 据此覆盖研创、体例和交编辑规范，按宏观调研、规划、蓝图、正文、审读、修订六类角色动态挂载。尚缺一篇真实皮书来检验各阶段如何体现这些规范。

## 联调留下的疑问

刘洋反复遇到第一个深度调研智能体失败、第二个可用，少坤前一天测了三次都没遇到。后来发现少坤的前端还显示已删除的看板。刘洋根据截图判断其中一次遭到 DeepSeek 内容风控拒绝，缺少模型响应原文和错误码，其他失败仍需统一版本和启动方式后复现。

刘洋随后发布前端迁移 PR #1153 和历史任务 PR #724、#1154。少坤临下班发现忘了合并后端，刘洋答应代办。当天尚未确认 #722 合入、dev 部署和从创建任务到批注修订、历史恢复的全程验收。

延伸阅读　[当日事实记录](/episodic/2026/08/31/days/facts.md)

[《2026-09-01 当日事实记录》的完整记录与原始材料](/archive/records/episodic/2026/09/01/days/facts.md)
