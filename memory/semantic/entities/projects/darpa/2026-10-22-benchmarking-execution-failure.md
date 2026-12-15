---
type: Incident Diagnosis
title: DARPA 对标会话执行失败：步数预算与检查点快照类型
description: 'DARPA 对标会话在第 62 次模型调用时耗尽 500 个图步骤，随后又因大图片外置破坏检查点快照类型而恢复失败。后端 #47 和前端 #27 分离了两种预算，修复快照恢复，并支持从失败轮次继续执行。'
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/2026-10-22-benchmarking-execution-failure.md
  title: DARPA 对标会话执行失败：步数预算与检查点快照类型（重写前全文）
- resource: "http://123.56.234.128:51888/simulator/blueteam/benchmarking?thread=91c1373f-4cae-4bd4-b257-9d6fde0e57df"
  title: "DARPA 对标会话执行失败：步数预算与检查点快照类型 · user-session"
- resource: "conversation://codex/01a161dc-4acf-77f1-b772-913d94f639ba"
  title: "DARPA 对标会话执行失败：步数预算与检查点快照类型 · diagnosis-conversation"
- resource: "https://docs.langchain.com/oss/python/langgraph/errors/GRAPH_RECURSION_LIMIT"
  title: "DARPA 对标会话执行失败：步数预算与检查点快照类型 · graph-limit"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/47"
  title: "后端 PR #47"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/27"
  title: "前端 PR #27"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/48"
  title: "后端 PR #48"
---

# DARPA 对标会话执行失败：步数预算与检查点快照类型

## 报告已经写出，为什么会话仍然失败

少坤提供的“野外视觉终端低功耗边缘AI技术立项研究”运行在 `darpa-test` 后端 `005bb5546e02`。主助手已写入报告并修改四次，随后要求绘图助手修图。最后一个失败工具单元是 `wait_agent`。服务器留有 86,114 字节的 Markdown 报告、800,069 字节的 PNG 和 17,052 字节的 draw.io 源文件，内容与布局尚未复审。

主助手检查点停在 LangGraph 第 500 步。运行版本把图上限和模型调用预算都设成 500，图里的中间件和工具节点也消耗步骤。账单累计 62 次模型调用时图已到顶，按调用次数计算的首次 25% 提醒要到第 125 次才出现。任务当时仍在修订交付物，没有发现无限循环的确证。

## 收尾时又发生了什么

主助手和已发出修订摘要的绘图助手都在恢复消息时报错。两条线程各有一份 1,056,998 字节的图片 URL，超过 1,048,576 字节的内联阈值。过滤器将图片换成引用时，把 `_DeltaSnapshot` 重建成普通 tuple，读回后消息列表多套了一层。我用真实检查点做只读复现，在内存中还原快照类型并重放增量，主助手由 62 条恢复到 66 条，绘图助手由 57 条恢复到 76 条。

## 修复与交付

保存时保留快照类型，读取当前状态、历史和 PostgreSQL 增量时兼容已知异常包装。每个 Agent 每次 Run 默认允许进入模型节点 500 次，第 501 次在请求前终止，persona 保持 30 次。摘要调用和 SDK 重试另计。图默认上限 10,000 步，可用 `AGENT_RECURSION_LIMIT` 覆盖。

迁移 `20261022_0060` 持久化 `status_message`。失败和取消后可沿原 Turn、revision、输入和检查点继续，新 Run 重新计数。开发回归 2,018 项通过、36 项跳过、45 项排除。推送复跑遇到 Redis 连接超时，按少坤授权复用同提交回归，单次跳过后端推送门禁。后端 #47、前端 #27 在整批回退后仍留在 main。交付时 test 尚未发布修复，原会话也未实际续跑。

延伸阅读　[DARPA 并发 PR 范围整理与回退后重提](/episodic/2026/10/22/darpa-pr-scope.md) · [DARPA 测试机发布记录](/semantic/entities/projects/darpa/test-deployment-preflight.md)

[《DARPA 对标会话执行失败：步数预算与检查点快照类型》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/2026-10-22-benchmarking-execution-failure.md)
