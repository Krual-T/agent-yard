---
type: Implementation Plan
title: 蓝藻分类 MAE 推进方案
description: seed42 v2原图基础模型已完成、最佳F1为81.95%；三卡并行训练三专家，已分别完成1／2／1轮
status: stable
tags: [cyanobacteria, classification, mae, plan]
generated:
  by: agent:jarvis
sources:
  - id: seed42-v2-experts-live-2002
    resource: command://ssh/hhu-lab-3090-tsk+hhu-lab-a100-zhoujunyu/2026-11-11-seed42-v2-progress-2002
    author: agent:jarvis
  - id: seed42-v2-progress-1707
    resource: command://ssh/hhu-lab-3090-tsk/2026-11-11-seed42-v2-progress-1707
    author: agent:jarvis
  - id: baseline-and-cross-scene-reporting
    resource: conversation://codex/01a1c940-404b-75e3-a3d5-5a04b16c49d0
    author: human:tang-shaokun
  - id: baseline-report-audit-1656
    resource: command://ssh/hhu-lab-3090-tsk/2026-11-11-classification-baseline-and-validation-report-audit-1656
    author: agent:jarvis
  - id: seed42-v2-three-gpu-parallel
    resource: command://ssh/hhu-lab-3090-tsk/2026-11-11-seed42-v2-a100-parallel-1638
    author: agent:jarvis
  - id: three-expert-parallel-request
    resource: conversation://codex/01a1c940-404b-75e3-a3d5-5a04b16c49d0
    author: human:tang-shaokun
  - id: seed42-v2-progress-1629
    resource: command://ssh/hhu-lab-3090-tsk/2026-11-11-seed42-v2-progress-1629
    author: agent:jarvis
  - id: seed42-v2-progress-1521
    resource: command://ssh/hhu-lab-3090-tsk/2026-11-11-seed42-v2-progress-1521
    author: agent:jarvis
  - id: seed42-v2-startup-recovery
    resource: command://ssh/hhu-lab-3090-tsk/2026-11-11-seed42-v2-startup-recovery
    author: agent:jarvis
  - id: seed42-v2-training-status-1418
    resource: command://ssh/hhu-lab-3090-tsk/2026-11-11-seed42-v2-training-status-1418
    author: agent:jarvis
  - id: seed42-v2-launch
    resource: command://ssh/hhu-lab-3090-tsk/2026-11-11-seed42-v2-launch
    author: agent:jarvis
  - id: complete-training-request
    resource: conversation://codex/01a1c09d-31c0-7da0-857c-86051e06d412
    author: human:tang-shaokun
  - id: complete-training-source-inspection
    resource: command://ssh/hhu-lab-3090-tsk/2026-11-11-seed42-complete-training-plan-and-timm-registry-inspection
    author: agent:jarvis
  - id: seed42-only-alignment
    resource: conversation://codex/01a1c09d-31c0-7da0-857c-86051e06d412
    author: human:tang-shaokun
  - id: independent-correctness-comparison
    resource: command://ssh/hhu-lab-3090-tsk/2026-11-11-seed42-cached-router-objective-comparison
    author: agent:jarvis
  - id: fine-routing-signal-audit
    resource: command://ssh/hhu-lab-3090-tsk/2026-11-11-seed42-classification-margin-audit
    author: agent:jarvis
  - id: multiclass-margin
    resource: https://www.jmlr.org/papers/v2/crammer01a.html
  - id: confidence-calibration
    resource: https://proceedings.mlr.press/v70/guo17a.html
  - id: confidnet-tcp
    resource: https://proceedings.neurips.cc/paper/2019/hash/757f843a169cc678064d9530d12a1881-Abstract.html
  - id: uncertainty-under-shift
    resource: https://proceedings.neurips.cc/paper/2019/hash/8558cb408c1d76621371888657d2eb1d-Abstract.html
  - id: confidence-output-audit
    resource: command://ssh/hhu-lab-3090-tsk/2026-11-11-seed42-confidence-and-temperature-audit
    author: agent:jarvis
  - id: multi-expert-correctness
    resource: https://proceedings.mlr.press/v206/verma23a.html
  - id: final-segmentation-method
    resource: ../../research/cyanobacteria-scene-augmentation/SEGMENTATION_WORK_SUMMARY_20261009.md
  - id: seed44-dark-completed
    resource: command://ssh/hhu-lab-3090-tsk/2026-11-10-classification-mae-seed44-dark-shadow-completion
    author: agent:jarvis
  - id: multiseed-classifier-progress
    resource: command://ssh/hhu-lab-3090-tsk/2026-11-10-classification-mae-seed43-classifier-completion
    author: agent:jarvis
  - id: seed42-system-validation
    resource: command://ssh/hhu-lab-3090-tsk/2026-11-10-classification-mae-seed42-validation-and-method-freeze
    author: agent:jarvis
  - id: small-data-mlp
    resource: https://scikit-learn.org/stable/modules/neural_networks_supervised.html#tips-on-practical-use
  - id: four-classifiers-completed
    resource: command://ssh/hhu-lab-3090-tsk/2026-11-10-four-classifiers-and-onnx-completed
    author: agent:jarvis
  - id: export-provenance
    resource: command://ssh/hhu-lab-3090-tsk/2026-11-10-classification-onnx-training-source
    author: agent:jarvis
  - id: thermal-observation
    resource: command://ssh/hhu-lab-a100-zhoujunyu/2026-11-10-classification-training-thermal-observation
    author: agent:jarvis
  - id: nvidia-clocks
    resource: https://docs.nvidia.com/deploy/nvidia-smi/index.html
  - id: lightning-resume
    resource: https://github.com/Lightning-AI/pytorch-lightning/blob/2.5.6/docs/source-pytorch/common/checkpointing_basic.rst
  - id: second-expert
    resource: command://ssh/hhu-lab-3090-tsk/2026-11-10-low-contrast-completion
    author: agent:jarvis
  - id: a100-parallel
    resource: command://ssh/hhu-lab-a100-zhoujunyu/2026-11-10-classification-mae-parallel-training
    author: agent:jarvis
  - id: first-expert
    resource: command://ssh/hhu-lab-3090-tsk/2026-11-10-classification-mae-first-expert-and-export
    author: agent:jarvis
  - id: execution
    resource: command://ssh/hhu-lab-3090-tsk/2026-11-09-classification-mae-execution
    author: agent:jarvis
  - id: request
    resource: conversation://codex/01a1c09d-31c0-7da0-857c-86051e06d412
    author: human:tang-shaokun
  - id: project
    resource: ../cyanobacteria-water-bloom-vision.md
  - id: recovery
    resource: classification-recovery.md
  - id: engineering
    resource: pytorch-engineering-review-20261106.md
  - id: source-inspection
    resource: command://ssh/hhu-lab-3090-tsk/2026-11-09-classification-mae-plan-readonly
    author: agent:jarvis
  - id: oracle
    resource: https://deslib.readthedocs.io/en/latest/modules/static/oracle.html
  - id: meta-learning-isolation
    resource: https://scikit-learn.org/stable/modules/generated/sklearn.ensemble.StackingClassifier.html
---

# 蓝藻分类 MAE 推进方案

2026-11-09，应汤少坤要求整理，随后本人明确要求执行本计划，直接推进固定数据协议、分类训练、完整三场景、四模型和分类 MAE，省去不必要的测试与验证。目标是完成五类水华形态分类的三专家 MAE：颗粒状、带状、片状、片状堆积、无蓝藻水华，并保留独立蓝藻存在性输出。

**当前进度（2026-11-11 20:02，Asia/Shanghai）：** seed42 v2原图基础模型E0已在第30个完整epoch结束后早停，run状态为`success`，选中第18轮；362张原图验证Macro-F1为81.95%、Accuracy为84.25%。best与last完整checkpoint已保存，last于19:15:54更新。主队列已自动进入暗光专家，双卡交接已传递同一E0最佳权重并启动两个A100专家，状态为`running / a100_experts_running`。三个专家当前均在运行，SigLIP2路由及跨场景统一评估待专家完成，测试保持封存。

| 模型 | 当前进度 | 训练设备 | 选中轮次的验证范围 | 当前最佳Macro-F1 | 对应Accuracy |
| --- | --- | --- | --- | ---: | ---: |
| 原图基础模型E0 | 已完成30轮并早停，最佳第18轮 | R740 RTX 3090 GPU 0 | 原图362张 | 81.95% | 84.25% |
| 暗光专家 | 已完成1轮，正在第2轮 | R740 RTX 3090 GPU 0 | 暗光三档1086张 | 77.60% | 81.86% |
| 弱对比专家 | 已完成2轮，正在第3轮 | A100 GPU 0 | 弱对比三档1086张 | 77.19% | 81.40% |
| 反光专家 | 已完成1轮，正在第2轮 | A100 GPU 1 | 反光三档1086张 | 77.23% | 82.04% |

专家成绩取各自完整验证epoch中Macro-F1最高轮，当前三者最佳均为第1轮；弱对比第2轮Macro-F1为76.91%、Accuracy为81.68%。上述专家分数使用不同场景切片，完整“每模型×原图／三场景／各强度”矩阵尚未生成，其余位置待统一评估。20:02三张训练卡利用率分别为100%、98%、100%，随后核查三训练子进程均存活。A100弱对比控制器于19:17:20启动，反光于19:17:42启动；主控制器PID为3618662，暗光子进程370195，A100弱对比子进程1251276，反光1252187。桥接控制器525125继续运行，两个专家run完成后自动导回R740。全量31923张场景图及A100的14880张副本继续复用，新增图片排除，旧版43/44路由及统一测试保持暂停；此前77.73%验证Macro-F1属于旧专家和冻结ResNet18上的BCE路由。

## 汇报口径与基线核对（2026-11-11）

本人要求分类汇报参照此前分割报告，完整展示每个专家及Baseline在各场景的表现。已回看[10月9日导师报告](../../research/cyanobacteria-scene-augmentation/advisor-report-20261009/report.md)及[分割工作总结](../../research/cyanobacteria-scene-augmentation/SEGMENTATION_WORK_SUMMARY_20261009.md)：Baseline是pooled混合通用模型，使用三场景训练集并集；E0承担共同初始化与原图参照。分割报告比较了pooled、三个专家和MAE的总体及三个场景结果。

分类沿用此定义。“全部训练数据”指固定专家训练来源所生成的三场景并集；路由训练、验证和测试来源继续独立保留。旧medium版pooled每轮使用6354张图；按当前weak／medium／strong三档配方，匹配的pooled应使用2118个专家训练来源生成的19062张场景图。E0每轮使用2118张原图，每个场景专家每轮使用对应场景6354张图。

**当前对照缺口：** 16:56核查现行v2源码与启动配置，完整配方只训练E0和三个专家，路由矩阵及最终评估均显式设置`include_pooled=False`；新三档pooled尚未训练或入队。已有medium版pooled成绩保留为历史结果。完成本轮完整比较仍需补齐同数据、同E0初始化及专家微调配方的pooled和跨场景评估，报告中明确列为待完成项。

本人随后明确，当前只看v2结果，可以先不报告pooled。当前进度表据此列E0、三个专家及MAE，给出已经产生的v2指标和待训练／待评估状态；旧medium版不填入当前表。pooled作为后续完整比较的待完成项保留，本次汇报调整不增加训练任务。

