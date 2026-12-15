---
type: Weekly Fact Record
title: 2026-W30 周事实记录（历史迁移）
description: 7 月 20 至 24 日，少坤为 DATGS 补上分层测试、工具输出脱敏和部署保护，并查明会话白屏与摘要压缩失败有关。团队同时推进 Deep Research 汇总、Project MVP、新版写作助手和 RAG 共享索引。
tags:
- report
- weekly
- work
- legacy
status: stable
x-lifekernel:
  period: week
  period_id: 2026-W30
  start: 2026-07-20
  end: 2026-07-25
  coverage: legacy
  profile: legacy-import/v1
  migrated_from: 周报/2026-W30/本周事实记录.md
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/episodic/weeks/2026/2026-W30/facts.md
  title: 2026-W30 周事实记录（历史迁移）（重写前全文）
---

# 2026-W30 周事实记录（历史迁移）

### 测试、脱敏和部署

20 日少坤确认配置重构已合入，统一环境加载和 FastAPI、Celery、启动入口的资源生命周期，重建测试分层并加入 Write Datgs Tests Skill。Sandbox 默认镜像改为 `agent-runtime/sandbox:latest`，预装 Pandoc。陈泽发现路径和行号外露后，少坤统一了 Skill 实时事件和 checkpoint 历史的公开输出。

刘洋提交三个金色版升级 GPT-5.6 的 PR，部署碰上演示。少坤当晚加上会话删除保护，部署前发现 Agent 或自动撰写任务活跃就阻止自动停服。两类拦截均做了测试，他于 23:56 报告已部署，升级任务次日完成。

### 调研与历史消息

覃梦媛提交 Deep Research 子智能体后，少坤发现并发展示需要按 ID 分组，三层委派还会使 `ask` 失效。覃梦媛随后提交 synthesizer，输出 `triangulation.md` 和 `synthesis.md`，支持补调研。少坤提醒潘孝权英文模板还在 v1，中文已到 v2。

22 日潘孝权反馈会话白屏、`human` 消息消失。少坤查到旧消息仍在数据库，`summarization_observed.py` 没识别 `Previous conversation was too long to summarize.`，第二次压缩用这句提示覆盖了 checkpoint 状态。他建议先只读导出，再修中间件、恢复状态。潘孝权提交恢复脚本，测试仍缺图片和早期消息，临时修复暂缓合并。少坤提出分开保存展示历史和模型上下文，子智能体详情另设接口。

### 项目、写作与知识库

陈泽用苏格拉底式追问梳理 Project MVP，随后提交开发方案。少坤建议把这套问法做成团队技能，着手拆分 `system_prompt` 与 skill，并提出将 `agent_runtime` 改名为 `agent_core`，供写作、问答和项目共用。

刘洋提交三类写作任务的双栏工作区和中断恢复流程。为让 AI 知道用户改了什么，少坤提出由修改接口更新 checkpoint state，或让双方都提交 Git 变更，运行时注入 commit ID。

RAG 索引和别名配额各 500，王岚鑫介绍了共享索引加冷热标定方案。揭熔阳发现近期引用过的知识库遭误删，陈泽确认原逻辑有误，揭熔阳当天下午完成重建。

[《2026-W30 周事实记录（历史迁移）》的完整记录与原始材料](/archive/records/episodic/weeks/2026/2026-W30/facts.md)
