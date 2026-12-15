---
type: Research Record
title: Codex 子智能体交互与 DARPA 异步改造调研
description: DARPA 将子任务改为独立后台执行，主子助手共用持久收件箱和两种消息投递时机，每轮结束释放执行资源并保留上下文。改造已合入开发机并启用，确定性测试通过，真实模型协作因连续120秒收不到内容而未完成验收。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/agents/async-subagents.md
  title: Codex 子智能体交互与 DARPA 异步改造调研（重写前全文）
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/2026-10-15-async-subagents-research.md"
  title: "Codex 子智能体交互与 DARPA 异步改造调研 · original-research-record"
- resource: "https://developers.openai.com/api/docs/guides/responses-multi-agent"
  title: "Codex 子智能体交互与 DARPA 异步改造调研 · OpenAI Multi-agent"
- resource: "https://learn.chatgpt.com/docs/agent-configuration/subagents"
  title: "Codex 子智能体管理"
- resource: "https://docs.langchain.com/oss/python/langchain/multi-agent/subagents"
  title: "Codex 子智能体交互与 DARPA 异步改造调研 · LangChain Subagents"
- resource: "https://docs.langchain.com/oss/python/langgraph/use-subgraphs"
  title: "Codex 子智能体交互与 DARPA 异步改造调研 · Subgraphs"
- resource: "https://docs.langchain.com/oss/python/langgraph/persistence"
  title: "Codex 子智能体交互与 DARPA 异步改造调研 · Persistence"
- resource: "https://docs.langchain.com/langsmith/background-run"
  title: "Codex 子智能体交互与 DARPA 异步改造调研 · Background runs"
- resource: "https://docs.langchain.com/langsmith/streaming"
  title: "Codex 子智能体交互与 DARPA 异步改造调研 · Streaming"
- resource: "https://docs.langchain.com/oss/python/deepagents/async-subagents"
  title: "Codex 子智能体交互与 DARPA 异步改造调研 · Async subagents"
- resource: "https://docs.langchain.com/oss/python/langchain/middleware/custom"
  title: "LangChain 自定义 Middleware"
---

# Codex 子智能体交互与 DARPA 异步改造调研

## 为什么父助手可以先回答

原来的 DARPA 已给子助手独立线程和 checkpoint，但 `spawn_agent` 要等子图跑完才返回。少坤希望研究任务启动后还能继续聊天、补充比较维度，等资料齐全再写报告。Codex 源码 `966932124` 提供了一个参考模型，子助手独立运行，主助手自行决定何时等待。收到一条通知后，还要检查所需结果是否齐全。

DARPA 沿用 Sessions、LangGraph 和 API 进程内协调器。Thread 保存助手身份与上下文，每个 Turn 承担一轮工作。`spawn_agent` 提交后返回标识，`list_agents` 查看进展，`wait_agent` 固定等待指定 Turn/revision 的全部或任一结果，超时只结束等待。另两个工具是 `send_message` 和 `cancel_agent`。与当时 Codex 分设追加任务工具的做法不同，DARPA 给闲置助手发信就能启动新一轮。

## 补充、等待与取消

主子助手共用 PostgreSQL 收件箱。`immediate` 在工具结果完整、下一次调用模型前交付，也能提前唤醒等待。`after_current` 等整轮结束再交付。等待人工回答时，普通消息排队，回答走专门恢复入口。每个线程同时只允许一个执行者写 checkpoint，消息按标识去重。

主助手自然答完，子任务继续。取消会停止目标工作及其后代，清除此前排队的要求，后续新消息仍可沿用原上下文。每轮确认停止后释放 Task 和执行所有权，保留成果。会话级 SSE 持续推送子任务变化，成果按 Turn/revision 保存，重发时旧结果留在原版本。关闭页面不取消任务，API 进程意外退出后的自动续跑未纳入这次改造。

## 开发机交付到哪一步

前端 `406ceda6`、后端 `dc523b94` 已合入 `develop` 并重启。数据库从 `20261015_0050` 升至 `0051`，新增线程运行配置和消息表，登录页、后端文档及接口可访问。后端最终相关回归488项通过、5项外部测试排除，治理44项通过。前端通过类型检查、Lint、11项协议测试和生产构建，未做浏览器视觉验收。

真实模型测试中，主助手已调用启动、列出和等待工具。子任务使用 `deepseek-v4-pro`，120秒内收到0个内容块。独立请求只回复 OK 也超时，问题集中在模型传输或响应环节。真实业务中从委派到汇总、闲置唤醒和正常回收的完整过程仍缺一次成功验证。

延伸阅读　[LangGraph State 与存储机制：DARPA 实查](/semantic/concepts/agents/langgraph-state-storage.md) · [Fayu 开发机磁盘占用与 DATGS 工作树回收](/episodic/2026/10/23/investigations/git-worktrees/2026-10-23-development-disk-audit.md)

[《Codex 子智能体交互与 DARPA 异步改造调研》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/agents/async-subagents.md)