后续报告以Baseline（pooled）、暗光专家、弱对比专家、反光专家、MAE为行，以原图、暗光、弱对比、反光、三场景并集为列；三个场景再展开弱／中／强九个切片。E0原图参照另外标注。每个模型在全部评测列使用相同来源及样本，不将专家各自在本场景选模时的分数拼成总体比较。主表列Macro-F1，另列Accuracy、逐类指标、存在性漏检及路由错误分析；验证与最终测试分别成表。训练进度与完整跨场景成绩分别注明状态，未完成项显示待训练／待评估。

## 本轮启动与运行入口（2026-11-11）

主队列于12:42:43启动，R740控制器PID为`3060946`，首次状态为`running / scene_build`，接管同一数据目录已有场景构建进程`2988804`，避免重复生成。初始代码提交`9e32e554f2599136d3f47297bd087e39a7bdf3d2`已合入R740本地main；实际运行工作树为`/home/tsk/projects/worktrees/cyanobacteria_mae/classification-seed42-v2-20261111`，分支`user/tangshaokun/classification-seed42-v2`，启动时源码干净。该工作树继续由恢复后的训练进程使用，训练结束前保留。

初次E0于12:59:44报`ModuleNotFoundError: No module named 'torch'`，A100交接于13:03:39随之退出。14:18核查确认原因：`scripts/run_classification_pipeline.py:41`对`args.python`调用`resolve()`，将`/home/tsk/projects/cyanobacteria_mae/.venv/bin/python`的符号链接解析到底层uv Python，随后以该路径启动E0。只读探针确认原虚拟环境的`sys.prefix`指向`.venv`且可定位torch；解析后的解释器`sys.prefix`指向uv基础安装且`torch_spec=None`。该失败发生在训练入口执行前，当时未产生训练run或checkpoint。

14:54恢复：提交`ca2b7a13a53ceef00d863f376d3890b327b09543`将解释器路径改为`expanduser().absolute()`，保留虚拟环境符号链接。新增真实符号链接虚拟环境的子进程回归，先重现旧版失败，修复后CPU回归36项通过、4项GPU测试未选中。修复已合入R740本地main，并将A100执行副本同步到同一提交；两份执行源码均干净。主控制器PID为`3618662`，E0子进程为`3618664`，已成功加载官方预训练权重及启用16-mixed CUDA。旧失败状态、启动记录、外部失败标记和交接脚本保存在数据根的`pipeline/recovery-20261111-1454/`，旧日志继续保留。A100复用副本经全量14880张文件存在性检查，数据生成提交仍记录为`9e32e55`，执行提交另记为`ca2b7a1`；恢复脚本直接接续等待E0，未重复传输5.59GB图像。

本版数据及产物根目录为R740的`/data1/tsk/cyanobacteria_mae/classification-mae-seed42-v2-20261111/`。四份原图清单和参考图清单直接复制自11月9日冻结协议，未重扫图库或重新划分；旧版产物保留。12:51实查确认3547个来源清单逐字节相同、来源和日期组互斥，原图文件大小全部匹配冻结盘点，报告在`reports/source_isolation_audit.json`。五类各一张专家训练来源的原图与九档场景抽样已查看，保留既定参数；抽样及观察在`reports/scene-training-review/`。原图E0契约和三档唯一ID的定向检查已通过，全量场景构建已完成，协议记录scene_build_status=success及scene_images=31923。

E0已完成，当前R740 GPU 0训练暗光专家，A100 GPU 0训练弱对比，A100 GPU 1训练反光。三个专家已从同一E0最终最佳权重初始化，各卡运行一个专家，CUDA分配器上限45%，保留两机现有服务。16:32实查A100为两张80GB卡：GPU 0空闲，GPU 1的既有SAM3与Qwen服务合计占15493MiB，剩余约65GiB。双卡控制器在启动前再次核对显存，为每个专家的45%上限额外保留8GiB余量；GPU 0仍需连续三次空闲检查。专家全部导回后，R740自动执行8354行三专家矩阵、5＋12轮路由、验证报告、单图实际执行一个专家的验收、版本冻结及seed42最终评估；不训练新的pooled，也不启动43/44路由或旧统一测试。测试阶段依赖`method_freeze.json`及绑定权重检查。

A100冻结执行副本为`/home/zhoujunyu/tsk-classification-seed42-v2-20261111/code`，已同步并行调度提交`1d7f34f83d3cb6392cf464397d54d69ddebc80f1`且源码干净；R740现行主队列继续使用`ca2b7a1`。两提交的训练与模型代码相同，新增调度参数`--pipeline-dir`为两个A100专家分别指定状态和锁目录`data/pipeline/{low_contrast,glare_wave}/`，共享已有场景图，各自使用独立run、日志和checkpoint。两机均为Python3.10.19、Torch2.5.1+cu121、timm1.0.28、Lightning2.5.6及Hydra1.3.2。A100复用既有独立Python环境，通过`PYTHONPATH`指向该副本；已复制两个专家的训练／验证场景14880张及清单，未复制测试图。E0成功后传递同一个最佳完整checkpoint，各专家仅取网络参数初始化新run。E0权重交接已完成，两个A100专家均于19:17启动正式训练。

自动交接owner于12:46:40在ThinkPad后台启动，初始PID`482837`，13:03:39因E0失败退出；14:54:40以PID`499682`恢复。16:38:30已将该等待中的控制器切换为双卡版本，PID为`525125`，切换时状态为`running / waiting_for_E0`，19:17两个专家启动后进入`running / a100_experts_running`；已发布`a100_expert_gpus={low_contrast:0,glare_wave:1}`。执行副本为`tmp/classification-seed42-v2-20261111/a100_bridge.py`，权威脚本保存于R740数据根的`pipeline/a100_bridge.py`，切换记录在`pipeline/a100_parallel_launch.json`，原串行交接现场保存在本机`tmp/classification-seed42-v2-20261111/parallel-switch-20261111/`。新控制器复用现有场景副本，已完成E0初始化权重传递及两张卡的流水线启动，等待逐个导回成功且子进程已退出的run。37项CPU回归通过，4项GPU测试未选中；合成端到端交接验证覆盖两张卡的独立启动参数、状态目录和两个成功导入。导回时保留`a100_run_manifest.json`、硬件历史与原契约，正式manifest的checkpoint路径调整为R740位置。交接期间需要ThinkPad保持运行和联网；控制器与训练进程均设计为脱离对话独立执行。

启动前最终CPU回归为35项通过、4项GPU测试未选中；定向检查覆盖全对／全错梯度、TCP更新共享层、末两层冻结边界、阶段2中断后保留阶段1全局best、变更契约在写缓存及manifest前拒绝恢复，以及实际只执行所选一个专家。正式SigLIP2官方权重加载及单个丢弃批次的混合精度GPU前向／反向／优化通过，CUDA峰值分配`785607168`字节；该检查未生成正式训练权重，未使用测试图。权重来源及GPU检查分别在`source/siglip2-provenance.json`、`reports/siglip_gpu_preflight.json`。

当前状态以以下运行文件实时读取，PID只作本次启动记录：

- R740：`pipeline/state.json`、`pipeline/launch_manifest.json`、`logs/complete_pipeline.log`、`logs/{E0,dark_shadow,classification_mae}.log`。
- 自动交接：R740的`pipeline/a100_bridge_state.json`；ThinkPad的`tmp/classification-seed42-v2-20261111/a100_bridge_state.json`和`a100_bridge.log`。
- A100：任务目录下`data/pipeline/{low_contrast,glare_wave}/{state,launch_manifest}.json`，以及`logs/{low_contrast,glare_wave}_queue.log`，在E0交接并启动对应专家后生成。
- 模型与路由：`runs/seed42/*/run_manifest.json`、`checkpoints/{best,last}.ckpt`、`router/seed42/{best,last,router}.pt`及`validation_report.json`。
- 冻结及测试：`pipeline/method_freeze.json`、`reports/seed42-test/evaluation_report.json`；这些文件由后续阶段生成，存在与状态须实时核对。

主队列启动命令如下。恢复前先核对owner、失败日志和最后完整恢复点；不要在活跃队列旁重复执行。自动交接中断时先查已复制、已启动、已导回阶段，再接续对应动作。

```bash
PYTHONPATH=src /home/tsk/projects/cyanobacteria_mae/.venv/bin/python scripts/run_classification_pipeline.py \
  --recipe complete --data /data1/tsk/cyanobacteria_mae/classification-mae-seed42-v2-20261111 \
  --gpu 0 --seed 42 --external-experts low_contrast glare_wave --final-test
```

## 本轮完整训练方案（2026-11-11）

### 目标、离线核对与执行范围

训练一套先根据RGB选择、再执行一个专家的五分类MAE，并保留所选专家的蓝藻存在性输出。完整顺序为：固定数据与三档场景 → 原图E0 → 三场景专家 → 专家表现矩阵 → 两阶段SigLIP2路由 → 验证报告与冻结产物 → seed42一次最终测试。本轮训练E0、三个专家和一个路由；沿用已有pooled结果作为历史记录，不新增pooled训练或BCE／TCP／margin方法对照。

此前78.29%是可执行的离线选择规则：读取验证图已保存的三专家概率，计算`j*=argmax_j max_k p_j(k)`，再以真实标签汇总所选专家的Macro-F1。选择过程中不使用真实标签，但需要三个专家输出。当前专家池在1086张旧medium验证图上有969张至少一个专家答对，对应单专家选择的oracle Accuracy上限89.23%；这是Accuracy口径，78.29%是Macro-F1口径。真值参与选专家的TCP规则另外归为离线监督诊断，不作为部署效果。新专家需重新计算矩阵，上述旧分数不作为新方案的预期结果。

### 1. 固定已有数据，生成三场景三档强度

沿用2026-11-09冻结的3547个可追溯旧来源及其日期分组；614张来源待查图和本次新增图片继续排除。来源一旦属于某集合，其原图及全部派生图都继承同一归属。E0与专家使用专家训练集；路由仅使用独立的路由训练集。

| 用途 | 原始来源／日期数 | 本轮图像数与使用方式 |
| --- | ---: | --- |
| E0训练 | 2118／47 | 2118张原图 |
| 三专家训练 | 同一2118／47 | 每专家对应一个场景，弱／中／强各2118张，共6354张；每轮全量遍历三档 |
| 路由训练 | 526／14 | 三场景×三档，共4734张；专家训练不使用这些来源 |
| 验证 | 362／10 | 三场景×三档共3258张；原图362张单列 |
| 最终测试 | 541／13 | 三场景×三档共4869张；原图541张单列，训练及选模不执行测试推理 |

复用`mechanism_transforms.py::augment`已有weak／medium／strong参数，按同一来源、场景、增强种子生成匹配三档。暗光曝光EV为-0.65／-1.20／-1.80，弱对比迁移强度0.30／0.58／0.84，反光opacity为0.38／0.62／0.82，其余参数随版本一并保存。弱对比参考图仍只从专家训练来源选择。先用专家训练样本检查细小目标和形态边界；如需调整强度，统一调整后冻结，再生成全部集合，验证／测试不按单图调节或筛除。

全协议应有31923张场景图；场景样本身份包含来源、场景与强度，避免不同档位共用旧`image_id`。原图身份统一为`original/<source_id>`，沿用现有`classification_mae.py::image_ids()`规则；原图E0的数据契约也使用该规则，兼容冻结原图清单缺少`image_id`的事实。保留旧source_id、日期、标签、增强种子、参考图ID及实际参数。测试图允许按冻结程序生成，人工强度检查和模型选择均限训练／验证约定范围。

