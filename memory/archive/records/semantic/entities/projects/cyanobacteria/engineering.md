---
type: Code Review
title: 蓝藻 PyTorch 工程性审查与模板迁移（2026-11-06）
description: 主分割与V1三专家及pooled已迁入Lightning/Hydra并完成恢复和日志回归；历史路由与分类独立训练尚未迁移
status: stable
tags: [cyanobacteria, pytorch, lightning, hydra, engineering, code-review]
generated:
  by: agent:jarvis
  at: "2026-12-15T20:27:20+08:00"
sources:
  - id: review-request
    resource: conversation://codex/01a1ae7d-96ed-7e62-84b2-5cf3cfd1c87c
    author: human:tang-shaokun
  - id: remote-source-review
    resource: command://ssh/hhu-lab-3090-tsk/2026-11-06-pytorch-engineering-review
    author: lifekernel-agent
  - id: lightning-hydra-refactor
    resource: command://ssh/hhu-lab-3090-tsk/2026-11-06-lightning-hydra-refactor
    author: lifekernel-agent
  - id: review-migration-goal
    resource: conversation://codex/01a1b17b-8d7a-7f33-81dd-50e15f4f0ec6
    author: human:tang-shaokun
  - id: adopted-template-source
    resource: https://github.com/ashleve/lightning-hydra-template/tree/bddbc24b82ab6ccfa6243e815a49dc5bfe8d4144
  - id: template-maintenance-check
    resource: https://github.com/ashleve/lightning-hydra-template/commits/main/
  - id: template-main-api
    resource: https://api.github.com/repos/ashleve/lightning-hydra-template/commits?sha=main&per_page=1
  - id: classification-notebook
    resource: s3://lifekernel/data/wiki/cyanobacteria-classification/2026-10-20/train_cls_convnextv2_crop.ipynb?versionId=b59401ed-9868-431a-869e-eae2203aa4b3
    author: user-provided-file
  - id: pytorch-patterns
    resource: https://github.com/affaan-m/ECC/blob/b38be6a7f6350964d59328b52f0624e1d1d552d1/skills/pytorch-patterns/SKILL.md
  - id: pytorch-reproducibility
    resource: https://docs.pytorch.org/docs/2.15/notes/randomness.html
  - id: pytorch-checkpoints
    resource: https://docs.pytorch.org/tutorials/beginner/saving_loading_models.html
  - id: directory-reference
    resource: https://cookiecutter-data-science.drivendata.org/
  - id: lightning-hydra-template
    resource: https://github.com/ashleve/lightning-hydra-template
  - id: template-resume-tests
    resource: https://github.com/ashleve/lightning-hydra-template/blob/main/tests/test_train.py
  - id: hydra-run-output
    resource: https://hydra.cc/docs/tutorials/basic/running_your_app/working_directory/
  - id: pytorch-amp-resume
    resource: https://docs.pytorch.org/tutorials/recipes/recipes/amp_recipe.html#saving-resuming
---

# 蓝藻 PyTorch 工程性审查与模板迁移

