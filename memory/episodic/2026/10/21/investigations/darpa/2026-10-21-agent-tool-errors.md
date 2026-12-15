---
type: Research Record
title: DARPA 等待工具错误、折叠与智能体状态展示排查
description: 2026-10-21 三次 UUID 误写和绘图专家上下文超限的证据，前端共享展示修复及短 ID 建议
status: draft
sources:
  - resource: conversation://codex/01a15c97-1255-7e40-940d-c112e98d3baa
    author: human:tang-shaokun
  - resource: http://182.92.185.42:2222/project/cmv87gdy80006o907l68nt5j7/traces/69671dc6df8ea3d2db3416c4605de2c4
    author: service:langfuse
  - resource: https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/19
    author: process:codex
generated:
  by: agent:jarvis
  at: "2026-12-15T20:02:24+08:00"
---

# DARPA 等待工具错误、折叠与智能体状态展示排查

2026-10-21，汤少坤根据录屏指出：工具组收起后仍保留红色等待失败项，查看智能体状态仍使用旧卡片。要求同时检查子智能体及类似展示。相关界面约定见[Agent 角色、资源与平行对话](/semantic/entities/projects/darpa/agent/architecture.md)。

## 等待失败的直接原因

会话 `ec9b309c-915b-4364-a9bd-bb7237d9774c`，标题“低功耗边缘AI技术选型报告”；主轮次 `6d9b3bae-8d6b-4858-bf6d-0bbd795f150d` 在北京时间 14:29:39 开始，14:41:02 完成。

三次 `wait_agent` 均传入了错误的目标 UUID：

| 对象 | UUID |
| --- | --- |
| 实际数据分析专家 | `50aa871c-aa5f-5064-bf4f-4c0cc79ad814` |
| 三次等待调用的参数 | `50aa871c-aa5f-5064-bf4f-0c4cc79ad814` |

末段的 `4c0` 被写成 `0c4`。第一次失败之后，`list_agents` 已返回正确 ID，模型仍然继续传入同一个错误值。Langfuse 三次错误均为“目标 Agent 不属于当前会话”；公开工具记录为 `failed`，`status_message` 为 `Tool execution failed`，`output` 为 `null`。三次调用各用约 0.2 秒就返回失败，属于无效目标错误。

| 工具 cell | 位置 | 耗时 | Langfuse observation |
| --- | ---: | ---: | --- |
| `73288723-18a9-55e2-b7b6-d8828295bbbe` | 4191 | 185 ms | `d9853ce49f4658a3` |
| `c837c050-a98d-55e3-bdc2-a46d192d164f` | 4197 | 208 ms | `2c867a94c6ce09e8` |
| `5f8c6114-fd3b-5797-a1d5-d83b21562ab6` | 4201 | 200 ms | `cafc9eb6cb1ebc7b` |

后端 `sessions/agent_control.py` 的 `wait_agent` 使用当前会话树检查目标身份。该校验应继续保留。数据库和 Langfuse 均只读核查，未改写历史。

## 前端修复

