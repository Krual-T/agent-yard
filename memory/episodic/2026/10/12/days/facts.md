---
type: Daily Fact Record
title: 2026-10-12 日事实记录
description: DARPA 的 13,922 份独立文档正式入队，经历超时暂停、ES 写入超限和任务粒度调整后恢复处理。少坤还盘点了蓝藻分类资产，协调 DATGS/RAG worker 迁移，并在次日复盘中确定毕业创新点的评估顺序。
tags:
- report
- daily
- personal
status: stable
x-lifekernel:
  period: day
  period_id: '2026-10-12'
  start: '2026-10-11T23:30:00+08:00'
  end: '2026-10-12T23:30:00+08:00'
  coverage: complete
  profile: periodic-review/v2
  evidence_run: 20261012T233301+0800
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/episodic/2026/10/12/days/facts.md
  title: 2026-10-12 日事实记录（重写前全文）
---

# 2026-10-12 日事实记录

## 蓝藻分类与毕业

少坤准备重启蓝藻分类。助手找到五类共 4,161 张图片、权重、ONNX 和旧评测，方案却写着 4,241 张。训练源码和旧逐图划分都没找回，旧成绩暂时无法复现。这轮没有训练或验证 ONNX。

13 日回看时，少坤说毕业路径清楚后可以与法雨工作并行。他同意先结合文献、实验和导师要求，判断现有成果够不够支撑第一点、该补什么，再收窄第二点的搜索范围。

## DARPA 整包导入

少坤要求原 ZIP 按公告归档，解压成员沿用各自 UUID。DARPA 采用专用类型和整包入口，禁止前端普通上传，页面保留项目、公告和文档的关系。向量携带业务属性，通用解析、索引和摘要仍由各类知识库共用。

为防线上 Celery 误领开发任务，少坤选用 Redis 逻辑库 75、76、77 分别承载 broker、结果和缓存。助手报告 517 份 ZIP 留作归档，13,922 份文档全部入队，并发上限 5。

两份 PPT 图片识别耗尽 120 秒预算，触发整库暂停。另有 Excel 的 ES 请求约 24.45 MiB，超过 15 MiB 限制。少坤同意停止全量回归，凭专项测试和提交检查部署修复。模型请求最多尝试 4 次，单文档临时故障不再暂停整库，ES 按 5 MiB 拆批。晚间又把成组执行改为每份文档一个 Celery 任务，由一个 worker 的五个进程随时补位。到日报截止时，Taskiq 刚获准并行尝试。

## 团队和工具

审验与新智能撰写共用 Agent turn，部署检测已覆盖 pending、running，仍可能漏掉 pausing。陈泽处理 ES 白名单后，邓采方报告 Paddle 机器已部署 5 个知识库、4 个审验 worker，API Server 的 4 个审验 worker 和旧 MinerU 机器的审验 worker 已停。旧知识库 worker 是否停用尚未确认。

少坤当晚把对标镜鉴五条进展交给刘洋修改，注明问答待验证、模块未上线。助手另报告完成文字、图解、交互 HTML、定制视频四级 `output-style` Skill，尚未实跑。Codex Linux App 升至 `26.1007.21434`，独立 CLI 升至 `0.162.1`，保留 `CODEX_CLI_PATH` 覆盖。

延伸阅读　[2026-10-12 本人复盘补充](/episodic/2026/10/12/days/reflection.md)

[《2026-10-12 日事实记录》的完整记录与原始材料](/archive/records/episodic/2026/10/12/days/facts.md)
