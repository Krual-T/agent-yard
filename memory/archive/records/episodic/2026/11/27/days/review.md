---
type: Note
title: 2026-11-27 复盘准备：重标后的判断依据、过曝对照与预算纠正
description: 接续v1.6重标、固定权重重评分与水面过曝实验，回看800步预算误配及Pad恢复范围，保存初步分析和待聊位置
status: draft
tags: [daily-review, personal-reflection]
generated:
  by: agent:jarvis
  at: "2026-12-15T20:19:17+08:00"
sources:
  - id: preparation-conversation
    resource: conversation://codex/01a21da0-c621-7173-8fc8-5a847db189d1
    author: process:codex
  - id: previous-preparation
    resource: /episodic/2026/11/26/days/review.md
    author: agent:jarvis
  - id: accepted-improvements
    resource: /episodic/2026/11/04/days/review.md
    author: agent:jarvis
  - id: segmentation-state
    resource: /semantic/entities/projects/cyanobacteria/segmentation.md
    author: agent:jarvis
  - id: annotation-snapshot
    resource: /episodic/2026/11/27/investigations/cyanobacteria-segmentation-v16.md
    author: agent:jarvis
  - id: annotation-workspace
    resource: /semantic/entities/projects/cyanobacteria/annotation/workspace.md
    author: agent:jarvis
  - id: labels-and-versions
    resource: /semantic/entities/projects/cyanobacteria/data/labels-and-versions.md
    author: agent:jarvis
  - id: foreground-ssl
    resource: /episodic/2026/11/27/experiments/cyanobacteria-v15-foreground-ssl.md
    author: agent:jarvis
  - id: dual-head-explanation
    resource: /episodic/2026/11/27/experiments/cyanobacteria-dual-head-config-code.md
    author: agent:jarvis
  - id: core-boundary-diagnosis
    resource: /episodic/2026/11/27/experiments/cyanobacteria-v16-dual-jump-blr.md
    author: agent:jarvis
  - id: solar-glint-experiment
    resource: /episodic/2026/11/27/experiments/cyanobacteria-v16-fold0-solar-glint.md
    author: agent:jarvis
  - id: old-versus-a-diagnosis
    resource: s3://lifekernel/data/wiki/cyanobacteria/segmentation-v16/2026-11-27/old-vs-A-diagnosis.json?versionId=9a930dd7-d136-49d2-b740-10d2a4a5d7cd
    author: agent:jarvis
  - id: metric-definitions
    resource: /semantic/concepts/computer-vision/ordinal-segmentation-metrics.md
    author: agent:jarvis
  - id: pad-memory-pressure
    resource: /episodic/2026/11/27/investigations/pad6-memory-pressure.md
    author: agent:jarvis
  - id: remote-editing
    resource: /semantic/entities/infrastructure/device-mounts.md
    author: agent:jarvis
  - id: yard-outputs
    resource: /semantic/entities/projects/codex-yard/sidebar-thread-tree.md
    author: agent:jarvis
  - id: notes-location-snapshot
    resource: git://lifekernel/155fd0c979f69f490b2babfe36f990c6c731a14a/wiki/
    author: project:lifekernel
---

# 2026-11-27 复盘准备

回看窗口为北京时间 **2026-11-26 23:30至2026-11-27 23:30，含开始、不含结束**，由`daily_review.py plan`确定。实际阅读范围为 **selected**；本页保存准备材料、Jarvis初步分析和接续位置，目前尚无本轮复盘的本人补充或收尾。下文“你”指汤少坤；训练、实现和取证按来源归给执行助手，你的要求、实际标注与设备操作分别说明。

**Jarvis的初步判断：今天这条分割研究线，开始把标签修订、错误位置和具体外观条件分别带入方案选择。** 昨天留下的3级误报，本日接上全43张验证图复核、队列外修改核验和固定权重重评分；随后又用核心／边界拆账及过曝对照检验解释。与此同时，800步预算再次被旧配置覆盖，交付仍需要你纠正已说过的要求。研究依据更具体了，执行者主动承接要求的效果还需继续改进。[昨日接续](/episodic/2026/11/26/days/review.md)

## 重标之后，3级误报的解释发生了变化

