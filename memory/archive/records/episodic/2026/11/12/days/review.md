---
type: Note
title: 2026-11-12 复盘准备：分类低收益的原因与运行优化的边界
description: 回看分类v2与匹配对照、Langfuse采集治理和归档降级，接续写作用途纠正、逐条入库及此前改进
tags: [daily-review, personal-reflection]
status: draft
generated:
  by: agent:jarvis
  at: '2026-11-12T23:36:48+08:00'
sources:
  - id: preparation-conversation
    resource: conversation://codex/01a1d061-bce0-7ca3-8bee-d705bd43c154
    author: process:codex
  - id: previous-review
    resource: /episodic/2026/11/11/days/review.md
    author: agent:jarvis
  - id: earlier-review
    resource: /episodic/2026/11/10/days/review.md
    author: agent:jarvis
  - id: accepted-improvements
    resource: /episodic/2026/11/04/days/review.md
    author: agent:jarvis
  - id: weekly-continuation
    resource: /episodic/weeks/2026/2026-W45/review.md
    author: agent:jarvis
  - id: collaboration-preference
    resource: /semantic/entities/you.md
    author: agent:jarvis
  - id: current-classification
    resource: /semantic/entities/projects/cyanobacteria/history/classification-morphology-v2.md
    author: agent:jarvis
  - id: classification-diagnosis-snapshot
    resource: git://lifekernel/6a81fac4/wiki/research/cyanobacteria-classification-mae-v2-diagnosis/调研报告.md
    author: agent:jarvis
    title: 11月12日11:00已提交的专家覆盖与同输入回归诊断
  - id: classification-diagnosis-entry
    resource: /episodic/2026/11/12/experiments/cyanobacteria/classification/morphology-v2-diagnosis.md
    author: agent:jarvis
  - id: langfuse-operations
    resource: /semantic/entities/infrastructure/fayu-langfuse-performance.md
    author: agent:jarvis
  - id: langfuse-fixes-and-measurements
    resource: /episodic/2026/11/12/experiments/langfuse-storage/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md
    author: agent:jarvis
  - id: writing-state
    resource: /semantic/entities/projects/datgs/writing-agent-prompts.md
    author: agent:jarvis
  - id: writing-genres
    resource: /semantic/entities/projects/zhuanbao-writing-agent-team.md
    author: agent:jarvis
  - id: writing-guidance-research
    resource: /semantic/concepts/writing/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md
    author: agent:jarvis
  - id: service-hub
    resource: /semantic/entities/projects/company-dashboard.md
    author: agent:jarvis
  - id: cyanobacteria-overview
    resource: /semantic/entities/projects/cyanobacteria-water-bloom-vision.md
    author: agent:jarvis
  - id: patent-disclosure-update
    resource: /semantic/entities/projects/cyanobacteria/patent/20261112-%E4%BA%A4%E5%BA%95%E8%A6%81%E7%B4%A0%E4%B8%8E%E6%8E%88%E6%9D%83%E6%A1%88%E4%BE%8B.md
    author: agent:jarvis
  - id: experiment-design-reference
    resource: https://www.itl.nist.gov/div898/handbook/pri/section3/pri33.htm
    author: organization:NIST
    title: 按比较、筛选或优化目标选择实验设计
---

# 2026-11-12 复盘准备

回看窗口为北京时间 **2026-11-11 23:30至2026-11-12 23:30，含开始、不含结束**，由`daily_review.py plan`确定。实际阅读范围为 **selected**。本页为待聊草稿，继续用同一页接收本人补充；本轮未收到本日收尾或新增采纳决定。下文的实验、实现及交付状态来自项目Wiki中的助手执行记录，本轮没有重新访问训练机或业务服务。

**Jarvis的初步判断：今天值得理解的一步，是分类训练跑完后，下一步改哪里已经有了具体依据。** 昨天还在等待完整v2产物；今天既看到了很小的最终收益，也把错误分成了专家共同答错和路由选错。Langfuse的经历则提醒助手，优化存储时要同时解释对正常执行和故障处理的影响。本人怎样理解这两段经历，仍留待交流。

## 分类：完整结果把下一步问题落到了专家覆盖

