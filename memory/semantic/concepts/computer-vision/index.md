# computer-vision

## 文档

* [蓝藻分类的专家路由、数据增强与架构论文调研](/semantic/concepts/computer-vision/bloom-classification-literature.md) - 按完整模型选择、专家互补、水面RGB与显微蓝藻分类筛选论文；优先阅读MDCS、RIDE、Expert Gate及形态判别和风格增强方法
* [蓝藻分类论文深读与方法适配](/semantic/concepts/computer-vision/bloom-classification-methods.md) - 整理长尾、增强、SigLIP图文适配与过拟合诊断；区分两篇HAB模型迁移条件、可复用改进及现有代码已覆盖的手段
* [蓝藻水华、均匀绿水与分割标注口径](/semantic/concepts/computer-vision/bloom-definition-and-labeling.md) - 核对HJ1098的水华定义和五级标准，澄清弥散/聚集是分布状态，区分蓝藻存在与水面覆盖，提出绿水及不确定区域的候选标注规则
* [蓝藻视觉识别论文库与研究脉络](/semantic/concepts/computer-vision/bloom-vision-literature.md) - 蓝藻视觉研究文献入口；第二工作点从领域综述的挑战出发，既有增强、专家与路由文献按问题复用
* [分类专家路由相关工作与改进方案](/semantic/concepts/computer-vision/expert-routing.md) - 调研MixQualNet、动态分类器选择与多专家Learning to Defer；相对代价冻结头对照已完成，场景组监督与pooled通用候选待验证
* [蓝藻分割人工修订：跨领域交互实践与工作台建议](/semantic/concepts/computer-vision/interactive-segmentation.md) - 2026-11-21跨领域修订调研；限制源等级、独立锁定及画笔已落实，智能涂鸦与效率对照仍待实验
* [视觉知识蒸馏与CLIP→Mamba：方法地图和直接相关工作](/semantic/concepts/computer-vision/knowledge-distillation.md) - 梳理视觉蒸馏的知识目标，核对四项直接CLIP到Mamba类学生的工作，并分析其与当前RGB行人重识别实验的关系
* [蓝藻严重程度分类的标签歧义与调整建议](/semantic/concepts/computer-vision/ordinal-label-ambiguity.md) - v1.1有序分类与专家路由；绝对等级代价与双best路由已实现，11月20日确认复用训练来源，RPS保留为概率质量对照
* [RGB无人机与跨领域有序分类损失对照](/semantic/concepts/computer-vision/ordinal-rgb-uav-losses.md) - 区分RGB无人机与跨领域损失；11月21日v1.1.1八项对照已完成四项，Sugar KL训练中、CORAL修正解码后重跑
* [类别不平衡的蓝藻有序分割评价指标](/semantic/concepts/computer-vision/ordinal-segmentation-metrics.md) - 区分严格五级、含背景六类、水面内等级与边界容差mIoU，结合Macro-MAE及逐级表现解释取舍
* [无人机 RGB 水体分割：近期领先方法与十张随机试跑](/semantic/concepts/computer-vision/water-segmentation.md) - 2026-11-18核对无人机水体领先方法；同10张完成512至2048分块、重叠及融合对照，当前优先使用SegEarth-OV3整图