11月26日23:57，工作台先上线5张误报图的重标队列；11月27日01:23，你要求扩展至三个验证日期的全部43张，助手保留原人工标签与模型预测。15:26冻结v1.6时，43张均恢复完成状态，待重标归零。你还补充队列外也改了图，助手因此逐张比较全部260张：47张有新保存、46张实际改级，其中34张在验证队列内、12张在队列外。快照仍是260张，线上继续编辑v1.5。[队列经过](/semantic/entities/projects/cyanobacteria/annotation/workspace.md#分割重标队列)、[全量差异核验](/episodic/2026/11/27/investigations/cyanobacteria-segmentation-v16.md)

固定旧双头Student第200步、同一43张输入和四向翻转推理，仅替换评分标签，含背景六类mIoU从 **60.54%变为65.33%**，严格五级从 **53.97%变为59.66%**。3级IoU由24.86%变为47.87%，查准率由27.49%变为60.48%。这些是标注修订后对同一预测的重新评价；模型权重保持。原始尺寸与1024×768派生标签也分别保存。[固定权重结果与复核条件](/episodic/2026/11/27/investigations/cyanobacteria-segmentation-v16.md#固定双头权重的六类miou)

**Jarvis据此维持昨天“优先复核过渡区域判级依据”的判断，并把接续问题缩小到你实际如何改级。** 模型与标签的部分分歧确实随人工复核变化，尤其是3级；目前材料尚缺典型区域改级的本人解释，例如哪些范围应整体归3级、哪些仍保留2／4级分区。人工复核曾查看模型预测，现有验证集也已多次参与选模，后续独立日期的表现继续单独评价。新的标签核验支持本轮诊断，长期泛化效果仍待后续实验。

另一个具体取舍是导出规模。助手提出额外2048×1536导出，你追问用途后取消；本次保留原尺寸主快照和兼容现有训练的1024×768派生数据。**Jarvis的理解：这次把额外产物与当前用途直接对齐了。** 原尺寸保存支持以后另选输入尺寸，当前训练继续使用已适配的数据；后续提高分辨率时再由真实实验需求决定。[尺寸与实际导出](/episodic/2026/11/27/investigations/cyanobacteria-segmentation-v16.md#原始尺寸和训练派生尺寸)

## 错分集中在哪里，开始改变实验投入方向

固定旧双头的水面错误拆账显示，半径8像素下 **85.09%的错分位于单一真实等级的核心区**。边界像素更容易错，但主要错误总量来自大片内部判级。随后两组各400步的纯监督对照中，固定Student四向翻转，分层边界松弛使严格五级mIoU **51.72%→51.61%**；3／4级改善，0—2级下降，五类平均没有获得收益。各组最高版本也低于旧权重59.66%。这使继续优先扩大边界容差的理由减弱。[核心／边界拆账与完整对照](/episodic/2026/11/27/experiments/cyanobacteria-v16-dual-jump-blr.md)

晚间的全量微调纯监督双头，则把水面过曝模拟作为A／B间的新增训练增强。两组均使用v1.6的217张训练、43张验证、1024×768整图，各完成400次成功更新。各组独立选出较高分版本后，结果如下；mIoU是各类区域重叠准确度的平均，严格五级计入水面与背景互判的错误，六类再把背景纳入平均。

| 固定v1.6评分条件下的候选 | 严格五级mIoU | 含背景六类mIoU | Macro-MAE，平均差几级 |
| --- | ---: | ---: | ---: |
| 旧Student第200步，四向翻转 | 59.66% | 65.33% | 0.27 |
| 无过曝A组Teacher第180步，原图 | 56.92% | 63.10% | 0.32 |
| 过曝B组Teacher第200步，四向翻转 | **60.52%** | **66.08%** | 0.30 |

B比A严格五级提高3.60个百分点，比旧权重提高0.86个百分点；同用Teacher四向翻转，A／B为56.77%／60.52%。指定五张强光图中四张改善，合并mIoU **56.45%→59.13%**，但#275下降12.65个百分点。与旧权重相比，B的4级IoU50.85%→60.78%，0级Recall85.60%→66.80%，Macro-MAE仍是旧权重较低。指标间的取舍和个别图退步都需要保留。[逐类与五图结果](/episodic/2026/11/27/experiments/cyanobacteria-v16-fold0-solar-glint.md)

**Jarvis的判断：围绕实际外观条件做增强，已得到比本轮边界松弛更有用的单折证据。** 这个判断限于当前配方、seed和已反复使用的Fold0；不同日期、重复训练及实际人工修订效果尚无新证据。旧权重与A的差距也受训练标签、学习率调度、采样和推理方式共同影响；同用原图时两者只差0.23个百分点。相关交叉复评已归入[实验页](/episodic/2026/11/27/experiments/cyanobacteria-v16-fold0-solar-glint.md#5-旧双头与无过曝-a-组的差距核对2222记录复盘时归并)，后续沿这些具体变量分析。

## 同样的预算问题再次出现，要求继承需要由交付者负责

本日你要求比较背景加0—4级的六分类与水面／等级双头，并指出背景没有五级间的有序关系。实现将背景单独学习，0级清水继续保留为前景。配置继承时，Jarvis却把“沿用此前半监督配置”恢复成最早40轮，覆盖了你已明确的800步。02:14启动的误配任务在你纠正后于03:21停止；03:36两组从共同初值按各800次成功更新重跑，06:20前均完成，分别用时81.14与82.39分钟。双头因一次混合精度溢出而跳过的更新已补足，最终为801次尝试、800次成功更新。[预算覆盖机制、修正与完成记录](/episodic/2026/11/27/experiments/cyanobacteria-v15-foreground-ssl.md)

这接续了昨天原定800步一度停在360步、由你指出后补跑的经过。**Jarvis的判断是：当前具体要求与历史配方的继承顺序处理失误，是这次返工的直接原因。** 修正后的按成功更新停止机制已经落到训练中；启动前由执行者核对本次最终预算、单位和停止条件，仍是下一次需要落实的动作。本日还没有你对纠正成本或交付理解的体验反馈，不能替你描述感受。

正确运行的双头最佳出现在第200步，此时未标损失权重仍为0；其后完成了全800步，最佳成绩保持在监督预热阶段。今天还整理了实际配置、Loss公式、训练／数据／评测代码和新旧标签矩阵，供继续核对。该文档增加了可回查的依据；是否让你更容易接手，留给真实阅读反馈。[双头配置与源码文档](/episodic/2026/11/27/experiments/cyanobacteria-dual-head-config-code.md)

## 设备与工具：恢复范围各自有具体证据

你反馈Pad自己的7860时通时断、Clash自行关闭，随后亲自重启并开启系统内存统计。助手取证发现内核低内存机制确实杀掉Clash，重启前`system_server`原生堆约 **4.14 GiB**；重启约四个半小时后为 **64—69 MiB**，Clash两进程仍从开机初期连续运行。但7860规则到05:39为 **stopped**，本机请求仍失败；隧道退出的直接触发、具体泄漏函数和长期增长过程继续待查。重启后的内存改善与转发恢复分别沿原问题核对。[Pad诊断及后续观测](/episodic/2026/11/27/investigations/pad6-memory-pressure.md)

你还明确采用本机编辑、对应远端执行的方式，先接入DATGS和蓝藻。助手建立三个SSHFS挂载入口，实测双向修改、原子保存和远端执行主机；Git、检索、构建、测试与训练继续在各自开发机完成。这个安排让本机编辑直接写回远端任务工作树，重复克隆移到备份；实际日常编辑体验仍待使用反馈。[挂载与执行边界](/semantic/entities/infrastructure/device-mounts.md)

窗口起始后的11月26日23:48，Yard按你的要求把Summary中Outputs的默认预览 **50项改为5项**，沿用`Show more`展开，正式8765及GitHub同步完成。该记录属于本次窗口，侧聊身份的26日10:41修复继续留在昨日复盘。实现及部署由助手执行，现有界面验收采用隔离后端，实际使用中的注意力收益还没有本人反馈。[五项预览交付与验收范围](/semantic/entities/projects/codex-yard/sidebar-thread-tree.md#outputs-五项预览2026-11-26)

## 既有改进的后续与接续位置

11月6日你认可过“交付先讲通完整流程”和“按逐图用时验证自动纠正”。本日接续如下：[本人认可及验证约定](/episodic/2026/11/04/days/review.md#已认可的改进与后续验证)

| 已认可的方向 | 本窗口后续与仍需验证的部分 |
| --- | --- |
| 由Jarvis讲清输入、过程、产出与交接 | 配置、Loss和源码交付更可回查；预算及额外导出的用途仍经你追问才纠正。下一次由执行者主动用最终配置讲通预算、数据和结果，观察是否仍需你补问已知事实。 |
| 用真实逐图总用时评价审核改进 | 本日有43张复核完成及标签差异记录，尚无可比的操作、等待和返工时间；继续在下一次自然使用时评价，由Jarvis负责整理测量与结果。 |

Jarvis本轮建议保留两项，**尚未记录为本人已采纳的新决定**：

1. 下一次选择分割配方时，由执行助手固定评分标签、指标与推理方式，结合0／3／4级取舍和#275的退步，说明采用哪个权重及适用条件；扩大日期或训练范围按当时授权执行，后续用独立日期和实际修订时间回看。
2. 下一次继承历史训练配置时，由执行者先核对本次最终预算、预算单位与停止条件，按成功更新数交付完成证据；在后续相关复盘检查同类覆盖错误是否再次需要你指出。

**下次优先从实际重标接着聊：** 选一处实际改级的典型过渡区域，连接你按范围判级的依据、这轮复核时模型预测的作用和实际操作负担；再接预算纠正及完整配置文档的阅读体验。此前待聊日期继续保留在原页。

## 实际阅读范围与Wiki整理

准备位置为ThinkPad `/home/Shaokun.Tang/Projects/LifeKernel`、`main`，定位时HEAD为`155fd0c979f69f490b2babfe36f990c6c731a14a`。用本窗口的Wiki更新路径发现候选，以正文事件时间确定归属；旧标签、昨日要求和11月6日认可作为历史背景。

- 完整阅读26日复盘草稿，读取4日“已认可的改进与后续验证”及后续反馈段。
- 完整阅读分割入口、工作台与标签版本页、v1.6调查、前景半监督、边界松弛和过曝实验记录；双头长文读取开篇至第2节前的训练配置及运行核对，浏览其余章节导航，未通读后半段源码。
- 完整阅读Pad诊断与挂载说明；读取Yard的Summary背景及Outputs五项预览段。旧模型与A的4,195字节交叉复评JSON完整读取；过曝完整结果JSON仅查看顶层与分组字段结构，没有把该文件计为已完整阅读。
- 浏览全库 **1,117篇Markdown** 的目录分布、篇幅和最近修改线索，重点核对当日复用主题。长篇协议、历史判断及完整源码按原独立用途保留；当天是周五，本次按每日整理范围执行。

本轮实质整理了三处：

- [分割入口](/semantic/entities/projects/cyanobacteria/segmentation.md)：前置v1.6当前候选及同口径成绩，把v1.5候选转入历史表，补齐重标队列已归零的时态，训练流水继续由实验页维护。
- [有序分割指标](/semantic/concepts/computer-vision/ordinal-segmentation-metrics.md)：归并严格五级、含背景六类、水面内等级和边界容差定义及固定预测示例，标明旧70张快照的适用范围。
- [过曝实验](/episodic/2026/11/27/experiments/cyanobacteria-v16-fold0-solar-glint.md)：接收原分割入口里的旧权重／A组差距分析。交叉复评原件进入固定S3版本并回读，`cmp`逐字节一致；本机原文件保留，供原任务继续使用。

没有回查原始Codex线程、飞书工作活动、DATGS开发机记录或PR，也没有实时查询R740、Pad、挂载与Yard。相关结果复用上述Wiki的运行记录；它们的观察时刻保留，当前在线状态另按实时读取。选读材料中未见本日新的生活、精力或感受陈述，DATGS业务进展及完整工作日覆盖也继续保留缺口。工作区已有的DATGS写作暂存、旧周判断及Jarvis指令修改保持原样。

本页以draft继续保存，S3仅登记文档指针、selected范围、待聊状态及每日通知回执；等本人明确收尾后再整理为完成记录。
