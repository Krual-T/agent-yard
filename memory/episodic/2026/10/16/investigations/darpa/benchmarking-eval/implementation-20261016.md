---
type: Research Record
title: Benchmarking 评测系统实施记录
description: DARPA 首版评测系统把题集管理、外部 Agent 主持、真实会话收卷和独立复评分开，五张表迁移后原有数据完整保留。首轮管理系统内的 S01 开发试跑完成收卷，路线建议完整，事实待核，引用质量为 0。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/16/investigations/darpa/benchmarking-eval/implementation-20261016.md
  title: Benchmarking 评测系统实施记录（重写前全文）
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/benchmarking-eval/implementation-20261016.md"
  title: "Benchmarking 评测系统实施记录 · original-research-record"
- resource: "http://100.92.227.64:15016/agent/evaluation"
  title: "Agent 评测"
---

# Benchmarking 评测系统实施记录

少坤确定由管理员在独立全屏页 `/agent/evaluation` 维护题目、发布题集、准备批次和追加裁决。外部 Agent 按仓库内的 `run-benchmarking-eval` Skill 和 CLI 主持，只接触执行视图，按允许披露的事实回答追问。独立评审再读取答卷和私有参考包。后端复用真实 Sessions/Harness，保存输入回执、应用版本、公开对话、工具证据和用量。收卷后固定快照，复评另加记录。

### 初次部署与数据迁移

开发机 `fayu-dev-tsk` 上，前后端分别合入 `develop` 的 `a6e5f698` 和 `de2579d3`，当时未推送远程。数据库升至 `20261016_0054`，五张 `agent_eval_*` 表分别管理用例、题集、运行、单题尝试和评审。迁移前后逐字段核对，24 道题、3 个题集及各一条运行、单题和评审记录全部一致。登录访问新页返回 200，匿名跳转登录，旧址返回 404。首版仅支持关闭联网的 `benchmarking/default`，主持与人共用管理员权限。

6 道主场景和 18 道诊断题初次导入时均为草稿。另发的 S01 验证集复用主场景原题。每个题集只能绑定一版评分规则，路线建议用 `route-advice-v2.0`，诊断用 `diagnostic-v1.0`，两套分开统计。主场景全标成路线建议是否合适、诊断题五份参考资料与完整主库如何对应，当时都还需核定。

### S01 开发试跑

应用版本 `c50d9e82`，主模型 `deepseek/deepseek-v4-pro-thinking`。主持按追问披露 F1、F2，用了 6 轮额度中的 2 轮，留下 25 个公开 cell 和 13 份工具证据。答复比较 CIM、IP2 和 ScAN，路线建议完整，但两次正文都缺来源定位。模型给引用质量 0，事实质量待核，总判 `needs_review`。稠密 MAC 负载假设、ScAN 精度、项目成熟度等仍需查证，没有人工裁决。开发批次保留暂定结果，不参与正式排名。

延伸阅读　[Benchmarking 正式题集发布与验收](/episodic/2026/10/16/investigations/darpa/benchmarking-eval/release-20261016.md) · [S01 真实会话开发试评](/episodic/2026/10/16/investigations/darpa/benchmarking-eval/s01/run-report-20261016.md)

[《Benchmarking 评测系统实施记录》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/16/investigations/darpa/benchmarking-eval/implementation-20261016.md)
