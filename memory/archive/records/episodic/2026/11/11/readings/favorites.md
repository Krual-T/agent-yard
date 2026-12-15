---
type: Research Report
title: 小红书收藏精选：AI 写作、Agent 与 Linux 工具
description: 核对六条写作收藏和六条指定收藏的实用价值、官方来源及 WowType 安装结果
tags: [favorites, xiaohongshu, ai-writing, agent-memory, agent-workflow, wowtype]
status: draft
generated:
  by: agent:jarvis
  at: "2026-12-15T20:19:14+08:00"
sources:
  - id: user-process-prompting-20261111
    resource: conversation://codex/01a1c88a-4fe5-7e80-aa73-1eaccf1669ab
    author: human:tang-shaokun
    title: 思考链收藏可迁移为提示词中的规则与过程引导
  - id: jarvis-prompt
    resource: git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.codex/model-instructions/Jarvis.md
    author: project:LifeKernel
  - id: anthropic-prompting-guide
    resource: https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices
    author: organization:Anthropic
  - id: user-selection
    resource: conversation://codex/01a1c88a-4fe5-7e80-aa73-1eaccf1669ab
    author: human:tang-shaokun
  - id: meaning-first-writing
    resource: https://github.com/Curiosity38/meaning-first-writing
    author: project:Meaning-First-Writing
  - id: lieflat-less-ai-tone
    resource: https://github.com/larashero3-dotcom/lieflat-less-ai-tone
    author: project:Lieflat-Less-AI-Tone
  - id: sloptrim
    resource: https://github.com/seyedehsanhadi/sloptrim
    author: project:sloptrim
  - id: anthropic-memory
    resource: https://www.anthropic.com/research/components-of-agent-memory
    author: organization:Anthropic
  - id: leader-agent
    resource: https://github.com/fengshenx/dsh-leader-agent
    author: project:dsh-leader-agent
  - id: iphone-use
    resource: https://github.com/zhongerxin/iPhone-use
    author: project:iPhone-use
  - id: tick-stock-panel
    resource: https://github.com/shy3130/tick-stock-panel
    author: project:tick-stock-panel
  - id: wowtype
    resource: https://github.com/Gloridust/WowType/releases/tag/v0.3.10
    author: project:WowType
---

# 小红书收藏精选：AI 写作、Agent 与 Linux 工具

## 结论与阅读范围

2026-11-11，按本人指定，核对上一轮盘点中的六条 AI 写作收藏和另外六条指定收藏。已阅读登录后可见正文、相关图文、作者补充；有开源项目或原始研究的，进一步查阅官方资料。下列优先级是 Jarvis 结合现有工作提出的建议，尚未记为本人偏好。

最值得立即用于写作的是 **Meaning-First Writing 的内容检查、从旧文提炼风格卡，以及逐句检查论证贡献**。Lieflat 和 sloptrim 可作为成稿检查候选。Agent 方向优先讨论记忆的会话后纠错，以及 Leader 如何减少人工协调。WowType 已按要求安装；其余项目按实际场景保留参考。

## 六条 AI 写作与提示词

