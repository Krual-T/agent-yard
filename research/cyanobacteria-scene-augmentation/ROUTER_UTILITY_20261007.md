# 路由像素收益监督对照

本轮由用户“go”授权，检验改变监督定义能否提高实际路由的汇总前景IoU。仅改变第二阶段监督，不同时更换骨干、增强数据或训练划分。

## 实验协议

- V1纯增强train 7,389张、validation 1,674张、test 1,737张；原图不入本轮训练评测，不做K折。
- 三个专家固定，pooled仅作为混合通用模型基线。路由从公共阶段一第5轮checkpoint开始，和已完成的low_lr对照一致。
- 第二阶段pairwise的质量由逐图前景IoU改成`(TP−λ×FP)/802816`。λ=0.940567313775123，取旧low_lr由validation选中第12轮在完整train上的汇总前景IoU，训练期间固定，不从test定参。
- 对同一图，GT前景数固定，汇总IoU可写成`sum(TP)/(sum(GT)+sum(FP))`，因此这种收益能表达误报对汇总IoU的影响。固定λ只是近似对齐，不能将真值选择的收益当作路由已学会的收益。
- SigLIP末端学习率1e-6、头1e-4，AdamW wd1e-4，seed43，有效batch64／microbatch8，12轮无早停，保留原35轮cosine日程。
- 每轮完整train与validation监控。用validation汇总前景IoU选模，原fg-winner CE只用于精确同分时破并列，epoch0可保留。
- 完成后用RGB重新评测validation并核对cached逐图选择，再评测test；test不用于选epoch。test此前已用于探索性失败分析，不能称完全未参与开发。
- 同时报告前景IoU、背景IoU、mIoU、前景召回／精度、稀疏图（GT覆盖>0且≤10%）召回、空前景FP、面积占比MAE与偏差。面积指标是896² ROI像素占比，不是地理物理面积。

## 验证与产物

已有pairwise／cost CE／课程／fit回归通过。新目标GPU小试已通过：与旧对照相同batch下epoch0逐logit完全一致，单轮真实反传与末端参数更新正常。首次小试最后一个batch为1张，BF16 logit与对照batch8微差，已用validation前16张保持batch形状一致；正式验证未放宽。

新增CPU检查通过负utility／空前景FP梯度、实际fit的监督override和train-only归一化、原fg CE及破同分、稀疏召回与面积误差。2026-10-07 23:05正式启动，PID3950453；完整validation的epoch0逐logit核对通过，起点前景IoU77.34130%。

远端项目：`/home/tsk/projects/cyanobacteria_mae`。

- 代码快照：`experiments/router-utility-code-20261007/`。
- 公共起点：`experiments/router-diagnostic-full-20261007/common/common.pt`。
- 旧对照：`experiments/router-diagnostic-full-20261007/low_lr/`。
- 正式输出：`experiments/router-utility-20261007/`，外层日志同名加`-pipeline.log`。
- GPU小试：`experiments/router-utility-smoke-20261007-batch8/`。

## 结果

待正式训练和RGB评测完成后填写。旧low_lr test前景／背景／mIoU为75.71949／84.76899／80.24424%，pooled为73.07493／82.56044／77.81769%。每图必须选最高前景IoU且最佳破并列为78.22305%；全局前景最优为80.96183%。后者相同选择的背景／mIoU为88.52829／84.74506%，不是背景或mIoU的独立最优。
