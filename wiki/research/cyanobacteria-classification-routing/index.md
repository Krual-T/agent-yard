# cyanobacteria-classification-routing

## 文档

* [五级水华分类路由：专家监督、分差与最终验证](nima-final-validation-audit.md) - 11月22日正式导出后逐图复算；NIMA复用专家训练来源，默认路由77.63% F1、85.80%重度召回；分差最大的四分之一图贡献89.64%的EMD遗憾
* [NIMA水华路由：期望遗憾、采样和软融合的配对实验](nima-regret-and-fusion-probes.md) - 18组冻结头单变量与组合对照；单换期望遗憾基本打平，偏向高分差图的抽样改善重度召回，软融合未优于Top-1，冻结顶层特征可识别94.68%的合成场景
* [NIMA水华路由：按退化场景直连专家](nima-scene-to-expert.md) - 6390张开发验证图上，冻结场景探针接同名专家达到79.49% Macro-F1和93.83%重度召回；反光专家在本场景的训练与验证相对表现翻转，186张漏选中125张来自其他场景
* [NIMA水华路由：单次日期折外监督对照](nima-single-date-oof-pilot.md) - 单次日期折外监督对照的冻结设计与16:55启动记录；11月22日晚改为A100、batch 24重训，当前运行入口见算力切换记录
* [NIMA 新旧路由公平性：固定同一组专家比较谁选得好](nima-within-pool-fairness.md) - 把场景直连、历史MSE和本轮四组拆开；固定专家和八天训练图，分别在样本内与折外三专家上做组内对照
* [分类专家路由相关工作与改进方案](related-work-and-remedies.md) - 调研MixQualNet、动态分类器选择与多专家Learning to Defer；相对代价冻结头对照已完成，场景组监督与pooled通用候选待验证
* [v1.1.2标签下冻结特征路由的相对代价对照](relative-cost-experiment.md) - 三组配对种子均改善：F1由70.33%到70.91%，Macro-MAE由0.20743到0.20566；六次40轮CPU训练合计4分19秒
* [蓝藻分类路由版本核对与收益分析](调研报告.md) - 11月22日NIMA路由第二阶段训练中；v1.1.3评分下比pooled的Macro-MAE低6.1%、F1低0.50个百分点，三张边界复核后有序收益翻转
