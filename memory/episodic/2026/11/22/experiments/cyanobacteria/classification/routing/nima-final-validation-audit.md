---
type: ResearchReport
title: 五级水华分类路由：专家监督、分差与最终验证
description: NIMA五级水华路由完成正式导出后，默认权重在v1.1.1开发验证集上取得77.63%的Macro-F1和85.80%的重度召回。专家分差最大的四分之一图片贡献了89.64%的选错代价。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/22/experiments/cyanobacteria/classification/routing/nima-final-validation-audit.md
  title: 五级水华分类路由：专家监督、分差与最终验证（重写前全文）
- resource: "ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/classification-severity-v111-nima-experts-router-20261121/router_nima_emd/performance_matrix.jsonl"
  title: "NIMA三位冻结专家在训练及验证的25542行五级概率、等级、EMD及来源"
- resource: "ssh://hhu-lab-3090-tsk/data1/tsk/cyanobacteria_mae/classification-severity-v111-nima-experts-router-20261121/router_nima_emd/validation_report_macro_mae.json"
  title: "同目录双best正式导出、两份逐图验证预测、训练历史与运行清单；上级data和router-data保存划分"
- resource: "ssh://hhu-lab-a100-zhoujunyu/home/zhoujunyu/tsk-classification-severity-v11-router-20261120/router_rank_mae/validation_report_macro_mae.json"
  title: "旧版正式验证、训练及验证专家矩阵与两份逐图路由预测"
- resource: "ssh://hhu-lab-3090-tsk/home/tsk/projects/worktrees/cyanobacteria_mae/classification-v111-nima-experts-router/src/cyanobacteria_mae/models/components/classification_router.py"
  title: "R740训练源码652a8bb，模型、阶段冻结与RGB预处理；路由拟合和选模见同仓classification_mae.py"
---

# 五级水华分类路由：专家监督、分差与最终验证

两阶段训练结束后，我用正式导出的逐图预测重新计算了路由表现。路由器先看一张384×384的RGB整图，用SigLIP2 Base/16估计三位专家各自的效用，再调用得分最高的一位判级。训练效用取1减五级预测分布与真值的EMD，用MSE拟合。pooled是看过全部场景的独立单模型，未参与三选一。

训练、验证、测试按日期分开，分别有2128、710、709个原图来源，每个来源生成三场景各三档变体。路由监督复用了专家见过的全部2128个训练来源，三位专家都给19152张变体打过分。专家在熟悉来源上的表现可能偏乐观，当时还没有折外监督对照。

### 正式导出改变了哪些判断

按v1.1.1评价6390张验证图，默认的Macro-MAE最佳权重来自第一阶段第5轮。缓存特征评分为0.209968，端到端导出复验为0.210968，Macro-F1为77.63%，准确率76.76%，QWK为0.8848。pooled的F1高0.16个百分点，Macro-MAE为0.225048。路由在18张重度原图的162个变体中答对139张，比pooled多14张。按F1选出的总第15轮导出后F1为77.97%，重度答对140张，Macro-MAE为0.210689。

默认路由选暗光、低对比、反光专家的比例分别为42.68%、47.50%、9.83%。1485张错图中，1004张三位专家全错，481张有正确答案却没选中。若知道真值并逐图选EMD最低者，F1可达85.97%，重度召回95.68%。验证图中59.89%的专家效用极差小于0.01，极差最大的四分之一却占实际所选EMD与逐图最低EMD之差总和的89.64%。

固定默认预测，换用完整v1.1.3标签后，F1为80.83%，Macro-MAE为0.150278，重度命中148/171。三张口头复核未计入。两版路由当时都缺全场景测试预测。

延伸阅读　[v1.1.3的14:16快照、改标与三张3／4级口头分歧](/episodic/2026/11/22/experiments/cyanobacteria/classification/diagnostics/minority-labels-20261122.md) · [蓝藻五级分类v1.1：日期划分、专家与路由](/semantic/entities/projects/cyanobacteria/experiments/classification-severity-v11.md) · [蓝藻分类路由版本核对与收益分析](/episodic/2026/11/22/experiments/cyanobacteria/classification/routing/version-and-gain-analysis.md)

[《五级水华分类路由：专家监督、分差与最终验证》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/22/experiments/cyanobacteria/classification/routing/nima-final-validation-audit.md)
