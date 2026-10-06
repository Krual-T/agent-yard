# siglip2 部分解冻路由

development CV; segmentation checkpoint selection and earlier method development used these dates; not final test; test unopened

| 方法 | 前景IoU | 背景IoU | mIoU |
| --- | ---: | ---: | ---: |
| adapted_cv | 75.78% | 85.17% | 80.48% |
| resnet_curriculum_cv | 75.31% | 85.02% | 80.17% |
| pooled | 77.91% | 86.77% | 82.34% |
| dark_shadow | 74.86% | 84.28% | 79.57% |
| low_contrast | 73.72% | 84.72% | 79.22% |
| glare_wave | 70.69% | 83.11% | 76.90% |
| same_scene | 77.96% | 86.79% | 82.37% |
| image_iou_oracle | 80.13% | 88.02% | 84.08% |
| global_fg_oracle | 80.77% | 88.62% | 84.70% |

| 场景 | 前景IoU | 背景IoU | mIoU |
| --- | ---: | ---: | ---: |
| dark_shadow | 77.90% | 86.98% | 82.44% |
| glare_wave | 75.67% | 85.18% | 80.43% |
| low_contrast | 73.91% | 83.35% | 78.63% |

最终阶段轮数[9, 7]；单张GPU路由中位耗时8.91ms。
