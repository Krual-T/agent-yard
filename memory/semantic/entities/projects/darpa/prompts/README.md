---
type: Research Record
title: "DARPA 主 Prompt 研究材料"
description: "研究记录：DARPA 主 Prompt 研究材料；适用日期与验证范围见正文"
status: draft
sources:
  - id: original-research-record
    resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/system-prompts/darpa-harness-comparison/README.md"
    author: project:lifekernel
generated:
  by: agent:jarvis
  at: "2026-12-15T20:19:15+08:00"
---

# DARPA 主 Prompt 研究材料

采集日期：2026-10-13，北京时间。目标是与汤少坤共同分析、精简 DARPA 主 Prompt。本目录先保存可比较的参考文本、来源和初步判断。

[逐段标注稿](s3://lifekernel/data/wiki/system-prompts/darpa-harness-comparison/main.darpa.annotated.md?versionId=2d5f9df9-3bde-4063-a319-7c028e77056f)覆盖删减前原稿全部 318 行，共 41 处标注。随后按本人要求逐模块删除，当前为 [51 行精简稿](s3://lifekernel/data/wiki/system-prompts/darpa-harness-comparison/main.darpa.pruned.md?versionId=4a7539a7-cbd9-4c45-b679-1504b1edc997)。交付采用 `../交付区/` 和相对图片引用，发布工具已移除，专家 Prompt 和 Skill 同步清理失效指令；未实施 `shared/` 拆分。验证及限制见[删减记录](/episodic/2026/10/13/experiments/system-prompts/darpa-harness-comparison/pruning-results.md)。

## 并排阅读

| 文件 | 内容与范围 | 行数 / 字符数 |
| --- | --- | --- |
| [main.darpa.current.md](s3://lifekernel/data/wiki/system-prompts/darpa-harness-comparison/main.darpa.current.md?versionId=bf8d9398-84c7-4163-a266-b2231b7830b3) | 删减前采集基线，包含采集时已有的未提交修改 | 318 / 19,648 |
| [main.darpa.pruned.md](s3://lifekernel/data/wiki/system-prompts/darpa-harness-comparison/main.darpa.pruned.md?versionId=4a7539a7-cbd9-4c45-b679-1504b1edc997) | 已应用到开发机的精简稿，包含角色、运行环境与用户协作说明 | 51 / 1,142 |
| [main.codex.md](s3://lifekernel/data/wiki/system-prompts/darpa-harness-comparison/main.codex.md?versionId=86278dce-aedf-4712-be4e-584eb3bb7abf) | Codex 当前公开模型目录中 `gpt-6.1-sol.model_messages.instructions_template` 原文 | 173 / 21,769 |
| [main.dsh.md](s3://lifekernel/data/wiki/system-prompts/darpa-harness-comparison/main.dsh.md?versionId=8d40f2dc-7e8b-41fb-8eaa-1d98aee39512) | DSH 官方 `text-turn` 场景已提交的 system prompt 快照原文 | 30 / 2,767 |
| [main.pi.md](s3://lifekernel/data/wiki/system-prompts/darpa-harness-comparison/main.pi.md?versionId=853ec42a-94a5-4b63-ad81-aa3dbf6c4f8a) | Pi 默认四工具条件下，按当前 builder 和工具贡献文本整理的可读组装稿 | 38 / 2,573 |

字符数包括空白，不代表 token 数；中英文以及不同装配范围不能直接比较 token 成本。原文保持原语言，便于检查具体措辞。

DARPA 原件位于开发机 `fayu-dev-tsk` 的 `/home/tsk/projects/darpa_fullstack/darpa_backend/app/modules/agent/harness/prompts/default/zh/main.md`。原件已应用本轮删减，并更新默认 Prompt 的 CHANGELOG 与经验记录；未部署或重启服务。这里的副本用于阅读对比，不作为应用加载源。

## 上游版本与来源

这里的“最新”统一指采集时官方仓库默认分支 HEAD，并固定到具体 commit。发布版信息单独列出。

| 项目 | 官方仓库 / 分支 | 固定 commit | commit 时间（北京时间） |
| --- | --- | --- | --- |
| Codex CLI | `openai/codex` / `main` | `12cca49c81c8aa6a37a5cc4e39964ee3b70f9458` | 2026-10-13 07:46:16 |
| DSH | `deepseek-ai/deepseek-harness` / `master` | `d743267388641bc76f17c45ce8b4c231aed1d32c` | 2026-10-09 17:31:32 |
| Pi Coding Agent | `earendil-works/pi` / `main` | `7d75a0e3eb273dff753d49c066ea29fbe7b3b6f6` | 2026-10-13 07:37:22 |

采集时 GitHub latest release：Codex 为 `rust-v0.162.1`，Pi 为 `v1.2.0`；DSH 接口未返回 latest release，本次按默认分支取样。Pi 指原 `badlogic/pi-mono` 的 Coding Agent。

### Codex

- [模型目录原文](https://github.com/openai/codex/blob/12cca49c81c8aa6a37a5cc4e39964ee3b70f9458/codex-rs/models-manager/models.json)：选取该目录中 priority 为 1 的 `gpt-6.1-sol`；不表示所有账号和模型使用同一份指令。
- [指令渲染入口](s3://lifekernel/data/wiki/system-prompts/darpa-harness-comparison/sources/codex/codex-rs/prompts/src/model_instructions.rs?versionId=3e3fb235-5af1-4e31-8e98-e38e6d0656e6)：直接使用已解析模型的 instruction template。
- [模型配置与 fallback 入口](s3://lifekernel/data/wiki/system-prompts/darpa-harness-comparison/sources/codex/codex-rs/models-manager/src/model_info.rs?versionId=472c1bdc-1916-4d4f-a039-5c2cebb4b6a8)：配置可以覆盖模型指令；未知模型使用本地 fallback。
- [fallback 原文](s3://lifekernel/data/wiki/system-prompts/darpa-harness-comparison/sources/codex/codex-rs/models-manager/prompt.md?versionId=3a468b37-acdc-4ca3-a824-0cf30d67f300)单独保留。
- [该模型的完整 model_messages](s3://lifekernel/data/wiki/system-prompts/darpa-harness-comparison/sources/codex/gpt-6.1-sol.model-messages.json?versionId=c96531ea-2db4-48f2-9f5d-dab0f1333b3f)保留工具、权限、协作模式等条件片段。`main.codex.md` 仅为其中主指令字段，不是一次 API 请求的全部消息。

### DSH

- [官方场景快照原文](https://github.com/deepseek-ai/deepseek-harness/blob/d743267388641bc76f17c45ce8b4c231aed1d32c/snapshots/session/text-turn/system-prompt.expected.md)。这是已提交的场景期望值，本次没有重新运行该场景，也没有把它当作所有 DSH 配置通用的 prompt。
- [该场景的 replay 配置](s3://lifekernel/data/wiki/system-prompts/darpa-harness-comparison/sources/dsh/snapshots/session/text-turn/cordis.snapshot.yml?versionId=242f493f-9dc4-49c2-b4e3-95673397443b)。场景涉及 `deepseek-v4-flash`、文件工具、后台任务、Web 工具、goal、workflow 和 subagent。
- [system-prompt 组装实现](s3://lifekernel/data/wiki/system-prompts/darpa-harness-comparison/sources/dsh/packages/core/system-prompt/src/index.ts?versionId=655ce6f4-6d64-4e54-941c-8cdd325659ef)：按顺序注册 section，支持全局与 agent scope、变量、persona prefix/suffix、工具 schema 和完整 prompt 覆盖。
- [persona 实现](s3://lifekernel/data/wiki/system-prompts/darpa-harness-comparison/sources/dsh/packages/preset/persona/src/index.ts?versionId=9f5eb83b-a361-4033-96ee-af9c00ea7276)：供单个 agent 的 preset 设置身份及行为。

### Pi

- [官方 builder 原文](https://github.com/earendil-works/pi/blob/7d75a0e3eb273dff753d49c066ea29fbe7b3b6f6/packages/coding-agent/src/core/system-prompt.ts)及[本地副本](s3://lifekernel/data/wiki/system-prompts/darpa-harness-comparison/sources/pi/packages/coding-agent/src/core/system-prompt.ts?versionId=6e6e64c9-8830-4d4f-a50b-0a7f900b3422)。
- [工具贡献摘录](s3://lifekernel/data/wiki/system-prompts/darpa-harness-comparison/sources/pi/tools.prompt-contributions.ts?versionId=f5e14f9c-2ac9-4d64-bf2a-c261e08c8e03)：从同 commit 的 `packages/coding-agent/src/core/tools/{read,bash,edit,write}.ts` 提取对应 `*ToolSystemPromptContribution` 原文。
- `main.pi.md` 条件：四工具 `read/bash/edit/write`，使用各工具默认 snippets/guidelines；没有隐藏工具、customPrompt、forceSystemPrompt、额外 guidelines、APPEND、项目上下文、Skills 或扩展 section。
- 文档安装目录使用 `<PI_PACKAGE_ROOT>`，工作目录使用 `<WORKSPACE>`。文本按源码组装用于阅读，未启动 Pi，也未捕获实际请求。真实会话还会随工具和资源配置变化。

各项目许可证保存在 `sources/<项目>/LICENSE`；Codex 额外保留 `NOTICE`。工具摘录和组装稿的来源同样适用相应上游许可证。

参考采集阶段校验：Codex 主指令与保存的模型字段一致；Wiki 导航与检索索引校验通过。上游 Codex 原文含行尾空格和末尾空行，作为参考保留；空白规范检查针对新增说明和记忆记录。后续删减阶段另见验证记录。

## 当前 DARPA 文本中值得先处理的结构问题

以下保留对删减前基线的分析，行号指向 `main.darpa.current.md`；迁移建议是讨论材料，本轮遵循用户要求仅删除，不实施迁移。

1. **主 Agent 承担了多层规则。** 通用行为与澄清（第 1–103 行）、任务路由与专家协作（第 104–199 行）、写作交接和文种要求（第 200–247 行）、文件和引用协议（第 248–283 行）都集中在主 prompt。每次简单问答也会加载这些条件规则。
2. **澄清规则反复定义。** 第 25–74 行先给阻塞判定，再列任务类型、禁止动作、实际提问要求、选项规范和写作冲突。可以围绕“哪些信息会改变下一步动作、是否能从已有上下文解决”形成一个权威规则，具体文种判定交给对应工作流。
3. **流程要求跨章节重复。** 研究由主 Agent 编排、写作必须委派、正式文件进入交付目录、传递真实路径等要求分别出现在路由、协作、写作和交付章节。后续应为每项规则确定一个维护位置。
4. **具体文种规则占据常驻上下文。** 《中国社会科学报》、决策专报的选材、问题数量、交接字段和篇幅区间只服务部分任务。适合在文种 Skill 或写作专家中按任务提供。
5. **指令与配置的工具能力不一致。** 主 prompt 第 280 行要求调用 `verify_citations(file_path)`，`applications/chat/assistant.py` 的 `tool_allowlist` 没有此名称。`AssistantManager` 调用 `ToolManager.resolve_allowlist` 按白名单组装工具，注册该工具本身不会赋予主 Agent 使用权。迁移引用规则时需同时明确校验责任与工具配置。
6. **结尾有空标题。** 第 313、315 行的“反例”“改写示例”没有对应完整内容，随后只有两句过程说明。精简时可以直接删除空结构。

## 可以迁移的设计

| 参考 | 值得采用的机制 | 对 DARPA 的作用 |
| --- | --- | --- |
| Codex | 按授权、执行、沟通、工具等稳定职责组织主指令；模型和模式另行提供片段 | 明确主 Agent 的基本行为与结束条件 |
| DSH | 工具和组件贡献各自的指令，运行时有序组装 | 把工具使用说明放回提供相应能力的工具或组件中，降低多处维护成本 |
| Pi | 简短主身份、按实际工具生成规则、按需加入项目上下文与 Skills | 让常驻 prompt 聚焦普遍适用的规则 |

逐段处理建议见标注稿。主 prompt 候选职责包括：理解目标、持续执行、必要澄清、工具与委派选择、核验与交付。citation、文件路径及并发上限等机器协议需要结合实现保留正确入口。共享片段可复用现有 `prompt_appendix_paths` 加载，业务工作流继续承担研究、写作和审验的详细要求。

精简后的验收需要覆盖简单问答、关键歧义、已有材料改写、多来源研究、正式文件交付，以及无搜索能力的请求；同时核对已授权操作是否被重复询问、短任务是否被升级为多代理流程、证据和文件链接是否有效。
