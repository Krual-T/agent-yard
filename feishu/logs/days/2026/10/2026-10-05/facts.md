---
type: Daily Fact Record
title: 2026-10-05 当日事实记录
description: 相近论文触发毕设定位复核，明确两个实质模块要求并保存事后开题认识
tags: [report, daily, personal]
status: stable
generated:
  by: lifekernel-report/2
  at: "2026-10-10T17:14:34+08:00"
sources:
  - id: manifest
    resource: ../../../../evidence/daily/2026/10/2026-10-05/runs/guided-review-20261009/manifest.json
  - id: project-dialogue
    resource: ../../../../evidence/daily/2026/10/2026-10-05/runs/guided-review-20261009/project-dialogues/codex-lifekernel/drafts/codex-lifekernel-2026-10-05.md
  - id: calendar
    resource: ../../../../evidence/daily/2026/10/2026-10-05/runs/guided-review-20261009/drafts/calendar.md
  - id: personal-reflection
    resource: ../../../../evidence/daily/2026/10/2026-10-05/review/reflection.md
x-lifekernel:
  period: day
  period_id: "2026-10-05"
  start: "2026-10-04T23:30:00+08:00"
  end: "2026-10-05T23:30:00+08:00"
  coverage: complete
  profile: periodic-review/v2
  evidence_run: "guided-review-20261009"
---

# 2026-10-05 当日事实记录

> 时间范围：2026-10-04 23:30 ~ 2026-10-05 23:30（不含结束时刻，Asia/Shanghai）。

## 主题: 从路由方法比较转向毕业论文定位

### 时间线

- **14:47—14:52**，助手开展裂缝 Top-K 专家路由论文与 RGB 质量监督路由研究。论文核查报告称，相关工作用五折 OOF 前景 IoU 软标签、KL 监督 RGB 路由和 Top-2 融合；同时指出官方代码未找到、OOF 初始化信息不足及表格数值不一致等复现疑点。这些为助手研究报告，未在复盘中独立核验论文。[论文与候选方法](../../../../evidence/daily/2026/10/2026-10-05/runs/guided-review-20261009/project-dialogues/codex-lifekernel/drafts/codex-lifekernel-2026-10-05.md)
- 两路研究给出不同建议：一路将三专家与混合模型一并纳入候选，比较 Top-1/2/4；另一路保留三位冻结专家、混合模型独立对照，尝试性能差加权两两排序与 Top-1 执行。助手还提示路由器交叉验证不等于专家 OOF、已有验证集曾参与专家选模。建议尚未成为本人决定，本日没有相应训练结果。[并存建议及评估边界](../../../../evidence/daily/2026/10/2026-10-05/runs/guided-review-20261009/project-dialogues/codex-lifekernel/drafts/codex-lifekernel-2026-10-05.md)
- **18:24**，汤少坤提出“idea好像和我的一模一样”，要求直接分析是否还能作为毕设、继续还是换向、两项贡献与工作量、盲审答辩风险，以及是否应向导师如实说明相近论文。他要求助手给出明确判断。[本人提问](../../../../evidence/daily/2026/10/2026-10-05/runs/guided-review-20261009/project-dialogues/codex-lifekernel/drafts/codex-lifekernel-2026-10-05.md)
- **18:29**，本人强调学校严格要求两个模块的改动，且不能只是小改动。这里记录本人说明，不冒充已核验的学校规定原文。[毕业约束](../../../../evidence/daily/2026/10/2026-10-05/runs/guided-review-20261009/project-dialogues/codex-lifekernel/drafts/codex-lifekernel-2026-10-05.md)
- **18:30—18:36**，助手把研究转向专家分工构造与混合条件下的空间路由，随后纠正此前乐观判断：技术流程有专家构造和路由两个环节，并不能证明两个实质贡献已经成立；现有场景增强加性能监督路由不能原样包装为两项主要贡献。[判断修正](../../../../evidence/daily/2026/10/2026-10-05/runs/guided-review-20261009/project-dialogues/codex-lifekernel/drafts/codex-lifekernel-2026-10-05.md)
- 助手建议保留蓝藻任务与已有资产，研究有效专家分工、混合干扰下的空间计算分配，并向导师如实报告和引用相近论文；已有互补学习、图块选择等研究意味着新颖性仍需验证。若简单方法足以解决问题或专家系统无实际价值，MoE 方法线也可以放弃。上述为建议，未见本人采纳、对外报告或启动新方案训练；助手称已保存定位材料和两模块要求，保存结果未在本次复盘独立核查。[后续候选与边界](../../../../evidence/daily/2026/10/2026-10-05/runs/guided-review-20261009/project-dialogues/codex-lifekernel/drafts/codex-lifekernel-2026-10-05.md)