- `ToolGroup` 收起时，失败和部分失败调用随组隐藏，摘要保留“n 项未完成”；展开后可以查看记录。独立交互和待用户回复项继续显示。主、子会话共用该组件。
- `wait_agent` 详情与 `list_agents` 的 `kind: agents` 结果共用 `AgentReferenceList`：单人图标、名称链接、每行右侧的当前状态，保留状态查询分页。按本人后续反馈移除独占一行的“当前状态”表头。
- 正常等待到时显示“等待结束 · N 个子智能体”，使用中性状态；消息唤醒追加“收到新消息”。正常结束的等待在实时与历史对话中默认隐藏，展开过程可查看，各成员状态继续反映当前目录中的实际状态。[本人对表头与文案的反馈](conversation://codex/01a15c97-1255-7e40-940d-c112e98d3baa)
- 概览、全部子智能体列表、子会话标题和工具详情共用 `AgentReferenceStatus`。完成显示主题绿色，文案为“本轮完成”；运行和排队使用旋转图标，失败保持错误色。
- `AgentReference` 仅在当前目录中存在目标时提供跳转。未知目标显示“智能体不可用”和“状态未知”；目录更新后可恢复正常引用。

开发机：`fayu-dev-tsk`。共享组件与折叠修复提交为 `c5a475c3`，整合当前工具引用格式的提交为 `dc086b42`；列表与等待文案调整提交 `98d4d1b4` 已合入开发主线。PR #19 最新补充提交 `2c079d4f`，已推送到 `user/tangshaokun/20261021_opt_benchmarking_ui`，PR 保持待审阅。

验证：共享组件与折叠修复通过开发主线 75 项、PR 分支 60 项相关回归；后续列表与文案调整通过开发主线 50 项、PR 分支 41 项受影响范围回归，两个分支的 TypeScript 与变更文件 ESLint 均通过。测试覆盖失败折叠、待回复项保留、实时状态变化、主与子智能体导航及未知目标。已通过 `service/frontend-build.sh` 与 `service/frontend-start.sh` 完成生产构建和前端更新，运行前端版本为 `98d4d1b4`，7000 端口启动就绪；登录入口返回 200，benchmarking 匿名访问返回登录跳转 307，后端 docs 返回 200。后端版本为 `a3b2e3bf`，本次未修改或重启。浏览器工具没有可用会话，尚未进行正常浏览器视觉验收。

## 绘图专家的另一项错误

绘图专家 `7a78afbf-afb1-5a11-a795-3ac1f97b6ddf` 初始轮次正常完成，随后三个轮次因上下文超限失败。Langfuse 与后端日志一致：

| 北京时间 | turn | 输入 tokens | trace |
| --- | --- | ---: | --- |
| 14:39:07 | `e750e20f-17d6-4631-bf00-c0447fb81f80` | 1,116,222 | `edb088329a5072e1fd7e76305e21f7d6` |
| 14:39:25 | `eb2497ab-d213-4d4c-832e-37e876d6d250` | 1,116,409 | `2fc14a704bc214c309003b14e7776f77` |
| 14:40:02 | `6a4fde90-1f5b-488c-b13a-b2aeda12d813` | 1,116,603 | `3c4ba6c84533a83461da5008d2b499fa` |

模型上下文上限 1,048,576 tokens，请求同时预留 384,000 输出 tokens。首次请求总量 1,500,222；输入本身已经超限，减少输出长度不足以解决。同日另一个排查会话已定位图片 Base64 被作为文本发送，详细证据、相关命令失败及导出结果统一见[绘图子智能体错误排查](/semantic/entities/projects/darpa/agent/architecture.md#绘图子智能体错误排查2026-10-21)。本次未修改后端；上下文机制背景见[上下文与长期记忆](/semantic/entities/projects/darpa/agent/context-memory.md)。

## 短 ID 建议，尚未实施

汤少坤提出换用短 ID，允许先完成前端工作。当前建议是在同一棵主、子会话树内分配稳定的 `a0`、`a1`、`a2`；主智能体使用 `a0`。模型工具使用短 ID，内部持久身份仍使用现有 UUID。

分配结果持久保存；并发创建必须唯一，重试同一次创建应复用原编号，恢复历史与删除成员后不重新编号或复用编号。`spawn_agent`、`list_agents`、消息中的发送者及接收者引用统一返回短 ID；`send_message`、`wait_agent`、`cancel_agent` 在后端解析目标并继续验证当前会话范围和原有权限。

实施时优先复用现有 `agent_sessions_thread`、`messages.create_child`、会话树查询与目标校验。模型工具参数和前端事件里的内部身份需要分别处理，历史中已有 UUID 调用也要可恢复。短 ID 可降低抄写错误概率，仍需严格拒绝未知目标。

这项建议尚未修改后端。验收应覆盖并发创建、重放、跨树同名短 ID、历史恢复和未知目标，同时检查工具结果、异步消息与公开展示是否引用同一实际智能体。
