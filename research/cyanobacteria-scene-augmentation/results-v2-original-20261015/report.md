# V2 原图固定测试集评测

固定最终 5+12 轮 MAE 与三个专家/混合基线；没有重训。按累计像素混淆计数汇总。
沿用 896 中心 ROI；分数不覆盖原始图片整幅范围。完整测试集含 V1 重叠。
全局前景 oracle 的背景与 mIoU 仅为同次选择的附带分数。

## all_v2_test: 502 图 / 19 日期

| 模型 | 前景 IoU | 背景 IoU | mIoU |
| --- | ---: | ---: | ---: |
| mae | 56.0247% | 75.9272% | 65.9759% |
| pooled | 56.7399% | 76.3282% | 66.5340% |
| dark_shadow | 56.7913% | 76.3306% | 66.5609% |
| low_contrast | 55.9153% | 75.7674% | 65.8413% |
| glare_wave | 54.4732% | 75.3202% | 64.8967% |
| per_image_fg_then_bg_oracle | 61.6641% | 78.5730% | 70.1185% |
| global_fg_oracle | 61.7501% | 78.6484% | 70.1993% |

MAE 选择分布：{'dark_shadow': 55, 'low_contrast': 385, 'glare_wave': 62}

## unseen_train_validation_dates: 329 图 / 15 日期

| 模型 | 前景 IoU | 背景 IoU | mIoU |
| --- | ---: | ---: | ---: |
| mae | 53.7907% | 78.9979% | 66.3943% |
| pooled | 54.4539% | 79.4647% | 66.9593% |
| dark_shadow | 54.2809% | 79.3841% | 66.8325% |
| low_contrast | 53.7370% | 78.8234% | 66.2802% |
| glare_wave | 50.6619% | 78.1120% | 64.3870% |
| per_image_fg_then_bg_oracle | 61.8388% | 82.3044% | 72.0716% |
| global_fg_oracle | 61.9868% | 82.4204% | 72.2036% |

MAE 选择分布：{'dark_shadow': 49, 'low_contrast': 231, 'glare_wave': 49}

## unseen_any_v1_dates: 324 图 / 14 日期

| 模型 | 前景 IoU | 背景 IoU | mIoU |
| --- | ---: | ---: | ---: |
| mae | 53.4823% | 79.5625% | 66.5224% |
| pooled | 54.7647% | 80.2403% | 67.5025% |
| dark_shadow | 55.9682% | 80.6444% | 68.3063% |
| low_contrast | 53.4283% | 79.3873% | 66.4078% |
| glare_wave | 52.6439% | 79.4853% | 66.0646% |
| per_image_fg_then_bg_oracle | 61.8723% | 82.9145% | 72.3934% |
| global_fg_oracle | 62.0268% | 83.0314% | 72.5291% |

MAE 选择分布：{'dark_shadow': 49, 'low_contrast': 226, 'glare_wave': 49}

## overlap_v1_train_dates: 141 图 / 3 日期

| 模型 | 前景 IoU | 背景 IoU | mIoU |
| --- | ---: | ---: | ---: |
| mae | 62.1306% | 70.8342% | 66.4824% |
| pooled | 62.3893% | 70.8185% | 66.6039% |
| dark_shadow | 61.9639% | 70.4891% | 66.2265% |
| low_contrast | 61.9734% | 70.7438% | 66.3586% |
| glare_wave | 62.1570% | 70.4528% | 66.3049% |
| per_image_fg_then_bg_oracle | 63.3825% | 71.5267% | 67.4546% |
| global_fg_oracle | 63.3882% | 71.5080% | 67.4481% |

MAE 选择分布：{'low_contrast': 125, 'glare_wave': 12, 'dark_shadow': 4}

## overlap_v1_validation_dates: 32 图 / 1 日期

| 模型 | 前景 IoU | 背景 IoU | mIoU |
| --- | ---: | ---: | ---: |
| mae | 45.2452% | 62.5861% | 53.9156% |
| pooled | 48.1568% | 63.5713% | 55.8641% |
| dark_shadow | 51.8181% | 65.5912% | 58.7046% |
| low_contrast | 45.0629% | 62.3820% | 53.7224% |
| glare_wave | 47.6090% | 63.3259% | 55.4675% |
| per_image_fg_then_bg_oracle | 52.8454% | 66.1340% | 59.4897% |
| global_fg_oracle | 52.8454% | 66.1340% | 59.4897% |

MAE 选择分布：{'low_contrast': 29, 'dark_shadow': 2, 'glare_wave': 1}

## overlap_v1_test_only_dates: 5 图 / 1 日期

| 模型 | 前景 IoU | 背景 IoU | mIoU |
| --- | ---: | ---: | ---: |
| mae | 61.0592% | 5.4692% | 33.2642% |
| pooled | 47.1912% | 4.1785% | 25.6848% |
| dark_shadow | 14.7544% | 2.8164% | 8.7854% |
| low_contrast | 61.0592% | 5.4692% | 33.2642% |
| glare_wave | 4.2269% | 2.5345% | 3.3807% |
| per_image_fg_then_bg_oracle | 61.0592% | 5.4692% | 33.2642% |
| global_fg_oracle | 61.0592% | 5.4692% | 33.2642% |

MAE 选择分布：{'low_contrast': 5}
