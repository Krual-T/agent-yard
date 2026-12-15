# 24

## 文档

* [185张五级分割的日期分组五折测试](/episodic/2026/11/24/experiments/cyanobacteria-185-fivefold.md) - 三组loss共15次训练，整日期外层测试与内部验证隔离，报告折均值及每图一次的汇总指标
* [185张五级分割的三组损失与日期留出验证](/episodic/2026/11/24/experiments/cyanobacteria-185-losses-validation.md) - 合并29份新增可信人标，统一v1.2；129张训练与56张验证日期隔离，batch32比较CE、SORD和EMD加Dice
* [156张五级分割的SORD与EMD加Dice损失对照](/episodic/2026/11/24/experiments/cyanobacteria-sord-emd-dice.md) - 同快照、初值、batch32和40轮；训练集整图mIoU为CE73.7591%、SORD74.0749%、EMD73.0980%，SORD的Macro-MAE最低
