---
type: Daily Fact Record
title: 2026-10-07 当日事实记录
description: 恢复完整增强训练集路线，调整结果汇报，厘清路由监督和全局指标的差别
tags: [report, daily, personal]
status: stable
generated:
  by: lifekernel-report/2
  at: "2026-10-10T17:18:37+08:00"
sources:
  - id: manifest
    resource: ../../../../evidence/daily/2026/10/2026-10-07/runs/guided-review-20261009/manifest.json
  - id: project-dialogue-1
    resource: ../../../../evidence/daily/2026/10/2026-10-07/runs/guided-review-20261009/project-dialogues/codex-lifekernel/drafts/codex-lifekernel-2026-10-07-dialogue-0001.md
  - id: project-dialogue-2
    resource: ../../../../evidence/daily/2026/10/2026-10-07/runs/guided-review-20261009/project-dialogues/codex-lifekernel/drafts/codex-lifekernel-2026-10-07-dialogue-0002.md
  - id: calendar
    resource: ../../../../evidence/daily/2026/10/2026-10-07/runs/guided-review-20261009/drafts/calendar.md
  - id: personal-reflection
    resource: ../../../../evidence/daily/2026/10/2026-10-07/review/reflection.md
x-lifekernel:
  period: day
  period_id: "2026-10-07"
  start: "2026-10-06T23:30:00+08:00"
  end: "2026-10-07T23:30:00+08:00"
  coverage: complete
  profile: periodic-review/v2
  evidence_run: "guided-review-20261009"
---

# 2026-10-07 当日事实记录

> 时间范围：2026-10-06 23:30 ~ 2026-10-07 23:30（不含结束时刻，Asia/Shanghai）。

## 主题: 从场景预训练转向完整增强训练集

### 时间线

- **12:50**，助手报告服务器恢复，修正缓存检查的内存开销并重启前夜未完成的场景预训练。最初称旧进程因内存耗尽中断，但后续材料未严格对应被杀进程与旧训练 PID，不能把 OOM 原因写成定论。[恢复汇报](../../../../evidence/daily/2026/10/2026-10-07/runs/guided-review-20261009/project-dialogues/codex-lifekernel/drafts/codex-lifekernel-2026-10-07-dialogue-0001.md)
- **17:34**，助手报告场景预训练加性能路由的开发前景/背景/mIoU 为77.21%/86.32%/81.76%，直接场景路由77.79%/86.70%/82.24%，混合模型77.91%/86.77%/82.34%。场景识别准确率96.77%，性能路由却未优于保持场景频次的置乱均值77.27%，未体现同场景内逐图匹配收益；增强测试集此时尚未评测。[开发结果](../../../../evidence/daily/2026/10/2026-10-07/runs/guided-review-20261009/project-dialogues/codex-lifekernel/drafts/codex-lifekernel-2026-10-07-dialogue-0001.md)
- **17:39—17:43**，助手提出三折临时专家方案，尚未启动。汤少坤指出应使用增强训练集训练路由和特征提取器，在增强测试集上评测；助手承认此前主要用1674张增强验证图交叉训练评估，未充分使用7389张增强训练图。[本人纠正](../../../../evidence/daily/2026/10/2026-10-07/runs/guided-review-20261009/project-dialogues/codex-lifekernel/drafts/codex-lifekernel-2026-10-07-dialogue-0001.md)
- **17:48—17:49**，助手认可专家和路由共享训练集本身不等于测试泄漏，暂停临时专家方案。本人批准固定三位正式专家，用7389张增强训练图训练、1674张验证图选模、1737张测试图最终评估，先不重训临时专家。[标准划分选择](../../../../evidence/daily/2026/10/2026-10-07/runs/guided-review-20261009/project-dialogues/codex-lifekernel/drafts/codex-lifekernel-2026-10-07-dialogue-0001.md)
- **18:05—18:17**，助手报告训练性能矩阵和特征提取完成，进入两阶段路由训练；首轮验证成绩只是中间值。随后报告阶段一选中第12轮，解冻后训练8轮未超过此前成绩。本日这些运行与成绩均来自助手声明。[标准实验推进](../../../../evidence/daily/2026/10/2026-10-07/runs/guided-review-20261009/project-dialogues/codex-lifekernel/drafts/codex-lifekernel-2026-10-07-dialogue-0001.md)
- 相关审阅发现矩阵生成脚本在父进程退出后可能留下后台任务，并可能延迟传播另一条队列的失败；助手报告加入进程组清理与及时等待。另有逐图部署一致性只比较聚合指标的缺口，片段内未见最终处理，不能将脚本修正声明等同远端全部完成。[执行与一致性问题](../../../../evidence/daily/2026/10/2026-10-07/runs/guided-review-20261009/project-dialogues/codex-lifekernel/drafts/codex-lifekernel-2026-10-07-dialogue-0001.md)

