# cyanobacteria

## 目录

* [annotation](/semantic/entities/projects/cyanobacteria/annotation/index.md)
* [data](/semantic/entities/projects/cyanobacteria/data/index.md)
* [delivery](/semantic/entities/projects/cyanobacteria/delivery/index.md)
* [experiments](/semantic/entities/projects/cyanobacteria/experiments/index.md)
* [history](/semantic/entities/projects/cyanobacteria/history/index.md)
* [patent](/semantic/entities/projects/cyanobacteria/patent/index.md)
* [research-directions](/semantic/entities/projects/cyanobacteria/research-directions/index.md)
* [segmentation](/semantic/entities/projects/cyanobacteria/segmentation/index.md)
* [thesis](/semantic/entities/projects/cyanobacteria/thesis/index.md)

## 文档

* [蓝藻分类研究](/semantic/entities/projects/cyanobacteria/classification/overview.md) - 五级分类当前结论；连接标签版本、原图损失对照、NIMA专家与路由，旧形态分类独立回查
* [蓝藻项目交付与导师汇报](/semantic/entities/projects/cyanobacteria/delivery-and-report.md) - 本人与导师录音中的二值验收口径、面积算法与API优先顺序；连接开题待办和历史汇报
* [蓝藻 PyTorch 工程性审查与模板迁移（2026-11-06）](/semantic/entities/projects/cyanobacteria/engineering.md) - 主分割与V1三专家及pooled已迁入Lightning/Hydra并完成恢复和日志回归；历史路由与分类独立训练尚未迁移
* [蓝藻 MAE：样本构造、监督与课程演变](/semantic/entities/projects/cyanobacteria/mae-method.md) - 从逐图专家表现到路由训练，区分二值与六类分割、NIMA正式路由和日期折外小试的课程、监督、输入与选模
* [蓝藻分割的 MAE：从二值方案到六类整图训练](/semantic/entities/projects/cyanobacteria/mae-v16-six-class-handoff.md) - 二值方案、DINOv2 与 DeepLabV3+ 六类整图路由及四组微调实验交接说明（数据版本 v1.6）
* [蓝藻业务平台与师兄历史交付](/semantic/entities/projects/cyanobacteria/platform.md) - 二值 GPU 闭环已验证；首轮先出 API 与异步任务设计，模型目录按 MLflow，真实 MQ 按 v3 联调
* [蓝藻分割研究](/semantic/entities/projects/cyanobacteria/segmentation.md) - 三强Hard五折运行至Fold2；Fold1五级42.26%、较DINO高0.78点，暗光零选YOLO；原图单模型最高仍DINO60.61%
* [蓝藻水华严重程度的研究问题](/semantic/entities/projects/cyanobacteria/severity-research.md) - 面积与局部密集程度构想、RGB 解释边界和未启动的实施
