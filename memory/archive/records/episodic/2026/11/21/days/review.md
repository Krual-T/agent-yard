---
type: Note
title: 2026-11-21 复盘准备：校准分级与实验比较，收拢开题主线
description: 恢复蓝藻标签迭代、NIMA比较、开题范围调整和工具使用反馈，保存初步判断、已有改进后续与待聊位置
status: draft
tags: [daily-review, personal-reflection]
generated:
  by: agent:jarvis
  at: '2026-11-21T23:40:33+08:00'
sources:
  - id: preparation-conversation
    resource: conversation://codex/01a1feba-daab-7023-b735-20208d3c15a4
    author: process:codex
  - id: previous-preparation
    resource: /episodic/2026/11/17/days/review.md
    author: agent:jarvis
  - id: accepted-improvements
    resource: /episodic/2026/11/04/days/review.md
    author: agent:jarvis
  - id: collaboration-feedback
    resource: /episodic/2026/11/11/days/review.md
    author: agent:jarvis
  - id: graduate-planning
    resource: /semantic/entities/projects/hhu-masters-research-planning.md
    author: agent:jarvis
  - id: classification-iteration
    resource: /semantic/entities/projects/cyanobacteria/annotation/workspace.md
    author: agent:jarvis
  - id: classification-training
    resource: /semantic/entities/projects/cyanobacteria/classification/overview.md
    author: agent:jarvis
  - id: routing-analysis
    resource: /episodic/2026/11/22/experiments/cyanobacteria/classification/routing/version-and-gain-analysis.md
    author: agent:jarvis
  - id: segmentation-operations
    resource: /semantic/entities/projects/cyanobacteria/annotation/segmentation-editor.md
    author: agent:jarvis
  - id: grading-references
    resource: /semantic/entities/projects/cyanobacteria/annotation/reference-stars.md
    author: agent:jarvis
  - id: yard-interaction
    resource: /semantic/entities/projects/codex-yard/interaction-fixes-2026-11.md
    author: agent:jarvis
  - id: yard-scheduling
    resource: /semantic/entities/projects/codex-yard/independent-scheduling.md
    author: agent:jarvis
  - id: yard-loading
    resource: /semantic/entities/projects/codex-yard/conversation-load-timeout.md
    author: agent:jarvis
  - id: yard-rendering
    resource: /semantic/entities/projects/codex-yard/markdown-rendering.md
    author: agent:jarvis
  - id: xingyao-runtime
    resource: /semantic/entities/infrastructure/dcf-xingyao-yard.md
    author: agent:jarvis
  - id: notes-at-window-end
    resource: git://lifekernel/3afbee60e7a5ab12cd4a6a5c2549bff6c457ac88/wiki/
    author: project:lifekernel
  - id: notes-before-window
    resource: git://lifekernel/8d361f5f87a98fbc2622728354f04247ed775989/wiki/
    author: project:lifekernel
  - id: independent-evaluation-reference
    resource: https://scikit-learn.org/stable/common_pitfalls.html#data-leakage
    title: 测试数据与模型选择分离的通用原则
---

# 2026-11-21 复盘准备

回看窗口为北京时间 **2026-11-20 23:30 至 2026-11-21 23:30，含开始、不含结束**，由 `daily_review.py plan` 确定。实际阅读范围为 **selected**。本页保存准备分析，等待本人择时续聊；本轮尚无本人复盘补充、收尾或新增改进采纳。下文“你”指汤少坤，解释和建议归于 Jarvis，执行及测量结果按来源中的助手记录引用。

今天值得理解的变化集中在三个地方：你把“哪些图容易错”变成了可逐轮回看的复核流程；开题的两项工作开始由应用问题来组织；工具交付则继续经过真实操作纠正。三条线都在把判断落到具体对象上，接下来最需要补足的是分级修订的依据、同口径实验比较，以及本人实际接手后的效果。

## 蓝藻：复核流程明确了，训练比较也出现了新的条件

