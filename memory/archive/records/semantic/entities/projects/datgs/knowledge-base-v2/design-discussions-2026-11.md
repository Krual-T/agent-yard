---
type: Note
title: DATGS 知识库 v2：11月设计讨论与判断依据
description: 保留11月设计与流程反馈，接续29日两种构建样例的跨资料关联问题、本人试验认识及已确认的下周对照计划
tags: [datgs, knowledge-base, wiki-curation]
status: draft
generated:
  by: agent:jarvis
  at: 2026-11-06T23:40:21+08:00
sources:
  - id: construction-comparison-20261129
    resource: https://applink.feishu.cn/client/chat/open?openChatId=oc_3743f6aa8c6fe6bc563fec5dc2a5a850
    title: 11月29日17:42—18:42汤少坤与陈泽的构建样例讨论，正文保留消息ID
  - resource: /archive/records/semantic/entities/projects/fayu/weekly-2026-11-23.md
    title: 本人确认并授权写入的下周质量、成本与格式核查计划
  - id: original-knowledge-v2-record
    resource: git://lifekernel/aaf5d82758f4107231015e9a6c40104963a0b322/wiki/projects/datgs/knowledge-base-v2.md
    author: project:lifekernel
  - id: continuous-process-explanation-feedback
    resource: conversation://codex/01a1b1d5-c83f-7b62-accd-2cf9977bb5ed
    author: human:tang-shaokun
    title: 2026年11月7日要求连续展示整个流程并用同一示例解释逐步数据结构
---

# DATGS 知识库 v2：11月设计讨论与判断依据

本页按原日期保留11月设计与流程反馈，并接续29日的构建样例比较。各段“当前”“未实施”“待讨论”表达当时状态；现行能力和限制从[知识库 v2 入口](/semantic/entities/projects/datgs/knowledge-base-v2.md)恢复。本人认识与助手建议继续分别归因。

## 构建样例与跨资料关联（2026-11-29）

