---
type: Review
title: LifeKernel 演进 Skill 效果评估与退役
description: 保存量化流程的效果核查、本人未感受到收益的反馈与 2026-10-19 退役决定
tags: [lifekernel, skill, evolution, evaluation]
status: draft
generated:
  by: process:codex
  at: 2026-10-19T00:19:23+08:00
sources:
  - id: original-intent
    resource: conversation://codex/01a0369a-9458-7321-913b-178dd8056583
    author: human:tang-shaokun
  - id: assessment-request
    resource: conversation://codex/01a14fca-0e9c-78d0-8a5e-2d54e61cb50e
    author: human:tang-shaokun
  - id: skill-before-retirement
    resource: git:b601811:.agents/skills/evolve-life-kernel/SKILL.md
    author: process:codex
  - id: improvement-contract
    resource: git:b601811:.agents/skills/evolve-life-kernel/references/improvement-item.md
    author: process:codex
  - id: tracker
    resource: git:b601811:.agents/skills/evolve-life-kernel/scripts/improvement_tracker.py
    author: process:codex
  - id: audit-aggregates
    resource: s3://lifekernel/data/wiki/lifekernel-evolution/evolve-skill-assessment-20261019/aggregates.json?versionId=f0dabdde-17c3-47a7-b445-839c42f69680
    author: process:codex
  - id: evidence-cleanup-request
    resource: conversation://codex/01a152cf-812f-7530-a02c-e6d77ce2e485
    author: human:tang-shaokun
---

# LifeKernel 演进 Skill 效果评估与退役

2026-10-19，Jarvis 退役前对 `evolve-life-kernel` 的评估结论是：**部分发挥作用。它已经能承载反馈、发布记录和局部量化，但尚未可靠完成“感知问题—实施改进—复查数据—形成决定”的全过程。** 下列核查数据与初始判断保留原貌，不因后续决定改写。

## 当前决定：退役