### 当前状态

当天已经明确需要两个实质技术模块，并纠正了“流程两段等于贡献两项”的判断。论文具体选题、两模块方案与评审可行性仍未确定；待继续判断现有积累能支撑哪些研究问题。没有依据将任何候选方法写成已批准的下一轮实验。[本人要求与助手纠正](../../../../evidence/daily/2026/10/2026-10-05/runs/guided-review-20261009/project-dialogues/codex-lifekernel/drafts/codex-lifekernel-2026-10-05.md)

## 主题: 假期回述与10月10日的开题认识

### 时间线

- 日历列有本日10:00—10:30的 DATGS & RAG 同步会；本人于10月8日回述“我这个时候在放假，应该是没开会的”，又表示2—7日“好像都没开会”。保留其不确定表述，日历仅证明原安排，不写成实际参会。[日历安排](../../../../evidence/daily/2026/10/2026-10-05/runs/guided-review-20261009/drafts/calendar.md) [本人纠正](../../../../evidence/daily/2026/10/2026-10-05/review/reflection.md)
- **10月10日回看时**，本人回应此前助手的乐观判断对自己选路线或投入的影响：“或多或少有一点点”。没有进一步量化损失或表达相关情绪，不能扩大该影响。[本人回述](../../../../evidence/daily/2026/10/2026-10-05/review/reflection.md)
- 同一次复盘中，本人明确当前主要精力仍在 Fayu，希望逐渐转向毕业论文开题，并表示“最终还是要以毕业为主，兼职只是辅助，是次要矛盾”。“开庭”已由本人确认指毕业论文开题。[当前优先级](../../../../evidence/daily/2026/10/2026-10-05/review/reflection.md)
- 本人说明转向开题的最大阻力是“不知道该干什么事，没定好方向”；整体倾向于在 CV 蓝藻上做研究，认可该方向的依据是已有很多工作积累，包括蓝藻项目。具体研究问题、论文题目和两个模块仍未确定，也没有声明已调整兼职工作量。[阻力与方向依据](../../../../evidence/daily/2026/10/2026-10-05/review/reflection.md)
- 本人反馈助手应主动衔接复盘话题，避免每题之后都要他指定下一题；讨论后表示4—7日可以标记结束，完成四日收尾。[交互反馈与收尾](../../../../evidence/daily/2026/10/2026-10-05/review/reflection.md)

### 当前状态

这些事后认识保存其10月10日的陈述时间，不倒算为5日已经作出的优先级调整。已有项目积累是方向判断的依据，不等于本人承诺沿用现有路由方案，也不证明毕设创新要求已满足。[本人补充](../../../../evidence/daily/2026/10/2026-10-05/review/reflection.md)

## 数据覆盖与缺口

本日飞书未取得消息、任务、妙记、实际视频会议或可比较云文档活动，日历安排已与本人回述区分。DATGS 后端限定对话与 Git 成功为空；LifeKernel 三份消息材料完成提取，论文、评测与保存结论主要来自助手声明，早期派发对应的本人原始请求不在本日入口内。封存时没有上一日稳定基线，不能据此恢复所有跨日状态；压缩上下文与 Drive 小时粒度限制保留。[证据清单](../../../../evidence/daily/2026/10/2026-10-05/runs/guided-review-20261009/manifest.json)
