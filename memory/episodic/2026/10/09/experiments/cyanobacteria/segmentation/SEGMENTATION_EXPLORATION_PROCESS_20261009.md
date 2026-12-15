---
type: Research Record
title: 蓝藻分割与专家路由：尝试过程复盘
description: 少坤和我从场景增强出发，训练了三个互有优势的蓝藻分割专家，再让路由器按每张图的实际分割收益选择专家。改变训练数据范围比后期微调监督规则更关键，最终并列监督版与低学习率版基本持平。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/09/experiments/cyanobacteria/segmentation/SEGMENTATION_EXPLORATION_PROCESS_20261009.md
  title: 蓝藻分割与专家路由：尝试过程复盘（重写前全文）
- resource: "/episodic/2026/10/09/experiments/cyanobacteria/segmentation/SEGMENTATION_WORK_SUMMARY_20261009.md"
  title: "蓝藻项目分割阶段工作整理"
- resource: "/semantic/entities/projects/cyanobacteria-water-bloom-vision.md"
  title: "蓝藻水华视觉识别项目总览"
- resource: "/semantic/entities/projects/cyanobacteria/segmentation/scene-routing.md"
  title: "蓝藻场景增强原型"
- resource: "/episodic/2026/10/02/experiments/cyanobacteria/segmentation/THREE_SCENES_V1.md"
  title: "三场景完整训练数据集与专家训练"
- resource: "/episodic/2026/10/03/experiments/cyanobacteria/segmentation/SCENE_EVALUATION_V1.md"
  title: "V1 四模型 × 三场景评测"
- resource: "/episodic/2026/10/03/experiments/cyanobacteria/segmentation/MATCHED_RUN_STOPPED.md"
  title: "步数实验已停止"
- resource: "/episodic/2026/10/03/experiments/cyanobacteria/segmentation/EPOCH_RETRAIN_V1.md"
  title: "V1 纯增强数据、完整轮次重训"
- resource: "/episodic/2026/10/04/experiments/cyanobacteria/segmentation/results-epoch-20261004/diagnosis.md"
  title: "三场景专家差异、混合优势与下一步"
- resource: "/episodic/2026/10/04/experiments/cyanobacteria/segmentation/MECHANISM_SCENES_V1.md"
  title: "V1 成像机制增强与专家训练"
- resource: "/episodic/2026/10/05/experiments/cyanobacteria/segmentation/ROUTING_REVIEW_20261005.md"
  title: "V1 三专家性能监督路由：调研与推荐方案"
- resource: "/episodic/2026/10/06/experiments/cyanobacteria/segmentation/ROUTER_CURRICULUM_20261006.md"
  title: "V1两阶段课程学习与收益感知路由"
- resource: "/episodic/2026/10/06/experiments/cyanobacteria/segmentation/ADAPTED_ROUTER_DIAGNOSIS_20261006.md"
  title: "路由仍不理想的实证排查"
- resource: "/episodic/2026/10/06/experiments/cyanobacteria/segmentation/ROUTER_COST_AND_SELECTION_20261006.md"
  title: "SigLIP选模修复、完整代价与选择行为对照"
- resource: "/episodic/2026/10/07/experiments/cyanobacteria/segmentation/ROUTER_SCENE_PRETRAIN_RESULTS_20261007.md"
  title: "场景预训练及路由完整结果"
- resource: "/episodic/2026/10/07/experiments/cyanobacteria/segmentation/ROUTER_SPLIT_TRAINING_20261007.md"
  title: "增强训练集上的性能路由"
- resource: "/episodic/2026/10/07/experiments/cyanobacteria/segmentation/ROUTER_COST_CURRICULUM_RUN_20261007.md"
  title: "官方 SigLIP 初始化的课程与代价对照"
- resource: "/episodic/2026/10/07/experiments/cyanobacteria/segmentation/ROUTER_COST_CURRICULUM_ANALYSIS_20261007.md"
  title: "路由错选代价与课程学习核对"
- resource: "/episodic/2026/10/07/experiments/cyanobacteria/segmentation/ROUTER_LEARNING_DIAGNOSIS_20261007.md"
  title: "路由为何很早达到最好成绩"
- resource: "/episodic/2026/10/07/experiments/cyanobacteria/segmentation/ROUTER_DIAGNOSTIC_TRAINING_20261007.md"
  title: "SigLIP路由解冻对照"
- resource: "/episodic/2026/10/07/experiments/cyanobacteria/segmentation/ROUTER_FAILURE_ANALYSIS_20261007.md"
  title: "路由失败分析：监督目标、场景捷径与专家能力边界"
