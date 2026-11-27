# cyanobacteria

## 目录

* [annotation](annotation/)
* [data](data/)
* [delivery](delivery/)
* [experiments](experiments/)
* [history](history/)
* [patent](patent/)
* [research-directions](research-directions/)
* [segmentation](segmentation/)
* [thesis](thesis/)

## 文档

* [蓝藻分类研究](classification.md) - 五级分类当前结论；连接标签版本、原图损失对照、NIMA专家与路由，旧形态分类独立回查
* [蓝藻项目交付与导师汇报](delivery-and-report.md) - 汇报完成状态、实施方案排期及分类工作的恢复入口
* [蓝藻 PyTorch 工程性审查与模板迁移（2026-11-06）](engineering.md) - 主分割与V1三专家及pooled已迁入Lightning/Hydra并完成恢复和日志回归；历史路由与分类独立训练尚未迁移
* [蓝藻 MAE：样本构造、监督与课程演变](mae-method.md) - 从逐图专家表现到路由训练，说明分割、NIMA正式路由和日期折外小试各自使用的课程、采样与输入
* [蓝藻分割研究](segmentation.md) - v1.6冻结260张、46张实际改级；固定双头200步权重在43张新标签上六类mIoU65.33%，旧标签成绩分别保留
* [蓝藻水华严重程度的研究问题](severity-research.md) - 面积与局部密集程度构想、RGB 解释边界和未启动的实施
