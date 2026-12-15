---
type: ResearchReport
title: 蓝藻分类路由版本核对与收益分析
description: 少坤追问分割路由为何有效、分类路由为何收益有限。复算显示，分割的优势集中在特定增强测试集，分类的额外收益主要来自低对比，三张原图的判级就能改变路由与pooled的错级误差排名。
tags:
- cyanobacteria
- classification
- routing
- error-analysis
- ordinal-classification
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/22/experiments/cyanobacteria/classification/routing/version-and-gain-analysis.md
  title: 蓝藻分类路由版本核对与收益分析（重写前全文）
- resource: "/episodic/2026/10/09/experiments/cyanobacteria/segmentation/SEGMENTATION_WORK_SUMMARY_20261009.md"
  title: "蓝藻项目分割阶段工作整理"
- resource: "/episodic/2026/10/07/experiments/cyanobacteria/segmentation/ROUTER_TIES_20261007.md"
  title: "前景IoU并列时使用背景IoU的最小对照"
- resource: "/episodic/2026/11/12/experiments/cyanobacteria/classification/morphology-v2-diagnosis.md"
  title: "蓝藻分类 MAE v2 上限与低收益诊断"
- resource: "/semantic/concepts/computer-vision/expert-routing.md"
  title: "分类专家路由相关工作与改进方案"
- resource: "ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/classification-severity-v112-nima-20261121/data/splits/val_original.jsonl"
  title: "11月21日冻结的v1.1.2验证标签；按annotation_id、source_id与capture_date核对710来源"
- resource: "ssh://hhu-lab-a100-zhoujunyu/home/zhoujunyu/tsk-classification-severity-v11-router-20261120/router_rank_mae/performance_matrix.jsonl"
  title: "v1.1三个冻结专家的训练与验证逐图预测"
- resource: "ssh://hhu-lab-a100-zhoujunyu/home/zhoujunyu/tsk-classification-severity-v11-router-20261120/router_rank_mae/validation_predictions_macro_mae.jsonl"
  title: "v1.1路由Macro-MAE所选权重的验证选择和分类预测"
- resource: "ssh://hhu-lab-a100-zhoujunyu/home/zhoujunyu/tsk-classification-severity-v11-router-20261120/router_rank_mae/history.json"
  title: "冻结头5轮与末端微调12轮的真实训练曲线"
- resource: "ssh://hhu-lab-a100-zhoujunyu/home/zhoujunyu/tsk-classification-severity-v11-pooled-20261120/reports/pooled/macro_mae/validation_report.json"
  title: "pooled第2轮EMA的独立验证报告及同目录逐图预测"
- resource: "ssh://hhu-lab-a100-zhoujunyu/home/zhoujunyu/tsk-classification-severity-v11-router-20261120/code/src/cyanobacteria_mae/classification_mae.py"
  title: "be375fb中的效用目标、类别加权MSE、两阶段训练和选模"
- resource: "https://scikit-learn.org/stable/modules/generated/sklearn.ensemble.StackingClassifier.html"
  title: "官方Stacking文档的样本外预测与训练来源复用过拟合说明"
- resource: "https://deslib.readthedocs.io/en/latest/modules/static/oracle.html"
  title: "动态专家选择中固定专家池的Oracle准确率上限定义"
- resource: "https://arxiv.org/abs/2004.07780"
  title: "Shortcut Learning in Deep Neural Networks，泛化不足的解释框架"
---

# 蓝藻分类路由版本核对与收益分析

我先把几轮容易混淆的实验分开。早期77.73%的路由Macro-F1来自五类形态分类、medium单档和BCE监督。11月20日完成的v1.1已经改做五级严重程度，按专家绝对错级数给分。随后v1.1.1的NIMA路由改用五级分布的EMD。两轮有序分类都让路由从RGB预测专家效用，推理时只调用一位专家。

### 旧路由还有多少选择空间

v1.1的19152张训练图中，79.17%给三位专家的错级代价相同。验证中1378张有差异，路由有526张没选到最低代价，其中504张原本有专家答对。另有1561张三位全错。路由F1为65.97%，全场景单模型pooled为66.15%。知道真值后，固定三专家逐图选择的F1上限为75.16%。

换成v1.1.2给旧预测重评分，710个来源中128个改级，路由和pooled的F1分别为69.84%、71.01%。pooled能答对三专家共同错图中的102张，把它加入候选后，F1上限从78.00%升到79.80%。直接等权平均三位或四位的概率都输给pooled，值得另试学习何时选它。

### NIMA的收益集中在哪里

第二阶段训练期间，我用第一阶段第5轮缓存特征复算同6390张验证图。按完整v1.1.3，共同起点、pooled、路由F1依次为75.26%、81.38%、80.88%。路由比pooled在低对比提高3.06个百分点，在反光下降3.78个百分点。重度召回从80.70%升到87.13%，整体Macro-MAE低6.13%，跨至少两级的错误却多13张。按少坤判断将三张原图的27个变体从4改评为3，路由Macro-MAE反高1.42%。这些数字来自训练中快照，后来正式导出另做了端到端复验。

分割路由在V1增强测试集比pooled多2.66个前景IoU百分点，同轮验证低0.38点，V2原图及排除V1日期的子集分别低0.72、1.28点。标注范围也变过。要判断分割的差距加权排序是否适合分类，我建议固定专家、标签和评测日期，再与效用MSE配对比较。

[现场记录《v1.1路由Macro-MAE所选权重的验证选择和分类预测》](ssh://hhu-lab-a100-zhoujunyu/home/zhoujunyu/tsk-classification-severity-v11-router-20261120/router_rank_mae/validation_predictions_macro_mae.jsonl) · [现场记录《11月21日冻结的v1.1.2验证标签；按annotation_id、source_id与capture_date核对710来源》](ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/classification-severity-v112-nima-20261121/data/splits/val_original.jsonl)

延伸阅读　[固定分割路由在V2原图及独立日期子集未超过pooled，同图固定预测的标注版本对照](/episodic/2026/10/15/experiments/cyanobacteria/segmentation/MAE_V2_ORIGINAL_TEST_20261015.md) · [旧形态分类medium版BCE路由的77.73%验证结果](/semantic/entities/projects/cyanobacteria/history/classification-morphology-first-round.md) · [v1.1训练、pooled与路由运行入口，以及v1.1.1 NIMA后续队列](/semantic/entities/projects/cyanobacteria/classification/overview.md) · [v1.1.3的14:16冻结版本、三张口头判断差异及专家根因实验](/episodic/2026/11/22/experiments/cyanobacteria/classification/diagnostics/minority-labels-20261122.md)

[《蓝藻分类路由版本核对与收益分析》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/22/experiments/cyanobacteria/classification/routing/version-and-gain-analysis.md)
