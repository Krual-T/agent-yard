# 26

## 文档

* [v1.4 Fold0快速纯监督：800步、增强、EMA与TTA](cyanobacteria-v14-fold0-fast800.md) - 修正800步已完成，最佳仍在360步原图49.19%、TTA52.86%；训练拟合77.44%升至84.88%，验证49.18%降至39.90%，后半程明显过拟合
* [v1.4整图Fold0的SORD纯监督与在线半监督对照](cyanobacteria-v14-fold0-ssl.md) - 3090整图Fold0两组40轮完成，纯监督41.03%与Teacher51.15%；热身Student已52.81%，后续按本人要求转快速增强监督
* [v1.5 Fold0冲分：DINOv2与区域KL合并训练](cyanobacteria-v15-dinov2-regional.md) - 19:37核实已完成520/800步；Student TTA最佳58.85%在240步，同一v1.5验证标签较旧模型提高5.34个百分点，batch16继续训练
