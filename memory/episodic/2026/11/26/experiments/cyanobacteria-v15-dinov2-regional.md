---
type: Experiment Record
title: v1.5 Fold0冲分：DINOv2与区域KL合并训练
description: 19:53完成800次成功更新；最佳Student TTA为240步58.85%，同一v1.5验证标签较旧模型提高5.34个百分点，完整检查点已核验
status: stable
tags: [cyanobacteria, segmentation, dinov2, regional-loss, slic]
generated:
  by: agent:jarvis
  at: '2026-11-26T20:42:33+08:00'
sources:
  - resource: conversation://codex/01a21320-3b7a-7d20-80c9-1be3d29ee888
    author: human:tang-shaokun
    title: 独立使用推理后处理，DINOv2与区域损失合并训练，代码检查后先确认配置，重心放在提点并争取80mIoU
  - resource: command://ssh/hhu-lab-3090-tsk/2026-11-26-segmentation-regional-v15
    author: agent:jarvis
    title: 源码2e30895、冻结日期划分、258项CPU检查、实际检查点核查、整图容量对照及batch16完整续训
  - resource: https://arxiv.org/abs/2205.14135
    title: FlashAttention原论文：避免显式存储完整注意力矩阵
  - resource: https://docs.pytorch.org/docs/stable/checkpoint.html
    title: PyTorch梯度检查点以反向重计算换取更低激活显存
  - resource: https://github.com/facebookresearch/dinov2
    title: DINOv2官方带register权重
  - resource: /episodic/2026/11/26/experiments/cyanobacteria-v14-fold0-fast800.md
  - resource: /episodic/2026/11/26/investigations/cyanobacteria-segmentation-v15.md
---

# v1.5 Fold0冲分：DINOv2与区域KL合并训练

本人要求优先提高mIoU、争取80%。本轮只安排两项实验：已有权重的独立推理后处理，以及DINOv2加区域分布KL的合并训练。独立后处理已完成。首版训练18:27启动，记录到80次成功更新后，按本人提出的显存疑问及配置修改要求中断；保存的完整last为40步。完成核查和修订后，本人回复“开跑 我看到过程了”，18:53在3090 GPU1从官方reg4权重重新开始800步。本人随后改为“用16吧”：19:09将物理及有效batch由32降为16，从reg4的40步完整检查点续训，保留优化器、EMA、AMP和学习率进度，总预算800步。后续再做消融对照，80%是目标。

本轮于19:53正常结束，完成800次成功更新，四路best和完整last均已保存。最终选中第240步Student四向TTA，mIoU为58.8516%，在同一v1.5验证标签下比旧Student的53.5070%提高5.3446个百分点。本轮尚未达到80%目标。

## 两项实验

独立后处理固定[原Fold0](/episodic/2026/11/26/experiments/cyanobacteria-v14-fold0-fast800.md)360步Student及43张v1.4冻结验证标签，已有四向翻转TTA mIoU为52.857231%。导出四向概率均值后，比较直接解码、5×5概率均值、SLIC 300块、SLIC 600块，compactness为10。后处理读取整张原图和模型概率，人工标签只参与评分；汇总五级混淆矩阵、逐级IoU/Precision/Recall、mIoU、小连通块数及耗时。

| 后处理 | 原v1.4标签mIoU | 同一预测按v1.5标签评分 | 原标签3级Precision |
| --- | --- | --- | --- |
| 直接解码 | 52.8560% | 53.5070% | 29.4404% |
| 5×5概率均值 | 52.8970% | 53.5500% | 29.4425% |
| SLIC 300 | 52.6410% | 53.3064% | 29.3446% |
| SLIC 600 | 52.6786% | 53.3331% | 29.2982% |

5×5均值仅提高0.0410个百分点，SLIC两组下降；这组设置下未见明显提点。原标签的直接解码与旧权重记录相差0.0012个百分点，当前导出使用FP16前向、FP32四向概率平均。本表第二列用于原冻结标签的独立实验，第三列用于与新v1.5训练公平比较；v1.5复评分复用相同预测，未重训或重新推理。后处理评分CPU耗时分别约1.46、8.11、82.73、110.34秒，不含概率导出。

