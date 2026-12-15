---
type: Note
title: 2026-11-08 复盘准备：让设想接受实验与使用反馈
description: 连接ReID蒸馏首轮结果、目标约束与产品反馈，回看蓝藻第二点目标及Yard独立运行，保留科研安排与使用效果的缺口
tags: [daily-review, personal-reflection]
status: draft
generated:
  by: agent:jarvis
  at: "2026-12-15T20:19:17+08:00"
sources:
  - id: preparation-conversation
    resource: conversation://codex/01a1bbc8-287a-7193-b635-68be1353986c
    author: process:codex
  - id: previous-review
    resource: /episodic/2026/11/07/days/review.md
    author: agent:jarvis
  - id: accepted-delivery-improvements
    resource: /episodic/2026/11/04/days/review.md
    author: agent:jarvis
  - id: weekly-continuation
    resource: /episodic/weeks/2026/2026-W45/review.md
    author: agent:jarvis
  - id: research-planning
    resource: /semantic/entities/projects/hhu-masters-research-planning.md
    author: agent:jarvis
  - id: reid-experiments
    resource: /semantic/entities/projects/person-reid.md
    author: agent:jarvis
  - id: reid-ideas
    resource: /semantic/entities/projects/person-reid/ideas.md
    author: agent:jarvis
  - id: owner-research-and-product-ideas
    resource: /semantic/concepts/ideas/research-and-ai-development-ideas.md
    author: human:tang-shaokun
  - id: ar-workspace
    resource: /semantic/concepts/ideas/ar-spatial-workspace.md
    author: agent:jarvis
  - id: yard-position-and-delivery
    resource: /archive/records/semantic/entities/projects/agent-task-workbench.md
    author: agent:jarvis
  - id: knowledge-base-status
    resource: /semantic/entities/projects/datgs/knowledge-base-v2.md
    author: agent:jarvis
  - id: deployment-follow-up
    resource: /archive/records/semantic/entities/projects/datgs/knowledge-base-v2/implementation-2026-11-06.md
    author: agent:jarvis
  - id: company-weekly-report
    resource: /archive/records/semantic/entities/projects/fayu/weekly-2026-11-02.md
    author: agent:jarvis
  - id: personal-life
    resource: /semantic/entities/life/daily-moments.md
    author: human:tang-shaokun
  - id: review-experience
    resource: /archive/records/semantic/entities/projects/lifekernel/periodic-review/experience-feedback.md
    author: agent:jarvis
  - id: factorial-design-reference
    resource: https://itl.nist.gov/div898/handbook/pri/section3/pri333.htm
    author: project:nist
    title: NIST/SEMATECH e-Handbook，Full factorial designs
---

# 2026-11-08 复盘准备

回看窗口为北京时间 **2026-11-07 23:30 至2026-11-08 23:30，含开始、不含结束**，由 `daily_review.py plan` 确定。8日晚准备，实际阅读范围为 **selected**；11月10日本人在本会话说“开始复盘”，据此接续本日交流，尚未收尾。周复盘中的跨日补充按真实陈述日期保留。

**Jarvis的初步判断：今天值得保留的推进方式，是把一个组合设想拆成能分别比较的假设，再让结果约束下一步。** ReID研究同日经历了本人提出CLIP／SigLIP教师与Mamba学生、确认蒸馏对照路线、助手实施，以及首轮正式成绩产生。不同监督带来的增益和实际推理成本已经出现分岔，为下一轮收窄问题提供了依据。今天还明确了DIY起步方式和AI产出后的体验反馈；这些经历共同提示，目标需要同时约束方案选择与交付判断。这是助手的跨经历分析，实际收获与精力影响仍待本人补充。

## ReID：已经有了能改变下一步选择的结果

