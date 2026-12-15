---
type: Note
title: 2026-11-22 复盘准备：追查专家退化机制，明确开题表达层次
description: 少坤要求把专家退化追到可干预的训练环节，组件替换和梯度实验指向融合层更新及少数类加权。四张中度偏重样例也揭示了只复核人机分歧图的遗漏，开题稿随后收紧为面向跨专业评委的五章方案。
tags:
- daily-review
- personal-reflection
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/22/days/review.md
  title: 2026-11-22 复盘准备：追查专家退化机制，明确开题表达层次（重写前全文）
- resource: "/episodic/2026/11/21/days/review.md"
  title: "2026-11-21 复盘准备：校准分级与实验比较，收拢开题主线"
- resource: "/episodic/2026/11/04/days/review.md"
  title: "2026-11-04 复盘：讲清交付流程，减少逐图用时"
- resource: "/episodic/2026/11/11/days/review.md"
  title: "2026-11-11 复盘准备：让确认有具体对象，让实验保留比较条件"
- resource: "/semantic/entities/projects/hhu-masters-research-planning.md"
  title: "河海硕士学业与蓝藻项目规划"
- resource: "/semantic/entities/projects/cyanobacteria/classification/overview.md"
  title: "蓝藻分类研究"
- resource: "/semantic/entities/projects/cyanobacteria/annotation/workspace.md"
  title: "蓝藻标注工作台"
- resource: "/episodic/2026/11/22/experiments/cyanobacteria/classification/diagnostics/expert-generalization-20261122.md"
  title: "NIMA场景专家的效果、过拟合与标签影响"
- resource: "/episodic/2026/11/22/experiments/cyanobacteria/classification/diagnostics/minority-labels-20261122.md"
  title: "NIMA专家的少数类数据与重度标签复核"
- resource: "/episodic/2026/11/22/experiments/cyanobacteria/classification/routing/nima-final-validation-audit.md"
  title: "五级水华分类路由：专家监督、分差与最终验证"
- resource: "/semantic/entities/projects/cyanobacteria/experiments/nima-router-probes.md"
  title: "NIMA水华路由：期望遗憾、采样和软融合的配对实验"
- resource: "/semantic/entities/projects/cyanobacteria/experiments/nima-scene-direct.md"
  title: "NIMA水华路由：按退化场景直连专家"
- resource: "/semantic/entities/projects/cyanobacteria/experiments/nima-date-oof-a10024.md"
  title: "NIMA水华路由：单次日期折外监督对照"
- resource: "/semantic/entities/projects/cyanobacteria/annotation/reference-stars.md"
  title: "蓝藻分割操作与判级参照设计"
- resource: "/semantic/entities/projects/cyanobacteria/annotation/multiuser.md"
  title: "蓝藻标注工作台：多人协作"
- resource: "git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/lifekernel/jarvis-assistant.md"
  title: "LifeKernel Jarvis 个人助手演进"
- resource: "/episodic/2026/11/13/cyanobacteria-workspace-20261113-22.md"
  title: "蓝藻标注工作台上线与分类复核历史（11月13—22日）"
- resource: "conversation://codex/01a203e1-57ca-7fd0-bbd7-2fffd59b8307"
  title: "2026-11-22 复盘准备：追查专家退化机制，明确开题表达层次 · preparation-conversation"
- resource: "git://lifekernel/5615c63c102da4d19f2d900e39b672270ba9a148/wiki/"
  title: "2026-11-22 复盘准备：追查专家退化机制，明确开题表达层次 · notes-snapshot"
- resource: "https://scikit-learn.org/stable/modules/generated/sklearn.ensemble.StackingClassifier.html"
  title: "使用交叉验证预测训练上层模型的通用做法"
- resource: "https://scikit-learn.org/stable/modules/generated/sklearn.model_selection.GroupKFold.html"
  title: "按组隔离交叉验证的通用做法"
---

# 2026-11-22 复盘准备：追查专家退化机制，明确开题表达层次

## 为什么低对比专家越训越差

少坤说我“抓不到本质”，用内存不足打比方，发现内存不够还要追问是不是代码出了错。他同意把追查形成机制、通过干预验证解释写进协作要求。

固定第15轮其他权重，只把融合层换回第3轮，按v1.1.1评分，低对比验证图的重度认对数从30／54回升至44／54。融合层学习率是骨干的20倍，早停时仍约为峰值的91%。换用v1.1.3和口头复核口径，回退也都降低了有序误差。调整学习率能否长期改善还需独立训练。

新标签下59张重度训练来源有49张集中在两日。反频率加权放大了含重度批次的梯度和裁剪比例。冻结编码器做三种子短程适配，仅取消裁剪、改用均衡抽样配单位权重，平均Macro-MAE分别下降14.06%、14.64%。等量30张的日期覆盖对照方向不稳定。

## 人和模型都选4级时

少坤看过四张大图，判为“中度，但是是比较严重的中度”。v1.1.3较上一版改级111张，其中三张大图仍继承4级，因为人工和模型都选4，分歧筛选跳过了它们。只补入这三张口头判断，第3轮与第15轮的F1排名就翻转，两种口径的Macro-MAE仍偏好早期。我建议抽查人机一致的3／4级临界图并保存理由。

v1.1.2原图重训第25轮早停，最佳F1为第19轮88.6787%，同标签下旧模型为90.6912%。另在v1.1.1的6390张开发验证变体上，默认路由、pooled和场景探针直连同名专家的F1分别为77.63%、77.79%、79.49%。少坤指定六位临时教师在A100以物理batch 24重训，比较见过与未见目标日期的教师在相同460个来源上提供的监督，当晚尚无结果。

## 开题与看图工具

五章候选稿配两张黑白路线图和33篇文献，保留有序分级训练专家、按识别表现构造选择监督的思路，删去公式和运行细节，向水利、环境及遥感评委解释折外验证等术语。导师意见尚缺。

五个分割版本改用同色半透明选区显示参照，避免粗线遮住纹理。管理员可跨成员改标并保留任务归属。Yard补上原图放大，长文本卡片刷新丢失也追到了项目异步恢复清空附件，改为等目标项目就绪后恢复。

延伸阅读　[蓝藻单次日期折外路由对照：A100 与 batch 24](/semantic/entities/projects/cyanobacteria/experiments/nima-date-oof-a10024.md) · [蓝藻分类 v1.1.2：NIMA 原图重训](/semantic/entities/projects/cyanobacteria/experiments/classification-v112-nima.md) · [Yard 对话与文件的 Markdown 渲染回归](/semantic/entities/projects/codex-yard/markdown-rendering.md) · [Codex Yard 11月交互与宿主修复](/semantic/entities/projects/codex-yard/interaction-fixes-2026-11.md)

[《2026-11-22 复盘准备：追查专家退化机制，明确开题表达层次》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/22/days/review.md)