合并训练使用[已发布v1.5](/episodic/2026/11/26/investigations/cyanobacteria-segmentation-v15.md)的260张冻结人标，沿用原Fold0的三个验证日期，训练217张、验证43张。新旧验证图ID相同；v1.5中的#274标签已修订，因此两项实验分别按各自标签版本报告成绩。

| 参数 | 当前实际执行配置 |
| --- | --- |
| 验证日期 | 20250416、20250420、20250824，整日期排除出训练 |
| 输入 | 整图1024×768，右/下补边到1036×770，输出还原，无裁剪 |
| 网络 | 官方预训练vit_base_patch14_reg4_dinov2.lvd142m，4个register token，骨干全部解冻；第3/6/9/12层特征，128通道四尺度卷积解码头 |
| 损失 | SORD＋0.5×Batch级present-class Macro Dice＋0.2×区域分布KL |
| 区域KL | 16×16块，真值one-hot与预测概率按有效水面分别求分布，KL(GT‖预测)；排除背景5、忽略255和空块 |
| 类权重 | 训练计数逆平方根权重再开平方、最大3；实际约[0.914,0.897,0.904,1.047,1.204] |
| batch和预算 | 当前物理16、累积1、有效16；累计800次成功更新，每40次验证，AMP跳步不消耗预算；前40步使用32，后760步使用16，计划人标曝光13,440次 |
| 优化器 | AdamW，骨干峰值1e-5、头部5e-4、weight decay=0.01；前60步线性预热，随后余弦衰减到800步为0 |
| 增强 | 整图水平/垂直翻转；ColorJitter亮度0.25、对比0.25、饱和0.2、hue=0；20%概率5×5且sigma=0.5的轻Blur；图像与掩膜对齐CutMix |
| EMA和推理 | 动量min(1−1/(step+1),0.99)，step为本次更新前成功更新数，上限0.99；Student/Teacher均计算原始与四向翻转TTA |
| 选模 | 四路各自保存best，按验证mIoU最高者交付；保留完整last.ckpt，完整执行800步 |
| 设备和种子 | R740 RTX3090 GPU1，混合精度、梯度检查点，seed=42 |

本次将逐图Dice改为在整个物理batch聚合交集、预测量和真值量，再对有真值支持的类别平均；背景5和忽略255不参与。骨干使用LayerNorm，解码头使用GroupNorm。区域KL监督局部类别占比；区域连续性与小块保留效果需要实际评估。

相对首版，权重由无register原版改为reg4，骨干峰值学习率2e-5→1e-5，Warmup20→60步，逐图Dice→Batch Dice，ColorJitter／Blur／CutMix由关闭改为开启。EMA公式、平滑类权重、整图输入、0.2区域KL、800步及每40步验证保持原配置。首版40步的Student raw／TTA为49.4077%／49.4628%，Teacher为29.7624%／30.3177%；这些是被中断实验的早期结果。

reg4首次40步验证已完成：Student raw／TTA为38.4374%／38.7024%，Teacher为18.5024%／18.2966%。当时尚在60步预热期，完整last及四路best均已保存。随后仅将batch32→16，学习率峰值和800步调度保持；边界检查点记录1280次人标曝光、Adam步数40、调度器步数40，下一步学习率为骨干6.6667e-6／头部3.3333e-4。计划总曝光由全程batch32的25,600次改为13,440次。

batch16恢复后的第80步Student raw／TTA为48.8504%／47.3720%，Teacher为29.4727%／29.0570%，当时人标曝光1920次、AMP跳步0。

19:37核查时，完整last已到520次成功更新，人标曝光8976次；运行中GPU1整卡占用13,091MiB，约12.78GiB。19:53完成800步，batch16续训阶段耗时43分54秒。20:42核查完整last：成功更新800、Adam状态步数800、调度器800、学习率归零，epoch完整；实际人标曝光13,456次，AMP跳步1次，该次额外曝光16张且未消耗成功更新预算。总控及训练清单均为success、退出码0，训练进程已退出，GPU1回落到15MiB。

