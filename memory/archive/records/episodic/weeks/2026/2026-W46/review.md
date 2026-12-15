---
type: Note
title: 2026-W46 周复盘：从模型结果追到标签，把协作要求落实到动手前
description: 连接蓝藻实验与重标注、AI交付中的纠偏和ReID协助经历，回看上周三项改进，区分本周进展与14日新明确的开题主线
tags: [weekly-review, personal-reflection]
status: draft
generated:
  by: agent:jarvis
  at: 2026-11-14T10:07:53+08:00
sources:
  - id: preparation-conversation
    resource: conversation://codex/01a1d7c8-bfb8-7f70-b806-34943d4a8770
    author: process:codex
  - id: previous-week
    resource: /episodic/weeks/2026/2026-W45/review.md
    author: agent:jarvis
  - id: graduate-planning-at-week-end
    resource: git://lifekernel/c15c22b6cce13dd483b85adbb871f868641cd851/wiki/projects/hhu-masters-research-planning.md
    author: agent:jarvis
  - id: current-graduate-planning
    resource: /semantic/entities/projects/hhu-masters-research-planning.md
    author: agent:jarvis
  - id: classification-results
    resource: /semantic/entities/projects/cyanobacteria/history/classification-morphology-v2.md
    author: agent:jarvis
  - id: classification-diagnosis
    resource: /episodic/2026/11/12/experiments/cyanobacteria/classification/morphology-v2-diagnosis.md
    author: agent:jarvis
  - id: label-review-and-failure-analysis
    resource: /episodic/2026/11/12/experiments/cyanobacteria/classification/diagnostics/e0-failures.md
    author: agent:jarvis
  - id: annotation-workspace
    resource: /semantic/entities/projects/cyanobacteria/annotation/workspace.md
    author: agent:jarvis
  - id: service-hub
    resource: /semantic/entities/projects/company-dashboard.md
    author: agent:jarvis
  - id: writing-genres
    resource: /semantic/entities/projects/zhuanbao-writing-agent-team.md
    author: agent:jarvis
  - id: reid-project
    resource: /semantic/entities/projects/person-reid.md
    author: agent:jarvis
  - id: controlled-comparison-reference
    resource: https://www.itl.nist.gov/div898/handbook/pri/section3/pri332.htm
    author: organization:NIST
---

# 2026-W46 周复盘

回看日期标签为 **11月7—13日**，实际窗口为北京时间 **2026-11-06 23:30至2026-11-13 23:30，含开始、不含结束**，由 `report_common.latest_completed_week`、`week_window` 和 `period_window_for_id` 核对。11月14日上午准备，阅读范围为 **selected**。本页保存初步分析和接续位置，保持待聊；本轮尚无本人补充或收尾。

**Jarvis的判断：这一周，你在科研和AI协作里都把检查推进到了更具体的地方。** 科研从看模型总分，追到专家共同答错、路由错选和标签边界；协作从要求交付后讲通流程，进一步明确动手前就要知道准备做什么、怎么做。两条线的共同价值，是把下一步决定落在可查看的错例、实际改动和原始依据上。与此同时，几次深入检查由助手遗漏触发，返工责任需要由助手承担。以下解释仍须与本人的实际收获、投入和感受对照。

## 科研：结果让问题具体了，标签也成为检查对象

