---
type: Note
title: 2026-11-14 复盘准备：从低分样本追到标注口径，收拢开题主线
description: 接续MBAUNet完整结果、A01与B02标注疑点及SAM3试跑，回看五级区域重标和两条开题研究主线
status: draft
tags: [daily-review, personal-reflection]
generated:
  by: agent:jarvis
  at: "2026-12-15T20:19:16+08:00"
sources:
  - id: preparation-conversation
    resource: conversation://codex/01a1daae-7003-7490-801c-8c53d7c8fa1f
    author: process:codex
  - id: previous-review
    resource: /episodic/2026/11/13/days/review.md
    author: agent:jarvis
  - id: accepted-improvements
    resource: /episodic/2026/11/04/days/review.md
    author: agent:jarvis
  - id: collaboration-follow-up
    resource: /episodic/2026/11/11/days/review.md
    author: agent:jarvis
  - id: previous-week-improvements
    resource: /episodic/weeks/2026/2026-W45/review.md
    author: agent:jarvis
  - id: current-week-review
    resource: /episodic/weeks/2026/2026-W46/review.md
    author: agent:jarvis
  - id: mbaunet-results-and-label-audit
    resource: /semantic/entities/projects/cyanobacteria/experiments/mbaunet-v1.md
    author: agent:jarvis
  - id: sam3-pilot
    resource: /semantic/entities/projects/cyanobacteria/experiments/sam3-v1-pilot.md
    author: agent:jarvis
  - id: annotation-workspace
    resource: /semantic/entities/projects/cyanobacteria/annotation/workspace.md
    author: agent:jarvis
  - id: bloom-definition-research
    resource: /semantic/concepts/computer-vision/bloom-definition-and-labeling.md
    author: agent:jarvis
  - id: graduate-planning
    resource: /semantic/entities/projects/hhu-masters-research-planning.md
    author: agent:jarvis
  - id: cyanobacteria-overview
    resource: /semantic/entities/projects/cyanobacteria-water-bloom-vision.md
    author: agent:jarvis
  - id: selection-protection-assumption
    resource: /archive/records/semantic/entities/projects/lifekernel-pre-question-judgments.md
    author: agent:jarvis
  - id: annotation-guidelines-reference
    resource: https://www.cvat.ai/resources/blog/how-to-create-data-annotation-guidelines
    author: organization:CVAT
---

# 2026-11-14 复盘准备

回看窗口为北京时间 **2026-11-13 23:30至2026-11-14 23:30，含开始、不含结束**，由 `daily_review.py plan` 确定。阅读范围为 **selected**：先恢复Wiki与此前判断，按正文中的事件日期归入本日。训练、上线和数据状态引用原页核验时的记录，本轮未访问训练机或重新查询人工进度。本页保存待聊材料，尚无本人的本日收尾与新增改进采纳。

**Jarvis的初步理解：今天，你把模型错例推进成了对标注依据的检查，也进一步明确了论文要围绕哪两条线组织。** MBAUNet的结果让低对比度水面和绿水误检变得具体；你随后点名A01、B02的标注范围差异，要求试SAM3、建设五级区域重标工具，并查蓝藻认定依据。与此同时，开题从继续找第二点，收拢为MAE与二值数据集层次化。两段经历之间有具体联系，但这次方向选择中各项考虑的权重，仍按本人后续说明理解。

## 看低分样本时，开始重新检查“该标哪里”

