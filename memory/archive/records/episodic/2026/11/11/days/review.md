---
type: Note
title: 2026-11-11 复盘准备：让确认有具体对象，让实验保留比较条件
description: 连接工作台逐条入库、Prompt原地审阅与分类监督对照，回看完整流程说明和第二点候选目标，保存待聊分析及材料缺口
tags: [daily-review, personal-reflection]
status: draft
generated:
  by: agent:jarvis
  at: "2026-12-15T20:23:56+08:00"
sources:
  - id: preparation-conversation
    resource: conversation://codex/01a1cb3b-5194-7fb0-bba8-e1fd15b2c6ca
    author: process:codex
  - id: previous-review
    resource: /episodic/2026/11/10/days/review.md
    author: agent:jarvis
  - id: accepted-improvements
    resource: /episodic/2026/11/04/days/review.md
    author: agent:jarvis
  - id: weekly-continuation
    resource: /episodic/weeks/2026/2026-W45/review.md
    author: agent:jarvis
  - id: service-hub
    resource: /semantic/entities/projects/company-dashboard.md
    author: agent:jarvis
  - id: historical-service-inventory
    resource: /semantic/entities/projects/fayu-service-hub-inventory.md
    author: agent:jarvis
  - id: writing-schema-and-skill-review
    resource: /semantic/entities/projects/datgs/writing-agent-prompts.md
    author: agent:jarvis
  - id: writing-review-conversation
    resource: conversation://codex/01a1c8ce-2c6d-7690-8eed-beb79507d937
    author: human:tang-shaokun
  - id: development-workflow
    resource: /semantic/entities/projects/datgs/development-workflow.md
    author: agent:jarvis
  - id: writing-ui
    resource: /semantic/entities/projects/datgs/writing-ui-design.md
    author: agent:jarvis
  - id: writing-genres
    resource: /semantic/entities/projects/zhuanbao-writing-agent-team.md
    author: agent:jarvis
  - id: current-classification
    resource: /semantic/entities/projects/cyanobacteria/history/classification-morphology-v2.md
    author: agent:jarvis
  - id: classification-history
    resource: /semantic/entities/projects/cyanobacteria/history/classification-morphology-first-round.md
    author: agent:jarvis
  - id: classification-recovery
    resource: /semantic/entities/projects/cyanobacteria/history/classification-recovery.md
    author: agent:jarvis
  - id: ai4ss-deployment
    resource: /semantic/entities/projects/datgs/ai4ss/ui/conversation-and-search.md
    author: agent:jarvis
  - id: favorites-research
    resource: /episodic/2026/11/11/readings/favorites.md
    author: agent:jarvis
  - id: favorites-coverage
    resource: /semantic/entities/projects/private-favorites-library.md
    author: agent:jarvis
  - id: review-experience
    resource: /archive/records/semantic/entities/projects/lifekernel/periodic-review/experience-feedback.md
    author: agent:jarvis
  - id: human-ai-guidelines
    resource: https://www.microsoft.com/en-us/research/blog/guidelines-for-human-ai-interaction-design/
    author: organization:Microsoft-Research
---

# 2026-11-11 复盘准备

回看窗口为北京时间 **2026-11-10 23:30 至2026-11-11 23:30，含开始、不含结束**，由 `daily_review.py plan` 确定。实际阅读范围为 **selected**。本页保存准备分析和接续位置，状态为待聊；11月12日本人先反馈概述“听不懂”，在具体解释后确认了动手前先讲清计划和做法的要求，见下方续聊。本日尚未收尾。

**Jarvis的初步判断：今天你进一步要求，确认之前先看到AI准备改变的具体对象和依据。** 昨天的材料已经涉及人的介入时机；今天，工作台的真实字段值、逐条来源和Prompt原目录的实际差异，成为你亲自作决定的对象。与此同时，分类MAE从错误归因推进到监督对照，留下了一条可以具体检验的改进线索。下面的解释仍待与你的实际体验对照。

