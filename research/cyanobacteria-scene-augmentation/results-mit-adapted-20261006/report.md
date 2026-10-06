# mit_b3 部分解冻路由

development CV; segmentation checkpoint selection and earlier method development used these dates; not final test; test unopened

| 方法 | 前景IoU | 背景IoU | mIoU |
| --- | ---: | ---: | ---: |
| adapted_cv | 74.83% | 84.79% | 79.81% |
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
| dark_shadow | 75.22% | 85.65% | 80.43% |
| glare_wave | 75.44% | 85.15% | 80.29% |
| low_contrast | 73.87% | 83.56% | 78.71% |

最终阶段轮数[4, 1]；单张GPU路由中位耗时36.78ms。
