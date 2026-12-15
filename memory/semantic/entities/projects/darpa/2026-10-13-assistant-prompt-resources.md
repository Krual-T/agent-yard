---
type: Research Record
title: DARPA Agent 与 Prompt 资源重构
description: DARPA 将 Agent 的通用定义、内置角色和共享 Prompt 放入 Harness，具体主角色与专属能力归 Applications。最终版本统一模型 ID 和资源加载规则，删除 Wiki Fixer 专用角色，保留九个 Wiki 工具。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/2026-10-13-assistant-prompt-resources.md
  title: DARPA Agent 与 Prompt 资源重构（重写前全文）
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/2026-10-13-assistant-prompt-resources.md"
  title: "DARPA Agent 与 Prompt 资源重构 · original-research-record"
---

# DARPA Agent 与 Prompt 资源重构

少坤确认的依赖方向是 Applications → Harness。`harness/assistants/` 提供定义、注册和运行能力解析，bootstrap 统一装配角色。应用主智能体放在各自的 `assistants/main/`，需要专属能力时才另设子角色。

内置角色有 researcher、synthesizer、data_analyst、writer、reviewer、diagram_designer，ID 为 `builtin/<role>`。Chat 直接复用其中五个，`chat/researcher` 因额外需要 `knowledge_search` 和 `knowledge_read_document` 单独定义，继承内置调研 Prompt。Persona 直接用 `builtin/researcher`。少坤选择删除 Wiki Fixer 的角色、Prompt、会话入口及专属校验，开发库含已删除记录在内没有历史会话，九个底层工具保留。

### Prompt 怎样共享

`prompt_paths` 按顺序组合资源。子类可继承整份列表，用 `(*Parent.prompt_paths, own_prompt)` 追加，或重新声明整个元组。调研、写作、数据分析共用 `harness/prompts/shared/zh/process_language.md`。片段使用同一渲染上下文，去除首尾空白后以两个换行连接。

加载器在 `agent/` 内解析路径和 `{runtime_language}`，Jinja 静态依赖使用字面资源名。启动时递归检查缺失、越界、语法、动态依赖和循环。`model_id` 直接使用 `agent_models.yaml` 完整键，工厂、缓存、计费及备用模型共用。六个内置角色用 `deepseek/deepseek-v4-pro`，Chat 主角色用 Flash，Persona 用 Pro。`inherit` 复用父模型实例。

最终提交 `291eaa6` 的独立安装包包含9份资源，9个角色在搜索开关两种设置下共18组基础 Prompt 逐字节一致。相关复验33项、提交选测450项通过。早期版本完成过1,325项非 external 回归，最终合并版全量回归中断，未评估真实模型输出质量，也未推送或部署。

[《DARPA Agent 与 Prompt 资源重构》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/2026-10-13-assistant-prompt-resources.md)
