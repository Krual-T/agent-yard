# cyanobacteria

## 目录

* [experiments](experiments/)

## 文档

* [蓝藻标注工作台：多人协作](annotation-collaboration.md) - 11月19日19时44分10fce60已上线7860，聚类前后端提速，五版标签与账号逐行保留，成员视图及分类双筛选可用
* [蓝藻自动五类分割试点](auto-annotation-pilot.md) - GPT预标、DINOv2覆盖与涂鸦像素分类的前期试点；后续DeepLab水面五级四组对照和v1.2.1另页维护
* [蓝藻分类 MAE 首轮与监督探索历史](classification-mae-history.md) - 保存11月9—11日medium首轮协议、成本、验证与BCE监督对照；三档v2当前状态另见推进方案
* [蓝藻分类 MAE 推进方案](classification-mae-plan.md) - 保留旧形态分类MAE的训练与评测记录；11月13日起分类采用五级严重程度，现行标注版本见工作台
* [蓝藻分类源码恢复与数据盘点](classification-recovery.md) - 2026-10-20 恢复 ConvNeXtV2；4161 张全量复测准确率 78.83%，并非独立测试，614 张来源仍待查
* [蓝藻标注工作台](classification-review.md) - 11月21日NIMA验证准确率81.27%，重度18张全对、中度116/130；模型筛选与连续翻页修复已验证，等待7860停写窗口
* [蓝藻五级严重程度分类训练](classification-severity-training.md) - 11月21日12:32：NIMA三专家、pooled及EMD代价路由正式队列已启动暗光专家；172项CPU回归与GPU端到端短测通过，CORAL阈值追加对照已暂停
* [DeepLab水面五级有序分割与v1.2.1](deeplab-ordinal-segmentation.md) - 11月21日02:04已更新7860的v1.2.1；1112张预标按污染等级归组、最多6区，等级像素不变，88份人标保留
* [蓝藻项目交付与导师汇报](delivery-and-report.md) - 汇报完成状态、实施方案排期及分类工作的恢复入口
* [蓝藻分类原图聚类](image-clustering.md) - 4161张原图DINOv2聚类；11月17日筛出1949张已复核轻中度，整理中度参照与近似画面分级分歧
* [MBAUNet 的 V1 RGB 迁移实验](mbaunet-v1.md) - RGB迁移版在V1测试前景IoU为72.69%、低于E0的76.33%；469万参数、约快三倍，低分集中在低对比度漏检和浑浊水面误检
* [蓝藻 PyTorch 工程性审查与模板迁移（2026-11-06）](pytorch-engineering-review-20261106.md) - 主分割与V1三专家及pooled已迁入Lightning/Hydra并完成恢复和日志回归；历史路由与分类独立训练尚未迁移
* [SAM 3 蓝藻重标注试验](sam3-v1-pilot.md) - 权重已下载；28图文字预标对提示和阈值敏感，green algae整图产出5／28至13／28张，A01与B02点框辅助效果不同
* [2026-11-09 蓝藻原图样本导入与盘点](sample-inventory-20261109.md) - R740新增2946张待标注原图，保留源清单、采集间隔、Windows压缩包导入和完整解码检查记录
* [蓝藻五级分割区域编辑器](segmentation-editor.md) - 11月21日12:03已更新7860：勾选即显示、取消即隐藏，移除分区眼睛按钮；确认候选后保留独立分区
* [蓝藻分割操作与判级参照设计](segmentation-reference-stars.md) - 11月21日判级参照已实现：原图透明描边、典型与临界两组常驻；65项后端、41项前端及8组页面验收通过，待标注页保存关闭后切换7860
* [蓝藻水华严重程度的研究问题](severity-research.md) - 面积与局部密集程度构想、RGB 解释边界和未启动的实施
