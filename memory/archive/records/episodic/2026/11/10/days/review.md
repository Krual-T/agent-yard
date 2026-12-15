---
type: Note
title: 2026-11-10 复盘准备：人的介入位置与方法的实际收益
description: 连接撰写、标注和服务图的使用反馈，分析分类MAE与ReID强基线结果，接续完整流程说明、逐图用时和第二点候选目标
tags: [daily-review, personal-reflection]
status: draft
generated:
  by: agent:jarvis
  at: "2026-12-15T20:19:17+08:00"
sources:
  - id: preparation-conversation
    resource: conversation://codex/01a1c614-ad5e-7ad3-ba0b-6bf1cde21a8a
    author: process:codex
  - id: previous-review
    resource: /episodic/2026/11/09/days/review.md
    author: agent:jarvis
  - id: prior-personal-context
    resource: /episodic/2026/11/08/days/review.md
    author: agent:jarvis
  - id: accepted-improvements
    resource: /episodic/2026/11/04/days/review.md
    author: agent:jarvis
  - id: weekly-continuation
    resource: /episodic/weeks/2026/2026-W45/review.md
    author: agent:jarvis
  - id: writing-ui
    resource: /semantic/entities/projects/datgs/writing-ui-design.md
    author: agent:jarvis
  - id: annotation-workflow
    resource: /archive/records/semantic/entities/projects/cyanobacteria/annotation/history/luna-workbench-20261102-10.md
    author: agent:jarvis
  - id: service-hub
    resource: /semantic/entities/projects/company-dashboard.md
    author: agent:jarvis
  - id: classification-comparison
    resource: /semantic/entities/projects/cyanobacteria/history/classification-morphology-first-round.md
    author: agent:jarvis
  - id: reid-comparison-and-purpose
    resource: /semantic/entities/projects/person-reid.md
    author: agent:jarvis
  - id: evaluation-training
    resource: /semantic/entities/projects/zhenyan-agent-evaluation.md
    author: agent:jarvis
  - id: writing-genres
    resource: /semantic/entities/projects/zhuanbao-writing-agent-team.md
    author: agent:jarvis
  - id: cyanobacteria-project-and-patent
    resource: /semantic/entities/projects/cyanobacteria-water-bloom-vision.md
    author: agent:jarvis
  - id: graduate-goals
    resource: /semantic/entities/projects/hhu-masters-research-planning.md
    author: agent:jarvis
  - id: conversation-delivery
    resource: /semantic/entities/projects/datgs/ai4ss/ui/conversation-and-search.md
    author: agent:jarvis
  - id: retention-followup
    resource: /semantic/entities/infrastructure/fayu-langfuse-performance.md
    author: agent:jarvis
  - id: wiki-retrieval-exploration
    resource: /archive/records/semantic/entities/projects/lifekernel/wiki-retrieval-runtime.md
    author: agent:jarvis
  - id: review-experience
    resource: /archive/records/semantic/entities/projects/lifekernel/periodic-review/experience-feedback.md
    author: agent:jarvis
  - id: life-context
    resource: /semantic/entities/life/daily-moments.md
    author: human:tang-shaokun
---

# 2026-11-10 复盘准备

回看窗口为北京时间 **2026-11-09 23:30 至2026-11-10 23:30，含开始、不含结束**，由 `daily_review.py plan` 确定。实际阅读范围为 **selected**。本页保存准备分析与接续位置，等待本人择时回来交流；尚无本日收尾或新增采纳决定。

**Jarvis的初步判断：今天值得回看的变化，是你把“怎样接手AI的工作”进一步落实到了人的介入位置。** 4日已认可讲通一个完整流程，9日又要求解释模块归属和调用；今天你进一步决定，自动执行时看什么、需要确认时呈现什么、判断错了从哪里修改。同一天，分类MAE和ReID的新对照也让方法的实际收益有了更具体的边界。下面分别保留本人要求、助手执行和待检验的解释。

