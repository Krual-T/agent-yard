---
type: Research Record
title: 蓝藻场景增强原型
description: 蓝藻场景增强原型用同图不同强度预览暗光、低对比和高光，并尝试移植真实水华斑块。少坤希望把合成伪影留作实验变量，直接用真实验证图检验专家收益，随后将小试换成三场景全量训练。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/cyanobacteria/segmentation/scene-routing.md
  title: 蓝藻场景增强原型（重写前全文）
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/cyanobacteria-scene-augmentation/README.md"
  title: "蓝藻场景增强原型 · original-research-record"
---

# 蓝藻场景增强原型

少坤在国庆期间希望用定向增强训练多个蓝藻分割专家。首轮沿用 V1 按日期隔离的821张训练、186张验证、193张测试划分，从17个日期、20个拍摄段各取一张训练图，共生成180张预览。同图固定随机种子和空间场，只改变三档强度。最长边896的预览主要用于观察目标是否仍然可辨，正式训练另从原图构建数据。

我初看时认为，线性 RGB 降曝光叠加阴影、弱至中档全图对比压缩值得试。亮度筛出的49张偏暗验证图里也有正常白天的绿水。程序高光出现整齐条纹，还会越过水面盖住设施，与真实反光差异较大。

真实斑块小试从20张训练图提取69个候选连通域，在四种背景上做12组配对、36张合成。水色接近的一组细长斑块较自然，跨场景粘贴常压掉波纹和反光。加强羽化与颜色匹配虽能淡化接缝，也把一例新增区域的平均 RGB 绝对变化从7.72压到3.31，目标随之变淡。

少坤要求继续做训练对照。8轮小试从同一 E0 出发，比较 Gamma 续训、低对比增强和斑块替换。159张候选背景中138张成功放置，以80%概率替换对应原图，预计占训练输入13.4%。小试随后停止，已有权重保留。后续启动了低照度与噪声、弱藻水分离、镜面反光三种机制的全量增强、三专家与混合基线交叉评测。专家是否有用，要看真实场景和全局前景 IoU 的共同变化。

延伸阅读　[V1 成像机制增强与专家训练](/episodic/2026/10/04/experiments/cyanobacteria/segmentation/MECHANISM_SCENES_V1.md) · [蓝藻场景增强：按论文证据重新选方法](/episodic/2026/10/04/experiments/cyanobacteria/segmentation/EVIDENCE_REVIEW_20261004.md) · [三场景完整训练数据集与专家训练](/episodic/2026/10/02/experiments/cyanobacteria/segmentation/THREE_SCENES_V1.md) · [蓝藻视觉识别论文库与研究脉络](/semantic/concepts/computer-vision/bloom-vision-literature.md)

[《蓝藻场景增强原型》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/cyanobacteria/segmentation/scene-routing.md)
