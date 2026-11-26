---
type: Experiment Record
title: v1.5 Fold0前景六分类与双头半监督对照
description: 两种前景模型通过CPU及整图GPU反向检查，11月27日02:14在3090串行启动40轮；背景单独分类，水面五级保持SORD
status: draft
tags: [cyanobacteria, segmentation, foreground, ordinal-segmentation, semi-supervised]
generated:
  by: agent:jarvis
  at: '2026-11-27T02:14:04+08:00'
sources:
  - resource: ../26/cyanobacteria-v14-fold0-ssl.md
    title: 原40轮Mean Teacher半监督配置与日期隔离
  - resource: ../26/cyanobacteria-v15-class3-400.md
    title: v1.5冻结217／43张划分、共同DINOv2初值与最高已完成候选
  - resource: command://ssh/hhu-lab-3090-tsk/2026-11-27-segmentation-foreground-ssl
    author: agent:jarvis
    title: 源码b7cde56、270项CPU检查、两组实际GPU反向与43张验证、正式串行启动清单
---

# v1.5 Fold0前景六分类与双头半监督对照

本人要求测试“背景＋0–4级”的六分类模型，以及共享DINOv2骨干的水面／等级双头模型，并沿用此前半监督配置；随后指出背景没有五级之间的有序连续关系。**本轮将背景作为独立名义类别，SORD只覆盖水面0–4级。0级清水仍属于水面前景。**

11月27日02:14:04已启动RTX3090 GPU1的正式串行任务，先六分类`flat`，完成后自动运行双头`dual`。正式结果尚未产生；短测用于验证训练机制、显存与产物，不用于比较准确率。仅运行Fold0。

## 背景和有序等级怎样共同训练

两组共用损失：水面／背景二值交叉熵，加水面内五级SORD与0.5倍Batch Dice。背景标签5只用于前景分类，255是忽略像素；五级SORD和Dice使用掩码屏蔽背景及255。背景像素的损失对五级通道置换保持不变，避免赋予背景等级距离。

| 模型 | 输出与训练 | 推理解码 |
| --- | --- | --- |
| 六分类`flat` | 输出六个logit；由`logsumexp(z0…z4)−z5`得到水面二值logit，前五通道归一化后计算水面有序损失 | 六类概率argmax |
| 双头`dual` | 共享骨干与多尺度解码器；五级头输出条件等级概率，独立水面头输出水面概率；组合为六类联合分布 | 水面概率≥0.5时取五级argmax，其余背景 |

双头的组合规则为`P(等级k)=P(水面)×P(k｜水面)`、`P(背景)=1−P(水面)`。例如水面概率0.90、条件2级概率0.50，则联合2级概率为0.45，背景概率0.10。等级2与背景之间不定义有序距离。

未标图继续只在已有冻结水面ROI内，依据Teacher五级条件分布的低熵筛选与软KL训练。背景监督来自人标掩码；本轮未向未标图新增背景伪标签。两组的Teacher、采样、增强、损失归一化和调度共用原训练循环。

## 冻结数据与共同参数

沿用原v1.5的260张冻结快照：训练217张，验证43张，验证日期为20250416、20250420、20250824。43张在线待重标图的当前编辑状态不影响这份冻结评估。未标导出最初984张，移除新纳入人标的44张后剩940张，再排除验证日期21张，得到919张未标训练图。人标与未标ID、文件名及验证日期均隔离。

| 参数 | 两组共同设置 |
| --- | --- |
| 模型 | `vit_base_patch14_reg4_dinov2.lvd142m`，全部12个Block微调 |
| 共同初值 | 原A／B实验的官方DINOv2骨干、四尺度解码器和五级头共同初值；新增背景输出使用seed42初始化 |
| 输入 | 整图1024×768，无裁剪；右／下补至1036×770，再恢复原尺寸 |
| batch | 每流物理16，累积1；名义每次更新16张人标＋16张未标，尾批各7张 |
| 预算 | 每轮完整遍历919张未标，共40轮；58个批／轮，计划2320次更新，每流曝光36760张次 |
| 优化器 | AdamW，骨干／头峰值学习率1e-5／5e-4，weight_decay0.01 |
| 学习率 | 前一轮即58次成功更新Warmup，随后Cosine；AMP跳步不推进调度或EMA |
| EMA | `min(1−1/(step+1),0.99)` |
| SORD权重 | `[0.91384768, 0.89664227, 0.90388197, 1.04664862, 1.20351100]`，仅由217张训练水面像素计算 |
| 水面损失 | SORD平方距离、温度1；0.5 Batch Dice；本轮无区域KL |
| 人标增强 | 整图水平／垂直翻转 |
| 未标增强 | 弱视图整图翻转；强视图ColorJitter(0.25,0.25,0.20,hue=0)、20%轻度Blur及对齐CutMix |
| Teacher伪标签 | 温度0.8，固定水面ROI内保留最低熵55% |
| 未标权重 | 前11轮为0，第12–20轮按原余弦规则升到0.2，之后0.2 |
| 计算 | RTX3090 GPU1，16-mixed，FlashAttention与梯度检查点 |
| 验证 | 每轮评估43张，Student／Teacher各保存原图与四向翻转TTA最佳权重 |

