---
type: Research Record
title: DARPA 主 Prompt 研究材料
description: 少坤和我对照 Codex、DSH 与 Pi 的指令组织方式，将 DARPA 主 Prompt 从 318 行精简到 51 行。开发机已应用删减，交付改用交付区和相对图片路径，未拆分共享指令或部署服务。
status: draft
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/semantic/entities/projects/darpa/prompts/README.md
  title: DARPA 主 Prompt 研究材料（重写前全文）
---

# DARPA 主 Prompt 研究材料

DARPA 原主 Prompt 把通用行为、澄清、专家调度、写作交接、具体文种和文件交付都放进了每次对话。简单问答也要加载《中国社会科学报》和决策专报的篇幅、选材与交接要求。写作委派、真实路径和交付目录在多处重复，主助手还被要求调用白名单里没有的 `verify_citations(file_path)`。工具完成注册后，仍须经 `ToolManager.resolve_allowlist` 授权给对应角色。

我对照了三种组织方式。Codex 将稳定职责写入主指令，取样的是 `gpt-6.1-sol` 的 `instructions_template`。DSH 由组件按顺序贡献指令，样本来自官方 `text-turn` 场景快照。Pi 依实际工具和资源组装，样本按源码还原了 `read/bash/edit/write` 四工具的默认组合。三份文本的装配范围和语言不同，字符数无法直接换算成会话 token 成本。

我在原稿全部 318 行上做了 41 处标注，随后按少坤要求逐模块删除。开发机 `fayu-dev-tsk` 上的默认中文 `main.md` 从 19,648 字符减至 51 行、1,142 字符，保留角色、运行环境和用户协作说明。交付采用 `../交付区/` 和相对图片路径，移除发布工具，同步清理专家 Prompt 与 Skill 的失效指令。此次没有实施 `shared/` 拆分，也没有部署或重启服务。

再判断精简效果时，值得看主助手能否从上下文消除歧义，只在答案会改变下一步动作时追问。验收还应覆盖短问答、改写、多来源研究、正式交付和无搜索能力的请求，检查重复请示、过度委派、证据与文件链接。

延伸阅读　[主 Prompt 首轮删减记录](/episodic/2026/10/13/experiments/system-prompts/darpa-harness-comparison/pruning-results.md)

[《DARPA 主 Prompt 研究材料》的完整记录和引用](/archive/records/semantic/entities/projects/darpa/prompts/README.md)
