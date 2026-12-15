---
type: Note
title: 2026-11-28 复盘准备：专家收益、路由错选与界面独立
description: 回看六类MAE的专家与路由对照、再次纠正训练预算至800步及Yard界面独立要求，保留初步判断和待聊位置
status: draft
tags: [daily-review, personal-reflection]
generated:
  by: agent:jarvis
  at: "2026-12-15T20:19:16+08:00"
sources:
  - id: preparation-conversation
    resource: conversation://codex/01a222c7-2f61-7cb2-8ab6-79403ae7d626
    author: process:codex
  - id: previous-day
    resource: /episodic/2026/11/27/days/review.md
    author: agent:jarvis
  - id: week-context
    resource: /episodic/weeks/2026/2026-W48/review.md
    author: agent:jarvis
  - id: accepted-improvements
    resource: /episodic/2026/11/04/days/review.md
    author: agent:jarvis
  - id: segmentation-state
    resource: /semantic/entities/projects/cyanobacteria/segmentation.md
    author: agent:jarvis
  - id: scene-experts
    resource: /episodic/2026/11/28/experiments/cyanobacteria-v16-mae-scene-ssl.md
    author: agent:jarvis
  - id: router
    resource: /episodic/2026/11/28/experiments/cyanobacteria-v16-mae-router.md
    author: agent:jarvis
  - id: fixed-condition-rerun
    resource: /episodic/2026/11/28/experiments/cyanobacteria-v16-dual-historical-matched.md
    author: agent:jarvis
  - id: initialization-and-budget
    resource: /archive/records/semantic/entities/projects/lifekernel-pre-question-judgments.md
    author: agent:jarvis
  - id: mae-method
    resource: /semantic/entities/projects/cyanobacteria/mae-method.md
    author: agent:jarvis
  - id: training-engineering
    resource: /semantic/concepts/ml/pytorch-engineering.md
    author: agent:jarvis
  - id: yard-current-requirement
    resource: /archive/records/semantic/entities/projects/agent-task-workbench.md
    author: agent:jarvis
  - id: unfinished-paper-reading
    resource: /semantic/entities/sources/papers/hinton-2015-distilling.md
    author: agent:jarvis
  - id: unfinished-skill-reading
    resource: /semantic/entities/sources/articles/qiushi-skill.md
    author: agent:jarvis
  - id: notes-location-snapshot
    resource: git://lifekernel/6a38d2e0800519af1ffd21daad5b8c2d1a894d68/wiki/
    author: project:lifekernel
    title: 本次准备的阅读定位版本，事件归属按各页正文日期判断
---

# 2026-11-28 复盘准备

回看窗口为北京时间 **2026-11-27 23:30至2026-11-28 23:30，含开始、不含结束**，由daily_review.py plan确定。实际取材为 **selected**，先复用Wiki，再判断是否有需要回查原始来源的缺口。下文“你”指汤少坤；训练、实现与运行核对按原记录归于执行助手，你的要求和选择单独说明。本页仍待聊，尚无本轮复盘的本人补充或收尾。

**Jarvis的初步判断：你今天把研究里不同层面的收益拆成了具体对照，下一步是否继续投入有了更清楚的依据。** 三个场景各比较对应专家与同一个混合基线，再检查自动路由实际选了谁；路由输入也从旧中心裁剪追到整图训练。Yard则进一步明确了界面独立实现与原版对齐的要求。与此同时，训练预算今天再次经你指出才纠正，执行者承接已知要求的可靠性仍需改善。[昨日接续](/episodic/2026/11/27/days/review.md)、[本周初步判断](/episodic/weeks/2026/2026-W48/review.md)

## 六类分割：专家收益与选专家的能力分别有了结果

