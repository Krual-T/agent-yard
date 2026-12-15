# 30

## 文档

* [修正SORD阈值后的DeepLab六类MAE上限终审](/episodic/2026/11/30/experiments/cyanobacteria-deeplab-pseudo-v2-upper-bound.md) - SORD修正伪标v2上限终审：Pooled六类／五级55.99／48.85%，同名专才差+0.66／+0.75点、Oracle差+2.86／+3.40点
* [DeepLab V2域内预训练与离线伪标扩容上限终审](/episodic/2026/11/30/experiments/cyanobacteria-deeplab-v2-upper-bound.md) - 3061张扩容配方Pooled六类49.89%、五级41.60%；同名专才落后1.60/1.91点，Oracle仅领先0.91/1.13点，未过OOF启动线
* [DINOv2-B与YOLO26m-sem的三场景异构互补推理](/episodic/2026/11/30/experiments/cyanobacteria-dino-yolo-complementarity.md) - 430张四向TTA约114秒完成；混合严格五级47.24%→指标A Oracle49.87%、0.7DINO软融合48.42%，YOLO暗光明显退化
* [六类MAE冻结预测的Macro-MAE与QWK复算](/episodic/2026/11/30/experiments/cyanobacteria-mae-ordinal-audit.md) - 仅CPU复算：DeepLab同名专才混合MAE／QWK改善0.0108／0.0122，DINO同名专才两项下降；Oracle按单图MAE重选
* [v1.6固定过曝配方的四架构纯监督对照](/episodic/2026/11/30/experiments/cyanobacteria-v16-architecture-glint.md) - 四组各400步已完成；严格五级YOLO26为55.11、UNet51.35、SegFormer47.56、Mask2Former双头适配46.31%，均低于DINOv2的60.61%
* [v1.6固定过曝配方的ConvNeXt-Base与Swin-Base对照](/episodic/2026/11/30/experiments/cyanobacteria-v16-convnext-swin-base.md) - 两组各400步及八份权重重载完成；Swin严格五级57.44%、ConvNeXt48.71%，均低于DINOv2 B的60.61%
