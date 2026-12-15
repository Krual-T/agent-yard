---
type: Research Record
title: 蓝藻分类源码恢复与数据盘点
description: 2026-10-20 恢复 ConvNeXtV2；4161 张全量复测准确率 78.83%，并非独立测试，614 张来源仍待查
status: stable
sources:
  - id: later-training-record
    resource: /semantic/entities/projects/cyanobacteria/history/classification-morphology-v2.md
    author: agent:jarvis
  - id: first-round-history
    resource: /semantic/entities/projects/cyanobacteria/history/classification-morphology-first-round.md
    author: agent:jarvis
  - id: user-request-and-notebook
    resource: conversation://codex/01a1582c-94c7-7aa1-95a0-0d492832bbe3
    author: human:tang-shaokun
  - id: supplied-notebook
    resource: s3://lifekernel/data/wiki/cyanobacteria-classification/2026-10-20/train_cls_convnextv2_crop.ipynb?versionId=b59401ed-9868-431a-869e-eae2203aa4b3
    author: user-provided-file
  - id: recovery-audit
    resource: s3://lifekernel/data/wiki/cyanobacteria-classification/2026-10-20/summary.json?versionId=c70c65ab-1493-43f1-ab00-23f5e1acc355
    author: lifekernel-agent
  - id: current-inventory
    resource: s3://lifekernel/data/wiki/cyanobacteria-classification/2026-10-20/inventory.jsonl?versionId=8b531bb7-e2d0-4ea6-94be-420094ee9eeb
    author: lifekernel-agent
  - id: audit-code
    resource: s3://lifekernel/data/wiki/cyanobacteria-classification/2026-10-20/audit_classification.py?versionId=051464cf-c6ef-432a-80cb-00e51bfb1c3d
    author: lifekernel-agent
  - id: full-retest
    resource: s3://lifekernel/data/wiki/cyanobacteria-classification/2026-10-20/full-retest/summary.json?versionId=70427bcc-7fec-447f-a64e-94b5213d8b8d
    author: lifekernel-agent
  - id: full-retest-predictions
    resource: s3://lifekernel/data/wiki/cyanobacteria-classification/2026-10-20/full-retest/predictions.jsonl?versionId=bdca3ea2-bf8a-4286-8cf0-989e94502237
    author: lifekernel-agent
generated:
  by: agent:jarvis
  at: "2026-12-15T20:19:16+08:00"
---

# 蓝藻分类源码恢复与数据盘点

