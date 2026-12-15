# 26

## 文档

* [v1.4 Fold0快速纯监督：800步、增强、EMA与TTA](/episodic/2026/11/26/experiments/cyanobacteria-v14-fold0-fast800.md) - 修正800步已完成，最佳仍在360步原图49.19%、TTA52.86%；训练拟合77.44%升至84.88%，验证49.18%降至39.90%，后半程明显过拟合
* [v1.4整图Fold0的SORD纯监督与在线半监督对照](/episodic/2026/11/26/experiments/cyanobacteria-v14-fold0-ssl.md) - 3090整图Fold0两组40轮完成，纯监督41.03%与Teacher51.15%；热身Student已52.81%，后续按本人要求转快速增强监督
* [v1.5 Fold0：3级误报诊断与两组400步对照](/episodic/2026/11/26/experiments/cyanobacteria-v15-class3-400.md) - 两组各400步完成；Student TTA为55.67%与55.27%，最高A原图59.46%；3级误报99.06%集中在8月24日
* [v1.5 Fold0冲分：DINOv2与区域KL合并训练](/episodic/2026/11/26/experiments/cyanobacteria-v15-dinov2-regional.md) - 19:53完成800次成功更新；最佳Student TTA为240步58.85%，同一v1.5验证标签较旧模型提高5.34个百分点，完整检查点已核验
