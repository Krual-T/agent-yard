---
type: Research Project
title: person-reid 行人重识别项目
description: dcf的行人重识别项目；R740强基线套件完成2/7组，基线mAP89.13%，视觉特征蒸馏89.38%
tags: [person-reid, research, pytorch, uv, hhu-lab-3090]
status: stable
generated:
  by: agent:jarvis
  at: 2026-11-10T14:48:44+08:00
verified:
  by: agent:jarvis
  at: 2026-11-10T14:48:44+08:00
sources:
  - id: input-resolution-code-data-check-20261110
    resource: command://ssh/hhu-lab-3090-tsk/2026-11-10-reid-resolution-and-image-headers
    author: agent:jarvis
    title: 核对ReIDMamba固定输入断言、位置编码与配置，并读取Market-1501全部12936张训练图的JPEG尺寸
  - id: reidmamba-resolution-paper
    resource: https://arxiv.org/html/2511.07948v1
    title: ReIDMamba论文Table I及IV-A/B的256×128与384×128配置和结果
  - id: clip-resolution-official
    resource: https://github.com/openai/CLIP/issues/69
    title: CLIP官方维护者说明使用二维位置编码插值适配更大输入
  - id: distillation-mechanism-code-check-20261110
    resource: command://ssh/hhu-lab-3090-tsk/2026-11-10-clip-mamba-input-and-supervision
    author: agent:jarvis
    title: 实读strong_baseline.py、models/losses.py、models/networks.py、data/reid.py与原生模型和损失，核对分辨率、投影及梯度路径
  - id: teacher-strength-paper-check-20261110
    resource: https://arxiv.org/html/2211.13977v3
    author: agent:jarvis
    title: 2026-11-10实读CLIP-ReID原论文Table 2，核对教师复现与强学生的相对优势
  - id: training-progress-20261110
    resource: command://ssh/hhu-lab-3090-tsk/2026-11-10T10:08-reid-training-progress
    author: agent:jarvis
    title: 实读两轮suite与comparison、强基线progress与results、运行进程和GPU状态
  - id: project-purpose-confirmation-20261110
    resource: conversation://codex/01a1bbc8-287a-7193-b635-68be1353986c
    author: human:tang-shaokun
    title: 本人说明ReID是dcf的项目，帮助她快速启动并会持续跟进整个过程
  - id: owner-request
    resource: conversation://codex/01a1ba12-3066-7a40-8224-b6e23e0e6c0e
    author: human:tang-shaokun
  - id: initialization-verification
    resource: command://ssh/hhu-lab-3090-tsk/2026-11-08-person-reid-init
    author: agent:jarvis
  - id: distillation-request
    resource: conversation://codex/01a1ba67-426c-7a50-be1f-c39a3a1237a2
    author: human:tang-shaokun
  - id: training-verification
    resource: command://ssh/hhu-lab-3090-tsk/2026-11-08-clip-mamba-distillation
    author: agent:jarvis
  - id: first-formal-results
    resource: command://ssh/hhu-lab-3090-tsk/2026-11-08T20:42-clip-mamba-status
    author: agent:jarvis
  - id: distillation-results
    resource: command://ssh/hhu-lab-3090-tsk/2026-11-08T23:08-clip-mamba-status
    author: agent:jarvis
  - id: completed-suite-results
    resource: command://ssh/hhu-lab-3090-tsk/2026-11-09T07:47-clip-mamba-completed
    author: agent:jarvis
  - id: baseline-and-scan-audit
    resource: command://ssh/hhu-lab-3090-tsk/2026-11-09-baseline-and-scan-audit
    author: agent:jarvis
  - id: official-reproduction-request
    resource: conversation://codex/01a1ba67-426c-7a50-be1f-c39a3a1237a2
    author: human:tang-shaokun
  - id: official-suite-launch
    resource: command://ssh/hhu-lab-3090-tsk/2026-11-09T11:59-clip-reid-official-suite
    author: agent:jarvis
  - id: clip-reid-official
    resource: https://github.com/Syliz517/CLIP-ReID/tree/eb1898b72c882875f478bebfc6d41644eece0a5d
  - id: clip-official
    resource: https://github.com/openai/CLIP
  - id: reidmamba-official
    resource: https://github.com/GuHY777/ReIDMamba
  - id: siglip-official
    resource: https://huggingface.co/google/siglip-base-patch16-224
