---
type: Note
title: 2026-11-22 复盘准备：追查专家退化机制，明确开题表达层次
description: 恢复蓝藻标签复核、专家与路由诊断、开题修订和实际操作反馈，连接此前改进并保存待聊位置
status: draft
tags: [daily-review, personal-reflection]
generated:
  by: agent:jarvis
  at: "2026-12-15T20:22:15+08:00"
sources:
  - id: preparation-conversation
    resource: conversation://codex/01a203e1-57ca-7fd0-bbd7-2fffd59b8307
    author: process:codex
  - id: previous-preparation
    resource: /episodic/2026/11/21/days/review.md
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
  - id: classification-training
    resource: /semantic/entities/projects/cyanobacteria/classification/overview.md
    author: agent:jarvis
  - id: classification-review
    resource: /semantic/entities/projects/cyanobacteria/annotation/workspace.md
    author: agent:jarvis
  - id: expert-cause-analysis
    resource: /episodic/2026/11/22/experiments/cyanobacteria/classification/diagnostics/expert-generalization-20261122.md
    author: agent:jarvis
  - id: minority-and-label-analysis
    resource: /episodic/2026/11/22/experiments/cyanobacteria/classification/diagnostics/minority-labels-20261122.md
    author: agent:jarvis
  - id: router-validation
    resource: /episodic/2026/11/22/experiments/cyanobacteria/classification/routing/nima-final-validation-audit.md
    author: agent:jarvis
  - id: router-probes
    resource: /semantic/entities/projects/cyanobacteria/experiments/nima-router-probes.md
    author: agent:jarvis
  - id: scene-baseline
    resource: /semantic/entities/projects/cyanobacteria/experiments/nima-scene-direct.md
    author: agent:jarvis
  - id: date-oof-design
    resource: /archive/records/semantic/entities/projects/cyanobacteria/experiments/nima-oof-pilot-20261122.md
    author: agent:jarvis
  - id: date-oof-current-run
    resource: /semantic/entities/projects/cyanobacteria/experiments/nima-date-oof-a10024.md
    author: agent:jarvis
  - id: grading-references
    resource: /semantic/entities/projects/cyanobacteria/annotation/reference-stars.md
    author: agent:jarvis
  - id: annotation-collaboration
    resource: /semantic/entities/projects/cyanobacteria/annotation/multiuser.md
    author: agent:jarvis
  - id: yard-paste
    resource: /semantic/entities/projects/codex-yard/interaction-fixes-2026-11.md
    author: agent:jarvis
  - id: yard-rendering
    resource: /semantic/entities/projects/codex-yard/markdown-rendering.md
    author: agent:jarvis
  - id: diagnosis-feedback
    resource: /archive/records/semantic/entities/projects/lifekernel/jarvis-assistant.md
    author: agent:jarvis
  - id: notes-snapshot
    resource: git://lifekernel/5615c63c102da4d19f2d900e39b672270ba9a148/wiki/
    author: project:lifekernel
  - id: stacking-reference
    resource: https://scikit-learn.org/stable/modules/generated/sklearn.ensemble.StackingClassifier.html
    title: 使用交叉验证预测训练上层模型的通用做法
  - id: grouped-fold-reference
    resource: https://scikit-learn.org/stable/modules/generated/sklearn.model_selection.GroupKFold.html
    title: 按组隔离交叉验证的通用做法
---

# 2026-11-22 复盘准备

回看窗口为北京时间 **2026-11-21 23:30至2026-11-22 23:30，含开始、不含结束**，由 `daily_review.py plan` 确定。实际阅读范围为 **selected**。本页为待聊草稿，本轮尚无本人复盘补充、收尾或新增建议采纳。下文“你”指汤少坤；实验、实现和部署结果引用各页中的助手执行记录，分析与建议归于Jarvis。

昨天的待聊重点是改标依据、同口径比较和工具接手体验。今天有两项实质推进：你要求专家诊断继续追到形成现象的具体机制，并用看图判断纠正了旧标签假设；开题稿则在吸收这些研究问题后，经过你反馈重新收紧到评委需要理解的层次。工具也继续沿真实操作修订。已有记录足以恢复这些变化，主观体验和导师反馈仍待本人补充。

## 专家诊断：追到参数更新，也追到评价标签