此前，本人已明确从实际问题出发找题；7日接续W45复盘时补充第二点倾向结构优化，8日又采纳了形成一页候选的目标。这周的分类实验提供了更具体的问题材料：旧medium版在固定专家和特征后，调整监督与课程，验证Macro-F1由75.59%到77.73%，暗光切片下降；新v2完整训练结束后，三场景并集测试Macro-F1为69.98%，验证选定的固定暗光专家为69.85%，精确差值约0.12个百分点。两组数字分别属于开发验证和最终测试，评测图及配方也不同。[旧版监督对照](/semantic/entities/projects/cyanobacteria/history/classification-morphology-first-round.md#已完成的低成本监督对照)、[v2统一评测](/semantic/entities/projects/cyanobacteria/history/classification-morphology-v2.md#本轮统一验证与最终测试2026-11-12)

**本周新增的判断依据，在于能够解释收益卡在哪里。** v2的1,152个测试错误中，804个是三专家共同答错，348个是存在正确专家但路由选错。再取两版完全相同的medium验证图，专家池的离线选择上限从89.32%降到83.89%，堆积类共同错误贡献了约82%的上限下降；定向回查发现，三张堆积原图在共同E0中已被判成片状，新专家微调后保留了这些错误。固定这批专家，路由可以利用的正确答案受到具体限制。共同初始化、学习率和增强同时改变，各项原因的贡献继续按后续对照解释。[同输入回归与错例](/episodic/2026/11/12/experiments/cyanobacteria/classification/morphology-v2-diagnosis.md#0-与首轮比较回归发生在哪一层)

ReID也出现了对比较条件的追问。本人要求按官方CLIP-ReID设置重跑，并继续运行Mamba强基线。官方教师的60轮学生套件中，完整教师组合蒸馏相对基线增加2.86个百分点mAP；另一套160轮强学生配置，截至10日10:08已记录的特征蒸馏为89.38%，无蒸馏为89.13%，单种子差值0.25个百分点。两套协议分别解释，160轮其余条件的最终结果尚未进入本次已读记录。[官方套件](/semantic/entities/projects/person-reid.md#官方-clip-reid-复现与双教师蒸馏2026-11-09)、[强基线快照](/semantic/entities/projects/person-reid.md#160-轮全局强基线与蒸馏2026-11-10-核查)

**Jarvis据这两段经历形成的判断是：评估组合方法时，应先查它增加了哪些可利用的正确判断。** 分类要看专家在哪些图上互补，蒸馏要看教师能提供什么学生尚未掌握的监督。这样更容易决定下一步查专家、教师、路由还是匹配方式。当前证据足以支持这一诊断顺序；具体新配方的价值仍由其完整对照决定。本人12日已明确先跑整套、有效果后再尝试消融，后续接续沿这项选择组织结果。[本人选择与配方](/semantic/entities/projects/cyanobacteria/history/classification-morphology-v2.md)

到了12日晚至13日，检查继续落到标签。本人指出部分标注疑似有误，提出反光、绳索和颗粒误标的可能；原图回查也发现混合形态、相邻画面异标签等候选。13日本人要求建立重标注网页，明确分类以后采用0无水华、1无明显水华、2轻度、3中度、4重度。助手完成工作台、历史保留与导出，人工已能逐图纠正。旧形态实验和新严重程度任务各自保留版本，旧模型分数继续按原标签解释。[失败场景与复核候选](/episodic/2026/11/12/experiments/cyanobacteria/classification/diagnostics/e0-failures.md#34-标注质量训练与验证都需要复核)、[13日标签决定](/semantic/entities/projects/cyanobacteria/data/labels-and-versions.md#当前分类标签)

**这段变化值得保留的地方，是你愿意沿实际错例重新检查任务和数据。** 专家共同答错、疑似错标、类别含义改变分别需要解释；重标注可以落实新的判断标准，其效果还要看固定版本上的一致性和后续模型表现。数据日期覆盖、少数类来源和训练配方同样有已记录的限制，后续诊断继续保留这些因素。

这里对应经典的受控实验问题：要解释某项改动的效果，需要跟踪或控制其他影响测量的条件。[NIST实验设计说明](https://www.itl.nist.gov/div898/handbook/pri/section3/pri332.htm)给出这一原则。本项目的具体应用是保留标签版本、数据划分和评测范围，在共同条件下比较模型；这也是现有[失败分析页](/episodic/2026/11/12/experiments/cyanobacteria/classification/diagnostics/e0-failures.md#34-标注质量训练与验证都需要复核)已经提出的做法，本轮沿用。

## AI协作：把理解和核对提前，同时减少助手造成的返工

回忆此前的协作方式，10月已经形成分派任务、等完成提醒、按重要性接手的安排；上周新增的明确要求是先讲通一个完整任务。这周，工作台要求每条入库前展示真实值和来源，Prompt要求在VS Code能看到的原目录保留实际差异，12日又明确“动手前我需要清楚你打算干什么 怎么干”。这些要求使本人可以更早检查方向、范围和准备改变的对象。[协作原文](/semantic/entities/you.md#与-ai-助手的协作方式)、[工作台实际值与逐条入库](/semantic/entities/projects/company-dashboard.md#2026-11-11-数据来源要求与目录清空)、[Prompt审阅入口](/semantic/entities/projects/datgs/writing-agent-prompts.md#写作-skill-清理与审阅入口)

**本周的返查既涉及执行遗漏，也涉及资料取舍的进一步明确。** 7日查明，已要求复用的DARPA生成流程在首版被简化为单次调用，随后按本人要求迁入修正；11日清理Write的Skill时，一度影响仍被Chat消费的资源，后来恢复并迁移。这两项需要助手提前核对既定要求和实际消费者。13日整理专报论文时，助手先自拟简化选用条件，本人进一步要求保留作者原文，资料据此重整；这明确了本次资料处理的取舍。[生成器引入历史](/semantic/entities/projects/datgs/knowledge-base-v2/wiki-generation-and-concurrency.md#生成器的引入历史与复用偏差2026-11-07)、[现用资源恢复](/semantic/entities/projects/datgs/writing-agent-prompts.md#写作-skill-清理与审阅入口)、[六体裁与原文要求](/semantic/entities/projects/zhuanbao-writing-agent-team.md#六体裁决定2026年11月13日)

**Jarvis的判断：减少这些返工，关键在助手先落实已有要求，并把需要本人判断的实际内容讲清。** 本人对研究方向、产品用途和原文取舍的决定有其独立价值；源码复用、消费者核对及修改范围属于助手的执行责任。动手前的说明应围绕准备改什么、怎样复用现有内容、会影响谁展开，具体值和实际差异随后承接检查。效果由下一次同类交付中仍需纠正哪些遗漏来观察。

说明本身的可理解性也得到了一次真实反馈：12日接续11日复盘时，本人先说“听不懂”；Jarvis用工作台真实值、逐条确认和Prompt实际差异解释后，本人才确认上述动手前的要求。后续应继续从具体经历说起。抽象概述即使压缩了篇幅，也可能让本人额外花力气还原含义。[原反馈与续聊](/episodic/2026/11/11/days/review.md#11月12日续聊概述需要用具体经历解释)

运行问题也把交付要求落到了真实结果：9日Langfuse处理已删除记录的物理回收，12日继续追到完整状态重复采集，并按本人要求补上归档失败时继续正常执行。12日的采集与降级修复已有合入记录，生产部署效果仍待后续观察。它们提醒助手，优化方案要同时交代实际收益、详情恢复和失败后处理。[回收记录](/semantic/entities/infrastructure/fayu-langfuse-performance.md#标记删除未释放的原因与当晚回收)、[采集及故障处理](/episodic/2026/11/12/days/review.md#langfuse从回收存量追到新增载荷和优化故障)

## 共同项目与日常：按本人说明理解投入的意义

ReID在本周有了明确的关系背景：10日本人说明这是dcf的项目，希望帮她快速启动，并表示会持续跟进全过程。Jarvis据此将本人的这段投入理解为，把已有科研工程和AI协作经验用于支持她的研究起步及后续推进。环境、基线和实验由助手执行，本人提出路线、推动核查并确定参与方式；双方具体分工与这段共同经历的实际感受仍未说明。[本人补充](/semantic/entities/projects/person-reid.md#项目归属与协助目标)

这周也保留了探索和生活方面的不同目标：8日本人明确AR希望从零DIY，并记录从最终目标施加约束、在AI产出后提供体验方法的灵感。Yard则明确独立运行的定位，并在13日补上面向电脑与Pad6的端口转发入口。这些分别有学习、产品和使用上的意义，当前材料没有各项投入与个人精力的可比记录。[DIY目标](/semantic/concepts/ideas/ar-spatial-workspace.md)、[本人三点灵感](/semantic/concepts/ideas/research-and-ai-development-ideas.md)、[Yard本周进展](/archive/records/semantic/entities/projects/agent-task-workbench.md)

8日补充的每天一起放松、最近追《魅影神捕》及“还可以”的观感，原语境仍是回看W45；7日成就感与疲惫“都有”也属于上一周期的回述。本周新的作息、放松效果和整体感受暂无直接陈述，后续交流按本人实际经历补充。[日常片段](/semantic/entities/life/daily-moments.md#2026-11-07-回看本周放松)

## 回看上周三项约定，并接上当前开题安排

| 已认可方向 | 本周进展及保留的缺口 | 负责人、接续时机与验证 |
| --- | --- | --- |
| 形成一页能与导师讨论的第二点候选，说明问题、数据和独立贡献 | 本周积累了模型诊断、重标注和论文方法材料；本次选定资料中尚未找到对应的一页候选交付。14日本人已进一步明确两条主线，见下段 | Jarvis负责组织材料，本人决定方向；下一次开题讨论按最新主线组织问题与贡献，检查能否直接用于导师沟通 |
| 交付先讲通完整任务 | 后端包含与调用示例得到过“感觉可以”的反馈；工作台仍有难读和范围扩大反馈，Prompt及原文整理仍需纠偏；12日新增明确的动手前说明要求 | Jarvis在下一次相关执行前讲清计划与做法，交付时沿实际任务说明结果；回看本人能否判断方向、仍需补问或纠正什么 |
| 标注改进按逐图操作、等待与返工合计用时评价 | 整组转T、审核工具、回看续标及分类重标注陆续可用；13日旧分割轮次已有1,200张采纳的记录。尚无同口径逐图用时或一致性比较 | Jarvis在下一次自然使用反馈或流程评价时沿原口径回看，区分操作能力、人工质量与实际耗时 |

原认可和分工见[W45约定](/episodic/weeks/2026/2026-W45/review.md#已认可做法及本次回看)、[完整任务示例反馈](/semantic/concepts/ideas/ai-backend-design-explanation.md)及[标注操作记录](/semantic/entities/projects/cyanobacteria/annotation/workspace.md)。旧分割轮次的采纳状态保留其原标签含义；14日新五级分割采用独立轮次，完成情况另行记录。

**窗后信息，按14日接续：** 今晨本人已将论文范围明确为“MAE（覆盖分类与分割）”和“二值数据集再层次化”，预计11月21日前写开题报告，总题目尚未确定；开题围绕拟解决的问题与研究内容组织，分级实践过程留到毕业论文展开。这更新了当前讨论的起点。本周候选页的交付缺口照实保留，后续按两条已明确的主线继续梳理。14日补充的三级实践口径与五级建议，以及新五级分割上线，均属于窗后进展。[当前学业规划](/semantic/entities/projects/hhu-masters-research-planning.md#当前阶段)、[分级依据与新轮次](/semantic/entities/projects/cyanobacteria/annotation/workspace.md)

**本轮建议保留三项做法：** 由具体错例和可用监督决定模型诊断的下一步；助手动手前讲清实际计划并落实已有复用及修改范围；把已有研究材料收拢成能解释问题、数据与独立贡献的开题内容。前两项分别沿现有研究记录和12日明确的协作要求执行；第三项接续原候选页分工与14日新目标。新增解释属于Jarvis判断，本轮未新增本人采纳决定、实验或日程安排。

## 阅读范围与接续位置

准备位置为ThinkPad的 `/home/Shaokun.Tang/Projects/LifeKernel`、`main`，本次写入前HEAD为 `c826d5f1270091adf709842d5c5a0b290fe83c3f`。期末最近的已提交Wiki版本为 `41a8f3c1908f559ae1b1a8b86f5924ae61be16f5`（13日23:20）。提交历史仅定位页面，经历归属依据正文事件日期。学业规划另恢复期内版本 `c15c22b6`，与14日现行版本对照；现行标注工作台中的14日部分单独解释。

实际阅读为 **selected**：读取7—13日复盘与W45周复盘，恢复其事实、本人补充、改进和待验证判断；定点阅读分类统一评测、监督历史与v2诊断、E0失败分析、标注工作台、ReID官方及强基线记录、学业规划及历史版本、工作台目标与逐条入库、写作Prompt审阅及六体裁决定、Wiki生成复用记录、Langfuse回收与采集治理、Yard和灵感及生活页。回看复盘体验反馈，尤其是先分析、具体表达和减少无价值提问的要求。公开读取NIST实验设计说明作方法参照。

本轮未全量回查原始Codex、飞书活动或PR差异，未重新访问训练机或业务服务。ReID强基线后续结果、分类新标签冻结后的训练与质量、MBAUNet完整对照、六体裁实际成文、Langfuse修复部署后的效果，以及本周完整会议、工时和主观体验均未覆盖。原页的执行结果按其核验时间引用；没有材料的经历保留未知。

现有主题页已保存标签版本、实验比较条件、协作要求和当前学业方向，本次沿用这些权威入口，不另建方法页面。待聊材料保存在本页并纳入Git；周流程未使用旧封存报告链路，未补建日报或更改其他待聊日期。实例的飞书通知授权适用于每日准备，本次周准备在当前会话回执。

**接续位置：** 后续先沿“本周从模型诊断走到任务与标签复核，14日明确两条开题主线”继续，重点理解这些经历怎样改变本人对研究问题和独立贡献的判断；已有技术事实和分级理由直接从原页恢复。若本人想先聊共同项目，则接续支持dcf研究全过程的实际经历与感受。本人补充继续写入本页，明确收尾后整理成完成记录。