| 分支 | 第800步mIoU | 最佳mIoU | 最佳步数 |
| --- | --- | --- | --- |
| Student原图 | 51.3875% | 56.8961% | 240 |
| Student四向TTA | 51.9330% | 58.8516% | 240 |
| Teacher原图 | 51.5515% | 51.7243% | 680 |
| Teacher四向TTA | 52.0330% | 52.0954% | 680 |

最佳Student的权重文件实读确认step=240、prediction=tta、mIoU=58.8516%。相同43张v1.5验证标签下，旧Student TTA为53.5070%，本轮提高5.3446个百分点。最佳模型逐级IoU为[65.9044%,78.1949%,70.8659%,26.9969%,52.2958%]，逐级Precision为[78.5722%,84.0568%,86.5689%,32.3726%,88.4418%]。4级IoU由旧模型30.0255%提高至52.2958%，3级IoU由24.9653%提高至26.9969%，其Precision由27.8113%提高至32.3726%。Student在240步之后波动，后续未刷新best，训练区间平均损失从40步1.058降至800步0.375；交付240步best，800步last用于完整恢复与后续分析。该成绩来自Fold0验证选模，其余折尚未执行本配方。

## 已完成检查

初版实现为`925fce4fdd442aa9285e5d1828c9da3d9359259e`，batch32配置为`da3024acdec488e6aa6e12349c0fc894607aa507`，reg4修订为`18d3b414c3134052f4e6e68472438fb5241024f5`；当前batch16续训来源为`2e308952966790b07a01575c3c088e06e6d125d0`，均已快进集成至R740项目main。主工作区18份无关Luna修改逐字节保持。任务工作树为`/home/tsk/projects/worktrees/cyanobacteria_mae/segmentation-regional-v15-20261126`，分支`user/tangshaokun/segmentation-regional-v15`；训练已结束且工作树干净，容器挂载核查因Docker套接字权限不足未完成，因此暂留工作树。

CPU门禁255项通过、2项因训练环境没有scikit-image跳过、6项GPU测试未选中；现有图像处理环境另跑5项全部通过，包含上述两项SLIC。Ruff与差异检查通过。检查覆盖补边及梯度、区域分布/边缘/忽略像素、逐图Dice、完整训练入口、中断续训、成功步数完成边界、四份最佳权重重载及后处理合成端到端评分。已补充防护：不足配置预算不得记为成功；完成预算的检查点在恢复前拒绝继续更新。

修订版CPU门禁257项通过、2项跳过、6项GPU测试未选中，用时91.72秒；新增带register网络的补边、反向与权重重载，以及缺类／小区域／无效像素条件下Batch Dice的数值和梯度验证。Ruff和差异检查通过。完整Hydra配置另实例化核查：实际优化器峰值学习率为[1e-5,5e-4]，调度器预热60步、总800步，骨干全解冻，Teacher仅由EMA更新。

batch16续训增加默认关闭的显式选项`allow_batch_size_change_on_resume`，仅成功更新预算模式允许在完整epoch边界修改物理batch；数据、划分、损失、学习率、累积和其他配置仍须匹配。新契约与变更前后batch写入运行清单，保留原配置及单独续训配置。258项CPU检查通过、2项跳过、6项GPU测试未选中，用时92.75秒；覆盖改batch后优化器／调度器累计步数、人标曝光、best保存、其他配置仍拒绝变更，以及已接受变更但尚未产生新检查点时的重试。Ruff与差异检查通过。

官方DINOv2权重及旧Student权重均严格加载成功。容量测量仅使用合成1024×768张量，包含全部骨干反向传播、解码头、损失、AdamW状态及EMA副本；每组4次更新尝试，后三次计时：

| 物理batch | 峰值分配GiB | 峰值缓存GiB | 张/秒 | 单步秒 |
| --- | --- | --- | --- | --- |
| 8 | 5.78 | 6.43 | 9.06 | 0.883 |
| 16 | 10.07 | 11.18 | 9.26 | 1.728 |
| 32 | 18.63 | 20.94 | 9.22 | 3.472 |

本人指定使用32，物理和有效batch均由16改为32，累积保持1；学习率和800步预算保持原值，计划人标曝光由12,800增至25,600次。两者短测吞吐接近，同样800步时32的训练计算时间约翻倍；大batch的实际准确率收益按本轮日期隔离验证结果判断。配置修改后，训练计数、续训及权重保存相关18项CPU测试再次通过。