## 工作台与Prompt审阅：把理解差异暴露在正式写入之前

**工作台经历了从展示问题到数据可信度的重新梳理。** 你先指出页面杂乱，要求只把原“系统”分组改成前端、后端，保留其余入口，并把环境作为标签。随后要求每项信息标明人工或API来源，授权清空旧目录，再明确候选清单应给真实设备名、IP等实际值。字段说明、旧数据整理表和新设计单条示例，分别服务于不同阶段的核对；助手前两次给出的清单粒度都需要你纠正。[本人要求与交付过程](/semantic/entities/projects/company-dashboard.md#2026-11-11-数据来源要求与目录清空)

你又追问项目、仓库、共享资源和Celery依赖的含义，最终授权新目录实现及合并部署。20:09上线的版本已支持业务值与字段来源一起写入。之后按你明确的逐条确认要求，20:34写入人工信源，21:02写入ECS元数据接口信源；其余业务表仍为空，“法雨开发机”设备记录等待单独确认。这些是助手执行记录，旧盘点继续作为历史材料保存。[新版交付](/semantic/entities/projects/company-dashboard.md#2026-11-11-新版目录实现与部署)、[历史盘点](/semantic/entities/projects/fayu-service-hub-inventory.md)

**写作Prompt也有了你能直接检查的入口。** 你说明会用VS Code查看，要求在开发机项目原目录修改。20:03:16又明确说“取消提交 我要检查”，20:21:05要求恢复仍被使用的Skill并迁至Chat。定点回查原线程确认了这两次陈述及时间；当前Wiki工作区记录显示，相关修改保留为未提交差异，仍被Chat消费的专报Skill已迁移，Write保留皮书Skill。真实模型写作质量尚待观察。[原目录约定](/semantic/entities/projects/datgs/development-workflow.md#prompt-原地修改)、[当前审阅入口](/semantic/entities/projects/datgs/writing-agent-prompts.md#写作-skill-清理与审阅入口)、[原对话](conversation://codex/01a1c8ce-2c6d-7690-8eed-beb79507d937)

**Jarvis的解释：具体值和实际差异让你可以直接判断助手是否理解了对象。** 工作台可核对一个字段来自哪里、依赖到底表示什么；Prompt可核对改了哪些规则、哪些消费者仍需要它。4日认可的“讲通一个完整任务”，在这里获得了更具体的验证方式：从准备改变的内容一路看到来源、影响和确认动作。

这里也有助手应承担的返工：只改一个导航组曾被扩大成删减其他入口，Write清理又一度影响仍在使用的Chat资源。落实已有范围、检查实际消费者，应由助手先完成。逐条确认的体验收益，还取决于每次呈现是否已经核对好关联与来源。现有材料支持“确认对象更明确”的判断；你实际是否更容易判断、核对花费是否减少，留待自然使用反馈。交互研究也建议让用户理解系统能力并方便纠正，其一般原则可作设计参照；本日的具体解释依据仍是上述经历。[Microsoft Research的人机交互指南](https://www.microsoft.com/en-us/research/blog/guidelines-for-human-ai-interaction-design/)

## 分类MAE：监督对照有了结果，新配方仍在形成可比产物

昨天的首轮分析将228个错误分为117个专家全错、111个有正确专家却错选。今天10:03完成的低成本对照固定旧专家和冻结ResNet18特征，改变监督及课程范围，得到以下三场景并集验证结果。[对照记录](/semantic/entities/projects/cyanobacteria/history/classification-morphology-first-round.md#已完成的低成本监督对照)

| 旧medium版比较对象 | Macro-F1 |
| --- | ---: |
| 原正确集合损失路由 | 75.59% |
| 独立正确性BCE，阶段1仍只用唯一正确样本 | 76.40% |
| 独立正确性BCE，阶段1包含一／两个专家正确样本 | 77.73% |
| 同版pooled基线 | 75.82% |

第三项较原路由高2.14个百分点，有正确专家却错选的样本数从111降至103；暗光Macro-F1从77.51%降至73.63%，保留了场景取舍。BCE替换、beta移除及课程扩展共同变化，来源为同一seed的开发验证。**Jarvis据此维持昨天对路由选择值得改进的判断，并将其具体化为监督目标和有选择差异样本的利用。** 新结果为这一方向提供了实际支持，跨种子稳定性及收益归因继续按原实验条件理解。

你随后从分割IoU的连续程度出发，追问分类0／1信号能否细分，并继续了解置信度。讨论最后收敛为共同E0、三档场景专家、SigLIP2及正确性BCE＋TCP辅助的完整单一配方；你要求先推进这套训练，margin对照和旧43/44路由及统一测试保持暂停。**Jarvis的判断是，这次问题已经深入到“用什么监督，怎样支持先路由、再只运行一个专家”的具体机制。** 分割经验的迁移需要同时核对输入、监督含义和部署动作，今天的讨论已把这些条件展开。[监督探索](/semantic/entities/projects/cyanobacteria/history/classification-morphology-first-round.md#连续细分信号的补充候选2026-11-11)、[当前配方](/semantic/entities/projects/cyanobacteria/history/classification-morphology-v2.md#本轮完整训练方案2026-11-11)

截至已读笔记的 **20:02快照**，E0完成30轮并早停，选中第18轮，原图362张验证Macro-F1为81.95%；暗光、弱对比、反光专家分别完成1／2／1轮并继续训练。初次队列曾因解释器路径解析丢失虚拟环境而在训练入口前失败，14:54修复后恢复，旧失败现场和完整checkpoint保留。路由、新跨场景矩阵及最终测试仍待后续阶段。[运行与恢复记录](/semantic/entities/projects/cyanobacteria/history/classification-morphology-v2.md#本轮启动与运行入口2026-11-11)

81.95%属于新E0原图切片；77.73%属于旧medium路由的三场景并集，两者分别保存。新三档pooled尚未训练，你已明确当前先看v2、可以不报告pooled；完整比较时再回看这一缺口。**Jarvis建议先读完既定v2流程的跨场景结果，再决定下一项研究动作。** 这项建议保留既有暂停及训练范围，不新增实验安排。多项组件同时变化后，本版系统效果与单个组件贡献需分别解释。[汇报与基线口径](/semantic/entities/projects/cyanobacteria/history/classification-morphology-v2.md#汇报口径与基线核对2026-11-11)

## 其余经历，沿实际交付阶段接续

- **白山撰写的成稿产物有了标题旁入口。** 你选择文章标题旁图标回看各阶段产出，并要求复用箴研问答样式。助手已更新离线参考，产物回看与改稿会话可以接续；当前仍是交互原型，视觉最终反馈及真实业务接入待后续。[设计与交付边界](/semantic/entities/projects/datgs/writing-ui-design.md#成稿后回看产物)
- **四体裁从计划进入develop及开发机5000／5006。** 对策建议、比较分析、形势研判和产业研究已接入现有Team；比较分析样例仍有蓝图语义及引用问题。你在Schema讨论中指出四项本身已是具体体裁，助手据此撤回直接套用通用“文章体裁”字段的建议。结构接入、意图是否问对问题、真实成文质量，分别沿各自证据回看。[四体裁状态](/semantic/entities/projects/zhuanbao-writing-agent-team.md#验证与交付状态)、[意图讨论](/semantic/entities/projects/datgs/writing-agent-prompts.md#通用写作意图迁移讨论2026-11-11)
- **AI4SS客户构建恢复到5000。** PR1409于10日23:52合入，属于本窗口；11日16:40完成AI4SS专用客户构建及访问核验，5006保持原进程。W45曾出现漏设AI4SS构建配置的交付偏差，本次明确核对客户环境、页面标题和实际产物，提供了后续落实的证据；完整使用效果仍沿自然反馈观察。[客户构建记录](/semantic/entities/projects/datgs/ai4ss/ui/conversation-and-search.md#11月11日5000恢复ai4ss客户构建)
- **收藏阅读留下了一次方法评价的修正。** 你指出DeepSeek过程提示能迁移到通用规则引导，且Jarvis已使用类似技巧；助手回看原文后修正了首轮偏低评价。可复用的经验是结合触发条件、检查对象和后续动作判断方法价值。本日还完成小红书增量续存及WowType安装；实际输入体验尚无本人补充。[本人说明与修正](/episodic/2026/11/11/readings/favorites.md#过程提示的迁移价值11-月-11-日讨论)、[收藏覆盖](/semantic/entities/projects/private-favorites-library.md#当前状态)

## 已认可改进的后续与接续位置

下表沿用此前明确认可的方向。本日项目里的逐条入库和原目录审阅要求已保存于对应主题页；本轮复盘准备不新增本人决定。

| 已认可方向 | 本日后续证据与缺口 | 负责人、触发时机及验证 |
| --- | --- | --- |
| 交付先讲通一个完整任务 | 工作台用实际值和来源承接确认，撰写提供阶段产物入口；部分范围误解仍由本人纠正 | Jarvis在下一次相关交付前核对对象、消费者与实际变更，结合本人能否直接定位和判断、是否仍需重复解释回看 |
| 自动纠正按真实逐图用时评价 | 本轮未补查标注操作、等待和返工的可比用时 | Jarvis在下次自然使用或反馈时沿原口径检查，不另派试用任务 |
| 下一周形成一页蓝藻第二点候选 | 分类对照提供了具体错误与监督线索；本轮已读资料未取得一页候选成稿 | Jarvis在后续选题讨论中组织研究问题、数据与独立贡献，本人决定方向；相关周复盘核对是否足以支持导师沟通 |

**Jarvis建议保留两项做法：** 需要本人决定时，先给具体值、实际差异与来源，并由助手完成已有边界和关联的核对；科研接续保留版本、评测切片和真实部署动作，先从既定产物中读出下一步问题。两项属于助手建议，尚未记为本人采纳。

**接续位置：** 11月12日本人已明确动手前先讲清计划和做法，具体要求见下方续聊。后续结合实际协作反馈，回看说明是否让本人更容易判断方向和范围；分类主题结合最新v2结果，回看监督探索与一页第二点候选目标的关系。没有本日新增的精力、感受、生活及关系经历陈述，既有周复盘中的疲惫或放松按原时期保留。交流中继续本页，明确收尾后再整理为完成记录。

## 11月12日续聊：概述需要用具体经历解释

**本人反馈：** 在11日复盘准备回执之后，汤少坤回复“听不懂”。反馈日期为11月12日；本人尚未指定具体哪句话，也未评价各项分析的对错。[本轮来源](conversation://codex/01a1cb3b-5194-7fb0-bba8-e1fd15b2c6ca)

**Jarvis的表达修正：** 上一条将“逐条确认、来源追溯、原目录审阅”压成了抽象概括。本轮先用工作台说明：助手先整理并导入资料，本人随后要求每条先展示真实值和来源，确认后再写入；Prompt则先在VS Code查看实际差异。原判断的具体含义是，本人把自己需要检查的对象和时机规定得更明确。此前导航范围扩大、清理影响Chat现用资源，也说明部分检查在弥补助手的执行偏差；助手应承担这部分责任，落实已有范围并核对实际消费者。

分类对照另用直白表述：在旧专家和输入特征固定的条件下，调整选择专家的训练办法后，验证Macro-F1由75.59%升至77.73%，暗光切片下降；这是旧版监督与课程对照的结果。新v2的专家、场景和路由都有调整，实际系统结果沿新版本分别读取。

**本人进一步确认与判断更新：** 在上述具体解释后，本人认可了这层理解，并明确要求执行前先讲清计划和做法；原话与长期协作偏好统一记在[与AI助手的协作方式](/semantic/entities/you.md#与-ai-助手的协作方式)。Jarvis维持“先把准备做的事摆清楚，方便本人检查”的判断。执行由Jarvis负责，在下一次动手前用具体、简短的说明交代准备做什么、怎么做；后续相关复盘结合本人能否直接判断方向和范围、是否仍需追问来回看效果。本轮确认的范围是这一协作要求；导航范围扩大、Chat资源误清理的责任分析及分类实验解释继续保留各自归因。

## 11月12日接续：分类实验与路线认识

本人要求继续下一个topic，Jarvis据既有接续位置转向分类MAE。先回看11日从IoU追问分类监督的讨论，再读取11月12日已完成的v2统一测试及[低收益诊断](/episodic/2026/11/12/experiments/cyanobacteria/classification/morphology-v2-diagnosis.md)。这些是窗口结束后的后续信息，11日原20:02快照继续按当时状态理解。

Jarvis的当前判断是，后续按“有没有专家能答对”与“路由是否挑对”分别分析改进，当前系统相对固定单专家的测试收益很小，两类错误均有实际记录。本人对路线的认识尚待补充；[事前判断](/archive/records/semantic/entities/projects/lifekernel-pre-question-judgments.md#2026-11-12--11月11日复盘分类mae的实际收益与路线认识)保存了依据、具体缺口及改判条件。接续询问本人对按场景训练专家、再由路由选择一个的思路是否有新想法，本轮未新增实验或选题决定。

## 实际阅读范围与Wiki整理

本轮在ThinkPad的 `/home/Shaokun.Tang/Projects/LifeKernel`、`main` 准备，读取时基线为 `c55bd3eb`。浏览全库目录、836篇Markdown的篇幅线索及本窗口Wiki更新路径，以正文事件日期确定归属。重点读取服务工作台目标、导航纠正、来源与入库、部署及清空前盘点；分类现行配方、运行快照、监督探索、medium协议与验证历史；撰写UI、四体裁实现与语义边界、原目录开发约定；AI4SS本次部署与PR1409；收藏研究及增量覆盖。回看10日准备、4日已认可改进、W45选题与心力补充及既有复盘体验反馈。

`writing-agent-prompts.md`为任务开始前已有未提交修改，本轮只读其当前工作区记录并保留现场。为核实晚间审阅要求的事件时间，只回查登记的LifeKernel线程 `01a1c8ce-2c6d-7690-8eed-beb79507d937` 中相关用户消息，确认16:55的四体裁纠正、20:03取消提交、20:21恢复Chat使用Skill；该线程含三处压缩上下文标记，未将其视为完整的过程记录。其他Codex线程、飞书全天活动、PR差异及远端运行状态本轮未全量读取；模型进度采用原笔记20:02快照，准备时未核实此后的结果。Microsoft Research公开指南仅用于理解通用交互方法。

**Wiki整理：** 将原610行分类计划分成[当前计划](/semantic/entities/projects/cyanobacteria/history/classification-morphology-v2.md)和[首轮与监督探索历史](/semantic/entities/projects/cyanobacteria/history/classification-morphology-first-round.md)，旧协议、成本、候选及当时状态完整保留，旧43/44暂停与v2分别说明；修正9日和10日复盘的相关引用，使其继续指向当时方案及成绩。更新[源码恢复页](/semantic/entities/projects/cyanobacteria/history/classification-recovery.md#下一步的具体起点)中“尚未生成新划分或启动训练”的过期描述，614张来源待查及旧权重名单缺口继续保留。其他任务的未完成修改不纳入本轮提交。导航、OKF与检索按Using Wiki同步。

准备时的覆盖范围为selected；当时尚缺最新训练结果、本人的确认体验及一天中的其他经历。材料未覆盖的内容按具体缺口接续。日待聊状态和飞书本人通知回执由既有S3日状态保存，准备后不代本人收尾。