本人要求新建 `person-reid` 并使用uv管理环境；随后提出CLIP或SigLIP教师指导Mamba，要求先查论文，再确认特征蒸馏、关系蒸馏、两者组合及SigLIP比较的路线。工程搭建、资源准备和训练由助手执行，本人的贡献是提出设想、确认路线并授权推进。[本人设想与选择](/semantic/entities/projects/person-reid/ideas.md#本人提出并确认的路线)

正式套件于8日18:52在3090启动。采用Market-1501训练身份留出验证集、单种子、相同学生初始化与60轮预算，按验证mAP选checkpoint。**截至23:08的记录**，教师、无蒸馏学生、特征蒸馏和关系蒸馏已完成；组合蒸馏正在第4轮，SigLIP尚未开始。下表取自同一协议的正式测试结果，本轮没有重新登录训练机。[协议、运行与原结果](/semantic/entities/projects/person-reid.md#首轮正式实验2026-11-08)

| 条件 | 测试mAP | 相对学生基线变化 |
| --- | --- | --- |
| CLIP视觉编码器ReID教师 | 84.90% | 教师参照 |
| Mamba-Reg无蒸馏学生 | 78.05% | 基线 |
| 学生＋特征蒸馏 | 80.84% | ＋2.79个百分点 |
| 学生＋关系蒸馏 | 78.22% | ＋0.17个百分点 |

**Jarvis的解释：特征对齐在本轮条件下提供了较清楚的后续线索；关系目标的作用需要结合组合结果和错误样本继续分辨。** 现有结果仍受单种子、固定权重与留出验证协议限制，增益的稳定性及原因待检验。两种独立目标的效果不同，使下一轮可以围绕哪些检索关系被改善、哪些关系没有改善来组织诊断。已读材料尚未呈现具体失败现象。

这里适合借用经典的受控实验设计：把特征、关系两个目标各设为开或关，四种条件覆盖全部组合，再观察联合效果。[NIST全因子设计](https://itl.nist.gov/div898/handbook/pri/section3/pri333.htm)提供这一方法参照；目前组合组尚未完成，后续还需重复实验。上述是Jarvis对本轮设计的理解，未将其写为本人已经形成的方法认识。

成本结果也值得保留：同张3090、BF16嵌入提取计时，CLIP单图约8.99 ms，Mamba约39.82 ms，batch=32吞吐分别约1089与805图／秒；输入尺寸和输出维度按各自实现设置。**当前Mamba实现的实测速度较慢。** 下一步若关注效率，就需要查具体算子与执行路径；若关注检索效果，则继续按独立问题和对照评估。效率在本人研究目标中的权重尚未说明。[实测范围与数值](/semantic/entities/projects/person-reid.md#阶段正式结果2308-核对)

这也为此前“从实际问题出发”的选题认识提供了一个可检验案例：对照结果能够帮助定位值得继续解释的现象。本人上午已采纳下一周形成一页蓝藻第二点候选的目标，内容为研究问题、可用数据和独立贡献。11月10日续聊已确认[ReID的项目归属与协助目标](/semantic/entities/projects/person-reid.md#项目归属与协助目标)，本次ReID经历按帮助dcf快速启动来评价；蓝藻第二点继续按[学业目标](/semantic/entities/projects/hhu-masters-research-planning.md#当前阶段)回看。

## 目标约束与体验反馈，在不同探索中变得具体

本人今天记录了三点想法：研究问题确定后，阅读大量点子，针对问题转换、排列组合并合并；从最终目标应该具备什么出发施加约束；AI产出后介绍功能和体验方法，以获得产品反馈。[本人原意](/semantic/concepts/ideas/research-and-ai-development-ideas.md)

AR讨论给目标约束留下了具体案例。本人想把页面和三维物体放进空间、直接用手操作并支持同场共享，补充了约2000元预算与Windows条件。在助手建议采购现成头显后，本人进一步明确“我想从0 diy”；当前因此改为从元件、光学台架和逐步集成起步，尚无采购或开发结果。[想法、纠正与阶段建议](/semantic/concepts/ideas/ar-spatial-workspace.md)

**Jarvis的判断：这次澄清让“怎样开始”也进入了目标。** 预算、电脑与功能描述仍不足以替代本人对DIY方式的要求。后续助手给方案时，应将这种已明确的探索方式带入取舍；光学、定位和交互分步验证是当前建议，学习动机、具体采购与长期投入由后续本人说明。

“功能介绍—如何体验—产品反馈”也接上了4日复盘已认可的完整任务说明。此前卡点是接手时需要自行拼出流程；今天的新想法将交付进一步延伸到实际尝试及反馈入口。Jarvis建议下一次相关交付沿用同一个真实任务，同时给出体验入口和能观察的结果，随后根据本人的使用反馈判断是否讲清、是否有用。这是基于本人灵感提出的建议，尚未新增为已采纳改进。[原改进与验证约定](/episodic/2026/11/04/days/review.md#已认可的改进与后续验证)

## 工具、工作交付与生活，分别保留实际状态

**Yard的独立运行成为明确的产品要求，并有了新的交付。** 本人要求即使没有Codex App也能使用已支持的能力，将定位写入README和AGENTS，随后授权更新和配置。8日已记录正式服务更新、插件启用及本机X11截图、点击和中文输入验证。由助手执行的这些结果扩大了可用能力；本人真实任务中的使用效果、照看负担及长期可靠性继续待反馈。[本人定位与8日交付](/archive/records/semantic/entities/projects/agent-task-workbench.md#最近确认的状态2026-11-08)

这延续了7日复盘关心的实际运行条件：当一项能力需要桌面、插件或调度服务时，无App场景的依赖也要进入交付范围。今天有了对应场景的执行记录；此前的定时任务需要继续按到期运行、可读草稿和通知回执观察，单次桌面操作的验证按其自身范围解释。

**DATGS昨日的部署阻塞已有后续变化。** 8日下午准备公司周报时，只读核验到流水线241、242在当日凌晨成功，242的测试后端主机部署作业也成功，触发者为陈泽。该团队进展与本人此前推动的PR合入分别归因；缺失迁移如何恢复、实际进程和知识库业务流程，本轮记录仍未复验。[部署后续](/archive/records/semantic/entities/projects/datgs/knowledge-base-v2/implementation-2026-11-06.md#11月8日部署流水线恢复)

公司周报已按本人授权由助手写入本人一行，并回读核对。其下周计划包含真实研究链路、知识处理交错、发送反馈、Wiki质量与原生压缩调研；这些是已发布的后续安排，按计划状态保留。[公司周报与发布记录](/archive/records/semantic/entities/projects/fayu/weekly-2026-11-02.md)

**生活补充直接接续已有陈述。** 8日本人澄清上周每天都有和蛋炒饭一起放松的时间，最近一起看《魅影神捕》，觉得“还可以”。这填补了此前频率不明的缺口；具体作息、休息效果及8日当晚感受仍未说明。7日对本周成就感与疲惫“都有”的回答继续按原语境保留。[本人补充](/semantic/entities/life/daily-moments.md#2026-11-07-回看本周放松)、[周复盘](/episodic/weeks/2026/2026-W45/review.md#续聊规范化纠错与可靠运行)

## 改进状态与下次接续

1. **已采纳：下一周形成一页蓝藻第二点候选。** Jarvis组织材料，本人决定研究方向；下一次选题讨论围绕问题、数据和独立贡献组织，下次相关周复盘检查是否形成、是否足以支持导师讨论。今天没有新增候选成稿证据，接续点仍在[学业页](/semantic/entities/projects/hhu-masters-research-planning.md#当前阶段)。
2. **建议保留：让实验结果收窄下一轮问题。** ReID下一次结果回看时，Jarvis沿现有授权接续组合与SigLIP结果，保留相同协议，结合错误样本和实测成本说明哪些现象值得研究；多种子与扩展实验按原计划及结果推进。本轮没有新增训练或改动运行作业。
3. **继续验证：交付说明能否帮助实际体验。** Jarvis在下一次相关交付继续落实已认可的完整流程说明；增加体验入口属于本日建议。本人是否仍需反复追问、最终能否据此使用，是后续观察依据。蓝藻逐图用时、训练规范化与Skill组合效果，本轮没有新增使用材料，保持此前待验证状态。

**接续位置：** 11月10日已明确[ReID的归属、启动目标与持续参与意向](/semantic/entities/projects/person-reid.md#项目归属与协助目标)。当前接续本人在帮助dcf推进项目过程中的实际感受。蓝藻一页候选目标、DIY要求和日常放松已从材料恢复，后续直接承接。本人补充与判断修正继续保存在本页，明确收尾后成稿。

## 11月10日续聊：ReID探索的用途

本人在[本会话](conversation://codex/01a1bbc8-287a-7193-b635-68be1353986c)说“开始复盘”。Jarvis恢复8日原草稿与S3待聊状态，按同一日期续接，没有切换到最新日报或重复通知。

**开场时Jarvis的判断：** 方法组合可以作为探索起点，同条件对照帮助决定下一步值得追什么。8日特征蒸馏与关系蒸馏的增益不同，提供了收窄研究问题的线索；当时ReID的实际用途尚缺本人说明。此前从实际问题出发的选题认识、蓝藻第二点独立贡献及一页候选目标按原记录保留。

本轮定点读取ReID项目与ideas当前记录，看到9日首轮完成和官方复现的后续进展；这些信息按后续日期理解。原草稿的8日23:08快照继续保留，未用后来结果替换当时信息。事前判断与回答后的修正沿[同一判断条目](/archive/records/semantic/entities/projects/lifekernel-pre-question-judgments.md#2026-11-10--11月8日复盘reid探索的用途与下一步判断)保存。

**本人补充（11月10日）：** “帮 dcf 快速启动 这个是她的项目”。项目归属与协助目的已保存到[ReID项目页](/semantic/entities/projects/person-reid.md#项目归属与协助目标)，该页作为后续回忆的权威入口。

**Jarvis据此修正评价：** 本人的贡献落在复用既有科研工程经验、组织助手准备环境和数据、建立基线与首轮实验，为dcf提供一个可接续的起点。这是助手对已有行动的分析。

**本人进一步补充（11月10日）：** “我会持续跟进整个过程”。该参与意向已并入[项目页](/semantic/entities/projects/person-reid.md#项目归属与协助目标)。

**Jarvis继续修正：** 快速启动是当前阶段的目标，本人计划持续跟进项目全过程；此前“推进到哪一步算启动”的问题范围设窄了。后续按持续参与的实际经历回看，具体分工随本人说明更新。本人正在把科研工程与AI协作经验用于支持dcf的项目，参与其中的实际感受仍待补充；本轮继续聊这段经历对自己的意义，尚未新增任务安排或采纳改进。

## 阅读范围与Wiki整理

本次以本地 `main@7581cf06` 的已提交笔记为材料基线。读取7日复盘、学业规划、ReID工程页、当天两篇灵感页、Yard入口、公司周报及生活片段；定点读取ReID ideas的路线／判断／训练与后续入口、W45周复盘的目标及续聊、4日认可改进、知识库现行状态和部署后续、复盘体验反馈。Wiki提交历史仅用于定位页面；本人陈述时间、执行时间和8日下午的观察时间分别解释。另查阅上述NIST方法原文。

实际覆盖为 **selected**。没有重新回查原始Codex线程、飞书活动、PR差异或远端服务器；训练成绩和部署状态沿用当天笔记中的核验记录。ReID组合与SigLIP的23:08之后状态、当天其他会议及项目经历、完整时间分配与主观感受未覆盖；已登记来源没有被视为全部已读。

浏览了全库目录、页面篇幅及更新线索，重点检查本日主题和相关入口。较长的协议／源码资料继续保留独立查阅用途，相关主题沿用现有分组。同步修正[ReID ideas的后续入口](/semantic/entities/projects/person-reid/ideas.md#阅读与后续更新入口)：已产生的正式结果回到项目页读取，待补项更新为组合与SigLIP、错误样本和研究问题，避免继续把首批成绩写成未来工作。当天已完成的灵感箱归类沿用现有结构；其他任务的未完成修改保持原样。