**继承范围：** “此前半监督”按原40轮Mean Teacher机制处理；DINOv2、物理batch16、骨干1e-5、EMA上限0.99和温和类别权重沿用后续本人指定的条件。因此本轮与原MiT-B3的40轮实验存在明确配置差异：原来为物理2／累积8、骨干2e-5、EMA0.996、v1.4的173／43与963张未标；本轮两组彼此配置一致，新增前景监督与输出方式是共同任务范围。它们也区别于最近纯监督400步配方，后者含区域KL0.2、EMA0.97与人标强增强。

## 指标口径

主选模指标为**完整图像上的0–4级mIoU**：将背景误报成水面计入假阳性，将水面预测成背景计入假阴性。另报六类mIoU、水面二值IoU／Precision／Recall、各等级IoU／Precision／Recall，以及仅在GT水面上评价条件等级预测的mIoU、Macro-MAE、QWK、SMR。

旧候选59.46%属于水面内等级指标，比较时对应本轮`conditional_miou`。完整五级mIoU同时计入前景识别错误，两个口径分别阅读。所有成绩仍使用同一43张验证集选模。

## 实际验证与源码交付

CPU门禁为`CUDA_VISIBLE_DEVICES="" uv run --no-sync --group dev pytest -m "not gpu"`，复用已锁定的环境，并通过任务工作树的`PYTHONPATH`读取源码。结果270项通过、2项跳过、6项GPU回归按项目规则排除，用时102.63秒。Ruff与`git diff --check`通过。

两组GPU短测均使用每流batch16、整图1024×768，跑3个配对批，显式开启未标权重0.2并完成43张原图／TTA验证。逐参数对比确认patch embedding、register token、12个Block及输出头发生更新；骨干未冻结。

| 短测模型 | 成功更新／AMP跳步 | 人标／未标曝光 | 监督损失 | 未标损失 | 峰值分配 | 峰值预留 |
| --- | --- | --- | ---: | ---: | ---: | ---: |
| 六分类 | 3／0 | 48／48 | 1.46 | 0.02 | 11.21GiB | 12.57GiB |
| 双头 | 2／1 | 48／48 | 2.04 | 0.02 | 11.21GiB | 11.70GiB |

双头首次AMP溢出按机制跳过一次更新，随后成功更新；均无OOM。正式预算按40个完整轮次执行，实际成功更新数以日志为准。

源码`b7cde566207e240a52cae6e6fa1b0ae2cdec64b6`已快进合入R740本地`main`，保留18项既有Luna修改。正式训练读取干净的主题工作树`/home/tsk/projects/worktrees/cyanobacteria_mae/segmentation-foreground-ssl`；该树因训练进程占用而保留。未更新或重启在线标注服务。

## 运行与产物

运行根：`/data1/tsk/cyanobacteria_mae/segmentation-foreground-ssl-v15-20261127/`。

- `launch.json`、`serial-state.json`、`serial.log`、`run.py`：启动、实时状态、串行控制与完成后报告生成；启动总控PID906780。
- `protocol.json`、`plan.json`、`contracts.json`、`commands.json`、`flat-resolved-config.yaml`、`dual-resolved-config.yaml`：配置、数据隔离与复现命令。
- `initialization.json`、`flat-initialization.pth`、`dual-initialization.pth`：共同部分与新增头的初值。
- `cpu-tests.log`、`gpu-preflight.json`、`preflight/`与两份`preflight-*.log`：检查依据。
- `flat/`、`dual/`与各自`.log`：逐轮`metrics.csv`、`validation.jsonl`、独立Student／Teacher原图／TTA最佳权重及`checkpoints/last.ckpt`。后一组在前一组完成后创建。
- 两组均成功完成后自动生成`comparison.json`、`comparison.md`、`flat-curves.png`和`dual-curves.png`；当前尚未生成正式比较结果。
