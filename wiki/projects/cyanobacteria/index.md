# cyanobacteria

## 目录

* [experiments](experiments/)

## 文档

* [蓝藻分类 MAE 首轮与监督探索历史](classification-mae-history.md) - 保存11月9—11日medium首轮协议、成本、验证与BCE监督对照；三档v2当前状态另见推进方案
* [蓝藻分类 MAE 推进方案](classification-mae-plan.md) - 正则化E0最佳F1为81.51%；同口径复算确认后期过拟合，已整理标注复核候选与损失交互诊断，专家队列继续
* [蓝藻分类源码恢复与数据盘点](classification-recovery.md) - 2026-10-20 恢复 ConvNeXtV2；4161 张全量复测准确率 78.83%，并非独立测试，614 张来源仍待查
* [蓝藻标注工作台](classification-review.md) - R740的7860统一分类与分割标注；分类五级标签配参考图和操作历史，支持缩放及分割刷新续标
* [蓝藻项目交付与导师汇报](delivery-and-report.md) - 汇报完成状态、实施方案排期及分类工作的恢复入口
* [MBAUNet 的 V1 RGB 迁移实验](mbaunet-v1.md) - RGB迁移版在V1测试前景IoU为72.69%、低于E0的76.33%；469万参数、约快三倍，低分集中在低对比度漏检和浑浊水面误检
* [蓝藻 PyTorch 工程性审查与模板迁移（2026-11-06）](pytorch-engineering-review-20261106.md) - 主分割与V1三专家及pooled已迁入Lightning/Hydra并完成恢复和日志回归；历史路由与分类独立训练尚未迁移
* [2026-11-09 蓝藻原图样本导入与盘点](sample-inventory-20261109.md) - R740新增2946张待标注原图，保留源清单、采集间隔、Windows压缩包导入和完整解码检查记录
* [蓝藻水华严重程度的研究问题](severity-research.md) - 面积与局部密集程度构想、RGB 解释边界和未启动的实施
