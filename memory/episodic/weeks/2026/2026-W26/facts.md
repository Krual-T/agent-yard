---
type: Weekly Fact Record
title: 2026-W26 周事实记录（历史迁移）
description: 6 月 22 日至 26 日，少坤合并了运行时工具重构、DeepResearch 三种模式和 182 处日志异常处理修复。团队还查到历史会话路径错配、调研报告缺少入口、Jina 探针失败和 Dify 误解析思考内容等问题。
tags:
- report
- weekly
- work
- legacy
status: stable
x-lifekernel:
  period: week
  period_id: 2026-W26
  start: 2026-06-22
  end: 2026-06-27
  coverage: legacy
  profile: legacy-import/v1
  migrated_from: 周报/2026-W26/本周事实记录.md
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/episodic/weeks/2026/2026-W26/facts.md
  title: 2026-W26 周事实记录（历史迁移）（重写前全文）
---

# 2026-W26 周事实记录（历史迁移）

### 长会话的存储与恢复

少坤向潘孝权解释，#568 把 `AgentContextState.messages` 改为 `DeltaChannel(snapshot_frequency=50)`，checkpoint 存储从 O(N²) 降至 O(N)，500 轮消息约从 200MB 降到 20MB，并加了 `aget_state_messages()` 兼容读取。22 日合并的 #571 拆出 `runtime_context/`，由 `ToolManager` 统一注册工具，`task` 改为 `spawn_agent`，`write_task_board` 改为 `update_task_board`。

长会话仍出现工具调用消失、答完还在加载、暂停后关不掉。少坤建议前端按 thread 缓存 SSE 消息和索引，刷新后从 `from_index` 续接，收到 done 再清理。潘孝权担心缓存体积，随后提交 #579 改进用户 ID 获取和线程刷新。揭熔阳另查到历史 checkpoint 的 `skill_store_root` 指向两位开发者各自的目录，导致恢复时找不到文件。

### 调研报告与正式成稿

陈泽认为调研报告应交给调研专家写，独立上下文能减少对撰写的干扰。少坤合并 #573，为 Quick、Standard、Deep 分设方法、质量检查和模板，调整主助手、并发调研、写作与审验的调用顺序。揭熔阳提交 #577，处理意图澄清因 JSON 引号卡住的问题。

周五又发现报告可能写在 `workspace/reports`，前端却依赖 `output` 展示。有回答写着 `available at the link above` 却没给链接。调研报告何时需要对用户展示仍未定，字数检查已有任务，尚未排优先级。

### 检索、模型与日志

24 日 mihomo 和 JinaProxy 仍在运行，Jina Search、Reader 的鉴权与非鉴权探针却都拿不到有效结果，25 日凌晨巡检恢复。另一次 `web_search` 未截断，揭熔阳反馈返回规模达 18.7 万，未注明单位。潘孝权提交 #572 截断大字段并保留元数据，陈泽提交 #578 增加 Tavily 兜底，实际切换效果待测。

揭熔阳提交 #576 为临时模型连接错误加重试，随后仍遇到 Aihubmix 连接和 SSL 异常。26 日撰写卡住后，部分写作与大纲改用 DeepSeek V4 Pro。陈泽建议用 high/max，少坤发现当时 Dify 会把思考内容也解析进去，无法直接开启思考。少坤当晚合并 #580，修正 server 下 182 处 loguru `exc_info` 误用，错误级异常改用 `logger.exception()`，部署后的堆栈仍待验证。

[《2026-W26 周事实记录（历史迁移）》的完整记录与原始材料](/archive/records/episodic/weeks/2026/2026-W26/facts.md)