### 当前状态

推进路线已经由本人纠正为正式专家和标准训练、验证、测试划分。场景识别变好尚不足以解释逐图专家选择效果；新的完整训练路线不应与旧开发交叉验证混为同一实验。[路线与结果](../../../../evidence/daily/2026/10/2026-10-07/runs/guided-review-20261009/project-dialogues/codex-lifekernel/drafts/codex-lifekernel-2026-10-07-dialogue-0001.md)

## 主题: 让汇报与监督围绕真正的选择目标

### 时间线

- **18:06**，本人要求不再例行报告选择方差，只提供有用的信息和数据对比。这取代前一天为判断是否学会选择而提出的专项统计要求。[汇报重点变化](../../../../evidence/daily/2026/10/2026-10-07/runs/guided-review-20261009/project-dialogues/codex-lifekernel/drafts/codex-lifekernel-2026-10-07-dialogue-0001.md)
- **18:11—18:13**，本人追问真正需要的指标、理论上限和初始化来源。助手将主对比改为实际路由、混合模型、三专家理论上限，直接场景路由降为辅助；说明本轮继承场景预训练编码器、随机初始化路由头。所谓上限须注明所优化指标，不能把对应背景和mIoU一并称为各自上限。[指标与初始化](../../../../evidence/daily/2026/10/2026-10-07/runs/guided-review-20261009/project-dialogues/codex-lifekernel/drafts/codex-lifekernel-2026-10-07-dialogue-0001.md)
- **18:15—18:19**，本人质疑场景分类预训练的必要性，提出编码器与路由用同一监督反向传播、先训头再解冻，并以专家IoU为90/89/80举例，要求选到80的惩罚大于选前两者。助手说明本轮已先训头再解冻，后续建议去掉场景预训练；该片未见对这一建议的直接本人批准。[本人训练思路](../../../../evidence/daily/2026/10/2026-10-07/runs/guided-review-20261009/project-dialogues/codex-lifekernel/drafts/codex-lifekernel-2026-10-07-dialogue-0001.md)
- **18:33以后**，内部任务实现代价敏感CE与按性能范围定义的课程，对比两两排序。后续审阅指出初始化、课程和损失同时有变化，不能把所有成绩差异单独归给损失；旧train loss与验证CE也不是同一口径，限制了退化归因。[实现与归因边界](../../../../evidence/daily/2026/10/2026-10-07/runs/guided-review-20261009/project-dialogues/codex-lifekernel/drafts/codex-lifekernel-2026-10-07-dialogue-0001.md)

### 当前状态

本人把关注点收回实际效果和可用差距，90/89/80例子表达的是错选代价应有差别，尚不能据此写成他已选定某个具体公式。内部转述的后续授权保留来源边界。[本人要求与内部实现](../../../../evidence/daily/2026/10/2026-10-07/runs/guided-review-20261009/project-dialogues/codex-lifekernel/drafts/codex-lifekernel-2026-10-07-dialogue-0001.md)

## 主题: 区分泛化、监督缺口与全局评价目标

### 时间线

