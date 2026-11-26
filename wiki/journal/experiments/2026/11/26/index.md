# 26

## 文档

* [v1.4 Fold0快速纯监督：800步、增强、EMA与TTA](cyanobacteria-v14-fold0-fast800.md) - 修正800步已完成，最佳仍在360步原图49.19%、TTA52.86%；训练拟合77.44%升至84.88%，验证49.18%降至39.90%，后半程明显过拟合
* [v1.4整图Fold0的SORD纯监督与在线半监督对照](cyanobacteria-v14-fold0-ssl.md) - 3090整图Fold0两组40轮完成，纯监督41.03%与Teacher51.15%；热身Student已52.81%，后续按本人要求转快速增强监督
* [v1.5 Fold0冲分：DINOv2与区域KL合并训练](cyanobacteria-v15-dinov2-regional.md) - 本人指定batch32，18:27启动独立后处理与DINOv2加区域KL实验流程；训练217张、验证43张，预算800次成功更新，目标80%mIoU