**发生了什么。** 08:38，seed42 v2完成专家、路由、冻结和一次最终测试。三场景并集测试Macro-F1为69.98%，验证时选定的固定暗光专家为69.85%，精确差值约0.12个百分点。测试中路由救回137张，又错选136张该专家原本答对的图，净多答对1张。此前77.73%属于旧medium验证；回归诊断另取两版完全相同的medium验证图比较，旧版路由77.73%、v2为77.36%。各自的评测范围继续保留。[统一评测](/semantic/entities/projects/cyanobacteria/history/classification-morphology-v2.md#本轮统一验证与最终测试2026-11-12)、[诊断入口](/episodic/2026/11/12/experiments/cyanobacteria/classification/morphology-v2-diagnosis.md)

**错误分布改变了优先判断。** 1,152个测试错误中，804个是三位专家共同答错，348个是有正确专家但路由选错。固定该专家池，Macro-F1的离线选择上限为77.62%；这804张图需要专家先产生正确答案，路由才有机会选到。同输入medium对照中，专家池上限从89.32%降到83.89%，堆积类共同错误贡献了约82%的上限下降。针对三个共同误判来源的回查还看到，E0已有的“堆积判成片状”在三位专家微调后继续保留。以上采用11:00已提交的诊断版本`6a81fac4`，小样本E0回查按其具体错例理解。

**Jarvis的解释：当前更该追问专家能否识别这些形态、跨日期是否仍有效。** 堆积类专家训练只有43个原图来源，验证只有7个；场景变换增加了外观变化，独立形态和日期覆盖仍取决于原图。共同初始化、学习率、增强和训练场景同时变化，现有材料还需继续区分各项作用。下一轮有价值的观察，是新专家是否覆盖了此前共同答错的片状／堆积来源，以及路由是否能利用新增的互补性。

**当天的对照提供了两项具体收获。** 固定专家、原分类头、相同缓存和初始化后，TCP系数0.1与0的三场景验证F1分别为76.79%和76.80%；单seed这次改动的差异接近零。冻结特征重训反光分类头时，cRT为76.72%、Balanced Softmax为75.43%，原头为77.89%，本轮保留原头。外观增强和MDCS仍在形成完整结果；本次读取到的15:56记录分别完成3轮和1轮。[TCP对照](/semantic/entities/projects/cyanobacteria/history/classification-morphology-v2.md#原分类头移除tcp监督2026-11-12)、[分类头及外观方法对照](/semantic/entities/projects/cyanobacteria/history/classification-morphology-v2.md#方法对照2026-11-12)

本人随后明确“先跑个全套的，以后有效果再尝试消融吧”，并在关注过拟合后要求加强增强和正则化。23:13记录显示，新SigLIP2图文正则化E0已早停，原图验证最佳81.51%，低于此前图文E0的83.92%；暗光完成首轮、弱对比首轮中，反光和路由排队。新配方的完整系统结果仍在后续阶段，当前队列未打开最终测试。[本人选择与当前队列](/semantic/entities/projects/cyanobacteria/history/classification-morphology-v2.md#siglip2增强与正则化完整方案2026-11-12)

**接续判断。** 本人已选择先形成整套方案结果，Jarvis沿此范围观察；单项贡献在后续对应对照中解释。作为方法查证，NIST也按比较、筛选和优化目标区分实验设计，本次TCP匹配对照与新整套方案回答的问题各有范围。[NIST实验设计说明](https://www.itl.nist.gov/div898/handbook/pri/section3/pri33.htm) 这些诊断可以为一页研究候选提供具体问题；当前还缺独立贡献的明确表述，尚未据此形成第二工作点定案。

## Langfuse：从回收存量，追到新增载荷和优化故障

**与此前相比。** 9—10日解决的是保留期、逻辑删除与物理回收；12日针对生产告警继续读实际观测，查明中间件、根节点和模型包装节点反复带入完整状态，内部摘要又扩大载荷。助手按本人授权修复采集与摘要存储，再按本人要求量化。225条合成长历史中，develop完整OTLP导出由108.56 MB降到4.62 MB，南网由96.50 MB降到4.62 MB；短历史和压缩批次的比例不同。该结果对应配对合成流程，生产MinIO新增对象、ClickHouse压缩数据和整盘增速仍待部署后测量。[历史回收](/semantic/entities/infrastructure/fayu-langfuse-performance.md#开发机回收与定时任务衔接)、[二轮实现与量化条件](/episodic/2026/11/12/experiments/langfuse-storage/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md#二轮修复交付与量化)

**本人追问执行影响后，处理了一个具体故障。** 内部摘要超预算时，目录冲突或磁盘满会让归档异常中断Agent。本人指出这类归档故障应允许正常执行继续；补充修复保留完整原消息和摘要、记录WARNING，继续模型调用，正文压缩及取消处理维持各自语义。原采集修复PR1066／1065及补充PR1071／1072当天均已合入两条目标分支，记录明确本轮未部署。[故障机制、本人要求及合入记录](/episodic/2026/11/12/experiments/langfuse-storage/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md#补充修复内部摘要归档失败时继续执行)

**Jarvis的解释：这次把评价优化的条件补得更完整。** 导出字节、原详情能否恢复、正常回答在优化失败时能否继续，分别有了具体检查。故障语义由本人追问后才补齐，助手应在后续方案说明中主动交代这条执行路径，承担设计与核对责任。生产上线效果和长时间运行表现继续待证据；本日材料尚无本人对排障投入、收益或心力的评价。

## 产品与交付：具体用途继续约束助手的实现范围

**写作入口按本人用途修正。** 本人删除专报三个意图字段和旧`neican_brief`，明确当前无人使用写作模块、数据库不动；正文修订直接依据审读记录或用户反馈。随后更正四体裁描述，其中比较分析指向科研设计和项目申报。助手的资料调查发现，产品四个名称与外部渠道分类各有适用范围；现有比较分析Prompt仍偏比较与经验迁移，新描述和实际行为的对应尚需核对。产业研究、形势研判使用本人提供的同一描述，继续保留这项产品边界。[意图与修订](/semantic/entities/projects/datgs/writing-agent-prompts.md#专报意图精简与旧体裁移除2026-11-12)、[本人确认的描述](/semantic/entities/projects/zhuanbao-writing-agent-team.md#四体裁的产品描述)、[资料调查及现有材料](/semantic/concepts/writing/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md)

晚间本人授权提交并生成PR，此前供检查的修改进入后端1078、前端1423；22:18记录为审阅中、无冲突，未合并或部署，四条展示文案PR1073仍独立审阅。修订受控模型场景已有验证，完整真实业务成文和最终质量继续按其未验范围接续。[当日交付记录](/semantic/entities/projects/datgs/writing-agent-prompts.md#现有前后端改动的-pr-状态2026-11-12)

**工作台落实了逐条确认。** 14:05确认后写入“法雨开发机”，14:14确认后写入Fayu Service Hub项目，字段分别关联人工与API来源；代码仓库仍作为下一条候选，等待单独确认。相较昨天先建信源，今天开始用这些信源支撑实际设备和项目。Jarvis据此维持“确认对象更具体”的判断，真实核对负担还需本人使用反馈。[入库记录](/semantic/entities/projects/company-dashboard.md#2026-11-11-数据来源要求与目录清空)

**专利材料补到了真实操作链。** 当日记录记载，V0.6补入两等级规则、已采纳任务参考图、候选284工具请求和返回，并给出三级、多T和编码投影扩展设计。三级体系及参考图仍待发明人确认；本文沿原记录保留实现、设计和待确认范围，未新增授权前景判断。[交底材料与状态](/semantic/entities/projects/cyanobacteria/patent/20261112-%E4%BA%A4%E5%BA%95%E8%A6%81%E7%B4%A0%E4%B8%8E%E6%8E%88%E6%9D%83%E6%A1%88%E4%BE%8B.md)

## 已认可改进的后续

| 此前本人认可的方向 | 本日证据与接续办法 |
| --- | --- |
| 交付先讲通一个完整任务；12日又明确动手前先讲清计划和做法 | 工作台继续逐条呈现具体值与来源；Langfuse补充故障路径说明。Jarvis在下一次相关说明中落实输入、动作、结果及失败后处理，结合本人能否直接判断方向、是否仍需追问回看。[原认可](/episodic/2026/11/04/days/review.md#已认可的改进与后续验证)、[12日确认](/episodic/2026/11/11/days/review.md#11月12日续聊概述需要用具体经历解释) |
| 标注改进按每张图实际用时评价，包含操作、等待和返工 | 本轮读到专利交底材料补充，尚无可比逐图用时；Jarvis在下次自然使用或反馈时沿原口径检查。 |
| 下一周形成一页蓝藻第二工作点候选 | 本日诊断提供了堆积共同错误、来源与日期覆盖等具体材料；本轮未取得一页候选成稿。Jarvis在后续选题讨论中连接研究问题、可用数据和独立贡献，由本人决定方向；相关周复盘继续核对。[W45约定](/episodic/weeks/2026/2026-W45/review.md#已认可做法及本次回看) |

**Jarvis建议保留两项做法：** 科研结果同时保留模型版本、相同评测范围和对应错误分布，依据完整结果选择下一步；助手说明运行优化时，把收益、详情恢复和失败后处理一起讲清。这两项仍为建议，本轮未新增本人采纳决定。

**接续位置：** 回来后优先接11日尚未聊完的分类路线认识，结合本日专家共同错误与实际收益，了解本人是否调整了对“按场景训练专家、再选择一个”的看法。已有材料足以恢复事实，交流聚焦本人的认识变化；再按本人选择转入Langfuse投入或写作产品取舍。11日原页及本页各自保留日期，不因今天准备而代为结束前次复盘。本日尚缺本人新增的感受、精力、生活和关系经历陈述，既有W45的心力反馈按原时期理解。

## 实际阅读范围与Wiki整理

本轮在ThinkPad的`/home/Shaokun.Tang/Projects/LifeKernel`、`main`准备。浏览全库852篇Markdown的目录分布、篇幅和近期修改线索；用本窗口Wiki提交路径定位候选，事件日期回到正文。复盘正文重点读取11日全页、10日准备及4日已认可改进，W45的改进约定与选题交流；项目材料读取分类推进页190—353行的本日方案、对照与评测，以及诊断提交`6a81fac4`的同输入回归、覆盖上限、错误和训练信号段。分类运行采用23:13快照，A100方法试验采用15:56快照，本轮未核实其后状态。

另读Langfuse运维页的12日调查和10日回收段，以及当日排查报告的结论、两轮量化、交付及归档失败降级；写作页本日PR、修订与意图段，四体裁产品描述和原验证边界，专报调研的分类、方法映射及现有材料段；工作台目标、新版部署、12日入库，蓝藻总览的专利与当前规划及V0.6交底要素。NIST公开说明仅用于方法查证。

`writing-agent-prompts.md`在任务开始前已有未提交修改，本轮只读并保留。分类诊断页当时有23:30之后的修改，判断采用上述已提交版本；不将窗后新增内容倒写成本日证据。没有全量回查Codex、飞书活动、PR差异或远端运行状态，未增加材料来源或实验安排。现有Wiki已能支持上述初步分析；生产效果、最新完整训练产物、写作入口和Prompt的实际对应，以及本人对这些经历的认识和感受分别保留为具体缺口。

**本日Wiki整理：** 更新[蓝藻总览](/semantic/entities/projects/cyanobacteria/history/project-context-202608-202611.md#当前规划任务)，将停在11日队列启动的当前状态改为已完成v2评测、现行SigLIP2正则化专家训练，并链接权威推进页；更新[Langfuse运维入口](/semantic/entities/infrastructure/fayu-langfuse-performance.md#2026-11-12-南网培训磁盘告警与采集粒度排查)，接入当天已合入的采集及归档降级修复，区分合入、部署与生产测量。详细结果仍由原主题页维护。全库长篇候选中，协议字段手册和历史材料保留其独立阅读用途；当前方案与带日期实验记录继续沿既有目录，本轮未发现必须新增目录的独立主题。其他任务未完成修改保持原样，导航、OKF与检索按Using Wiki同步。

日待聊状态、文档指针和本人通知回执由既有S3日状态保存。本轮准备后结束，等待本人择时交流，明确收尾后再整理完成记录。
