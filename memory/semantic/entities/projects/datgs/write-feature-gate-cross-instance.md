---
type: Note
title: DATGS 智能撰写跨实例门禁取消故障
description: DATGS 智能撰写曾因共享数据库中的旧版后端门禁被跨实例取消。排查这类故障时，要同时核对各实例的代码版本、门禁配置和数据库连接。
tags:
- work
- datgs
- writing-agent
- incident
- feature-gate
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/datgs/write-feature-gate-cross-instance.md
  title: DATGS 智能撰写跨实例门禁取消故障（重写前全文）
- resource: "http://localhost:2024/chat/write?id=e8297b87-3dde-4d6b-bf4b-782cdfab92d9"
  title: "DATGS 智能撰写跨实例门禁取消故障 · affected-write-workflow"
- resource: "ssh://fayu-dev-tsk/home/tsk/projects/datgs-backend?ref=79ff2d5e3e2d61b25c6842558960dc0233cdaa58"
  title: "DATGS 智能撰写跨实例门禁取消故障 · current-backend-removal-commit"
---

# DATGS 智能撰写跨实例门禁取消故障

## 澄清问题已经生成，为什么用户仍然无法回答

少坤在法雨开发机使用前端 `develop-08-28@c21c2a57840d` 和自己的 `5006` 后端新建写作任务 `e8297b87-3dde-4d6b-bf4b-782cdfab92d9`。两次意图运行相隔约半分钟，均以 `write_disabled` 取消。第二次模型已经生成澄清说明和问题参数，但 `ask_user_question` 的工具单元状态为 `failed`，输出为空，前端只能显示失败卡。

旧版 `_quiesce_for_feature_gate` 会在门禁未启用时扫描数据库中的活跃任务，写入 `write_<feature_state>` 和 `run cancellation requested by feature gate`，再取消相应会话。只要共用写作数据库，一台默认禁用写作的实例就可能中断其他实例的任务。

当时少坤的后端 `951404a8` 已包含删除门禁的提交 `79ff2d5e`。潘孝权账号下的 `6006` 是现场唯一仍在 `WriteHealthResponse` 中要求 `feature_state` 的实例，最值得优先核查。其源码和环境配置未能读取，具体提交及是否连接同一数据库仍待确认。

遇到相同故障，先暂停重试，核对共享库各实例的 `WRITE_FEATURE_STATE` 和版本，升级旧实例或停止其写作协调器。恢复后须看到澄清工具进入 `waiting_for_input`，任务事件不再出现 `write_disabled`。多人开发宜分开写作数据库，或按部署身份限制协调器能处理的任务。

[《DATGS 智能撰写跨实例门禁取消故障》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/datgs/write-feature-gate-cross-instance.md)
