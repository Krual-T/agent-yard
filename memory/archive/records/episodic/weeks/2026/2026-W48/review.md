---
type: Note
title: 2026-W48 周复盘：判断依据更具体了，交付仍需要反复核对
description: 回看11月21至27日的蓝藻对照与重标、开题材料、DATGS构建交接及协作反馈，检查既有改进，保存待聊位置和周六Wiki整理结果
status: draft
tags: [weekly-review, personal-reflection]
generated:
  by: agent:jarvis
  at: '2026-11-28T10:06:27+08:00'
sources:
  - resource: conversation://codex/01a21fe1-808f-7391-ae46-520d7e9556d7
    author: process:codex
    title: 本次周复盘准备与续聊入口
  - resource: /episodic/weeks/2026/2026-W46/review.md
    author: agent:jarvis
  - resource: /episodic/2026/11/24/days/daily-weekly-catch-up.md
    author: agent:jarvis
  - resource: /episodic/2026/11/04/days/review.md
    author: agent:jarvis
  - resource: /episodic/2026/11/21/days/review.md
    author: agent:jarvis
  - resource: /episodic/2026/11/22/days/review.md
    author: agent:jarvis
  - resource: /episodic/2026/11/23/days/review.md
    author: agent:jarvis
  - resource: /episodic/2026/11/24/days/review.md
    author: agent:jarvis
  - resource: /episodic/2026/11/25/days/review.md
    author: agent:jarvis
  - resource: /episodic/2026/11/26/days/review.md
    author: agent:jarvis
  - resource: /episodic/2026/11/27/days/review.md
    author: agent:jarvis
  - resource: /semantic/entities/projects/cyanobacteria/experiments/nima-date-oof-a10024.md
    author: agent:jarvis
  - resource: /episodic/2026/11/24/experiments/cyanobacteria-185-fivefold.md
    author: agent:jarvis
  - resource: /episodic/2026/11/26/experiments/cyanobacteria-v14-fold0-fast800.md
    author: agent:jarvis
  - resource: /episodic/2026/11/27/experiments/cyanobacteria-v15-foreground-ssl.md
    author: agent:jarvis
  - resource: /episodic/2026/11/27/investigations/cyanobacteria-segmentation-v16.md
    author: agent:jarvis
  - resource: /semantic/entities/projects/datgs/knowledge-base-v2.md
    author: agent:jarvis
  - resource: git://lifekernel/354703cf0029033b954f6e34d885fd1232a6aa28/wiki/
    author: project:lifekernel
    title: 本次阅读定位快照，事件日期另按正文核对
---

# 2026-W48 周复盘

日期标签为 **11月21—27日**，实际窗口为北京时间 **2026-11-20 23:30至2026-11-27 23:30，含开始、不含结束**。日期由`report_common.latest_completed_week`、`week_window`和`period_window_for_id`核对。11月28日上午准备，实际取材为 **selected**，按实例先聊后成稿，保存为待聊草稿。下文“你”指汤少坤；训练、实现和部署按原页归于执行助手，解释与建议归于Jarvis。

**Jarvis的初步判断：这一周，你更明确地要求每个结论交代它依赖什么，再据此决定下一步投入。** 分类比较固定同一组专家，分割成绩分开追踪标签修订与重新训练，开题资料要求陌生评审者也能核对条件。与此同时，预算和既定操作仍多次靠你指出后修正，交付者主动承担核对的效果还需要改善。两项变化同时存在；实际心力与感受按你的补充理解。

## 科研：从“下一步试什么”，推进到“凭什么继续试”

