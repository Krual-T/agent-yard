---
type: Project
title: 蓝藻五级严重程度分类E0训练
description: v1.1全部重标后沿用SigLIP2正则化配方重训；保留日期划分、独立产物和验证选模
status: stable
tags: [cyanobacteria, classification, severity, training, e0]
generated:
  by: agent:jarvis
sources:
  - resource: conversation://codex/01a1f238-e38f-7bd0-8c93-e66ad816f188
    title: 本人确认蓝藻1.1分类重新标注完成，要求按以前代码训练E0并继续有序分类研究
    author: human:tang-shaokun
  - resource: command://ssh/hhu-lab-3090-tsk/2026-11-19-classification-v11-e0
    title: 主标注库只读核查、清单冻结、CPU回归、匹配文本原型及GPU1正式训练
    author: agent:jarvis
  - resource: classification-review.md
    title: 五级分类标签、标注版本与主标注库
  - resource: classification-mae-plan.md
    title: 11月12日的SigLIP2正则化配方与旧形态分类实验
  - resource: ../../research/cyanobacteria-ordinal-classification/调研报告.md
    title: 有序分类文献、损失交互与后续对照建议
---

# 蓝藻五级严重程度分类E0训练

2026-11-19，本人确认分类v1.1重标完成，要求沿用此前代码重训E0，再继续有序分类调研。本轮执行E0和最佳权重的验证集报告；有序损失、场景专家及路由的改进仍处于研究阶段。

## 当前训练

北京时间 **2026-11-19 13:24:42** 在R740 GPU1正式启动。13:28核查时控制器与训练进程均存活，已完成第1/60轮，耗时219.07秒，验证Macro-F1为23.57%。前5轮冻结骨干，这是训练早期的进度记录，最终结果按验证选出的best报告。训练独立于对话持续运行。

- 主机：`hhu-lab-3090-tsk` / R740。
- 主仓库：`/home/tsk/projects/cyanobacteria_mae`，本地交付分支`main`已快进到本轮提交。
- 实际训练工作树：`/home/tsk/projects/worktrees/cyanobacteria_mae/classification-v11-e0-20261119`。
- 来源分支：`user/tangshaokun/classification-v11-e0`；提交`0ac9b84e5d95c94f115e9d8af761984695a9e616`，启动时工作树干净。
- 解释器：主仓库已有`.venv/bin/python`，通过`PYTHONPATH`指向训练工作树；未重装环境。
- 控制器PID `1412904`，训练PID `1412907`。PID与运行状态须实时核对。
- GPU1已有其他任务，本次保留其运行并将本进程CUDA分配器上限设为显存45%。标注服务及GPU0模型未重启。

产物根目录为R740的 `/data1/tsk/cyanobacteria_mae/classification-severity-v11-e0-20261119/`：

| 入口 | 用途 |
| --- | --- |
| `experiment.json`、`controller.log`、`run_e0.py` | 控制状态、来源、命令与独立控制器 |
| `data/protocol.json`、`data/source/review.sqlite3` | 冻结协议与SQLite online backup |
| `data/splits/*_original.jsonl`、`excluded.jsonl` | 新标签、原划分、复核状态及排除来源 |
| `data/source/siglip2-class-text.{pt,json}` | 匹配严重程度语义的新文本原型及描述 |
| `data/logs/E0.log` | 逐轮训练日志 |
| `data/runs/seed42/E0/` | 已解析配置、manifest、CSV/TensorBoard及`checkpoints/{best,last}.ckpt` |
| `reports/validation_report.json`、`validation_predictions.jsonl` | 训练成功后自动生成的最佳EMA验证报告与逐图概率；13:28尚未产生 |

训练进程仍占用工作树，完成前保留。旧实验、线上标签和主仓库已有的`tools/luna_annotation`修改全部保留。

## 数据与评价

标签版本、完整复核数量和五级总分布由[标注工作台](classification-review.md#当前分类标签)维护。本轮读取主标注库生成一致快照，通过`raw/catalog.jsonl`定位数字ID图片；新标签覆盖训练、路由、验证和测试清单，来源归属及顺序沿用11月冻结协议。

| 集合 | 来源数 | 0无水华 | 1无明显 | 2轻度 | 3中度 | 4重度 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| E0训练 `expert_train` | 2118 | 405 | 393 | 738 | 471 | 111 |
| 预留 `router_train` | 526 | 101 | 88 | 150 | 140 | 47 |
| 验证 `val` | 362 | 66 | 65 | 153 | 66 | 12 |
| 封存 `test` | 541 | 116 | 85 | 220 | 99 | 21 |

614张缺少可信日期的来源继续排除于正式划分，保留在`excluded.jsonl`；本次没有重新随机划分，也没有将路由集加入E0。测试清单只做成员、文件存在性和日期隔离检查，未运行测试推理。原图E0可直接使用已冻结清单，无需先生成三场景图片。

选模保持原图验证Macro-F1和patience12。训练成功后控制器加载best中的EMA权重，自动输出Accuracy、逐类Precision/Recall/F1、混淆矩阵、普通及宏平均等级绝对误差、相差至少两级错误、QWK、重度低估数量及逐图预测。序位距离采用0—4单位间隔的评价约定。验证重度只有12张，报告同时保留支持量及错误数。

## 沿用的配方与必要适配

`classification_severity_e0`继承最近一次`classification_siglip_regularized`：SigLIP2 Base图像骨干，1024画布与五个512视图，注意力及max融合，五分类／存在性头；温和photometric RandAugment、原几何增强、MixUp α0.2且概率0.5、EMA 0.999；batch2×累积6，16-mixed及梯度检查点。AdamW、weight decay0.05，骨干／头学习率5e-6／1e-4，最低5e-7，冻结5轮、预热3轮、余弦调度，最多60个完整epoch。

损失保持原类别加权CE、均匀平滑0.1、0.05存在性BCE与0.1固定文本辅助项；类别权重仅用新训练标签统计，约为`[1.0459,1.0779,0.5740,0.8994,3.8162]`。存在性沿用标注导出的`label>0`约定，第1级的业务含义继续按已有需求记录理解。

新任务必须同步类别名称、输出顺序、存在性及文本原型：已将旧形态描述替换为五级严重程度名称，未添加覆盖率、藻浓度等未经确认的物理阈值。原始图像预训练仍为同一SigLIP2官方权重，162个图像塔张量与配套文本模型逐项一致；分类头、优化器及训练状态重新初始化。

新文本原型的余弦相似度为0.9721—0.9961；轻／中／重三者为0.9942—0.9961，区分度是后续文本消融需要检验的具体问题。原损失对平滑目标逐维乘类别权重的交互也保留在本次复现基线中，后续修正单独对照，详见[有序分类研究](../../research/cyanobacteria-ordinal-classification/调研报告.md#2026-11-19重标完成后的改进路线)。

代码适配完成73项CPU回归，4项GPU测试按项目默认规则未选中。新增检查覆盖来源及顺序保留、raw catalog映射、复核未完成拒绝、类别顺序契约，以及无需外部文本缓存的权重恢复。正式训练已实际完成首轮训练与验证，best/last继续由原Lightning回调保存。
