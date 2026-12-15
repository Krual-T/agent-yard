---
type: Daily Fact Record
title: 2026-09-20 当日事实记录
description: 少坤完成皮书跨阶段问题诊断，分享写作链改造和 Dify 模型插件两份 PR。DARPA 对话前后端据他说已经连通，Python 重写后的 RAG 仍待测试，检索架构尚未选定。
tags:
- report
- daily
- personal
status: stable
x-lifekernel:
  period: day
  period_id: 2026-09-20
  start: '2026-09-20T08:05:00+08:00'
  end: '2026-09-21T08:05:00+08:00'
  coverage: complete
  profile: periodic-review/v2
  evidence_run: 20260921T080650+0800
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/episodic/2026/09/20/days/facts.md
  title: 2026-09-20 当日事实记录（重写前全文）
---

# 2026-09-20 当日事实记录

### 皮书的语言问题从哪里传来

少坤回看《皮书 v2 case 1》的初稿与返修稿，上午创建《皮书 v2 写作问题诊断与 Prompt 优化建议》。他沿着研究、证据综合、写作蓝图、正文和审读返修追查否定表达过多、标题不凝练、中文生硬的问题，提出优先改第 5—8 步，并写清第 2—4 步应向下游交付什么。

23:06 他分享 PR #784，说明写作主、子智能体统一使用百炼 DeepSeek V4.1 Flash，调整研究、蓝图和正文之间的交接，增加数据分析、PNG 图表交付与阶段产物校验。凌晨他还在改 Prompt。当天没有新案例的对照结果。

### Dify 模型切换临时提到高优先级

陈泽要求将 Dify 的 DeepSeek Pro 切到阿里云组件，评估利用已有内容审查白名单统一换用 DeepSeek V4.1。少坤说明自己同时在做写作和 DARPA，请陈泽定优先级。陈泽定为高优后，少坤于 16:24 分享通义插件 PR #7，新增 DeepSeek V4.1 Flash 和 Qwen 3.8 系列配置与价格，适配思考参数和结构化输出，并升级插件版本。

两人又确认写作 Agent 和 DARPA 使用百炼 DeepSeek Flash，讨论了内容审查的请求头配置。少坤说一次异常工具调用在消息角色改为 `user` 后恢复，傍晚又报告 V4.1 出现语言漂移。

### DARPA 还有哪些选择

少坤告诉刘洋，对话前后端已通，原 Go 实现已整体改写为 Python，RAG 还没跑通。候选方案包括参考腾讯方案，在 PostgreSQL 上结合 pgvector 和 BM25。若测试不理想，可以参考 DATGS 迁回已有 RAG service。他想等 RAG 跑通后选一份主题 PDF，再设计对标报告 Skill。

### 一直忙到凌晨

下午几件事交错，少坤说“事情好多”，感到烦躁。19:03 他还没吃饭，打算晚些再测。凌晨与刘洋、潘孝权聊起人手和作息，他用“强迫症+爱好”形容自己熬夜的原因，提到也许该补一个产品角色。他希望先完成皮书改造，再集中做 DARPA。

少坤还答复文档解析已支持 DOC 2003。凌晨刘洋报告箴言登录接口返回 504，少坤建议检查 Codeup 部署状态。潘孝权把问题指向环境变量路径，01:14 称已恢复。

[《2026-09-20 当日事实记录》的完整记录与原始材料](/archive/records/episodic/2026/09/20/days/facts.md)
