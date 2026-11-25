---
type: Experiment Record
title: v1.4整图Fold0的SORD纯监督与在线半监督对照
description: 216张重新冻结日期五折，Fold0为173训练与43验证，984张未标池隔离后963张；3090串行运行两组40轮
status: draft
tags: [cyanobacteria, segmentation, semi-supervised, sord, date-isolation]
generated:
  by: agent:jarvis
  at: '2026-11-26T01:22:26+08:00'
sources:
  - resource: conversation://codex/01a21320-3b7a-7d20-80c9-1be3d29ee888
    author: human:tang-shaokun
    title: 确认直接执行附件Fold0实验，将未标池更正为984张，要求不裁剪，最终选择3090并核查A100占用
  - resource: ../../../../investigations/2026/11/26/cyanobacteria-segmentation-annotations.md
  - resource: ../24/cyanobacteria-sord-emd-dice.md
  - resource: ../24/cyanobacteria-185-fivefold.md
  - resource: command://ssh/hhu-lab-3090-tsk/2026-11-26-segmentation-v14-fold0-ssl
    author: agent:jarvis
    title: 216与984清单、全新日期五折、整图Teacher自检、CPU门禁及3090后台串行启动
  - resource: command://ssh/hhu-lab-a100-zhoujunyu/2026-11-26-gpu-usage
    author: agent:jarvis
    title: 两张A100的进程账号、显存、20次利用率采样、ComfyUI队列与训练输出更新时间
  - resource: https://proceedings.neurips.cc/paper_files/paper/2017/hash/68053af2923e00204c3ca7c6a3150cf7-Abstract.html
    title: Mean Teacher，权重指数滑动平均生成一致性目标
---

# v1.4整图Fold0的SORD纯监督与在线半监督对照

本人要求先完成Fold0纯监督40轮，再运行在线半监督40轮，检查3／4级表现后决定其余折。后续确认原始未标注池为984张、使用整图训练；最终训练位置为R740的RTX3090 GPU1，同时排查A100占用。

**2026年11月26日01:15正式启动；01:22核查时纯监督已完成9／40轮，半监督等待前序成功。两组最终成绩尚未形成。** 总控PID73754，训练子进程PID73768。首次启动为核对batch与显存而中断，现场单独保留；本次两组从共同ImageNet初值重新开始。

## 冻结输入与日期隔离

人标采用[已发布v1.4](../../../../investigations/2026/11/26/cyanobacteria-segmentation-annotations.md)的216张可信快照，排除杜来源标签，沿用00:15盘点冻结内容。全库1,200张减216张，得到984张未标注图；使用现有导出器读取原始RGB和v1.2不可变SegEarth水面几何，不读取旧模型等级或杜的等级标签。未标原图可以来自历史待复核集合，人工等级监督仅来自216张可信快照。

五折使用全新文件，从0编号。先按整日期人标数贪心平衡，再做仅依赖数据的日期移动／交换，修复各折0—4级支持并平衡图片数与等级像素份额；所有名单在正式训练前冻结。原始按数量贪心的首折缺少0级，修复后五折训练与验证均包含五级像素。

| 折 | 人标训练 | 人标验证 | 日期隔离后未标训练 | 验证日期 |
| --- | ---: | ---: | ---: | --- |
| 0 | 173 | 43 | 963 | 20250416、20250420、20250824 |
| 1 | 173 | 43 | 908 | 20250417、20250811、20250827 |
| 2 | 173 | 43 | 891 | 20250423、20250428、20250514、20250826 |
| 3 | 173 | 43 | 861 | 20250408、20250619、20250904、20250915 |
| 4 | 172 | 44 | 871 | 20250425、20250507、20250617、20250828、20250905 |

Fold0从984张中剔除与验证集同日的21张，剩963张。加载时断言全部216个人标ID／文件名与未标池零重叠，训练与验证日期零交叉，验证只读取43张人工标签。人标背景5映射为ignore255；未标图只在冻结水面ROI内筛选伪标签。类别权重仅由当前173张训练像素计算。

## 两组实际条件

沿用已有SMP DeepLabV3+／MiT-B3、SORD(KL)＋0.5 Dice和Lightning生命周期。共同初值为本轮从本机缓存ImageNet编码器新建的五类随机输出头，seed42；两组加载同一初值文件，`--init-ckpt`均未设置。

| 参数 | 纯监督 | 在线半监督 |
| --- | --- | --- |
| 输入与几何增强 | 整图1024×768，水平／垂直翻转 | 相同整图与弱几何；强分支另做外观扰动与CutMix |
| 物理batch | 每次2张人标 | 每次2张人标＋2张未标，严格1∶1 |
| 梯度累积 | 16次，名义有效32张 | 8次，名义有效16张人标＋16张未标 |
| 尾部处理 | 单例与上一批合并，最多3张 | 两流同步合并，最多各3张；每张未标图每轮使用一次 |
| 优化器 | AdamW，head5e-4、encoder2e-5，weight_decay1e-2 | 相同 |
| 学习率 | 一轮热身，按参数更新余弦下降 | 相同规则，按本组更新次数调度 |
| 监督损失 | SORD平方等级距离、温度1，真实类标量权重；0.5硬标签逐类Dice | 复用相同函数 |
| 轮数与精度 | 40轮，16-mixed，关闭早停 | 相同 |
| best选择 | 43张人工验证的Student MAP mIoU | 相同验证上的EMA Teacher MAP mIoU |

