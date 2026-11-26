---
type: Experiment Record
title: v1.4 Fold0快速纯监督：800步、增强、EMA与TTA
description: 800步增强监督最高45.51%；退步核查后恢复物理batch2、关闭新增增强，360步Student原图49.19%、TTA52.86%，旧Student原图52.81%仍待追回
status: stable
tags: [cyanobacteria, segmentation, sord, ema, tta, augmentation]
generated:
  by: agent:jarvis
  at: '2026-11-26T12:43:24+08:00'
sources:
  - resource: conversation://codex/01a21320-3b7a-7d20-80c9-1be3d29ee888
    author: human:tang-shaokun
    title: 不纠结归因，优先最快提高mIoU；提出混淆矩阵诊断及800步增强监督、平滑权重、EMA和翻转TTA
  - resource: cyanobacteria-v14-fold0-ssl.md
  - resource: command://ssh/hhu-lab-3090-tsk/2026-11-26-segmentation-v14-fold0-fast800
    author: agent:jarvis
    title: Teacher混淆矩阵与TTA重评、SDPA容量验证、245项CPU检查、800次成功更新及14点偏置校准完成
  - resource: command://ssh/hhu-lab-3090-tsk/2026-11-26-segmentation-v14-fold0-fast800-audit
    author: agent:jarvis
    title: 按本人质疑核查800步训练退步，执行增强与物理batch对照及固定权重统计量检查
---

# v1.4 Fold0快速纯监督：800步、增强、EMA与TTA

本人明确本阶段优先最快提高mIoU，暂停此前建议的等预算归因对照。按本轮建议先导出已有最佳Teacher的混淆矩阵，再运行800步增强纯监督，只处理Fold0。

