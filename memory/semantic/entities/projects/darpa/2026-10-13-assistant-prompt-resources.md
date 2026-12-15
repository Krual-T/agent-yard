---
type: Research Record
title: "DARPA Agent 与 Prompt 资源重构"
description: "研究记录：DARPA Agent 与 Prompt 资源重构；适用日期与验证范围见正文"
status: draft
sources:
  - id: original-research-record
    resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/2026-10-13-assistant-prompt-resources.md"
    author: project:lifekernel
generated:
  by: agent:jarvis
  at: "2026-12-15T20:14:31+08:00"
---

# DARPA Agent 与 Prompt 资源重构

2026-10-13，用户确认 Harness 提供 Agent 定义基础能力及内置子智能体，Applications 定义具体主智能体和专属子智能体，也可复用内置角色；随后授权开始重构，并要求考虑 Prompt 共享。

## 最终归属

以下路径相对开发机 `darpa_backend/app/modules/agent/`：

- `harness/assistants/{base.py,manager.py,bundle.py}`：定义、注册与运行能力解析。
- `harness/assistants/builtin/<role>/{definition.py,prompts/zh.md}`：内置子智能体。
- `harness/prompts/shared/zh/process_language.md`：共享语言规范。
- `harness/prompts/CHANGELOG.md`：Prompt 变更记录。
- `applications/chat/assistants/main/{definition.py,prompts/zh.md}`：Chat 主智能体。
- `applications/chat/assistants/subagent/researcher/definition.py`：Chat 专属调研角色，继承内置 Prompt 列表。
- `applications/persona/assistants/main/{definition.py,prompts/zh.md}`：Persona 主智能体。

六个内置角色为 researcher、synthesizer、data_analyst、writer、reviewer、diagram_designer，ID 为 `builtin/<role>`。Chat 直接引用五个内置角色，仅为额外的 `knowledge_search` 和 `knowledge_read_document` 保留 `chat/researcher`；Persona 直接引用 `builtin/researcher`。基础定义不自动注册内置角色，由 bootstrap 统一装配；依赖方向为 Applications → Harness。

用户随后要求主智能体直接放在 `main/`，并明确选择删除 Wiki Fixer 专用角色。角色定义、Prompt、独立会话入口和专属校验已移除，底层九个 Wiki 工具保留。删除前只读查询开发库，Wiki Fixer 历史会话（含已删除会话）为零，无需迁移。删除内容可通过 Git 历史恢复。

`model_id` 直接对应 `agent_models.yaml` 的完整键，模型工厂、缓存、计费标识及备用模型统一使用该 ID。六个内置角色统一为 `deepseek/deepseek-v4-pro`；Chat 主角色保持 Flash，Persona 使用 Pro。子角色的 `inherit` 复用父模型实例，缺少父模型或未知模型直接报错。

## Prompt 共享方式

- 整份 Prompt：直接引用内置角色；应用专属角色可继承父类的 `prompt_paths`，`chat/researcher` 已采用这种方式。
- 共享片段：通过有序 `prompt_paths` 组合，使用相同渲染上下文。调研、写作、数据分析共用 `harness/prompts/shared/zh/process_language.md`，由 `harness.prompts.PROCESS_LANGUAGE_PROMPT` 公开资源位置。
- 场景追加：声明 `(*Parent.prompt_paths, own_prompt)`；重新声明整个元组时替换父类列表。各片段去除首尾空白后以两个换行连接。
- 应用内部共享片段由应用维护；无需提前创建没有消费者的共享目录。

用户确认将并行的 Prompt 路径修改合并验证和提交。当前统一字段为 `prompt_paths`，每项使用 `Path(__file__).parent / "prompts/{runtime_language}.md"` 等路径定位资源；加载器接受 `agent/` 内的绝对路径及相对路径，展开语言占位符后检查边界。Markdown 继续支持 Jinja 变量与条件；静态 include/import/extends 依赖按字面资源名解析，不在依赖中替换语言占位符。启动时递归校验资源缺失、语法错误、动态依赖及循环；校验与运行使用同一加载器。打包规则 `app.modules.agent = ["**/prompts/**/*.md"]` 覆盖角色、Harness 共享片段及应用共享片段。

## 首次资源迁移验证（a018014）

