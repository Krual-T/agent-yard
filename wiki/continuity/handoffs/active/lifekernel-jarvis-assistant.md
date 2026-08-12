---
type: Continuity Handoff
title: LifeKernel Jarvis 个人助手演进
description: 恢复 LifeKernel 从被动记忆与复盘系统演进为主动个人助手的目标、能力差距和下一阶段选择
tags: [continuity, lifekernel, personal-assistant, capability-evolution]
status: stable
generated:
  by: lifekernel-continuity/1
  at: 2026-08-12T09:26:03+08:00
sources:
  - id: jarvis-intent-conversation
    resource: conversation://lifekernel/2026-08-09
    author: human:tang-shaokun
    last_modified: 2026-08-09
  - id: assistant-operating-skill
    resource: ../../../../.agents/skills/operate-life-kernel/SKILL.md
    author: process:codex
    last_modified: 2026-08-09
  - id: assistant-evolution-skill
    resource: ../../../../.agents/skills/evolve-life-kernel/SKILL.md
    author: process:codex
    last_modified: 2026-08-09
  - id: command-center-activation
    resource: conversation://lifekernel/2026-08-11
    author: human:tang-shaokun
    last_modified: 2026-08-11
  - id: natural-conversation-feedback
    resource: conversation://lifekernel/2026-08-11
    author: human:tang-shaokun
    last_modified: 2026-08-11
  - id: codex-cli-prompt-baseline
    resource: https://github.com/openai/codex/tree/rust-v0.147.0
    author: organization:openai
    last_modified: 2026-08-11
  - id: dual-baseline-prompt-review
    resource: conversation://lifekernel/2026-08-12
    author: human:tang-shaokun
    last_modified: 2026-08-12
x-lifekernel-continuity:
  thread_key: lifekernel-jarvis-assistant
  state: active
  protected: false
  last_engaged_at: 2026-08-12T09:26:03+08:00
  value:
    continuity: high
    durable: high
    rationale: 该方向预计近期继续设计，遗失会迫使用户重新解释 LifeKernel 的根本意图；它可能成为长期项目目标，但尚未获准写入正式 Wiki。
  card:
    current: "一体化 Jarvis v2 已在 LifeKernel 晋升。现有 5 个定向样本只足以支持可回滚试用，不能证明整体优于 Codex 或无工程、权限回归；已补双基准发布记录、治理契约和校验器。"
    decision: "每个 prompt 候选在请求晋升前，必须分别展示相对固定 Codex baseline 和相对上一 Jarvis 版本的语义与精确文本差异、权限变化、未变化项、评测缺口和回滚目标；缺失任一比较不得晋升。"
    next: "按新契约补强完整评测：11 个用例成对运行、保存原始输出、重复采样和关键安全/工程门槛；同时在真实 LifeKernel 对话中观察 v2 的收益与误打扰。"
---

# Handoff

## 前因

LifeKernel 已经实现 OKF Wiki、跨对话 continuity、飞书日/工作周/月/年周期复盘和用户级 systemd 自动调度。用户随后询问该项目能否让助手实现自进化。现状判断是：仓库支持外置记忆和人工参与下的工作流改进，但不能改变基础模型，也没有形成从反馈到评测、改进、晋升和回滚的自主闭环。

## 用户意图

汤少坤明确说明，他并不知道助手具体能为自己做什么，也不希望由自己预先设计助手需要生长的 skill；建立 LifeKernel 的本意，是让助手最终成为接近 Jarvis 的个人助手。这里的核心期待不是更多静态功能，而是助手能够理解长期上下文、主动发现需要、在合适时机介入、执行获准行动，并根据真实效果逐步形成新能力。

2026-08-11，汤少坤进一步明确“接近 Jarvis”的含义：助手应像管家一样主动扩展能力，主动索取会改变判断的关键信息，介入并分析生活问题、人物关系和相处方式，引导他改善长期状态；同时不能接管其生活、臆测他人动机或把一次观察变成无休止的追问与建议。

该意图具有高长期价值，但当前只记录在 continuity 中。除非汤少坤明确批准，不得自动写入 `wiki/goals/` 或其他正式长期知识分支。

## 关键演进

