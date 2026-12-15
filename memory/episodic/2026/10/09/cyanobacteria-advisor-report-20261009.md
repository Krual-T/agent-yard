---
type: Research Record
title: 蓝藻分割项目进度汇报
description: 少坤的蓝藻分割阶段汇报比较了混合训练、按已知场景选专家和 MAE 逐图选专家。三场景增强测试集上，MAE 的 mIoU 达到80.26%，比 Baseline 高2.44个百分点，但验证集未领先。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/cyanobacteria/delivery/advisor-report-20261009.md
  title: 蓝藻分割项目进度汇报（重写前全文）
- resource: "git://lifekernel/c7a80f9/research/cyanobacteria-scene-augmentation/advisor-report-20261009/report.md"
  title: "迁移前已保存的完整工作区文稿"
- resource: "conversation://codex/01a152cf-812f-7530-a02c-e6d77ce2e485"
  title: "蓝藻分割项目进度汇报"
- resource: "https://doi.org/10.1016/j.asoc.2023.110315"
  title: "藻斑合成研究"
- resource: "https://doi.org/10.1016/j.eswa.2025.128169"
  title: "SDXL 蓝藻生成研究"
- resource: "https://arxiv.org/abs/2205.03346"
  title: "MAET 论文"
- resource: "https://github.com/cuiziteng/ICCV_MAET"
  title: "作者代码"
- resource: "https://arxiv.org/abs/2105.02359"
  title: "MODS 论文"
- resource: "https://openaccess.thecvf.com/content_CVPR_2020/html/Yang_FDA_Fourier_Domain_Adaptation_for_Semantic_Segmentation_CVPR_2020_paper.html"
  title: "FDA 论文"
- resource: "https://openaccess.thecvf.com/content/WACV2024/papers/Qin_Revolutionize_the_Oceanic_Drone_RGB_Imagery_With_Pioneering_Sun_Glint_WACV_2024_paper.pdf"
  title: "无人机太阳耀斑研究"
- resource: "s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/advisor-report-20261009/export/%E8%93%9D%E8%97%BB%E9%A1%B9%E7%9B%AE%E8%BF%9B%E5%BA%A6%E6%B1%87%E6%8A%A5-20261009.pdf?versionId=b94c3dfe-d370-4c43-88f3-01208b976d5d"
  title: "导出 PDF"
- resource: "s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/archive.tar.zst?versionId=3189f980-1c81-4daf-b9aa-61929909ae95"
  title: "实验完整包"
---

# 蓝藻分割项目进度汇报

## 专家分工能否改善分割

少坤把1,200张标注图先按拍摄日期划分，再为每张图构造三个场景、各三档强度，得到7,389张训练图、1,674张验证图和1,737张测试图。第一版暗光保留太多细节，低对比使全图发灰，反光纹路过于规则。调整后，低照度加入传感器噪声和量化影响，藻水颜色接近场景借用12张训练图的颜色统计并保留局部纹理，反光改用不规则局部亮斑。藻斑位置和形状不变，原标注可以复用。

Baseline 和三个专家均从同一 DeepLabV3+ + MiT-B3 基础模型初始化。Baseline 混合训练，专家各用对应场景的2,463张图。每个专家在自己的场景都超过 Baseline，却没有一个在三类场景中全面领先。

## MAE 怎样学会选择

早期路由只在186张来源图生成的1,674张增强图上交叉训练和评估。完整实验固定三个专家，补齐全部7,389张训练图上的分割成绩，用 SigLIP2 提取特征，按前景 IoU 差距加权学习专家两两排序，前景同分再比较背景。

有313张图的前两名很接近，最差专家却明显落后。按最好与最差的差距筛选首阶段样本，可以先学会避开明显不合适的专家。最终先固定特征网络训练选择头5轮，再以低学习率微调末端12轮，允许保留表现更好的第一阶段权重。推理只运行一个专家。

## 如何读成绩

在896中心区域评测中，按全部测试图的像素汇总，Baseline、已知场景直选同名专家、MAE 的 mIoU 分别为77.82%、79.62%、80.26%。MAE 有91.42%的图片选中同名专家。验证集上 MAE 为82.04%，低于 Baseline 的82.34%。测试集后期参与过错误分析，整幅原图效果仍待验证。

低学习率诊断版中，一张图所选专家前景 IoU 仅41.45%，换反光专家可达96.97%。另一张图最好的专家也只有26.18%。前者值得改进选模，后者需要增强专家自身能力。

该轮分割研发收尾后，汇报建议先查清分类样本4,241张与4,161张的差异和标签冲突，再恢复 ConvNeXtV2 五分类及存在性判断，统一评测。面积复现与接口准备可并行开展。

[《蓝藻分割项目进度汇报》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/cyanobacteria/delivery/advisor-report-20261009.md)
