# 两阶段课程学习＋收益加权路由

router development CV, not expert OOF or final test; experts previously selected on this validation; outer dates reused for method development; test not opened

| 方法 | 前景IoU | 背景IoU | mIoU |
| --- | ---: | ---: | ---: |
| pooled | 77.91% | 86.77% | 82.34% |
| dark_shadow | 74.86% | 84.28% | 79.57% |
| low_contrast | 73.72% | 84.72% | 79.22% |
| glare_wave | 70.69% | 83.11% | 76.90% |
| same_scene | 77.96% | 86.79% | 82.37% |
| curriculum_cv | 75.31% | 85.02% | 80.17% |
| image_iou_oracle | 80.13% | 88.02% | 84.08% |
| global_fg_oracle | 80.77% | 88.62% | 84.70% |
| previous_kl_cv | 75.11% | 85.00% | 80.05% |

| 场景 | 原KL fg/bg/mIoU | 课程路由 fg/bg/mIoU | pooled fg/bg/mIoU |
| --- | --- | --- | --- |
| dark_shadow | 75.68/85.98/80.83 | 77.14/86.66/81.90 | 78.23/87.09/82.66 |
| low_contrast | 74.13/83.69/78.91 | 74.08/83.63/78.85 | 77.27/86.25/81.76 |
| glare_wave | 75.57/85.31/80.44 | 74.82/84.75/79.79 | 78.24/86.98/82.61 |

最终头阶段轮次：[8, 3]。以上为六日期折外预测，非最终头训练集成绩。