你要求沿用旧二值版的三个场景专家，另训混合三个场景的基线，并结合近期半监督方法。正式四组保持相同的v1.6划分：217张人标训练、43张验证、919张可用未标原图，从同一公共预训练骨干和相同新双头初值开始，各完成800次成功更新。09:50至15:14训练及评测共5小时24分42秒。你进一步明确主比较：每位专家只与同一个基线，在该专家场景的同一批129张验证变体上比较。[要求、配置与四组结果](/episodic/2026/11/28/experiments/cyanobacteria-v16-mae-scene-ssl.md#四组最终成绩)

下表统一为含背景六类mIoU，即水面0—4级加背景的平均区域重叠质量。每行129张来自同一批43张原图的弱、中、强三档，均为单次推理。三位专家及混合基线各固定本组选出的最佳教师；整图路由在三个场景共用同一份最佳权重。

| 验证场景 | 对应专家 | 同一混合基线 | 专家减基线 | 1024×768整图路由 |
| --- | ---: | ---: | ---: | ---: |
| 暗光 | 64.00% | 64.31% | −0.31个百分点 | 54.57% |
| 低对比 | 61.23% | 63.27% | −2.04个百分点 | 59.46% |
| 反光浪纹 | 64.75% | 64.38% | +0.37个百分点 | 64.71% |

**Jarvis据此建议：当前配方下，把混合基线保留为主要比较对象，继续投入路由前先查明错选发生在哪些图。** 三位专家里，反光浪纹在本场景略高；暗光与低对比均较低。三场景合计387张，按已知场景直接选对应专家为63.28%，混合基线为64.01%。借助人工标注事后逐图选严格五级成绩最好的专家，六类可达67.15%；这个结果为检查逐图互补提供线索，其选择规则也与路由采用的六类监督有所不同。实际系统推理只看RGB、调用一位专家，收益由真实路由结果评价。[逐图选择的条件](/episodic/2026/11/28/experiments/cyanobacteria-v16-mae-scene-ssl.md#补充分场景和逐图选择)

18:33首轮路由完成后，核对发现旧预处理只保留约768×768的中心区域，专家却对1024×768整图评分。你随后明确训练与验证都用1024×768整图；19:54至20:06的新训练保持全部画面，不裁剪、缩放或补边。相对中心裁剪版，低对比分数57.45%→59.46%，暗光56.29%→54.57%，反光浪纹64.55%→64.71%。完整视野下，暗光与低对比仍低于各自专家和混合基线，后续解释需要继续覆盖路由学到的相对偏好。[两次训练与冻结旧权重的输入短测](/episodic/2026/11/28/experiments/cyanobacteria-v16-mae-router.md)

低对比129张里，低对比专家逐图获胜80张，整图路由只选它37张，却把86张交给反光专家。训练矩阵中反光专家赢1,015／1,953张，验证中赢122／387张；训练矩阵又来自专家见过的有标来源。**Jarvis的当前解释是：需要优先区分训练来源上的相对表现与新日期上的相对表现，以及路由对这些差异的拟合。** 赢家分布和实际错选支持这个调查方向，各因素的具体贡献尚未分开验证。所读记录中两版路由均未部署。

43张未增强原图上，整图路由为67.32%、基线64.22%，作为另一个输入条件保留。这43张也是上述变体的来源，且有33张来自同一日期；所有结果继续按同一个反复开发的Fold 0解释，独立日期泛化仍待后续证据。

## 继承旧实验：初值和预算都要落回本次条件

上午共同初值的选择有明确理由：助手核对旧二值训练清单，发现包含当前43张验证图中的33张。你认可保留217／43划分、四组从通用预训练骨干和同一新双头初值重训。这个选择保留了当前开发比较的来源隔离。[事前判断、核对依据与本人回应](/archive/records/semantic/entities/projects/lifekernel-pre-question-judgments.md#2026-11-28--六类-mae-的共同初值)

预算继承则再次返工。09:28启动的旧队列把二值版60轮和早停一起带入，单专家与混合基线每遍历一次分别更新41和122次，上限变成2,460／7,320次。你确认各800步后，09:40停止唯一已开训的暗光组，四组从共同初值重开，学习率与半监督进度从第一步就按800步计算；正式四组均完成800次成功更新、跳步0次。这里应由执行者主动落实此前已明确的预算。今天的修正完成了本轮交付，后续是否仍需要你纠正同类问题，还有待观察。[本次预算决定](/archive/records/semantic/entities/projects/lifekernel-pre-question-judgments.md#2026-11-28--六类-mae-的-800-步训练预算)、[停训与正式完成](/episodic/2026/11/28/experiments/cyanobacteria-v16-mae-scene-ssl.md#已停的60轮队列)

800步同时对齐了更新次数和半监督进度，但专家与混合基线分别约遍历有标视图19.5次和6.6次。这一差别随结果保留，后续若改变比较目标，再决定是否按相同遍历次数另作实验。四组最佳教师均在第240—360步，末步严格五级成绩均回落；完整完成预算与采用哪个检查点需要分别交代。

凌晨01:16完成的旧双头同条件复跑，也补上了昨天留下的差距解释。固定同一v1.6验证标注和第200步Student四向翻转，旧代码换为两项修复合测，严格五级59.66%→56.81%；修复版再换训练标注，56.81%→52.89%。新标注组跑满800步后，第360步最佳59.93%，末步49.98%。两项修复各自贡献未单测，当前仍以单种子、单折记录。**Jarvis的理解：固定评分条件后逐项改变训练因素，让“为什么分数变了”有了更具体的解释入口；更长训练的效果则由实际曲线判断。** [控制条件、曲线与固定版本原件](/episodic/2026/11/28/experiments/cyanobacteria-v16-dual-historical-matched.md)

## Yard：独立运行的要求推进到界面实现与验收范围

回忆此前已明确的目标，Yard要在没有Codex App时使用已支持的能力。今天你进一步要求：界面也不依赖vendor/codex-app/或换路径保存的同一套旧界面，并与原版样式1:1对齐。助手已把代码高亮、Mermaid和KaTeX切到独立依赖，继续对齐流程图布局、对话内画布和浮动菜单。[当前要求、实现与未完成范围](/archive/records/semantic/entities/projects/agent-task-workbench.md)

记录中的0像素差异对应两节点流程图，测量条件为统一画布位置与底色后的1440px浅色、390px深色。继续放回真实对话后，390px深色默认图块仍有526／81,458像素不同，1440px浅色消息列宽为Yard736px、原版691px。整套界面尚未完成1:1验收，也未部署。**Jarvis的判断：今天把界面依赖和视觉效果两项要求都落实到了可核对的对象；整体完成度要继续按真实对话与整页表现推进。** 局部图形结果可作为进展保留，日常使用体验与总体相似度仍需后续验收。

## 回看已有改进与接续位置

11月6日你认可过两项方向：Jarvis先讲通实际任务的完整流程，以及按操作、等待和返工合计用时评价标注改进。本窗口的后续如下。[本人认可及验证约定](/episodic/2026/11/04/days/review.md#已认可的改进与后续验证)

| 已认可方向 | 本日后续与待验证部分 |
| --- | --- |
| Jarvis主动讲清输入、过程、产出和交接 | 逐场景比较、共同初值及路由输入已有明确记录；预算仍需你纠正，比较方式也由你进一步说明。下一次由执行者在开跑和交付前落实这些条件，观察你是否还需追问已知要求。 |
| 用真实逐图总用时评价标注改进 | 本日主要增加离线训练与路由证据；尚无新的可比审核总用时。Jarvis继续在下一次自然使用反馈中恢复测量，当前保持待验证。 |

本轮建议保留两项，**尚未记录为你新采纳的行动安排**：

1. 下次决定分割研究投入时，Jarvis先整理同一组三专家的逐图相对收益与错选、按原图和日期拆账；你再结合论文目标判断优先改专家还是路由。以现有矩阵能否解释主要损失、后续同条件是否改善为验证依据，实验范围另按当时授权执行。
2. 下次复用历史训练或报告视觉对齐进度时，由执行助手主动交代本次最终条件和实际完成范围。训练明确预算单位、调度、最佳与末步；界面对齐明确局部样例、整页与部署状态。后续复盘回看是否减少了对已说明条件的重复追问。

**接续位置：** 下次先聊今天这些对照对下一轮研究取舍带来的实际影响，连接上午W48草稿留下的交付核对体验。技术事实先沿本页恢复；你对专家与路由方向的认识、纠正成本和当天感受，留待本人补充。昨天典型重标区域的判级依据、其他日期的待聊位置继续保留在各自原页。本次定时准备不发起逐项问卷，也不代本人收尾。

## 实际阅读与周六Wiki整理

准备位置为ThinkPad的LifeKernel主目录、main分支，阅读定位HEAD为6a38d2e0800519af1ffd21daad5b8c2d1a894d68。按窗口内Wiki更新路径定位，以正文事件日期划分经历；昨日草稿、上午W48及11月6日认可仅作为此前状态和判断。Wiki历史与提交时间用于定位，未将LifeKernel代码Git纳入经历信源。

- 完整阅读分割入口、28日专家半监督、路由和旧配方复跑三份实验记录，以及MAE方法页；读取27日草稿的经历与接续、W48的分析正文、4日已认可改进及后续反馈，28日共同初值与预算判断／本人回应。
- Yard读取当前独立运行、界面独立实现及对齐进度段和直接来源条目，未通读全部历史部署流水。训练工程页重点读取比较条件与预算段，未重新核验其2026年11月6日的外部候选和社区资料。
- 浏览时全库为1,125篇Markdown，含导航；检查目录分布、最长页面与本窗口更新候选。当天主题的详细过程已有独立journal入口；长篇协议参考、源码交接和历史调查继续保留其独立回看用途，本次没有需要移动或删除的页面。
- 周六检查tmp/ingest，当前无待接收文件；完整读取两份未完摘要的阅读范围与接续。蒸馏论文仍从§4与§5.1继续，求是Skill仍缺附录、安装和Hook审查，保留draft，未扩展阅读或安装。

本轮实质整理两处：

- [MAE方法页](/semantic/entities/projects/cyanobacteria/mae-method.md)：补入六类矩阵、含背景效用、5＋12轮课程、1024×768整图输入及分场景选模，明确二值与六类的不同条件；详细成绩继续由本日实验页维护。
- [PyTorch训练工程](/semantic/concepts/ml/pytorch-engineering.md#分组对照的更新预算2026-11-28)：合入本日不同视图数量下按轮与按成功更新比较的案例，保留重开调度、数据重复程度及最佳／末步的区别。此前26—27日章节与既有引用保持。

本轮未回查原始Codex线程、飞书工作活动、DATGS开发机或DARPA PR，所读Wiki已足以恢复上述实验和要求。没有实时访问R740、Yard服务或设备，运行状态按原观察时点解释；未新增训练、部署或其他业务操作。完整工作日、生活经历、精力感受、实际工时、独立日期泛化和审核总用时仍有缺口，不以缺少记录判断未发生。工作区原有Jarvis指令、DATGS写作暂存、旧周判断及worktrees目录均保留。

本页以draft进入Git，S3保存文档指针、selected范围、awaiting_user状态及每日通知回执；明确收尾后再整理为完成记录。
