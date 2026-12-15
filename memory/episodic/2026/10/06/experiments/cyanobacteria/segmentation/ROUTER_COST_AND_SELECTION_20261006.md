---
type: Research Record
title: SigLIP选模修复、完整代价与选择行为对照
description: SigLIP 允许保留微调前权重后，开发前景 IoU 从75.78%升至76.14%，改用三对专家的代价监督后达到76.25%。三组实际成绩都没有超过条件置乱均值，尚未检出路由针对具体源图选择专家的额外收益。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/06/experiments/cyanobacteria/segmentation/ROUTER_COST_AND_SELECTION_20261006.md
  title: SigLIP选模修复、完整代价与选择行为对照（重写前全文）
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/cyanobacteria-scene-augmentation/ROUTER_COST_AND_SELECTION_20261006.md"
  title: "SigLIP选模修复、完整代价与选择行为对照 · original-research-record"
- resource: "s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/results-siglip2-selection-fixed-20261006/summary.json?versionId=8a4854a3-64a4-42bb-8292-680824b819b0"
  title: "修复CE历史"
- resource: "s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/results-siglip2-pairwise-20261006/summary.json?versionId=b3e53598-84aa-4ba1-ac5a-31d39ae76fd4"
  title: "pairwise历史"
- resource: "s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/analyze_router_selection.py?versionId=869deaff-3878-4fc8-b983-ff051c47da3b"
  title: "SigLIP选模修复、完整代价与选择行为对照 · analyze_router_selection.py"
- resource: "s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/results-selection-20261006/original/selection_analysis.md?versionId=ed7144db-7cb2-4e5a-b64b-0bad8bca9602"
  title: "统计与自检"
- resource: "s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/run_scene_router_followup.sh?versionId=b16ffa24-a7c3-4553-b3f6-e697f1283506"
  title: "后续流水线"
- resource: "s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/results-selection-20261006/selection-fixed/selection_analysis.md?versionId=76b056b2-124b-445e-82e7-60f3a8688824"
  title: "修复CE"
- resource: "s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/results-selection-20261006/pairwise/selection_analysis.md?versionId=f7e8f9a8-5c6b-41b4-8e79-8250328f3dfb"
  title: "SigLIP选模修复、完整代价与选择行为对照 · pairwise"
- resource: "s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/check_router_cost.py?versionId=4904015f-1774-44f5-9ff6-48b50f4ab504"
  title: "SigLIP选模修复、完整代价与选择行为对照 · check_router_cost.py"
---

# SigLIP选模修复、完整代价与选择行为对照

## 修复选模，再比较错选代价

少坤同意继续实验，并要求查清路由有没有学会选专家。六日期开发划分、V1 纯增强数据和三专家 Top-1 部署保持不变。先让第二阶段第0轮参与选模，再把两阶段的最佳专家交叉熵换成三对专家的 IoU 差加权 logistic 排序损失。每对按差值绝对值加权，并列贡献为零，除以当阶段训练子集每图三对绝对差之和的均值。这样第三名落后多少也进入了监督。内部仍按聚合前景 IoU 选模。

修复交叉熵版最终训练9+4轮，两两排序版8+0轮。后者前景、背景、mIoU 为76.25%、85.67%、80.96%，前景比修复版高0.11点，损失超过5点的错选从376降至345个。改善主要来自反光，暗光和弱分离略降。混合模型前景仍有77.91%。两版均完成 RGB 到单专家掩膜推理。

## 把选择与源图的对应关系打乱

专家编号没有大小意义，我按各类选择比例计算 `p(1-p)`。两两排序版选暗光、弱分离、反光625、717、332次，方差分别为0.2340、0.2449、0.1590。186张源图中，18张始终选同一专家，95张选过两个，73张选过三个。

我在每个日期内把同源九个视图的选择整组重排1000次，保留场景、强度频次和同源切换关系。原版、修复版、排序版实际前景分别比置乱均值低0.33、0.17、0.31点，都落在置乱中央95%范围内。排序版实际76.25%，置乱均值76.56%，范围75.98%至77.11%。同强度跨场景957次切换中717次有正收益，但平均对称收益7.08点也低于置乱的7.77点。

## 次日补记

6日晚场景预训练失联。7日查到旧进程已消失，缓存未生成，日志停在7368/7389。系统曾因内存不足杀掉一个约占31.45 GiB的 Python 进程，缺少原启动 PID 核实身份。已改用逐批有限值检查，在新目录恢复训练。场景初始化路由与直接用场景头选专家的对照当时尚无结果。

[《SigLIP选模修复、完整代价与选择行为对照》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/06/experiments/cyanobacteria/segmentation/ROUTER_COST_AND_SELECTION_20261006.md)