在batch32阶段，本人授权实际显存不足时直接降至28、再降24。后续“用16吧”替代当前batch配置；当前使用16。

## 显存、输入与反向核查

首版实际完整40步检查点中，骨干174组参数全部相对预训练初值发生变化，约8658万个元素更新；174组Adam状态均记录40次更新。完整反向短测也得到174组非零有限梯度及实际参数更新。低显存的关键机制是FlashAttention避免显式保存完整注意力矩阵，加上梯度检查点在反向时重计算中间激活。

在同一3090 GPU1、1024×768合成整图、FP16、损失与AdamW更新及EMA副本条件下，每组独立进程重新测量：

| 配置 | batch | 峰值分配GiB | 峰值缓存GiB | 结果 |
| --- | --- | --- | --- | --- |
| 首版DINO，FlashAttention＋梯度检查点 | 16 | 10.07 | 11.18 | 三次完整更新成功 |
| 首版DINO，FlashAttention，关闭梯度检查点 | 16 | 22.87 | 22.98 | 申请额外288MiB时OOM |
| MiT-B3，普通注意力 | 2 | 12.21 | 13.33 | 三次完整更新成功 |
| MiT-B3，省显存SDPA注意力 | 2 | 4.77 | 4.92 | 三次完整更新成功 |
| 修订reg4，Batch Dice＋增强，FlashAttention＋梯度检查点 | 32 | 19.11 | 21.35 | 三次完整更新成功 |

原10.1GiB报告采用PyTorch峰值分配口径；显存缓存和nvidia-smi整卡占用另列，首版真实batch32运行整卡约22.53GiB。带反向算子追踪确认执行`_scaled_dot_product_flash_attention_backward`。首版patch输入为[16,3,770,1036]，网格55×74，含class token共4071个token；reg4为4075个，含4个register。两版均从1024×768右／下补边到1036×770，输出恢复原尺寸；骨干输入没有缩到518或224。修订reg4严格加载官方权重，175组骨干参数都有非零有限梯度、Adam状态和参数更新；合成短测约9.27张/秒，正式耗时按真实数据与验证开销记录。

## 运行材料与接续

R740材料目录：`/data1/tsk/cyanobacteria_mae/segmentation-regional-v15-20261126`。当前配置为`batch16-approved-resume-config.yaml`，启动参数为`batch16-command.json`，状态与日志为`batch16-run-state.json`、`batch16-training.log`。`batch16-resume-boundary.json`记录40步恢复边界，原检查点另存`batch32-step40-before-resume.ckpt`。`plan.json`为冻结划分，`experiment-preparation.json`保存原轮次、reg4初启及当前batch16续训的来源和本人授权。

19:37进展快照为`progress-20261126T1937.json`，最终核验回执为`completed-result.json`；交付最佳为`dinov2-reg4-regional-fold0/best_student_fold0.pth`，逐次验证见同目录`metrics.csv`，完整恢复状态为`checkpoints/last.ckpt`。

reg4最初batch32配置、启动参数和状态分别保留在`revised-reg4-approved-config.yaml`、`revised-reg4-command.json`、`revised-reg4-run-state.json`，日志为`revised-reg4-training.log`；`revised-reg4-resolved-probe.json`核查实际学习率和模型状态。`revised-reg4-cpu-gate.log`、`batch16-resume-cpu-gate.log`、`audit-*.log`保存检查证据。

旧`approved-config.yaml`、`run-state.json`、`dinov2-regional-fold0/`保留首版被中断实验，旧总控退出码1对应人为中断后的预算未完成，未发生OOM。原`proposed-config.yaml`保留最初batch16提案。

合并训练通过现有`cyanobacteria_mae.train`入口完成，输出在`dinov2-reg4-regional-fold0/`。reg4的batch32总控PID3607698、训练PID3607699已按本人要求停止；19:09的batch16续训总控PID3663968、训练PID3664008在19:53正常结束。后处理概率与原标签评分分别在`postprocessing-probabilities/`和`postprocessing-results/`，v1.5复评分为`old-student-v15-labels.json`。20次验证、四路best及完整800步last均已保留。