同一会话中，汤少坤反馈“没感受到有什么作用”，并提出删除。Jarvis 将“保留并补全”的建议改为退役：初始建议看重流程补全后的潜力，而现有证据缺少持续效果验证，本人也没有感到收益，继续维护这套独立流程的理由不足。这是针对实际使用价值的改判，不把未验证的行为改善改写为已证实无效。[本人反馈](conversation://codex/01a14fca-0e9c-78d0-8a5e-2d54e61cb50e)

本轮删除 Skill 正文、调用元数据、参考文档、脚本与测试，并清理根指令和能力地图的活动入口，停止续算和自动建项。同日，汤少坤进一步要求“旧改进项也删了吧”，已删除 7 个改进项、7 份快照和归档说明，并清理相关引用。删除前的数据保存在 Git 提交 `a0e9165`，可从历史恢复；各项已发布的实际功能与规则由所属模块继续维护。[本人清理要求](conversation://codex/01a14fca-0e9c-78d0-8a5e-2d54e61cb50e)

## 本人提出的目标

2026-08-26 00:48（北京时间），汤少坤在原会话中明确提出：“也不用定时自进化”，希望建立可量化的规则，通过本人的感知讨论迭代方向，再以量化结果作为参考，例如约定三天或一周看数据变化，并说明先从量化开始。00:52 又提出，每个改进作为一个 `item:dict` 可视化展示。[原始会话](conversation://codex/01a0369a-9458-7321-913b-178dd8056583)

因此本轮的评估标准是：能否让具体反馈产生可观察的变化，并在后续讨论中提供可用的数据与决定。取消周期能力扫描符合当时的明确选择，不能把未运行自动扫描作为失败证据。能力的长期定位仍见 [LifeKernel](/semantic/entities/projects/lifekernel.md)，Prompt 演进背景见 [Jarvis 个人助手演进](/archive/records/semantic/entities/projects/lifekernel/jarvis-assistant.md)。

## 已发生的作用与缺口

本轮实读全部 7 个 item、7 份已有聚合快照、Skill 及引用合同、追踪脚本、相关 Git 历史和原始需求会话。仓库证据固定于提交 `cb6a514d8636349d3c36214f74a65403760c3b18`，状态截至 2026-10-19。

| 改进项 | 实际记录 | 对效果的判断 |
| --- | --- | --- |
| 防御性写作 v18 | 两份基线；后来补做两日描述性比较；状态为 revised | 有分析和收尾，但原三／七日观察被后续版本中断；数据基本持平，不能认定 v18 有效 |
| 技术设计决策权 | 已发布规则，有隔离案例验收；约定 09-12、09-16 复查；四份计划快照均不存在 | 截至本次仍 observing，缺少真实任务的量化复查和决定 |
| 日报直接陈述 | 有旧稿基线和首轮五日回补比较；首次目标结构为 0 | 记录停留在首轮诊断，后续变化没有进入 item，用户感知与决定为空 |
| 有价值的个人复盘 | 记录了提问无价值的复发与规则修订；新窗口截至 10-13、10-17，未生成复测快照 | 唯一量化指标为信源接入比例，item 自己也明确它不能证明提问有价值 |
| Wiki 主动整理 | 固定三案例的过期当前断言从 3 条降至 0 条；入口字符数 167590 → 7117 | 有可核对的本批整理结果；尚不能证明未来整理会持续正确 |
| 开发位置、分支与合入 | 已发布规则；首次三日复查日为本次评估当天 10-19；尚无快照 | 到达首次复查节点，不能算长期逾期 |
| 标题 Stop 恢复 | 有程序测试、部署与初步实机证据；观察从 10-19 开始 | 尚未到三／七日复查时间，不能以缺少复测判为失败 |

汇总为 **6 项 observing、1 项 revised**。已有快照按对应窗口角色分为 **4 份 baseline、3 份 diagnostic、0 份 observation**。这说明正式追踪中没有完成的三／七日复测快照；不等于所有改动都无效，也不表示所有观察项都已到期。

## 实际产物的补充核查

为避免把“缺少记录”直接等同于“没有效果”，本轮重新统计正式日报的目标句式。全窗口使用同一新口径：按报告日期选择当前 Git 中的 `analysis.md`；去掉 frontmatter、代码、引用行、链接地址和标题标记；分母为非空白 Unicode 字符数。目标句式为 `(?:不是|并非)[^。！？\n]{0,160}而是`。本次重算保存在独立证据目录，没有覆盖原快照。

| 报告标签范围 | 篇数 | 正文字符 | 目标句式次数 | 每万字次数 |
| --- | ---: | ---: | ---: | ---: |
| 09-02—09-08 | 7 | 7722 | 14 | 18.130 |
| 09-09—09-13，首轮回补 | 5 | 3386 | 0 | 0 |
| 09-15—09-21 | 7 | 8412 | 12 | 14.265 |
| 10-11—10-17 | 7 | 11865 | 0 | 0 |

这些稿件显示目标句式确实有变化：首轮为零，后续再次出现，最近一组又为零。原 item 只记录了首轮为零，无法反映之后的变化。最近一组另有 1 次“而不是”。

这是对现存文本的描述性统计。10-11 报告实际在 10-17 补写，报告标签不能等同于模型输出发生日；不同窗口的话题、篇幅、模型与其他规则也未控制。词频降低只能说明目标句式减少，不能直接证明写作质量提高，更不能把全部变化归因于 `evolve-life-kernel`。

## 流程为何没有持续完成

1. **后续复查依赖用户再次想起。** Skill 写的是到复查日且用户回来讨论时重算；现有流程没有把到期改进与相关任务的重现连接起来。追踪脚本只有 validate 和 render，`review_due` 只是允许填写的状态，没有按日期推导到期状态的逻辑。技术设计项长期停留在 observing 是已经发生的实例。
2. **写作实验口径被用于其他对象。** 通用合同和校验要求 `three_day_characters`、`seven_day_characters`、`minimum_characters`，并统一使用 20% 阈值。设计任务、开发主机错误、标题恢复都有自己的有效分母，正文字符不能代表它们的观察机会。标题恢复项已经补充“至少 10 个实际恢复回合”，却仍必须携带字符门槛。该问题在 09-06 的项目审视中已有记录，本次核查仍存在。
3. **定义指标没有自动带来可复算的数据。** 技术设计项写出了每设计任务的上抛数、无依据对象数和用户纠正数，却没有实际基线快照。个人复盘项的新目标是提问价值，延用的量化指标仍是来源接入率。现有记录能够诚实说明局限，但不能完成原目标的效果判断。
4. **看板省略了关键结果。** `item_section` 的指标区域只展示 baseline 和 observation，跳过 diagnostic，也未呈现 `decision.metric_result`。实测 Wiki 整理的旧值 167590 出现在数值区，新值 7117 没有出现；v18 已保存的两日量化结论也没有展示。JSON 有数据，用户看到的看板仍缺少最有用的变化。

官方 validate 命令本次返回成功，render 也成功生成 HTML。它们证明当前结构可被读取和渲染；校验没有检查到期应有的数据、指标对目标的覆盖或最终决定，因此不能用“校验通过”说明改进有效。

## 首轮建议（已由退役决定替代）

Jarvis 最初建议保留这个 Skill，优先补全既有流程：

- 按每个改进的真实观察单位定义样本与判断条件；写作使用字符／篇数，技术设计使用设计任务，标题恢复使用恢复回合。三／七日用作复查时点，样本不足时记录实际机会数和延长理由。
- 发布时完成可获得的基线，并留下明确的复算入口、分母和排除口径；确实没有历史基线时明确标注，只做后续观察。复查时给出结论或具体缺口，防止无限停在 observing。
- 在用户重新讨论同类问题或进行相关复盘时恢复对应 item，带回到期数据与建议。继续遵守不用定时自进化的要求，以及个别项目“仅在用户主动提出时统计”的现有约定。
- 看板展示诊断数值、量化结论、到期缺口和现有决定，使每个 item 能回答“改了什么、后来如何、接下来怎么办”。

上述建议与“先拿技术设计决策权项跑通真实复查”的设想仅保留为判断历史，已随退役决定终止。

2026-10-19，按本人删除 `improvements/` 的要求，仍支撑历史判断的依据转入 RustFS，固定版本读回与原文件逐字节一致：

- [审计脚本](s3://lifekernel/data/wiki/lifekernel-evolution/evolve-skill-assessment-20261019/audit.py?versionId=86e43cd6-50fb-452f-9aa4-bda128a5d50e)与[聚合结果](s3://lifekernel/data/wiki/lifekernel-evolution/evolve-skill-assessment-20261019/aggregates.json?versionId=f0dabdde-17c3-47a7-b445-839c42f69680)：保存本页的评估数据和统计口径。评估输入固定于 `cb6a514d8636349d3c36214f74a65403760c3b18`；脚本依赖已退役的追踪模块及当时目录布局，复算须在独立历史 checkout 中恢复原路径，不能直接对当前仓库运行。追踪模块另可从 `b601811` 恢复。
- [08-01—08-25 写作基线](s3://lifekernel/data/wiki/lifekernel-evolution/defensive-writing-history/metrics.json?versionId=89279ad9-96d4-4a0c-bbd3-6d686bb8543b)与[08-26—08-27 最终答复统计](s3://lifekernel/data/wiki/lifekernel-evolution/defensive-writing-2d-2026-08-26-27-final/metrics.json?versionId=0ba76155-97b5-4e27-b3c0-8cda8c9764db)：保留原始聚合数值，以及文件内的窗口、来源、阶段、匹配表达式和排除口径。前者阶段为 `all`，后者为 `final_answer`，不能直接把两份总量作同口径效果比较；v18 观察提前结束的限制继续成立。

退役前看板、重复 HTML／预览图、中间统计、旧追踪状态及无现用消费者的技术设计实验目录退出长期资料库。目录清理与恢复位置见[归档记录](/semantic/entities/projects/lifekernel/evidence-storage.md#improvements-清理)。本页继续保存目标、关键数值、口径和判断历史。
