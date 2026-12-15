---
type: Note
title: 2026-11-14 复盘准备：从低分样本追到标注口径，收拢开题主线
description: 少坤从MBAUNet低分样本发现蓝藻标注范围疑似不一致，继而试用SAM3并启动五级区域重标。开题的两条研究主线也明确为分类与分割MAE、二值数据集再层次化。
tags:
- daily-review
- personal-reflection
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/14/days/review.md
  title: 2026-11-14 复盘准备：从低分样本追到标注口径，收拢开题主线（重写前全文）
- resource: "/episodic/2026/11/13/days/review.md"
  title: "2026-11-13 复盘准备：重新核对分类标注与专报体裁"
- resource: "/episodic/2026/11/04/days/review.md"
  title: "2026-11-04 复盘：讲清交付流程，减少逐图用时"
- resource: "/episodic/2026/11/11/days/review.md"
  title: "2026-11-11 复盘准备：让确认有具体对象，让实验保留比较条件"
- resource: "/episodic/weeks/2026/2026-W45/review.md"
  title: "2026-W45 周复盘：明确问题与验收依据"
- resource: "/episodic/weeks/2026/2026-W46/review.md"
  title: "2026-W46 周复盘：从模型结果追到标签，把协作要求落实到动手前"
- resource: "/semantic/entities/projects/cyanobacteria/annotation/workspace.md"
  title: "蓝藻标注工作台"
- resource: "/semantic/entities/projects/hhu-masters-research-planning.md"
  title: "河海硕士学业与蓝藻项目规划"
- resource: "/semantic/entities/projects/cyanobacteria-water-bloom-vision.md"
  title: "蓝藻水华视觉识别项目总览"
- resource: "/semantic/methods/independent-judgment.md"
  title: "提问前判断记录"
- resource: "/semantic/entities/projects/cyanobacteria/data/labels-and-versions.md"
  title: "蓝藻数据、标签与版本"
- resource: "conversation://codex/01a1daae-7003-7490-801c-8c53d7c8fa1f"
  title: "2026-11-14 复盘准备：从低分样本追到标注口径，收拢开题主线 · preparation-conversation"
- resource: "https://www.cvat.ai/resources/blog/how-to-create-data-annotation-guidelines"
  title: "2026-11-14 复盘准备：从低分样本追到标注口径，收拢开题主线 · annotation-guidelines-reference"
---

# 2026-11-14 复盘准备：从低分样本追到标注口径，收拢开题主线

## 淡色水面为什么算水华，深绿的却没算

MBAUNet完整训练结束后，沿用V1二值标签和896中心ROI，按验证集选模，测试前景IoU为72.69%，比E0的76.33%低3.64个百分点。RGB迁移版约469万参数，同一RTX3090上模型前向中位耗时12.71毫秒，E0为38.02毫秒。速度优势和精度损失都有了具体尺度。

少坤看过新增的24张低分图，点出了A01和B02。有些很淡的区域被标进水华，更绿的地方却被排除。两图的ISAT多边形与掩膜逐像素一致，原标注也没解释稀薄藻区如何取舍。我建议把两图放在一起，结合光照、水体背景和可见聚集特征校准纳入条件。两图如何改标、局部0级与1级如何区分，当时都还没定。

## 自动候选交给人工改区

固定28张诊断图试跑SAM3，整图提示`green algae`的概念置信度从0.5降到0.2，产生掩膜的图片从5张增到13张。A01点选时连指定为背景的反光点也被纳入，B02点框则找到了符合提示的靠岸区域。我建议用它提供候选，少坤尚未采纳这批掩膜。

少坤要求沿用分类五级重标，统一区域名，支持分区合并、框选推理和自选聚类块数。五级编辑器上线正式7860，独立保存进度，旧1200张采纳决定保留。新区默认0级，人工完成后才导出，存疑或忽略区按无效处理。编辑器补上圈选、锚点拖动和撤销重做。我暂按保护人工区域、存疑区和T区，允许重圈默认0级参考区实现，保护范围仍待确认。E0与SAM3常驻GPU0后，同框第二次请求分别约1.69秒和1.60秒，整张图的判断、等待和返工用时还没测齐。

## 开题写到哪一层

少坤预计11月21日前写开题报告。他发现无、轻度、重度三档在实践中容易判得不一致，推荐五级。研究围绕分类与分割MAE、二值数据集再层次化展开。他觉得把层次化标注和自适应模型选择直接并列进题名限制太多。开题应讲研究问题、拟研究内容和路线，实践演变留给毕业论文。第二项还需讲清比较方法、评价依据和独立贡献。

延伸阅读　[MBAUNet 的 V1 RGB 迁移实验](/semantic/entities/projects/cyanobacteria/experiments/mbaunet-v1.md) · [SAM 3 蓝藻重标注试验](/semantic/entities/projects/cyanobacteria/experiments/sam3-v1-pilot.md) · [蓝藻水华、均匀绿水与分割标注口径](/semantic/concepts/computer-vision/bloom-definition-and-labeling.md) · [蓝藻标注工作台上线与分类复核历史（11月13—22日）](/episodic/2026/11/13/cyanobacteria-workspace-20261113-22.md)

[《2026-11-14 复盘准备：从低分样本追到标注口径，收拢开题主线》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/14/days/review.md)
