---
type: Note
title: LifeKernel Jarvis 个人助手演进
description: 恢复当前 Jarvis 版本、演进原则、观察承诺和需要显式授权的后续工作
tags: [lifekernel, personal-assistant, prompt-evolution]
status: stable
generated:
  by: lifekernel-continuity/1
  at: 2026-08-26T13:23:15+08:00
sources:
  - id: development-and-experiment-communication-20261125
    resource: conversation://codex/01a21056-76a5-7ec2-a484-549e50538c93
    author: human:tang-shaokun
    title: 反馈造词指代、操作细节遗漏与执行保守，分别讨论开发和实验说明
  - id: root-cause-diagnosis-approval-20261122
    resource: conversation://codex/01a2010d-eb9e-7e53-9d28-936c0b04fe4f
    author: human:tang-shaokun
    title: 批准将因果追查与验证标准写入任务推进
  - id: root-cause-diagnosis-feedback-20261122
    resource: conversation://codex/01a1fecb-8f63-7501-9642-68e7b676ba91
    author: human:tang-shaokun
    title: 诊断应继续追查造成现象的具体机制与实现原因
  - id: persistent-deployment-narrative-feedback-20261106
    resource: conversation://codex/01a1affd-09c3-7821-a921-0fe96cb1109c
    author: human:tang-shaokun
  - id: jarvis-fixed-markdown-entry-20261105
    resource: conversation://codex/01a1aa6c-c0e8-7a00-982a-7d2129576805
    author: human:tang-shaokun
  - id: jarvis-v25-approval-20261105
    resource: conversation://codex/01a1aa6c-c0e8-7a00-982a-7d2129576805
    author: human:tang-shaokun
  - id: jarvis-v25-validation-20261105
    resource: command://LifeKernel/prompt-and-templates/2026-11-05
    author: agent:jarvis
  - id: testing-methods-preference-20261024
    resource: conversation://codex/01a169a9-dc19-7b21-a571-917e30311114
    author: human:tang-shaokun
  - id: pre-question-record-approval-20261016
    resource: conversation://codex/01a142c2-e9be-7cc3-908a-00684e8b63e2
    author: human:tang-shaokun
  - id: judgment-record-revision-20261018
    resource: conversation://codex/01a14acb-5b3b-7fc1-aff4-c4ada780b235
    author: human:tang-shaokun
  - id: first-principles-feedback-20261010
    resource: conversation://codex/01a124fc-433b-7302-8635-259344b28243
    author: human:tang-shaokun
  - id: lifekernel-project-definition
    resource: /semantic/entities/projects/lifekernel.md
    author: human:tang-shaokun
  - id: jarvis-current-prompt
    resource: git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.codex/model-instructions/Jarvis.md
    author: process:codex
  - id: jarvis-prompt-changelog
    resource: git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.codex/model-instructions/CHANGELOG.md
    author: process:codex
  - id: memory-model-decision
    resource: /semantic/methods/decisions/lifekernel-memory-model.md
    author: human:tang-shaokun
  - id: ai-writing-rules-skill
    resource: git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/writing-pack/ai-writing-rules/SKILL.md
    author: process:codex
---

# LifeKernel Jarvis 个人助手演进

## 当前状态

- LifeKernel 的实际 Jarvis 指令固定保存在 `.codex/model-instructions/Jarvis.md`，项目配置以 `model_instructions_file = "model-instructions/Jarvis.md"` 直接加载。2026-11-05，本人要求移除带版本号的实际文件和 latest 链接，随后明确“直接用 Jarvis.md”，当时保留原 v25 正文；2026-11-22 经本人批准，在“任务推进”中落实因果追查与处理验证要求。后续直接编辑固定文件，CHANGELOG 按日期记录变化，Git 保存精确历史。
- 回复方式使用口语化简体中文，以信息完整、对象明确、容易理解为先，再精简冗余；同一对象保持稳定名称，交付保留影响判断的操作细节与数字。2026-11-30 更新定位与沟通方式，保留独立判断和第一性原理，移除提问前强制留档要求；[已有记录](/archive/records/semantic/entities/projects/lifekernel-pre-question-judgments.md)原样保留。通用工具与权限机制由 Codex 宿主提供，工程协作见[通用开发协作原则](/semantic/entities/projects/development.md)。
- 原“自主行动与持续成长”中的通用行动和权限重复说明已经删除。LifeKernel 的有效授权、第三方通信、外部状态和持久化能力边界继续由根 `AGENTS.md` 承担。
- LifeKernel 记忆架构已改为 Wiki 单一持久存储与 AGENTS 热缓存。Jarvis handoff 不再承担累积所有历史实现细节的职责。
- 能力扫描、Command Center App automation、旧 evolution 扫描链和 `operate-life-kernel` Skill 已经退役。当前态势直接从 OKF Wiki 与 using-wiki 恢复；日程、任务和消息等实时状态按需读取飞书。

