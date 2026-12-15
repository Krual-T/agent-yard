---
type: Research Report
title: 小红书收藏精选：AI 写作、Agent 与 Linux 工具
description: 我核对了少坤指定的十二条小红书收藏，提炼出从内容、风格样本和论证贡献入手的审稿方法。少坤指出 DeepSeek 角色扮演提示中的过程引导可以迁移到通用任务，WowType 也已安装并通过加载检查。
tags:
- favorites
- xiaohongshu
- ai-writing
- agent-memory
- agent-workflow
- wowtype
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/11/readings/favorites.md
  title: 小红书收藏精选：AI 写作、Agent 与 Linux 工具（重写前全文）
- resource: "conversation://codex/01a1c88a-4fe5-7e80-aa73-1eaccf1669ab"
  title: "小红书收藏精选：AI 写作、Agent 与 Linux 工具 · user-selection"
- resource: "git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.codex/model-instructions/Jarvis.md"
  title: "小红书收藏精选：AI 写作、Agent 与 Linux 工具 · jarvis-prompt"
- resource: "https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices"
  title: "小红书收藏精选：AI 写作、Agent 与 Linux 工具 · anthropic-prompting-guide"
- resource: "https://github.com/Curiosity38/meaning-first-writing"
  title: "小红书收藏精选：AI 写作、Agent 与 Linux 工具 · meaning-first-writing"
- resource: "https://github.com/larashero3-dotcom/lieflat-less-ai-tone"
  title: "小红书收藏精选：AI 写作、Agent 与 Linux 工具 · lieflat-less-ai-tone"
- resource: "https://github.com/seyedehsanhadi/sloptrim"
  title: "小红书收藏精选：AI 写作、Agent 与 Linux 工具 · sloptrim"
- resource: "https://www.anthropic.com/research/components-of-agent-memory"
  title: "小红书收藏精选：AI 写作、Agent 与 Linux 工具 · anthropic-memory"
- resource: "https://github.com/fengshenx/dsh-leader-agent"
  title: "小红书收藏精选：AI 写作、Agent 与 Linux 工具 · leader-agent"
- resource: "https://github.com/zhongerxin/iPhone-use"
  title: "小红书收藏精选：AI 写作、Agent 与 Linux 工具 · iphone-use"
- resource: "https://github.com/shy3130/tick-stock-panel"
  title: "小红书收藏精选：AI 写作、Agent 与 Linux 工具 · tick-stock-panel"
- resource: "https://github.com/Gloridust/WowType/releases/tag/v0.3.10"
  title: "小红书收藏精选：AI 写作、Agent 与 Linux 工具 · wowtype"
- resource: "https://www.xiaohongshu.com/explore/6af2fd17000000001601a87b"
  title: "开源了可能是全网最硬核的去 AI 味 Skill"
- resource: "https://www.xiaohongshu.com/explore/6aea9d04000000000e026283"
  title: "GPT6 去 AI 味指令"
- resource: "https://www.xiaohongshu.com/explore/6ae4c48500000000070390dc"
  title: "DeepSeek 思考链优化丨辅助扮演"
- resource: "https://www.xiaohongshu.com/explore/6ad7a202000000002f032d5d"
  title: "去掉了防御性写作，AI 味还是好重"
- resource: "https://www.xiaohongshu.com/explore/6ad308180000000013019e5f"
  title: "AI 写作实用技巧"
- resource: "https://www.xiaohongshu.com/explore/6aceda6c000000001803b618"
  title: "54K 的去 AI 味神器，输给了 212 星的小工具？"
- resource: "https://www.xiaohongshu.com/explore/6aee5e5c0000000003004fe8"
  title: "Anthropic 新一代智能体记忆架构"
- resource: "https://www.xiaohongshu.com/explore/6ae1c28f0000000026001435"
  title: "一个有趣的 Agent 交互模式"
- resource: "https://www.xiaohongshu.com/explore/6adf181d000000001b02041a"
  title: "过去 3 个月的 Vibe Coding 效率变化"
- resource: "https://www.xiaohongshu.com/explore/6ac8b50b00000000150138ba"
  title: "iPhone Use：让 Codex 操作 iPhone"
- resource: "https://www.xiaohongshu.com/explore/6ae47e8e000000001900299f"
  title: "量化界最高的山已经出现"
- resource: "https://www.xiaohongshu.com/explore/6af3001c000000002301203e"
  title: "Linux 开源输入法 WowType"
---

# 小红书收藏精选：AI 写作、Agent 与 Linux 工具

### 写作先看文章解决了什么问题

读完六条写作收藏后，我最愿意先用 Meaning-First Writing 的办法检查论文和专报。先说清文章要回答什么，再逐段看新增了哪些事实、证据和解释。引言提出问题，综述围绕问题组织，结果给数据，讨论解释差异。删去纯为预防质疑而重复的句子，保留会改变结论的条件和不确定性。

风格可以从作者三篇旧文提炼成约 200 字的风格卡。审校时标出原句、说明阅读困难、尽量小改，最后复核术语、数字和引用。Lieflat Less AI Tone 适合辅助定位中文表达问题，sloptrim 提供 71 个局部模式，部分仍需人工判断。两者当时均未安装，帖子里的模型评分比较也未复现。

### 少坤指出了过程提示的用途

我起初低估了 DeepSeek 角色扮演帖。少坤指出，提示词可以引导模型怎样处理问题，从而强化规则，Jarvis 已在用相似技巧。回读后我看到，原帖把输入分析、约束确认、候选形成和草稿检查依次展开。当时 Jarvis 的规则也要求先看最终目标和真实约束，遇到疑问先判断是否影响后续行动。

可迁移的做法是针对实际遗漏，写清什么情况触发检查、检查什么、怎样判断、接下来做什么。是否有效，看实际查证、约束遵守和返工情况。

### 其余六条收藏

Anthropic 的分层记忆和会话后纠错值得结合当时的 LifeKernel Wiki 讨论，现行记忆由 Mneme 维护。画布交互可供写作界面参考，把稿件、证据和操作放到对话旁。`dsh-leader-agent` 展示了由 Leader 跟进开发、审查和返工的流程，实际收益还要看交付时间、成本和本地测试算力。

iPhone-use 需要 macOS、完整 Xcode、USB 真机和签名部署的 WebDriverAgent，Linux 主机无法独立运行。量化帖所指仓库当时返回 404，找到的上游 TSP 版本关系未核实。WowType 0.3.10 已装入 Fcitx5，插件和候选引擎检查通过，可从输入法列表切换，默认 Rime 保留。

[对话《思考链收藏可迁移为提示词中的规则与过程引导》](conversation://codex/01a1c88a-4fe5-7e80-aa73-1eaccf1669ab)

延伸阅读　[Agent Wiki Memory 研究脉络与 LifeKernel 定位](/semantic/concepts/agents/wiki-memory.md) · [设备与访问](/semantic/entities/infrastructure/devices-and-access.md) · [提问前判断记录](/semantic/methods/independent-judgment.md)

[《小红书收藏精选：AI 写作、Agent 与 Linux 工具》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/11/readings/favorites.md)
