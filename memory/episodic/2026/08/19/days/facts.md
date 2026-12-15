---
type: Daily Fact Record
title: 2026-08-19 当日事实记录
description: '少坤结束 DeepSeek Harness 试用，降低 Codex 推理档位，并在次日凌晨提交默认 Prompt 版本化的 PR #696。团队同时提交了 Skill 名称映射、DeepSeek 计价、Deep Research 更名和工作区文件恢复等改动。'
tags:
- report
- daily
- personal
status: stable
x-lifekernel:
  period: day
  period_id: 2026-08-19
  start: 2026-08-19 08:05:00+08:00
  end: 2026-08-20 08:05:00+08:00
  coverage: complete
  profile: periodic-review/v2
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/episodic/2026/08/19/days/facts.md
  title: 2026-08-19 当日事实记录（重写前全文）
---

# 2026-08-19 当日事实记录

## 额度花在了哪里

刘洋说两个账号当时合计只剩约 800 美元额度，还得给线上预留，先给少坤增加 300。对 6245 次请求花掉 674 美元，刘洋觉得按请求量看正常。少坤在试用 DeepSeek Harness（DSH）时怀疑缓存有问题，还碰到只发四句话、任务没明显展开就花了约 5 美元的情况。两人都觉得要看具体调用记录和次数，缓存问题仍未查明。

少坤说准备改用“5.5”。刘洋用的是 `sol + high`，觉得 `xhigh` 更慢，效果提升不明显。少坤从 `xhigh` 调到 `high` 后，感觉消耗迅速下降。他估算自己用 DSH 的消耗约为 Codex 的 3 倍，决定结束试用，前一天提出的双版本进程探索也随之放弃。刘洋还在观察团队用量，持续不足再加账号。

## 默认 Prompt 如何迭代

次日 00:27，少坤提交 PR #696，把 Assistant default 的 Prompt 存入版本目录，以稳定软链接供现有代码加载，并补上回归测试。他还精简了协作指令，把仓库地图统一迁到根目录 `repo_map/`，更新测试 Skill 和文档入口，删除旧的仓库地图反模式文档。

随后少坤给自己写下八条开发原则。过时方案不留迁移或回退层，选择满足眼前需求的最简单实现，先跑通最小端到端流程，保持模块化。选型时先查现有依赖，优先采用成熟依赖，架构决策考虑长期演进，也参考成熟产品。这些是他的个人备忘。

## DATGS 发版准备

潘孝权在 PR #689 中补充 Agent 澄清提问输出协议的缺口说明、Skill 公开名称中英文映射，调整工具教程和 Prompt，请少坤判断修改过的 todo 是否合入。#693 更新 DeepSeek 计价，同时提醒了少坤和陈泽。

揭熔阳的 #694 将 `deep-research` 改为 `evidence-research`，补充双语资源和平台语言策略，并恢复 Sandbox 历史业务文件及 `workspace/artifacts/`。他随后在群里表示文件已恢复。当天上述 PR 的评审、测试和合入结果仍未知，`main` 流水线、数据库同步和正式部署也没有结果。

延伸阅读　[当日事实记录](/episodic/2026/08/18/days/facts.md)

[《2026-08-19 当日事实记录》的完整记录与原始材料](/archive/records/episodic/2026/08/19/days/facts.md)