- 14 个角色、搜索开启／关闭，共 28 组迁移前后完整渲染逐字节一致。
- 真实 AssistantBundle 验证附录顺序；删除附录后未通过启动校验。
- Wheel 包含全部 10 份当前模板资源，不含旧 `prompts/default/` 或 `harness/subagents/` 文件；从解压后的安装包实际导入，再验证渲染和附录。
- 独立源码复审通过，复审者没有独立执行测试。
- 测试治理检查通过；全套非 external 回归 **1,325 passed、2 skipped、30 deselected**，17 条 warning，用时 719.25 秒。未运行 external 测试，也未用模型输出评估行为质量；本轮等价验证针对 Prompt 装配后的文本。

远端目标为 `fayu-dev-tsk:/home/tsk/projects/darpa_fullstack/darpa_backend`，任务起点 HEAD 为 `5993126`。开发机原有主 Prompt 精简、交付区和 presentation 重构等并行未提交修改，本轮以开始时工作树快照制作增量补丁，保留原改动与知识库 TODOS 暂存内容。由于移动的 Prompt 和部分共享文件依赖这些既有修改，不混合创建后端提交；未 push、部署或重启服务。

后端维护说明位于 `docs/experience/assistant-prompt-resources.md`。基线、补丁与验证日志保存在远端 `.test-impact/assistant-resources-20261013/`。第一次打包发现旧 build 缓存包含已删除目录，已将原 build 可恢复地移入上述证据目录，再干净构建。

## 工作区提交

同日用户明确要求整理并提交 DARPA 工作区。检查已有改动与验证记录后，按以下范围提交：

- 后端 `9e06473`：知识库接入与后续维护待办，包含暂存区和工作树中的完整文档。
- 后端 `a018014`：Agent 定义及共享 Prompt、主 Prompt 精简、交付区文件与图片资源处理、presentation 命名重构及相关测试。共 116 个文件，这些修改共用 bootstrap、角色定义和资源配置，作为一组提交。
- 前端 `291e971`：项目协作规则。

两个后端提交分别运行 `quality_gate.py commit --staged`，均为 946 passed、2 skipped、6 deselected；日志为上述证据目录中的 `commit-todos.log` 和 `commit-agent.log`。本次只整理已有改动，没有新增功能代码；先前完整非 external 回归结果仍见上文。提交后前后端 `git status --short` 均为空，保留忽略的运行数据及验证材料。未推送、部署或重启服务。

## 模型 ID、应用角色目录与 Path 定位验证

最终目录、模型和 Wiki Fixer 删除范围见本文前两节。模型验证使用真实 YAML、模型实例和完整 AssistantBundle，不发送模型请求；测试覆盖父模型继承、未知 ID 拒绝、显式备用模型及缓存、计费标识和角色超时配置。Path 验证覆盖继承、覆盖、语言占位符、共享片段、缺失文件，以及绝对路径、父目录路径和符号链接越界拒绝。

最终 wheel 从独立解压目录导入，9 个角色在两种搜索设置下共 18 组基础 Prompt 渲染逐字节一致；对照遵循运行时的片段去除首尾空白、两个换行拼接规则。9 份资源齐全，旧应用目录与多余主角色目录均不在安装包。日志为开发机 `.test-impact/assistant-models-20261013/wheel-runtime-list.log`。模型、Persona 和 Prompt 相关复验 33 passed，日志为同目录 `merged-diagnostic.log`。

首次提交门禁执行期间合并了并行的 Path 修改，开发机同期出现高负载；原测试运行已中断，不能作为最终验收。交付文件的两个失败项在未修改代码的情况下复验通过，所在文件共 21 passed；原因尚未确定。用户确认本轮按相关测试、安装包验证和按变更选择的提交门禁验收；合并版本的全量回归已中断，停止前 51 passed、2 skipped、30 deselected，剩余范围未执行。

Prompt 列表修改在第二次门禁期间删除了 Chat researcher 的包装模板；测试进程已加载旧定义，后续启动校验因此集中报缺少该文件。该次门禁失败，未提交；新进程读取完整列表版本后，上述 33 项相关复验全部通过。

最终后端提交为 `291eaa6 refactor(agent): unify assistant packages and model ids`，共 60 个文件。Git Hook 门禁治理 28 passed，按变更选择的业务测试 **450 passed、12 deselected**，5 条 warning，用时 488.89 秒；日志为 `merged-commit.log`。提交后后端工作区干净。未推送、部署或重启服务。