### 2. 训练共同分类底座E0

复用现有ConvNeXtV2 Base五视图分类器：全幅长边缩至1024，反射补齐1024画布，沿用五个512视图、注意力及最大池化融合，输出五类logits和独立存在性logit。只从可追溯官方`convnextv2_base_22k_384_ema.pt`初始化骨干。

| 项目 | E0固定配方 |
| --- | --- |
| 数据 | 专家训练原图2118张；原图验证362张 |
| 在线增强 | 水平／垂直翻转各p=0.5，±15°旋转p=0.35；轻度Gamma指数[0.8,1.2]、p=0.5；保留全画幅 |
| 损失 | 训练集类别加权CE，label smoothing=0.03；加0.05倍存在性BCE，存在性pos_weight仅由专家训练来源统计 |
| 优化 | AdamW，backbone/head学习率2e-5／2e-4，weight decay=0.05，余弦调度，min_lr=1e-6 |
| 训练 | 前2轮冻结骨干，batch2×累积6，有效batch12；16-mixed，梯度检查点；最多60完整轮 |
| 选模 | 原图验证Macro-F1最高，完全相同保留较早轮；patience12，存在性阈值固定0.5 |

类别权重沿用现有逆频率公式并归一化，只统计2118个专家训练来源。E0的Gamma范围在训练形态检查中统一冻结；不增加Gamma参数搜索。E0是三个专家的共同起点，其原图性能同时保存在报告中。

### 3. 从E0分别训练三个专家

暗光、弱对比、反光专家分别只使用对应场景的6354张弱／中／强图像，每张图沿用原五分类和存在性标签。三者都严格加载同一个E0最佳网络权重，重新创建优化器、调度器与训练进度。场景专家训练保持水平／垂直翻转及旋转，在线亮度、对比度、色相、饱和度和Gamma关闭，保留离线场景条件。

三个专家直接使用现有训练入口的`init_weights=<E0最佳ckpt>`、`ckpt_path=null`和独立新run，无需新增初始化器。统一采用backbone/head学习率4e-6／4e-5，freeze_epochs=0，AdamW和weight decay=0.05，余弦调度min_lr=4e-7；损失、batch、累积、混合精度和梯度检查点沿用E0。最多60完整轮、patience12；每个专家按本场景三档验证图的汇总Macro-F1选最佳权重。专家训练结束后固定三个权重，再训练路由；路由阶段不更新专家。

### 4. 用新专家建立正确性与TCP监督

仅对4734张路由训练图、3258张场景验证图及362张验证原图执行固定三专家推理，保存每专家五类完整概率、预测类别及存在性概率。旧专家矩阵和旧ResNet特征不复用。每张图对专家j生成两个目标：

- 正确性：`c_j = 1[argmax_k p_j(k) = y]`，例如`[1,1,0]`。
- 连续置信度：`t_j = p_j(y)`，例如`[0.82,0.58,0.07]`。TCP只在离线生成监督时使用真值。

矩阵绑定实际专家权重、图像身份顺序、强度及预处理版本。专家推理使用eval模式和确定性全幅预处理。任何专家权重或场景图变化后重新生成受影响矩阵，禁止把旧矩阵配给新专家。

### 5. 训练SigLIP2的BCE＋TCP路由

路由输入为与专家相同的完整RGB画幅。确定性生成1024反射画布后，以bicubic缩至384；归一化使用SigLIP2的mean=std=(0.5,0.5,0.5)。关闭默认中心裁剪及路由在线像素增强，使TCP目标始终对应同一张图。专家与路由分别在各自输入分辨率运行，归一化不混用。

编码器固定选`timm`已支持的`vit_base_patch16_siglip_384.v2_webli`，加载官方SigLIP2 Base/16-384权重，取池化特征。共享层为`特征→128→ReLU→Dropout(0.2)`，接两个三维输出支路：主支路输出专家正确性logits a，辅助支路输出TCP logits b。两个任务共同更新共享层；推理按主支路分数排序，TCP支路可从部署产物移除。