2026-11-06，先按本人要求使用已安装的 `pytorch-patterns` 实读蓝藻代码，完成只读审查和隔离验证；随后本人明确采用 Lightning-Hydra-Template 并要求重构。**现已完成主分割、V1 三专家与独立 pooled 的训练及评测/导出迁移，提交已合入 R740 本地 `main`。** 具体交付见本页末尾的[模板实施记录](#lightninghydra-模板实施2026-11-06)。

下文初审、目录建议和参考比较保留为迁移前依据，源码行号指初审版本；当前落实情况以实施记录为准。数据、历史权重和结果未改写，本次未启动正式长训练。

`pytorch-patterns` 涵盖模型、训练循环、数据加载、随机种子、checkpoint 和性能示例，**没有规定深度学习项目的目录结构**，也没有完整的实验记录规范。下文目录方案结合现有代码职责提出，参考 [Cookiecutter Data Science 的组织方式](https://cookiecutter-data-science.drivendata.org/#directory-structure)。

## 范围与代码定位

实际主机为 `hhu-lab-3090-tsk`／`R740`，项目根为 `/home/tsk/projects/cyanobacteria_mae`。初审核验时尚不是 Git 仓库；后续迁移先保存源码基线 `3068fdbd`，再创建任务工作树开发。项目使用 `pyproject.toml` 与 `uv.lock`，运行环境实测为 PyTorch `2.5.1+cu121`。

| 简称 | 本次读取对象 |
| --- | --- |
| 主训练器 | `/home/tsk/projects/cyanobacteria_mae/src/cyanobacteria_mae/train_segmentation.py`，1460 行 |
| 场景训练入口 | `/home/tsk/projects/cyanobacteria_mae/experiments/mechanism-scenes-code-20261004/train_epoch_scenes.py`、`train_matched_scenes.py`、`run_mechanism_training.sh` |
| 路由训练 | `/home/tsk/projects/cyanobacteria_mae/experiments/router-cost-curriculum-code-20261007/` 下的 `train_split_router.py`、`train_adapted_router.py`、`train_rgb_router.py`、`train_curriculum_router.py` 和启动脚本；重点核读训练、选模、日志与保存路径 |
| 分割评测 | `/home/tsk/projects/cyanobacteria_mae/scripts/evaluate_segmentation.py` 的数据身份、运行状态校验与指标输出 |
| 分类训练 | 固定 S3 版本的 `train_cls_convnextv2_crop.ipynb`，代码单元格 0 共 1093 行；本页分类行号均相对该单元格 |

目录结构调查还覆盖 `src/`、`scripts/`、`experiments/`、`notebooks/`、`tools/`、`worktrees/`。本轮训练审查未逐文件覆盖标注工具、全部历史路由变体，也未重新验证模型效果或真实数据泛化成绩。

## 需要修正的问题

### F1 · P1：续训首轮未刷新最好成绩时，保存 checkpoint 会失败

位置：主训练器第 1181、1184、1256、1262、1389 行。

恢复同一次训练时，manifest 先将 `best_metrics` 重置为 `None`；checkpoint 中的 `best_score`、`best_epoch` 随后被恢复，但 `best_metrics` 没有恢复。若接下来一轮没有刷新最好成绩，构造 checkpoint 时执行：

```python
manifest.get("best_metrics", {}).get("dice")
```

键存在且值为 `None`，默认空字典不会生效，产生 `AttributeError: 'NoneType' object has no attribute 'get'`。外层将其转成输出失败，当前轮的 `last.pt` 无法保存。

**验证：** 从实际源码 AST 提取该 checkpoint 字典表达式，在“恢复到第 21 轮、历史最好在第 15 轮、本轮未改善”的最小状态下复现相同异常。该验证没有执行真实模型训练。

修正方向：以恢复 checkpoint 中的 `best_metrics`、`best_epoch`、`best_score` 为统一状态，保持 manifest 与 checkpoint 一致。补一条“续训后的第一轮未改善仍能保存”的回归验证。

### F2 · P2：续训校验前覆盖旧记录，且允许更换数据或选模口径

位置：主训练器第 915—927、1133—1188、1244—1263 行。

`--resume` 先按当前参数生成划分，覆盖原 `splits/train.txt`、`splits/val.txt` 及 manifest 的数据、配置和选模字段，然后才加载并检查 checkpoint。恢复时核对了增强 profile，但没有核对旧划分的实际样本名单、数据目录及 `selection_metric`。

因此，同一输出目录可以混入新的划分或评价口径。即使后续因 checkpoint 无效或增强 profile 不匹配而拒绝启动，旧运行记录也已被写过。改用前景 IoU 续接原来按 Dice 选模的运行时，还会沿用旧的 `best_score`。

修正方向：先只读加载 checkpoint 与原 manifest，对照已有配置和实际样本名单；校验通过后再追加恢复事件。改变数据划分或选模指标时创建新 run，模型初始化继续使用已有的 `--init-weights` 入口。

此项依据控制流和文件写入顺序确认；本轮没有对真实实验目录执行破坏性重放。

### F3 · P2：checkpoint 未保存随机状态，续训会重置采样与增强序列

位置：主训练器第 187—193、507—519、1199—1220、1284—1290、1378—1392 行。

主训练器已保存 optimizer、scheduler、GradScaler 和 history。缺少 Python、NumPy、Torch CPU/CUDA RNG 与 DataLoader generator 的状态。启动时重新设种子，DataLoader 也重新建立固定种子的 generator；`persistent_workers` 中增强器的随机进度同样没有恢复。

**验证：** 在实际 PyTorch 环境中，对 12 个整数使用同样的 DataLoader generator 策略。连续第二轮顺序为 `[5,11,9,4,8,10,7,1,2,0,6,3]`，重启后的顺序为 `[4,0,8,5,2,10,3,6,7,1,9,11]`，恰好重放首轮。该实验验证采样状态重置；没有声称量化真实训练成绩的变化。

修正方向：明确以 epoch 边界为恢复点，保存并恢复主进程与采样器随机状态，并为多进程增强制定可重建的 epoch 种子策略。按 [PyTorch 可复现性说明](https://docs.pytorch.org/docs/2.15/notes/randomness.html#dataloader)保留现有 `worker_init_fn` 与 generator 机制。

### F4 · P2：Ctrl+C 中断会被记为成功

位置：主训练器第 1314、1417—1429 行；评测脚本第 93—106 行。

训练前 `final_status` 默认为 `success`，异常处理只捕获 `Exception`。`KeyboardInterrupt` 跳过该分支，`finally` 仍将状态写为 `success`。正式评测脚本又以这个字段判断训练是否成功结束。

**验证：** 从实际源码提取训练循环的整个 `try/except/finally`，将训练调用替换为抛出 `KeyboardInterrupt` 的桩，其余清理路径保留。最终记录为 `{"status": "success", ...}`。

修正方向：单独记录 `interrupted` 并重新抛出中断；完成最后一轮或正常早停后写成功状态。为真实中断路径增加回归验证。

### F5 · P2：分类新实验会沿用旧目录与旧最好成绩

位置：分类 notebook 单元格 0 第 108—113、827、879—889、935—946、1004—1022、1051—1055 行。

分类默认复用固定 checkpoint 目录，检测到 `last.pt` 就自动续训。即使指定 `--no-auto-resume`，仍会读取目录内旧 `best.pt` 的最好成绩，TensorBoard 也写入同一个 `tb_logs`。

具体触发：在已有结果的目录内用 `--no-auto-resume` 从新模型开始训练。如果新运行始终没有超过旧最好成绩，旧 `best.pt` 保留，结束后的加载和 ONNX 导出会使用旧模型。日志也会把两次实验写在同一个目录。

修正方向：新训练使用独立 run 目录；显式 resume 才恢复对应目录中的状态。最好成绩只从所恢复的同一次运行读取。

分类的复现保障还需要补齐：第 135—136 行使用 `deterministic=False`、`benchmark=True`；第 859—877 行未提供显式 generator 或增强器 worker 播种；第 257—323 行支持按当前类别目录重新随机切分，实际样本名单未随训练落盘。已有历史数据追溯问题继续以[分类源码恢复与数据盘点](/semantic/entities/projects/cyanobacteria/history/classification-recovery.md)为准，本轮没有重建历史划分。

### F6 · P2：维护源码分散在实验目录，场景入口依赖运行时替换全局函数

位置：场景训练入口第 127—158 行；路由训练目录与项目根版本管理现场。

`src/cyanobacteria_mae` 目前主要是一个 1460 行的训练文件。路由源码在多个 `experiments/*-code-日期/` 下复制，通过相邻文件导入形成不同版本。场景训练又在运行前替换主训练模块的 `DataLoader`、类别权重函数和 manifest 函数，并直接传入 `torch.device("cuda")`。

这样可以运行既有实验，但阅读主训练器时无法直接看出最终使用的采样器、类别权重和记录方式；修改共享文件也会改变依赖它的历史启动入口。当前项目没有 Git，结果尚不能稳定关联到明确的源码提交。

修正方向：将仍需维护的实现归到 `src/`，让训练函数显式接收 batch sampler、类别权重和协议参数；实验目录保存配置与产物，源代码版本由 Git 提交关联。历史实验和旧路径在迁移时保留引用。本轮未初始化 Git、迁移目录或变更训练入口。

## 已经做对的部分

主训练器使用 `.to(device)`，CPU 路径会关闭 CUDA AMP；训练使用 `model.train()`，验证使用 `model.eval()` 与 `torch.inference_mode()`。AMP 先 unscale 再做梯度裁剪，并在 GradScaler 确认优化步发生后推进 scheduler。梯度累积按当前窗口实际长度缩放，处理了末尾不足一个累积窗口的情况。

数据加载已使用固定列表与交集校验，按训练集计算类别权重，mask 使用最近邻插值；DataLoader 设置了独立 generator、worker 播种、条件式 pin memory 与 persistent workers。日志已有 TensorBoard、运行 manifest、划分副本、history 和曲线。Checkpoint 使用 `state_dict` 并保存 optimizer、scheduler、scaler，覆盖的续训状态比 Skill 的最简示例更完整。

路由训练有 train/validation 来源交集校验、明确的选模协议、独立测试阶段和结构化逐轮输出。当前日志整改应复用这些机制，统一状态和字段。主训练器的训练日志还可显式补齐 `background_iou` 与 `miou` 字段，沿用项目已确认的三项指标口径。

## 建议的目录组织

沿用现有 Python 包和 `uv` 环境，按职责逐步整理：

```text
cyanobacteria_mae/
├── pyproject.toml
├── uv.lock
├── README.md
├── configs/                       # 可复用的实验参数
├── splits/                        # 固定划分与来源说明
├── src/cyanobacteria_mae/
│   ├── datasets.py
│   ├── models.py
│   ├── losses.py
│   ├── metrics.py
│   ├── checkpointing.py
│   ├── train_segmentation.py
│   ├── train_classification.py
│   └── train_router.py
├── scripts/                       # 数据准备、批量启动、评测与导出入口
├── tests/                         # 续训、划分、形状与指标的关键回归
├── notebooks/                     # 探索、分析和可视化
├── tools/luna_annotation/          # 现有标注工具
├── docs/
├── data -> /data1/tsk/cyanobacteria_mae
└── experiments/<run-id>/
    ├── run_manifest.json          # 配置、源码提交、环境、数据与划分入口
    ├── metrics.jsonl
    ├── run.log
    ├── tensorboard/
    ├── checkpoints/
    └── figures/
```

这是本项目的整理建议。模块应随职责增长再拆分，配置可继续复用现有 `Config` 与 argparse；需要复用多组参数时增加配置文件入口。原始数据与运行产物按既有存储边界保留，Git 管理源码、可复用配置与适合入库的划分记录。

每个 run 使用独立目录。新 run 保存解析后的参数、源码提交、环境版本、数据和划分入口；续训沿用同一次运行的身份及最好成绩，并追加恢复记录。该约定可以补进项目的 `AGENTS.md`，供后续开发使用；本轮没有改写上游 Skill 或新增工程依赖。

## 可参考的成熟实践

2026-11-06，本人继续询问这方面的最佳实践。补查维护者原始文档及模板配置、测试代码后，建议采用以下参考：

| 参考 | 已核实的具体做法 | 蓝藻项目可采用的部分 |
| --- | --- | --- |
| [Lightning-Hydra-Template](https://github.com/ashleve/lightning-hydra-template#project-structure) | 将配置、源码、数据、日志和测试分开；实验配置可复用，run 目录集中保存配置、日志与 checkpoint | 优先参考目录、实验配置与产物归属约定，继续沿用现有原生 PyTorch 和 `uv` |
| [Cookiecutter Data Science](https://cookiecutter-data-science.drivendata.org/opinions/) | 原始数据保持不变，处理流程可重建；notebook 用于探索和交流，可重复执行的代码归入源码 | 固定划分、保留数据来源，分类正式训练入口逐步从 notebook 提取到 Python 包 |
| [Hydra 输出目录](https://hydra.cc/docs/tutorials/basic/running_your_app/working_directory/) | 按运行生成输出目录，保存配置、命令行覆盖项与运行日志 | 复用“一次实验一份实际配置和产物目录”的规则；当前 `Config` 与 argparse 也可实现 |
| [PyTorch AMP 恢复说明](https://docs.pytorch.org/tutorials/recipes/recipes/amp_recipe.html#saving-resuming)与前述可复现性文档 | AMP 保存并恢复 GradScaler，DataLoader 的 generator 与 worker 随机源需要显式管理 | 补齐 F3 的恢复规则，并验证优化状态、样本顺序与日志衔接 |

Lightning-Hydra-Template 是社区模板。其实验恢复测试 `tests/test_train.py::test_train_resume` 运行一轮后从 checkpoint 续跑，检查新 checkpoint 和指标；项目还提供 CPU、GPU、AMP 及 CPU 模拟 DDP 的测试入口。本轮仅核读这些实现，未运行模板。模板 README 也列出 logger 实验续接和 Hydra multirun／超参搜索恢复方面的限制，采用时需要针对实际版本验证。

对蓝藻项目，优先形成六项约定：维护源码统一放入 `src/`；实验差异进入配置；每次新实验使用独立 run 目录；保存代码版本、实际配置与划分；完整恢复训练状态；验证保存、续训与中断记录。目录名可随项目调整，约定应通过上述实际行为验收。项目级规则可维护在蓝藻 `AGENTS.md`，与 `pytorch-patterns` 的代码写法规则配合；本轮没有安装模板、改动上游 Skill 或迁移训练框架。

## 验证与处理顺序

本轮在 R740 的现有环境用 AST 提取必要函数，配合微型 CPU 数据执行验证，避免加载真实模型与训练数据：

| 验证 | 结果 |
| --- | --- |
| 分割训练／验证微型通路 | 5 个 8×8 样本，3 个 microbatch，累积后执行 2 次优化；指标有限，验证进入 eval 模式 |
| 续训首轮未改善的 checkpoint 表达式 | 复现 `AttributeError` |
| DataLoader 重启后的顺序 | 重放首轮，区别于连续训练的下一轮 |
| 原训练异常清理路径模拟 Ctrl+C | 复现状态误记 `success` |

代码走读确认了 F2 的校验与覆盖顺序、F5 的旧最好成绩复用，以及 F6 的目录和运行时替换机制。未运行完整 GPU 训练、真实断电恢复或 ONNX 导出。

建议先修 F1、F2、F4、F5，确保续训和结果归属正确；接着补齐 F3，再围绕 F6 整理仍需维护的源码。目录迁移可以按文件逐步推进。

项目背景见[蓝藻项目](/semantic/entities/projects/cyanobacteria-water-bloom-vision.md)，Skill 来源与安装边界见[PyTorch 工程 Skill 调研](/semantic/concepts/ml/pytorch-engineering.md)。

## Lightning/Hydra 模板实施（2026-11-06）

本人在本会话明确选择 [Lightning-Hydra-Template](https://github.com/ashleve/lightning-hydra-template) 并授权重构。采用上游提交 `bddbc24b82ab6ccfa6243e815a49dc5bfe8d4144` 的配置分组和训练组织方式，保留现有可安装 Python 包与 `uv`。模板 MIT 声明和来源保存于远端 `THIRD_PARTY.md`。

**维护状态补查（同日）：** 本人指出模板维护时间较早。通过 GitHub 提交历史与实时 API 核实，`main` 最新提交仍为上述 `bddbc24`，提交于 **2023-09-25**，距本次核查已超过三年；仓库尚未归档。仓库级 `pushed_at` 虽为2026年，主分支源码仍停在2023年。此前推荐未说明这一维护状态，现补正：将其作为历史结构参考，后续兼容性与修复由蓝藻项目维护，不能预期模板持续提供更新。

当前工程建议是保留已验证的重构，以 Lightning、Hydra 官方文档和项目回归约束后续升级。现有22项CPU、4项GPU验证覆盖本次已锁定环境的关键行为；更换依赖或扩展训练方式时仍需验证对应行为。本次补查没有触发代码回退或再次更换框架。

同日进一步核查了目录组织、官方训练规范、配置入口与实验追踪工具，结论与候选取舍见[社区实践与 Skill 选型](/semantic/concepts/ml/pytorch-engineering.md#社区做法补查2026-11-06)。新增后续事项：在隔离环境评估当前 Hydra 1.3.2 到 1.3.8 的补丁升级并回归配置、启动和恢复；本轮调研未修改远端依赖。

实际开发、验证和提交均在 R740 的独立任务工作树完成，分支 `user/tangshaokun/lightning-hydra`。主体实现提交 `a625068fd4fff7daa4123270fb19b4e5befd0451`，安装命令配置定位修正提交 **`5c2089782f10547e4c9f27079f1e92efa3ced651`**，均已快进合入 `/home/tsk/projects/cyanobacteria_mae` 的本地 `main`，无 Git remote。主目录已按 `uv.lock` 安装依赖，保持 `torch 2.5.1+cu121`、`torchvision 0.20.1`，新增固定 `lightning 2.5.6` 与 `hydra-core 1.3.2`。

当前维护入口：

| 位置（相对远端项目根） | 职责 |
| --- | --- |
| `configs/` | data、model、trainer、callbacks、logger、paths、hydra、experiment、debug 组合配置；提供 V1、V2 和 scene |
| `src/cyanobacteria_mae/train.py` | 统一 Hydra 训练入口；Lightning 管理训练、验证、AMP、checkpoint 和早停 |
| `src/cyanobacteria_mae/data/` | 原数据组件、LightningDataModule、完整 epoch 批次与按 epoch/样本播种 |
| `src/cyanobacteria_mae/models/` | 原网络/损失/指标及 LightningModule、冻结与阶段学习率 |
| `src/cyanobacteria_mae/utils/run.py` | 先校验后写入、运行互斥、实际名单、来源提交、环境、状态与恢复契约 |
| `logs/<task>/runs/<time>/` | 每次实验独立配置、manifest、名单、CSV/TensorBoard、best/last checkpoint 与指标 |
| `scripts/train_scene_experts.sh` | 两卡独立任务编排，三专家加独立 pooled；替代当前场景训练的 monkeypatch |
| `README.md`、`AGENTS.md`、`docs/lightning-hydra-migration.md` | 命令、工程约定、设计和实际验收记录 |

新主分割路径已解决 F1—F4：best/early-stop 状态由 Lightning checkpoint 保存；恢复前核对配置和真实名单，拒绝时旧记录不变；保存完整优化与随机状态，增强和顺序按 epoch/样本重建；Ctrl+C 记 `interrupted`，训练异常记 `failed`。恢复明确限定完整 epoch 边界；同一软硬件环境下通过带 Dropout 小模型的连续/恢复逐值对照。每次恢复分配新的 CSV/TensorBoard version，保留旧日志。

F6 的主分割和当前场景训练已归入 `src/` 并建立 Git 源码版本关联。历史 `experiments/*-code-*` 保留研究快照；MAE 路由及外部分类 notebook 的独立训练流程尚未迁移，F5 仍需在分类迁移时处理。旧 `.pt` 可用于新实验的权重初始化，新 `.ckpt` 用于同一运行的完整恢复；评测同时兼容两者，ONNX 改为独立命令。没有自动执行 test 选模。

保持原网络、损失公式、V1 日期隔离、像素级混淆矩阵指标、encoder LR 倍率 0.2 与既有科研设置。场景训练仍为 crop896、batch2×accum4、最多60个完整 epoch、warmup1、patience12、前景 IoU 选模、共同 E0 初始化和821张原训练掩码共享类别权重。pooled 为独立基线，MAE 候选仍为三个专家。普通 V1/V2 保留原 drop_last。

验收结果：CPU **22 项通过**，GPU1 **4 项通过**，覆盖恢复逐值一致、未改善时 best/日志保留、累积尾窗和解冻数值对照、AMP 溢出、日期泄漏、真实 Hydra CLI、失败与中断状态、旧 MiT-B3 权重前向/损失及短训练后的正式评测。Hydra 的模块启动和安装后命令入口均从项目外目录完成训练与拒绝恢复回归。真实名单只读检查通过：V1 为821/186/193、V2 为2247/451/502、pooled 为7389/1674/1737，每个专家为2463/558/579。新 MiT-B3 checkpoint 的 ONNX 导出通过 checker 与动态 batch 检查；临时模型已删除。Ruff 和三个 shell 入口语法检查通过，独立技术设计复审通过。该验收没有替代正式长训练或科研效果评估。

从 R740 项目根查看配置或启动当前专家：

```bash
uv run cyanobacteria-train experiment=scene scene=dark_shadow --cfg job
CUDA_VISIBLE_DEVICES=1 uv run cyanobacteria-train experiment=scene scene=dark_shadow
```

具体续训、独立评测及导出命令以项目 `README.md` 为准。本次没有启动正式长训练或重启标注服务。

## 复盘补充：迁移的目标是规范化

2026-11-07跨午夜继续11月6日复盘，Jarvis询问决定迁移时最希望改变哪一部分实验工作。本人在[复盘会话](conversation://codex/01a1b17b-8d7a-7f33-81dd-50e15f4f0ec6)明确回答：“规范化。让我们更像正规军而不是野路子”。据此，本次迁移的本人预期记录为训练工程规范化。该说明适用于本次迁移，不自动外推到Yard和全部Skill改造；已实施范围与真实使用效果继续以各自证据记录。

同轮追问最在意原有做法的哪一处时，本人进一步说明：“代码架构 代码风格 训练日志”。据此，本次规范化的具体关切为这三项。随后询问迁移后是否自己看过新架构和训练日志，本人回答“还没”。截至本轮回应，本人尚未查看这两项；迁移后的个人实际体验留待后续查看或使用时评价。