## 三种界面反馈，指向使用者当下需要作的判断

**白山撰写从多阶段展示收敛到三节点和一个中央工作区。** 你要求首条消息发送后同时出现“写作意图、研究方案、启动撰写”；阶段确认时中央显示所需文本，其他时候展示对应Agent的处理过程。内部阶段归入连接进度，沿用任务与方案两处确认。你对这一方向说“差不多是我想要的状态”，随后要求复用现有问答组件、梳理API并更新离线动态原型。助手已交付参考稿和接口映射，最新视觉细节及真实业务接入仍待后续反馈。[多轮要求、当前方案与交付范围](/semantic/entities/projects/datgs/writing-ui-design.md)

**蓝藻复核把回看、纠正和保存放到同一个操作区。** 你指出历史图片难以重选、界面嵌套过多，要求能跳转到第N张图片和下一张未采纳的图片、图片旁的模型依据入口，以及同框分级、选区和保存。助手按授权于22:27更新7860，旧修订和正式记录保留。凌晨重审样例还留下一个具体后续：#284的审核Agent自主将A转T并重聚类，其他样例仍有分级错误。人工纠正入口与模型自主选择质量各有了新的可观察材料。[界面调整与上线](/archive/records/semantic/entities/projects/cyanobacteria/annotation/history/luna-workbench-20261102-10.md#历史回看编号跳转与界面扁平化2026-11-10)、[首批重审样例](/archive/records/semantic/entities/projects/cyanobacteria/annotation/history/luna-workbench-20261102-10.md#未采纳图片用新版审核重跑2026-11-10)

**Fayu Service Hub有了真实依赖，阅读顺序仍需改善。** 你确定名称、开发机直接访问及7006端口，推动目录与采集上线；助手登记真实服务关系并交付交互网络。之后你仍反馈图很乱、没有层次，要求先分析树状结构是否更合适。Jarvis提出按入口、应用、后台与下游、基础设施分层并折叠同类节点，当前仍是建议，尚未确认或实施。[目标、交付与最新反馈](/semantic/entities/projects/company-dashboard.md)

**Jarvis的解释：这些反馈共同把验收推进到了信息出现的时机、阅读顺序和纠正动作。** 撰写需要区分等待执行与作决定，标注需要快速回到具体图片并改变结果，服务目录需要先读懂主链再展开细节。三者的共同机制是：界面组织得越贴近当前活动，使用者就越容易定位自己接下来要判断的对象。4日“完整流程说明”的约定因此有了更具体的检验场景。

这一解释仍需实际体验支持：撰写是离线原型，服务图最新改法尚未实施；标注页已有本人具体操作反馈，但操作、等待与返工的逐图总用时还没有可比记录。三个产品也可能分别处于界面迭代阶段，当前材料不足以估计整体心力变化。681条既有采纳属于部署时的数据快照，按记录保留其用途。

## 两项实验把下一步选择收窄到了具体差距

