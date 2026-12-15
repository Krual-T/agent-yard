---
type: Note
title: 2026-11-17 复盘准备：用样例校准分级，沿实际操作检查交付
description: 接续蓝藻等级歧义与多人分工、Wiki生命周期审阅和Yard实际使用，保存初步判断、已有改进的后续及待聊位置
status: draft
tags: [daily-review, personal-reflection]
generated:
  by: agent:jarvis
  at: "2026-12-15T20:19:17+08:00"
sources:
  - id: preparation-conversation
    resource: conversation://codex/01a1ea21-45de-7450-aae7-8252a43f0be7
    author: process:codex
  - id: previous-review
    resource: /episodic/2026/11/16/days/review.md
    author: agent:jarvis
  - id: accepted-improvements
    resource: /episodic/2026/11/04/days/review.md
    author: agent:jarvis
  - id: collaboration-feedback
    resource: /episodic/2026/11/11/days/review.md
    author: agent:jarvis
  - id: weekly-context
    resource: /episodic/weeks/2026/2026-W46/review.md
    author: agent:jarvis
  - id: annotation-workspace
    resource: /semantic/entities/projects/cyanobacteria/annotation/workspace.md
    author: agent:jarvis
  - id: annotation-collaboration
    resource: /semantic/entities/projects/cyanobacteria/annotation/multiuser.md
    author: agent:jarvis
  - id: boundary-examples
    resource: /semantic/entities/projects/cyanobacteria/data/image-clustering.md
    author: agent:jarvis
  - id: ordinal-classification
    resource: /semantic/concepts/computer-vision/ordinal-label-ambiguity.md
    author: agent:jarvis
  - id: graduate-planning
    resource: /semantic/entities/projects/hhu-masters-research-planning.md
    author: agent:jarvis
  - id: wiki-pr1098
    resource: /episodic/2026/11/16/reviews/ai4ss/2026-11-16-weknora-wiki-comparison/pr1098-review.md
    author: agent:jarvis
  - id: wiki-lifecycle
    resource: /episodic/2026/11/17/reviews/datgs/2026-11-17-wiki-v090-review.md
    author: agent:jarvis
  - id: wiki-current-delivery
    resource: /semantic/entities/projects/datgs/knowledge-base-v2/wiki-generation-and-concurrency.md
    author: agent:jarvis
  - id: yard-interaction
    resource: /semantic/entities/projects/codex-yard/interaction-fixes-2026-11.md
    author: agent:jarvis
  - id: yard-client-workflow
    resource: /archive/records/semantic/entities/projects/agent-task-workbench.md
    author: agent:jarvis
  - id: yard-startup
    resource: /semantic/entities/projects/codex-yard/sidebar-startup-performance.md
    author: agent:jarvis
  - id: pad-repair
    resource: /semantic/entities/infrastructure/pad6-hhu-autologin.md
    author: agent:jarvis
  - id: deepseek-research-at-window-end
    resource: git://lifekernel/9f5e09e690f6b02d3c90265e199b796d8520eb8c/wiki/research/codex/2026-11-17-deepseek-provider.md
    author: agent:jarvis
  - id: notes-at-window-end
    resource: git://lifekernel/9f5e09e690f6b02d3c90265e199b796d8520eb8c/wiki/
    author: project:lifekernel
---

# 2026-11-17 复盘准备

回看窗口为北京时间 **2026-11-16 23:30至2026-11-17 23:30，含开始、不含结束**，由 `daily_review.py plan` 确定。实际阅读范围为 **selected**。本页保持待聊，事实按来源中的事件时间归属；初步解释和建议归于Jarvis。本轮尚无本人复盘补充、收尾或新增改进采纳。

**今天值得继续理解的变化，是你把几个难以判断的问题推进到了具体图像、实际操作和可测结果。** 蓝藻标注中开始比较相邻等级的样例，标注分工经过真实反馈后继续简化；Wiki审阅追到人工改页和资料变化后会发生什么；Yard则把等待拆成历史读取、页面启动和模型响应分别处理。以下材料能恢复这些选择及结果，个人投入与感受仍按本人后续陈述补充。