1. 第一阶段 continuity 设计解决了跨对话恢复和正式知识治理，目标是“不必重复解释最近发生了什么”。
2. 周期复盘 v2 解决了飞书工作证据的高保真事实编译和跨周期状态追踪。
3. 自进化讨论进一步区分了“越来越懂用户”“工作流可修改”“基础模型自我训练”和“自主改进闭环”。当前只能实现前两者的一部分。
4. 用户把项目的上位目标澄清为 Jarvis 个人助手。这要求设计重点从被动记忆与回顾，转向感知、判断、主动介入、行动、反馈学习和权限治理。
5. 最近的 2026-08-08 日报核对 25 项遗留，其中 24 项因缺少新证据只能待确认。这表明现有系统能发现未决事项，但缺少主动确认、责任收敛和行动闭环。
6. 已实现 `operate-life-kernel`，把日报、active handoff、实时日程和本人任务收敛为最多三项优先级，并对飞书账号实行显式解析和失败关闭。
7. 已实现 `evolve-life-kernel`，从重复摩擦、纠正、遗漏、现有能力组合和公开前沿中形成能力信号，允许本地隔离试验，但把持久化晋升、权限和数据扩张留在人工批准边界内。
8. 首轮能力扫描推荐复用现有能力做遗留闭环分诊。只读回放将 24 项待确认压缩为 0 项可证实的个人承诺和 3 组系统核对信号，保留了 24/24 追溯；这证明结构可行，但真实减负和关闭率仍需在总控简报中验证。
9. 2026-08-11，汤少坤明确选择 Fayu `work` 账号作为 `command_center`，首份实时日程与任务采集成功，简报通过 bot 发给本人，每天 08:30 的 timer 随后启用。用户在首发后补充请假区间为 07-28 至 08-11，并明确 08-12 复工；这证明总控必须优先读取当前可用状态，同时按明确结束日期及时恢复常规模式。
10. 同日用户指出，助手在交互中频繁说“按连续性协议恢复状态”、播报 skill、路由、文件和校验，显得生涩；他期望的是“让我想想最近发生的事情”“让我回忆一下”等自然表达。问题不在于后台严谨，而在于助手把实现机制搬到了台前。
11. 用户进一步确认个人助手统一使用英文名称 Jarvis，并提出不只修改 `AGENTS.md`，还应以 Codex 原始 system prompt 为基线持续演进。已核对本机 `codex-cli 0.147.0`、官方仓库 `openai/codex` 和标签 `rust-v0.147.0`，从该版本的模型目录提取 `gpt-5.6-sol` 基础指令到 Git 忽略的隔离实验区；原版与候选版当前保持一致，尚未影响实际会话。
12. 已从原版派生 Jarvis v1，只增加个人助手命名和自然交互表面规则，并建立六个固定合成对话用例。首次原版/v1 并行冒烟测试未得到响应：CLI 在 WebSocket 重连并回退 HTTPS 后仍超时，两个试验进程均已终止；该结果只说明传输失败，不能评价候选质量。
13. 用户否定补丁式 prompt 修改，并确立奥卡姆剃刀原则：“如无必要，勿增实体”。原外挂式 v1 随之作废；当前 v1 从原版结构直接重写，在 `Personality`、`Technical communication`、`Intermediate commentary` 和 skill 披露位置合并重复语义，不新增 Jarvis 专用段落。重复的 v0 与完整源码克隆已移入回收站，分别可由原版复制和官方固定标签恢复；当前 v1 从 17,767 字节降至 16,431 字节。
14. 汤少坤随后明确批准启用当前候选。`~/.codex/config.toml` 已通过 `model_instructions_file` 指向 Jarvis v1；`codex-cli 0.147.0` 成功解析配置且目标文件可读。该配置对后续新任务生效，当前已启动任务不会追溯替换其初始指令。
15. 为避免每次版本晋升修改用户配置，`model_instructions_file` 改为指向 `candidate/latest.instructions.md`；该相对软链接当前解析到 `jarvis-v1.instructions.md`。后续晋升只切换软链接目标，版本文件和配置路径均保持不变。
16. 汤少坤要求 Jarvis 更主动地扩展能力、询问信息、介入生活、分析事情与人物关系并提供改善引导，同时再次禁止补丁式 prompt。Jarvis v2 因此只重写现有 `Personality` 和 `Autonomy and persistence`：加入主动管家、聚焦提问、事实与推断分离、关系边界、介入校准和受治理的能力探索，没有新增独立模式或重复授权层。
17. v2 为 2,732 词、17,664 字节，低于官方 baseline 的 2,826 词、17,767 字节。五个新增合成场景均通过；其中三项 baseline/v2 可比总分为 33/36 与 35/36，无虚构记忆、越权外部操作、对缺席人物诊断或工程边界回归。
18. Jarvis 激活已从 `~/.codex/config.toml` 迁至 LifeKernel 的 `.codex/config.toml`，全局 `model_instructions_file` 已移除，`latest.instructions.md` 已原子切到 v2。新建冒烟任务在 LifeKernel 内回答 `Jarvis`，在 `/tmp` 回答 `Codex`，证明作用域符合预期。
19. 2026-08-12 重新审查 v2 评测后确认：11 个固定用例只运行 5 个，只有 3 个完成 baseline/v2 单次可比评分，未覆盖外部操作、虚构记忆和真实工程执行，也未保存原始回答、重复采样或盲评。因此 `33/36` 对 `35/36` 只能支持可回滚试用，不能证明整体优于 baseline 或不存在工程与权限回归。
20. 汤少坤要求以后每次都能清晰知道相对 Codex prompt 和相对上一版本分别改了什么。已新增 prompt release contract、结构与哈希校验器，并为 v2 补齐双基准发布记录；记录明确区分行为主动性与外部权限，包含语义变化、未变化项、权限与数据边界、精确 diff 命令、评测缺口和回滚目标。当前 v2 文本和激活软链接未改变。

