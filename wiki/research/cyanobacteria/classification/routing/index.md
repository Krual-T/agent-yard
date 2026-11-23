# routing

## 文档

* [五级水华分类路由：专家监督、分差与最终验证](nima-final-validation-audit.md) - 11月22日正式导出后逐图复算；NIMA复用专家训练来源，默认路由77.63% F1、85.80%重度召回；分差最大的四分之一图贡献89.64%的EMD遗憾
* [NIMA 新旧路由公平性：固定同一组专家比较谁选得好](nima-within-pool-fairness.md) - 把场景直连、历史MSE和本轮四组拆开；固定专家和八天训练图，分别在样本内与折外三专家上做组内对照
* [分类专家路由相关工作与改进方案](related-work-and-remedies.md) - 调研MixQualNet、动态分类器选择与多专家Learning to Defer；相对代价冻结头对照已完成，场景组监督与pooled通用候选待验证
* [蓝藻分类路由版本核对与收益分析](version-and-gain-analysis.md) - 11月22日NIMA路由第二阶段训练中；v1.1.3评分下比pooled的Macro-MAE低6.1%、F1低0.50个百分点，三张边界复核后有序收益翻转