分类MAE在本窗口开始后启动，10日13:05已完成seed 42完整链路。你明确把新增图片排除在本轮之外，沿用已有分类库和固定清单；三专家、独立pooled、路由与四份ONNX由助手实施。下表使用同一三场景并集验证来源，最终测试仍封存。[协议、验证结论与成本](/semantic/entities/projects/cyanobacteria/history/classification-morphology-first-round.md#seed-42-验证结论与方法冻结)

| 比较对象 | 三场景验证Macro-F1 | 当前含义 |
| --- | ---: | --- |
| MAE | 75.59% | 比pooled低约0.22个百分点 |
| pooled | 75.82% | 独立混合场景训练基线 |
| 验证选定的固定反光专家 | 77.33% | 当前MAE仍低约1.74个百分点 |

更有用的诊断是228个MAE错误中，117个为三专家全错，111个为有专家答对而路由选错；反光切片有48个错选。**Jarvis据此判断，下一轮应同时检查专家正确覆盖和路由选择。** 改进路由可以利用现有互补，专家全错的样本则需要回到专家、数据或标签分析。已有执行记录保留原MLP、冻结方法并接续seed 43/44，先用重复结果理解差值；截至本轮采用的23:18快照，多种子仍在推进。

成本也已经进入同一比较：含已测离线矩阵及完整epoch，首轮MAE累计11.284单卡小时，pooled为5.983单卡小时；两者来自各自实际硬件，初始化、写盘等另列。该成本与验证表现一起，为后续决定是否增加系统复杂度提供依据。最终泛化表现、多种子稳定性及完整端到端成本继续等现有队列与统一测试。[成本口径和当前接续](/semantic/entities/projects/cyanobacteria/history/classification-morphology-first-round.md#执行进展)

ReID也有了新的比较条件。10:08核查时，160轮强基线套件完成2/7组；相同学生预算下，无蒸馏mAP为89.13%，纯视觉教师特征蒸馏89.38%，单种子差值0.25个百分点。此前60轮套件的完整教师组合相对其基线增加2.86个百分点，各自的模型、训练和评测设置留在原记录。**Jarvis的判断是，当前候选的价值应在目标学生配置中继续检验；完整强基线套件将决定后续更值得查教师、监督目标还是匹配方式。** 10:08之后的队列结果本轮未核实。[强基线与教师比较](/semantic/entities/projects/person-reid.md#160-轮全局强基线与蒸馏2026-11-10-核查)

这里接续两项本人已有陈述：ReID是dcf的项目，你希望帮助她快速启动并持续跟进全过程；9日复盘续聊时，你对路线认识回答“暂时没有”变化，并明确想了解视觉蒸馏和CLIP到Mamba的研究。今天这些结果是否影响你的判断或协作方式，留待本人补充。[参与目标](/semantic/entities/projects/person-reid.md#项目归属与协助目标)、[此前本人反馈](/episodic/2026/11/09/days/review.md#11月10日续聊reid比较条件与路线认识)

## 当天其他进展，按各自交付阶段接续

- **评测培训由总体讲解细化到具体角色。** 陈泽追问审验、搜索以及两产品不同智能体怎样评价；你推动第二版按角色写输入、预期与规则，先给本人审核，再授权只发文件。助手已于16:28发送第二版。样题和阈值仍属待审核建议，对方的使用与反馈尚未取得。这给“讲通完整任务”留下了一个实际交付样本。[需求、两版材料与发送结果](/semantic/entities/projects/zhenyan-agent-evaluation.md)
- **专报四体裁进入开发计划与模块规则阶段。** 你明确体裁名称、完整Team范围、每个角色的Prompt路径与缺失回退，并决定当前缺少示例时先不引入体裁Skill。已有计划和规则，运行代码尚未实施，真实成文质量尚未验证。[当前范围](/semantic/entities/projects/zhuanbao-writing-agent-team.md#开发计划与模块规则)
- **蓝藻多级标注转换专利形成V0.5技术稿。** 你要求概括到可配置多等级，补充Agent与连续细分，并要求局限逐项对应调研文献；当前文稿待发明人核实，尚未提交申请。学业页已有的“一页第二点候选”目标仍需单独回看，本日已读材料未见该页成稿。[专利进展](/semantic/entities/projects/cyanobacteria/history/project-context-202608-202611.md#多级标签转换发明专利)、[学业目标](/semantic/entities/projects/hhu-masters-research-planning.md#当前阶段)
- **已有工程问题继续分阶段推进。** DATGS对话并发PR1038于21:13完成5006更新；普通发送与队列乐观显示PR1409仍待合入部署。凌晨开发机Langfuse已按授权回收删除掩码，并把物理回收接入原每日入口；本轮未回查当天03:20的自动运行日志。Wiki检索完成方案调研，具体工具对照与部署尚未执行。[对话交付记录](/semantic/entities/projects/datgs/ai4ss/ui/conversation-and-search.md)、[开发机清理后续](/semantic/entities/infrastructure/fayu-langfuse-performance.md#开发机回收与定时任务衔接)、[检索探索](/archive/records/semantic/entities/projects/lifekernel/wiki-retrieval-runtime.md#下一步)

## 已认可改进与下次接续

以下沿用既有认可，本轮不新增本人决定。

| 已认可方向 | 今天的后续证据 | 负责人、触发时机与验证 |
| --- | --- | --- |
| 交付先讲通一个完整任务 | 撰写原型和角色评测提供具体体验对象；服务图仍有难读反馈 | Jarvis在下一次相关交付时按实际任务组织说明，结合本人能否定位当前动作、职责与结果，以及仍需补问的内容回看 |
| 自动纠正按真实逐图用时评价 | 新工具已有真实操作反馈，历史重改与同框操作已上线；暂无可比总用时 | Jarvis在下次自然使用或反馈时结合操作、等待、返工评价；保留既定标注要求，不为复盘另派试用任务 |
| 下一周形成一页蓝藻第二点候选 | 分类结果与专利材料都有进展，一页候选尚无成稿证据 | Jarvis组织研究问题、数据与独立贡献，本人决定方向；下一次选题讨论及相关周复盘检查是否足以支持导师沟通 |

**建议保留的做法：** 后续交付把默认展示、人工决定与纠正入口沿同一个真实任务讲清；科研接续先收齐已在跑的冻结比较，再依据错误分布与成本提出下一轮候选。两项均为Jarvis建议，尚未记为本人采纳。

**下次接续位置：** 先承接撰写与标注最近一次实际观看或使用，理解哪些判断已经容易作、哪些仍需重新拼接信息；随后联系实验结果与既有科研目标。当天实际心力、与dcf协作中的感受、生活经历和时间分配尚无本日新增直接陈述。8日关于放松的补充按其原时期保留。本人回来后在本页续写，不要求重讲已知背景，明确收尾后再成稿。

## 阅读范围与Wiki整理

本轮在ThinkPad的 `/home/Shaokun.Tang/Projects/LifeKernel`、`main` 准备。以本地已提交Wiki及此前状态为材料，记录读取时基线 `13106bb1`，窗口前定位提交 `0f725f7e`；提交时间用于选页，经历归属按正文事件时间解释。读取9日复盘、ReID项目、撰写参考和服务目录全文；定点读取评测交付、四体裁计划、8日复盘的参与目标与接续、4日认可改进、W45后续反馈、学业当前目标、分类协议及首轮结果、Luna当前入口与10日更新、蓝藻专利段、消息展示诊断与交付、开发机物理回收、检索评估及复盘体验反馈。分类训练采用23:18及此前已读快照；准备期间23:37写入的pooled后续未纳入本日分析。

**覆盖为selected。** 没有全量采集Codex、飞书活动或PR差异，没有重新登录业务服务器或执行模型评测；工程结果沿原笔记的核验时点引用。未覆盖全天其他会议和项目、完整工时与个人感受；来源未读或后续未核实不代表事件未发生。飞书仅按既有授权发送准备状态通知，回执由原日状态保存。

已浏览全库目录、页面篇幅与本日更新线索，重点整理两处：将[分类页](/semantic/entities/projects/cyanobacteria/history/classification-morphology-first-round.md)的当前执行状态移到开头，把初始工期和迁入前状态明确归入11月9日原计划；更新[蓝藻项目简介及标注入口](/semantic/entities/projects/cyanobacteria-water-bloom-vision.md)，使专利版本和7860能力与已有正文一致，并区分凌晨重审快照和晚间部署快照。详细依据继续留在各权威主题页，长篇协议与历史材料沿现有分组保存。本轮未发现需要另建目录的主题，其他任务的未完成修改保留。导航、OKF与检索同步按Using Wiki执行。