昨晚准备时，MBAUNet还在完整训练。本日00:08结束，验证选模后按原V1二值标签和同一896中心ROI完成对照：测试前景IoU为72.69%，E0为76.33%，相差3.64个百分点。RGB迁移版约469万参数；同一RTX3090的模型前向中位耗时12.71ms，E0为38.02ms。这个候选的精度、参数和前向速度有了可分别衡量的取舍，成绩仍对应原二值标签与既有测试集。[完整结果与适配范围](/semantic/entities/projects/cyanobacteria/experiments/mbaunet-v1.md#完整结果)

你要求再找更多低分示例，查看新增24图后指出：有些很淡的区域被标了，有些更绿的区域却没标，并点名A01、B02。助手核对发现，两图原始ISAT多边形与现有掩膜逐像素一致，记录里没有解释稀薄藻边界的备注；Jarvis据图像形成“纳入标准疑似不一致、应成对复核”的判断。两图的新真值还待裁决，诊断中的漏检和误检继续按与旧标签的差异解释。[本人质疑与核对](/semantic/entities/projects/cyanobacteria/experiments/mbaunet-v1.md#标注口径质疑与解释修正2026-11-14)

**Jarvis认为，这次值得保留的做法是把模型分歧连同标注一起看。** 对A01/B02，原始标注到掩膜的转换已对齐，接下来需要核对前景的纳入规则、拍摄条件和可辨线索。相同颜色在不同光照、水体背景下的含义仍可能不同。该判断适用于这对疑例，整批数据的错标比例和新规范效果继续等待证据。

这属于经典的标注一致性问题。通用做法是把类别的纳入／排除条件、正反样例、模糊边界及疑区处理写清，再通过试标分歧修正规则；本轮查阅了[CVAT标注指南](https://www.cvat.ai/resources/blog/how-to-create-data-annotation-guidelines)。项目已有[水华口径调研](/semantic/concepts/computer-vision/bloom-definition-and-labeling.md)，其中“可见水面聚集范围”和成对样例校准仍为Jarvis的候选建议。下一次接续可直接看A01/B02的一块具体区域，补上本人采用的判据，无须重讲实验背景。

## SAM3与工作台：把自动候选和人工判断接到同一张图上

你在标注质疑后要求下载SAM3实际试效果。固定28张诊断图的文字预标对提示和阈值敏感：`green algae`在整图、概念置信度0.5／0.2时，分别有5／28和13／28张产生非空掩膜。A01交互点选会把指定为背景的反光点纳入，B02点框则提供了满足提示的靠岸候选。这些是有意选择样本上的表现，原页建议将SAM3用于候选生成和人工辅助；本人尚未采纳该批新掩膜。[试验口径与结果](/semantic/entities/projects/cyanobacteria/experiments/sam3-v1-pilot.md#实测结果与判断)

随后你明确基于现有数据重标，要求合并分区、框选模型候选、可选聚类块数，沿用分类五级类别，并要求区域名统一。五级区域编辑器于09:21按你的指令切到正式7860，采用独立库和新一轮人工完成状态，旧1200张采纳决定保留。新区域默认0无水华，人工点击完成后才进入本轮导出；存疑／忽略以无效区域保存。0与1的局部语义判据仍待样例统一。[五级分割与保存边界](/archive/records/semantic/entities/projects/cyanobacteria/annotation/history/workspace-20261113-22.md#五级分割重标2026-11-14已上线7860)

当天的后续反馈都落在实际改图动作上：原图与单区显示、图内分区菜单、撤销重做、多边形锚点拖动、自由圈选，以及新选区避让已有人工区域。你还要求E0与SAM3常驻GPU0，助手实现复用模型进程；同一选框的第二次正式接口请求记录为E0约1.69秒、SAM3约1.60秒。此前“每张图少花时间”的目标已有可检查的操作路径，完整人工用时仍需包含看图、等待和返工一起比较。[交互与常驻记录](/archive/records/semantic/entities/projects/cyanobacteria/annotation/history/workspace-20261113-22.md#五级分割重标2026-11-14已上线7860)

**Jarvis的解释是，人工纠正现在更容易直接落到具体区域。** 统一候选与确认后的名称、颜色和像素范围，避免你再次对应结果；撤销和选区保护则让已有判断可以保留并继续修改。收益要结合真实使用反馈判断。新选区保护哪些分区，当前仍有一项助手实现假设：保护人工新建、明确赋级、存疑／忽略和T区，初始默认0参考区可继续圈选；本人尚未直接回答两个范围选项。[事前判断及实施假设](/archive/records/semantic/entities/projects/lifekernel-pre-question-judgments.md#2026-11-14--标注选区自动扣除交集的保护范围)

## 开题：两条研究主线明确了，问题与贡献继续收拢

此前W45已认可下一周形成一页能与导师讨论的第二点候选，写清问题、数据和独立贡献；13日草稿仍在回看模型与标签方面的新输入。今晨你明确预计11月21日前写开题报告，研究围绕“MAE，覆盖分类与分割”和“二值数据集再层次化”。你还补充，无／轻度／重度的实践容易出现口径不一致，推荐五级划分；这项实践观察由标注工作台保存。[当前学业目标](/semantic/entities/projects/hhu-masters-research-planning.md#当前阶段)、[本人分级依据](/semantic/entities/projects/cyanobacteria/data/labels-and-versions.md#当前分类标签)

你反馈，把“层次化标注”和“自适应模型选择”直接并列的总题目过于具体、直白，限制较大，并明确开题写研究问题、拟研究内容与路线，实践演变留到毕业论文。这里形成了具体的写作边界：总题目要能概括研究范围，正文仍须说明各部分解决什么、凭什么构成独立贡献。新题名与完整开题稿尚未进入本次已读记录。[题目反馈与写作边界](/semantic/entities/projects/hhu-masters-research-planning.md#当前阶段)

**Jarvis据此把下一步建议收拢到已有材料的组织。** 可以沿已认可的一页候选分工，把两条主线各自的问题、数据、现有依据和拟新增贡献讲清，再调整总题目。当天的五级工具已提供数据生产能力；其对应的研究贡献还需要明确方法、比较对象和评价证据。第二点的独立性继续沿导师此前经本人转述的要求核对，本轮未新增实验或日程安排。

## 此前改进的后续与接续位置

| 已认可方向 | 本日证据、责任与后续验证 |
| --- | --- |
| 标注改进按操作、等待和返工的合计逐图用时评价 | 常驻模型和直接改区已有记录；尚无可比的整段人工用时。Jarvis在下一次自然使用反馈或同类流程评价时，沿[原认可口径](/episodic/2026/11/04/days/review.md#已认可的改进与后续验证)比较，并记录标注要求和样本条件。 |
| 交付讲通完整任务，动手前先讲清计划和做法 | 五级开发有已记录的范围确认；选区保护范围继续标为实现假设。Jarvis在下一次相关改动前说明准备影响哪些区域、保存和撤销后怎样变化，结合本人能否直接判断及仍需纠正什么回看。[此前明确要求](/episodic/2026/11/11/days/review.md#11月12日续聊概述需要用具体经历解释) |
| 形成可与导师讨论的一页研究候选 | 本人已明确两条主线和报告准备目标，完整一页材料尚未读到。沿原分工由Jarvis组织、本人决定方向，在下一次开题讨论检验是否讲清问题、数据与独立贡献。[W45约定](/episodic/weeks/2026/2026-W45/review.md#已认可做法及本次回看) |

本轮建议保留两件事：以成对边界样例校准前景与等级判据；把已明确的两条主线组织成能用于开题沟通的一页材料。它们是Jarvis的建议，本次准备没有新增本人采纳的决定。原有逐图用时和交付说明要求继续沿既有约定执行。

**接续位置：** 优先沿“看见淡色也被标、深绿却没标之后，你怎样判断该纳入哪里”继续，连接到层次化研究要解决的问题。本人若想先聊开题，则直接从两条线的问题与独立贡献继续。标注的总体省时效果、本人当天的心力与生活感受尚无新增直接陈述；其他待聊日期保留原状态。

## 实际阅读范围与Wiki整理

准备位置为ThinkPad的 `/home/Shaokun.Tang/Projects/LifeKernel`、`main`，写入前HEAD为 `6f68cd8286c806ec1a49e92f251ee5501c6da907`。完整读取本次自动化入口、周期复盘Skill、实例AGENTS与Registry，以及日准备、续聊、分析、笔记阅读和周期实例流程。浏览全库866篇Markdown的目录分布与大篇幅候选，以窗口内Wiki更新路径定位材料；提交时间用于定位，事件日期按正文判断。

本日全文读取13日草稿、W46周草稿、MBAUNet、SAM3、标注工作台、学业规划和水华口径调研；定点阅读4日已认可改进、11日复盘的12日续聊、W45改进及选题交流、项目总览的来源与当前状态，以及选区保护的事前判断。当前主题页版本如未另说明，均为上述HEAD的已提交内容。DATGS未提交笔记改动用于判断其事件日期与归属，未纳入本日已完成成果；其他任务的Prompt、判断记录和工作树现场保留。

**本日Wiki整理：** 更新[蓝藻项目总览](/semantic/entities/projects/cyanobacteria-water-bloom-vision.md)，将MBAUNet由启动中改为完整结果，接入五级分割新轮次与SAM3入口；把“第二模块未确定”的旧当前表述更新为14日已明确的两条主线，并保留历史日期和方向变化。具体标签、实验数字和学业决定继续分别由原主题页维护。目录与长篇候选沿用现有分组，本轮未发现需要为这些新增信息拆出独立主题的结构变化；导航、OKF及检索按Using Wiki同步。

本轮公开读取CVAT标注指南作方法参照。未全量回查Codex、飞书活动或PR，未重新打开论文和标准全文；标准相关内容按已读调研页归因。具体缺口为A01/B02新真值与0／1局部判据、重标后的统一标签版本及质量、实际逐图用时、选区保护范围的本人直接答复、完整开题骨架及题名。13日尚待的旧分类队列后续、六体裁实际成文和Yard日常使用反馈本日未覆盖。状态与通知回执由既有S3日状态保存，材料准备后结束本轮，待本人择时接续。
