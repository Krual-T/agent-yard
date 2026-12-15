---
type: Note
title: 白山撰写界面的组件与 API 映射
description: 白山撰写界面可沿用写作容器的订阅与业务命令，嵌入箴研问答组件。接入时最容易出错的是确认文档与当前轮次的对应关系、失败恢复以及正式正文和工作副本的区分。
tags:
- datgs
- baishan
- writing
- ui
- api
status: draft
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/semantic/entities/projects/datgs/writing-ui-api-map.md
  title: 白山撰写界面的组件与 API 映射（重写前全文）
---

# 白山撰写界面的组件与 API 映射

## 谁负责状态，谁负责展示

这份接入方案核对了前端 `ccabdb2ec`、箴研展示基线 `60a8d1b746` 和后端 `e24667e686`。`WriteContainer` 保留业务命令，`useWriteConversation` 维护主线程，`useWriteSubagentThreads` 管理子线程。沿用 v1 的 `projectPublicCellsToMessages`，接入箴研 `ChatMessageList`、`AgentToolCallRow` 和 `ZyClarificationCard`。从委派记录的 `child_thread_id` 进入实际子任务，同一阶段可多次派发同类角色。

`GET /write/tasks/{task_id}` 提供业务阶段和正文，线程 `/turns`、`/status` 与 revision 事件流提供运行过程。历史默认每页 3 轮，须完整分页。断流后重读历史和状态。阶段文档统一从主线程 Workspace 分页读完，调研报告的文件 ID 为 `evidence_synthesis`。

## 首发与确认

附件解析后依次创建任务、配置线程、提交 Turn。部分失败保留已完成步骤，复用 `create_idempotency_key` 和 `msg_id`。已有任务但首轮尚未受理时，刷新后仍不能显示已发送。

澄清与两次确认都向原 Turn 的 `/resume` 提交 `cell_id`。确认使用 `confirm`，调整使用 `request_revision` 并附 1 至 8000 字符的意见。只有主线程正在等待输入、当前 Turn/revision 的 `write_complete_stage` 与业务阶段匹配、对应文档完整加载后，才开放确认。切换 Cell 立即清空就绪状态，收到 202 后继续锁定到状态同步。启动撰写自动发生。

## 正文修改

进入 `feedback_revision` 且当轮完成后默认阅读 Head。批注定位用 Python 码点和原文上下文。改稿失败或取消后仍显示已保存候选。整体采用按顺序逐项提交 `accept`，沿用每次返回的新 `state_version`，遇 409 停止并刷新。全部 `keep` 不升版本。Workspace 的 DOCX 下载可能包含未采用修改，正式版本导出需另接。方案通过技术复审，离线原型尚未连接真实业务。

延伸阅读　[白山智能撰写 UI 设计参考](/semantic/entities/projects/datgs/writing-ui-design.md)

[《白山撰写界面的组件与 API 映射》的完整记录和引用](/archive/records/semantic/entities/projects/datgs/writing-ui-api-map.md)