讨论专家效果时，你指出Jarvis“抓不到本质”，用内存不足还要继续追查是否由代码错误造成作比喻。你随后以“OK，改”批准将因果追查与处理验证写入活动指令。这使本轮协作要求具体到了：解释现象怎样形成，并通过干预或运行证据检查解释。[本人反馈与批准](/archive/records/semantic/entities/projects/lifekernel/jarvis-assistant.md#已确认原则)

助手在补查时用同一批低对比验证图测试替换已保存的模型组件后的效果。按旧v1.1.1标签，保持第15轮其他权重，只把特征融合层换回第3轮，重度认对数由30/54恢复到44/54；该层按骨干20倍学习率更新，早停时学习率仍约为峰值91%。后续按v1.1.3及口头复核两种口径评分，融合层回退均降低了有序误差。**Jarvis的判断：本轮已找到一个可干预的训练环节，后续正式训练可以围绕它检验配方。** 本次组件替换定位到该层整体，学习率调整的长程收益继续由独立训练比较。[实现与模块替换](/episodic/2026/11/22/experiments/cyanobacteria/classification/diagnostics/expert-generalization-20261122.md#后期退化的实现定位11月22日补查)、[新标签下的复核](/episodic/2026/11/22/experiments/cyanobacteria/classification/diagnostics/minority-labels-20261122.md#三张差异足以改变模型排名)

你还提出重度来源不足的直觉，逐张查看四张大图后，判断它们都是“中度，但是是比较严重的中度”，随后明确v1.1.3已改标完成。14:16冻结的版本相对v1.1.2改级111张，其中三张图的口头判断仍与数据库继承值不同。它们处于“人工4、模型也预测4、本轮未重新保存”的一致组，按分歧筛选会跳过这类图片。固定第3／15轮预测，仅补入这三张口头判断，F1排名就发生翻转；两种当前口径的Macro-MAE都仍偏好早期。[版本与本人说明](/archive/records/semantic/entities/projects/cyanobacteria/annotation/history/workspace-20261113-22.md#v113-nima复核版2026-11-22已上线且本人确认改标完成)、[继承机制及排名变化](/episodic/2026/11/22/experiments/cyanobacteria/classification/diagnostics/minority-labels-20261122.md#标签问题为什么会被迭代复核保留)

**Jarvis据此更新昨天的判断：下一轮标签复核需要覆盖人工与模型一致的3／4级边界图。** 今天已出现双方共同延续旧判据的具体案例，单看分歧图会留下这类问题。正式标签继续以本人工作台中的冻结版本为准，口头判断作为独立评分口径保留；本轮复盘没有代改数据库，也未把其余一致图片推定为误标。

少数类问题也有了更具体的作用路径。新标签下59张重度训练来源中49张集中在两日。固定状态的梯度实验显示，反频率加权增加含重度批次的梯度及裁剪比例；冻结图像编码器的三种子短程适配中，仅取消裁剪、或改用均衡抽样与单位权重，平均Macro-MAE分别下降14.06%、14.64%。同为30张的日期覆盖对照方向不稳定。当前可优先检验抽样与更新设置，全骨干正式训练的效果仍留待验证。[梯度机制、配对对照及适用范围](/episodic/2026/11/22/experiments/cyanobacteria/classification/diagnostics/minority-labels-20261122.md#少量数据怎样与训练更新发生作用)

昨天尚未结束的v1.1.2原图训练已于今日凌晨25轮早停，双best独立复验完成。F1 best为第19轮88.6787%；统一按v1.1.2标签评分，旧模型第13轮为90.6912%。这接续了昨天保留同版标签对照的建议，评分变化和重训效果已有可分别检查的参照。[完成结果与统一标签比较](/semantic/entities/projects/cyanobacteria/experiments/classification-v112-nima.md#训练完成与双best独立验证2026-11-22-0113)

## 路由：用简单基线确定下一轮需要解释什么

15:26的正式NIMA队列已结束。在v1.1.1的6,390张开发验证变体上，默认路由F1为77.63%，pooled单模型为77.79%；冻结场景探针接同名专家达到79.49%，且每图同样只运行一位专家。单换期望遗憾损失的三种子结果接近原配方，直接软融合降低了F1。**Jarvis的判断：当前值得优先查清的是效用监督如何影响选择，简单场景基线已提供了具体比较对象。** 专家收益、路由收益及合成场景识别能力分别沿各自指标解释。[正式导出](/episodic/2026/11/22/experiments/cyanobacteria/classification/routing/nima-final-validation-audit.md)、[简单基线及来源限制](/semantic/entities/projects/cyanobacteria/experiments/nima-scene-direct.md#场景识别与最终水华等级)、[损失、抽样与融合对照](/semantic/entities/projects/cyanobacteria/experiments/nima-router-probes.md)

新先导实验让见过与未见过目标日期的教师，在相同460个来源上生成监督，再比较路由。你随后指定本轮六位临时教师统一在A100用物理batch 24从公共权重重训，停用3090，旧检查点保留。22:14记录中已启动新队列，尚无最终对比成绩；本轮限定一组日期，后续是否扩展继续按原判据处理。[冻结设计](/archive/records/semantic/entities/projects/cyanobacteria/experiments/nima-oof-pilot-20261122.md)、[本人算力选择与当前运行入口](/semantic/entities/projects/cyanobacteria/experiments/nima-date-oof-a10024.md)

这项设计可借鉴已有的折外预测做法：scikit-learn的Stacking用交叉验证预测训练上层模型，GroupKFold避免同组数据分属训练集和验证集。本项目据拍摄日期组织教师未见的监督来源，是对这项通用原则的具体应用；当前先导实验的收益仍由本轮对照回答。[Stacking官方说明](https://scikit-learn.org/stable/modules/generated/sklearn.ensemble.StackingClassifier.html)、[GroupKFold官方说明](https://scikit-learn.org/stable/modules/generated/sklearn.model_selection.GroupKFold.html)

## 开题：研究问题逐渐具体，表达层次也在收紧

相较昨天的七部分完整稿，今天你把正文统一到五章、两张黑白技术路线图和33篇文献，并要求把有序分级用于专家训练、按实际识别表现构造选择监督。随后你又指出第3、4章过于强调细节，纳入过多近期讨论；助手据此删去公式、细分代价和运行测量展开。最后两轮语言修改面向水利、环境或遥感背景评委，解释图像块、折外验证和软标签等术语，压缩抽象总结与防御性表述。第5章的2026.10—2028.06进度为拟议安排。[本人逐轮反馈与当前候选稿](/semantic/entities/projects/hhu-masters-research-planning.md#当前阶段)

**Jarvis的理解：今天开题写作中形成了更明确的取舍标准——让评委看清两项问题、总体方法和预期能力。** 近期实验中的机制有助于提出研究问题，具体操作展开则按开题读者的需要取舍。这接续了你6日认可的从实际问题出发，也推进了8日形成导师讨论材料的目标。当前五章稿待本人审阅，总题名与导师对两项贡献独立性的反馈仍未确认；拟议进度按学校培养节点继续核对。[此前认识与已采纳目标](/semantic/entities/projects/hhu-masters-research-planning.md#方向形成过程)、[培养节点](/semantic/entities/projects/hhu-masters-research-planning.md#培养约束与待确认日期)

## 工具：把真正影响判断的画面和恢复路径补齐

参照图的密集边线曾遮住小区域。你先指出边线过粗，随后要求悬停放大、五类全部展开，并最终改成与分割同色的半透明选区、共用透明度控件。17:38记录显示已在五个正式分割版本切换。管理员跨成员改标也在16:16上线，沿原任务归属操作并记录实际操作者。[参照反馈与显示机制](/semantic/entities/projects/cyanobacteria/annotation/reference-stars.md#小区域边线遮挡修订11月22日1644已上线)、[最新覆盖显示](/semantic/entities/projects/cyanobacteria/annotation/reference-stars.md#复用分割配色的半透明选区11月22日1738已上线)、[管理员改标](/semantic/entities/projects/cyanobacteria/annotation/multiuser.md#管理员跨成员改标2026-11-22已上线7860)

Yard补上四张临时原图链接与图片放大，使当天看图判断有了可用入口；长文本卡片也接入上传、预览、移回输入框及草稿恢复。首次发布后，正式新建对话页刷新仍丢失卡片显示，原因是已选项目异步恢复时清空附件上下文，而原恢复只在编辑器挂载时运行；21:58的补修等待目标项目就绪并随归属变化恢复附件。[原图入口](/semantic/entities/projects/codex-yard/markdown-rendering.md)、[长文本恢复机制与正式复验](/semantic/entities/projects/codex-yard/interaction-fixes-2026-11.md#长文本粘贴与side-chats标题2026-11-22已部署8765)

**Jarvis的判断：这些反馈进一步明确了真实入口验收要覆盖的条件。** 看参照时需要保留小区域纹理，新建对话时需要带着已选项目刷新；这些状态会直接影响接手。当天已有正式页面复验，个人逐图总用时及跨设备持续使用体验尚无新记录。

## 已有改进的后续与待聊位置

| 已认可方向 | 本日证据与后续验证 |
| --- | --- |
| 追查造成现象的具体机制，并验证处理 | 本人今日批准写入活动指令；同日补查已有模块替换、梯度及训练对照。此次深入由本人反馈触发，后续由Jarvis在下一次诊断主动做到，并按真实任务反馈检查是否仍需重复提醒。[本人批准](/archive/records/semantic/entities/projects/lifekernel/jarvis-assistant.md#已确认原则) |
| 交付先讲通完整任务，动手前说明计划和做法 | 参照显示与长文本恢复经过真实使用路径修正。Jarvis下一次相关交付从既有选区、当前项目和刷新状态走到结果，继续观察本人能否直接接手。[4日认可](/episodic/2026/11/04/days/review.md#已认可的改进与后续验证)、[12日补充](/episodic/2026/11/11/days/review.md#11月12日续聊概述需要用具体经历解释) |
| 按操作、等待和返工合计用时评价标注改进 | 当前提供了更清楚的参照和直接改标入口，可比的人工全程用时仍缺。Jarvis在下一次自然使用反馈时恢复实际效果，保留待验证状态。 |
| 形成可与导师讨论的第二点材料 | 已有五章开题候选，较此前待形成材料前进一步。Jarvis沿原分工整理问题、数据和独立贡献，本人决定方向，导师意见继续等待已有材料补足。 |

本轮建议聚焦两项：下次3／4级复核同时抽查人工与模型一致组，并保存判级理由；比较实验时继续固定标签、来源和推理预算，用简单基线检验增加训练环节的收益。两项为Jarvis建议，尚未记为本人新增决定。

**接续位置：** 优先围绕四张“中度偏重”样例，恢复本人区分中度与重度时实际看的依据，再接参照展示是否帮助判断。相关图片和已说过的判级直接复用；随后可聊开题删减细节的标准与接手体验。本轮没有新增生活、精力、关系或情绪的本人陈述，感受与作息留待本人补充。

## 实际阅读范围与Wiki整理

准备主机为ThinkPad，位置 `/home/Shaokun.Tang/Projects/LifeKernel`、`main`。定位快照为 `5615c63c102da4d19f2d900e39b672270ba9a148`；同时查看已有工作区修改以识别候选，未把其他任务的未完成修改纳入提交。事件按正文日期归属，读取与编辑发生于窗口闭合后。

| 实际阅读对象 | 范围与用途 |
| --- | --- |
| 21日草稿、4日认可改进、11日页中的12日补充 | 恢复昨天的判断、既有分工和本人反馈；后两页只读相关段落 |
| 学业规划 | 选读当前阶段、方向形成与培养约束，恢复本人反馈、拟议安排和未确认事项 |
| 分类训练、分类复核 | 选读v1.1.2完成与统一标签比较、逐轮复核及v1.1.3，观察时点分别为10:09与14:16等原记录时间 |
| 专家原因诊断、少数类与标签复核 | 前者全文；后者从本人复核、版本冻结读至新18组结果与适用范围，保留旧标签和新标签区别 |
| 路由正式审计、遗憾与融合、场景直连、单次日期折外设计及A100记录 | 选读正式开发验证、监督来源、基线与诊断；读取冻结设计和22:14的算力记录，最终成绩仍缺 |
| 标注协作、参照、Yard交互及渲染 | 选读本窗口管理员改标、当前选区和今日参照修订、长文本及首页草稿补修、图片和上标等发布记录 |
| Jarvis演进 | 恢复今日本人对根因诊断的反馈与批准；未将当日所有后续变化归因于修改指令 |

浏览全库943篇Markdown的目录、篇幅、状态及窗口内Wiki更新线索，再按以上主题取材。**本日整理：** [单次日期折外实验页](/archive/records/semantic/entities/projects/cyanobacteria/experiments/nima-oof-pilot-20261122.md)原来仍将R740队列和每5分钟回传写成当前状态；现已改为历史启动记录，当前运行统一指向[A100与batch 24页面](/semantic/entities/projects/cyanobacteria/experiments/nima-date-oof-a10024.md)，保留原分组与配方。其他长页按主题选段，本轮未发现需要据现有证据继续拆分的直接相关内容，其他任务现场保留。

本轮未回查原始Codex线程、飞书工作活动或PR，未实时访问训练机、标注服务、星曜或实体Pad。已登记来源的实际覆盖为上述selected阅读，材料之外的工作经历继续留空；导师意见、正式长程配方效果、A100最终对照、真实逐图用时和本人体验为具体缺口。两份公开官方文档只用于核对通用方法，不作为个人经历。S3保存本页指针、待聊状态和幂等通知回执，后续在同页续聊。
