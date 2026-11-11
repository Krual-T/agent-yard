# cyanobacteria

## 目录

* [experiments](experiments/)

## 文档

* [蓝藻分类 MAE 推进方案](classification-mae-plan.md) - seed42 v2的E0已完成11轮，正在第12轮；最佳原图验证Macro-F1为81.36%，A100交接正常等待E0
* [蓝藻分类源码恢复与数据盘点](classification-recovery.md) - 2026-10-20 恢复 ConvNeXtV2；4161 张全量复测准确率 78.83%，并非独立测试，614 张来源仍待查
* [蓝藻项目交付与导师汇报](delivery-and-report.md) - 汇报完成状态、实施方案排期及分类工作的恢复入口
* [蓝藻 PyTorch 工程性审查与模板迁移（2026-11-06）](pytorch-engineering-review-20261106.md) - 主分割与V1三专家及pooled已迁入Lightning/Hydra并完成恢复和日志回归；历史路由与分类独立训练尚未迁移
* [2026-11-09 蓝藻原图样本导入与盘点](sample-inventory-20261109.md) - R740新增2946张待标注原图，保留源清单、采集间隔、Windows压缩包导入和完整解码检查记录
* [蓝藻水华严重程度的研究问题](severity-research.md) - 面积与局部密集程度构想、RGB 解释边界和未启动的实施
