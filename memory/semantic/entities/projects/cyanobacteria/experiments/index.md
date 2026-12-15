# experiments

## 文档

* [蓝藻实验总表](/semantic/entities/projects/cyanobacteria/experiments/catalog.md) - 按任务、训练标签与评分口径导航已有实验；当前结论、旧方案、重评分和部署试点分别标明
* [蓝藻五级分类v1.1：日期划分、专家与路由](/semantic/entities/projects/cyanobacteria/experiments/classification-severity-v11.md) - 保存11月19—21日v1.1冻结划分、原图与场景测试、路由和pooled结果；v1.1.1与v1.1.2由当前训练页维护
* [蓝藻分类 v1.1.1：人工复核后的 E0 重训](/semantic/entities/projects/cyanobacteria/experiments/classification-v111-e0.md) - 冻结标签、28轮早停、Macro-MAE与Macro-F1双best以及前10轮历史记录
* [蓝藻分类 v1.1.1：八项有序损失与 CORAL 诊断](/semantic/entities/projects/cyanobacteria/experiments/classification-v111-losses.md) - 同一710张原图验证的损失筛选、CORAL解码纠正和阈值学习率对照
* [蓝藻分类 v1.1.1：NIMA 三场景专家、pooled 与路由](/semantic/entities/projects/cyanobacteria/experiments/classification-v111-nima-experts.md) - 保留专家训练配方与进度；正式最终评分、场景直连及折外对照分别链接
* [蓝藻分类 v1.1.2：NIMA 原图重训](/semantic/entities/projects/cyanobacteria/experiments/classification-v112-nima.md) - 25轮早停与双best验证；710张原图验证，保留按新旧标签重评分的区别
* [DeepLab水面五级有序分割与v1.2.1](/semantic/entities/projects/cyanobacteria/experiments/deeplab-v121.md) - 11月21日02:04已更新7860的v1.2.1；1112张预标按污染等级归组、最多6区，等级像素不变，88份人标保留
* [DeepLab五级分割156张重训与v1.3覆盖](/semantic/entities/projects/cyanobacteria/experiments/deeplab-v13-20261124.md) - 11月24日v1.3已覆盖；156张人标、batch32固定40轮，整图训练集mIoU73.76%；继承156份人标并导入1044张预测
* [蓝藻与水葫芦 MAE 的早期基线](/semantic/entities/projects/cyanobacteria/experiments/early-baselines.md) - 2026 年 8 月的数据隔离、迁移失败、E0 选择及可部署路由限制
* [MBAUNet 的 V1 RGB 迁移实验](/semantic/entities/projects/cyanobacteria/experiments/mbaunet-v1.md) - RGB迁移版在V1测试前景IoU为72.69%、低于E0的76.33%；469万参数、约快三倍，低分集中在低对比度漏检和浑浊水面误检
* [蓝藻单次日期折外路由对照：A100 与 batch 24](/semantic/entities/projects/cyanobacteria/experiments/nima-date-oof-a10024.md) - 11月23日末轮和折内最佳均跑完，正式三专家上场景改选为79.50%和79.49%；已补固定专家的八日组内对照，未达五折启动条件
* [NIMA水华路由：单次日期折外监督对照](/semantic/entities/projects/cyanobacteria/experiments/nima-oof-pilot-20261122.md) - 保留单次日期折外监督的冻结设计；11月23日A100末轮与折内最佳对照均完成，未达五折启动条件，结果见独立实验页
* [NIMA水华路由：期望遗憾、采样和软融合的配对实验](/semantic/entities/projects/cyanobacteria/experiments/nima-router-probes.md) - 18组冻结头单变量与组合对照；单换期望遗憾基本打平，偏向高分差图的抽样改善重度召回，软融合未优于Top-1，冻结顶层特征可识别94.68%的合成场景
* [NIMA水华路由：按退化场景直连专家](/semantic/entities/projects/cyanobacteria/experiments/nima-scene-direct.md) - 6390张开发验证图上，冻结场景探针接同名专家达到79.49% Macro-F1和93.83%重度召回；反光专家在本场景的训练与验证相对表现翻转，186张漏选中125张来自其他场景
* [v1.1.2标签下冻结特征路由的相对代价对照](/semantic/entities/projects/cyanobacteria/experiments/router-relative-cost-v112.md) - 三组配对种子均改善：F1由70.33%到70.91%，Macro-MAE由0.20743到0.20566；六次40轮CPU训练合计4分19秒
* [SAM 3 蓝藻重标注试验](/semantic/entities/projects/cyanobacteria/experiments/sam3-v1-pilot.md) - 权重已下载；28图文字预标对提示和阈值敏感，green algae整图产出5／28至13／28张，A01与B02点框辅助效果不同
* [蓝藻二值分割 V1：三场景增强与专家互补](/semantic/entities/projects/cyanobacteria/experiments/segmentation-experts-v1.md) - 10月2—5日二值分割专家训练、预算变化与理想路由空间
* [蓝藻二值分割 V1：路由目标与泛化结论](/semantic/entities/projects/cyanobacteria/experiments/segmentation-routing-v1.md) - 10月5—7日二值分割路由对照、oracle口径及已完成的失败诊断