- **21:06—21:08**，助手报告训练与验证的同口径目标仍有明显落差。空前景图中即使专家误检不同，前景IoU标签仍同为零，现有监督不给梯度；反事实补选最少误检专家只可使验证前景IoU增加约0.234个百分点，属于次要缺口，不能解释全部退化。训练与验证中同名场景专家最优比例也不同，支持场景关联泛化不足的假设。[监督与泛化分析](../../../../evidence/daily/2026/10/2026-10-07/runs/guided-review-20261009/project-dialogues/codex-lifekernel/drafts/codex-lifekernel-2026-10-07-dialogue-0001.md) [缺口解释](../../../../evidence/daily/2026/10/2026-10-07/runs/guided-review-20261009/project-dialogues/codex-lifekernel/drafts/codex-lifekernel-2026-10-07-dialogue-0002.md)
- **21:17—21:30**，内部任务准备同一阶段一起点下冻结编码器、原学习率、低学习率三组诊断，改为逐轮完整7389张train与1674张val观察。审阅要求核对起点、历史CE和观察器对训练轨迹的影响；出现数值复现差异后，助手改用确定性路径隔离原因，不能直接认定观察器或fused计算造成差异，也不能由12轮预算推断继续训练必有收益。[诊断准备与异常](../../../../evidence/daily/2026/10/2026-10-07/runs/guided-review-20261009/project-dialogues/codex-lifekernel/drafts/codex-lifekernel-2026-10-07-dialogue-0002.md)
- **22:08—22:20**，助手分析并可视化错选案例，区分逐图前景IoU最大与全局累计前景IoU最大：汇总分母受误检选择影响，两者可能选择不同专家。先前固定argmax的76.34%被纠正为特定破并列策略，允许在逐图最优集合内选最佳并列时，报告的test全局前景IoU上限为78.22%，无约束全局上限80.96%；所比较low_lr结果为75.72%。这些上限差距不等于能训练兑现的收益。[目标与上限纠正](../../../../evidence/daily/2026/10/2026-10-07/runs/guided-review-20261009/project-dialogues/codex-lifekernel/drafts/codex-lifekernel-2026-10-07-dialogue-0002.md)
- 稀疏藻体案例说明全局指标偏好的低误检选择可能几乎漏掉藻体；因此还需看稀疏召回和面积误差。助手报告1%—10%覆盖率样本贡献了较大剩余差距，并交付六栏可视化脚本；重推理计数存在差异，不能声称逐像素完全复现。[案例与业务含义](../../../../evidence/daily/2026/10/2026-10-07/runs/guided-review-20261009/project-dialogues/codex-lifekernel/drafts/codex-lifekernel-2026-10-07-dialogue-0001.md) [稀疏场景分析](../../../../evidence/daily/2026/10/2026-10-07/runs/guided-review-20261009/project-dialogues/codex-lifekernel/drafts/codex-lifekernel-2026-10-07-dialogue-0002.md)
- **22:55—23:04**，内部任务提出并审阅只改阶段二监督的utility对照，以既有模型train计数得到的固定系数构造TP减去加权FP，保留原评价与选模。因方案受此前test分析启发，后续test只能作为重复报告评估，不再称独立确认。片段只到实现和审阅，没有正式utility实验收益；比较范围还缺更早版本对照。[对照设计与限制](../../../../evidence/daily/2026/10/2026-10-07/runs/guided-review-20261009/project-dialogues/codex-lifekernel/drafts/codex-lifekernel-2026-10-07-dialogue-0002.md)
- **23:28**，内部派发提出前景IoU精确相等时再以背景差提供监督的检查，前景不同仍用原差、两者均相等则零梯度；本日入口只见派发，没有该检查交付结果，不能推断整条后续研究最终状态。[并列处理派发](../../../../evidence/daily/2026/10/2026-10-07/runs/guided-review-20261009/project-dialogues/codex-lifekernel/drafts/codex-lifekernel-2026-10-07-dialogue-0001.md)

### 当前状态

材料支持几个独立问题：完整训练数据此前未充分利用、场景关联泛化不足、空前景监督缺口、逐图与全局评价目标不一致。不同问题的影响量和实验证据不同，不能合并成单一原因。本日可见片段也不足以证明所有后续对照已经完成或获得收益。[分析与边界](../../../../evidence/daily/2026/10/2026-10-07/runs/guided-review-20261009/project-dialogues/codex-lifekernel/drafts/codex-lifekernel-2026-10-07-dialogue-0001.md) [审阅](../../../../evidence/daily/2026/10/2026-10-07/runs/guided-review-20261009/project-dialogues/codex-lifekernel/drafts/codex-lifekernel-2026-10-07-dialogue-0002.md)

## 本人回述与收尾

本人于10月10日解释跨日反复纠偏的原因：模型容易进入死结，需要不断提醒第一性原理、回到最初目的。复盘中还要求助手主动衔接下一话题；这些是事后解释和本次交互反馈，不倒算为7日新增指令。本人同意4—7日收尾。日历列出的10:00同步会仅为安排，本人此前回忆这六天“好像都没开会”，不写成实际参会。[本人补充](../../../../evidence/daily/2026/10/2026-10-07/review/reflection.md) [原日历](../../../../evidence/daily/2026/10/2026-10-07/runs/guided-review-20261009/drafts/calendar.md)

## 数据覆盖与缺口

飞书没有采到本日任务、妙记或实际视频会议；DATGS后端限定对话与Git成功为空。LifeKernel两片已完成提取，但晚间许多授权、数值和运行结果来自内部派发、转述及审阅声明，不能由user角色归为本人原话，也不能当作独立工具核验。窗口内最终结果的缺失只限制结论，不证明后续未完成。封存时无上一日稳定基线，压缩上下文及Drive小时粒度限制保留。[证据清单](../../../../evidence/daily/2026/10/2026-10-07/runs/guided-review-20261009/manifest.json)
