# cyanobacteria-classification-routing

## 文档

* [分类专家路由相关工作与改进方案](related-work-and-remedies.md) - 调研MixQualNet、动态分类器选择与多专家Learning to Defer；相对代价冻结头对照已完成，场景组监督与pooled通用候选待验证
* [v1.1.2标签下冻结特征路由的相对代价对照](relative-cost-experiment.md) - 三组配对种子均改善：F1由70.33%到70.91%，Macro-MAE由0.20743到0.20566；六次40轮CPU训练合计4分19秒
* [蓝藻分类路由版本核对与收益分析](调研报告.md) - 11月22日NIMA路由第二阶段训练中；v1.1.3评分下比pooled的Macro-MAE低6.1%、F1低0.50个百分点，三张边界复核后有序收益翻转