固定损失为：`L = mean_i {w(y_i) × [mean_j BCEWithLogits(a_ij,c_ij) + 0.1 × mean_j (sigmoid(b_ij)-t_ij)^2]}`。类别权重只由526个路由训练来源的频次确定，并使4734张训练图的平均权重为1；两阶段使用同一权重。全对／全错图在全量阶段都参与BCE与TCP学习。本轮不叠加margin排序、唯一正确beta加权、温度拟合或扰动稳定率目标。该组合是借鉴[多专家独立正确性建模](https://proceedings.mlr.press/v206/verma23a.html)及[ConfidNet的TCP连续监督](https://proceedings.neurips.cc/paper/2019/hash/757f843a169cc678064d9530d12a1881-Abstract.html)形成的本项目配方，收益由本轮验证确认。

| 阶段 | 样本与可训练部分 | 固定训练参数 |
| --- | --- | --- |
| 阶段1，5轮 | 使用新矩阵中一／两个专家答对的训练图；冻结全部SigLIP2，训练共享层及两支路 | AdamW，lr=1e-3，weight decay=1e-4，有效batch64；可缓存当前冻结SigLIP2特征 |
| 阶段2，12轮 | 从阶段1最佳权重开始，使用全部4734张；解冻最后两个Transformer block、末端norm/fc_norm与注意力池化，训练共享层及两支路 | tail/head学习率1e-6／1e-4，weight decay=1e-4，batch16×累积4，有效batch64，16-mixed；直接读取图像前向 |

两阶段分别使用余弦调度，学习率末值为各组初值的0.1；阶段切换时新建优化器与调度器。其余SigLIP2层冻结并保持eval；阶段2不能使用阶段1缓存代替图像编码。阶段1若没有正确性存在差异的图，直接以初始化路由进入全量阶段，并在报告记录该事实。

每轮以主支路选一个专家，取该专家保存的验证预测，累计完整3258张场景验证的五类混淆矩阵计算Macro-F1。阶段1最佳权重初始化阶段2，跨阶段维护同口径最高的全局best，完全相同保留较早轮；只需持久化best与last。辅助TCP回归误差只作诊断，不单独决定路由。当前类别加权输出解释为能力分数，校准情况另外报告。

### 6. 验证、部署与最终测试

验证报告逐模型列出三个专家与MAE在三场景三档并集、三个场景及九个强度切片的Macro-F1、Accuracy、逐类Precision/Recall/F1和混淆矩阵；原图362张单列。完整比较还需加入匹配本轮配方的pooled，当前该基线训练与评估待补齐，见上方基线核对。另列蓝藻存在性漏检率、各专家分配数、三个专家全错数、有正确专家却错选数，以及各支路的TCP误差、正确性AUROC、ECE和Brier分数。按既定并集Macro-F1选模，同时在报告明确暗光、少数类和原图表现的取舍，不根据报告追加搜索。

部署流程为`RGB→SigLIP2路由→主支路argmax→执行所选一个专家→五分类＋存在性结果`，主支路精确并列时按固定专家顺序打破。一次真实单图验收须记录执行专家数=1；pooled、TCP真值、其他专家输出均不参与在线选择。存在性输出来自所选专家，阈值0.5，分类类别继续取五类argmax。

保存配置、来源划分、三档参数、依赖、代码提交、权重与最佳轮次后冻结版本，再仅对seed42的541个测试来源做一次完整评估；报告原图与九个场景强度切片。43/44训练结果不参与本轮选择，路由及统一测试保持暂停。测试结果用于报告本版表现，后续改法另起版本。

### 7. 复用现有代码与训练恢复

方案阶段核对的目标为R740 `hhu-lab-3090-tsk:/home/tsk/projects/cyanobacteria_mae`，当时main为`3012b344cc16a0a2fb341125ecd6e961c5f526ae`。随后提交`9e32e55`已实现下表中的三档构建、E0增强策略、分类SigLIP2部分微调、TCP双支路和路由完整轮恢复，并启动上述队列。主工作区`tools/luna_annotation`的其他改动保持原样。

| 位置 | 复用与必要改动 |
| --- | --- |
| `scripts/prepare_classification.py`及`data/components/mechanism_transforms.py` | 复用既有四份原图清单、参考图和三档变换；扩展分类构建循环与包含强度的ID，不重新划分或重扫新增图库 |
| `data/classification_datamodule.py`、`models/classification_module.py`、`train.py`与既有Hydra配置 | 复用分类模型、权重统计、优化器、指标及完整epoch恢复；原图E0契约补用上述ID规则，增加Gamma／仅几何增强策略；专家直接复用`init_weights`加载E0网络权重 |
| `classification_mae.py` | 复用三专家预测、独立BCE、指标汇总与单专家推理；矩阵、报告及成本汇总均只消费三个专家，去掉本版对pooled的强制访问；增加SigLIP2双支路、图像微调阶段及完整轮恢复。冻结边界移植`experiments/router-ties-code-20261007/train_adapted_router.py`已核实的末两block／norm／注意力池化逻辑，输入改用本轮全画幅 |
| `scripts/run_classification_pipeline.py` | 复用阶段状态、日志和逐模型串行执行；本版顺序为E0、三专家、矩阵、路由、验证，成功后自行退出；测试作为冻结后的独立阶段 |

复用现有Lightning／Hydra专家训练入口和路由显式训练循环，不另建训练框架。正式实施在R740独立主题工作树完成，A100使用冻结源码副本；运行数据放在新的Git外目录`/data1/tsk/cyanobacteria_mae/classification-mae-seed42-v2-20261111/`，保留旧版数据和产物。新路由产物记录输入预处理、编码器身份、双支路格式与专家绑定；现有旧版加载路径继续可读。

专家每完整epoch保存best与last恢复点。现有路由`train_head`只有内存最佳记录，本版须在每个完整路由epoch验证后写last，保存编码器、共享层、两支路、当前阶段／轮次、优化器、调度器、AMP、RNG及全局最佳记录；best保存跨阶段最高Macro-F1的网络权重、阶段和轮次，阶段2开始时保留阶段1的best。恢复前核对数据、三专家权重、预处理、编码器及训练配方，同阶段沿用完整状态，半轮中断从上一完整轮重跑；阶段切换仅继承阶段1选中权重并新建优化器和调度器。新专家初始化不继承E0优化器；专家变化、数据变化或编码器变化分别使对应矩阵／特征失效。

必要验收覆盖日期与来源隔离、三档ID唯一、原图E0契约生成、全对／全错梯度、辅助任务更新共享层、阶段2只更新指定层、阶段2中断恢复后仍保留阶段1全局best，以及单专家实际执行。实现时运行项目规定CPU回归，不增加方法对照。

### 8. 执行顺序与时间预算

实际启动后先完成场景构建和E0，再让可用GPU并行承担不同专家；每卡串行，专家全部完成后在一张可用卡上建立矩阵、训练路由并写验证报告。排队阶段只跟随状态，不重复启动已成功任务；训练失败则保留日志和最后完整恢复点，后续阶段等待。

固定上限为E0 60轮、每专家60轮、路由5＋12轮，专家按patience12提前停止。旧版三专家及路由头实测约11.16卡时；在轮数与吞吐不变的假设下，三档专家图像量约三倍，对应约33.5卡时，E0、SigLIP2、场景生成与矩阵另计。此处作为排程起点；以新数据的首个完整epoch实测分别外推，按实际空闲卡数及早停更新结束时间，不将两机排队和温控差异隐藏在单一工期承诺中。

**独立审阅：** 2026-11-11，`technical_design_reviewer`基于R740源码`3012b344`完成初审及受影响契约复审；原图ID、E0初始化复用和路由恢复修订后通过。该结论针对训练方案与仓库复用，训练效果由后续实际训练报告确认。

## 历史：seed 42 方案对齐与监督探索（2026-11-11）

以下保存本轮收敛前的比较、候选与既有结果；其中提及的对照不属于上面的单一训练方案。

### 专家与路由分别怎样对齐

以下保留11月11日启动前的对齐与讨论记录。当时新增训练仅为后述两个独立能力预测头；E0、三档专家和SigLIP2重训随后按上方完整配方入队。数据继续使用旧分类库中冻结的 3547 个来源，保持专家训练／路由训练／验证／测试的日期隔离，新增图片继续排除。

| 环节 | 分割最终方案 | 分类首轮实际方案 | seed 42 对齐配方 |
| --- | --- | --- | --- |
| 共同初始化 | V1 原图 Gamma 基线 E0，再初始化三专家及 pooled | 四模型分别从官方 ConvNeXtV2 权重初始化 | 先在 2118 个专家训练来源的原图上训练分类 E0；以原图验证 Macro-F1 选权重，再仅以权重初始化四个新 run |
| 场景强度 | 每来源、每场景弱／中／强三档 | 仅 medium 一档 | 三场景均生成弱／中／强，参考图继续限于专家训练来源；保持形态标签与像素几何 |
| 专家在线增强 | 几何变换 | 场景生成后仍随机调整亮度、对比度、色相与饱和度 | 专家及 pooled 只做几何变换，保留离线场景的光照、色彩条件 |
| 专家优化 | E0 起点，低学习率微调，60 完整 epoch／patience12 | backbone/head 为 2e-5／2e-4，冻结骨干2轮 | E0 保留分类基础配方；专家微调初始建议 4e-6／4e-5、冻结0轮，仍用60完整epoch／patience12及各自场景验证Macro-F1 |
| 路由输入 | 专家同一896中心ROI，SigLIP2 Base/16-384 | 分类全幅缩至224，冻结ResNet18 | 保留分类专家的完整画幅预处理，送入SigLIP2的384输入；使用其原生归一化 |
| 路由课程与可训练层 | 简单样本冻结头5轮，全量样本末端低学习率微调12轮 | 唯一正确样本起步，两阶段始终只训练MLP，30／40轮上限并早停 | 阶段1用正确性存在差异的样本冻结编码器训练头5轮；阶段2用全部路由训练图，解冻末两block及pool/norm训练12轮；初始tail/head学习率1e-6／1e-4，按实际验证Macro-F1选轮 |

分类继续使用五视图 ConvNeXtV2、五类与独立存在性输出。四模型的架构、初始化来源、微调配方统一，pooled 训练三场景并集；路由候选仍限三个专家。E0 的分类基础学习率为 backbone/head 2e-5／2e-4，类别权重只由专家训练来源统计；E0 的轻度 Gamma 配方在训练来源校准并保存。路由头阶段1学习率1e-3、阶段2为1e-4，有效batch64，SigLIP2阶段2末端学习率1e-6；以上为拟实施起点，沿用分割的5／12轮预算，实际分类收益由验证结果决定。

每场景三档时，专家训练每个场景6354张，pooled19062张；路由训练4734张，三场景验证3258张，原图验证362张另列。强度校准仅使用专家训练来源，校准后统一生成，验证／测试不按单图调节或过滤。当前小对照仍使用首轮 medium 数据，没有把拟生成的数据量写成已完成产物。

### 为什么调整“哪些专家答对”的监督

是否分类正确与本任务的目标直接相关。问题出在首轮使用的集合损失 `-α log(sum(q_j, j∈正确专家集合))` 与部署时 `argmax(q_j)` 的配合，以及 `β=4` 对唯一正确样本的额外放大。代码在 `classification_mae.py::correct_set_loss` 和 `train_head`，首轮冻结源码为 `a4c0b12`。

一个说明目标差异的分析例子：在某类无法进一步区分的图像特征中，A/B 同时正确的比例为60%，C唯一正确的比例为40%；暂取相同类别权重并去掉额外收益权重。集合损失允许 `q=(0.3,0.3,0.4)` 达到该条件下的最小期望损失，但单专家argmax会选正确率40%的C，A/B的正确率均为60%。加入首轮唯一正确乘5的权重后，该例的C最优概率升至约0.769。这是目标函数的构造例，实际下降的归因仍以真实对照为准。

首轮1578张路由训练图中，唯一正确190张、两个正确360张、全部正确797张、全部错误231张。旧阶段1只用190张；阶段2仅550张有非零选择梯度。分割最终课程使用最好与最差专家的差距，映射到分类正确性时，一对或两对正确的样本都具有选择差异，阶段1可覆盖550张。以上为派生图计数，来源仍只有526个，不把它们当独立采集样本。

**优先候选：三个独立的正确性预测输出。** 目标向量例如 `[1,1,0]`，使用逐专家 `BCEWithLogits`；三个sigmoid输出分别估计专家能力，允许同时较高或较低，推理取最高分并执行一个专家。类别权重由路由训练集固定，移除依赖“唯一正确”的beta加权。全对／全错图也参与能力估计，但其本身仍没有可挽回的相对选择收益。类别加权后，输出对应加权目标下的能力分数，不能直接称为未经偏置的真实正确概率；Macro-F1继续由验证集实际预测计算与选轮。

多专家正确性独立建模的依据见[Verma等，AISTATS 2023](https://proceedings.mlr.press/v206/verma23a.html)，其中研究OvA正确性估计和多专家选择。这里采用其独立正确性建模思路，保留本项目三专家、单专家执行的边界。

| 监督备选 | 判断 |
| --- | --- |
| 独立能力预测BCE | 首选下一版候选，监督与逐专家top1决策关系明确，已有下述seed42验证结果 |
| 按正确／错误差值进行成对排序 | 接近分割的相对优势监督，正确专家与错误专家组成训练对，并列保留；后续必要时作单独对照，全对／全错图无相对排序信号 |
| 用专家真实类别概率、交叉熵或Brier分数连续排序 | 提供更密集的代理信号，但与top1正确性存在分歧：A的真类概率0.36且其余均更低时答对，B的真类概率0.45而另一类0.50时答错，按真类概率或CE会更偏好B。置信度与校准也影响跨专家比较，因此暂不作为主监督 |

### 连续细分信号的补充候选（2026-11-11）

本人随后提出，分类正确性的0／1信号缺少IoU那样的细分程度，询问是否可以新增信号。BCE的损失及梯度连续，当前监督目标仍为二值；细分应补在专家质量的监督上。Jarvis优先建议保留正确性BCE，并增加同为正确或同为错误的专家间的margin辅助排序。该margin候选当时未训练，后续按本人要求收敛为上方单一BCE＋TCP完整配方。

定义概率形式的多分类margin：`m_j = p_j(y) - max[p_j(k), k≠y]`，其中y为真实类别。该分数位于[-1,1]，正值表示真实类别严格排第一，负值表示存在分数更高的错误类别；精确并列时沿用真实argmax结果确定正确性。它刻画模型分数的间隔，同一正确性内也有连续差异。多分类margin的经典思路见[Crammer与Singer](https://www.jmlr.org/papers/v2/crammer01a.html)，本方案采用上述概率形式。

| 例子 | 真类概率 | 最高错误类概率 | margin |
| --- | ---: | ---: | ---: |
| 答对，分数间隔较大 | 0.80 | 0.10 | +0.70 |
| 答对，接近分界 | 0.36 | 0.35 | +0.01 |
| 答错，接近分界 | 0.45 | 0.50 | -0.05 |
| 答错，分数间隔较大 | 0.05 | 0.90 | -0.85 |

本轮只读核对seed42的`router/seed42/performance_matrix.jsonl`：1578张路由训练图中，三专家正确性全相同的1028张均能由margin区分，间隔极差的中位数为0.1341；全部正确性相同的专家对共3634对，margin差均超过1e-6。1086张三场景验证图中，对应743张均可区分，中位极差为0.0970。231张三专家全错的训练图里，167张的真实类别排名也存在差异，可作无需比较置信度大小的离散补充信号。

此次另检查了按真实类别概率最高选择专家的离线规则：在本轮路由训练及三场景验证中，有正确专家可选的图均选到了正确专家；先前的概率反例在这两份实际矩阵中未出现。这些选择使用真实类别，只用于审查监督信号，部署路由仍仅根据RGB预测能力分数、执行一个专家。

拟比较损失为 `L = L_BCE + λ L_tie_rank`：主项仍使用三路类别加权正确性BCE；辅助项只取正确性相同、margin不同的专家对，用margin确定顺序，按绝对margin差加权softplus排序损失。归一化只由当前阶段训练子集确定，保留原类别权重来源。先固定比较λ=0与0.1，专家、图像特征、课程范围、训练预算和seed42保持一致，以三场景验证Macro-F1选轮，并同时查看暗光、少数类和存在性漏检。此项排序对预测分数的校准也有影响，输出继续按能力分数解释。

margin是连续的模型分数代理；其大小还受到置信度校准影响，参见[Guo等的校准研究](https://proceedings.mlr.press/v70/guo17a.html)。真正增加可测稳健性监督的后续候选是：对同一来源施加若干经训练样本确认保留形态的轻微扰动，统计每个专家的正确次数／扰动次数，得到如0.6、0.8、1.0的稳健正确率。它需要额外专家推理，且目标是该扰动分布下的稳定表现，因此暂放在margin与TCP对照之后。所有新信号均只在离线监督阶段使用真值，测试继续封存。

### 置信度学习的研究与现有输出核对（2026-11-11）

本人进一步询问置信度及相关研究。BCE头的输出本来就是连续的能力分数；新增连续标签的作用是提供更细的监督。专家的最大预测概率`MCP_j=max_k p_j(k)`、真实类别概率`TCP_j=p_j(y)`以及路由估计的专家正确性属于三种不同量：MCP在专家执行后直接可得，TCP依赖训练真值，正确性预测则可由独立RGB路由提前输出。

| 研究 | 原方法及与本项目的关系 |
| --- | --- |
| [Guo等，ICML 2017](https://proceedings.mlr.press/v70/guo17a.html) | 研究概率校准，提出实用的温度缩放。置信度0.8应与同类分数样本约80%的正确率对应；拟合参数须来自独立于专家训练的数据。单个专家的预测类别在正温度缩放后保持不变，跨专家的选择可能变化 |
| [Corbière等，ConfidNet，NeurIPS 2019](https://proceedings.neurips.cc/paper/2019/hash/757f843a169cc678064d9530d12a1881-Abstract.html) | 用TCP作为连续目标，以平方误差训练置信度网络，并与正确性BCE、排序等方法比较。原方法读取分类器特征；用于本项目时，需要改为RGB路由特征预测三专家TCP，以满足先路由再执行一个专家的约束 |
| [Verma等，AISTATS 2023](https://proceedings.mlr.press/v206/verma23a.html) | 直接研究多专家正确性概率及OvA校准，是当前独立正确性BCE的相关依据。本项目类别加权、有限数据和辅助损失的效果仍需单独比较 |
| [Ovadia等，NeurIPS 2019](https://proceedings.neurips.cc/paper/2019/hash/8558cb408c1d76621371888657d2eb1d-Abstract.html) | 比较分布变化下的不确定性估计，发现原分布校准效果会随变化恶化；本项目需分别检查暗光、弱对比、反光及日期差异下的分数表现 |

TCP会给出0.1、0.4、0.8等连续训练目标。ConfidNet讨论了TCP在`[1/K, 1/2]`区间内正确与错误分数仍可能重叠；本项目五分类即`[0.2, 0.5]`，因此保留正确性主任务。该研究与本轮实际输出核对，使TCP辅助学习值得与上一节margin候选并列比较。

本轮只读取已有seed42矩阵。对1086张三场景验证图，按各专家已保存的概率作选择，类别顺序及Macro-F1口径与现有路由一致；pooled继续仅作基线。温度缩放按专家分别在1578张`router_train`图上最小化未加权NLL，使用`softmax(log(p)/T)`，数值下限1e-30，T范围[0.05,20]，log(T)黄金分割60次；拟合温度依次为2.13969、1.45592、1.48177。验证集只用于报告，测试未读取。

| 选择规则 | 验证Macro-F1 | 验证Accuracy | 有专家答对却错选 |
| --- | ---: | ---: | ---: |
| 已训练BCE扩展课程路由 | 77.73% | 79.74% | 103 |
| 选最大预测概率MCP的专家 | 78.29% | 79.93% | 101 |
| 温度缩放后选最大概率的专家 | 78.52% | 79.93% | 101 |
| 选分布熵最低的专家 | 77.70% | 79.93% | 101 |
| 选预测第一／第二类概率间隔最大的专家 | 77.95% | 80.02% | 100 |

以上四条概率规则都需要先执行三专家，只作为使用完整专家输出的开发参照。MCP相对BCE路由的并集Macro-F1高0.56个百分点，其中暗光77.75%、弱对比80.61%、反光76.23%。这次温度缩放后三专家验证ECE（15个等宽分箱）分别从9.54%升至16.37%、5.84%升至8.56%、3.99%升至10.97%；因此记录为温度缩放选择规则，未将其描述为已改善验证校准。专家MCP识别正确／错误的验证AUROC依次为0.6654、0.7096、0.7017，分数仍有较多重叠。所有数值均来自开发验证，同一来源的三个场景不视为三次独立采集。

Jarvis建议将`BCE+TCP辅助`与`BCE+margin辅助`分别比较，保留现有BCE基线。TCP候选在路由共享隐藏层后增加三维sigmoid支路，以`p_j(y)`为目标用MSE训练；主支路继续预测三专家正确性，部署时取主支路最高分、执行一个专家。共享隐藏层参与训练，即便图像编码器冻结，辅助任务仍可影响主任务；特征、课程、预算和seed42保持一致。TCP支路的收益、与纯TCP选路的差异尚未实测，主候选先按验证Macro-F1、分场景和少数类表现评估，另列校准与错误识别指标。此次置信度讨论时仅完成研究和现有输出分析；随后本人要求先不做对照，BCE＋TCP已进入上方完整训练队列，margin候选未训练。

### 已完成的低成本监督对照

2026-11-11 10:03，两项预先指定的CPU训练已完成。复用seed42的3026行矩阵、冻结ResNet18特征和四个分类器；训练只用1578张路由训练图，1086张三场景验证图选轮，362张原图验证另列。沿用原30／40轮上限、1e-3／1e-4学习率、patience8；第一项仅更换为类别加权BCE并移除beta4，第二项再将阶段1扩至正确性有差异的550张。专家、特征、类别顺序和数据归属保持一致。

| 验证范围 | 旧集合损失 | BCE，阶段1仍唯一正确 | BCE，阶段1含一／两个正确 | pooled |
| --- | ---: | ---: | ---: | ---: |
| 三场景并集Macro-F1 | 75.59% | 76.40% | **77.73%** | 75.82% |
| 原图Macro-F1 | 74.87% | **79.03%** | 76.26% | 74.58% |
| 暗光Macro-F1 | **77.51%** | 67.89% | 73.63% | 76.64% |
| 弱对比Macro-F1 | 78.76% | 80.45% | **81.65%** | 77.38% |
| 反光Macro-F1 | 71.02% | **78.43%** | 77.05% | 73.31% |

第二项的并集Macro-F1较旧路由提高2.14个百分点、较pooled提高1.92个百分点；Accuracy为79.74%，旧路由79.01%、pooled77.90%。有专家答对却错选的数量由111降为103，全部专家均错仍为117；存在性漏检率由2.27%降为1.91%。原图Accuracy仍为76.52%，其Macro-F1变化来自类别间错误分布改变。暗光Macro-F1较旧路由低3.88个百分点，其中片状堆积只有7张，正确数从5变4，片状F1也下降；因此按有整体收益、仍有暗光取舍的候选表述。

两项所选阶段轮次分别为0／1、9／4，CPU头训练分别0.68／1.08秒，不含已完成的专家推理与特征抽取；旧路由在GPU训练，新头在CPU训练。结果属于同一seed、同一验证集上的开发对照；BCE替换与beta移除同时发生，第二项还改变阶段1样本范围，不将全部收益单独归因于某一项修改。测试集未读取。

源码提交 `3012b344cc16a0a2fb341125ecd6e961c5f526ae`：新增可选正确性BCE与课程范围，默认旧训练行为保留，比较入口为 `scripts/compare_classification_router_objectives.py`。项目要求的CPU检查26项通过、4项GPU检查未选中，其中新增检查覆盖全部正确／全部错误样本的BCE梯度。数据目录下 `router/seed42-bce-comparison-20261111/` 保存两个候选各自的 `router.pt`、验证逐图预测、曲线记录与 `comparison_report.json`；状态为success，日志为 `logs/seed42-bce-comparison-20261111.log`。

**当时建议（已由本轮完整方案替代）：** 曾建议比较margin与TCP辅助任务，再落实专家与SigLIP2对齐；本人随后要求先不做对照，当前收敛为上文BCE＋TCP单一训练方案。

## 原定实施计划（2026-11-09）

初始工期建议为“两周首轮验证，一周复现与正式测试”，GPU 排队另计，并用首轮实测修正估算。下表保留当时的阶段拆分；11月10日首轮已完成，后续安排见上述执行进展。三个专家分别对应低照度与噪声、弱藻水对比、镜面反光干扰；pooled 是全部场景混合训练的独立基线，路由候选保持三个专家。

**规划起点。** 分类源码、旧权重兼容性与 4161 张全量复测已有[恢复记录](classification-recovery.md)；78.83% Accuracy、78.85% Macro-F1 是包含历史训练来源可能性的诊断结果。新实验从可追溯外部预训练权重初始化。首轮固定使用已有分类库中日期明确的 3547 张，614 张来源待查图片独立保留。新增原图按本人 2026-11-10 的说明排除本轮，资产位置与状态另见[项目数据记录](../cyanobacteria-water-bloom-vision.md#2026-11-09-新增蓝藻原图分享)。

实际实施位置是 `hhu-lab-3090-tsk` / R740 的 `/home/tsk/projects/cyanobacteria_mae`。计划核查时的本地最终分支为 `main`，基线提交 `5c2089782f10547e4c9f27079f1e92efa3ced651`，当时源码和配置覆盖分割，分类独立训练尚未迁入 Lightning/Hydra。后续在该主机的独立任务工作树实施，实际训练版本及合入情况见执行进展。

| 阶段 | 预计时间 | 工作与交付 | 完成条件 |
| --- | --- | --- | --- |
| 1. 冻结数据协议 | 第 1—2 天 | 逐图来源、类别/日期统计，专家训练、路由训练、验证、测试四份清单 | 同源及全部派生图只属于一个集合，明确五类覆盖与来源未知样本去向 |
| 2. 接入分类训练 | 第 2—3 天，可与盘点并行 | 恢复五视图分类模型，加入分类数据和模型模块，复用已有运行管理 | 短训练、验证、保存、显式恢复及指标计算可复现；新实验目录相互隔离 |
| 3. 构建完整三场景 | 第 4 天 | 全量分类场景数据、来源映射、参数说明及标签可辨性检查 | pooled 的每份清单等于三个专家对应清单的并集；生成规则固定 |
| 4. 训练四个正式模型 | 第 5—9 天，按实测调整 | 三专家与 pooled 的 seed 42 checkpoint、验证结果、逐图预测 | 同结构和训练配方，完整 epoch，明确选模集合与总计算量 |
| 5. 训练分类路由 | 第 10—12 天 | 离线性能矩阵、分类收益监督、两阶段课程训练及 MAE 推理 | 专家未用路由训练来源拟合；线上一张图只运行路由器和被选专家 |
| 6. 验证比较与导出候选 | 第 13—14 天 | 原图/三场景验证对比、错误归因、导出候选 | 明确下一步改专家还是路由，PyTorch/ONNX 一致性通过；测试集继续封存 |
| 7. 复现与正式验收 | 追加约一周，按实测调整 | 冻结方法后补 seed 43/44，随后执行统一测试 | 全部待比较版本先冻结，再一次性报告各 seed 的测试结果和端到端成本 |

表中第 6—7 行是原六步计划“统一测试与导出”的两个阶段，区分开发比较与最终成绩。原定两周首轮工期已由11月10日的实际完成记录更新；多种子复现按运行队列接续。

**数据怎么划。** 四份集合的初始目标比例为专家训练 60%、路由训练 15%、验证 10%、测试 15%，实际比例服从日期/采集批次隔离和类别覆盖。先统计每类独立来源数，再生成固定清单；不以精确凑比例拆散来源。当前片状堆积已知日期样本覆盖 17 天，具体统计见[恢复记录的本次补查](classification-recovery.md#2026-11-09-推进计划前的数据补查)。首轮采用直接留出的路由训练集，暂不增加交叉拟合与多套专家重训。

`source_id` 使用类别相对路径，日期从清单字段读取，同时支持 DJI 文件名和 EXIF 拍摄日期。训练入口不再从当前目录重新随机切分，也不只通过文件名判日期。同一原图、已知同源副本及全部增强变体共用分组。暂时无法确认来源的 614 张保持待查；追溯旧成绩的数据版本与新基线建设并行。

专家和 pooled 仅用“专家训练”集合更新权重；路由训练集合仅用于冻结专家离线生成监督及拟合路由；验证集合用于专家早停、路由选模及开发决策；最终测试不参与这些决定。专家权重变化后，重新生成对应路由监督、重训路由；保持一套固定专家与路由共同交付。独立留出或折外预测是避免上层模型学到训练内过度乐观表现的常用做法，本方案采用直接留出。[方法参考](https://scikit-learn.org/stable/modules/generated/sklearn.ensemble.StackingClassifier.html)

开发集先梳理带状/片状等主要混淆的标注边界，确定多种形态同图时既有标签的解释方式。对测试标签的检查按预先固定的标注标准进行，测试版本冻结后不根据模型输出修订。

**模型与工程怎么复用。** 第一版保留恢复记录中的 ConvNeXtV2 五视图结构、1024 输入、512 视图、五分类头及存在性头，保留原分类损失与预处理。原 notebook 及核验记录是提取分类实现的依据；本轮没有重新读取 notebook 原件或复做权重加载验收。

| 现有能力 | 本次改法及必要性 |
| --- | --- |
| `src/cyanobacteria_mae/train.py`、`utils/run.py`、Hydra 配置、Lightning Trainer | 复用日志、checkpoint、独立 run 和恢复验证；把现有分割专用的权重加载、mask 字段及增强说明交给对应任务提供，保持分割消费者兼容 |
| 已恢复分类 notebook | 提取模型和数据处理，新增分类 DataModule、LightningModule 及配置；它们分别承担分类样本语义和分类训练/指标，并接入已有 `cyano_contract / cyano_epoch_complete / cyano_rng` 恢复字段 |
| 历史 `mechanism_transforms.augment` | 复用不依赖 mask 的图像变换；场景 builder 中依赖前景比例/藻水差异的参考图筛选改为仅从专家训练来源人工筛选 RGB 参考图，冻结名单 |
| 既有 RGB 路由特征及 curriculum 代码 | 复用冻结 ResNet-18、三输出 MLP 与两阶段训练骨架；用分类全图预处理后缩到 224 的输入，替换分割中心裁剪、固定六日期检查、IoU 及唯一 winner 标签 |
| `src/cyanobacteria_mae/export.py` | 现有导出固定构造 DeepLab；增加分类对应的模型加载与输出契约，再做分类数值一致性验证 |

共享改动运行项目约定的 CPU 回归，分类补充有实际价值的验证：类别顺序、EXIF 日期隔离、同源派生图隔离、新 run 不继承旧最好成绩、恢复前后状态、并列正确/全错路由监督。短验证单独建 run，不计入正式成绩。

**场景与训练协议。** 三类场景对完整冻结数据生成，保留分类形态几何；以可见水华形态仍能识别为强度约束。在专家训练来源上审查形态可辨性，统一校准 medium 参数并冻结；随后对各集合应用相同生成规则，每个来源、每个场景保留一份，不按单张验证或测试图片调整强度或过滤。参考图也仅从专家训练来源选择并固定。完成整套数据及专家池后，用验证结果决定增强是否需要改进。

首轮训练沿用已确定的纯场景增强比较口径；原图单列为真实图像评测切片。分类数据独立编号、统计，不使用分割 V1 的 1200 张数据量推算。为控制首轮成本，每张来源图在每个场景生成 1 份，采用现有 `medium` 强度、固定随机种子；N 张来源共生成 3N 张，pooled 通过并集清单复用文件。完整覆盖全部冻结来源及三个场景，后续强度扩展由验证结果决定。

每个专家训练自己的场景，pooled 训练三场景并集；四个模型保持相同结构、外部预训练初始化、优化配方与完整 epoch 定义。专家按各自场景验证 Macro-F1 选 checkpoint；pooled 和路由按三场景并集验证 Macro-F1 选模，原图验证结果用于真实泛化诊断。固定最佳单专家也从三场景并集验证结果确定。Accuracy 和每类召回辅助判断。

初始训练上限建议 60 个完整 epoch、连续 12 轮验证 Macro-F1 未改善早停；这是本次建议，首轮实测后冻结配置。先完成一轮吞吐测量，校准 batch、累积和时间估算。单 GPU 单任务，GPU 空闲时再并发；报告每个模型及整个系统的 GPU 小时、实际样本处理量和参数存储。提前停止轮次不同会带来计算量差异，报告实际数值。

**分类路由怎么训练。** 每张路由训练图依次通过三个冻结专家，保存五类概率、预测类别、是否正确和存在性输出。路由输入来自单张图像的 RGB 特征；真实类别和全部专家结果仅用于离线监督。输出专家编号后，推理调用对应专家，返回五类概率和存在概率。

令正确专家集合为 `C(x)`，路由概率为 `q_j(x)`，专家正确性得分 `s_j` 为 0 或 1。保留收益定义 `Gain_Delta = 最大 s_j − 第二大 s_j`，将收益权重实际乘入分类集合监督：

`α(x) = w_y × (1 + β × Gain_Delta)`；

`L(x) = −α(x) / mean_stage(α) × log(Σ[j∈C(x)] q_j(x))`。

其中 `w_y` 由路由训练集合的类别频次固定，`mean_stage(α)` 在当前阶段有选择监督的样本上预先计算并固定；`β` 首轮沿用现有 curriculum 实现的默认值 4，在开发阶段调整并冻结。多个专家答对时均是合法答案；唯一答对的样本 `Gain_Delta=1`，两个答对时 `Gain_Delta=0`、仍保留基础损失。三个全对或全错的样本选择损失为 0，全错样本进入专家能力诊断。这样保留收益加权，同时避免把并列答案压成单一编号。

课程阶段 1 使用唯一答对的样本建立选择能力；阶段 2 低学习率遍历全量路由训练样本，按上述损失处理并列与无选择收益情况。阶段 1 若无可训练样本，直接进入阶段 2 并记录原因；全部样本都没有选择收益时停止梯度训练，先回到专家池诊断。阶段轮数由验证表现确定，整个系统按实际五分类 Macro-F1 选路由 checkpoint。类别加权正确选择是训练代理目标，最终优劣由真实分类指标判断。

**怎么判断下一步。** 在验证集分别看原图、三个场景和五个类别，固定比较 pooled、按验证 Macro-F1 选定的单专家、实际 MAE，以及专家池的 oracle 正确覆盖率。Oracle 指至少一个专家分类正确的样本比例，是同一专家池的 Accuracy 上界；Macro-F1 按实际预测单独报告。[Oracle 定义](https://deslib.readthedocs.io/en/latest/modules/static/oracle.html)

- 三专家集中在相同样本上出错：优先检查标签、场景强度和专家学习；关注目标类别是否获得新的正确覆盖。
- 专家已经有明显互补，实际 MAE 仍错选：优先改路由监督、输入特征和课程训练。
- 增强图有收益、原图表现下降：检查模拟场景与真实场景的差异，在开发集迭代数据协议。
- MAE 在关心的类别和场景上优于 pooled：冻结方法、补种子，再做正式测试。

正式报告以 Macro-F1 为主，同时给 Accuracy、逐类 Precision/Recall/F1、混淆矩阵、存在性漏检、相对 pooled 的差值，以及 Accuracy 距 oracle 的差距。存在性头沿用其独立输出，阈值在开发阶段固定。端到端性能包括路由、特征处理、所选专家和必要的权重切换，报告显存、延迟及模型存储。公开一次完整冻结比较后，后续方法调整将该已打开测试集视为开发证据。

**本轮数据范围（2026-11-10 确认）。** 汤少坤明确要求：“今天新增的图片不要管，用之前已有的。”本轮训练、路由训练、验证与测试均沿用原有分类库及已冻结清单；新增图片保持现有存放状态，其标注及外部测试支线移出本轮。当前运行的全部 3547 个来源均来自 `/data1/tsk/cyanobacteria_mae/蓝藻-分类/cls_dataset`，已核对四份原图清单，没有使用新增数据。[本人说明](conversation://codex/01a1c09d-31c0-7da0-857c-86051e06d412)

**交付物。** 固定数据与来源清单、三场景数据说明、三个专家与 pooled 权重、路由权重、统一推理入口、逐图结果和对比报告。导出包含类别顺序、预处理、存在性阈值和来源版本；在开发验证图上检查 PyTorch 与 ONNX 的数值和类别一致，再随最终测试一并交付。

**审阅状态。** 2026-11-09，经独立 `technical_design_reviewer` 初审及定向复核，修订稿通过；收益加权、验证/测试时序、场景参考图选择、EXIF 分组和完整 3N 生成口径已核对一致。该结论针对计划设计；训练与运行验收按上述实施阶段执行。

## 执行进展

**seed 42 的完整链路已于 2026-11-10 13:05（Asia/Shanghai）完成。** 数据协议、完整三场景、四个正式模型、四份 ONNX、统一表现矩阵、两阶段分类路由和实际单专家推理均已产生成功产物。三场景并集验证 Macro-F1：MAE `0.755918`、pooled `0.758153`，MAE 低 `0.224` 个百分点。方法已冻结，接续多种子复现，最终测试继续封存。

正式流水线于 2026-11-09 23:32（Asia/Shanghai）启动，首个 `dark_shadow` 专家在 11 月 10 日 02:46 完成 22 个完整 epoch 并早停，选中第 10 轮权重。该权重在低照度验证切片的 Macro-F1 为 `0.810491`、Accuracy 为 `0.817680`。

首模型 CSV 共记录 22 轮，完整 epoch 壁钟合计 `11392.42` 秒，约 `3.16` 单卡小时，包含数据读取与验证，未计初始化和 checkpoint 写盘；累计处理 `46596` 张训练图、`232980` 个网络视图。正式最佳权重位于 `runs/seed42/dark_shadow/checkpoints/best.ckpt`，manifest 状态为 `success`。

11 月 10 日 07:35（Asia/Shanghai），`low_contrast` 专家在 R740 完成 33 个完整 epoch 并早停，选中第 21 轮权重。该权重在弱对比验证切片的 Macro-F1 为 `0.824288`、Accuracy 为 `0.828729`。CSV 完整 epoch 壁钟合计 `16948.25` 秒，约 `4.71` RTX 3090 单卡小时，累计处理 `69894` 张训练图、`349470` 个网络视图，计时范围与首模型相同。正式最佳权重位于 `runs/seed42/low_contrast/checkpoints/best.ckpt`，为 `1090924276` 字节；manifest 为 `success`，已补齐 GPU 0 型号与 UUID，保留完整恢复权重。对应 ONNX 也已成功导出。

11 月 10 日 08:48（Asia/Shanghai），`glare_wave` 专家在 A100 GPU 0 完成 32 个完整 epoch 并早停，选中第 20 轮权重。选中轮次在反光验证切片的 Macro-F1 为 `0.835717`、Accuracy 为 `0.842541`，两值取自该轮 CSV 验证记录；manifest 中的 `metrics` 保存最后一轮结果。完整 epoch 壁钟合计 `11849.75` 秒，约 `3.29` A100 单卡小时，累计处理 `67776` 张训练图、`338880` 个网络视图。best 与 last checkpoint 均为 `1090918196` 字节，已导回 R740，保留 A100 原始 manifest，并补齐设备来源记录。对应 ONNX 已成功导出。

同日，`pooled` 在第 18 个完整 epoch 早停，选中第 6 轮权重。选中轮次在三场景并集验证集的 Macro-F1 为 `0.758153`、Accuracy 为 `0.779006`，均取自第 6 轮 CSV。完整 epoch 壁钟合计 `21403.29` 秒，约 `5.95` A100 单卡小时，累计处理 `114372` 张训练图、`571860` 个网络视图。best、last 和第 6 轮换卡恢复 checkpoint 各为 `1091267508` 字节，完整 run 已于 12:55 回传 R740；原始 A100 manifest 和第 1—6 轮 GPU 1、第 7—18 轮 GPU 0 的设备历史均保留。三个专家上述成绩各取其对应场景验证集，pooled 取并集验证集；同一集合上的比较见下方 seed 42 验证表。

来源已按 84 个拍摄日期隔离，实际固定划分如下。日期来自恢复清单中的文件名和 EXIF；614 张日期未知图独立排除。旧分类领域权重不用于初始化新实验。

| 集合 | 来源图数 | 日期数 | 每场景图数 | 三场景并集图数 |
| --- | ---: | ---: | ---: | ---: |
| 专家训练 | 2118 | 47 | 2118 | 6354 |
| 路由训练 | 526 | 14 | 526 | 1578 |
| 验证 | 362 | 10 | 362 | 1086 |
| 封存测试 | 541 | 13 | 541 | 1623 |

三个 `medium` 场景分别覆盖全部 3547 个来源，共 10641 张 RGB 增强图；pooled 复用三个场景文件的并集清单。弱对比参考图从专家训练来源中筛出并目视选定 6 张。场景生成先将完整图像最长边缩放至 1024，再施加变换，分类 DataModule 反射填充至 1024，保留完整画幅。

2026-11-10，Jarvis 另抽查每类两个不同日期、共 10 个专家训练来源的原图与三场景对照。所看样本中带状边界、片状区域与堆积边缘仍可见，未观察到整幅遮盖或几何改写，保留当前 medium 参数。部分原图的水华本来就细小、稀疏，留作后续错例分析线索，未修改标签。抽样清单、观察及两张对照图保存在任务数据目录的 `reports/scene-training-samples.json` 和 `reports/scene-training-samples-{1,2}.jpg`；该观察的范围限于上述训练样本。

分类已迁入现有 Lightning/Hydra 训练入口，保留 notebook 的 ConvNeXtV2 Base 五视图、注意力及最大池化融合、五类与存在性双头。四模型统一采用 `batch 2 × accumulate 6`、混合精度、梯度检查点、最多 60 个完整 epoch、Macro-F1 早停 patience 12。正式训练使用官方 `convnextv2_base_22k_384_ema.pt`；冻结 ResNet-18 路由编码器使用本地可追溯 ImageNet 权重。

2026-11-10，`hhu-lab-a100-zhoujunyu` / `amax` 的 GPU 0（A100 80GB）开始训练 `glare_wave`，R740 的 RTX 3090 GPU 0 同时承担 `low_contrast`，后者已于 07:35 完成。06:54（Asia/Shanghai），`pooled` 已提前在 A100 GPU 1 并行启动。启动前三次查询的 GPU 1 计算利用率均为 0%，现有两个服务合计占用 `15587 MiB`；本次训练 CUDA 分配器上限设为设备显存的 20%，保留两个服务进程。启动后确认 pooled 已实际执行训练 step，服务 PID 和显存占用保持原值。

A100 使用固定源码提交 `9b7383a1a3712a1ba2f068019af6afec8a2db890` 的训练副本，独立 Python 3.10.19 环境通过 `uv sync --frozen` 安装锁定依赖，Torch、Torchvision、Lightning、Hydra、Albumentations、timm 版本与 R740 一致。pooled 使用相同固定数据与训练配方，显存限额作为运行资源记录单列。

11 月 10 日的负载核查中，两张 A100 的计算占用接近满载、温度均为 85°C，`SW Thermal Slowdown` 均为 `Active`；GPU 0 的两次核心频率读数为 990／870 MHz，GPU 1 为 420／660 MHz。该状态表示温控正在限制频率，解释见 [NVIDIA 文档](https://docs.nvidia.com/deploy/nvidia-smi/index.html)。当时反光完整 epoch 约 394 秒，pooled 约 1706 秒。反光结束后的复查中，GPU 1 仍为 84—85°C、核心频率一度为 465 MHz，pooled 吞吐约 `1.95 step/s`；GPU 0 已空闲。

09:02（Asia/Shanghai），pooled 完成第 6 轮后，保留独立完整检查点 `checkpoints/resume_after_gpu1_epoch6.ckpt`，确认完整 epoch、训练契约、优化器、调度器、AMP 与 RNG 状态齐全，再结束本任务的 GPU 1 控制器和训练进程，按原配方在 GPU 0 续训。日志已记录 `Restored all states`。换卡后第 7 轮耗时 `1123.54` 秒，约 `18.73` 分钟；换卡前第 6 轮为 `1677.46` 秒，约 `27.96` 分钟，这两轮实测耗时相差约 `33.0%`。第 7 轮验证 Macro-F1 为 `0.734955`，当时最佳仍为第 6 轮的 `0.758153`。

迁移时第 6 轮的 CSV／TensorBoard 计时未持久化，控制台保留 `CLASSIFICATION epoch=6 seconds=1677.46`。已按这条实测记录向旧进程的 CSV 补入该轮计时，精度为 `0.01` 秒；原 CSV 保存在同目录 `metrics.before-epoch6-timing-recovery.csv`，来源、恢复时间与精度记录在 run 目录的 `timing_recovery_epoch6.json`。第 1—7 轮计时现已齐全。模型 manifest 保存 GPU 1 第 1—6 轮、GPU 0 第 7 轮起的 `hardware_history`，原有 GPU 1 服务保持运行。现有 `Trainer.fit(..., ckpt_path=...)` 恢复模型、优化器、调度器及 AMP 状态，本项目另恢复 RNG 并严格核对完整 epoch 和训练契约。[Lightning 2.5.6 说明](https://github.com/Lightning-AI/pytorch-lightning/blob/2.5.6/docs/source-pytorch/common/checkpointing_basic.rst)

A100 任务根目录为 `/home/zhoujunyu/tsk-classification-mae-20261110`，其中 `code/` 保存固定源码，`environment/` 为独立环境，`data/` 保存场景副本和两个训练 run。复制了 10641 张场景图及对应参数记录，清单只调整 `image` 路径，来源 ID、日期分组、标签、集合归属与增强种子保持原值；副本说明在 `data/replica_manifest.json`。原图验证、路由与最终结果汇总仍在 R740。提交 `3eed02b` 已合入 R740 本地 `main`，验证报告的计算成本逐模型保存主机、显卡及训练源码版本；提交 `330c511` 另将 run 中的 `hardware_history` 带入成本报告，保留换卡前后的设备和轮次。完整 epoch 耗时按各自设备记录，总量为不同设备实际卡时之和。

提交 `a4c0b12` 已合入 R740 本地 `main`，补齐系统成本统计。实际路由头训练耗时 `3.071` 秒；三专家完整 epoch 加 CUDA 路由头训练合计 `11.165` 单卡小时，累计处理 `184266` 张专家训练图。pooled 为 `5.945` 单卡小时；四个分类器完整 epoch 合计 `17.109` 单卡小时，累计处理 `298638` 张训练图。三个最佳完整训练 checkpoint 加 `router.pt` 共 `3317807702` 字节；该数值的范围不含 last、备份和 ONNX。卡时按各自硬件实测相加，口径含完整 epoch 的数据读取及验证，不含初始化、checkpoint 写盘和未完成尝试。

三专家离线表现矩阵另耗时 `427.706` 秒，pooled 的同范围矩阵耗时 `136.835` 秒；每个分类器均处理 `3026` 张路由训练及验证图。将这些实测矩阵耗时与上述主训练相加，MAE 为 `11.284` 单卡小时，pooled 为 `5.983` 单卡小时。该口径仍将模型加载、初始化、checkpoint 写盘、冷启动样例和最终测试单列；矩阵计时从分类器加载完成后开始。首次冻结 RGB 特征提取壁钟为 `162.885` 秒，单独记录在 `pipeline/router_features.json`。

三专家加路由共有 `283801176` 个参数，float32 参数共 `1135204704` 字节；单图实际运行的路由与选定专家合计 `102095434` 个参数。pooled 为 `90852871` 个参数、`363411484` 字节。参数大小与包含优化器等恢复状态的完整 checkpoint 大小分别报告。

分类 MAE 已完成 `3026` 行统一表现矩阵，覆盖 `1578` 张路由训练场景图、`1086` 张三场景验证图和 `362` 张验证原图。冻结 ResNet18 特征与分类正确集合监督的两阶段 MLP 选中轮次为 `[11,13]`；验证集选定的固定最佳单专家是 `glare_wave`。提交 `8ac7cb7` 的错误归因已实际写入报告与逐图结果。

### seed 42 验证结论与方法冻结

以下为11月10日旧medium版seed42的完整跨场景验证表，11月11日16:56直接读取R740既有`router/seed42/validation_report.json`，未重新推理。三个场景各362张，并集1086张；原图362张单列。该表MAE为当时两阶段正确集合监督版本，与后续BCE课程路由及当前v2分别记录。

Macro-F1（%）：

| 模型 | 原图 | 暗光 | 弱对比 | 反光 | 三场景并集 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Baseline（pooled） | 74.58 | 76.64 | 77.38 | 73.31 | 75.82 |
| 暗光专家 | 54.88 | 81.05 | 70.50 | 51.62 | 67.11 |
| 弱对比专家 | 78.63 | 63.16 | 82.43 | 72.92 | 73.84 |
| 反光专家 | 82.29 | 67.47 | 78.68 | 83.57 | 77.33 |
| MAE | 74.87 | 77.51 | 78.76 | 71.02 | 75.59 |

Accuracy（%）：

| 模型 | 原图 | 暗光 | 弱对比 | 反光 | 三场景并集 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Baseline（pooled） | 75.97 | 78.18 | 78.73 | 76.80 | 77.90 |
| 暗光专家 | 56.91 | 81.77 | 72.10 | 52.21 | 68.69 |
| 弱对比专家 | 78.45 | 74.03 | 82.87 | 75.41 | 77.44 |
| 反光专家 | 81.77 | 75.69 | 80.11 | 84.25 | 80.02 |
| MAE | 76.52 | 80.11 | 81.77 | 75.14 | 79.01 |

三场景并集MAE比pooled低0.224个百分点，反光场景低2.295个百分点；原图、暗光、弱对比分别高0.285、0.864、1.377个百分点。下述统计保留原始精度。

三场景并集的 MAE Accuracy 为 `0.790055`，pooled 为 `0.779006`；专家池 oracle 正确覆盖率为 `0.892265`。MAE 的 `228` 个错误中，`117` 个是三个专家全错，`111` 个是有专家答对但路由选错；其中反光切片有 `48` 个错选。并集存在性漏检率为 MAE `0.022700`、pooled `0.015532`。逐类 Precision/Recall/F1、混淆矩阵、路由分配和逐图错误保存在 `router/seed42/validation_report.json` 与 `validation_predictions.jsonl`。

路由训练来自 `526` 个来源、`14` 个日期；`1578` 张派生图中，`190` 张唯一专家答对，`360` 张两个专家答对，共 `550` 张提供选择信号。原 MLP 有 `66051` 个参数，训练损失下降时验证损失升高，出现小样本过拟合迹象。因此在保持专家、数据、损失与训练日程冻结的条件下，仅比较两个预先指定的线性路由头：原始特征线性头并集 Macro-F1 为 `0.726557`，只在路由训练集合拟合标准化的线性头为 `0.740646`。两者均低于原 MLP，保留原方法，不继续搜索超参数。候选记录在 `router/seed42-head-comparison/comparison_report.json`；特征缩放与小数据正则化的实践依据见 [scikit-learn 官方文档](https://scikit-learn.org/stable/modules/neural_networks_supervised.html#tips-on-practical-use)。

方法冻结记录为 `pipeline/method_freeze.json`：保持现有三场景文件、来源分组、训练配置、正确集合损失、两阶段 MLP、验证选模规则及存在性阈值 `0.5`，补 seed 43/44 后统一报告实际差值。多种子训练源码固定为 `a4c0b1241c5fe602f7c066907991602dd703d89c`，R740 分配两个 seed 的暗光与弱对比，A100 分配反光与 pooled；每张卡串行执行，运行状态分别写入 `multiseed_r740_state.json`、`multiseed_a100_state.json`。新增图片继续排除。全部比较版本冻结后再打开测试集。

11 月 10 日 13:23（Asia/Shanghai），两机多种子队列已实际进入训练：R740 控制器 PID `2420544`、首个训练进程 `2420690` 正在跑 seed 43 暗光；A100 控制器 PID `330718`、训练进程 `330759` 正在跑 seed 43 反光。R740 使用原任务工作树，A100 使用独立冻结执行副本 `/home/zhoujunyu/tsk-classification-mae-20261110/code-multiseed/`，均为干净提交 `a4c0b12`。启动器首个尝试因读取版本字段名称错误在训练开始前退出，修正后启动上述进程，未产生额外训练轮次。

14:17，已将 seed 42 的冻结 RGB 特征复制至 seed 43/44 的路由缓存目录，每份 `6365729` 字节；三者共用同一批有序图像和固定 ResNet18，实际使用时仍核对图像顺序与预训练权重身份。复制使用独立文件，逐 seed 的专家预测仍由各自权重生成。复用记录追加在既有 `pipeline/router_features.json`，最终汇总同时保存离线矩阵耗时、整套参数量和单图实际运行参数量。

**多种子正式模型进展。** 11 月 10 日 15:51，seed 43 暗光正式训练成功，R740 队列自动进入弱对比，训练子进程为 `2935481`。15:56，seed 43 反光也训练成功，A100 自动进入 pooled，训练子进程为 `396277`；回传控制器随后开始导入反光 run。20:00，seed 43 弱对比训练成功，R740 自动进入 seed 44 暗光，训练子进程为 `3801466`。23:18，seed 44 暗光训练成功，随后自动进入 seed 44 弱对比，训练子进程为 `314032`。

23:29，seed 43 pooled 训练成功，A100 自动进入 seed 44 反光，训练子进程为 `648270`。23:32，pooled 已成功回传 R740，seed 43 四个分类模型的权重全部就位。下表只列已完成的模型；F1 与 Accuracy 取各自选中轮次的验证集，pooled 使用三场景并集，其余模型使用各自场景。耗时合计完整 epoch，沿用上文口径。

| seed / 模型 | 完成 / 选中轮次 | Macro-F1 | Accuracy | 完整 epoch 卡时 | best / last 各字节数 |
| --- | --- | ---: | ---: | ---: | ---: |
| 43 / 暗光 | 18 / 6 | 0.770511 | 0.762431 | 2.410 | 1090921204 |
| 43 / 弱对比 | 29 / 17 | 0.825117 | 0.834254 | 4.056 | 1090924276 |
| 43 / 反光 | 25 / 13 | 0.805842 | 0.817680 | 2.505 | 1090918196 |
| 43 / pooled | 25 / 13 | 0.801057 | 0.793738 | 7.499 | 1091267508 |
| 44 / 暗光 | 24 / 12 | 0.807884 | 0.803867 | 3.235 | 1090921204 |

上表五个模型均使用干净提交 `a4c0b12`。seed 43 暗光与弱对比使用 R740 RTX 3090 GPU 0，设备历史分别覆盖第 1—18 轮与第 1—29 轮；seed 44 暗光使用同一设备，覆盖第 1—24 轮。seed 43 反光与 pooled 使用 A100 GPU 0，设备历史均覆盖第 1—25 轮；两者回传时均保留原始 `a100_run_manifest.json` 与设备历史，本地权重路径已调整。R740 上这些模型各自的 `run_manifest.json` 均为 `success`，正式权重位于同目录 `checkpoints/{best,last}.ckpt`，best 与 last 文件均已实际保存。其余多种子任务继续执行，最终测试仍封存。

实际单图推理已成功：验证原图 `带状/DJI_20250408140617_0055_V.jpeg` 被路由到暗光专家，执行分类专家数量为 `1`，预测为带状。该次包含加载权重的冷启动耗时 `12.036` 秒，CUDA 峰值分配 `1016297984` 字节；这是一次冷样本记录。输出在 `router/seed42/inference_example.json`。

训练等待期间，分类 ONNX 分支已接入既有 `cyanobacteria_mae.export`，提交 `cf99aec37c669de38a91affe1682659437e03265` 已合入 R740 本地 `main`。导出保留固定 1024 输入及动态 batch，内嵌类别顺序、预处理、存在性阈值和选中 epoch；提交 `a4c0b12` 另在模型元数据与数值报告中保存 `training_source`，记录实际训练提交、分支和源码是否有未提交修改。使用每类一张 `val_original` 图，以 batch 1／2 比较 PyTorch 和 ONNX Runtime 的概率及分类／存在性决策，通过后发布模型与数值报告。ONNX Runtime 1.19.2 及缺失依赖已安装到任务数据目录的 `export-runtime/`，共享训练环境未改变。

2026-11-10 12:57（Asia/Shanghai），CPU 自动导出队列完成全部四个分类模型的导出及数值／决策一致性检查，状态为 `success`。产物位于 `exports/seed42/{模型名}.onnx`，对应 `.onnx.validation.json` 均为 `success`：

| 模型 | 选中 epoch | 训练提交 | ONNX 字节数 | 最大概率绝对误差 |
| --- | ---: | --- | ---: | ---: |
| `dark_shadow` | 10 | `a58bb492` | 363713835 | `2.682209e-7` |
| `low_contrast` | 21 | `9b7383a1` | 363713836 | `7.748604e-7` |
| `glare_wave` | 20 | `9b7383a1` | 363713834 | `3.576279e-7` |
| `pooled` | 6 | `9b7383a1` | 363713829 | `4.768372e-7` |

四个模型均使用同一组 5 张验证原图、batch 1／2 检查，PyTorch 与 ONNX 的概率、分类及存在性决策一致，未打开最终测试。导出队列通过现有 `--sample-image` 参数显式传入 R740 上的这些图像，适配 A100 checkpoint 保留的原训练路径，已成功导出的产物按其数值报告复用。状态在 `pipeline/export_state.json`，逐模型日志为 `logs/export_{模型名}.log`；导出全程使用 CPU。

前三个模型的元数据补充保留上述数值检查结果，模型图和权重未改；pooled 在正式导出时直接写入训练版本。四个模型均记录为干净训练源码。前三份原 ONNX 与报告保存在各自的 `.before-source-metadata` 备份，操作记录在 `logs/export_queue.log`。

同日，提交 `9b7383a1a3712a1ba2f068019af6afec8a2db890` 已合入 R740 本地 `main`：流水线支持 `--seed`，各 seed 的目录、锁与日志独立，路由随机种子同步传入；统一评估复用保存的路由和专家权重、验证集选定的最佳单专家，输出原图、三场景及逐图结果。`classification_mae evaluate` 默认评估验证集，方法与全部比较版本冻结后再显式运行 `--split test`。新定向 CPU 检查两项通过；seed 43/44 已进入上述训练队列，最终测试尚未运行。

**源码与恢复入口。** 实际开发仍在 R740；本次独立工作树 `/home/tsk/projects/worktrees/cyanobacteria_mae/classification-mae-20261109`，分支 `user/tangshaokun/classification-mae-20261109`，启动版本 `a58bb492da906679f2329bc14db10478b288017c`，基于 `main@5c2089782f10547e4c9f27079f1e92efa3ced651`。该实现已快进合入 R740 本地 `main`，主工作区其他标注工具修改保持原样。R740 训练继续使用该工作树和主项目已验证的 Python 环境，通过 `PYTHONPATH` 指向工作树，现有共享环境的 editable 路径保持原样；A100 使用上述固定训练副本及独立环境。必要 CPU 回归 23 项通过；分类 Hydra 配置加载通过，已停止扩展测试。

R740 的固定数据、权重及结果汇总目录位于 Git 外的 `/data1/tsk/cyanobacteria_mae/classification-mae-20261109/`：

- `protocol.json`、`splits/*.jsonl`：固定日期分组与来源清单；`scene_build_status=success`、`scene_images=10641`。
- `pipeline/state.json`：seed 42 原串行流水线已 `success / complete`，四模型、分类 MAE 与单图推理均在完成集合，原控制器及子进程已退出。
- `pipeline/a100_replica.json`、`pipeline/run_a100_classifiers.py`、`pipeline/run_a100_pooled_gpu1.py`、`pipeline/run_a100_pooled_gpu0_resume.py`：两机交接状态和 A100 执行脚本。A100 原控制器与 pooled 专用控制器均已成功结束，反光与 pooled 完整 run 已回传。A100 状态在其任务根目录的 `pipeline/state.json`、`pipeline/pooled_gpu1_state.json` 与 `pipeline/pooled_migration_state.json`；pooled 状态保留原文件名，设备历史记录换卡前后轮次。日志在 `logs/{glare_wave,pooled}.log`。
- `pipeline/a100_import_state.json`：首轮自动回传已成功，原 ThinkPad 控制器已退出；其主机、PID、脚本和本地状态路径由 `a100_replica.json` 的 `automatic_import_owner` 保留。
- `logs/{dark_shadow,low_contrast,glare_wave,pooled}.log`、`runs/seed42/*/`：R740 训练及后续导回的模型日志、配置、CSV/TensorBoard、完整恢复 checkpoint 和实际状态。
- `router/seed42/`：已完成的专家表现矩阵、`router.pt`、`validation_report.json`、逐图预测与 `inference_example.json`。
- `pipeline/method_freeze.json`、`pipeline/run_multiseed_classifiers.py`：方法冻结、seed 43/44 的两机分配与执行入口。
- `pipeline/auto_import_multiseed.py`、`pipeline/multiseed_import_state.json`：多种子自动回传及后续交接；脚本权威副本在 R740，执行副本位于 ThinkPad 的 `tmp/classification-mae-20261110/multiseed/`，owner PID 为 `186676`。
- `pipeline/finalize_multiseed.py`、`pipeline/finalization_state.json`：全部训练结束且回传成功后，在 R740 接续两个新 seed 的路由与单图推理，写入 `final_comparison_freeze.json` 后统一评估三个 seed，汇总至 `reports/multiseed/summary.{json,md}`。

原启动命令为工作树内 `PYTHONPATH=src /home/tsk/projects/cyanobacteria_mae/.venv/bin/python scripts/run_classification_pipeline.py --gpu 0`。seed 42 的两机分类训练、回传、导出及 R740 后续阶段均已结束。已完成的 R740 专家与 A100 反光专家训练采用 45% CUDA 分配器上限，pooled 换卡前后均为 20%；R740 的标注/推理服务、GPU 1 的 ReID 任务及 A100 GPU 1 的现有服务均保留。

**seed 42 交接记录。** A100 两个首轮控制器均为 `success`；pooled 的设备历史已写至第 18 轮。自动回传控制器确认各模型正式成功且训练进程退出后，已将权重、manifest、配置、CSV 和日志导回 R740，保留原始 manifest 和硬件来源，调整本地 checkpoint 路径。四模型在 R740 均为 `success` 后，已补齐设备记录并向原控制器 PID `3614478` 发送 `SIGCONT`；首轮回传状态为 `success / R740_queue_resumed`，R740 后续阶段也已成功结束。

**11月10日的接续安排（11月11日已暂停自动收尾）。** 当时两机多种子队列正在训练，自动回传owner发布`running / waiting_for_training`，计划全部成功后启动R740 finalization。11月11日09:53已按本人要求停止自动回传后启动统一收尾，当前以seed42方案及`paused / user_hold_seed42_only`为准；历史源码工作树在训练进程使用期间保留。
