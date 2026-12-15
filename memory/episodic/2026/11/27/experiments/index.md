# 27

## 文档

* [双头分割的详细训练配置、Loss、源码与v1.6六类评测](/episodic/2026/11/27/experiments/cyanobacteria-dual-head-config-code.md) - 实际800步双头的监督与半监督Loss、数据准备、训练和评测代码，附新旧标签6×6混淆矩阵；固定Student200步在v1.6六类mIoU65.33%
* [v1.5 Fold0前景六分类与双头半监督对照](/episodic/2026/11/27/experiments/cyanobacteria-v15-foreground-ssl.md) - 六分类与双头均完成800步，最佳水面等级分别51.94%与54.44%；双头第200步六类含背景mIoU60.54%
* [v1.6 Fold 0 双头纯监督与分层边界松弛](/episodic/2026/11/27/experiments/cyanobacteria-v16-dual-jump-blr.md) - 同一43张验证图的水面核心/边界错分，以及两组400步双头纯监督的严格五级、六类和逐级结果
* [v1.6 Fold 0 水面太阳过曝模拟对照](/episodic/2026/11/27/experiments/cyanobacteria-v16-fold0-solar-glint.md) - 全量微调的纯监督双头在217训练、43验证上各跑400步；A与过曝增强B的严格五级、逐类指标和五张强光图
