# cyanobacteria-classification-routing

## 文档

* [分类专家路由相关工作与改进方案](related-work-and-remedies.md) - 调研MixQualNet、动态分类器选择与多专家Learning to Defer；相对代价冻结头对照已完成，场景组监督与pooled通用候选待验证
* [v1.1.2标签下冻结特征路由的相对代价对照](relative-cost-experiment.md) - 三组配对种子均改善：F1由70.33%到70.91%，Macro-MAE由0.20743到0.20566；六次40轮CPU训练合计4分19秒
* [蓝藻分类路由版本核对与v1.1失效分析](调研报告.md) - 11月22日按v1.1.2重计分旧权重：路由F1为69.84%、pooled为71.01%，固定三专家F1上限78.00%、准确率上限80.56%
