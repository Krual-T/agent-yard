---
type: Research Record
title: 蓝藻场景增强：按论文证据重新选方法
description: 为 V1 航拍蓝藻分割重选增强方法时，我建议先从真实训练图辨认困难，再用成像退化、参考图颜色迁移和真实耀斑形态设计对照。论文中组合增强的收益、蓝藻任务上的收益和专家路由的收益需要分别验证。
status: draft
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/episodic/2026/10/04/experiments/cyanobacteria/segmentation/EVIDENCE_REVIEW_20261004.md
  title: 蓝藻场景增强：按论文证据重新选方法（重写前全文）
---

# 蓝藻场景增强：按论文证据重新选方法

旧配方能让三组图片看起来不同，专家之间也有互补，但暗化、全图灰化和程序亮纹与真实湖面困难的对应关系仍不清楚。我重新查了增强是否真正用于训练、有没有单算子对照、下游测试是否来自真实场景，以及视角和标签能否迁移到 V1 航拍图。

## 蓝藻合成能解决什么

Barrientos-Espillco 等把真实藻斑以 0.8–0.9 的权重混入水面背景，所得 1,200 张都是合成图。加入组合常规增强后，Blooms IoU 从 40.54% 升至 82.94%，独立真实测试只有18张近水面照片，合成图用 Labelme 人工标注。我们此前跨水色、波纹贴斑块时也遇到贴纸感，强行匹配颜色又会削弱藻斑。这个方向更适合扩充形态和位置。

SDXL 研究从1,400张生成图中人工选出600张，经 GroundingDINO、SAM 和人工修正重标。SWIRIS 在3,011张真实水库图像基础上引入 ControlNet，生成涉及裁剪、放大和筛选，标签如何同步尚不清楚，原提示还排除了航拍。两者都暂缓用于需要沿用像素标签的批量增强。

## 优先试哪些机制

- **暗光**。MAET 可从普通 RGB 近似逆转相机处理，再模拟曝光、信号相关噪声和量化。实际训练函数用截断正态采样曝光。DAI-Net 的反例值得保留，DSFD 单加 Dark ISP 后 mAP 从15.2降到11.6，需单独验证退化算子的收益。
- **弱分离**。先找藻水难分的真实训练图。MODS 中 DeepLab3+ 不迁色、分别迁色、平均参考色的 F1 为85.9、80.7、87.0。FDA 可作备选，但低频幅度替换可能动到绿色判别线索，也未必降低对比。
- **反光**。用真实耀斑的形态、范围和饱和程度约束生成。无人机去反光研究里的人工饱和斑用于评估恢复效果，程序波纹的训练收益仍未知。

我建议固定模型，先做同图对照，再构建全量数据。参考图只取 train，按源图和日期隔离，遮蔽到看不清目标时重新判断标签。找不到真实对应的场景就保留为合成压力测试。真实湖面泛化另需实景检验。这轮调研没有改配方或启动训练。

延伸阅读　[正式训练增强图对照](/episodic/2026/10/04/experiments/cyanobacteria/segmentation/results-epoch-20261004/visual-review.md) · [蓝藻场景增强原型](/semantic/entities/projects/cyanobacteria/segmentation/scene-routing.md)

[《蓝藻场景增强：按论文证据重新选方法》的完整记录与原始材料](/archive/records/episodic/2026/10/04/experiments/cyanobacteria/segmentation/EVIDENCE_REVIEW_20261004.md)
