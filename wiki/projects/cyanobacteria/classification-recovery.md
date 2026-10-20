---
type: Research Record
title: 蓝藻分类源码恢复与数据盘点
description: 2026-10-20 找回多视图 ConvNeXtV2 实现并验证旧权重；4161 张图中 3547 张可恢复日期，614 张来源待查
status: stable
sources:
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
---

# 蓝藻分类源码恢复与数据盘点

2026-10-20，汤少坤要求把分类 MAE 六步计划记录到本地待办，并开始第一步。检查时 LifeKernel 的 `TODOS.md` 已有两条未勾选事项；新增六步后，将源码恢复与数据盘点标为进行中。随后本人提供 `train_cls_convnextv2_crop.ipynb`，询问是否为原分类训练文件。[本次会话](conversation://codex/01a1582c-94c7-7aa1-95a0-0d492832bbe3)

本轮实际连接 `hhu-lab-3090-tsk`，主机名 `R740`，项目为 `/home/tsk/projects/cyanobacteria_mae`，仍不是 Git 仓库。没有修改远端源码、原始图片或权重，没有启动训练。核验过程从 notebook 中提取已检查的模型、预处理及数据扫描定义，在内存中加载旧权重并运行一张图片。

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

本次只验证了一张图片的完整 PyTorch 推理通路，没有形成新准确率，没有验证 ONNX 数值一致性。[核验结果](s3://lifekernel/data/wiki/cyanobacteria-classification/2026-10-20/summary.json?versionId=c70c65ab-1493-43f1-ab00-23f5e1acc355)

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

因此，找到源码尚未恢复旧 76.48% 准确率和 75.54% Macro-F1 对应的数据版本。当前 4161 与实施方案 4241 的差异也未解决。不能仅凭这些数量推断具体改标、删图过程。该代码同时支持显式 `train/val` 目录和自动随机划分，旧 checkpoint 未保存当时实际使用的逐图名单，无法仅靠默认 seed 42 还原历史集合。

本轮在内存中诊断性运行旧切分函数，当前训练／验证集共有 **76 个已知拍摄日期重叠**。该探查结果只用于解释旧划分，不作为正式新划分，也没有写回数据目录。[源码及历史输出](s3://lifekernel/data/wiki/cyanobacteria-classification/2026-10-20/train_cls_convnextv2_crop.ipynb?versionId=b59401ed-9868-431a-869e-eae2203aa4b3)

## 当前图片与可用来源信息

读取了全部 4161 张图的文件信息、图像头及 EXIF，生成逐图清单。图像头读取错误为 0；本轮没有对全部图片做完整解码。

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

## 下一步的具体起点

继续使用已恢复的模型结构与预处理。当前第一步的剩余问题是 614 张图片的来源／分组口径，以及历史数据版本和逐图名单；没有证据时保留未知，不为复现旧成绩虚构划分。

Jarvis 建议第 2 步先围绕 3547 张有日期图片建立主实验划分，614 张单列待查，在来源明确前不混入声称日期独立的测试集。新正式基线应从明确的外部预训练初始化；旧分类 `best.pt` 的训练名单未恢复，不能把它在新划分上的成绩称为独立测试结果。这是建议，尚未生成划分或启动新训练。

正式编码时需先在 R740 建立源码版本管理与任务工作树。当前项目环境缺少 notebook 顶层导入所需的 `onnxruntime`；本轮核验只加载必要定义，因此没有安装依赖。第二个单元格调用 `main()`，本轮未执行该训练入口。导出用的存在性覆盖／人工复核阈值目前只在元数据中保存，本 notebook 没有实现相应后处理决策。

原 notebook、清单、结果和[核验脚本](s3://lifekernel/data/wiki/cyanobacteria-classification/2026-10-20/audit_classification.py?versionId=051464cf-c6ef-432a-80cb-00e51bfb1c3d)均保存于 RustFS；正文由本页维护。项目总进度见[蓝藻项目](../cyanobacteria-water-bloom-vision.md)，执行顺序见[本地待办](../../../TODOS.md)。
