---
type: Note
title: AI4SS 10月29—30日集成记录
description: AI4SS 首轮集成的关键依赖是共享会话的运行归属、历史恢复和基础收发。旧客户端兼容与共享库迁移分别处理，前端借助 DARPA 协议样例并行开发，随后完成真实会话联调。
tags:
- wiki-curation
status: draft
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/semantic/entities/projects/datgs/ai4ss/integration-2026-10-29-30.md
  title: AI4SS 10月29—30日集成记录（重写前全文）
---

# AI4SS 10月29—30日集成记录

### 为什么基础对话要等到 D

后端按 A → B → E → D 推进，D 还依赖 C。A 解决工具身份，B 提供 v1/v2 公开投影、工具详情、上下文用量和运行归属，E 负责历史、快照与断线恢复，D 提供消息收发和运行控制。前端刷新会话就要读取 `agents`，普通发送要用 `messages`，所以缺少 D 时连基础对话也走不通。

少坤要求前端提前开发。FE4 用符合 DARPA 实际 HTTP/SSE 格式的样例驱动 `src/agent-conversation/` 原客户端，研究创建显式选 v2，已有 v1 线程保留原版本。后续与 E/D 完成真实联调，停止后可不发新消息直接继续。文件增强 F1/F2 单独后置，#933 当时仍有合并冲突。

### 共享后端怎样判断旧运行已停止

少坤确认 AI4SS 没有要迁移的业务旧对话，测试数据也未在这轮删除。公共会话和写作入口共用运行协调器，其他应用的历史仍需保留。跨应用抽查共 13,974 轮，5,191 轮留有 `active_run_id`，其中未删除线程的最新终态有 4,195 轮、等待态有 40 轮保留身份。实际需恢复数量还取决于停止证据。

旧 Redis 标记 `1` 在清理退出前就写入，且两小时过期。B 改为等待执行和清理退出，核对原 owner 后持久化 `stopped_run_id`，新运行认领时清空。旧记录不批量回填。隔离升级实验中，两条完成会话和一条等待会话逐条确认停止后，重发、删除和原 checkpoint 续答均成功。#935 的 `3fe99280` 仍曾因完成落库与取消相撞、Redis segment 丢失而阻塞新消息，独立审阅当时建议暂缓合入。后续普通 DATGS 兼容部署已使用包含最终修复的 `ccb9a299`。

### 共享库恢复正式迁移

共享库曾登记源码中找不到的 `20261026_0001`，且用户复合主键、时间精度及额外对象与参考库有差异。登记由外部变为 `20261029_0001` 后，#939 用正式迁移 `20261030_0001` 纳管已有结构，保留历史内容。少坤合并后，执行前共享库已升至该版本。随后 `upgrade head` 无待执行项，版本和结构检查通过，相关八表行数未变。

延伸阅读　[AI4SS 开发进展与历史入口](/semantic/entities/projects/datgs/ai4ss-development-plan.md) · [AI4SS 前端接口复用与 mock 开发约定](/semantic/entities/projects/datgs/ai4ss-frontend-contract.md) · [DATGS 自动化测试与团队门禁治理](/semantic/entities/projects/datgs/test-governance.md) · [AI4SS 前端组件设计依据](/semantic/entities/projects/datgs/ai4ss/frontend-component-design.md)

[《AI4SS 10月29—30日集成记录》的完整记录和引用](/archive/records/semantic/entities/projects/datgs/ai4ss/integration-2026-10-29-30.md)
