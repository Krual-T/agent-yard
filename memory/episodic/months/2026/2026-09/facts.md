---
type: Monthly Fact Record
title: 2026-09 月事实记录
description: 九月，写作助手走完一次皮书案例，少坤接手 RAG 评估并参与南网现场问题定位。月底仍缺固定条件下的写作复验、DARPA 真实文档全程验证，以及南网临时改动和凭据处置结果。
tags:
- report
- monthly
- personal
status: stable
x-lifekernel:
  period: month
  period_id: 2026-09
  start: '2026-09-01T08:05:00+08:00'
  end: '2026-10-01T08:05:00+08:00'
  coverage: complete
  profile: periodic-review/v2
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/episodic/months/2026/2026-09/facts.md
  title: 2026-09 月事实记录（重写前全文）
- resource: "/episodic/2026/09/04/days/facts.md"
  title: "2026-09-04 当日事实记录"
- resource: "/episodic/2026/09/05/days/facts.md"
  title: "2026-09-05 当日事实记录"
- resource: "/episodic/2026/09/07/days/facts.md"
  title: "2026-09-07 当日事实记录"
- resource: "/episodic/2026/09/08/days/facts.md"
  title: "2026-09-08 当日事实记录"
- resource: "/episodic/2026/09/09/days/facts.md"
  title: "2026-09-09 当日事实记录"
- resource: "/episodic/2026/09/10/days/facts.md"
  title: "2026-09-10 当日事实记录"
- resource: "/episodic/2026/09/11/days/facts.md"
  title: "2026-09-11 当日事实记录"
- resource: "/episodic/2026/09/12/days/facts.md"
  title: "2026-09-12 当日事实记录"
- resource: "/episodic/2026/09/13/days/facts.md"
  title: "2026-09-13 当日事实记录"
- resource: "/episodic/2026/09/14/days/facts.md"
  title: "2026-09-14 当日事实记录"
- resource: "/episodic/2026/09/15/days/facts.md"
  title: "2026-09-15 当日事实记录"
- resource: "/episodic/2026/09/16/days/facts.md"
  title: "2026-09-16 当日事实记录"
- resource: "/episodic/2026/09/17/days/facts.md"
  title: "2026-09-17 当日事实记录"
- resource: "/episodic/2026/09/18/days/facts.md"
  title: "2026-09-18 当日事实记录"
- resource: "/episodic/2026/09/19/days/facts.md"
  title: "2026-09-19 当日事实记录"
- resource: "/episodic/2026/09/20/days/facts.md"
  title: "2026-09-20 当日事实记录"
- resource: "/episodic/2026/09/21/days/facts.md"
  title: "2026-09-21 当日事实记录"
- resource: "/episodic/2026/09/22/days/facts.md"
  title: "2026-09-22 当日事实记录"
- resource: "/episodic/2026/09/23/days/facts.md"
  title: "2026-09-23 当日事实记录"
- resource: "/episodic/2026/09/24/days/facts.md"
  title: "2026-09-24 当日事实记录"
- resource: "/episodic/2026/09/25/days/facts.md"
  title: "2026-09-25 当日事实记录"
- resource: "/episodic/2026/09/26/days/facts.md"
  title: "2026-09-26 当日事实记录"
- resource: "/episodic/2026/09/27/days/facts.md"
  title: "2026-09-27 当日事实记录"
- resource: "/episodic/2026/09/28/days/facts.md"
  title: "2026-09-28 当日事实记录"
- resource: "/episodic/2026/09/29/days/facts.md"
  title: "2026-09-29 当日事实记录"
- resource: "/episodic/2026/09/30/days/facts.md"
  title: "2026-09-30 当日事实记录"
---

# 2026-09 月事实记录

## 写作助手第一次走完整个皮书案例

月初的后端 PR 把 Agent Runtime、九阶段状态机、正文版本域和 HTTP 接口统一起来，皮书有了专属 Skill。团队怀疑 Prompt 过度强调谨慎和澄清，加重了样稿的“AI 味”，于是暂缓 Dify Qwen3.8 升级。学术检索也提出统一搜索账本、隐藏内部来源和 citation 协议。

18 日前后，皮书案例从意图走到审读、返修，暴露出主题漂移、双向论证不足、绝对判断和来源层级混乱。团队开始追查问题怎样跨阶段传播、审读为何漏检。随后样稿收到正向反馈，暂停恢复、阶段 Fork 和审读待办也有了设计，但单次评分出现失真。28 日主、子 Agent 的百炼分层路由因中断和并发容量问题切回 DeepSeek，改用 V4 的建议尚未定下来。

## 从 AI4SS 到 DARPA/RAG

少坤先梳理 Research Field、Project、Thread、Task 与 Sandbox 的含义，把工作台八个入口的问题拆成冷启动、正常推进和补充材料三种场景。月中接下国庆前做出效果的 RAG 评估任务。团队陆续报告异步迁移合入、前后端联调和测试机展示，20 日仍有代码写完却没跑通的情况。

23 日两项 WIP 变更转为可合并，检索方案倾向沿用 Elasticsearch、优化索引组织。月底已有解析服务关系、Fayu 架构图和 Program 材料完整性规则，仍缺真实文档从解析、索引、权限过滤到召回、重排和引用产物的全程结果。

## 文档与南网现场

Word 加粗和脚注下载修复已合入，附件下载改用 ID，Office 解析按内容分流。团队报告了 DOC 回退和 executor 修复，审验入口仍缺 DOC 支持。线上与测试环境的依赖锁文件差异曾引发故障，OCR 的重启恢复和真实负载表现尚待验证。

28 日少坤答应共同处理两天南网问题，随后参与测评归因和独占工具并发冲突定位。政治表述、耗时、意图、字数、图片交接、引注和格式仍有遗留，`main` 临时改动有撤回条件，缺实际撤回结果。

月内多次通过聊天传递动态凭据，未见轮换或撤销结果。11 日少坤提到颈痛已持续三天并牵连后脑勺，20 日又因多项工作切换推迟进食、工作到凌晨，之后的恢复情况未知。

延伸阅读　[2026-09-01 当日事实记录](/episodic/2026/09/01/days/facts.md) · [2026-09-02 当日事实记录](/episodic/2026/09/02/days/facts.md) · [2026-09-03 当日事实记录](/episodic/2026/09/03/days/facts.md) · [2026-09-06 当日事实记录](/episodic/2026/09/06/days/facts.md)

[《2026-09 月事实记录》的完整记录与原始材料](/archive/records/episodic/months/2026/2026-09/facts.md)