| 收藏 | 值得采用的部分 | 使用建议与依据 |
| --- | --- | --- |
| [开源了可能是全网最硬核的去 AI 味 Skill](https://www.xiaohongshu.com/explore/6af2fd17000000001601a87b) | 检测候选问题后，结合上下文判断，标出原句再做小幅修改。 | [Lieflat Less AI Tone](https://github.com/larashero3-dotcom/lieflat-less-ai-tone)偏中文成稿审校。作者披露自己的语料和指标筛选过程，效果仍取决于文体与样本。适合拿已有文章比较，当前未安装。 |
| [GPT6 去 AI 味指令](https://www.xiaohongshu.com/explore/6aea9d04000000000e026283) | 提供三篇自己的旧文，先提炼约 200 字的风格卡；再按摘要、引言、综述、方法、结果、讨论分别检查。 | 最有用的是提供真实写作样本，以及要求每一处修改可定位。结果与解释分开、综述按问题组织、结论交代适用范围，也可直接用于论文审校。标题中的模型名不影响这些方法的适用性。 |
| [DeepSeek 思考链优化丨辅助扮演](https://www.xiaohongshu.com/explore/6ae4c48500000000070390dc) | 把关键规则落实为分析输入、确认约束、形成候选和检查草稿等思考步骤。 | 原帖以角色扮演为例，过程引导的方法可迁移到通用提示词。本人指出 Jarvis 提示词已采用相似技巧；核对原文后，修正首轮偏低的评价，列为值得保留的提示设计方法，见下方讨论。 |
| [去掉了防御性写作，AI 味还是好重](https://www.xiaohongshu.com/explore/6ad7a202000000002f032d5d) | 检查读者要解决的问题、每段新增的信息，以及各项判断是否有证据。 | [Meaning-First Writing](https://github.com/Curiosity38/meaning-first-writing)最适合优先用于论文和专报：看引言是否有明确问题、结果是否有数据、讨论是否解释差异。本机现有写作规则已覆盖相近原则，后续可用具体稿件比较。 |
| [AI 写作实用技巧](https://www.xiaohongshu.com/explore/6ad308180000000013019e5f) | 删除对推进论证没有贡献、主要用于预防质疑的句子。 | 适合作为逐句审校问题。保留影响结论的限制、真实不确定性和必要条件。 |
| [54K 的去 AI 味神器，输给了 212 星的小工具？](https://www.xiaohongshu.com/explore/6aceda6c000000001803b618) | 用局部模式检查定位问题，再单独检查文章结构。 | 对应 [sloptrim](https://github.com/seyedehsanhadi/sloptrim)：官方披露 71 个模式，其中部分需要人工阅读。帖子比较来自作者的模型评分，未复现其完整实验；工具得分与读者对文章的评价需分别核验。当前未安装。 |

### 过程提示的迁移价值（11 月 11 日讨论）

2026-11-11T16:01:58+08:00，本人补充：这条收藏启发自己用提示词引导 DeepSeek 如何思考，从而强化规则；LifeKernel 的 Jarvis 提示词已经变相使用这种技巧。[讨论来源](conversation://codex/01a1c88a-4fe5-7e80-aa73-1eaccf1669ab)

回读原帖，其模板规定要分析输入与约束、推演角色反应、起草候选、细化草稿。核对 [Jarvis 提示词](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.codex/model-instructions/Jarvis.md)，现有规则同样指定关键判断动作：从最终目标、基本机制和真实约束出发；识别经典问题并查找已有解法；用户提出疑问时先判断是否影响后续操作；实质讨论提问前记录暂定结论、依据与改判条件。

Jarvis 据此修正首轮评价：保留原帖具体用途的描述，同时将过程提示视为可迁移的方法。后续设计可围绕**触发条件、检查对象、判断标准和后续行动**组织规则，优先针对已观察到的遗漏；效果按实际查证、约束遵守及返工情况观察。

[Anthropic 官方指南](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)建议在顺序或完整性关键时明确列出步骤，并解释规则的目的；对原生推理模型也建议为具体推理展开保留空间。两者结合，支持把必要的决策节点和业务约束写清楚，再按目标模型与任务验证。

### 可直接复用的审稿要求

> 请先说明文章要回答的问题，再逐段检查是否增加了事实、证据或必要解释。标出空泛判断、无依据的评价和重复信息，解释它们对阅读的影响，并给出最小修改建议。保留数字、引用、适用条件和作者的实质立场。全文风格按提供的旧文样本调整，修改后复核术语与数字是否一致。

这段为本轮归纳。实际任务仍需提供稿件、用途和可用来源；没有数据的地方保留待补位置。

## 六条指定收藏

| 收藏 | 核对结果 | 对当前工作的建议 |
| --- | --- | --- |
| [Anthropic 新一代智能体记忆架构](https://www.xiaohongshu.com/explore/6aee5e5c0000000003004fe8) | 追到 Anthropic 11 月 6 日原文，重点是分层记忆与会话后回查、纠错、重组。 | **优先讨论。** 原文证据、与现有 Wiki 的对应关系及建议统一见[Agent Wiki Memory 研究页](/semantic/concepts/agents/wiki-memory.md#2026-11-11anthropic-分层记忆与-dreaming)。 |
| [一个有趣的 Agent 交互模式](https://www.xiaohongshu.com/explore/6ae1c28f0000000026001435) | 展示输入区居中、对话在上方、工具与结果围绕展开的画布交互；转述来源为 X 上的 @zzzzshawn，未定位原始发布页。 | **可用作产品参考。** 写作智能体可把当前步骤的稿件、证据和操作放在对话旁。先按任务逐步展开，再观察是否需要自由画布。 |
| [过去 3 个月的 Vibe Coding 效率变化](https://www.xiaohongshu.com/explore/6adf181d000000001b02041a) | 图文讲述两次变化：worktree、项目记忆和测试基建；随后由 Leader 调度开发、审查与返工。作者补充的开源项目为 [dsh-leader-agent](https://github.com/fengshenx/dsh-leader-agent)。 | **值得参考流程。** 将目标和验收条件写清，让 Leader 跟到结果并汇报，减少人工传话。作者的 Agent 数量和产出是个人经历，项目收益需结合交付时间、返工和成本评价；帖中也指出本地测试算力成为后续瓶颈。 |
| [iPhone Use：让 Codex 操作 iPhone](https://www.xiaohongshu.com/explore/6ac8b50b00000000150138ba) | [对应官方仓库](https://github.com/zhongerxin/iPhone-use)需要 macOS、完整 Xcode、USB 连接的 iPhone，以及签名部署的 WebDriverAgent。 | **有 Mac 和具体手机流程时再推进。** 当前 Linux 主机无法独立完成这一方案，未安装。 |
| [量化界最高的山已经出现](https://www.xiaohongshu.com/explore/6ae47e8e000000001900299f) | 作者评论中的 `VFNNGEY/tickflow-stock-panel` 当日返回 404。另找到相关项目上游 [TSP](https://github.com/shy3130/tick-stock-panel)，提供行情、策略、回测和监控等能力；未核实失效仓库的具体版本与上游是否一致。 | **保留为代码和产品参考。** 若以后有量化研究任务，再核对数据接口、费用及回测假设。本轮未部署，未评估投资收益。 |
| [Linux 开源输入法 WowType](https://www.xiaohongshu.com/explore/6af3001c000000002301203e) | 官方 Fcitx5 拼音输入法；已安装 0.3.10，插件加载及候选引擎检查通过。 | **已完成安装。** 打开“WowType 设置”或在 Fcitx5 输入法列表选择 WowType；默认 Rime 保留。安装目录、校验、回滚入口和语音模型状态见[设备记录](/semantic/entities/infrastructure/devices-and-access.md#thinkpad-wowtype-输入法)。 |

## 后续讨论入口

智能体记忆的本轮建议已并入[既有研究页](/semantic/concepts/agents/wiki-memory.md#2026-11-11anthropic-分层记忆与-dreaming)。讨论开始前的判断、依据及后续回应保存在[提问前判断记录](/archive/records/semantic/entities/projects/lifekernel-pre-question-judgments.md#2026-11-11--智能体记忆架构对-lifekernel-的价值)。本轮未实施检索替换、全库自动整理或新外部集成。