2026-10-20，汤少坤要求把分类 MAE 六步计划记录到本地待办，并开始第一步。检查时 LifeKernel 的 `TODOS.md` 已有两条未勾选事项；新增六步后，将源码恢复与数据盘点标为进行中。随后本人提供 `train_cls_convnextv2_crop.ipynb`，询问是否为原分类训练文件。[本次会话](conversation://codex/01a1582c-94c7-7aa1-95a0-0d492832bbe3)

本轮实际连接 `hhu-lab-3090-tsk`，主机名 `R740`，项目为 `/home/tsk/projects/cyanobacteria_mae`，仍不是 Git 仓库。没有修改远端源码、原始图片或权重，没有启动训练。首次核验从 notebook 中提取已检查的模型、预处理及数据扫描定义，在内存中加载旧权重并运行一张图片；随后按本人“实际运行一下看效果”的要求完成当前全部图片的复测，结果见下文。

## 源码与旧权重匹配

**这份 notebook 可以作为恢复旧分类模型的源码。** 将类别 tuple/list 按内容归一化后，42 项默认配置与旧 `best.pt` 保存配置全部一致；模型定义严格加载全部 388 项 state dict，缺失项和多余项均为 0。这证明结构、配置与权重兼容，不能证明文件未经修改、或其中保存的日志就是该权重对应的那次运行。

| 对象 | 已核实内容 |
| --- | --- |
| 旧权重 | `/data1/tsk/cyanobacteria_mae/蓝藻-分类/checkpoints_cls_convnextv2_v5/best.pt`，epoch 50 |
| Backbone | `convnextv2_base.fcmae_ft_in22k_in1k_384` |
| 预处理 | 最长边缩放到 1024，反射填充为 1024×1024，再用 ImageNet mean/std 归一化 |
| 多视图 | 1 个全局视图和 4 个角落局部视图；局部裁块 640×640，五个视图均缩放为 512×512 |
| 特征融合 | 全局特征、局部注意力加权特征、局部最大值特征拼接，3072→1024 融合 |
| 输出 | 五类依次为颗粒状、带状、片状、片状堆积、无蓝藻水华；另有独立蓝藻存在性头 |
| 训练目标 | 带类别权重和 label smoothing 的五分类 CE，加权重为 0.05 的存在性 BCE |
| 推理验证 | CPU 单张真实图片，输入 `[1,3,1024,1024]`，输出 `[1,6]`；六维概率均有限，前五维和约为 1 |

首次核验只验证了一张图片的完整 PyTorch 推理通路，当时没有形成新准确率。后续全量复测同样使用 PyTorch；ONNX 数值一致性仍未验证。[首次核验结果](s3://lifekernel/data/wiki/cyanobacteria-classification/2026-10-20/summary.json?versionId=c70c65ab-1493-43f1-ab00-23f5e1acc355)

## 三份数据记录尚未对应

notebook 自带输出记录的训练集为 3149 张、验证集为 784 张，总计 3933 张；输出停在 epoch 94 之后的一次训练进度，没有完整结束及导出记录。服务器旧权重的验证集为 846 张。当前目录则为 4161 张，使用 notebook 的原分层随机划分代码会得到 3331 张训练图和 830 张验证图。

| 类别 | notebook 日志总数 | notebook 日志验证数 | 旧权重验证数 | 当前目录总数 | 当前目录按旧算法的验证数 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 颗粒状 | 699 | 139 | 256 | 1376 | 275 |
| 带状 | 509 | 101 | 200 | 1234 | 246 |
| 片状 | 1008 | 201 | 159 | 393 | 78 |
| 片状堆积 | 697 | 139 | 18 | 92 | 18 |
| 无蓝藻水华 | 1020 | 204 | 213 | 1066 | 213 |
| 合计 | 3933 | 784 | 846 | 4161 | 830 |

因此，虽已找到源码，但尚未恢复旧 76.48% 准确率和 75.54% Macro-F1 对应的数据版本。当前 4161 与实施方案 4241 的差异也未解决。不能仅凭这些数量推断具体改标、删图过程。该代码同时支持显式 `train/val` 目录和自动随机划分，旧 checkpoint 未保存当时实际使用的逐图名单，无法仅靠默认 seed 42 还原历史集合。

本轮在内存中诊断性运行旧切分函数，当前训练／验证集共有 **76 个已知拍摄日期重叠**。该探查结果只用于解释旧划分，不作为正式新划分，也没有写回数据目录。[源码及历史输出](s3://lifekernel/data/wiki/cyanobacteria-classification/2026-10-20/train_cls_convnextv2_crop.ipynb?versionId=b59401ed-9868-431a-869e-eae2203aa4b3)

## 当前图片与可用来源信息

首次盘点读取了全部 4161 张图的文件信息、图像头及 EXIF，生成逐图清单，图像头读取错误为 0。后续全量复测完成全部图片的解码、预处理与推理，没有跳过图片，也未开启截断图片容错。

- 3140 张可从 DJI 文件名提取拍摄日期。
- 407 张重命名图片可从 EXIF `DateTimeOriginal`／`DateTimeDigitized` 恢复日期；相机为 M3TD、M30T 或 M4TD。没有把普通 EXIF 编辑时间当作拍摄时间。
- 合计 **3547 张、84 个日期**可用于日期分组；文件名日期和 EXIF 拍摄日期之间未发现冲突。
- 剩余 **614 张**均为十六进制文件名、1920×1280 分辨率，未找到可用 EXIF 拍摄日期与相机字段。仅凭命名和分辨率无法判定其原始来源。

| 类别 | 总数 | 已知拍摄日期 | 日期待查 |
| --- | ---: | ---: | ---: |
| 颗粒状 | 1376 | 1185 | 191 |
| 带状 | 1234 | 1056 | 178 |
| 片状 | 393 | 393 | 0 |
| 片状堆积 | 92 | 72 | 20 |
| 无蓝藻水华 | 1066 | 841 | 225 |
| 合计 | 4161 | 3547 | 614 |

不同类别之间存在 103 组同名文件，多为 `preview*.jpg`。同名不代表内容重复；后续清单以“类别目录／文件名”标识图片，不能只用 basename 合并。没有计算图片哈希或指纹。[逐图清单](s3://lifekernel/data/wiki/cyanobacteria-classification/2026-10-20/inventory.jsonl?versionId=8b531bb7-e2d0-4ea6-94be-420094ee9eeb)

补查范围覆盖远端 `/home/tsk/projects`、`/home/tsk/tmp`、`/data1/tsk` 的源码候选，以及本机 `projects/lab`、Documents、Downloads。相邻水葫芦项目中的两个蓝藻压缩包只读取目录，没有整包解压：`蓝藻.zip` 无当前图片 basename 命中，`无人机蓝藻图像2025.zip` 命中 16 个 DJI 文件名。命中只代表候选关系，未做图像内容比对；它们没有补齐上述 614 张图片的来源。旧分类源码最终由本人提供的 notebook 恢复。

## 2026-10-20 当前全部图片复测

汤少坤要求实际运行模型看效果后，在 R740 的 GPU 0（RTX 3090）上加载同一份 epoch 50 `best.pt`，复用 notebook 的模型定义与验证预处理，完整推理当前 4161 张图片。388 项参数再次严格加载成功；五分类取 logits 的最大值，独立存在性头以 sigmoid 概率 `0.5` 为阈值，没有应用元数据中的覆盖或人工复核规则。使用 batch 4、4 个读图进程和 FP16 autocast，推理循环含读图与预处理耗时 534.13 秒，平均 7.79 张／秒。

**按现有标签计分，五分类准确率为 78.83%（3280／4161），Macro-F1 为 78.85%；独立有无蓝藻判断准确率为 96.59%（4019／4161）。** 所有图片均成功推理，输出数值有限。上述指标是当前数据全量复测成绩；旧训练名单未知，不能作为独立测试结果，也不能把与历史 846 张验证成绩的差异解释成模型提升。[实测汇总](s3://lifekernel/data/wiki/cyanobacteria-classification/2026-10-20/full-retest/summary.json?versionId=70427bcc-7fec-447f-a64e-94b5213d8b8d)

| 数据标签 | 图片数 | 精确率 | 召回率 | F1 |
| --- | ---: | ---: | ---: | ---: |
| 颗粒状 | 1376 | 82.78% | 74.06% | 78.17% |
| 带状 | 1234 | 78.92% | 65.24% | 71.43% |
| 片状 | 393 | 49.46% | 93.64% | 64.73% |
| 片状堆积 | 92 | 84.21% | 86.96% | 85.56% |
| 无蓝藻水华 | 1066 | 94.12% | 94.56% | 94.34% |

五分类共有 881 张与现有标签不一致。最多的混淆是带状→片状 265 张、颗粒状→带状 200 张、带状→颗粒状 158 张、颗粒状→片状 98 张。预测为片状的 744 张中，只有 368 张标注为片状，表现为片状召回较高、精确率较低。独立存在性头把 30 张无蓝藻图判为有蓝藻，把 112 张有蓝藻图判为无蓝藻。

可恢复日期的 3547 张准确率为 77.87%，日期未知的 614 张为 84.36%；两组都没有独立于旧训练的保证，且类别分布不同，不用于比较来源优劣。日期未知组没有片状标签，原始汇总中的该组 Macro-F1 仍按固定五类计算，不能直接与五类齐全组比较。

已生成[混淆矩阵](s3://lifekernel/data/wiki/cyanobacteria-classification/2026-10-20/full-retest/confusion_matrix.png?versionId=725c5107-98f5-4c39-adcd-8b5df7b6d45b)与[十张原图预测对照](s3://lifekernel/data/wiki/cyanobacteria-classification/2026-10-20/full-retest/prediction_examples.png?versionId=cd6d05c0-9c75-4eb7-8b6c-017bfdb13ae7)。选图规则在推理前固定：每类取正确样本中置信度居中的一张，以及错误样本中置信度最高的一张。它们用于观察错误，不是随机抽样；置信度未经校准，数据标签未重新审定。Jarvis 看图后的判断是：部分形态边界样例值得人工复核；这不构成标签错误的确认，原标签与成绩保持原样。

远端结果目录为 `/home/tsk/projects/cyanobacteria_mae/experiments/cls-legacy-full-20261020-9jxj8ado/`。可复查材料已归档 RustFS 并回读核验：

- [逐图概率与预测](s3://lifekernel/data/wiki/cyanobacteria-classification/2026-10-20/full-retest/predictions.jsonl?versionId=bdca3ea2-bf8a-4286-8cf0-989e94502237)、[运行配置](s3://lifekernel/data/wiki/cyanobacteria-classification/2026-10-20/full-retest/manifest.json?versionId=a901dedb-8bad-4ba7-9ed2-80bed482994e)、[运行日志](s3://lifekernel/data/wiki/cyanobacteria-classification/2026-10-20/full-retest/run.log?versionId=8e936dfd-821e-4e0d-a2ad-4ffa40c6bcaa)。
- [复测脚本](s3://lifekernel/data/wiki/cyanobacteria-classification/2026-10-20/full-retest/run_evaluation.py?versionId=77e3061c-c40f-4a53-994d-1a34d6b497dd)、[图表脚本](s3://lifekernel/data/wiki/cyanobacteria-classification/2026-10-20/full-retest/render_results.py?versionId=4ea4d73b-ff5d-4118-8a87-24756563c9a4)。脚本只提取 notebook 中经过检查的必要定义，未调用训练入口。

## 下一步的具体起点

### 2026-11-09 推进计划前的数据补查

为制定分类 MAE 计划，再次只读检查 R740 的 `cls_dataset`，五类图片数量仍与上表一致。对片状堆积的 92 张逐个读取 DJI 文件名或 EXIF 原始拍摄时间，确认其中 **72 张覆盖 17 个日期，20 张日期未知**。2025-08-26 有 25 张，2025-09-04 有 9 张，2025-09-15 和 2025-10-06 各 8 张，其余 22 张分布在 13 天。这提供了按日期为专家训练、路由训练、验证与测试留出样本的基础；具体分配仍需联合其他类别统计生成。[本轮只读核查](command://ssh/hhu-lab-3090-tsk/2026-11-09-classification-mae-plan-readonly)

上述补查是11月9日制定计划前的状态。后续分类已迁入 Lightning/Hydra，3547 张来源可追溯的图片已按日期冻结划分；11月10日medium首轮四模型、路由与四份ONNX完成，结果及成本见[首轮历史](/semantic/entities/projects/cyanobacteria/history/classification-morphology-first-round.md#执行进展)。11月11日三档v2原图基础模型E0已完成，三个场景专家进入训练，最新记录时点为20:02；进度、配方及恢复入口统一见[当前推进方案](/semantic/entities/projects/cyanobacteria/history/classification-morphology-v2.md)。

614 张来源待查图、新增原图和旧权重训练名单的问题继续分别保留。新正式实验从可追溯外部预训练权重初始化，沿冻结清单执行；旧 `best.pt` 的全量复测仍按历史诊断结果引用。分类后续实验的训练与测试状态以推进方案的核验时点为准。

2026-10-20 核验时尚未建立源码版本管理，项目环境缺少 notebook 顶层导入所需的 `onnxruntime`；当时只加载必要定义，没有安装依赖。第二个单元格调用 `main()`，当时未执行该训练入口。导出用的存在性覆盖／人工复核阈值当时只在元数据中保存，本 notebook 没有实现相应后处理决策。后续正式开发按当前 Git 状态创建任务工作树，实施时重新核实导出依赖。

原 notebook、清单、结果和[核验脚本](s3://lifekernel/data/wiki/cyanobacteria-classification/2026-10-20/audit_classification.py?versionId=051464cf-c6ef-432a-80cb-00e51bfb1c3d)均保存于 RustFS；正文由本页维护。项目总进度见[蓝藻项目](/semantic/entities/projects/cyanobacteria-water-bloom-vision.md)，执行顺序见[本地待办](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/TODOS.md)。