**两组同40轮的更新预算不同。** 纯监督每轮86个物理批、约6次更新；半监督按963张未标池走完整轮，每轮481个配对批、约61次更新。无AMP跳步时分别为240与2,440次更新；每轮人标曝光分别为173与963次。日志保存实际成功更新与曝光数，后续解释收益时保留这个预算差异。

Teacher使用经典Mean Teacher的权重滑动平均机制，推理eval且无梯度。每次成功更新后，系数为`min(1-1/(step+1),0.996)`；浮点缓冲同样EMA，整数计数复制。Teacher温度0.8，按整个未标batch的有效水面保留熵最低55%，用软分布KL监督Student。无监督权重第1—10轮为0，第11—20轮按余弦从0升到0.2，第21—40轮为0.2。

强增强brightness／contrast为0.25、saturation为0.2、hue为0，不做灰度；20%概率轻量GaussianBlur。相同CutMix供体和矩形同步处理强图、Teacher概率、水面和熵掩码。两个损失分开反向传播，在同一次参数更新前累计，以降低整图显存峰值。

## 实测与代码交付

RTX3090每卡24GiB。10次成功参数更新＋43张完整验证的自检耗时90.89秒，监督和无监督损失有限，水面通过比例为55.00004%；已查看对齐拼图。batch2每流的PyTorch峰值已分配12,774MiB、已预留13,848MiB。另测尾部batch3每流，1次更新＋完整验证成功，峰值已预留19,608MiB，约19.1GiB。这里“已预留”指进程已经占住的张量与缓存显存。

最终CPU门禁234项通过、6项GPU回归按项目规则排除；实际GPU自检另行完成。Ruff与`git diff --check`通过。源码`1487c81ff7cd17e16a52c4ee605173cdadfa795e`已快进合入R740本地main，主工作区既有18项Luna改动保留；开发工作树已回收，运行使用独立固定源码快照。

| 新增／修改文件 | 用途 |
| --- | --- |
| `src/cyanobacteria_mae/data/ssl_annotation.py` | 新日期五折、重叠断言、整图数据与1∶1循环采样 |
| `src/cyanobacteria_mae/models/ssl_sord_module.py` | EMA、增强对齐、熵筛选软KL、双模型验证及日志 |
| `scripts/train_ssl_sord.py` | 复用现有模型／损失的单折CLI、准备清单及短自检 |
| `tests/test_ssl_sord.py` | 日期与像素隔离、CutMix对齐、空水面、EMA及Lightning训练检查 |
| `README.md` | 数据、运行参数、预算差异与产物说明 |

## A100使用情况

01:00:09—01:00:29连续20次采样，两张卡均为80GB A100；资源属于其他账号。

| GPU | 用户／PID | 进程显存 | 实际活动 |
| --- | --- | ---: | --- |
| 0 | jjq／338285，ComfyUI | 38,716MiB，约37.8GiB | 队列running0、pending0，20次利用率均0%；模型驻留占显存 |
| 1 | jqk／364869，`repro_qa/train_qa.py` | 46,776MiB，约45.7GiB | DeepSeek-MoE问答训练；利用率12%—21%、均值18.15%，CPU约100%，训练日志00:59:26更新 |

本轮A100仅做过容量试跑，batch8在共享空闲显存下OOM，batch4成功；本人最终选择3090正式训练。没有停止其他账号的进程。诊断保存为`a100-usage.json`，以上为带时间的占用快照。

## 运行与产物入口

R740运行根：`/data1/tsk/cyanobacteria_mae/segmentation-v14-fold0-ssl-20261126/`。

启动命令为`bash /data1/tsk/cyanobacteria_mae/segmentation-v14-fold0-ssl-20261126/run.sh`，启动器脱离SSH后台执行；该文件固定GPU1与参数，`run.py`只顺序启动两组。总控PID73754；当前子进程和阶段以`serial-state.json`为准。Fold1—4不会自动启动。

- `splits/v14_216_date_5fold.json`：完整新名单、日期、修订号、等级像素与未标池身份。
- `dataset/`、`unlabeled/`、`imagenet-initialization-5channel.pt`：216张人标导出、984张RGB／水面ROI及共同初值。
- `code-delivery.json`、`cpu-tests-final.log`、`cleanup.json`：交付、验证与工作树回收。
- `dry-run/`和`tail-check/`：GPU检查；拼图为`dry-run/debug/ssl_v14_fold0_check.png`。
- `launch.json`、`serial-state.json`、`serial.log`、`commands.json`、`supervised.log`、`semi-supervised.log`：启动、阶段、实际命令与日志；后续阶段文件在启动时生成。
- `startup-verification.json`：01:22核查快照，总控与训练进程存活，已完成9轮且指标有限；GPU1当时占用20,331MiB、利用率87%。
- `a100-usage.json`：其他账号进程、20次利用率与队列／训练输出证据，按上述采样时间解释。
- `supervised/`与`semi-supervised/`：每轮`metrics.csv`、`validation.jsonl`、`run_manifest.json`、best／last完整检查点，以及`best_sup_fold0.pth`／`best_teacher_fold0.pth`。
- 两组成功后自动生成`comparison.json`、`comparison.csv`、`comparison.md`，包含各自best轮、整体mIoU、0—4级IoU／Recall、Macro-MAE、QWK和实际更新数。
- `interrupted-initial-start/`：此前未完成的启动现场，保留独立中断说明，未计入正式比较。

后续成绩以两组成功完成的运行文件核实，再更新本页和分割入口；当前不扩展其余折。