---

# person-reid 行人重识别项目

## 项目归属与协助目标

2026-11-10，汤少坤在回看11月8日经历时明确：“帮 dcf 快速启动 这个是她的项目”，随后补充“我会持续跟进整个过程”。ReID是[dcf（邓采方）](/semantic/entities/people/deng-caifang.md)的项目；汤少坤希望帮助她快速起步，并计划持续跟进项目全过程。双方的具体分工尚未说明。[本人补充](conversation://codex/01a1bbc8-287a-7193-b635-68be1353986c)

## 160 轮全局强基线与蒸馏：2026-11-10 核查

**截至 2026-11-10 10:08（北京时间），官方 CLIP-ReID 对照套件已全部完成；新的 ReIDMamba 全局强基线套件在 R740 GPU1 运行，已完成 2/7 组。** 当前为纯视觉教师的关系蒸馏，完成 100/160 轮，正在进行第 100 轮的定期评测。日志持续更新，20300 个训练批次已完成 20298 次实际参数更新；未见训练中断、NaN 或显存不足错误。

本轮直接复用固定上游 `GuHY777/ReIDMamba@ef1e900` 的全局模型和训练循环：Mamba-Reg Small/16、12 registers、`r=4`、单分支、1152 维特征，启用相机 SIE；SGD、LR=0.008、160 轮、5 轮 warmup、FP16、seed=777。采用 Market-1501 完整训练集与固定最后一轮权重，测试翻转为主报告，另保存无翻转成绩；不使用重排序。MGFE 多分支与 RATR 留作后续。复现的配置差异和验证记录以远端 `docs/reidmamba-strong-baseline.md` 为准。

| 已完成条件 | 轮数 | 测试 mAP（翻转） | Rank-1（翻转） | mAP（无翻转） | 实际参数更新 | 总耗时 |
| --- | --- | --- | --- | --- | --- | --- |
| 无蒸馏强基线 | 160 | 89.13% | 95.49% | 88.69% | 32473 | 4 小时 04 分 |
| 纯视觉 CLIP 教师＋特征蒸馏 | 160 | 89.38% | 95.87% | 88.93% | 32474 | 4 小时 41 分 |

在本轮单种子和相同学生预算下，已完成的特征蒸馏较强基线增加 0.25 个百分点 mAP、0.39 个百分点 Rank-1，后续仍需用多种子检查稳定性。当前关系蒸馏最后一次写入的评测为第 80 轮，mAP 88.02%（翻转），最终报告固定使用第 160 轮。剩余队列为纯视觉教师组合蒸馏，以及完整 CLIP-ReID 教师的特征、关系、组合三组。按核查时近 10 轮约 80.5 秒/轮及已完成蒸馏组耗时估算，当前组约 1.5–2 小时后完成，全部套件约在 11 月 11 日凌晨至早晨收尾；时间随 GPU 负载变化。

正式目录为 `/home/tsk/projects/person-reid/logs/reidmamba-strong-20261109-seed777/`，2026-11-09 22:49 启动；源码提交 `f2e4d5b1cc7b3059c183632e9c376a79f6510fef`，工作树 `/home/tsk/projects/worktrees/person-reid/reidmamba-strong-baseline`。入口为 `scripts/run_strong_baseline_suite.py`，使用 `logs/strong-baseline-gpu1.lock`。两类教师均复用已完成的官方套件导出；学生初始化一致。状态读取 `suite.json`、各条件 `progress.json`、`results.json`，完成结果汇总为 `comparison.json/csv`。这些路径以远端实时记录为准。[本次核查](command://ssh/hhu-lab-3090-tsk/2026-11-10T10:08-reid-training-progress)

### 蒸馏的输入与监督（2026-11-10 代码核对）

当前 160 轮套件中，CLIP-ReID 与 Mamba 的输入均为 **256×128**，共享同一次裁剪、翻转和随机擦除后的像素，分别采用教师 mean/std=0.5 与学生 ImageNet 归一化。CLIP-ReID 加载原始 CLIP 权重时，将 14×14 网格的位置编码插值到 16×8，并已按 256×128 完成 ReID 适配。首轮 2026-11-08 的 CLIP 为 224×224、Mamba 为 256×128；首轮先生成共同裁剪和翻转视图，再按教师尺寸缩放。两轮均在整图特征层蒸馏。

当前学生输出 1152 维特征 `s`，教师输出 1280 维特征 `t`。特征蒸馏增加可训练、无偏置的线性投影 `P:1152→1280`，损失为批内平均 `1−cos(P(s),t)`。误差沿投影回传至学生；投影与学生一起更新。教师保持 `eval`、`requires_grad=False`，前向在 `no_grad` 中执行。

关系蒸馏直接使用学生原始特征与教师特征，分别归一化并计算各自的 batch 内余弦相似度矩阵。batch=64 时，两侧均得到 64×64 矩阵，特征维数可以不同；去除自身比较项后，每行对其他 63 张图的相似度除以 temperature=0.1，经 softmax 得到分布，以教师分布监督学生，采用 KL 损失并乘 temperature²。

每组学生始终接受真实身份标签的 CE（label smoothing=0.1）与 triplet（margin=1.2）监督。特征组额外加入特征损失，关系组额外加入关系损失，组合组加入两项；当前两项蒸馏系数均为 1。mAP 用于检索评测。推理仅执行学生并输出归一化特征，教师、辅助投影与训练身份分类头均退出推理路径。

依据为远端工作树 `reidmamba-strong-baseline` 的 `src/person_reid/strong_baseline.py:113`（模型与梯度路径）、`:173`（损失组合）、`src/person_reid/models/losses.py:19`（两种蒸馏目标）、`src/person_reid/models/networks.py:26`（教师特征与位置编码适配）及 `src/person_reid/data/reid.py:140`（首轮共享视图）。[本次代码核对](command://ssh/hhu-lab-3090-tsk/2026-11-10-clip-mamba-input-and-supervision)

### 输入尺寸的选择与限制（2026-11-10 核对）

Mamba 序列模块支持不同序列长度；当前 ReIDMamba 在构造时按 `img_size` 确定 patch 网格、绝对位置编码和 register 插入索引，`model/transreid.py:172` 的 `PatchEmbed_overlap.forward` 还会断言输入高宽与配置完全一致。换分辨率需要同步适配这些结构并训练、评测；CLIP 的 ViT 视觉编码器也可通过二维位置编码插值适配其他高宽，[官方维护者已说明该方法](https://github.com/openai/CLIP/issues/69)。

本地 Market-1501 原始训练目录的全部 12936 张 JPEG 均为宽 64、高 128，已通过图片头逐张核对。当前 256×128 输入保持原图 2:1 的高宽比，并在两轴各放大 2 倍。高分辨率能改变 patch 划分粒度，其收益受原始图像信息与计算预算约束。[尺寸核查](command://ssh/hhu-lab-3090-tsk/2026-11-10-reid-resolution-and-image-headers)

[ReIDMamba 原论文](https://arxiv.org/html/2511.07948v1#S4.SS2)与[官方示例](https://github.com/GuHY777/ReIDMamba/blob/ef1e900363ac617c6afb3bac047ffc5ee84e962b/readme.md#examples)均包含 256×128 和 384×128。Table I 中完整模型、常规 stride 设置的 Market-1501 mAP 分别为 89.1% 和 89.6%；与本项目单分支强基线保留模型差异。当前选择前者作为基础对照；384×128 是后续候选，尚未追加运行。patch=16、stride=16 时，两种输入分别产生 128 与 192 个图像 patch，计算时另有 register token。

### 教师强度判断（2026-11-10）

统一采用无测试翻转的结果比较，纯视觉 CLIP 教师较新 Mamba 强基线低 2.23 个百分点 mAP，完整 CLIP-ReID 教师高 0.98 个百分点。两类教师的 mAP 已接近[原论文 Table 2](https://arxiv.org/html/2211.13977v3#S4.T2)对应的 86.4%／89.6%；论文的 SIE＋OLP 增强项为 90.5%，属于额外设置。

Jarvis 当前判断：教师相对强学生的精度优势偏小，值得优先补一个更强教师对照，并检查教师正确而学生错排的样本能否通过现有目标传递。既定六组蒸馏形成基础对照后，再决定新增目标；更强教师与筛选可靠监督属于候选建议，尚未追加执行。蒸馏还受师生容量与匹配程度影响，相关一般性实验见 [On the Efficacy of Knowledge Distillation](https://arxiv.org/abs/1910.01348)，具体 ReID 效果由本项目受控实验验证。

## 初始化

2026-11-08，汤少坤要求新建 `person-reid`，采用此前讨论的科研项目目录模板，并明确要求使用 **uv 管理环境**。已在实验室 3090 服务器初始化并交付。

## 研究方向与 ideas

[研究 ideas：CLIP／SigLIP 教师指导 Mamba 学生](/semantic/entities/projects/person-reid/ideas.md)保存本人当前设想、相关论文方法、与已有工作的重合点及首轮实验建议；`persona-reid` 作为该主题的检索别名。工程状态继续在本页维护。

## 开发入口

- 主机：`hhu-lab-3090-tsk`／R740。
- 主仓库：`/home/tsk/projects/person-reid`，本地最终分支 `main`，当前无 Git remote。
- 初始化提交：`400e79d1ce1288a7d137d0817d2693388416966f`，已合入 `main`。
- 训练与蒸馏实现：`7457da27a47651112da63f45804a96cb821c9d78`，2026-11-08 已合入 `main`。
- 开发约定保存在远端项目 `AGENTS.md`；使用独立主题分支与 `/home/tsk/projects/worktrees/person-reid/<task>/` 工作树。

目录参考 Cookiecutter Data Science、Lightning-Hydra-Template 的配置分组，以及 Lightning 官方 Style Guide。此前讨论与模板维护状态见[蓝藻工程审查及科研模板记录](/semantic/entities/projects/cyanobacteria/engineering.md#lightninghydra-模板实施2026-11-06)。

## 当前工程

`src/person_reid/` 下分为 `data/`、`models/`、`training/`、`metrics/`。已实现身份互斥验证划分、P×K 采样、师生共享几何增强、ReID 网络、监督及蒸馏损失、Lightning 训练／续训、最佳权重评测和 CUDA 推理计时。`configs/` 管理模型、数据、优化器及实验组合，`scripts/run_distillation_suite.py` 串行运行消融套件。方法与使用说明保存在远端 `docs/clip-mamba.md`。

依赖和版本由 `pyproject.toml`、`uv.lock` 管理，项目环境为 `.venv`。已安装 Python 3.10.19、PyTorch 2.5.1+cu121、TorchVision 0.20.1+cu121、Lightning 2.5.6、Hydra 1.3.8；新增 timm 1.0.15、Transformers 4.51.3。causal-conv1d 1.4.0、mamba-ssm 2.2.2 已用 CUDA 12.1 从官方固定 Git 版本编译并实测。通用包使用阿里云 PyPI 镜像，PyTorch 使用官方 CUDA 源。

```bash
ssh hhu-lab-3090-tsk
cd /home/tsk/projects/person-reid
uv sync --locked
uv run --locked person-reid-inspect --cfg job --resolve
uv run --locked person-reid-inspect experiment=msmt17_v1
```

服务器非交互 shell 找不到 `uv` 时，使用 `/home/tsk/.local/bin/uv`。数据链接通过 `uv run --locked python scripts/link_data.py` 建立。

`data/market1501`、`data/dukemtmc`、`data/msmt17_v1` 链接到既有原始数据。下载源、实际存储位置和图片数量统一见[3090 数据记录](/semantic/entities/infrastructure/devices-and-access.md#3090-上的-reid-项目与数据)。MSMT17 当前仍为 V1。

## 首轮采用的官方资源与模型（2026-11-08）

汤少坤明确授权自行查找需要的官方代码及权重，优先使用已有 CLIP 官方权重。资源已下载到服务器 `~/.cache/person-reid/`，由 `scripts/bootstrap_resources.py` 准备，训练时从本地读取。

下表记录首轮配置；当前 160 轮套件的输入和特征维数见上方[蒸馏的输入与监督](#蒸馏的输入与监督2026-11-10-代码核对)。

| 用途 | 已采用资源 | 实际适配 |
| --- | --- | --- |
| CLIP 教师 | [OpenAI CLIP](https://github.com/openai/CLIP) ViT-B/16 官方代码及权重；源码固定 `d05afc4` | 224×224，512 维视觉输出；BNNeck、ID CE 与 triplet 微调 |
| Mamba 学生 | [ReIDMamba](https://github.com/GuHY777/ReIDMamba) 官方仓库中的 Mamba-Reg Small，源码固定 `ef1e900`；[Mamba-Reg 官方 ImageNet 权重](https://huggingface.co/Wangf3014/Mamba-Reg)固定模型库 `d3c7880` | 256×128，24 层、384 hidden、12 registers，输出 2304 维；位置编码插值，使用全局输出 |
| SigLIP 教师 | [Google siglip-base-patch16-224](https://huggingface.co/google/siglip-base-patch16-224)，固定模型库 `7fd15f0` | 224×224，768 维视觉输出；与 CLIP 采用相同 ReID 适配目标与预算 |

上述权重位于 `weights/ViT-B-16.pt`、`weights/mambar_small_patch16_224.pth` 和 `weights/siglip-base-patch16-224/`；官方源码位于 `sources/`。完整版本及下载地址在源码脚本和缓存 `resources.json` 中。模型、数据、checkpoint 和日志均不进入 Git。

首轮教师采用 CLIP 视觉编码器的监督适配；2026-11-09 已完成下方的官方纯视觉与完整两阶段 CLIP-ReID 对照。首轮及官方教师的 60 轮学生套件使用 Mamba-Reg 全局 ReID 基线；当前 160 轮全局强基线已启用相机 SIE，ReIDMamba 的 MGFE 与 RATR 留作后续扩展。记录和比较时沿用这些实际方法名。

### Mamba 实际扫描顺序（2026-11-09 核对）

对首轮及 60 轮学生套件采用的 `build_encoder` 做 CPU 构造核验，并对照固定官方源码：输入 256×128，经 16×16、stride=16 的 patch embedding 得到 **16 行×8 列，共 128 个 patch**。卷积输出通过 `flatten(2).transpose(1,2)` 按行展开，每行从左到右，行序从上到下：

```text
  0 →   1 → … →   7
  8 →   9 → … →  15
            …
120 → 121 → … → 127
```

12 个可学习 register／class token 插入同一序列：前 108 个 patch 每 9 个插入一个 register，末尾保留 patch 108–127。总长度 **140**，register 的零起始位置为 `9,19,…,119`。例如 `P0…P8,R0,P9…P17,R1,…,P99…P107,R11,P108…P127`；register 位置由等间隔插入规则决定，未按人体部位命名。

**24 层均设置 `biscan=True`、`use_fast_path=True`。** 每层对该序列执行正向 SSM，并对整条反转序列执行另一组参数的反向 SSM；将反向输出翻回原序、与正向输出取平均，再做输出投影。24 层沿用相同空间排列。当前 `get_cls_idx` 使用默认 `cross=False`，纵向扫描分支未启用。12 个 register 各降至 192 维后拼接，最终输出 2304 维。

代码依据为缓存源码 `ef1e900` 的 [token 插入、patch 展平与层构造](https://github.com/GuHY777/ReIDMamba/blob/ef1e900363ac617c6afb3bac047ffc5ee84e962b/model/mambar/__init__.py)和[双向计算](https://github.com/GuHY777/ReIDMamba/blob/ef1e900363ac617c6afb3bac047ffc5ee84e962b/model/mambar/mambar_ssm.py)。复现位置为远端 `src/person_reid/models/networks.py:26`，官方缓存分别在 `~/.cache/person-reid/sources/ReIDMamba/model/mambar/__init__.py:35,76,199,390` 与 `mambar_ssm.py:185`。论文成绩及后续扫描消融的判断见 [ideas 的基线审查](/semantic/entities/projects/person-reid/ideas.md#基线差距审查2026-11-09)。

## 官方 CLIP-ReID 复现与双教师蒸馏：2026-11-09

汤少坤要求完全参照 CLIP-ReID 的纯视觉训练条件和完整两阶段方法重跑，明确采用完整训练集、不再留出验证身份，并追加两类教师各自指导 Mamba 蒸馏。当前沿用 Market-1501：751 个训练身份、12936 张图片，官方测试 3368 query／15913 gallery；按固定最后一轮权重评测，测试成绩不参与选模或选择蒸馏目标。

| 条件 | 已落实的执行方案 |
| --- | --- |
| 官方纯视觉教师 | ViT-B/16，从 OpenAI 原始权重开始；Adam、LR=5e-6、60 轮；10 轮 warmup，30／50 轮衰减 |
| 完整 CLIP-ReID 教师 | 独立从 OpenAI 原始权重开始；提示学习 Adam、LR=3.5e-4、120 轮，5 轮 warmup＋cosine；随后视觉适配 Adam、LR=5e-6、60 轮 |
| 共同 Mamba 无蒸馏基线 | 当前 Mamba-Reg 全局骨干；完整训练集、60 轮、AdamW、backbone LR=1e-4／head LR=1e-3 |
| 两种教师分别蒸馏 | 每种教师均保留特征、关系、组合三组；同一学生初始化、数据及预算；推理只保留学生 |

两类教师直接执行固定官方源码 `eb1898b` 的 `train.py`／`train_clipreid.py`。原始 YAML 的训练参数保持原值，填入本地数据和输出位置；运行副本移除一条未使用的 `turtle.pd` 导入以适配无图形 uv Python，缓存源码保持干净。采用官方 256×128、mean/std=0.5、P16/K4、随机擦除、多路分类／triplet 监督、FP16 AMP，以及 768＋512=1280 维检索输出。完整方法对应默认两阶段、stride=16、无 SIE 的论文项。

教师使用官方默认 seed=1234；七组学生沿用 seed=42、BF16 和已有 60 轮训练设置，固定为全部训练身份与最后一轮评测。本轮学生配置用于比较两种教师，后续 Mamba 官方 160 轮 strong baseline 对照另行记录。适配后的官方视觉教师通过冻结的 1280 维输出指导学生；导出前核对其特征与官方模型输出完全一致。

工程入口为远端 `docs/clip-reid-official.md`、`src/person_reid/official_clip_reid.py`、`scripts/run_clip_reid_suite.py`。代码提交 `36e9e41382231fc97e3bc7e6d5203628a1aa63e0` 已合入远端本地 `main`。

**正式套件于 2026-11-09 11:59:32（北京时间）启动，22:27:48 全部完成，共 9 个条件／10 个训练阶段，总历时约 10 小时 28 分。** 正式目录为 `/home/tsk/projects/person-reid/logs/clip-reid-official-20261109-seed1234/`；启动进程 PID=960826，命令、时间和源码版本保存在 `launch.json`。2026-11-10 10:08 实读 `suite.json` 为 `completed`，当前条件为空，`comparison.json` 包含全部 9 条结果。

本轮训练使用 `/home/tsk/projects/worktrees/person-reid/clip-reid-official` 工作树及其独立环境，分支 `user/tangshaokun/clip-reid-official`，运行于 GPU0，使用既有 `logs/clip-mamba-gpu0.lock` 锁。

### 官方教师及 60 轮学生完整结果（2026-11-10 核对）

以下均采用 Market-1501 完整训练集、固定最后一轮权重，官方测试为 3368 个有效 query；本轮评测无翻转、无重排序。与上方 160 轮强基线比较时，保留学生特征头、相机编码、优化器和训练预算的差异。

| 条件 | 测试 mAP | 测试 Rank-1 |
| --- | --- | --- |
| 官方纯视觉 CLIP 教师 | 86.46% | 93.02% |
| 完整两阶段 CLIP-ReID 教师 | 89.67% | 95.07% |
| Mamba-Reg 无蒸馏基线 | 79.65% | 92.19% |
| 纯视觉教师＋特征蒸馏 | 80.41% | 92.25% |
| 纯视觉教师＋关系蒸馏 | 80.27% | 92.40% |
| 纯视觉教师＋组合蒸馏 | 80.58% | 91.86% |
| 完整教师＋特征蒸馏 | 82.28% | 93.05% |
| 完整教师＋关系蒸馏 | 80.31% | 92.49% |
| 完整教师＋组合蒸馏 | 82.51% | 92.84% |

本轮完整教师的组合蒸馏较学生基线增加 2.86 个百分点 mAP，特征蒸馏增加 2.63 个百分点。后续蒸馏效果以上方新强基线套件为主要对照。[实时结果核查](command://ssh/hhu-lab-3090-tsk/2026-11-10T10:08-reid-training-progress)

验证已通过：Ruff、6 项测试，以及 `logs/official-clip-suite-validation-v2-20261109/` 的全部 9 个条件。两类教师均产生实际 Adam 更新，完整教师的提示与视觉阶段分别确认更新；导出特征与官方模型逐值一致。七组学生均使用完整训练清单、完成 4 次参数更新并成功加载最后权重评测。另在 `logs/official-full-data-resume-validation-20261109/` 验证无验证集模式的跨轮恢复，累计 8 次更新、2 段运行记录。短训成绩不作研究结果。

官方模型、配置、源版本、实际更新数、数据清单、最后权重和评测结果分别保存，汇总由 `suite.json` 与 `comparison.json/csv` 管理。原生官方教师权重不含优化器／scaler 状态，中断后需新目录从初始化重跑；学生使用 `last.ckpt` 在 epoch 边界恢复，`--resume-suite` 可跳过已完成条件。正式状态以目录中的实时记录为准。

## 首轮正式实验：2026-11-08

**2026-11-08 18:52（上海时间），已在 R740 的物理 GPU 0（RTX 3090）启动正式套件。** 启动源码为 `7457da2`，运行目录为 `/home/tsk/projects/person-reid/logs/clip-mamba-20261108-seed42/`。启动时源码工作区干净；作业从主仓库环境运行，使用独立会话和 GPU 0 文件锁，可在 SSH 断开后继续。套件 PID、启动命令和各阶段状态以 `launch.json`、`suite.json` 为准。

执行顺序为 CLIP 教师适配 → Mamba 无蒸馏基线 → 特征蒸馏 → 关系蒸馏 → 两者组合 → SigLIP 教师适配 → SigLIP 所选蒸馏。**7 个阶段已于 2026-11-09 02:22 全部完成**，总历时约 7 小时 29 分钟；07:47 查询时，套件与全部阶段均为 completed，进程正常退出，汇总包含 7 条结果。CLIP 组合蒸馏的验证 mAP 在三种目标中最高，因此 SigLIP 沿用组合目标。

- Market-1501，从 751 个训练身份中固定留出 75 个具备跨相机样本的验证身份；实际用于优化的是 676 个身份、11582 张图片，教师和学生使用同一划分。`split_seed=2026`、训练 `seed=42`。
- P=16、K=4、batch=64，BF16；教师 30 epochs，所有学生 60 epochs，AdamW、5 epoch warmup 与 cosine。单种子固定预算用于首轮筛选。
- 基础损失为 ID CE（label smoothing 0.1）＋batch-hard triplet（margin 0.3）。特征蒸馏用投影后的归一化余弦损失；关系蒸馏用排除对角项的 batch 内相似度分布 KL，temperature=0.1，并乘 temperature²。两类权重分别固定为 1，按条件开关，尚未调参。
- 四组学生使用相同骨干初始化、采样、增强及训练预算；冻结教师只在训练时提供监督。推理保留学生原始嵌入，辅助投影头退出推理路径。
- 按验证 mAP 选最佳 checkpoint，并从 CLIP 三种蒸馏中选择 SigLIP 沿用的目标。官方测试 query/gallery 用于固定评测；余弦距离、同 ID 同相机过滤，默认无翻转、无重排序，报告 mAP、Rank-1/5/10。

这轮只使用留出验证身份后的训练子集；后续固定方法再做全训练集重训、多种子和 MSMT17 V1 扩展。本轮全部条件已有结果，MSMT17 实验尚未启动。

### 首轮完整结果（2026-11-09 核对）

以下均为当前留出验证身份协议下、按验证 mAP 选出的最佳 checkpoint，在 Market-1501 官方测试 query/gallery 上的结果，3368 个有效 query；数值来自各条件 `results.json`。

| 条件 | 已完成 epochs／实际参数更新 | 最佳验证 mAP | 测试 mAP | 测试 Rank-1 | 运行总耗时 |
| --- | --- | --- | --- | --- | --- |
| CLIP ViT-B/16 ReID 教师 | 30／5400 | 95.03% | 84.90% | 93.82% | 29.1 分钟 |
| Mamba-Reg 无蒸馏基线 | 60／10800 | 93.11% | 78.05% | 91.48% | 60.8 分钟 |
| Mamba-Reg＋CLIP 特征蒸馏 | 60／10800 | 93.87% | 80.84% | 92.67% | 78.6 分钟 |
| Mamba-Reg＋CLIP 关系蒸馏 | 60／10800 | 92.87% | 78.22% | 92.01% | 80.8 分钟 |
| Mamba-Reg＋CLIP 组合蒸馏 | 60／10800 | 94.75% | 81.24% | 92.70% | 87.4 分钟 |
| SigLIP ReID 教师 | 30／5400 | 96.87% | 85.02% | 93.74% | 30.9 分钟 |
| Mamba-Reg＋SigLIP 组合蒸馏 | 60／10800 | 93.91% | 81.11% | 92.81% | 80.4 分钟 |

在当前单种子、相同学生预算下，CLIP 特征蒸馏较基线的测试 mAP 提升 2.79 个百分点，关系蒸馏提升 0.17 个百分点；组合提升 3.19 个百分点，较单独特征蒸馏再增加 0.40 个百分点。SigLIP 组合较基线提升 3.06 个百分点，与 CLIP 组合相差 0.13 个百分点 mAP；Rank-1 略高。当前优先保留 CLIP 组合为后续候选，以多种子检查特征蒸馏及组合的增益稳定性，再扩展 MSMT17。教师自身与学生收益的排序继续作为研究观察点。

独立嵌入提取计时为 BF16、同张 3090：CLIP batch=1 约 8.99 ms、batch=32 约 1089 图/秒；不同 Mamba checkpoint 的 batch=1 约 34.0–39.8 ms、batch=32 约 805–863 图/秒，CLIP 组合对应约 34.07 ms／845 图/秒。两类模型分别使用前述实际输入尺寸和输出维度。当前 Mamba 实现的推理耗时较高，后续需要固定工作负载重复计时，并分析实际算子实现与执行方式；记录中保留成本与精度结果。

```bash
ssh hhu-lab-3090-tsk
cd /home/tsk/projects/person-reid
cat logs/clip-mamba-20261108-seed42/suite.json
tail -n 20 logs/clip-mamba-20261108-seed42/clip-teacher.console.log
```

每个阶段保存实际配置、源码与依赖版本、完整数据清单、CSV/TensorBoard、best/last checkpoint、状态及 `results.json`。汇总入口为套件目录中的 `comparison.csv` 和 `comparison.json`；GPU 计时记录 batch=1 延迟、batch=32 吞吐，仅覆盖学生嵌入提取，不含图片解码、传输与图库排序。

作业退出后，在相同源码及实验计划下可用以下命令接续；已完成阶段会跳过，未完成阶段从 `last.ckpt` 恢复。新实验从权重初始化使用独立的 `init_checkpoint`，每次新运行采用新目录。

```bash
flock -n logs/clip-mamba-gpu0.lock uv run --locked python scripts/run_distillation_suite.py \
  --root /home/tsk/projects/person-reid/logs/clip-mamba-20261108-seed42 --resume-suite
```

## 已完成的工程验证

Ruff 和 5 项数据划分、PK 采样、检索过滤、蒸馏梯度检查通过。7 阶段 GPU 短训全部完成，每个条件均完成 4 次真实参数更新；产物在 `logs/suite-validation-20261108/`。这些分数用于检查执行链路。

BF16 教师续训已从 8 次更新接到 16 次；不兼容配置会在写入原记录前拒绝。最佳 checkpoint 加载、评测生命周期及 GPU 推理计时已实测，最终联通验证产物在 `logs/gpu-validation-20261108/final-evaluation-smoke/`，其中评测复用验证图像，清单已注明 smoke 范围。恢复支持 epoch 边界，历史日志按 segment 续写。

初次 FP16 短训因 GradScaler 溢出跳过前 4 次更新，随后改用 BF16，并加入实际 optimizer step 计数及零更新报错。正式实验沿用已经验证的 BF16 配置。
