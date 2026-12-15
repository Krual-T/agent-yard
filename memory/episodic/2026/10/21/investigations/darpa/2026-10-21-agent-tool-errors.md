---
type: Research Record
title: DARPA 等待工具错误、折叠与智能体状态展示排查
description: DARPA 三次等待失败都源于模型抄错数据分析专家的 UUID，绘图专家另有图片 Base64 作为文本发送导致的上下文超限。主、子会话的折叠和状态展示已在开发机更新，短 ID 仍是设计建议。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/21/investigations/darpa/2026-10-21-agent-tool-errors.md
  title: DARPA 等待工具错误、折叠与智能体状态展示排查（重写前全文）
- resource: "conversation://codex/01a15c97-1255-7e40-940d-c112e98d3baa"
  title: "DARPA 等待工具错误、折叠与智能体状态展示排查"
- resource: "http://182.92.185.42:2222/project/cmv87gdy80006o907l68nt5j7/traces/69671dc6df8ea3d2db3416c4605de2c4"
  title: "DARPA 等待工具错误、折叠与智能体状态展示排查"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/19"
  title: "DARPA 等待工具错误、折叠与智能体状态展示排查"
---

# DARPA 等待工具错误、折叠与智能体状态展示排查

少坤从录屏里发现，工具组收起后还留着红色的等待失败项，查询智能体状态也仍在用旧卡片。他让我连子智能体和类似展示一起检查。

### 三次等待为什么立即失败

在“低功耗边缘AI技术选型报告”会话里，数据分析专家的 UUID 末段是 `4c0cc79ad814`，模型三次都写成了 `0c4cc79ad814`。第一次出错后，`list_agents` 已返回正确值，模型仍重复原来的参数。三次调用分别只用了 185、208、200 毫秒，后端都判定目标不属于当前会话。会话树身份校验需要保留。

### 让折叠和状态各自表达清楚

主、子会话共用的 `ToolGroup` 收起后，失败与部分失败项随组隐藏，摘要保留“n 项未完成”，展开可看详情。独立交互和待用户回复项继续显示。正常等待结束默认隐藏，展开显示中性的“等待结束 · N 个子智能体”，消息唤醒时追加“收到新消息”。

等待详情和状态查询改用同一列表，每行展示图标、名称链接和即时状态，按少坤反馈去掉单独占行的“当前状态”表头。完成显示绿色“本轮完成”，运行和排队用旋转图标。目录里找不到的成员显示“智能体不可用”和“状态未知”，暂不提供跳转。

开发前端已更新至 `98d4d1b4`，相关回归、类型检查和构建通过，PR #19 当时待审。浏览器没有可用会话，尚缺视觉验收。

### 另外两件事

绘图专家首轮完成，随后三轮输入均超过 111 万 tokens，已高于模型的 1,048,576 上限，另有 384,000 输出预留。当天另一轮排查发现图片 Base64 被当作文本发送，单减输出预算解决不了问题。

少坤提出改用短 ID。我建议在同一会话树内持久分配 `a0`、`a1` 等编号，主智能体用 `a0`，内部保留 UUID。并发创建应保证唯一，重试沿用原号，删除后不复用，所有工具和消息统一引用，后端仍校验会话归属和权限。这次没有改后端。

延伸阅读　[DARPA Agent 角色、资源与平行对话](/semantic/entities/projects/darpa/agent/architecture.md) · [DARPA 对话容量与上下文整理](/semantic/entities/projects/darpa/agent/context-memory.md)

[《DARPA 等待工具错误、折叠与智能体状态展示排查》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/21/investigations/darpa/2026-10-21-agent-tool-errors.md)