## 蓝藻：难定级的原因，进一步落到了整图标准

昨天你提出用两半互换训练、预测和复核来寻找疑似错标。今天继续说明相邻等级很接近，希望训练兼顾合理邻级，并询问现有分类工作需要怎样调整。当天调研据此区分有序分类、合理的标签歧义和错误标注，提出保留已有工程、调整新任务监督与评价的建议；具体训练和改库尚未启动。[昨天的起点](/episodic/2026/11/16/days/review.md#蓝藻先看到了数据差异也重新遇到了分级依据)、[当天研究与实施边界](/semantic/concepts/computer-vision/ordinal-label-ambiguity.md)

讨论“大部分轻度、只有小片重度”如何赋整图等级时，你表示难以界定，尚不清楚水利院的想法。随后给出两个明确参照：#3058为经典的无明显水华，#3386为经典的轻度，并补充聚集型也可归轻度。整图汇总原则与轻／中度的具体边界继续待确认。[本人说明与参照](/semantic/entities/projects/cyanobacteria/data/labels-and-versions.md#当前分类标签)

助手按16:55的标签快照筛出已复核轻度1146张、中度803张，复用昨日DINOv2聚类组织1949张样例；这次没有重新提特征或重拟合。原8簇都包含两类，观察中找到近似画面却不同级的图对，以及#3058无明显／#3059中度这组跨级候选。样例用于集中复核，当前没有据此改标；浏览页的浏览器内交互验收仍有缺口。[样例、方法与候选限制](/semantic/entities/projects/cyanobacteria/data/image-clustering.md#2026-11-17轻中度交界样本复核)

**Jarvis的判断：现在优先明确“整图等级要代表什么”，能让后续纠错和训练比较有共同依据。** 本人给定的参照已经缩小了讨论范围，近似图对又提供了可直接比较的对象。若规则明确后仍有合理邻级分歧，再评价软目标等训练建议；若分歧随整图口径统一而消失，则先更新受影响样本的规则和版本。已有原图、标注历史和工程继续保留。这延续了你11月6日认可的从实际问题出发的做法，也为二值数据集层次化提供了具体问题；开题材料如何组织，仍沿已确认的两条研究主线推进。

多人标注也进入实际使用：你明确按图片分工，助手上线账号、角色、管理员移交和冲突保护。初版之后，你反馈“ui和分配逻辑太细了”，又指出无法重新分配或删除已分配图片；后续将成员待办、团队进度和账号维护分开，并在成员行露出转交、收回入口。最近一次发布保留正式标签和已有分工，回收未完成图片对应的任务。[本人反馈、现行规则与发布](/semantic/entities/projects/cyanobacteria/annotation/multiuser.md)

**这两轮反馈直接指出了助手初版交付中需要补齐的操作路径。** 成员接到任务后能否直接开始、管理员能否收回再分配，应在交付时连贯走通。现有权限和冲突检查提供了协作条件，团队实际分工后的判级一致性、逐图操作及返工用时仍待观察；本日记录没有将这些效果写成已取得的收益。

## Wiki：把相同变更事件作为比较和交付的依据

昨天的复审缺口已有后续：表格补链、失败收口、显式重建收尾、循环正文、提取粒度及分块启停传播六项修复进入原PR，后端PR1098已合入develop。上午固定源码审阅也确认前端develop已包含PR1429；本次没有重新核实业务服务运行版本。[复审与修复](/episodic/2026/11/16/reviews/ai4ss/2026-11-16-weknora-wiki-comparison/pr1098-review.md)、[前后端固定来源](/episodic/2026/11/17/reviews/datgs/2026-11-17-wiki-v090-review.md)

你继续追问共同对照WeKnora的两份实现为何不同，以及人工改页后再上传同主题资料会怎样。核查发现，两版对完整旧正文融合、人工修改后是否继续更新、重生成遗漏主题是否撤回，以及来源贡献存储存在实际差异；PR1101与已包含PR1098的develop仍有10个文件冲突。作者的完整意图继续以各自说明为准，当前比较依据是源码行为与既有要求。[同事件下的维护差异](/episodic/2026/11/16/reviews/ai4ss/2026-11-16-weknora-wiki-comparison/pr1098-review.md#与陈泽pr1101的兼容性2026-11-17)

随后按你指定的官方v0.9继续审阅完整生命周期，交互讲解覆盖上传、目录归属、成页、修改、重建和撤回。审阅明确了旧页没有自动拆分链路，并发现目录分页可能隐藏子树、只移动页面也新增正文修订、界面缺少搜索等具体缺口；这一轮为只读审阅，尚未实施对应修复。[生命周期审阅](/episodic/2026/11/17/reviews/datgs/2026-11-17-wiki-v090-review.md)

**Jarvis的理解：你在用“同一份资料发生变化后，旧知识怎样跟着变”检查系统是否符合原定用途。** 这延续了11月4日已认可的完整流程要求。六项修复已有交付证据，新增审阅则保留了下一轮要处理的具体对象。助手仍需在交付前查清真实维护行为和兼容范围；持续追问与返查所消耗的本人投入，不能根据提交和测试数量估计。

## Yard：实际路径逐渐简化，等待也有了分段证据

你明确历史优化后UI应保持原样、网页要“留在yard”，端口转发的接收端应随当前访问设备确定。对应修复已陆续上线：首屏最近两轮摘要与原生过程按需展开、通知切换原会话、64 MiB普通附件、右栏原生网页，以及当前客户端的服务转发。网页允许嵌入的范围、实体Pad登录与系统文件剪贴板继续按原页保留验收边界。[交互与上线记录](/semantic/entities/projects/codex-yard/interaction-fixes-2026-11.md)、[当前客户端转发](/archive/records/semantic/entities/projects/agent-task-workbench.md#客户端端口转发2026-11-13)

你又要求分析左侧列表出现前的开销，提出1秒目标并授权优化。首批资源缓存和初始化调整上线后，同机正式HTTPS三轮冷启动中位数为5.95秒，刷新为3.43秒；此前分别为7.83秒和3.76秒。两次正式测量分开执行，会话和远端状态持续变化；另有隔离版本交替测量支持冷启动缩短。主应用初始化和取数后的状态计算仍占据较多时间，1秒目标继续保留。CPU执行慢一倍、10 Mbps限速的单轮对照分别为11.41秒、14.44秒，实体Pad与异地网络尚需各自测量。[计时条件、优化及后续落点](/semantic/entities/projects/codex-yard/sidebar-startup-performance.md)

模型长时间停在thinking另有响应链路问题：蓝藻样例会话含18份图片输入，记录多次HTTP超时。等待提示与轻量续接已上线，中转内部原因仍待服务端证据。[模型等待诊断](/semantic/entities/projects/codex-yard/interaction-fixes-2026-11.md#模型长等待与续接2026-11-17)

**Jarvis的判断：后续优化已有更清楚的验收对象。** 从你实际设备进入、看见列表、切入会话、读到正文，再打开材料或继续任务，每一步都能单独观察。当天试验中，统一延后后台请求曾使点击会话变慢，最终撤下；这个反例说明，首屏计时和进入任务后的响应需要一起保留。后续由助手沿同一路径核对，个人设备上的体感变化仍待你的实际使用反馈。

## 其他已恢复的经历

Pad6校园网在查明旧周期任务自11月7日起卡住后，按你的授权升级为独立KernelSU服务；记录包含自然周期、真实断网后33秒内重新关联，以及守护进程退出后恢复。整机重启、深度挂起唤醒和门户真实过期仍有验收缺口。[修复及边界](/semantic/entities/infrastructure/pad6-hhu-autologin.md#2026-11-17-修复与重新部署)

临近窗口结束，你要求调研Yard新增DeepSeek模型。窗口内已完成官方资料、协议和Key可用性核验，接入代码与线上配置尚待实施。这里只采用23:27已提交版本，不纳入准备时出现的窗后待提交更新。[窗口末调研快照](git://lifekernel/9f5e09e690f6b02d3c90265e199b796d8520eb8c/wiki/research/codex/2026-11-17-deepseek-provider.md)

## 此前改进的后续与接续位置

| 已认可方向 | 本日证据与接续验证 |
| --- | --- |
| 交付先讲通完整流程；执行前说清计划和做法 | Wiki按同事件比较，标注台继续补齐回收再分配。下一次由Jarvis先走通成员与管理员的完整操作，再观察本人是否仍需指出基本路径遗漏。[4日认可](/episodic/2026/11/04/days/review.md#已认可的改进与后续验证)、[12日补充](/episodic/2026/11/11/days/review.md#11月12日续聊概述需要用具体经历解释) |
| 按操作、等待及返工合计用时评价标注改进 | 本日取得分工和难例材料，尚无同口径人工总用时。Jarvis在下一次自然标注反馈中恢复实际操作与判级过程，分别记录等待、判断和返工。 |
| 形成能与导师讨论的一页研究材料 | 两条主线为分类与分割MAE、二值数据集层次化，报告准备目标为11月21日前。当前选读材料未见新题名或一页交付；沿原分工由Jarvis组织、本人决定，下一次开题讨论检查问题、数据和独立贡献是否讲清。[当前规划](/semantic/entities/projects/hhu-masters-research-planning.md#当前阶段) |

本轮建议聚焦两项：用现有图对明确整图分级口径；由助手沿完整使用路径验证工具交付。建议尚未新增为本人决定，也未据此启动训练、改标、联系需求方或改动业务服务。

**接续位置：** 优先从轻／中度参照图及整图等级的取舍继续，理解今天的样例是否让判断更清楚、哪些分歧仍留给水利院。也可接续多人分工或Yard实际设备上的接手体验。已有技术事实直接复用；本轮没有新增生活、精力或关系感受的本人陈述。

## 实际阅读范围与Wiki整理

准备位置为ThinkPad `/home/Shaokun.Tang/Projects/LifeKernel`、`main`；开始阅读时HEAD为 `9f5e09e690f6b02d3c90265e199b796d8520eb8c`。完整读取自动化入口、周期复盘Skill、实例AGENTS与Registry，以及每日准备、续聊、分析、笔记阅读和实例周期流程。用窗口内Wiki更新路径定位候选，依据正文事件日期归属；16日复盘草稿虽在本窗口提交，所描述经历仍归16日。

浏览全库885篇Markdown的目录、篇幅、状态及日期线索，重点读取蓝藻工作台、聚类和有序分类调研，Yard本日交互、转发与启动测量，Wiki本日修复、冲突及v0.9生命周期审阅，Pad修复和窗口末DeepSeek调研。回看16日草稿、W46周草稿、4日已采纳改进、11日页中的12日反馈，以及学业规划当前阶段与既有分工。篇幅较长的项目页选读本日和直接相关段落，未将整页未来更新倒写成本日事实。

**本日Wiki整理：** 将工作台中的账号、图片分工、简化反馈及三次发布恢复记录迁入[多人协作](/semantic/entities/projects/cyanobacteria/annotation/multiuser.md)，原记录保留完整，原页保留相应章节入口；同时更新[工作台概览](/semantic/entities/projects/cyanobacteria/annotation/workspace.md)，让标签、版本与数据恢复更容易查找。多人功能事实以新页为权威，标签与数据版本以原页为权威。其余长篇研究参考与未完成修改保留，未仅凭篇幅拆页；导航、OKF校验和检索按Using Wiki同步。

本轮依据已登记Wiki及其历史恢复经历，未另行回查原始Codex、飞书工作活动或PR差异，未重访远端业务服务、训练机及实体Pad。部署、实验和修复结果均按原页观察时点引用。关键缺口为水利院整图口径、判级一致性与人工总用时、新标签训练结果、一页开题材料、Wiki新增审阅问题的后续，以及实体设备使用效果。S3日状态保存本页指针、selected范围和通知回执，保持待聊；准备完成后结束本轮。
