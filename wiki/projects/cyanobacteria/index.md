# cyanobacteria

## 目录

* [experiments](experiments/)

## 文档

* [蓝藻标注工作台：多人协作](annotation-collaboration.md) - 7860账号与按图片分工、转交收回；11月18日管理员我的任务已上线，原有标注与1183张分工保留
* [蓝藻分类 MAE 首轮与监督探索历史](classification-mae-history.md) - 保存11月9—11日medium首轮协议、成本、验证与BCE监督对照；三档v2当前状态另见推进方案
* [蓝藻分类 MAE 推进方案](classification-mae-plan.md) - 保留旧形态分类MAE的训练与评测记录；11月13日起分类采用五级严重程度，现行标注版本见工作台
* [蓝藻分类源码恢复与数据盘点](classification-recovery.md) - 2026-10-20 恢复 ConvNeXtV2；4161 张全量复测准确率 78.83%，并非独立测试，614 张来源仍待查
* [蓝藻标注工作台](classification-review.md) - R740的7860标注工作台；分类与分割五个独立版本、五级标签、数据恢复及多人分工入口
* [蓝藻五级严重程度分类E0训练](classification-severity-training.md) - v1.1全部重标后沿用SigLIP2正则化配方重训；保留日期划分、独立产物和验证选模
* [蓝藻项目交付与导师汇报](delivery-and-report.md) - 汇报完成状态、实施方案排期及分类工作的恢复入口
* [蓝藻分类原图聚类](image-clustering.md) - 4161张原图DINOv2聚类；11月17日筛出1949张已复核轻中度，整理中度参照与近似画面分级分歧
* [MBAUNet 的 V1 RGB 迁移实验](mbaunet-v1.md) - RGB迁移版在V1测试前景IoU为72.69%、低于E0的76.33%；469万参数、约快三倍，低分集中在低对比度漏检和浑浊水面误检
* [蓝藻 PyTorch 工程性审查与模板迁移（2026-11-06）](pytorch-engineering-review-20261106.md) - 主分割与V1三专家及pooled已迁入Lightning/Hydra并完成恢复和日志回归；历史路由与分类独立训练尚未迁移
* [SAM 3 蓝藻重标注试验](sam3-v1-pilot.md) - 权重已下载；28图文字预标对提示和阈值敏感，green algae整图产出5／28至13／28张，A01与B02点框辅助效果不同
* [2026-11-09 蓝藻原图样本导入与盘点](sample-inventory-20261109.md) - R740新增2946张待标注原图，保留源清单、采集间隔、Windows压缩包导入和完整解码检查记录
* [蓝藻五级分割区域编辑器](segmentation-editor.md) - 11月18日21时09分f526358已上线7860：新增5背景，勾选控制显隐、类别固定配色，初始湖面及聚类和合并新分区默认显示，聚类默认5块
* [蓝藻水华严重程度的研究问题](severity-research.md) - 面积与局部密集程度构想、RGB 解释边界和未启动的实施