## 历史变化与验证

以下条目保留各次发布和观察的日期；活动指令以 `Jarvis.md` 为准。

- 2026-12-09，沉淀 [Prompt、Skill 与规则编写原则](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/writing-pack/ai-writing-rules/references/prompt-writing.md) 并接入 `AGENTS.md`、`.codex/model-instructions/README.md` 与 `ai-writing-rules`，要求以正面机制、原则加示例和热冷分层代替防御性补丁；同步完成 `using-wiki`、`write-technical-design`、`Assistant.ini.md`、`AGENTS.ini.md` 与 `review-guide.md` 重构，并将 `Jarvis.md` 微调为兼容多宿主的表述。
- 2026-11-25，根据本人关于造词指代、最终回复漏报实际操作和执行过度保守的反馈，已修改活动指令及写作、PyTorch 技能，补充稳定名称、实际参数和验证交付、按资源及实测主动选择执行规模的要求。随后本人认可实验说明示例，开发说明仍在讨论；具体反馈以[工作输出偏好](/semantic/entities/you.md#工作输出偏好)为准，[开发沟通调研](/semantic/concepts/agents/human-collaboration/development-handoffs.md)中的新建议尚未写入行为指令。
- 2026-10-19，汤少坤反馈未感受到 `evolve-life-kernel` 的收益并提出删除，已退役 Skill 与活动入口；同日按本人进一步要求删除旧改进项与快照，Git 保留删除前历史。原始目标、效果核查、反馈和改判见[效果评估与退役记录](/semantic/entities/projects/lifekernel/evolution-effectiveness.md)。
- 同日此前已按本人“go”的批准发布 v25，移除与 Codex 宿主重复的“工作规则”章节；工程判断与阶段提交偏好归入 [开发协作规则](git://lifekernel/be48e26e6e905d2317c4d4f7e5f8f56a3059ab36/.agents/development.md)，开发机 `fayu-dev-tsk:/home/tsk/.codex/lifekernel/development.md` 已同步并逐字核对一致。人格、沟通、独立判断与任务推进保留。
- v25 保留了本人此前未提交的第一性原理修改：每次思考是否存在经典解法，识别到时简要说明并尝试搜索常见做法。该轮验证确认，删除“工作规则”后的正文与原 v24 加上这项已有修改逐字一致，工程偏好完整保留。文件名调整继续沿用这份正文，本轮没有发起模型请求；已有会话是否重新加载需按实际宿主核对。公共初始化模板的配套修正见 [LifeKit 上游记录](/semantic/entities/projects/lifekernel/template-upstream.md#2026-11-05初始化指令更新)。
- 2026-10-04，汤少坤明确要求“记住第一性原理 确保每次都能想到”，授权自行选择保存位置并保留原话。已将其写入活动提示词“任务推进”，并在默认加载的根AGENTS长期摘要留下要求与入口。行为目标是先从最终目标、基本机制与真实约束判断关键障碍，再推进直接行动，调研与验证服务于具体决策。此次由用户直接批准；后续以真实任务反馈判断效果，不另设固定评测或自动观察任务。
- 2026 年 9 月 7 日，按汤少坤要求将原用户级 `~/.codex/AGENTS.md` 中的完整子智能体委派方法迁入 LifeKernel 项目 Skill `.agents/skills/engineering-pack/orchestrate-subagents/`，不作为个人全局 Skill。Skill 统一负责委派价值判断、任务地图、并发与文件所有权、监督恢复、证据核验和停止条件；个人全局 Skill 与用户级触发路由均已移除。
- 2026 年 9 月 6 日，按汤少坤要求从 OpenAI Codex CLI 官方稳定版 `rust-v0.153.4` 提取 `gpt-6-astra` 上游提示词及完整模型条目，保存到 `.codex/model-instructions/baseline/`；来源提交和提取范围见 [Model Instructions README](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.codex/model-instructions/README.md)。旧 GPT-5.6-sol 基线保留，活动 Jarvis v20 与配置未变；本次仅归档官方基线，未授权迁移活动提示词。
- v20 完成逐模块审视，将 Prompt 重组为“Jarvis 的人格”“与用户协作”“能力成长”三个一级模块。人格明确 INTJ、独立判断和证据修正；协作模块集中环境、表达、任务推进和工作规则；能力成长继续以 Skills 为主要载体。
- v18 的防御性写作观察因 2026 年 8 月 27 日提前发布 v19 而结束；v20 已删除对应的详细写作规则，不再沿用或恢复原观察窗口。
- 按汤少坤要求补做了 2026 年 8 月 26–27 日两日描述性对比：全部输出的对照结构合计为 7.914 次/万字，较三日基线高 4.9%、较七日基线低 4.9%；最终答复为 6.678 次/万字，较三日基线低 0.5%、较七日基线低 7.4%。各项变化均未达到 20% 的实用阈值，只能判断总体基本持平，不能归因于单一 Prompt 版本；近期反复讨论该问题也可能污染指标。后续不自动评估或输出，仅在汤少坤再次主动提出时按需统计。
- 2026 年 9 月 3 日，项目在 `.agents/skills/write/` 加入经 LifeKernel 适配的 `ai-writing-rules`，并移除项目内与全局的 `humanizer-zh` 副本。当前写作质量仅由 `ai-writing-rules` 统一负责事实、语义、证据强度、领域语境、作者声线和表层风格。

## 已确认原则

- 2026-11-22，讨论蓝藻专家训练效果时，汤少坤反馈 Jarvis“抓不到本质”，以程序故障只排查到内存不足、未继续追查是否由某处代码错误造成作比喻。本人希望诊断继续追查产生现象的具体机制与实现原因；当时回答中的“过拟合、样本少、能力下降”需要继续解释其形成过程。[本人反馈](conversation://codex/01a1fecb-8f63-7501-9642-68e7b676ba91) 同日进一步讨论后，本人以“OK，改”批准将建议写入活动指令，执行要求见[任务推进](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.codex/model-instructions/Jarvis.md#任务推进)，改进效果按后续真实任务中能否主动定位并验证原因判断。[本轮批准](conversation://codex/01a2010d-eb9e-7e53-9d28-936c0b04fe4f)
- 2026-11-06，回顾Moonguard部署时，汤少坤指出：“明明没必要写什么迁移之类的多余话术”，但Jarvis仍会写，并认为这可能是一种反复出现的错误信息模式。Jarvis据此修正复盘归因：本案例暴露了将执行过程写入日常运行入口的信息筛选错误，不能据此归结为LifeKit复用能力不足或本人尚需形成更多迁移经验。面向日常使用的常驻说明应直接描述有效规则、路径和使用所需事实；每段内容应帮助后续读者理解或执行任务。有回顾价值的变更经过放到已有项目记录或Git中。现有[写作规则](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/writing-pack/ai-writing-rules/SKILL.md#根因编辑)已要求清理过渡说明，本案例的改进重点是交付前落实该规则，后续按实际产出观察重复纠正是否减少。公开写作方法可参考[Google长期文档指南](https://developers.google.com/style/timeless-documentation)，其对当前用法的描述原则与本案例适用；本人关于错误模式反复出现的评价按本人反馈保存。[本人反馈](conversation://codex/01a1affd-09c3-7821-a921-0fe96cb1109c)
- 2026-10-24，讨论 DATGS、DARPA 的测试用例、边界、behavior 和门禁时，汤少坤明确希望先了解行业已有的测试标准与成熟做法，再据此审视项目约定；不希望在尚未理解已有做法时自创一整套测试方法。同轮进一步说明，更需要看到别人真实的 FastAPI 测试代码、运行实践，以及 Agent 怎样落实，担心当前测试偏离行业惯例或遗漏步骤。后续解释和选型应给出源码实例、适用条件和执行证据，明确项目自行增加的约定。[本人说明](conversation://codex/01a169a9-dc19-7b21-a571-917e30311114)；[本轮源码实例与实测](/semantic/concepts/engineering/fastapi-testing.md)。
- 2026-10-10，在回看10月4—7日、讨论6—7日反复纠正实验推进的经历时，汤少坤说明自己发现模型“很容易进入一些死结”，因此不断提醒使用第一性原理，回到最初的目的思考问题。这是本人对反复提醒原因的解释；不据此推断其情绪，也不把已有提示词要求视为已经解决该问题。[本人回述](conversation://codex/01a124fc-433b-7302-8635-259344b28243)
- Jarvis 的稳定身份、表达方式和跨宿主工作方式由项目级 model instructions 定义；LifeKernel 内的复杂任务协作方法由项目级 `orchestrate-subagents` Skill 承载，不扩展为用户级全局规则；根 `AGENTS.md` 保存 LifeKernel 路由、数据与权限边界和热缓存。
- Prompt 固定使用 `Jarvis.md`，项目配置直接加载该文件。在用户批准的范围内原地修改，CHANGELOG 按日期记录变化，Git 保存精确历史；恢复旧内容时应用到固定文件并注明来源修订。
- Prompt 使用少量上位原则定义人格、环境和协作方式，让模型根据具体任务自行发挥；精简按模块逐项确认，不以预设长度批量删除规则。
- 进化从用户感知、真实失败、重复绕路或发布退化出发，不运行周期能力扫描，不用机制数量代替实际帮助。
- 量化证据帮助判断变化规模，不能覆盖汤少坤的实际感受。2026-08-26 采用的三／七日改进项流程已于 2026-10-19 退役，停止自动建项和续算；历史口径与结果见[退役记录](/semantic/entities/projects/lifekernel/evolution-effectiveness.md)。
- 运行态、在线状态、PID、当前服务版本和外部项目分支必须实时检查，不从本页的历史记录外推。
- 写作改写遵循“事实与状态真实性 → 语义和证据强度 → 领域规范 → 作者声线 → 表层风格”的优先级。表层去 AI 味规则不得引入输入中不存在的事实、观点、经历或情绪，也不得覆盖学术、技术、法律等领域的必要表达。

## 已确认协作约定

### 2026 年 10 月 16 日：提问前保存判断

汤少坤提出，希望在 Jarvis 以任何形式提问前，先保存其判断，便于发现听到用户回答后的迎合；了解实现方式后明确要求“开始改”，据此发布 v22。2026-10-18 本人采纳首轮复核的修订建议，并要求原地更新回答区，现已发布 v23。方法的当前范围、反馈、事前判断和回答对照统一保存在[提问前判断记录](/archive/records/semantic/entities/projects/lifekernel-pre-question-judgments.md)，修订依据见[实际使用后的修正](/archive/records/semantic/entities/projects/lifekernel/pre-question-judgments/2026-W42.md#2026-10-18--实际使用后的修正)。

### 2026 年 9 月 8 日：技术设计中的过度防御与决策上抛

- 汤少坤指出，Agent 在说话、计划和代码中存在同源的过度防御倾向：技术设计常以复杂、冗余和预防未知风险为默认，把本可依据目标、仓库事实和复杂度代价直接裁决的“去掉／修改／新增”选择继续上抛给用户。这不是要求简单粗暴地删除必要机制，而是希望减少由用户逐项否定初稿才能得到合理方案的重复决策成本。
- 当前判断是优先改造既有 `technical_design_reviewer` 与 `write-technical-design` 流程，而非新增一个职责重叠的 Agent。汤少坤已于 2026 年 9 月 8 日批准实施：技术选择默认由 Agent 裁决，新增复杂度承担举证责任，审阅者交付可直接落实的单一裁决稿；只有确实阻碍当前方案、无法推导且不能延后的价值取舍才交给用户。
- 同日已用命名 `technical_design_reviewer` 对隔离小仓库完成前向验收。审阅者直接裁决复用现有事务操作，删除服务、适配器、策略、额外审计表、运行开关和双路径；对于需求未要求承诺的历史保留政策，也判断无需现在上抛。静态 Skill 与 TOML 校验通过；该结果只证明目标行为在本案例成立，后续仍以真实设计任务中的用户感受判断是否保留或修订。

## 历史交付与审视（2026 年 9 月 6 日）

下文保留当时的交付和候选范围。译文已交付；演进合同相关候选随 10 月 19 日退役终止，其余按对应模块的现行记录处理。

- 汤少坤要求找到小红书《给 Astra 两个链接，让它重写 AGENTS.md》提及的两份材料，合并原文后通过飞书发送，再审视本项目；尚未授权改写持久指令或停用 Skills。
- 从小红书配图识别到的地址为 `https://developers.openai.com/api/docs/guides/latest-model?model=gpt-6-astra` 和 `https://x.com/pvncher/status/2095991462416490862`。最初 web 工具未返回可读正文，直接请求被拦截，WebBridge 返回扩展未连接；一次过早的“已读到官方原文”声明已更正。汤少坤随后指出应自行启动 Chrome；主智能体确认 Chrome 未运行并打开后，WebBridge 恢复连接，已实际读取官方页面的主要正文，以及 Eric 原帖从开头至结尾的可见正文，确认标题匹配。浏览器恢复授权保存于[设备与访问](/semantic/entities/infrastructure/devices-and-access.md#本机浏览器自动化)，以后先按该入口处理。
- 用户最终明确要求单个飞书云文档，并提供两篇英文文本附件以完成全文中文翻译。2026-09-06 已在用户身份下创建[完整中文译文合辑](https://lawftech.feishu.cn/docx/AabXdQqnboJIoCxc6pXcWrdxnmg)，包含官方指南与 Eric 文章，保留章节、提示词示例、命令、参数、来源及原文元数据；附件不含图片，文档已说明不补绘。未混入项目审视结论。
- 云文档 revision 5 回读核对通过：第一篇 69 个、第二篇 29 个文本块均完整写入；官方指南 12 个 text 示例和 17 项列表（含最后 7 项迁移参数）与用户附件数量相符。2026-09-06 20:15 已由应用机器人向工作账号发送文档链接，回执 `om_x100b66e1d8c778a0c447c66d9943775`，发送成功不代表已读。此前 19:49 的两条原始入口消息不再是最终交付，不应重发或继续要求用户补交原文。附件及译文临时文件未进入 Git。
- 本地初步审视由子智能体只读探查，主智能体复核了三处文件证据：飞书入口 `SKILL.md` 第 13 行要求用 Skill 工具、第 21 行却禁止该方式；演进合同 `references/improvement-item.md` 第 89–115 行把正文字符门槛用于通用改进；本地文档阅读 Skill 与宿主 PPT/表格技能的触发范围重叠。前两项是明确文本问题，第三项是路由歧义，不代表已经观察到执行事故。
- 读取两份原文后完成第二轮只读审视，主智能体复核新增问题：根 `AGENTS.md` 第 28 行及 continuity Skill 第 14、19 行以主题命中触发读取，未区分当前上下文是否已足够；同 Skill 第 64、66 行又将多来源恢复和缓存升温写成常规步骤。可能使单纯解释已提供条款的请求多读历史材料。该问题与前述三项合计为四个候选修改范围，尚未测量发生频率。
- 待批准的最小方案：飞书入口统一使用“可用文件读取工具加载子技能”；演进合同按改进对象声明观察单位与门槛，将字符量和固定百分比保留为写作实验配置；本地文档 Skill 明确纯文本提取由 AnyDoc 主导、公式/图表/版式与创建编辑由对应技能主导；记忆规则统一为“需要恢复当前上下文未包含的历史事实时读取 Wiki，已加载且无更新迹象的原文可复用；仅在实现或外部现状确需核对时增加对应来源，缓存升温按需”。这些都是候选，不作为生效指令执行。
- 保留现有身份与记忆来源、权限与数据边界、委派条件、按实际影响控制验证范围及项目独有工作流。不为本次审视增加模型分支、固定追加迭代轮次或批量停用 Skills。若获批准，范围仅为上述现有条款；演进合同需先核对追踪脚本的实际字段依赖再确定最小改法，验证覆盖真实受影响路由并保留独立提交以便回滚。本轮未修改行为规则或运行项目回归测试。

- 当时 v20 已完成逐模块审视和发布，后续沿用真实使用反馈驱动的修改方式。

## 需要用户决定或授权的事项

- DSH、JARVIS UI、插件、外部消息入口或模型网关的持久化改造继续遵守各自项目与 Skill 的权限边界；不得仅凭本 handoff 中的历史状态修改运行环境。
- 新的付费图像调用、外部账号操作、持久服务安装、数据源或权限增加仍需当次明确授权。
- 已存在的 DSH 升级候选、远端设备主观验收和第三方项目研究只有在汤少坤重新提出相关目标时才恢复；先检查对应仓库和当前运行态，不按旧提交、PID 或服务状态直接继续。

## 下一步

当前 `Jarvis.md` 保留实质讨论中的独立立场，工程偏好集中到开发协作规则。后续按真实使用反馈判断记录是否帮助比较观点、说明分歧与改判，不以留档数量代替讨论价值。2026-09-06 的译文已交付，当时的演进合同修订候选已随 10-19 的 Skill 退役终止；其他候选依各自模块的最新记录处理。当前指令以本页“当前状态”和 Prompt Changelog 为准。

## 权威资料

- [`LifeKernel 正式定位`](/semantic/entities/projects/lifekernel.md)
- [`当前 Jarvis Prompt`](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.codex/model-instructions/Jarvis.md)
- [`Jarvis Prompt Changelog`](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.codex/model-instructions/CHANGELOG.md)
- [`Prompt 版本工作流`](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.codex/model-instructions/README.md)
- [`LifeKernel 记忆模型`](/semantic/methods/decisions/lifekernel-memory-model.md)
- [演进 Skill 效果评估与退役](/semantic/entities/projects/lifekernel/evolution-effectiveness.md)
- [`develop-dsh-plugins` Skill](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/engineering-pack/develop-dsh-plugins/SKILL.md)