17:42—18:02，本人与陈泽对照Agent和MapReduce（分段抽取再汇总）的构建样例。本人17:46指出“两个方法都没有关联”，18:02明确是三个文件之间没有关联，并在17:47提出让Agent读取全局Wiki的设想。这里保存本人对样例的反馈；本次复盘读取文字消息，未下载四张样例截图或重新核验生成产物。定位消息分别为`om_x100b7f8b061930a0c3cbbd2ef39e0c2`、`om_x100b7f8bcc3910acc1ee6dfff5db4ab`、`om_x100b7f8b071e10a8df2d01f00f395b6`。[私聊入口](https://applink.feishu.cn/client/chat/open?openChatId=oc_3743f6aa8c6fe6bc563fec5dc2a5a850)

陈泽将当前MapReduce样例的问题解释为分段独立抽取、内容琐碎、缺少全局理解，并表示缓存未命中使成本较高；这些继续按他的观察与解释归因，未升级为对所有MapReduce方案的结论。18:16，本人回应“算是有经验了 不都试试看不出来哪个方法适合我们”（`om_x100b7f8bf634e0a0ce48711f0319ae1`），并提出以后可能加入子智能体抽取以应对更大规模、逐步调整稳定性（`om_x100b7f8bf98d7ca4b4cc79f15a9394d`）。陈泽随后提出按空间排队抽取、并行需处理版本控制；本次讨论未确定并行实现，也未确定用某方案替换现行构建链。

当晚本人确认公司周报提纲并授权写入。已确认的下周顺序为：用同组社科长文比较构建质量与成本；根据结果明确首版抽取规则和摘要分工；核对测试环境并回归多格式入库、失败续跑，补CSV／Excel样例。对照关注跨文献关联、尾章关键论断与证据追溯，具体计划以[已确认周报](/archive/records/semantic/entities/projects/fayu/weekly-2026-11-23.md)为准；实际实施和效果待后续记录。

## 本人已明确的意向

2026-11-02，汤少坤准备开发 DATGS 的知识库模块，与现有知识库区分，暂称 v2。计划引入 DARPA 那边的代码，并加入独特设计；本轮提出的讨论点包括“知识库有哪些类型的库”和“怎么应用本体论在 Wiki 中”。具体产品范围、库类型和本体模型尚未确认。[本人说明](conversation://codex/01a19c45-7ec3-7ad0-b9c8-23598e4826ec)

同日 21:02 本轮收到补充：知识库服务整个空间，也就是一个研究方向的“空间资料”；方向下有多个项目，每个项目都可以共享这些资料。本人目前不知道用户会上传什么内容。空间归属与跨项目共享已确认，上传内容和具体本体仍待实际材料与产品设计确定。[本人补充](conversation://codex/01a19c45-7ec3-7ad0-b9c8-23598e4826ec)

同日继续讨论时，本人表示尚未想清楚 AI4SS 空间资料与加工后知识素材各自的构成，需要先形成清晰规划。[本轮说明](conversation://codex/01a19c54-b967-7403-8e47-6bcd0d781d58)

2026-11-03，本人对上一轮知识库、Wiki、本体与 metadata 的分工，以及一个空间默认一个共享知识库的建议表示“感觉没问题”；同时明确业务关系尚未完全理清，希望优先准备数据库基础，询问能否直接复用 DARPA 的代码。本人记得 DARPA 有 Celery 实现，明确要求采用 Celery，与 DATGS 现有队列保持一致。该回应表示原则上认可组织方向，具体业务类型、字段和操作流程仍需确定；源码取用范围由本轮调查核实。[本人反馈](conversation://codex/01a19c54-b967-7403-8e47-6bcd0d781d58)

同日，本人要求将设计写成飞书文档，逻辑清晰，并在写完后检查人类可读性，明确读者理解方案所需的信息。[本人要求](conversation://codex/01a19c54-b967-7403-8e47-6bcd0d781d58)

随后本人指出设计尚未讲清 Wiki 由谁 CRUD、有哪些操作入口、怎样生成，以及一个空间的知识库是否包含 Wiki、文档和量化数据；并明确“打算弃用现有的知识库和量化库”。因此 v2 的目标覆盖现有 ALGORAG 知识库与 QT 量化库两者的职责，不能将继续依赖 QT 作为默认方案。本人记得 DARPA 参考 WeKnora，要求进一步核对库类型。[本人纠正](conversation://codex/01a19c54-b967-7403-8e47-6bcd0d781d58)

同日继续明确知识组织模型：从来源看，知识来自用户上传的文件与对话产生的知识，两条路径都产生 Wiki 页面；从本人所称的“物理类型”看，分文本、数据与 Wiki。本文将后一维度称为“内容形态”，以区分文件存储格式和内容使用方式。[本人定义](conversation://codex/01a19c54-b967-7403-8e47-6bcd0d781d58)

## 当前知识组织模型（2026-11-04）

一空间一个共享库的方向继续沿用。11月4日本人进一步明确下表中的四条流程，并询问底层应将文档、数据、Wiki并列建模，还是参考WeKnora将数据文件统一作为文档资料。管理模型尚在讨论，本文区分本人已明确的流程与Jarvis的建议。[本人说明](conversation://codex/01a1a432-a0c8-7d21-83cb-1cd77ffbccc0)

| 用户行为 | 归属或入口 | Wiki与知识网络 |
| --- | --- | --- |
| 上传文件 | 空间资料 | 根据上传内容更新Wiki |
| 收藏Sandbox产出 | 知识素材 | 本人尚未明确收藏是否自动更新Wiki |
| 与Agent对话 | 项目会话 | 由Agent维护Wiki |
| 浏览知识网络 | 知识网络 | 展示Wiki |

11月3日飞书[知识按来源和内容形态组织](https://lawftech.feishu.cn/docx/Rtxide0AOoK11SxAfd0crnKhn7f#doxcn5pGotEKCaohkRUhWCNHSUd)曾按上传／对话来源和文本／数据／Wiki形态重写，并通过当时的独立产品语义审阅；本轮的新流程和以下管理模型建议尚未同步该文档。量化与对话来源的存储、接口支持仍待详细设计。

**知识素材范围与收藏设想（2026-11-04，本人说明）：** 本人对“完整成果、提炼条目、两者都有”的问题选择“两者都有”，确认知识素材同时包含整篇综述、研究方案、分析表格等完整阶段成果，以及可独立选用的观点、证据、方法条目；并提出后续增加收藏功能，将某个Sandbox中选定的产出收藏到知识素材。收藏当前属于后续功能设想，本轮未要求实施。收藏后的项目／空间使用范围、与原文件的版本关系及条目提炼时机仍待讨论。完整成果与提炼条目表达复用粒度。[本人反馈](conversation://codex/01a1a432-a0c8-7d21-83cb-1cd77ffbccc0)

**当前管理模型方向：** 统一管理资料记录，PDF、Word、Markdown、CSV、Excel等文件共用身份、空间归属、来源和生命周期；Wiki使用独立页面与链接模型。空间资料和知识素材提供按上传、收藏行为组织的产品入口。数据保留原格式，说明和预览进入检索；Agent 在 Sandbox 中读取原件，选择工作表并执行清洗、计算及绘图。取消上传时强制转换 Parquet，不建立独立数据表模型。具体字段、访问和来源契约见下方当前技术设计；各内部实现选择仍属于设计建议。

**Wiki与知识网络建议（Jarvis，待本人确认）：** 上传解析后更新Wiki；收藏内容复用同一资料处理与Wiki更新流程；对话Agent根据研究进展维护概念、方法与结论页。知识网络以Wiki页面为节点、页面链接为边，点击节点可读正文及来源。收藏后自动更新Wiki、具体维护触发时机及关系类型尚属建议。

**引用与保存建议：** 每项内容保留空间归属、形态、创建方式和来源引用。页面可同时引用多份文件、多段对话及分析产物；各视图引用同一内容身份，原件继续保留。对话来源需定位项目、会话、消息与产物，全文对话仍作为上下文维护。当前采用显式保存或委托 Agent 保存的入口；“对话会产生 Wiki”尚未约定全自动提取的时机。Wiki 手工创建无文件或对话依据时记录为人工编写，保留作者，不伪造引用。上述属于设计建议，相关持久化与权限接口尚待细化。

### 续谈断点与会议场景（2026-11-04）

11月3日最后一轮，本人希望用苏格拉底式提问继续澄清目标；面对具体痛点的问题，回答“我也不知道社科有哪些痛点”，随后提醒“之前几场会议应该有讨论过几个场景”。上轮已取得会议逐字稿，但尚未整理完便中断。本轮恢复对话并复读相关片段，继续每轮只讨论一个会改变设计的问题。[上轮会话](conversation://codex/01a19c54-b967-7403-8e47-6bcd0d781d58)、[本轮续谈](conversation://codex/01a1a432-a0c8-7d21-83cb-1cd77ffbccc0)

| 产品会议中的场景 | 已讨论的使用动作 | 可用于澄清的问题 |
| --- | --- | --- |
| [9月9日文献综述](https://lawftech.feishu.cn/minutes/obcnxek55yf278zqabe1w198)，00:00:04—00:01:34、00:06:53—00:07:15 | 查文献及观点，调整所选文献，再生成和选择综述版本 | 怎样让整理后的认识保持与原文、采用版本的联系 |
| [9月30日研究报告](https://lawftech.feishu.cn/minutes/obcncsq3yjpxq7eui5694165)，00:48:45—00:53:25 | 用多段对话协作写一万字报告，将前序对话成果汇入撰写 | 后续工作需要整份成果、可独立引用的条目，还是两者 |
| [10月26日空间共享](https://lawftech.feishu.cn/docx/RBGpdgBPeob8KVxrdd0c9YMKnBe)，00:42:43—00:43:13 | 空间组织共享资料，项目对话中的知识回馈空间 | 哪些研究产物进入空间，以什么动作保存及供其他项目使用 |

这些是会议中的产品场景与方向，具体回流规则、条目粒度与自动生成时机仍待讨论。10月26日的核查依据及边界统一见[产品逻辑核查](/semantic/entities/projects/datgs/ai4ss/2026-10-27-product-logic/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md#会议带来的关键解释)。本轮先用跨对话写报告的场景讨论知识素材的复用粒度；[提问前判断](/archive/records/semantic/entities/projects/lifekernel-pre-question-judgments.md#2026-11-04--ai4ss-知识素材的复用粒度)保存当前建议及改判条件。

## 当前数据库设计与对照（2026-11-04）

本人本轮要求完整比较 DARPA 与 WeKnora 的对应数据库表，逐字段解释用途、逐表解释读写过程，并明确“不需要 MVP”。本轮交付见[数据库设计与完整字段手册](/semantic/entities/projects/datgs/ai4ss/2026-11-04-knowledge-schema/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md)，原始结构分别保存在 [DARPA 字段手册](/semantic/entities/projects/datgs/ai4ss/2026-11-04-knowledge-schema/darpa%E5%AD%97%E6%AE%B5%E6%89%8B%E5%86%8C.md)和 [WeKnora 字段手册](/semantic/concepts/knowledge-systems/weknora-fields.md)。

本轮源码基线为 DARPA `2c2317f8`、WeKnora `e3fb2335`、DATGS `72e42226`。总设计已按后续讨论改为适配 DARPA 的 14 张基础表，移除新增 `knowledge_data_tables` 及强制 Parquet 转换。数据原件、说明和分析产物沿用资料与资源身份；Agent 经空间授权取得文件，在 Sandbox 中分析，执行记录保存输入、代码和结果。旧 QT 的原件、已有派生文件、字段解释与转换说明按真实来源迁入。收藏保存项目、会话或 Sandbox 来源，Wiki 修订补齐来源历史。具体字段、约束与业务流程以该设计文档为权威，不在此重复。

14 表版本替代首版“14 张基础表加 1 张数据表”的建议。原始两份字段手册继续表达上游源码事实；总设计同时调整表清单、执行来源、文件接入、业务流程、关系图、迁移与验收要求。用户提出按普通文本存储的简化方向，当前技术定义采用保留原文件格式：CSV 保存 CSV，Excel 保存完整工作簿，文本说明服务检索；模型通过运行程序完成统计。计算中可选的格式转换由具体分析任务决定。

**专项解析的优先级与依据（2026-11-05，本人复盘补充）：** 本人想起 Parquet 来自此前的量化库，认为针对 CSV、XLSX 等数据文件的专门解析流程可以等以后有需求再开发。本人此前多次修复用户的 XLSX，回顾自己接触的这类文件时表示大多有缺陷或问题；这是本人处理过的文件经验。本人认为可由 Agent 自动修复，早前也曾计划这样做，但该方案尚未上线。综合现有经验、Agent 可承担的处理工作和开发优先级，专项流程当前优先级不高，无需一开始全部开发完成。[本人补充](conversation://codex/01a1aad2-8653-7e33-8dfa-4926f70ead4a)

**可复用的判断方法（Jarvis，待后续检验）：** 先核对某项机制对应的当前需求及其历史来源，再结合已有替代能力决定专门开发的时机。设计中讲清能力、边界和来源，实施顺序按需求与替代方案安排；后续真实任务暴露出反复出现、值得固化的处理需求时，再评估专项流程。此方法由本次选择提炼，尚未作为本人已采纳的通用规则。

收藏保存副本、同空间可检索以及收藏自动更新 Wiki 属于本次建议，尚未由本人逐项确认。当前工作是设计与源码核查，未实施应用迁移、修改业务数据库或部署。11月3日飞书文档保留为此前基础设计，本轮完整数据库建议尚未同步到飞书。

同日按本人要求补充[用例分析](/semantic/entities/projects/datgs/ai4ss/2026-11-04-knowledge-schema/%E7%94%A8%E4%BE%8B%E5%88%86%E6%9E%90.md)及[HTML 用例图](/semantic/entities/projects/datgs/ai4ss/2026-11-04-knowledge-schema/%E7%94%A8%E4%BE%8B%E5%9B%BE.html)：六组29个目标用例，包括24个产品用例和5个运维支撑用例，每例均有独立图、主流程、异常、表的作用与验收对应，可导出 PlantUML。分析延续总设计的政策状态；主动删除 Wiki 页面后的历史恢复、链接及自动重建规则标为待补设计，未作为本人已定产品行为。

2026-11-05，本人要求逐例关联具体API、Service、Repository，并核对write-technical-design Skill的覆盖范围。补充[实现设计](/semantic/entities/projects/datgs/ai4ss/2026-11-04-knowledge-schema/%E5%AE%9E%E7%8E%B0%E8%AE%BE%E8%AE%A1.md)，29个用例在HTML中关联20组共享操作契约，包含模块归属、输入输出、原子数据操作与失败恢复；完成独立审阅和修订后局部复审，结论限本次设计及关联。DATGS基线仍为72e42226，应用未实施。UC22删页政策与收藏建议的状态保持独立，不因补充实现归属而视为已确定。[本人要求](conversation://codex/01a1a432-a0c8-7d21-83cb-1cd77ffbccc0)

同日，本人指出直接铺开实现说明文字过多，要求悬停用例功能查看接口、点击进入详细设计；随后要求从人类工程师阅读接口的需要出发，减少重复并保留有价值的信息。本人进一步选择在图中用数量与颜色区分单接口、多接口，保留悬停详情，并要求扩大必填与选填参数行的色差。独立用例默认展示功能图与结果，图内按节点去重标注关联数量，主目标汇总整例入口；接口详情按具体操作展示参数、成功保证、失败处理及执行事务，共同规则链接引用，未定字段明确标记。此要求适用于本次知识库设计材料。[本人反馈](conversation://codex/01a1a432-a0c8-7d21-83cb-1cd77ffbccc0)

随后本人要求让未参与设计的人快速看懂知识库整体，不必深入每个用例。HTML 首页改为[设计总览](/semantic/entities/projects/datgs/ai4ss/2026-11-04-knowledge-schema/%E7%94%A8%E4%BE%8B%E5%9B%BE.html#design)：首屏展示空间知识库、统一资料模型、Wiki 网络及项目 Agent/Sandbox 的读写关系，按需展开技术结构；原用例与接口在下一层，收藏副本、共享及自动更新 Wiki 等建议仍保留待确认状态。本人准备单独复制 HTML，要求删除无法随单文件打开的原文链接和多余说明，强调简洁；进一步选择把首页入口放在现有左侧目录，去掉重复的顶部切换。首页与用例页统一保留左侧导航，移除底部依据、文档及语法链接；设计内容与用例交互仍内嵌在 HTML。此要求限本次知识库设计材料。[本人要求](conversation://codex/01a1a432-a0c8-7d21-83cb-1cd77ffbccc0)

**交付理解的复盘反馈（2026-11-06）：** 在11月4日复盘的跨日续谈中，本人明确知识库这次交付最容易卡住的是“整个流程怎么串起来”；此前11月5日已说明与 Agent 协作时读懂交付最难。本次反馈定位到各部分如何共同完成任务的理解困难。[本人反馈](conversation://codex/01a1aad2-8653-7e33-8dfa-4926f70ead4a)

**交付方法（2026-11-06 本人认可方向，效果待验证）：** 先选一个实际研究任务，沿输入、处理、结果讲完一条路径，标明每一步由谁执行、产生什么、怎样进入下一步；再将字段、接口和关键设计依据关联到对应环节。以“上传 Excel 后请 Agent 分析”为例，可先串起原件保存、空间资料登记、Agent 按问题取用、Sandbox 计算、返回可追溯结果，再展开知识回流等关联流程。本人在复盘中对将接手后的工作纳入交付判断、设计交付先讲通流程的建议回应“没问题”，认可本次改进方向。下一次相关设计交付由 Jarvis 主动讲清该路径，观察本人是否仍需反复追问流程如何连接，并在后续相关复盘回看效果。[本人认可](conversation://codex/01a1aad2-8653-7e33-8dfa-4926f70ead4a)

**流程解释的后续反馈（2026-11-07）：** 本人看过上传至Wiki的交互说明后，仍觉得过程粗略，要求具体解释“怎么生成Wiki”，并记得DARPA开发时写过流程。首版主要展开任务调度和并发保护，生成内部只用一个阶段概括。本次需要继续展开模型输入、实际提示词、如何决定页面、候选输出、引用补全、同slug正文合成与双链提取，并找回DARPA既有流程作对照。[本人反馈](conversation://codex/01a1b1d5-c83f-7b62-accd-2cf9977bb5ed)

本轮已按当前源码补充[生成明细与DARPA对照](/semantic/entities/projects/datgs/knowledge-base-v2/wiki-generation-and-concurrency.md#模型怎样决定页面)。后续解释应让关键步骤能沿着具体输入、模型决策和输出接续阅读；本人对随后独立HTML的展示反馈见下文，交付方法的理解效果继续观察。

**对复用执行的纠正（2026-11-07）：** 本人随后直接追问“我们没有直接copy darpa的代码吗”，质疑将现成生成流程大幅简化并自行实现。这次反馈针对实施是否遵循复用要求。已查明DATGS首次提交就另写了单调用生成器；原设计的“迁入并适配”未在核心生成流程上落实。提交、指南等已核查材料没有留下该简化的取舍依据，具体事实和检索范围统一见[引入历史与复用偏差](/semantic/entities/projects/datgs/knowledge-base-v2/wiki-generation-and-concurrency.md#生成器的引入历史与复用偏差2026-11-07)。[本人纠正](conversation://codex/01a1b1d5-c83f-7b62-accd-2cf9977bb5ed)

Jarvis承认此前将“长文分层”列为待完善，遗漏说明源项目已有该能力、迁入时没有保留；实施与交付核对均应纠正。本人随后明确要求“修正，直接以DARPA现成生成器为基线迁入”。本轮已按该指令直接复制源生成器，完成DATGS必要适配与验证；实现、交付状态及验证依据统一见[迁入修正](/semantic/entities/projects/datgs/knowledge-base-v2/wiki-generation-and-concurrency.md#darpa生成器迁入修正2026-11-07)。[本人指令](conversation://codex/01a1b1d5-c83f-7b62-accd-2cf9977bb5ed)

**连续流程展示的反馈（2026-11-07）：** 本人要求导出独立HTML后，觉得页面太素，希望丰富视觉表达，并直接给出整个流程，阅读时无需逐步点击。此要求针对本轮DATGS Wiki机制讲解。连续版采用完整总览、五阶段生成明细、并发泳道与全部情景时序，关键内容默认展开；文件入口和离线验证见[连续流程HTML](/semantic/entities/projects/datgs/knowledge-base-v2/wiki-generation-and-concurrency.md#连续流程-html2026-11-07)。随后本人继续要求补充逐步数据示例，见下段。[本人反馈](conversation://codex/01a1b1d5-c83f-7b62-accd-2cf9977bb5ed)

**逐步数据交接的要求（2026-11-07）：** 本人要求解释每一步的数据流动，用一个示例说明上一步怎样转交下一步，以及数据结构是什么。HTML已用同一份三段Markdown演示文件贯穿19个交接节点，关联文件字节、资料与任务、解析与分块、索引、模型输入输出、正式出处、页面与历史以及编辑版本。每步展示承接来源、结构、字段含义、交接触发及失败停点；表行、HTTP报文、Python内存对象与NDJSON分别标明。字段按固定源码核对，演示ID及模型响应明确标为虚构；未运行上传、模型或业务写入。新版是否帮助本人读懂仍待反馈。[本人要求](conversation://codex/01a1b1d5-c83f-7b62-accd-2cf9977bb5ed)

### 此前的基础设计（2026-11-03）

完整设计见飞书：[DATGS 知识库 v2：数据与 Celery 基础设计](https://lawftech.feishu.cn/docx/Rtxide0AOoK11SxAfd0crnKhn7f)。文档从资料场景说明空间归属、知识库／Wiki／metadata／本体分工，再给出数据、处理流程、接口、失败恢复、代码迁入与验收要求。

首轮独立技术与阅读审阅通过，覆盖文档、Wiki 与 Celery 基础。本人随后明确同时替代量化库，并指出 Wiki 业务流程仍不清楚，首轮结论不再表述为整体替换方案完备。文档已按新范围修订，新增[统一知识库与 Wiki 维护章节](https://lawftech.feishu.cn/docx/Rtxide0AOoK11SxAfd0crnKhn7f#doxcn6w4usNH3ZKLUSBHIXkws4v)，经独立技术局部复核通过；量化详细设计与旧资料迁移仍待完成。尚未实施应用代码、迁移或部署，也未执行运行及故障测试。具体设计取舍尚未由本人逐项审定。

- 一个空间最多一个有效库，首次使用时按需初始化。建议统一管理文档、量化数据集与 Wiki，空间内项目共享。前端、Agent、量化处理和旧资料搬迁属于完整替换所需工作，首次建空库只完成基础服务初始化。
- 从 DARPA 当前通用代码及保留的 Celery 实现迁入 13 张实际使用的表，排除 `wiki_page_issues`；在 DATGS 编写自己的 Alembic revision。资料元信息、Wiki 与待办由 PostgreSQL 管理，文件由 OSS 保存，检索使用可重建的 Elasticsearch 索引。
- 适配包括空间唯一归属、字符串用户身份全链路、提交结果核对、正文可用性、Wiki 来源快照与人工内容保护，以及外部清理的可重试任务。自动 Wiki 开关只控制生成，人工页面与已有内容保持可读；重新分块后的失效引用明确提示，并保留有效原件入口。

11月3日设计记录了当时明确的知识来源与三种内容形态；11月4日本人重新讨论资料与数据的管理模型，当前建议见上文。主题分类、人工资料目录、自定义字段界面、具体保存动作和领域本体继续由产品确定。表格结构与计算资源、查询接口、分析结果引用、对话出处与入库契约及切换验收需要继续细化；v2新契约不以`qt_id`／`qt_file_id`作为领域身份。

### Wiki 维护与库类型的修订（2026-11-03）

本轮建议用户通过空间 Wiki 编辑器直接维护，或在项目对话中明确委托 Agent 整理、更新页面；开启自动 Wiki 后，Celery 根据资料处理事件生成导读与条目。三条入口共用空间权限、版本检查和修订服务。普通研究对话不自动写成共享 Wiki；人工或受托 Agent 维护的正文受后台更新保护。这是拟采用的产品流程。

保护复用 `last_edit_source`：仅 `pipeline` 页面接受自动更新，`user`、`agent`、`revert` 页面保留正文和原编辑来源，来源删除时撤销失效引用。DARPA Agent 新建页面当前经人工创建入口标为 `user`，v2 迁入需明确写为 `agent`，并对已有页面写入强制版本检查。旧 QT 中独立的表格规范化、Parquet 转换与 DuckDB 执行代码仅列为后续迁用候选，适配 v2 资料身份、权限和生命周期后再取用。

DARPA `main@2c2317f8` 的实际类型与能力：

| 维度 | 已核实行为 |
| --- | --- |
| 库类型 | `document` 为普通资料，`darpa` 为带项目和公告关联的专用交付包，`faq` 为标准问答；数据库枚举没有量化类型 |
| Wiki | 由库配置开关控制；专用 DARPA 交付导入当前要求关闭 Wiki |
| 量化数据 | CSV／Excel 转 Markdown 后进入分块与检索；在知识模块、Agent 工具与依赖检查范围内，未提供 typed 数据表、DuckDB 分析或 SQL 查询工具。`extract_config` 指向 tags／nodes／relations，启用时被校验拒绝 |
| 操作入口 | Wiki REST 服务当前要求超级管理员；工具已注册但既有 Assistant 白名单未开放；前端尚无 Wiki 页面阅读与 CRUD 界面。迁入须改接空间权限、Agent 工具与编辑器 |
| 自动生成 | 当前文档有效文本分块 → 提取实体／概念 → 生成导读和条目 → 按同库完全相同 slug 聚合各来源贡献。已有 Wiki 不进入生成 Prompt；ingest 与 finalize 使用同一生成器和同类文本输入，finalize 不消费后生成的摘要分块 |

依据为 DARPA 的 `core/domain.py`、`management/schemas.py`、`ingestion/repository.py`、`documents/parsing/providers/spreadsheet_reader.py`、`wiki/wiki_router.py`、`wiki/generation/` 和 Agent 工具定义。跨资料的比较、矛盾分析与量化解释需通过显式研究任务查阅资料、实际计算并保存综合页面。以上为源码读取结果，未执行模型或导入任务。

## 源码复用依据

以下为 2026-11-02 的只读源码快照。本轮未移植代码或验证迁移兼容性。

- DATGS 后端：`fayu-dev-tsk:/home/tsk/projects/datgs/datgs-backend`，当前检出 `develop@eb309254`。`app/modules/knowledge/kb_api.py` 的创建接口通过 `sync_kb_to_algorag` 调用 ALGORAG；`rag/rag_sdk.py` 通过现有 RAG client 执行知识库业务操作。
- DARPA 后端：`fayu-dev-tsk:/home/tsk/projects/darpa_fullstack/darpa_backend`，当前检出 `main@2c2317f8`。`app/modules/knowledge/management/schemas.py` 的 `KnowledgeBaseCreate` 与 `KnowledgeBaseView` 接受 `document / darpa / faq`，配置包含 `wiki_enabled`。
- DARPA `wiki/wiki_models.py` 已有归属于知识库的 Wiki 目录和页面；页面包含类型、别名、原始文档与分段引用、入链与出链、metadata。`wiki/wiki_schemas.py` 已有页面创建与更新、版本检查和修订查看的数据结构。
- 这些代码可作为材料管理和 Wiki 编辑的复用候选；DATGS 迁入时的接口、鉴权、队列、存储与领域模型适配仍需专项检查。现有通用 metadata 与链接字段本身没有确定 v2 的领域语义。

### 数据库与 Celery 复用核查（2026-11-03）

本轮通过两个独立的只读源码调查分别核查两端。DARPA 工作区为 `main@2c2317f8`，与本地缓存的 `origin/main` 一致；DATGS 工作区为 `develop@eb3092542e4d`，缓存的 `origin/develop@328dbcaf7b19` 多 15 次提交，知识库、数据库、迁移、Celery、存储与 AI4SS 接点在这两个 DATGS 提交之间无变化。两端工作区均干净。本轮未抓取远端、迁入应用代码、连接业务数据库或运行测试。

**取用建议：** 从当前 DARPA 提交复用通用模型、仓储、知识处理服务和保留的 Celery 实现，接入 DATGS 已有基础设施。DARPA 当前 `app/core/celery/dispatch.py` 的 `CeleryTaskDispatcher` 实现现行任务接口；`app/modules/knowledge/tasks/celery_tasks.py` 仍注册文档、Wiki、FAQ、索引和维护任务，调用参数与当前服务吻合。默认 API 组装和导入流程已选择 Taskiq，迁入时显式使用 DATGS 的 Celery 入口。历史 `084c2b93` 是 Taskiq 生产接管提交 `95e992c9` 的直接父提交，可参考其完整 Celery 组装；`49b6f270` 是独立 Celery 文档执行功能的明确提交。

| 结构 | DARPA 当前表与源码 |
| --- | --- |
| 知识库、文档、分块与处理记录 | `knowledge_bases`、`knowledges`、`chunks`、`chunk_revisions`、`knowledge_processing_spans`，见 `app/modules/knowledge/persistence/models.py` |
| 资源、绑定、审计与任务恢复 | `resources`、`audit_logs`、`resource_bindings`、`task_pending_ops`、`task_dead_letters`，见 `persistence/models.py` 和 `persistence/platform_models.py` |
| Wiki 内容与修订 | `wiki_folders`、`wiki_pages`、`wiki_page_revisions`、`wiki_page_issues`，见 `wiki/wiki_models.py` 和 `wiki/issues/wiki_issue_models.py` |

上述 14 个表名在 DATGS 当前源码模型中均无同名表。上述四份 ORM 文件与 `49b6f270` 相比没有变化；当前服务包含后续的续跑去重、转换进程清理、取消状态保留，以及文档执行超时和 FAQ 重放改进。来源信息保存在文档的 `source/channel/metadata`、资源绑定及 Wiki 的 `source_refs/chunk_refs`。文档队列仓储通过 PostgreSQL 事务锁、领取令牌、心跳和重新领取管理任务状态。

DATGS 接入需要处理以下已核实边界：

- **数据库与身份：** 复用 DATGS `app/core/db/base.py` 的 `Base`、`DatabaseResources` 及 `with_async_session`，按写入语义选用现有无重试入口；新模型通过 `app/models.py` 注册。研究空间 `research_domain.id` 是 PostgreSQL UUID，空间外键需保持同一类型。DARPA 库模型尚无空间字段，库名当前全局有效唯一，`creator_user_id` 指向 DARPA 的 `user_account.id`；DATGS 的用户表为 `user`，主键类型为 `String(36)`，迁入时将用户外键及引用列改接这份定义，并增加空间归属与相应唯一范围。
- **Celery 与存储：** DATGS 已有 `celery_app.async_task`、每进程 asyncio Runner、数据库与 OSS 生命周期。知识任务接入其注册与调度入口，原件访问适配现有 `ObjectStorage`。DARPA 的完整 Celery 初始化还会组装其 Agent、附件和 Sandbox，需要选取知识库实际依赖的资源。
- **已有知识库：** DATGS 的旧 KB/Doc 操作主要经 `/algorag` 转发，本地 `chunk` 表与 DARPA 的 `chunks` 名称不同。`research_project_wiki` 保存每项目的 `algorag_kb_id`；现有 `permissions.kb_ids`、`resource_scope` 与任务 `config.kb_list` 也承担旧资源权限。v2 的本地 ID 需要明确接入空间权限与检索，保留已有 ID 的含义。
- **迁移历史：** 依据当前模型在 DATGS 的迁移链新增 revision；本轮核查的源码末端为 `20261031_0002`。DARPA `0046` 包含旧结构的重命名、复制与删除，`0047` 读取 DARPA 模型配置，`0049` 转换 DARPA 类型及任务配置；这些历史升级脚本按其原数据库前置状态编写。
- **领域关系：** `persistence/material_relations.py` 查询 `sam_opportunity`、`darpa_program_sam_mapping` 和 `darpa_program`。DATGS 的空间归属使用现有 `research_domain`；DARPA 的项目、公告专属关系按实际复用范围取舍。

因此，资料与 Wiki 的存储、版本、来源和任务恢复可以基于已有实现推进；知识素材分类及具体领域本体继续由业务确定。实施验证可复用 DATGS 的空库迁移与结构漂移测试，以及 Celery prefork 数据库往返测试，并覆盖资料处理、重复投递、失败恢复和空间权限。上述仅为已定位的验证入口，本轮尚未执行。

## 待明确的关键范围

空间归属与多个项目共享资料已经明确；11月4日又明确上传为空间资料、收藏为知识素材、上传和对话Agent维护Wiki、知识网络展示Wiki。本人此前要求优先复用DARPA数据库基础并沿用Celery。统一资料与数据计算的管理方案仍是Jarvis的建议，收藏后的共享范围、版本关系、Wiki维护时机及项目侧引用方式继续讨论；本轮没有实施应用代码或同步外部设计文档。

初次讨论与本轮提问前判断及后续回应统一记录在[提问前判断记录](/archive/records/semantic/entities/projects/lifekernel-pre-question-judgments.md)。
