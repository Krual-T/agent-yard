---
type: Note
title: 2026-11-28 复盘准备：专家收益、路由错选与界面独立
description: 11月28日的复盘准备把场景专家的收益、路由错选和训练预算分开梳理，也厘清了Yard界面独立实现与整页视觉验收的差距。少坤对研究取舍、返工成本和当天体验的看法还没谈。
tags:
- daily-review
- personal-reflection
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/28/days/review.md
  title: 2026-11-28 复盘准备：专家收益、路由错选与界面独立（重写前全文）
- resource: "/episodic/weeks/2026/2026-W48/review.md"
  title: "2026-11-27 复盘准备：重标后的判断依据、过曝对照与预算纠正"
- resource: "/episodic/weeks/2026/2026-W48/review.md"
  title: "2026-W48 周复盘：判断依据更具体了，交付仍需要反复核对"
- resource: "/episodic/2026/11/04/days/review.md"
  title: "2026-11-04 复盘：讲清交付流程，减少逐图用时"
- resource: "/semantic/entities/projects/cyanobacteria/segmentation.md"
  title: "蓝藻分割研究"
- resource: "/semantic/methods/independent-judgment.md"
  title: "提问前判断记录"
- resource: "/semantic/entities/projects/cyanobacteria/mae-method.md"
  title: "蓝藻 MAE：样本构造、监督与课程演变"
- resource: "/semantic/concepts/ml/pytorch-engineering.md"
  title: "PyTorch 训练工程：社区实践与 Skill 选型"
- resource: "/semantic/entities/sources/papers/hinton-2015-distilling.md"
  title: "Hinton 等（2015）：Distilling the Knowledge in a Neural Network"
- resource: "/semantic/entities/sources/articles/qiushi-skill.md"
  title: "求是 Skill：总原则、九种方法与工作流"
- resource: "conversation://codex/01a222c7-2f61-7cb2-8ab6-79403ae7d626"
  title: "2026-11-28 复盘准备：专家收益、路由错选与界面独立 · preparation-conversation"
- resource: "git://lifekernel/6a38d2e0800519af1ffd21daad5b8c2d1a894d68/wiki/"
  title: "本次准备的阅读定位版本，事件归属按各页正文日期判断"
---

# 2026-11-28 复盘准备：专家收益、路由错选与界面独立

### 专家值得继续做吗

少坤把比较问题收窄到同一场景、同一批129张图上，专门训练的专家能否胜过同一个混合基线。六类mIoU的差值分别是暗光−0.31、低对比−2.04、反光浪纹+0.37个百分点。387张变体按已知场景分给专家得63.28%，混合基线得64.01%。借助人工标注事后逐图挑严格五级最高的专家，六类能到67.15%，说明还有逐图互补值得查。

自动路由换成1024×768整图训练后，低对比专家在129张中实际赢了80张，却只被选37次，另有86张交给反光专家。反光专家在训练来源上赢1,015/1,953张，验证时只赢122/387张。我的初步建议是保留混合基线，先按原图和日期找出错选造成的损失，再讨论论文更值得投入专家还是路由。少坤尚未就这个取舍补充意见。

### 两次训练给我的提醒

旧二值模型训练时见过当前43张验证图中的33张。少坤认可保留217/43划分，四组从公共预训练骨干和同一新双头重训。但执行时又把旧版60轮和早停带了进来，单专家与基线上限分别变成2,460和7,320步。少坤再次指出800步后，暗光组停训，四组从头重开。相同更新预算下，有标视图仍分别遍历约19.5次和6.6次。

凌晨完成的另一组旧配方复跑也说明了选哪个时点的重要性。固定第200步，代码修复和训练标注更新后，严格五级依次从59.66%降至56.81%、52.89%。新组第360步达到59.93%，末步只剩49.98%。我需要在开跑前讲清预算、调度和输入，在交付时分开报告最佳与末步。少坤此前认可按操作、等待和返工总用时衡量标注改进，这天还没有新的可比用时。

### Yard的界面独立到哪一步

少坤要求Yard脱离Codex App运行，界面也要独立实现，不能把`vendor/codex-app/`换个位置继续用，同时样式要与原版1:1对齐。代码高亮、Mermaid和KaTeX已切到独立依赖。两节点流程图统一位置和底色后可达零像素差，放回390px深色对话仍差526/81,458像素。1440px浅色消息列宽为736px，原版691px。整页验收和部署都未完成。

延伸阅读　[v1.6 Fold 0 双头旧配方复跑：分开核对代码修复与标注更新](/episodic/2026/11/28/experiments/cyanobacteria-v16-dual-historical-matched.md) · [六类 MAE：三个场景专家与混合基线的半监督训练](/episodic/2026/11/28/experiments/cyanobacteria-v16-mae-scene-ssl.md) · [Agent Yard](/semantic/entities/projects/agent-yard.md) · [六类 MAE 路由：逐图真值矩阵与分场景验证](/episodic/2026/11/28/experiments/cyanobacteria-v16-mae-router.md)

[《2026-11-28 复盘准备：专家收益、路由错选与界面独立》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/28/days/review.md)
