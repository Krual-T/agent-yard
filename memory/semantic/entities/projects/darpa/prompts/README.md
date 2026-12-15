---
type: Research Record
title: DARPA 主 Prompt 研究材料
description: 少坤和我对照 Codex、DSH 与 Pi 的指令组织方式，将 DARPA 主 Prompt 从 318 行精简到 51 行。开发机已应用删减，交付改用交付区和相对图片路径，未拆分共享指令或部署服务。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/prompts/README.md
  title: DARPA 主 Prompt 研究材料（重写前全文）
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/system-prompts/darpa-harness-comparison/README.md"
  title: "DARPA 主 Prompt 研究材料 · original-research-record"
- resource: "s3://lifekernel/data/wiki/system-prompts/darpa-harness-comparison/main.darpa.annotated.md?versionId=2d5f9df9-3bde-4063-a319-7c028e77056f"
  title: "逐段标注稿"
- resource: "s3://lifekernel/data/wiki/system-prompts/darpa-harness-comparison/main.darpa.pruned.md?versionId=4a7539a7-cbd9-4c45-b679-1504b1edc997"
  title: "51 行精简稿"
- resource: "s3://lifekernel/data/wiki/system-prompts/darpa-harness-comparison/main.darpa.current.md?versionId=bf8d9398-84c7-4163-a266-b2231b7830b3"
  title: "DARPA 主 Prompt 研究材料 · main.darpa.current.md"
- resource: "s3://lifekernel/data/wiki/system-prompts/darpa-harness-comparison/main.codex.md?versionId=86278dce-aedf-4712-be4e-584eb3bb7abf"
  title: "DARPA 主 Prompt 研究材料 · main.codex.md"
- resource: "s3://lifekernel/data/wiki/system-prompts/darpa-harness-comparison/main.dsh.md?versionId=8d40f2dc-7e8b-41fb-8eaa-1d98aee39512"
  title: "DARPA 主 Prompt 研究材料 · main.dsh.md"
- resource: "s3://lifekernel/data/wiki/system-prompts/darpa-harness-comparison/main.pi.md?versionId=853ec42a-94a5-4b63-ad81-aa3dbf6c4f8a"
  title: "DARPA 主 Prompt 研究材料 · main.pi.md"
- resource: "https://github.com/openai/codex/blob/12cca49c81c8aa6a37a5cc4e39964ee3b70f9458/codex-rs/models-manager/models.json"
  title: "模型目录原文"
- resource: "s3://lifekernel/data/wiki/system-prompts/darpa-harness-comparison/sources/codex/codex-rs/prompts/src/model_instructions.rs?versionId=3e3fb235-5af1-4e31-8e98-e38e6d0656e6"
  title: "指令渲染入口"
- resource: "s3://lifekernel/data/wiki/system-prompts/darpa-harness-comparison/sources/codex/codex-rs/models-manager/src/model_info.rs?versionId=472c1bdc-1916-4d4f-a039-5c2cebb4b6a8"
  title: "模型配置与 fallback 入口"
- resource: "s3://lifekernel/data/wiki/system-prompts/darpa-harness-comparison/sources/codex/codex-rs/models-manager/prompt.md?versionId=3a468b37-acdc-4ca3-a824-0cf30d67f300"
  title: "fallback 原文"
- resource: "s3://lifekernel/data/wiki/system-prompts/darpa-harness-comparison/sources/codex/gpt-6.1-sol.model-messages.json?versionId=c96531ea-2db4-48f2-9f5d-dab0f1333b3f"
  title: "该模型的完整 model_messages"
- resource: "https://github.com/deepseek-ai/deepseek-harness/blob/d743267388641bc76f17c45ce8b4c231aed1d32c/snapshots/session/text-turn/system-prompt.expected.md"
  title: "官方场景快照原文"
- resource: "s3://lifekernel/data/wiki/system-prompts/darpa-harness-comparison/sources/dsh/snapshots/session/text-turn/cordis.snapshot.yml?versionId=242f493f-9dc4-49c2-b4e3-95673397443b"
  title: "该场景的 replay 配置"
- resource: "s3://lifekernel/data/wiki/system-prompts/darpa-harness-comparison/sources/dsh/packages/core/system-prompt/src/index.ts?versionId=655ce6f4-6d64-4e54-941c-8cdd325659ef"
  title: "system-prompt 组装实现"
- resource: "s3://lifekernel/data/wiki/system-prompts/darpa-harness-comparison/sources/dsh/packages/preset/persona/src/index.ts?versionId=9f5eb83b-a361-4033-96ee-af9c00ea7276"
  title: "persona 实现"
- resource: "https://github.com/earendil-works/pi/blob/7d75a0e3eb273dff753d49c066ea29fbe7b3b6f6/packages/coding-agent/src/core/system-prompt.ts"
  title: "官方 builder 原文"
- resource: "s3://lifekernel/data/wiki/system-prompts/darpa-harness-comparison/sources/pi/packages/coding-agent/src/core/system-prompt.ts?versionId=6e6e64c9-8830-4d4f-a50b-0a7f900b3422"
  title: "本地副本"
- resource: "s3://lifekernel/data/wiki/system-prompts/darpa-harness-comparison/sources/pi/tools.prompt-contributions.ts?versionId=f5e14f9c-2ac9-4d64-bf2a-c261e08c8e03"
  title: "工具贡献摘录"
---

# DARPA 主 Prompt 研究材料

DARPA 原主 Prompt 把通用行为、澄清、专家调度、写作交接、具体文种和文件交付都放进了每次对话。简单问答也要加载《中国社会科学报》和决策专报的篇幅、选材与交接要求。写作委派、真实路径和交付目录在多处重复，主助手还被要求调用白名单里没有的 `verify_citations(file_path)`。工具完成注册后，仍须经 `ToolManager.resolve_allowlist` 授权给对应角色。

我对照了三种组织方式。Codex 将稳定职责写入主指令，取样的是 `gpt-6.1-sol` 的 `instructions_template`。DSH 由组件按顺序贡献指令，样本来自官方 `text-turn` 场景快照。Pi 依实际工具和资源组装，样本按源码还原了 `read/bash/edit/write` 四工具的默认组合。三份文本的装配范围和语言不同，字符数无法直接换算成会话 token 成本。

我在原稿全部 318 行上做了 41 处标注，随后按少坤要求逐模块删除。开发机 `fayu-dev-tsk` 上的默认中文 `main.md` 从 19,648 字符减至 51 行、1,142 字符，保留角色、运行环境和用户协作说明。交付采用 `../交付区/` 和相对图片路径，移除发布工具，同步清理专家 Prompt 与 Skill 的失效指令。此次没有实施 `shared/` 拆分，也没有部署或重启服务。

再判断精简效果时，值得看主助手能否从上下文消除歧义，只在答案会改变下一步动作时追问。验收还应覆盖短问答、改写、多来源研究、正式交付和无搜索能力的请求，检查重复请示、过度委派、证据与文件链接。

延伸阅读　[主 Prompt 首轮删减记录](/episodic/2026/10/13/experiments/system-prompts/darpa-harness-comparison/pruning-results.md)

[《DARPA 主 Prompt 研究材料》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/prompts/README.md)