回忆[W46](/episodic/weeks/2026/2026-W46/review.md)，当时已从总分追到专家共同答错和标签问题，第二点还在整理成可讨论的材料。本周进一步形成了能约束投入的具体对照。23日，两套日期折外分类小试固定正式三位专家，比较按场景直连与允许改选：同6,390个开发变体，Macro-F1分别为79.49%和79.50%／79.49%，重度召回相同；均未达到预设五折启动条件，测试集未启封。你明确后续每次固定同一组三位专家，只比较两种选法。[正式结果与本人选择](/semantic/entities/projects/cyanobacteria/experiments/nima-date-oof-a10024.md#后续只看两种选法)

**这项选择让增加复杂度的理由更容易检验。** 目前改选大多数时候沿用场景默认，临时教师与部署专家的训练条件也有差异；下一轮可以围绕具体受限环节组织证据。本轮已有继续扩大的判据，先导未过便保留小试结论。这个结果适用于本次日期划分、教师和合成退化，研究方向的最终取舍继续由后续证据与论文目标决定。

分割这条线则暴露了另一层问题。你要求尝试整日期五折，185张人标各做一次外层测试；SORD的平均区域重叠质量（mIoU）为30.06%，同权重训练集为67.77%，跨日期差37.71个百分点。重度区域复制增强后，重度找回比例的折均值从40.03%升到51.26%，mIoU从30.06%变为28.92%。**当前需要同时判断跨日期表现与不同错误的代价。** 这些数字来自185张版本及其五折，后来的260张Fold0采用另一套标签和评测条件。[五折与拟合差距](/episodic/2026/11/24/experiments/cyanobacteria-185-fivefold.md#训练拟合与跨日期差距)、[增强取舍](/episodic/2026/11/25/experiments/cyanobacteria-severe-copy-paste.md#五折对照结果)

26日你说明实际标注会把一个范围整体视为某个等级；27日复核扩展到全部43张验证图，并核对队列外修改。v1.6仍为260张人标，其中46张实际改级。固定旧双头权重、同43张输入与四向翻转推理，更新评分标签后，含背景六类mIoU从60.54%变为65.33%，3级IoU从24.86%变为47.87%。**这使等级边界本身成为研究中需要解释的一部分。** 当前仍缺典型改级区域的本人理由；复核曾查看预测，同一Fold0也已反复用于选模，独立日期的表现继续单独验证。[重标与固定权重重评分](/episodic/2026/11/27/investigations/cyanobacteria-segmentation-v16.md#固定双头权重的六类miou)

晚间加入水面过曝模拟的纯监督双头，在217张训练、43张验证上各跑400次成功更新。同用Teacher四向翻转，A／B严格五级mIoU为56.77%／60.52%；B含背景六类为66.08%。指定五张强光图四张改善，#275仍退步，旧权重的平均错级幅度也更低。这为针对真实外观困难的改法增加了单折依据，人工修订是否省时仍缺记录。[条件、逐级取舍与五图结果](/episodic/2026/11/27/experiments/cyanobacteria-v16-fold0-solar-glint.md)

## 开题与工作：讨论对象更完整，接手后的质量标准开始具体

本周开题已有第1—5章和图示，你又提供自己改过的Word，要求独立判断实验设计是否过简，并要求交给另一位Agent的资料写清数据版本、权重和实验条件。此前“形成能与导师讨论的材料”的目标已有具体产物；独立评审最终意见和导师对两项贡献的反馈，在本次材料中仍缺。[当前稿与交接资料](/semantic/entities/projects/hhu-masters-research-planning.md#当前阶段)

24日与陈泽的交接进一步明确了工作责任：你优先社科知识构建，覆盖抽取质量、摘要职责、文件格式和构建流程；陈泽负责检索、推理与索引进度显示。你提出的六类目录关注多重定义、带样本／地区／年份的论断及争鸣，会议保留为方案输入，尚未逐项确定实施规则，也未给你约定截止日。[分工与提案](/semantic/entities/projects/datgs/knowledge-base-v2.md#当前分工与优先级2026-11-24)

接手后，原解析迁移漏掉OCR的问题被核实并补齐；25日真实Wiki批次失败又追到结构校验反馈未传给下一次模型调用，以及“部分完成”任务不再自动领取。手动重试沿同一解析版本复用成功批次。有限续跑修复已有合入记录，所读25日晚记录仍为未部署。**Jarvis的判断：恢复资料处理链让内容构建能够继续，社科知识质量还需要用真实长文验收。** 下一次应检查尾章的带条件论断、概念的不同定义与冲突是否进入可追溯产物；修复上线状态及profile后段覆盖的后续结果尚缺。[故障、恢复与交付边界](/archive/records/semantic/entities/projects/datgs/knowledge-base-v2/wiki-map-retry-20261125.md)、[长文输入边界](/semantic/entities/projects/datgs/knowledge-base-v2/wiki-generation-and-concurrency.md#当前原文构建链2026-11-24)

## 协作：说明要求更清楚，执行遗漏仍会重新占用你的注意力

25日你进一步说明：大多数概念能理解，术语名称不易记住，自造词和连续指代会造成理解困扰；交付还漏过实际batch等操作细节。实验说明示例获得认可，开发说明继续细化到具体假数据、流程、改动理由与运行状态。这接续了此前“先讲通完整任务”的要求。[本人反馈](/episodic/2026/11/25/days/review.md#接手开发你把理解障碍说得更具体了)、[现有交接方法](/semantic/concepts/agents/human-collaboration/development-handoffs.md)

26日则出现两种值得分开的核对：改变物理batch后的准确率比较补出了真实训练差异；但诊断在360步结束后，还需你指出原定800步未完成。27日继承历史半监督配置，又把800步覆盖为早期40轮，纠正后才从共同初值重跑，两组各完成800次成功更新。**前一种检查增加研究理解，后两次返工暴露执行者承接已知要求的失误。** 后续应由助手在启动前核对最终配置，结束时主动交代完成预算与最佳权重，实际减少多少接手负担仍待观察。[26日相邻对照与补跑](/episodic/2026/11/26/experiments/cyanobacteria-v14-fold0-fast800.md)、[27日覆盖机制与修正](/episodic/2026/11/27/experiments/cyanobacteria-v15-foreground-ssl.md#800步预算修正)

工具故障也支持把验证推进到实际结果：25日空闲回收修复上线后，仍有旧验证实例持有共享后端订阅。你追问后，助手定位并按你授权关闭旧实例，加载会话由42降到4，38个空闲子会话归零。系统确有约7.4 GiB物理内存和2 GiB swap的容量限制，订阅释放也有实测作用；后续长期稳定性仍需观察。[实际连接与回收](/semantic/entities/infrastructure/thinkpad/yard-ssh-connectivity.md#2129-关闭旧验证实例38-个空闲子会话已回收)

## 回看已采纳改进，保留少量下一步

| 此前已认可方向 | 本周观察与接续验证 |
| --- | --- |
| Jarvis讲通实际任务的输入、过程、产出与交接 | 25日实验示例已认可，开发说明更加具体；26—27日参数、预算仍需本人纠正。下一次由执行者主动说明实际配置与完成范围，看本人是否还需追问已经说清的条件。[原约定](/episodic/2026/11/04/days/review.md#已认可的改进与后续验证) |
| 标注改进按操作、等待与返工合计用时评价 | 本周有复核完成、版本留存和离线模型结果，逐图全程可比用时仍缺。由Jarvis在下一次自然使用反馈时恢复测量，当前保留待验证。 |
| 形成能与导师讨论的第二点材料 | 已有完整开题与无历史上下文的评审资料。Jarvis继续负责组织证据，本人决定研究范围；下一次围绕实际评审与导师反馈检查材料是否支持讨论。[原分工与本周产物](/semantic/entities/projects/hhu-masters-research-planning.md) |

本轮建议聚焦三件事：保留同条件比较及未达到门槛就暂缓扩大的做法；由执行者把当前预算、实际配置和完成验证带到本人接手前；用一篇真实社科长文检验构建内容质量。后两项分别接续既有交付责任和新工作分工，具体方法仍是Jarvis建议，本轮没有新增本人承诺或实验、部署安排。

## 周六Wiki整理与接续位置

本次浏览全库1,122篇Markdown的目录分布、篇幅和状态线索。`tmp/ingest/`当前没有待接收文件；[蒸馏论文](/semantic/entities/sources/papers/hinton-2015-distilling.md)仍有§4与§5.1待读，[求是Skill](/semantic/entities/sources/articles/qiushi-skill.md)仍缺附录、安装与Hook审查，两份摘要继续保留draft和原接续位置。它们已有可回看的来源，本轮检查没有扩展为新一轮精读或安装。

**本次实质整理：** 将物理batch与梯度累积的适用边界、成功更新预算及完整恢复的案例合入[PyTorch训练工程主题](/semantic/concepts/ml/pytorch-engineering.md#实际训练中的比较条件与预算2026-11-2627)。实验条件、曲线与执行过程继续由原journal页面维护。分割入口本周已压缩为当前候选和阶段表；长篇实验交接资料、协议参考及历史调查有独立回看用途，保留现有位置。进行中任务、待聊页及未核验暂存继续保留。

准备位置为ThinkPad `/home/Shaokun.Tang/Projects/LifeKernel`、`main`；定位HEAD为`354703cf`。窗口截止前最近的已提交Wiki版本为`155fd0c9`（27日22:22）。采用各正文的事件日期：27日23:46提交的日草稿用于恢复此前事件；当前分割入口中的28日复跑、四组MAE启动及预算确认属于窗后，本周分析不纳入这些进展。Wiki更新路径只用于定位，未读取LifeKernel代码提交作为经历信源。

实际阅读包括：21—27日草稿的事实、本人反馈、旧改进及接续段，W46及24日日周合看；分类与分割入口、23日固定专家正式结果、185张五折及Copy-Paste结果、26日相邻对照和完整续训、27日预算修正／v1.6重评／过曝记录；学业规划当前阶段及原目标、DATGS分工与批次恢复、25日交付说明研究、旧实例实际回收、复盘体验反馈及生活片段页。未通读长篇实验上下文的源码附录，未重新读取Word、原论文或公开参考。

本轮没有回查原始Codex线程、飞书工作活动或PR，也没有实时查询训练机、DATGS服务和设备；相关执行状态依已有Wiki的观察时间解释。没有本周完整工时、全部会议、社科内容验收、独立日期泛化、逐图总用时或新增生活／精力感受记录。旧生活陈述继续保留原日期，24日日周合看的ReID协作话题仍在原页。本次不补旧日报、不改其他待聊状态；每日飞书通知授权沿原范围，本周在当前会话回执。

**接续位置：** 先理解本周反复核对交付的实际影响。预算纠正的事实已经恢复，待补的是它带来了多少研究理解，又占用了多少本来用于方向判断的注意力。[提问前判断及改判条件](/archive/records/semantic/entities/projects/lifekernel-pre-question-judgments.md#2026-11-28--本周反复核对助手交付带来了什么影响)已先保存。本人回应继续写入本页，明确收尾后再整理为完成记录。