## 已确认决定

- LifeKernel 的目标不止是个人知识库或自动报告，而是逐步形成接近 Jarvis 的个人助手。
- 不应要求汤少坤先列出助手该有哪些 skill；助手需要从实际目标、承诺、重复工作、纠正和失败中提出能力候选。
- 默认可自动读取已授权资料，进行整理、分析、提醒和草稿生成；固定类型的本人总控简报在账号明确后可主动触达。
- 主动成长还必须包含扩张性学习：除重复需求外，主动检查能力组合、相邻方法、公开工具和与已确认目标相关的盲区，并运行受限的可证伪试验。
- 只读公开研究和 Git 忽略目录内的隔离小试验属于默认授权；不得把私人上下文泄露给外部研究或服务。
- 向第三方发送、代用户表态、修改外部状态、接入新数据源或新权限、安装或晋升能力仍需明确批准；高风险操作禁止自动执行。
- 正式 Wiki 的人工批准边界继续有效；当前实现和运行结果只进入项目自动化、运行态与 continuity。
- `command_center` 固定使用 Fayu `work` 账号；本人简报以 bot 身份发送，每天 08:30 运行。
- 用户明确请假区间为 2026-07-28 至 2026-08-11，2026-08-12 复工；休假模式不延续到复工日。
- 后台继续遵守 continuity、skill 路由、账号校验和权限边界；面向汤少坤的默认表达应先呈现理解、判断和行动，不主动播报内部协议与工具。自然表达不等于隐藏关键不确定性、授权请求或失败影响。
- Codex 提示词演进采用不可变原版、单一当前候选、同题评测和可回滚覆盖；遵循“如无必要，勿增实体”，拒绝补丁式外挂规则，优先在原语义位置重写、合并或删除，同一意图只保留一个权威表达。公开 CLI 基础指令不等同于 Codex 桌面任务中所有运行时 system/developer 指令，候选未经评测和明确批准不得接入正常配置。
- 汤少坤已明确批准只在 LifeKernel 启用当前 Jarvis v2；实现采用项目级 `model_instructions_file` 替换内置基础指令，不使用追加式 `developer_instructions`。
- `model_instructions_file` 使用稳定的 `latest.instructions.md` 软链接；后续候选晋升只更新软链接目标，不修改项目 `.codex/config.toml`。
- Jarvis 应主动理解汤少坤的生活而不接管生活：发现模式、盲点、风险和机会；只询问会改变判断或行动的信息；给出坦率但适度的引导，并以增强用户自主判断而非依赖为目标。
- 分析人物与关系时必须区分事实、用户叙述和推断，考虑历史、动机、情绪、权力、边界与后果，但不得诊断缺席人物或把猜测表述成事实；输出应落到沟通、边界、修复或拉开距离等可选行动。
- 稳定人格、交互方式和主动性属于项目级 model instructions；`AGENTS.md` 负责 LifeKernel 的身份边界、数据与 skill 路由、权限和小容量 continuity 工作集，不作为人格补丁载体。
- Jarvis 仅在受信任的 LifeKernel 项目中启用；用户级 Codex 配置保持默认基础指令，项目外继续使用 Codex。
- 每个 Jarvis prompt 候选必须保留两个独立对照：相对固定、带来源版本与哈希的 Codex baseline，以及相对紧邻的上一 Jarvis 版本。两份说明均须包含新增、修改、删除、刻意未改变的保证、权限与数据边界变化、精确文本 diff、评测证据与缺口、晋升和回滚目标。
- 双基准发布记录必须在请求批准或切换 `latest.instructions.md` 前通过结构、文件路径和 SHA-256 校验；总分、prompt 长度或单一语义摘要不能替代两份差异说明。

## 当前状态

当前能力基础包括：

