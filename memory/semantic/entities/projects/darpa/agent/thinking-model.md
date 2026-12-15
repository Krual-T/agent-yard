---
type: Note
title: DARPA Agent 模型配置与思考展示
description: DARPA Agent 的模型调整将写作交给 DeepSeek V4 Pro `max`，绘图交给 GLM-5.3-Flash `low`，其余业务角色使用 DeepSeek Flash `max`。后端保存并回传思考内容，前端默认丢弃思考内容，图片工具则按角色选择直接看图或独立识别。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/agent/thinking-model.md
  title: DARPA Agent 模型配置与思考展示（重写前全文）
- resource: "conversation://codex/01a15884-9023-7c52-8b81-81ba768260cd"
  title: "DARPA Agent 模型配置与思考展示 · owner-proposed-model-routing-20261020"
- resource: "https://api-docs.deepseek.com/zh-cn/guides/thinking_mode/"
  title: "DARPA Agent 模型配置与思考展示 · deepseek-thinking-parameters-20261020"
- resource: "https://api-docs.deepseek.com/zh-cn/guides/vision/"
  title: "DARPA Agent 模型配置与思考展示 · deepseek-vision-parameters-20261020"
- resource: "https://api-docs.deepseek.com/api/create-chat-completion/"
  title: "DARPA Agent 模型配置与思考展示 · deepseek-multimodal-tool-messages-20261020"
- resource: "git://darpa_backend/9d01f7ae"
  title: "DARPA Agent 模型配置与思考展示 · agent-model-routing-implementation-20261020"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/37"
  title: "DARPA Agent 模型配置与思考展示 · agent-model-routing-pr-37"
- resource: "conversation://codex/01a15d6e-1c0f-73c2-83fc-146806fdaa73"
  title: "DARPA Agent 模型配置与思考展示 · owner-pr-workflow-clarification-20261021"
- resource: "https://huggingface.co/zai-org/GLM-5.3-Flash/blob/main/README.md"
  title: "DARPA Agent 模型配置与思考展示 · glm-flash-reasoning-parameters-20261020"
- resource: "git://darpa_backend/2a5611f9/app/core/model_configs/agent_models.yaml"
  title: "DARPA Agent 模型配置与思考展示 · agent-model-catalog-20261020"
- resource: "git://darpa_backend/291eaa63/app/modules/agent/harness/assistants/builtin/diagram_designer/definition.py"
  title: "DARPA Agent 模型配置与思考展示 · diagram-model-change-20261013"
- resource: "git://lifekernel/263ccb9/wiki/projects/darpa-dev-environment.md"
  title: "DARPA Agent 模型配置与思考展示"
---

# DARPA Agent 模型配置与思考展示

## 模型随角色配置

少坤希望写作使用 Pro，其他业务角色主要使用 Flash，并恢复绘图使用 GLM 的配置。我核对过角色继承关系，应用子助手继承的是内置角色固定的 `model_id`，主助手开启思考不会自动改变子助手。调整后的配置如下。

| 角色或用途 | 模型与思考强度 | 看图方式 |
| --- | --- | --- |
| 通用、对标镜鉴、人物顾问主助手及调研、综合分析、数据分析、审验角色 | DeepSeek Flash `max` | `view_image` |
| 内置及对标写作角色 | DeepSeek V4 Pro `max` | `image_reader` |
| 绘图角色 | GLM-5.3-Flash `low` | `view_image` |
| 会话标题、网页提取 | DeepSeek Flash，关闭思考 | — |

少坤给绘图的候选强度是 `low` 或 `medium`，当时 GLM 官方列出 `low`、`high`、`max`，我选了 `low`。上下文整理复用所属角色的模型和强度。

`view_image` 让角色自身模型读取工具消息中的图片，`image_reader` 单独调用 GLM-5.3-Flash `low` 返回观察文字。绘图角色编写 `.drawio` XML，用 draw.io CLI 导出 PNG 后自行看图。锁定的 `langchain-deepseek 1.1.1` 会将多模态工具内容串行化成普通字符串，请求编码时需要恢复含 `image_url` 的内容块数组，保留调用 ID 和图文顺序。

## 思考内容怎样保存和展示

排查 DeepSeek 400 错误时，我发现带工具的请求需要回传历史助手消息中的 `reasoning_content`。客户端补齐回传逻辑，checkpoint 快照和增量写入都保留完整字符串，超过默认 1 MiB 外置阈值也一样。已经丢失的历史思考无法补回。

少坤要求前端暂时隐藏思考，不加按钮。`showReasoning=false` 同时控制接收和显示，历史消息与 SSE 完整消息去除思考字段，纯思考增量跳过 React 更新，游标继续推进。后端照常保存和回传。

模型调整经 PR #37 合入 `main@0e957890`，随后同步到开发机 `develop@e4e89838` 并重启后端。7 项真实供应商测试通过，覆盖两轮工具调用、双图识别、checkpoint 续接和标题生成。前端通过自动检查，未做浏览器交互验收。一次失败测试曾在工具日志中暴露凭据，测试输出已修正，已提醒少坤轮换，尚缺轮换完成的确认。

延伸阅读　[DARPA PR 补齐 develop 与分支规范化](/episodic/2026/10/21/investigations/darpa/2026-10-21-pr-develop-integration.md) · [DARPA 开发机前后端联调环境](/semantic/entities/projects/darpa-dev-environment.md) · [DARPA 前后端 PR 冲突、依赖与提交流程核查](/episodic/2026/10/21/investigations/darpa/2026-10-21-pr-merge-audit.md)

[《DARPA Agent 模型配置与思考展示》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/agent/thinking-model.md)
