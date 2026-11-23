# classification

## 目录

* [diagnostics](diagnostics/)
* [ordinal](ordinal/)
* [routing](routing/)

## 文档

* [蓝藻分类的专家路由、数据增强与架构论文调研](literature.md) - 按完整模型选择、专家互补、水面RGB与显微蓝藻分类筛选论文；优先阅读MDCS、RIDE、Expert Gate及形态判别和风格增强方法
* [蓝藻分类论文深读与方法适配](methods.md) - 整理长尾、增强、SigLIP图文适配与过拟合诊断；区分两篇HAB模型迁移条件、可复用改进及现有代码已覆盖的手段
* [蓝藻分类 MAE v2 上限与低收益诊断](morphology-v2-diagnosis.md) - 冻结v2测试有541个来源，原图错121张、派生图错1152张；片状与堆积召回不足，69.79%的派生错误来自专家共同答错
