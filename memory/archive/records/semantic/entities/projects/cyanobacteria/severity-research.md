---
type: Note
title: "蓝藻水华严重程度的研究问题"
description: "汤少坤提出结合覆盖面积与局部密集程度评估水华严重程度。他不主张按 RGB 深浅直接推断密度。提出这一构想时，他尚未启动这项研究的实施工作。"
status: stable
generated:
  by: agent:jarvis
  at: "2026-12-15T18:39:29+08:00"
sources:
  - id: cyanobacteria-field-severity-observation
    resource: conversation://lifekernel/2026-09-15-cyanobacteria-field-severity-observation
    author: human:tang-shaokun
  - id: cyanobacteria-severity-conceptual-only-correction
    resource: conversation://lifekernel/2026-09-15-cyanobacteria-severity-conceptual-only-correction
    author: human:tang-shaokun
  - resource: git://lifekernel/263ccb9/wiki/projects/hhu-masters-research-planning.md
    author: process:codex
---

# 蓝藻水华严重程度的研究问题

据汤少坤线下调研后的反馈，甲方当前更关心蓝藻水华的严重程度，而不只是点状、絮状等外观类别或分割面积。现有轻、中、重判断主要依赖人工主观评估。他提出把水华覆盖面积和区域内的密集程度结合为定量指标，并以热力图表达局部差异。观察到的蓝藻颜色有深有浅，甚至呈黄色。不同拍摄时间、无人机与监控视角、光照、水面波纹和反光会改变照片颜色。因此，汤少坤明确不主张把可见 RGB 深浅直接固定映射成密度。[本人调研反馈](conversation://lifekernel/2026-09-15-cyanobacteria-field-severity-observation)

汤少坤随后澄清，目前只想把问题说清楚，讨论可能的指标和相关的光学计算公式，**没有启动项目实施任务**。[本人纠正](conversation://lifekernel/2026-09-15-cyanobacteria-severity-conceptual-only-correction) 此处只记录需求转述和研究问题，**尚未**确认生态指标定义、验收口径、水样真值来源、黄色区域的真实物质或新模型方案。可探讨“可见水面水华负荷”与“水体藻细胞浓度／毒性风险”的区别、光学观测的不可辨识性，以及面积和局部强度如何合成指标。不得把候选实验、热力图或密度回归表述为已决定的项目下一步，也不把未验证的密度当成 MAE 在线路由真值。

汤少坤明确表示自己不了解蓝藻，不能承担基于 RGB 外观判断蓝藻类别或生态状态的领域标注。因此后续所谓“人工场景复核”只能复核普通可见条件和已有真值/预测叠加后的模型错误位置：岸线、绿色植被、设施、反光、波纹、阴影、模糊，以及 FP/FN 是否集中在这些区域。蓝藻像素真值继续以现有掩膜为准，生态语义需要项目领域人员确认。不确定样本必须允许标为 `unknown`。LifeKernel 应自动处理全部 186 张 validation，按错误、日期、拍摄段和视觉相似性聚类并生成少量代表 montage。汤少坤只检查代表组和关键歧义组，不逐张审阅 validation 或训练集。[少坤讨论非目标场景样本的对话](conversation://lifekernel/2026-08-31-non-domain-scene-review)