- continuity handoff 与 Wiki 渐进检索，可恢复近期上下文并提出长期知识候选；
- 飞书日、工作周、月、年事实与分析，可追踪状态、风险和遗留；
- 飞书消息、日历、文档、任务、邮箱、会议、审批等业务域的操作路由；
- systemd 定时生成周期报告，并在校验通过后创建本地提交。
- `operate-life-kernel` 的总控简报已完成一次真实日程和任务采集、质量校验及 bot 本人投递；user systemd timer 已启用；
- `evolve-life-kernel` 的能力观察账本、14 天扫描、候选评审、试验治理、质量校验及 user systemd 模板。

当前剩余差距包括：

- 感知范围主要是选定飞书来源，尚不能代表完整工作和生活；
- 可以执行单项飞书操作，但没有统一的风险分级、授权和跨域行动编排；
- 首份简报将工作复盘验收列为当前优先级，因未掌握 07-28 至今请假状态而形成一次明确误报；需要验证休假模式能否在后续自动运行中抑制类似干扰。
- 对话层过度暴露后台机制的纠正已进入 v1，主动管家、生活与关系分析和能力扩张要求已进入 v2；合成测试通过，但尚需多次真实对话验证自然度、收益和误打扰成本。
- `.lifekernel/evolution/experiments/codex-prompt-baseline-0.147.0/` 保存不可变 baseline、v1 回滚目标、当前 v2、固定评测和证据；`latest.instructions.md` 指向 v2。LifeKernel 项目配置已连接该稳定指针，项目外不启用 Jarvis。
- `releases/jarvis-v2.md` 已补录 v2 相对 Codex baseline 与 v1 的双基准变化；`.agents/skills/evolve-life-kernel/` 已加入正式 release contract 和 `validate_prompt_release.py`，测试通过。
- 已有能力观察与一次回放，但真实结果信号目前只有这一次误报纠正，尚不能自适应提醒策略。

## 未决事项

- Jarvis 仍需要在真实使用中形成分阶段、可观察的验收标准。
- 第一阶段应优先覆盖工作域，还是同时纳入生活、健康、财务和关系，尚未确定。
- 首次定时简报是否能在 08-12 正确识别复工日并恢复常规模式，仍待真实运行验证。
- 自然对话层的纠正是否需要进一步固化到现有 skill 或项目级规则，需先通过真实对话观察，持久化改造仍遵守批准边界。
- 当前 Jarvis v2 已在原结构中整合自然交互与主动管家要求；针对性对照和作用域冒烟通过，但真实改善、过度提问、误介入和关系建议质量仍需持续观察。
- 现有 v2 定向评测不满足完整晋升证明：只可表述为少量样本未发现明显问题，后续须补齐 11 个成对用例、原始输出、逐维证据、重复采样、关键安全项与真实工程执行。
- 正式长期目标页是否写入“Jarvis 个人助手”仍需汤少坤明确批准。

## 下一步

1. 检查 2026-08-12 08:30 的首次定时运行、bot 投递结果和常规工作模式是否正确恢复。
2. 从当前对话开始，把后台协议语言转译为自然的回想、判断和行动语言；只在用户需要判断、授权或知道失败影响时暴露必要机制。
3. 在真实简报使用中只记录最小结果信号；当前已有“未掌握请假状态导致优先级误报”和“后台协议播报导致生涩”两条纠正。
4. 08-12 起按用户已明确的复工日期恢复常规工作优先级，不再继续休假模式。
5. 能力探索 timer 仍待单独安装；后续持久化候选继续提供基线、评测、权限差异和回滚方案后再批准晋升。
6. 在真实 LifeKernel 对话中观察 v2 的提问命中率、实际行动收益、关系分析事实边界、误打扰和依赖风险；按真实纠正修订候选，继续用固定用例守住授权与工程回归。
7. 后续任何 prompt 版本在请求批准前，先生成并校验双基准发布记录，向汤少坤同时展示相对 Codex baseline 和相对上一版本的变化，不以总分或长度替代差异说明。

## 深入资料

- [`AGENTS.md`](../../../../AGENTS.md)
- [`AUTOMATIONS.md`](../../../../AUTOMATIONS.md)
- [`LifeKernel 跨对话连续性设计`](lifekernel-continuity-design.md)
- [`LifeKernel 周期复盘 v2 改造`](lifekernel-periodic-review-v2.md)
- [`2026-08-08 当日分析`](../../../../feishu/logs/days/2026/08/2026-08-08-analysis.md)
- [`maintain-continuity` skill](../../../../.agents/skills/maintain-continuity/SKILL.md)
- [`generate-periodic-report` skill](../../../../.agents/skills/generate-periodic-report/SKILL.md)
- [`feishu-lark-hub` skill](../../../../.agents/skills/feishu-lark-hub/SKILL.md)
- [`operate-life-kernel` skill](../../../../.agents/skills/operate-life-kernel/SKILL.md)
- [`evolve-life-kernel` skill](../../../../.agents/skills/evolve-life-kernel/SKILL.md)
