---
type: Experiment Record
title: 重度区域Copy-Paste的日期五折对照
description: 在相同日期五折上加入重度Copy-Paste后，SORD重度召回折均值提高11.23个百分点，五级mIoU从30.06%降至28.92%。重度精确率也有改善，代价主要集中在0级和2级。
tags:
- cyanobacteria
- segmentation
- copy-paste
- cross-validation
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/25/experiments/cyanobacteria-severe-copy-paste.md
  title: 重度区域Copy-Paste的日期五折对照（重写前全文）
- resource: "conversation://codex/01a20cc0-1ad5-7282-93ee-c6a9e8c841e7"
  title: "询问重度日期数并要求复制重度像素训练，追加随机丢弃、光滑边缘、大角度旋转和效果预览"
- resource: "https://openaccess.thecvf.com/content/CVPR2021/html/Ghiasi_Simple_Copy-Paste_Is_a_Strong_Data_Augmentation_Method_for_Instance_CVPR_2021_paper.html"
  title: "重度区域Copy-Paste的日期五折对照 · Simple Copy-Paste，CVPR 2021"
- resource: "https://openaccess.thecvf.com/content/WACV2021/html/Olsson_ClassMix_Segmentation-Based_Data_Augmentation_for_Semi-Supervised_Learning_WACV_2021_paper.html"
  title: "重度区域Copy-Paste的日期五折对照 · ClassMix，WACV 2021"
---

# 重度区域Copy-Paste的日期五折对照

少坤先问有多少个日期拍到了重度水华。185张冻结人标覆盖16个日期，其中11日、50张图含4级区域。按1024×768掩膜统计，8,259,677个重度像素中，87.52%来自2025年8月24日和9月15日。少坤提出把重度区域复制到其他图训练，还希望随机丢弃一部分、柔化边缘、大角度旋转，并看真实合成效果。

## 怎样复制重度区域

助手保留原512裁剪和增强随机序列，每张训练图有50%概率尝试粘贴。供体只从当前折其他训练日期中选，先等概率选日期，再等概率选含重度的图。内部验证和外层测试图片均不参与。

首版预览露出方角，随后在最大256×256窗口内加随机内接椭圆。图像和掩膜同步旋转90°至270°，成片丢弃10%至40%的候选区域，边缘向内羽化4像素。透明度达到0.95的内部标4级，混色过渡带标255忽略。只覆盖原来0至3级的水面，保留背景和已有重度。三次选址仍凑不够64个明确重度像素就跳过。

## 多找回的重度付出了什么代价

沿用SORD(KL)＋0.5 Dice和原五折，在单张A100 80GB上以物理batch 32、梯度累积1、seed 42、16-mixed训练，每折40轮，五折共37分03秒。内部验证选模，外层统一MAP评分。

五折中四折重度召回提高，均值从40.03%升至51.26%。五级mIoU两折升、三折降，均值从30.06%降至28.92%。合并185张后，重度召回从46.21%升至52.46%，精确率从61.52%升至63.67%，重度IoU提高4.53个百分点。与此同时，0、2级IoU分别下降5.47、2.58个百分点，轻度误判为0级的像素从约294万增至452万。

增强组训练与外层测试mIoU仍差37.01个百分点。复制增加了训练时见到重度的机会，真实采集日期仍只有11个。我建议保留原SORD作基线，把增强版留作重度漏检代价较高时的候选。各增强步骤的贡献尚未拆开，继续选方案后还需用新日期检验泛化。

[对话《询问重度日期数并要求复制重度像素训练，追加随机丢弃、光滑边缘、大角度旋转和效果预览》](conversation://codex/01a20cc0-1ad5-7282-93ee-c6a9e8c841e7)

延伸阅读　[185张五级分割的日期分组五折测试](/episodic/2026/11/24/experiments/cyanobacteria-185-fivefold.md)

[《重度区域Copy-Paste的日期五折对照》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/25/experiments/cyanobacteria-severe-copy-paste.md)