17日准备时，轻／中度边界和整图等级的含义仍是重点。今天你明确要求逐步迭代，逐张判断“是我标错还是模型认错”，并要求记录流程。工作台固定上一版人工标签及 NIMA 预测，按两者分歧筛图，人工决定后写入新版本；旧标签、预测及修改历史继续保留。这让一次改标可以回到具体版本和图像检查。[本人确认的迭代流程](/archive/records/semantic/entities/projects/cyanobacteria/annotation/history/workspace-20261113-22.md#分类标签与模型的逐轮迭代2026-11-21本人确认)

你随后确认 v1.1.2 复核完成并要求重训 NIMA。18:17 冻结快照显示，754张分歧图全部复核，其中400张改类；训练、验证和测试分别有178、67、77张标签变化。训练沿原日期划分，验证仍为相同710张图。22:53的最后已读观察为完成17轮，当前双best均在第13轮：Macro-F1 87.1306%、Macro-MAE 0.102491；继续跟进至20轮，正式训练尚未结束。[冻结、训练及观察时点](/semantic/entities/projects/cyanobacteria/experiments/classification-v112-nima.md)

**Jarvis的判断：这轮复核已经改变了评分依据，解释重训效果需要把标签变化单独算清。** 两版各按自己的标签计分时，新版第13轮 F1 比旧版同期高4.5252个百分点；复用旧模型同一份预测、统一按 v1.1.2 标签计分，旧模型 F1 为90.6912%，高于新版当前最佳87.1306%。67张验证修订中，58张改为旧模型预测类别，旧模型得分因而也随标签修订提高。当前证据支持新版较早取得较高的本版验证分数；重训的净收益继续用同版标签比较，最终成绩等训练结束后读取。[统一标签重计分](/semantic/entities/projects/cyanobacteria/experiments/classification-v112-nima.md#旧版第13轮按v112标签重计分)

这里最有价值的未知是：400张改类中，明显误标修正、整图汇总规则调整和合理邻级取舍各占什么位置。若主要是明显误标，接下来可继续用分歧图集中纠错；若主要是口径变化，则需要先把典型与临界样例及理由写清，再解释不同版本的成绩。上述是待区分的解释，现有记录未给出这种分类，也未评价本人改标是否正确。

本轮全量预测曾包含既有测试来源，人工复核也参考了这些预测。原训练页已保留这一暴露背景；本轮训练没有新增测试推理。后续研究报告应继续披露标签修订过程，独立泛化结论需要另有未参与迭代的数据支持。模型选择与测试评估分开是常见处理原则；本日没有新增数据、重划集合或启动验证。[实际暴露记录](/semantic/entities/projects/cyanobacteria/experiments/classification-v112-nima.md)、[通用评估原则](https://scikit-learn.org/stable/common_pitfalls.html#data-leakage)

方法筛选也已有具体取舍。14:11已读记录中，六项损失完成独立验证，NIMA的最佳F1为82.6054%，CORN的最佳Macro-MAE为0.157393，分别领先所比较方法的相应指标。你决定后续专家与路由只选 NIMA；暗光专家出现训练改善、验证回落后，你要求停止暗光并接续其他场景。当天复算的旧 v1.1 路由仍略落后于 pooled，新 v1.1.1 NIMA 路由尚未开训。版本、场景和选模标准需要随结论保留，后续用匹配的 pooled 检查增加路由的收益。[损失筛选与本人选择](/semantic/entities/projects/cyanobacteria/experiments/classification-v111-losses.md#v111八项有序损失对照2026-11-21)、[专家停止与接续](/semantic/entities/projects/cyanobacteria/experiments/classification-v111-nima-experts.md#v111-nima场景专家与路由2026-11-21)、[旧路由复算](/episodic/2026/11/22/experiments/cyanobacteria/classification/routing/version-and-gain-analysis.md)

## 开题：两项工作的应用问题更清楚了，具体方法仍保留研究空间

窗口开始前的版本把 MAE 聚焦到分割，第二点围绕水华程度有序识别。21日你要求题目覆盖分类和分割，恢复第一项中分类 MAE 的研究空间，并明确其最终采用与否仍取决于后续效果；第二项回应前一日讨论的水利监测需求，研究水华程度分级。助手据此交付新的七部分 Markdown 完整稿。建议题名为“基于无人机遥感影像的蓝藻水华视觉感知与分级方法研究”，尚待本人和导师审阅。[当前要求、交付与此前取舍](/semantic/entities/projects/hhu-masters-research-planning.md#当前阶段)

**Jarvis的理解：第二点已有更具体的立足点——水利监测需要怎样的程度信息，现有图像方法如何表达和判断。** 这接续了你6日认可的从实际问题出发，也推进了8日“形成能与导师讨论的材料”的目标。与此同时，你保留分类 MAE 的研究空间，使题名能够覆盖后续实验选择。完整稿已经提供讨论材料，导师对两项工作独立性、题名和研究范围的反馈仍是缺口；现有记录未见这次完整稿已获导师认可。

开题中的应用依据、拟研究内容和已取得实验结果应继续分别表述。今天对背景段落和引用格式的具体反馈已有修改记录；研究方法及收益仍按拟议或实际实验状态书写。下一次相关讨论，由 Jarvis 沿既有分工把完整稿压成能讲清两项问题、数据与贡献的简要说明，再接本人和导师的意见。[既有分工与本轮反馈](/semantic/entities/projects/hhu-masters-research-planning.md)

## 工具：真实操作揭示了交付验收遗漏的位置

分割工具今天补上局部画笔、锁定和参照，但初版又引入了同级分区合并展示、选择与显隐分离。你指出聚类确认后分区入口减少、取消勾选后仍有覆盖层，助手随后恢复独立分区，以及“勾选即显示、取消即隐藏”的约定。判级参照已在全部分割版本上线；你进一步指出应直接使用当前选区，该修订已验收，窗口末仍等待 v1.2 第45张保存关闭后切换。[反馈、修复与发布](/semantic/entities/projects/cyanobacteria/annotation/segmentation-editor.md)、[参照的正式范围与待切换修订](/semantic/entities/projects/cyanobacteria/annotation/reference-stars.md)

Yard也出现了同类差距：星曜后端真实轮次曾能返回结果，网页发送仍被错误的认证判断拦住；补验网页点击发送后才完成这条路径。Windows 与 WSL 共用后端后，附件又需要跨文件系统交接；19:09部署后已记录正式入口识图与网页失败重试验证，原版 Windows App 的实际粘贴界面仍有单独验收缺口。23:12隐藏常驻切换完成，可见终端窗口消失，整机重启后的自启效果仍待观察。[星曜各阶段证据与限制](/semantic/entities/infrastructure/dcf-xingyao-yard.md)

**Jarvis的判断：助手需要把本人已经在用的操作约定，作为验收的起点。** 对已选区域设置参照，应从已有选区进入；对网页发送，应从输入框点发送走到回复；显示、修改和保护的作用也应沿既有规则检查。今天这些返修明确暴露了助手初版检查的遗漏。后续由 Jarvis 沿实际入口完成操作并核对既有约定，观察本人是否仍需指出这些基本路径；本人因此减少了多少返工，目前没有用时记录。

另外，Yard本机已部署历史先显示、恢复与后台记录分别推进及并发请求合并，记录的本机浏览器点击显示历史为365毫秒，其他设备体感沿各自条件观察。日程入口与旧项目ID映射已修复，18—20日的每日准备失败记录继续保留，未补跑；21日22时的 Markdown／Mermaid 等渲染修订完成隔离验收，正式服务当时仍待更新。本页按这些交付阶段解释，数量不作为个人成果或效率证据。[会话加载](/semantic/entities/projects/codex-yard/conversation-load-timeout.md)、[调度故障与恢复](/semantic/entities/projects/codex-yard/independent-scheduling.md)、[渲染修订](/semantic/entities/projects/codex-yard/markdown-rendering.md)

## 已有改进的后续与接续位置

| 已认可方向 | 本日后续与下次验证 |
| --- | --- |
| 交付讲通完整任务；执行前说明计划和做法 | 本日网页发送、分区显隐及当前选区入口仍需本人纠正。Jarvis下次从本人实际入口演示到结果，检查能否直接接手、是否仍需补问。[4日认可](/episodic/2026/11/04/days/review.md#已认可的改进与后续验证)、[12日补充](/episodic/2026/11/11/days/review.md#11月12日续聊概述需要用具体经历解释) |
| 按操作、等待、返工合计用时评价标注改进 | 局部笔刷、锁定和参照已具备对应操作；现有单次技术计时尚缺人工修订全程对照。Jarvis在下一次自然使用反馈中恢复总用时与判级过程，继续保留待验证状态。 |
| 形成能与导师讨论的第二点材料 | 21日已有完整开题稿，较17日待形成材料前进一步。Jarvis沿原分工组织问题、数据与独立贡献，本人决定研究方向；导师审阅结果待后续回看。 |

本轮建议聚焦两项：标签迭代后保留同版标签的新旧模型对照，并积累改标理由；工具交付沿实际入口检查既有操作约定。第一项为本轮建议，尚无新增采纳；第二项接续已有交付改进要求。没有据此启动训练、改标或变更服务。

**接续位置：** 优先聊这轮人工复核中最常见的改标理由，区分明显误标与分级口径调整，再理解参照样例该怎样帮助判断。也可接开题两项工作的独立性或工具接手体验。已有经历直接复用，本轮没有新增生活、精力和关系感受的本人陈述。

## 实际阅读范围与 Wiki 整理

准备主机为 ThinkPad，位置 `/home/Shaokun.Tang/Projects/LifeKernel`、`main`。材料快照为 `3afbee60e7a5ab12cd4a6a5c2549bff6c457ac88`；定点读取窗口前版本 `8d361f5f87a98fbc2622728354f04247ed775989` 中的学业规划及训练状态。17日草稿和 W46周草稿用于恢复此前判断，4日已认可改进与11日页中的12日补充用于回看约定。18—20日没有新日草稿；本次仅准备最近闭合日，不补齐停顿日期。

浏览全库928篇 Markdown 的目录、篇幅、状态及日期线索，以窗口内 Wiki 更新路径定位候选，按正文事件日期归属。重点选读蓝藻工作台的逐轮复核、当前标签与版本，分类 v1.1.1／v1.1.2、CORAL诊断、旧路由复算，分割本日操作与参照，学业规划当前阶段及方向历史，以及 Yard 本日交互、调度、加载、渲染和星曜部署。长项目页按主题与日期选段，未声明全页或全来源阅读。通用评估原则另作一次公开资料核查，依据与个人经历分开。

**本日 Wiki 整理：** 将分类训练页中11月19—21日的旧 v1.1 划分、测试、专家、路由与 pooled 记录完整移入[v1.1实验历史](/semantic/entities/projects/cyanobacteria/experiments/classification-severity-v11.md)，原页保留入口，继续承接 v1.1.1 与 v1.1.2。迁移修正了相对链接、跨页锚点及旧“当前训练”标题；原始结果、范围更正、选择过程和产物位置保留，来源固定到拆分前提交。其余长参考页及其他任务未完成修改保留，导航、OKF校验与检索按 Using Wiki 同步。

本轮未回查原始 Codex 对话、飞书工作活动或 PR 差异，也未实时访问训练机、标注服务、星曜或实体 Pad。实验及部署状态按各页观察时点引用；22:53之后训练进展、渲染修订的后续发布、当前选区参照的后续切换、导师反馈及主观体验继续留待后续材料。S3保存本页指针、selected范围及通知回执，本页保持待聊。
