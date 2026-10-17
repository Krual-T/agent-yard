---
type: Note
title: "DARPA 对话容量与上下文整理"
description: "256K 对话预算、容量展示、整理事件与摘要输入缺口"
status: stable
generated:
  by: process:codex
sources:
  - id: owner-usage-reflection-20261018
    resource: conversation://codex/01a14a8a-b021-7880-80c6-1cafbd9796f1
    author: human:tang-shaokun
  - id: owner-compaction-wait-hint-20261017
    resource: conversation://codex/01a1478e-531e-7d91-8451-8c5dcee1664b
    author: human:tang-shaokun
  - id: owner-context-percentage-20261015
    resource: conversation://lifekernel/2026-10-15-darpa-context-percentage
    author: human:tang-shaokun
  - id: context-percentage-validation-20261015
    resource: command://ssh/fayu-dev-tsk/2026-10-15-context-percentage-validation
    author: system:jarvis
  - id: context-compaction-harness-research-20261015
    resource: ../../../../research/darpa/context-compaction-harness-research-20261015.md
    author: system:jarvis
  - resource: git://lifekernel/263ccb9/wiki/projects/darpa-dev-environment.md
    author: process:codex
---

# DARPA 对话容量与上下文整理

截至 2026-10-15，容量展示和整理事件已合入开发机 `develop` 并部署。本人选定应用对话预算 256,000 token、整理阈值 90%；百分比按实际输入用量除以 230,400 计算，最高显示 99%。模型原始容量元数据保持原义。此前按模型容量 70% 整理的规则已由该方案替代。[本人要求](conversation://lifekernel/2026-10-15-darpa-context-percentage)

## 已确认交互与实现

- 2026-10-17 本人要求压缩触发时补充等待时长提示；共用消息区在 running 状态显示“正在整理前面的对话 · 可能需要几分钟”。前端功能提交 `45b88cfe` 已合入开发机 `develop`，验证及服务状态见[调试台后续改造记录](../../../../research/darpa/2026-10-17-application-model-selector-audit.md#调试台历史筛选与简洁地址2026-10-17-后续改造)。
- 发送按钮旁显示小圆环，黑色浮层为“本次对话记忆”“已用 XX%”“内容较多时会自动整理”。实际用量为零或为空时隐藏；不显示模型标识、分母或“上次请求”。
- `agent_sessions_thread.context_usage` 只保存 `input_tokens` 与 `context_limit_tokens`；`used_percentage` 由后端按当前阈值计算。正常请求完成后通过 SSE 更新，摘要调用不覆盖容量；主子助手分别保存，迟到旧请求不得覆盖新快照。
- `context_compaction` Cell 保存 running/completed/failed/cancelled，刷新可恢复；摘要应用到图状态并开始后续模型调用时发布完成。取消、异常和子任务结束会收尾，摘要模型的内部文本不进入公开消息。
- 主子助手共用整理入口，近期消息预算 25,600 token。触发使用校准后的估算，UI 使用正常请求返回的实际输入量，两者仍可能不同。

## 已知缺口与验证边界

开发机当日安装 `langchain 1.4.0`、`langchain-core 1.6.3`，`SummarizationMiddleware.trim_tokens_to_summarize=4000` 未覆盖：只将待整理旧消息末尾约 4K token 送入摘要模型，却用摘要替换整个旧消息区间。更早的目标、约束和上一份摘要可能未进入总结；已确认代码机制，尚未判定具体业务会话损失。预算与展示修改没有修复此问题。

2026-10-18 补 15 日复盘时，面对此前是否遇过 DARPA 长对话忘掉早先要求的问题，本人回答：“还没 darpa我没有深度使用 比较少遇到这个问题”。截至这次回述，本人尚未深度使用 DARPA，也未提供与该缺口明确对应的实际经历；保留其“较少遇到”的表述，不扩大为从未发生或风险已排除。这次发现按排查得到的实现风险记录，实际使用影响仍未明确。[本人回述](conversation://codex/01a14a8a-b021-7880-80c6-1cafbd9796f1)

最新百分比版本通过后端 44 项治理、529 项相关回归，前端容量用例、类型检查、ESLint 与构建通过；聊天回归 24 项通过、2 项既有切换会话脚本失败，修改前同样复现。未做浏览器交互验收。服务重启后数据库为 `20261015_0051`，API 与 Taskiq 就绪，前端和 API 入口返回 200。[实施验证](command://ssh/fayu-dev-tsk/2026-10-15-context-percentage-validation)

日志在开发机 `service/.run/context-percentage-*-20261015.log`，固定源码与五家方案比较见[上下文整理调研](../../../../research/darpa/context-compaction-harness-research-20261015.md)。开发位置和历史提交映射见[环境入口](../../darpa-dev-environment.md)。