**11月26日11:28，800次成功更新已完成，训练耗时33分04秒；新Student最高TTA mIoU为45.5129%，新Teacher为43.3626%。** 本人随后要求核查退步原因，12:40完成两组360步对照：关闭新增增强并恢复物理batch2／累积8后，Student原图49.1882%、TTA52.8572%。本次核查确认放大物理batch与叠加强增强改变了训练结果，详见[退步核查](#退步核查)。

旧Teacher四向翻转TTA为52.7843%，3级偏置1.0校准为54.9634%；后者在同一验证集上选择，保留为探索候选。本轮尚未达到56%目标，修正对照的原图成绩仍低于旧Student的52.8111%，分别记录。

总控PID1997496、训练PID1997504均已退出，`run-state.json`为success。11:32完成校准后，GPU1显存15MiB、利用率0%，GPU0标注服务仍占999MiB。

## 已有Teacher的失分位置

读取[上一轮](cyanobacteria-v14-fold0-ssl.md)第14轮Teacher验证记录，矩阵行是真实等级、列是预测等级。Precision直接按对角像素除以对应预测列总数计算。

| 等级 | IoU | Recall | Precision |
| --- | ---: | ---: | ---: |
| 0 | 45.53% | 51.67% | 79.30% |
| 1 | 75.63% | 88.05% | 84.28% |
| 2 | 69.77% | 78.20% | 86.62% |
| 3 | 21.96% | 50.57% | 27.95% |
| 4 | 42.86% | 51.94% | 71.04% |

3级假阳性中，真实4级占53.31%（2,582,277像素），真实2级占46.47%（2,251,168像素），其余合计0.22%。真实0级有45.45%被预测成1级；真实4级有43.86%被预测成3级。当前3级同时接收大量2／4级像素，0／4级存在明显漏报。

直接加载已有Teacher权重，完整43张人工验证的四向翻转重评耗时7.70秒。本次原图MAP mIoU为51.1410%、四向概率平均MAP为52.7843%，同次重评提高1.6433个百分点；原运行记录51.1486%保留原值。矩阵导出为`teacher-confusion.csv`、`teacher-confusion.png`和`teacher-diagnostics.json`；重评为`existing-teacher-tta.json`。

## 800步完成结果

所有结果使用同一43张人工验证图，按完整29,321,309个有效水面像素累加混淆矩阵。Student和Teacher各自按原图／TTA独立选best，因此下面各行可以对应不同更新位置。

| 模型与解码 | best位置 | mIoU | Macro-MAE | QWK |
| --- | --- | ---: | ---: | ---: |
| 旧Teacher原图 | 第14轮 | 51.1486% | 0.378131 | 0.840253 |
| 旧Teacher四向TTA | 第14轮 | 52.7843% | 0.358754 | 0.845774 |
| 新Student原图 | 240步 | 43.0909% | 0.495218 | 0.768276 |
| 新Student四向TTA | 80步 | 45.5129% | 0.445450 | 0.763121 |
| 新Teacher原图 | 360步 | 39.8585% | 0.500564 | 0.737773 |
| 新Teacher四向TTA | 360步 | 43.3626% | 0.461715 | 0.752947 |

新配方最高TTA比旧Teacher TTA低7.2714个百分点。此前半监督运行中的第6轮Student仍有52.8111%的历史指标记录，该轮未保存权重，详见[上一轮](cyanobacteria-v14-fold0-ssl.md)。本轮四路best均已保存。

正式训练从10:55:19到11:28:23，`fit`耗时1,983.68秒；含启动器开销约33分12秒。实际完成800次成功更新，1次AMP跳步另计，人标曝光12,816次。40—800步共20次验证齐全，指标均有限；末次Student／Teacher TTA分别38.8011%／38.8414%。训练曲线为`training-curve.png`。

## 正式800步条件

复用原v1.4不可变216张人标和冻结日期五折。Fold0仍为173张人标训练、43张人工验证；只读取未标池清单执行原有排重／日期断言，训练不加载未标图。模型保持DeepLabV3+／MiT-B3，使用上一轮共同的全新ImageNet编码器与随机五类输出头，seed42。

| 参数 | 上一轮纯监督 | 本轮快速监督 |
| --- | --- | --- |
| 训练预算 | 40轮，239次实际成功更新 | 800次成功更新，AMP跳步另计 |
| 训练输入 | 1024×768整图 | 相同整图 |
| 物理batch／累积／有效batch | 2／16／32，尾部可3张 | 8／2／16，跨人标循环补齐固定batch |
| 训练增强 | 水平／垂直翻转 | 加亮度0.25、对比度0.25、饱和度0.2、hue0；20%轻度Blur；RGB与GT同步CutMix |
| 监督损失 | 原SORD(T=1)＋0.5 Dice | 复用相同函数，训练折类别权重开根号并截断至3 |
| 优化器与学习率 | AdamW，head5e-4、encoder2e-5、wd0.01 | 相同；前20次成功更新热身，随后按800步余弦降至0 |
| EMA | 无 | 沿用无偏起步EMA，上限0.99，浮点缓冲EMA、整数计数复制 |
| 验证频率与范围 | 每轮43张整图 | 每40次成功更新，同43张整图 |
| 解码与保存 | Student原图MAP选best | Student与Teacher各自记录原图MAP和四向翻转TTA，四路独立选best |
| 精度 | 16-mixed | 相同 |

类别权重原值为`[0.863700, 0.687842, 0.739909, 1.292131, 1.416418]`，变为`[0.929355, 0.829362, 0.860180, 1.136719, 1.190134]`；上限3本轮没有触发。背景255随CutMix供体一起替换，仍不进入损失和指标。每次完整循环重排人标并刷新几何增强。

TTA对原图、水平翻转、垂直翻转和双向翻转逐个前向，还原概率图后求平均，再MAP解码；保留原图得分供直接核对。所有指标先累加完整验证像素混淆矩阵。

## 训练后的低成本解码试验

按本人同时提出的3级logit偏置建议，训练期间预先保存9点校准配置`[0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.8, 1.0]`。训练结束后，分别读取旧Teacher和本轮最高TTA权重，对四向平均概率的`log(p_3)`减去偏置，再MAP解码。0偏置保留原始TTA行为；权重不变。

首轮旧Teacher最优值为搜索上界1.0，随后补测0.9、1.1、1.2、1.5、2.0，共14点，确认本次网格峰值仍在1.0。两次配置、结果和曲线分别保留，初轮文件带`-initial`后缀。

| 权重 | 不校准TTA重评 | 最优偏置 | 校准后验证mIoU | 提高 |
| --- | ---: | ---: | ---: | ---: |
| 旧Teacher | 52.7843% | 1.0 | 54.9634% | 2.1790个百分点 |
| 新Student的80步TTA best | 45.5122% | 0.5 | 46.3402% | 0.8281个百分点 |

新Student原训练记录45.5129%保留原值，独立重评45.5122%单列。最终补测的43图推理与全部偏置计分耗时为旧Teacher8.14秒、新Student5.88秒。旧Teacher的校准54.9634%相对原记录51.1486%提高3.8147个百分点。

| 等级 | 旧Teacher TTA IoU | 加偏置后IoU | TTA Precision | 加偏置后Precision | TTA Recall | 加偏置后Recall |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 0 | 50.08% | 50.08% | 81.69% | 81.69% | 56.41% | 56.41% |
| 1 | 76.37% | 76.37% | 85.23% | 85.23% | 88.02% | 88.02% |
| 2 | 70.15% | 74.96% | 86.91% | 83.52% | 78.43% | 87.97% |
| 3 | 23.82% | 15.48% | 29.44% | 41.00% | 55.50% | 19.92% |
| 4 | 43.50% | 57.93% | 74.37% | 66.46% | 51.17% | 81.86% |

偏置减少3级预测，主要提高2／4级IoU；3级Precision提高，同时Recall与IoU下降。Macro-MAE为0.358754→0.365592，QWK为0.845774→0.852068，严重错级率为1.6033%→4.2940%。本轮按mIoU目标保留该候选，逐级取舍一并保留。

偏置按同一43张Fold0验证集mIoU选择，结果单列为验证集探索成绩，后续再用五折OOF确认。配置与一次性分析脚本为`calibration-protocol.json`、`calibrate-grade3.py`，曲线为`grade3-calibration.png`。

## 显存、性能与交付

初次用原MiT注意力测物理batch4／累积4，在反向传播时OOM，申请1.12GiB时仅剩860MiB。查到当前SMP使用显式注意力矩阵，随后在本轮入口改用PyTorch SDPA融合实现，复用全部投影参数、空间缩减和状态名称。

CPU检查在三种空间缩减比例下比较原实现与SDPA的前向、输入梯度和参数梯度，同时验证eval关闭注意力dropout。整图SDPA物理batch8／累积2完成10次更新及43张Student／Teacher原图和TTA验证，耗时66.07秒；峰值已分配18,081MiB、已预留18,560MiB，约18.1GiB，AMP未跳步。该短跑的学习率周期为10步，用于功能／容量核对；正式周期为800步。

800步正式运行的峰值已分配18,081.32MiB、已预留18,560MiB；20个验证点、四路best坐标／文件和完整last检查点均已核对，退出码0。证据为`completion-verification.json`与`postprocessing-verification.json`。

最终CPU门禁245项通过、6项GPU测试按项目规则排除；Ruff及格式检查通过。SDPA的Flash反向不承诺逐位重放。源码`810161d7fb66a53503af769740e2d466a691b905`已快进合入R740本地main，原18项Luna修改逐字节保留。任务分支`user/tangshaokun/sup-v14-fast800`保留，开发工作树已回收；正式训练读取独立固定源码快照。

新增`models/sord_steps_module.py`、`models/components/mit_sdpa.py`、`scripts/train_sord_steps.py`和`tests/test_sord_steps.py`；扩展既有`data/ssl_annotation.py`，从SSL模块提取共享RGB增强函数，更新README。原监督与半监督入口默认行为保留。

## 退步核查

本人随后质疑本轮训练为何低于旧结果，要求核查Jarvis的执行错误。核查在R740的独立实验目录`/data1/tsk/cyanobacteria_mae/segmentation-v14-fold0-fast800-audit-20261126/`进行，读取既有`810161d`源码快照；原训练、权重和线上服务保持原样。

**已确认的执行问题是把多项学习行为变化一起用于正式800步，容量自检后没有先跑准确率对照。** 人工监督批次全部加入ColorJitter，每批都执行CutMix，平均替换约一半面积；同时为提高显存利用率将物理batch从旧半监督的2改为8，并用累积8→2保持有效人标batch16。该实现中的Dice先跨物理batch汇总像素，再对出现过的类别平均；BatchNorm也按物理batch计算统计量。因此相同有效batch下，物理batch仍会改变训练目标与前向行为；本次对照已测出实际分数差异。

按相同顺序的640张训练曝光，只改变物理分组，Dice中0—4级的平均显式类系数从batch2的`[0.12974, 0.19536, 0.28885, 0.27062, 0.11542]`变为batch8的`[0.19625, 0.20875, 0.20875, 0.20875, 0.17750]`。0／4级系数约乘1.51／1.54，2／3级约乘0.72／0.77；Dice分母和梯度同时随分组变化。该统计只说明类平均项的变化，完整训练效果由下方对照衡量，原始记录为`dice-batch-semantics.json`。

增强对照只关闭新增ColorJitter、Blur与CutMix，保留水平／垂直翻转。它复用173张训练、43张人工验证、共同ImageNet初值、seed42、平滑权重、EMA0.99、整图1024×768、物理8／累积2，并保持原800步学习率曲线与20步热身；在360次成功更新停止，不缩短学习率周期。

| 条件 | 360步Student原图 | 360步Student TTA | 360步以内最高TTA |
| --- | ---: | ---: | ---: |
| 原新增增强组合，物理8／累积2 | 36.87% | 39.34% | 45.51%（80步） |
| 仅翻转，物理8／累积2 | 44.12% | 44.13% | 47.23%（280步） |
| 仅翻转，物理2／累积8 | **49.19%** | **52.86%** | **52.86%（360步）** |

关闭整套新增增强后，同360步Student原图／TTA分别提高7.2408／4.7891个百分点。随后只把物理8／累积2改回物理2／累积8，同360步又提高5.0726／8.7300个百分点。按各组360步内最高Student TTA比较为45.5129%→47.2308%→52.8572%；原增强组合完整800步最高也为45.5129%。这两组相邻对照分别保留其配置上下文；ColorJitter、Blur与CutMix的单项效果，以及BatchNorm和Dice各自的贡献尚未拆分。

两组各360次成功更新、1次AMP跳步、人标曝光5,776次，9次完整验证齐全。仅翻转batch8用时920.72秒，峰值已预留18,428MiB；恢复batch2用时1,227.20秒（20分27秒），峰值已分配5,270.54MiB、已预留5,450MiB（5.32GiB）。相同对照下，batch8节省约5分06秒，360步Student TTA降低8.73个百分点；后续保留物理2／累积8作为准确率基线，增大物理batch须先测验证收益。

恢复batch2后，Student原图与TTA best均在360步，分别为49.1882%和52.8572%；Teacher原图best为44.1566%（360步），TTA best为48.9986%（240步）。Student TTA与旧Teacher同口径52.7843%相近；旧Student的52.8111%使用原图，修正对照原图仍低3.6229个百分点。两组保留原800步学习率曲线，停止于360步；学习率、平滑类权重及旧半监督热身前向等剩余差异尚未进一步拆分。

修正Student的360步TTA逐级IoU为`[68.10%, 71.59%, 69.82%, 24.78%, 30.00%]`，Precision为`[85.99%, 88.85%, 81.22%, 29.44%, 82.07%]`，Recall为`[76.60%, 78.66%, 83.25%, 61.04%, 32.11%]`。3级假阳性和4级漏报仍需改善，本次修正结果未做logit偏置校准。

固定权重检查补充了两个事实：

- 同一800步末次权重，原注意力与SDPA的TTA为38.8001%和38.8008%，差0.0007个百分点。该检查比较解码结果，训练随机轨迹仍随实现变化。
- 仅用173张干净训练图重估BatchNorm缓冲，保持所有其他参数逐值一致，80步best TTA为45.5122%→46.4061%，末次800步为38.8008%→41.0189%。旧Teacher为52.7848%→52.4530%。检查只打开BatchNorm训练模式，Dropout保持关闭。

进一步按旧半监督第6轮末64个配对batch，在固定参数下重放训练模式前向：800步末次权重经“人标＋强增强未标”更新BN后TTA为39.9421%，仅重复人标为40.5432%；仅翻转物理8的360步权重分别为41.9231%与40.5733%，重放前为44.1274%。这些统计量重放未恢复旧成绩，完整结果为`bn-replay.json`。

核查同时纠正了旧基线的描述：52.8111%的Student发生在未标损失权重0时，但训练模式的未标前向仍更新BN和随机状态。此前把它概括为纯监督365步，遗漏了这项行为。本轮800步从共同ImageNet编码器与随机五类头重新训练；原汇报也应明确该起点，并优先说明新训练退步。54.9634%属于旧Teacher的验证集偏置调参结果，单独保留其用途与逐级取舍。

证据目录保存`audit-bn.py`、`bn-audit.json`、`audit-bn-replay.py`、`bn-replay.json`、`audit-weak360.py`、`weak360/metrics.csv`与`run_manifest.json`、`audit-weak-b2-360.py`及其独立训练输出。`compare-audit.py`核对三组训练／验证ID、权重、学习率协议和每次29,321,309个有效验证像素，生成`audit-comparison.json`与曲线；本地核对副本位于LifeKernel的`tmp/segmentation-v14-fold0-fast800-audit-20261126/`。

修正权重为`weak-b2-360/best_student_fold0.pth`、`best_student_raw_fold0.pth`，Teacher对应两份best独立保存；`weak-b2-360/checkpoints/last.ckpt`保存完整360步状态。12:41已核对两组各9行指标、四份best与last文件齐全、进程退出，GPU1显存15MiB／利用率0%；GPU0标注服务仍占999MiB。本次只修正实验配置和记录，未修改生产源码或在线预测。

## 运行与产物

R740运行根为`/data1/tsk/cyanobacteria_mae/segmentation-v14-fold0-fast800-20261126/`，训练使用GPU1。后台命令：

```bash
bash /data1/tsk/cyanobacteria_mae/segmentation-v14-fold0-fast800-20261126/run.sh
```

- `launch.json`、`run-state.json`、`command.json`、`driver.log`、`train.log`：启动、进程、完整命令与日志；后台不依赖SSH连接。
- `code-delivery.json`、`cleanup.json`、`cpu-tests-final.log`：代码、验证与回收记录。
- `capacity-b4/`和`sdpa-b8/`及各自日志：原注意力OOM现场和SDPA短跑。
- `teacher-confusion.*`、`teacher-diagnostics.json`、`existing-teacher-tta.json`：已有Teacher诊断与重评；本地核对副本在LifeKernel的`tmp/segmentation-v14-fold0-fast800-20261126/`。
- `train/metrics.csv`、`validation.jsonl`、`best.json`、`run_manifest.json`：每40步双模型双解码成绩、完整混淆矩阵、best坐标与实际状态。
- `train/best_student_fold0.pth`与`best_teacher_fold0.pth`：分别按TTA选出的权重；`best_student_raw_fold0.pth`与`best_teacher_raw_fold0.pth`：分别按原图选出的权重；`train/checkpoints/last.ckpt`保留完整末次检查点。
- 已生成`comparison.json`、`comparison.csv`和`comparison.md`，列出旧纯监督、旧Student／Teacher、已有Teacher TTA和本轮四路best的完整成绩；`training-curve.png`展示20次验证曲线。
- 偏置试验产物为`grade3-calibration.json`、`.md`和`.png`，与训练best表分别保存；带`-initial`后缀的文件保留首轮9点结果。
- `completion-verification.json`、`postprocessing-verification.json`：800次成功更新、20次验证、四份best、last文件、退出与GPU释放核对。

该800步Fold0训练、已有Teacher混淆矩阵与TTA重评、3级偏置校准均已完成。校准结果作为候选保存，未更改在线标注服务预测。其余折、骨干替换、离线伪标签与标注任务未启动。