- resource: "/episodic/2026/10/07/experiments/cyanobacteria/segmentation/ROUTER_UTILITY_20261007.md"
  title: "路由像素收益监督对照"
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/cyanobacteria-scene-augmentation/SEGMENTATION_EXPLORATION_PROCESS_20261009.md"
  title: "蓝藻分割与专家路由：尝试过程复盘 · original-research-record"
- resource: "s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/results-epoch-20261004/report.md?versionId=6d321e72-3af1-4775-8ee2-0721d5cad199"
  title: "结果"
- resource: "s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/results-epoch-20261004/pool_ablation.md?versionId=2b5808fe-c3c7-4435-bdb8-91cd56fb2955"
  title: "删除对照"
- resource: "s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/results-mechanism-20261005/report.md?versionId=00dfd406-1b44-44a6-83c7-8399d1f61c49"
  title: "结果"
- resource: "s3://lifekernel/data/wiki/cyanobacteria/curation-20261123/evidence/tmp/cyanobacteria-process-20261009/cyanobacteria-exploration.html?versionId=c904fbc6-1128-4341-94cb-8cd947a85aee"
  title: "蓝藻探索过程"
---

# 蓝藻分割与专家路由：尝试过程复盘

## 三个专家值得都留下吗

国庆开始时已有 V1 数据和 Gamma 消融选出的 E0。少坤想用增强造出不同场景，再分别训练专家。首批180张预览里，人工反光有整齐条纹，按亮度筛出的暗光图还混着白天的绿色水面。真实藻斑粘贴在水色相近时较自然，跨场景容易露出贴图痕迹。生成138张合成图后，少坤决定直接做完整三场景数据，8轮小试中途停止。

首版专家混入原图，还按原图验证选模。少坤提出补训三场景混合模型 pooled，验证和测试也要覆盖增强场景。我们停掉统一步数试验，改用纯增强数据跑完整 epoch。暗光和低对比专家平均成绩都没赢过 pooled，但分别删掉它们，三专家理想选择的全局前景 IoU 会损失1.53和1.49个百分点。

于是保留三者，查看实际训练图并参考成像研究，把简单压暗、压缩对比度和程序波纹改为曝光衰减加噪声、参考图颜色迁移并保留细节、局部随机耀斑。重训后，按场景选同名专家的验证前景 IoU 为77.96%，pooled 为77.91%，理想选择可达80.77%。

## 路由究竟学到了什么

六日期开发实验从 ResNet18 软标签起步，补回两阶段课程后比较骨干，留下 SigLIP2。我修复了第二阶段无法保留第一阶段权重的问题，再改用差距加权的成对排序。路由会切换专家，但76.25%的前景 IoU 还低于1,000次源图整块置乱的均值76.56%。先学场景再学性能达到77.21%，直接按场景选反而有77.79%。

少坤追问训练集用在哪里，才发现性能学习一直局限于1,674张增强验证图。改用7,389张增强训练图后，首版测试达到75.68%，pooled 为73.07%。随后用最好与最差相差至少5个百分点筛选首阶段样本，补进此前遗漏的313张图。低学习率版达到75.72%。失败图里既有选错好专家的情况，也有三个专家全都分差的情况。

改用 `TP−λFP` 后没有一轮超过起点。最后按少坤的建议，只在前景 IoU 精确并列时比较背景 IoU。测试达到75.73%，150张可区分冠军的并列图中新旧版都选对102张。少坤认为收益已够，9日确认分割基本完成，转入成果整理。

延伸阅读　[SigLIP 2与领域MiT-B3部分解冻路由](/episodic/2026/10/06/experiments/cyanobacteria/segmentation/ROUTER_ADAPTED_BACKBONES_20261006.md) · [前景IoU并列时使用背景IoU的最小对照](/episodic/2026/10/07/experiments/cyanobacteria/segmentation/ROUTER_TIES_20261007.md) · [V1 ResNet-18 路由试运行](/episodic/2026/10/06/experiments/cyanobacteria/segmentation/ROUTER_RESNET18_20261006.md) · [原MAE训练方案与ResNet-18试运行对照](/episodic/2026/10/06/experiments/cyanobacteria/segmentation/ORIGINAL_TRAINING_REVIEW_20261006.md)

[《蓝藻分割与专家路由：尝试过程复盘》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/09/experiments/cyanobacteria/segmentation/SEGMENTATION_EXPLORATION_PROCESS_20261009.md)
