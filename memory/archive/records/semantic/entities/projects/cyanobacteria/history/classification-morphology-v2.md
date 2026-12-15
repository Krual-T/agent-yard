---
type: Implementation Plan
title: 蓝藻旧形态分类 MAE v2：协议与历史结果
description: 保存11月11—12日旧形态分类的协议、验证与测试；当前五级严重程度另页维护
status: stable
tags: [cyanobacteria, classification, mae, plan]
generated:
  by: agent:jarvis
sources:
  - resource: /semantic/entities/projects/cyanobacteria/annotation/workspace.md
    title: 11月13日本人确定的五级严重程度标签、新标注导出与旧标签保留方式
  - resource: /episodic/2026/11/12/experiments/cyanobacteria/classification/diagnostics/e0-failures.md
    title: E0同口径复算、标注复核候选、日期长尾与加权标签平滑交互
  - id: classification-siglip-regularized-progress-2313
    resource: command://ssh/hhu-lab-3090-tsk/2026-11-12-classification-siglip-regularized-progress-2313
    title: E0成功结束、逐轮CSV、双卡专家启动与控制器实时状态核验
    author: agent:jarvis
  - id: classification-siglip-regularized-progress-2158
    resource: command://ssh/hhu-lab-3090-tsk/2026-11-12-classification-siglip-regularized-progress-2158
    title: E0第17轮CSV与best／last checkpoint、早停计数及控制器状态核验
    author: agent:jarvis
  - id: classification-siglip-regularized-request
    resource: conversation://codex/01a1cb72-8ba4-7580-b5b0-6a1b72c97ad2
    title: 本人要求分析过拟合，询问已有增强，并使用截图中适合的正则化手段
    author: human:tang-shaokun
  - id: classification-siglip-regularized-live
    resource: command://ssh/hhu-lab-3090-tsk/2026-11-12-classification-siglip-regularized
    title: 5e9e912、65项CPU回归、真实GPU预检与20:35新完整队列
    author: agent:jarvis
  - id: classification-siglip-text-progress-20261112-2000
    resource: command://ssh/hhu-lab-3090-tsk/2026-11-12-classification-siglip-text-progress-2000
    title: 完整图文E0第33轮checkpoint、CSV、早停状态与旧E0同原图验证对比
    author: agent:jarvis
  - id: classification-siglip-text-full-request
    resource: conversation://codex/01a1cb72-8ba4-7580-b5b0-6a1b72c97ad2
    title: 本人要求先跑完整方案，有效果后再做消融，并关注推理时形态未知
    author: human:tang-shaokun
  - id: classification-siglip-text-full-live
    resource: command://ssh/hhu-lab-3090-tsk/2026-11-12-classification-siglip-text-full
    title: eeada32、匹配文本缓存、60项CPU回归、真实GPU更新与完整训练队列
    author: agent:jarvis
  - id: classification-siglip-request
    resource: conversation://codex/01a1cb72-8ba4-7580-b5b0-6a1b72c97ad2
    title: 本人要求改用SigLIP，并询问其损失、固定蓝藻文本及其他参考论文
    author: human:tang-shaokun
  - id: classification-siglip-live
    resource: command://ssh/hhu-lab-3090-tsk/2026-11-12-classification-siglip
    title: SigLIP2提交、CPU回归、GPU预检及正式视觉骨干对照
    author: agent:jarvis
  - id: classification-siglip-methods
    resource: /semantic/concepts/computer-vision/bloom-classification-methods.md
    title: 第12节，固定类别文本、Sigmoid辅助损失、LP++与ProLIP／RLA
  - id: original-head-no-tcp-request
    resource: conversation://lifekernel/2026-11-12-cyanobacteria-original-head-no-tcp
    author: human:tang-shaokun
  - id: original-head-no-tcp-live
    resource: command://ssh/hhu-lab-3090-tsk/2026-11-12-classification-router-no-tcp
    author: agent:jarvis
  - id: classification-method-trials-request
    resource: conversation://lifekernel/2026-11-12-cyanobacteria-method-trials
    author: human:tang-shaokun
  - id: classification-method-trials-live
    resource: command://ssh/hhu-lab-3090-tsk+hhu-lab-a100-zhoujunyu/2026-11-12-classification-method-trials
    author: agent:jarvis
  - id: seed42-v2-oracle-diagnosis
    resource: /episodic/2026/11/12/experiments/cyanobacteria/classification/morphology-v2-diagnosis.md
    author: agent:jarvis
  - id: seed42-v2-completed-20261112-0840
    resource: command://ssh/hhu-lab-3090-tsk+hhu-lab-a100-zhoujunyu/2026-11-12-seed42-v2-completion-0840
    author: agent:jarvis
  - id: seed42-v2-experts-live-20261112-0732
    resource: command://ssh/hhu-lab-3090-tsk+hhu-lab-a100-zhoujunyu/2026-11-12-seed42-v2-progress-0732
    author: agent:jarvis
  - id: seed42-v2-experts-live-20261112-0033
    resource: command://ssh/hhu-lab-3090-tsk+hhu-lab-a100-zhoujunyu/2026-11-12-seed42-v2-progress-0033
    author: agent:jarvis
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
    resource: /episodic/2026/10/09/experiments/cyanobacteria/segmentation/SEGMENTATION_WORK_SUMMARY_20261009.md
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
    resource: /semantic/entities/projects/cyanobacteria-water-bloom-vision.md
  - id: recovery
    resource: /semantic/entities/projects/cyanobacteria/history/classification-recovery.md
  - id: engineering
    resource: /semantic/entities/projects/cyanobacteria/engineering.md
  - id: source-inspection
    resource: command://ssh/hhu-lab-3090-tsk/2026-11-09-classification-mae-plan-readonly
    author: agent:jarvis
  - id: oracle
    resource: https://deslib.readthedocs.io/en/latest/modules/static/oracle.html
  - id: meta-learning-isolation
    resource: https://scikit-learn.org/stable/modules/generated/sklearn.ensemble.StackingClassifier.html
---

# 蓝藻旧形态分类 MAE v2：协议与历史结果

本页保留2026-11-09起制定并执行的分类MAE计划。制定时的目标是完成五类水华形态分类的三专家MAE：颗粒状、带状、片状、片状堆积、无蓝藻水华，并保留独立蓝藻存在性输出；本人要求直接推进固定数据协议、分类训练、完整三场景、四模型和分类MAE，省去不必要的测试与验证。

**2026-11-13起，本人统一按五级视觉严重程度讨论和标注分类任务。** 当前类别、编号、标签版本及导出入口由[标注工作台](/semantic/entities/projects/cyanobacteria/data/labels-and-versions.md#当前分类标签)维护，后续训练从新标注导出构建清单。下文11月12日及此前的模型、固定文本和成绩继续按各自冻结的旧形态标签解释。此处训练进度的最近核验仍为11月12日23:13；本日记录未补充旧队列最终结果或采用新标注的训练结果。

2026-11-16，按本人要求在A100补齐4161张分类原图并完成无监督聚类；各方案指标、样例观察和完整浏览页入口见[分类原图聚类](/semantic/entities/projects/cyanobacteria/data/image-clustering.md)。

## SigLIP2增强与正则化完整方案（2026-11-12）

本人在关注过拟合后，要求参考截图中的增强和训练手段实施。**20:35启动的正则化E0已于22:58结束，第30轮触发patience12早停，manifest为success。23:13核验已进入双卡专家阶段。** E0最佳出现在第18轮，原图验证Macro-F1 81.51%、Accuracy 80.39%、堆积F1 85.71%；较旧图文E0第28轮最佳83.92%低2.40个百分点，当前组合在E0阶段没有带来验证提升。第30轮验证F1 78.35%、loss 1.3583，MixUp训练F1 90.72%；混合标签训练口径继续与旧硬标签训练F1分开解释。两版best均保留，完整效果仍需后续专家与路由验证。

GPU0暗光专家22:59开始，已完成第1／60轮，三档暗光验证Macro-F1 78.39%、Accuracy 79.37%、堆积F1 71.11%，首轮816.63秒。GPU1弱对比专家22:58开始，23:13仍在首轮，CSV已到约500／530次优化器步数，尚无完整验证成绩；两者进程存活、GPU利用率均约95%。反光专家排在GPU0暗光之后，路由等待三个专家齐备。专家数据含三档场景，首轮耗时约14分钟；整体还需数小时，后续时长取决于各阶段最佳成绩和早停。暗光与E0验证图像域不同，这两个F1分别记录。完整流程继续按E0→三专家→重建正确性矩阵→SigLIP2路由5＋12轮→完整验证／单专家推理推进，消融后置；当前队列未打开最终测试。

本轮完成后，按本人要求从误分、长尾和过拟合等方面复算；本人随后指出部分标注疑似有误。详细证据及待复核样例统一见[E0失败分析](/episodic/2026/11/12/experiments/cyanobacteria/classification/diagnostics/e0-failures.md)：已确认后期过拟合，标注边界与类别权重／标签平滑交互需优先处理。本轮仅做只读诊断，保留原标签与当前专家训练队列。

此前已经使用随机翻转、±15°旋转、Gamma、离线三档场景、Dropout0.2、DropPath0.1、标签平滑0.03、权重衰减0.05、分层学习率、余弦衰减和梯度累积。初次过拟合核查及新配方实施依据见[方法报告第13节](/semantic/concepts/computer-vision/bloom-classification-methods.md#13-siglip过拟合诊断与正则化配方2026-11-12)，后续结论以上方E0失败分析为准。

新配方保持原分类／存在性头、五个固定文本原型、0.1图文辅助项、五视图512和原split／seed42。E0使用温和RandAugment（2操作、强度5/30，仅亮度、对比度、色彩、锐度）＋既有几何变换；专家保留各自离线三档场景与geometry。所有分类器加入MixUp α0.2／概率0.5，三种监督共用混合系数；标签平滑升至0.1；EMA decay0.999用于验证、选best、专家初始化及部署。E0冻结5轮，骨干／头学习率5e-6／1e-4；专家不冻结，1e-6／2e-5，均加3轮预热后余弦衰减。类别权重为`N/(5*n_class)`，损失按样本数固定平均，避免小批次权重归一化抵消重加权。SigLIP继续使用配套的0.5／0.5归一化。本轮保持模型结构，CutMix、Focal及额外注意力模块后置。

实现提交`5e9e91293f124e14e91ed43cfe9f3c2359cb8547`已集成R740本地main。独立工作树`/home/tsk/projects/worktrees/cyanobacteria_mae/classification-siglip-regularized-20261112`，分支`user/tangshaokun/classification-siglip-regularized`；启动时源码干净，训练期间保留。65项CPU回归通过，4项GPU测试按默认规则跳过；额外真实3090试跑完成batch2×累积6、五视图AMP更新，全部梯度有限、EMA仅在成功更新后推进，EMA保存重载输出差值0，峰值分配2.872GB。完整断点恢复检查确认原始参数、EMA、调度器、RNG与连续训练逐项一致；共享训练环境未变动。

运行根`/data1/tsk/cyanobacteria_mae/classification-siglip-regularized-20261112`，新数据目录只复用v2已固定的协议／清单、原图／场景和既有SigLIP／文本资产，输出独立。23:13主控制器PID1529746、主pipeline PID1529757，弱对比训练PID2068390；GPU0专家pipeline PID2069532、暗光训练PID2069541；后续查询实时核对。进度入口为`experiment.json`、`data/pipeline/state.json`、`data/pipeline-experts-gpu0/state.json`及`data/logs/*.log`；权重位于`data/runs/seed42/{E0,dark_shadow,low_contrast,glare_wave}`。GPU1先E0再弱对比，GPU0依次暗光和反光；三专家齐备后自动训练路由。已有旧测试历史沿用此前披露，方法选择使用验证数据。

旧图文队列已退出并标记`superseded`，仅停止本人进程组803845；best第28轮、完整last第39轮均已实际加载确认，继续保存在旧运行目录。新旧配方比较以相同验证集为准；MixUp训练指标按混合标签计算，与旧硬标签训练F1分开解释。

## SigLIP2完整图文方案（2026-11-12）

本人先要求分类专家换用SigLIP，随后询问图文损失和固定类别描述，最终明确“先跑个全套的，以后有效果再尝试消融吧”。该版本17:14启动，后因本人要求加强正则化而于20:35被上方新队列替代。原图验证最佳Macro-F1为83.92%（第28轮），旧ConvNeXtV2 E0为81.95%（第18轮），提高1.97个百分点；所选轮次Accuracy为81.49%，旧版为84.25%，降低2.76个百分点。最佳轮次堆积F1为92.31%，验证仅7个原图来源。训练／验证差距和少数类波动的具体证据见方法报告第13节；此前将单次Macro-F1骤降笼统归为全模型过拟合的表述已修正。三个专家和路由未进入本版本训练，由新配方继续完整流程。原方案原理与论文依据见[方法报告第12节](/semantic/concepts/computer-vision/bloom-classification-methods.md#12-siglip2引入固定类别文本和图文损失2026-11-12)。

分类网络保留五视图注意力／max融合、原五分类头及存在性头，骨干为`vit_base_patch16_siglip_384.v2_webli`。损失为`类别加权CE（label smoothing=0.03）＋0.05存在性BCE＋0.1类别图文Sigmoid`。每张图与五个固定类别原型配对，本类为正、其余为负；重复类别共享正例。每类3条固定英文航拍形态描述，文本编码器冻结，分别归一化后平均再归一化。图文项接全局视图的原生MAP输出，共享既有一次五视图前向；局部裁剪沿用聚合分类监督。相似度scale从10、bias从`−log(4)`开始学习。

推理继续只输入RGB图片，由原分类头给出形态，不需要提前知道形状或提供正确类别文本。五类候选描述在训练前固定，checkpoint保存原型及图文参数；推理加载不依赖完整文本模型、外部文本缓存或原始图像预训练文件。路由仍按主支路选一个专家，沿用正确性BCE＋0.1 TCP，在线不使用TCP真值。

数据继续使用v2的2118个专家训练来源、526个路由来源与362个验证来源及其派生场景，保持来源／日期隔离。E0原图＋Gamma，三个专家各自三强度场景＋geometry；seed42、1024画布、512视图、batch2×累积6、16-mixed、60轮上限与patience12。E0完成后，GPU1训练弱对比专家，GPU0在空闲条件满足时依次训练暗光和反光；三专家齐备后GPU1自动建立新矩阵并训练路由。验证按362张原图、3258张场景并集及切片报告；本次队列未打开最终测试。

配套图文权重为`timm/ViT-B-16-SigLIP2-384`，固定revision `369333c629e1ab4eb90806c8e13df3054c3c1e63`。离线准备逐项确认162个图像塔权重与现用图像模型完全一致，缓存5×768文本原型；原型余弦相似度约0.900—0.963，首轮采用这些固定描述，后续结合误分核对其区分度。实际文案、依赖与匹配信息保存在缓存旁JSON及`prepare_classification_text.py`，没有用测试图改写文案。

实现提交`eeada32ad52c1e0438655814f38c8a09632e812c`已快进集成R740本地`main`。原开发与训练工作树为`/home/tsk/projects/worktrees/cyanobacteria_mae/classification-siglip-text-20261112`，分支`user/tangshaokun/classification-siglip-text`；正式启动时源码干净，替换队列并确认进程退出后已回收工作树，分支和提交保留。共享训练环境未重装，维持torch2.5.1+cu121／torchvision0.20.1／Lightning2.5.6／Hydra1.3.2／timm1.0.28；文本准备使用运行目录内独立环境，optional text依赖已锁定。

验证完成：项目CPU回归60项通过、4项GPU测试按默认规则跳过；新增检查覆盖重复标签正负关系、只向全局视图反传、文本原型冻结、指标记录、脱离外部缓存的图片推理，以及原型内容变化触发恢复契约差异。真实3090按batch2×累积6、五视图512完成AMP更新，骨干、分类头、存在性头、scale与bias均有有限非零梯度；原型未更新，图文损失约0.620，峰值分配约2.02GB，保存重载后logit最大差值为0。这些检查验证运行路径，完整效果等待本轮验证报告。

运行根目录为`/data1/tsk/cyanobacteria_mae/classification-siglip-text-20261112`，`experiment.json`标记`superseded`。E0权重和曲线保留在`data/runs/seed42/E0`，逐图诊断在`diagnostics/overfit-20261112`；该版本没有产出三专家和路由验证报告。原外层控制器PID803845、主pipeline PID803848、E0 PID803850均已退出，当前进度查上方正则化版本。

此前16:28启动的纯视觉E0→反光对照已按本人的完整方案优先要求停下，原运行根`/data1/tsk/cyanobacteria_mae/classification-siglip-20261112`标记`superseded`，checkpoint保留，未完成的数值不用于方法效果比较。其实现提交`3629b41`已合入main；确认相关进程退出且源码干净后，旧工作树已回收，分支和提交保留。

## 原分类头移除TCP监督（2026-11-12）

本人要求“如果去掉置信度的监督信号呢？再尝试一下”，随后补充“原分类头”。本轮固定v2三专家及原分类头，比较路由器原来的正确性BCE＋0.1 TCP回归与仅正确性BCE。保留TCP输出层和相同初始化，权重为0时跳过该分支损失，TCP层梯度为None，AdamW也不更新该层；正确性分支、共享层和第二阶段编码器尾部继续训练。专家分类CE、存在性BCE及专家权重沿用原版。

**15:56核验：两组均已成功完成5＋12轮及全量验证报告。** 两组使用同一seed42、4734张路由训练派生图、3258张场景验证图及362张独立原图验证，按场景并集Macro-F1选模。缓存、原专家、输入图与SigLIP权重身份均已核对一致；初始化审计确认shared／correctness／TCP权重及CPU／CUDA RNG状态逐项相同。两组均选中阶段1第5轮。最终测试保持封存。

下表均为所选路由权重的验证Macro-F1（%）：

| 验证范围 | 保留TCP=0.1 | 去掉TCP=0 | 变化（百分点） |
| --- | ---: | ---: | ---: |
| 三场景并集3258张 | 76.79 | 76.80 | +0.010 |
| 原图362张 | 78.40 | 78.40 | 0 |
| 暗光1086张 | 77.49 | 77.49 | 0 |
| 弱对比1086张 | 78.66 | 78.79 | +0.125 |
| 反光1086张 | 74.00 | 73.92 | -0.083 |

两组场景并集Accuracy均为80.57%，堆积F1均为61.68%。3258张派生图有21张改选专家，最终分类仅2张变化：一张改对、一张改错，分别来自2张原图；362张原图有2张改选专家，最终分类全部相同。以362张来源原图为簇进行2000次配对bootstrap，固定这两个所选模型时，F1差值的95%百分位区间为-0.089至+0.116个百分点。本轮去掉TCP的验证收益接近0，保留原版TCP=0.1默认配方；继续观察外观增强与MDCS结果。此处区间描述固定模型在这些验证来源上的变化，随机种子固定为42。

同一seed在生成或读取缓存时可能经历不同的随机数消耗。本轮新跑TCP=0.1的匹配对照，两组都读取相同缓存，再单独比较TCP系数；旧版77.01%作为历史结果保留。

实现提交`8d5b40e65d77bd74a9d05c3f931803f8c55f1565`已快进集成到R740本地`main`。开发工作树为`/home/tsk/projects/worktrees/cyanobacteria_mae/classification-router-no-tcp-20261112`，分支`user/tangshaokun/classification-router-no-tcp`；训练进程结束、工作树确认干净后已回收工作树，保留分支与提交，源码入口恢复为`/home/tsk/projects/cyanobacteria_mae`。50项CPU回归通过，另4项GPU测试未纳入CPU命令；真实SigLIP尾部在合成batch16、累积4下分别完成TCP=0.1／0的AMP反向和优化，峰值分配1,432,228,352字节。正式运行每进程显存分配器上限20%，保留既有GPU服务。两组完整epoch耗时分别574.42秒与573.38秒，包含逐轮验证。

结果根目录为R740的`/data1/tsk/cyanobacteria_mae/classification-router-no-tcp-20261112/`：

- `experiment.json`记录源码、参数、缓存哈希与启动信息；`initialization_audit.json`记录初始参数及随机状态相等检查。
- `tcp_01_control/`在GPU 0运行，启动PID461506；`tcp_0/`在GPU 1运行，启动PID461507，两进程均已退出。各自`run_manifest.json`为success，保存完整轮`last.pt`、全局`best.pt`、17轮`history.json`、`router.pt`、`validation_report.json`及`validation_predictions.jsonl`。总结果为`comparison.json`，核对两份完整训练契约仅TCP系数不同，并确认TCP=0的所选输出层仍等于初始化权重，三专家文件身份保持不变。
- 默认TCP系数仍为0.1，新增`train-complete --tcp-weight 0`执行本消融；系数进入恢复契约，变更后使用独立输出目录。TCP=0报告显式标记未监督，并省略该随机输出层的TCP MSE。

## 方法对照（2026-11-12）

本人在论文深读后要求“尝试这三个方案”。本轮先研究退步最大的反光专家，比较冻结特征重训分类头、在线外观增强、MDCS弱强配对与正确性筛选蒸馏。沿用v2的来源与日期划分，用`expert_train`训练、`val`选模。其余两专家固定，用替换反光专家后的验证覆盖衡量互补性。

**15:56实查：** H0／H1／H2已完成，各10轮。cRT为76.72%、Balanced Softmax为75.43%，原头为77.89%，本轮保留原分类头。外观增强已完成3轮，验证Macro-F1依次为77.10%、75.63%、77.46%，当前最佳为第3轮；MDCS已完成第1轮，验证Macro-F1为77.71%。无蒸馏配对对照等待A完成训练及验证后自动接续。三份控制状态均为running，未记录错误。

| 实验 | 本轮设置 | 运行位置与状态 |
| --- | --- | --- |
| H0／H1／H2 | 同一冻结融合特征、同一随机线性头初始化，分别用自然来源CE、类别均衡cRT、自然来源Balanced Softmax；各10轮、每轮6354次抽样、batch128、AdamW 1e-3、label smoothing=0 | 已完成。R740 GPU 1特征提取504秒，三个5125参数新头的CPU拟合与报告共5.2秒 |
| A：在线外观增强 | 同一E0初始化及v2微调参数，仅将`geometry`改为`notebook` | A100 GPU 0，14:39启动；已完成3轮，验证Macro-F1为77.10%→75.63%→77.46%，最佳77.46%；首轮1116.55秒 |
| C：MDCS适配 | 共享几何变换，强分支增加`notebook`外观增强；两分支监督均分，正确弱分支向强分支蒸馏；T=1、β最高0.3、前10%计划更新预热 | A100 GPU 1，14:57控制器启动，实际训练子进程1885521；已完成1轮，验证Macro-F1为77.71% |
| B：配对监督对照 | 与C相同，β=0 | 等A完成训练与验证后，在A100 GPU 0自动接续 |

A／B／C均保留物理batch2、累积6、每轮6354条记录、60轮上限、早停耐心12、骨干／头学习率4e-6／4e-5、最小学习率4e-7、冻结0轮、原加权CE及存在性BCE；按反光三档1086张验证图的Macro-F1选最佳轮。B／C各有两个五视图分支，记录的来源曝光量与优化更新数相同，骨干前向量约为A两倍。旧v2同范围最佳为77.89%；首轮成绩与最终最佳轮分别报告。

已完成分类头对照，数值均为验证Macro-F1（%）；“三场景并集”评估同一反光专家在全部3258张派生图上的表现：

| 分类头 | 反光三档1086张 | 三场景并集3258张 | 原图362张 | 反光堆积Precision／Recall | 反光堆积TP／FN |
| --- | --- | --- | --- | --- | --- |
| 原头 | 77.89 | 69.60 | 77.66 | 66.67／57.14 | 12／9 |
| H0：自然来源CE | 77.12 | 67.24 | 79.19 | 75.00／42.86 | 9／12 |
| H1：cRT | 76.72 | 68.01 | 79.17 | 75.00／42.86 | 9／12 |
| H2：Balanced Softmax | 75.43 | 68.14 | 77.75 | 60.00／42.86 | 9／12 |

H0／H1的最佳轮均为第1轮，H2为第4轮。cRT训练损失由首轮0.16285降至第10轮0.000512，验证最佳仍在首轮；本轮继续增加相同配方的轮次优先级较低。H0／H1原图F1提高，原生反光及三场景并集F1下降。替换反光专家后，池在3258张图上的可覆盖数量分别由2864增至2870／2869／2866；三种新头的堆积覆盖都由36／63降至35／63，原图仍为4／7，之前三张共同误判的堆积原图仍预测为片状。这组固定特征、单seed和单学习率试验支持本轮保留原头，后续继续观察A／B／C的表征与外观泛化结果。

实现提交`0ef4987fa8c8001454fcc4a9c27a2ea793a77edf`，文档提交`3a1e8d1`，均已快进集成到R740本地`main`。开发在`/home/tsk/projects/worktrees/cyanobacteria_mae/classification-method-trials-20261112`、分支`user/tangshaokun/classification-method-trials`完成；分类头结束且最终44项CPU回归通过后，已核对无进程占用并回收该工作树，保留分支与提交。后续R740入口为`/home/tsk/projects/cyanobacteria_mae`；A100的冻结`code/`仍由训练进程使用，继续保留。实现复用Lightning／Hydra完整epoch训练与恢复，增加融合特征读取、配对数据、筛选KL、独立头部试验及训练后验证入口。真实Base模型的双分支16-mixed前向／反向／优化通过，合成batch2显存峰值4,039,693,312字节，检查权重已丢弃。五类强反光训练样本的弱强配对图已查看。

运行入口：

- **R740根目录：** `/data1/tsk/cyanobacteria_mae/classification-method-trials-20261112/`。总入口为`experiment.json`；分类头owner记录为`heads_launch.json`，当次PID274552已结束，`heads_glare/run_manifest.json`为success。结果为`heads_glare/comparison.json`和各头的`report.json`、逐图预测、`best.pt`分类头覆盖权重。
- **A100根目录：** `/home/zhoujunyu/tsk-classification-method-trials-20261112/`，冻结执行源码在`code/`，提交同上。训练看`runs/{glare_photometric,glare_mdcs,glare_paired_control}/run_manifest.json`及CSV；控制与接续状态看`pipeline/<实验名>/state.json`。三个控制器PID分别为1885072、1885070、1885074，实际存活状态需实时核对。
- **自动验证：** 每个训练成功后，使用所选best评估原图362张、三场景三档3258张，保存到A100的`evaluations/<实验名>/report.json`及`predictions_val.jsonl`；同时计算替换反光专家后的逐类覆盖。A的验证控制器等现有训练结束，B等A的验证控制器成功后接续。
- **数据复用：** A继续读取上轮A100冻结数据；B／C的`data/`覆盖层保留相同protocol和来源划分，训练与原生验证直接引用同一批已有反光图片。另补齐暗光验证和原图验证，15:00全量核对6354张训练、3620张验证文件均存在，审计为`data/validation_transfer_audit.json`。GPU分配器均上限45%，既有服务继续运行。

方法机制和后续选择条件见[论文深读与适配报告](/semantic/concepts/computer-vision/bloom-classification-methods.md)。当前收益由这轮验证对照判断，再决定是否扩展到另外两位专家及重新训练路由。

**当前进度（2026-11-12 08:40，Asia/Shanghai）：** seed42 v2既定的E0、三专家、SigLIP2路由、单专家实际执行验收、版本冻结与一次最终测试已全部完成。主队列于08:38:55以`success / complete`结束。弱对比专家于07:49完成38轮并早停，07:51全部A100专家导回成功；路由于08:25完成5＋12轮，选中阶段2第1轮。08:25:25冻结后执行最终测试，最终报告于08:38:52生成，测试run状态为`success`，`test_opened=true`。本轮未训练新pooled，旧版43/44路由与测试继续暂停。

| 模型 | 当前进度 | 训练设备 | 选中轮次的验证范围 | 当前最佳Macro-F1 | 对应Accuracy |
| --- | --- | --- | --- | ---: | ---: |
| 原图基础模型E0 | 已完成30轮并早停，最佳第18轮 | R740 RTX 3090 GPU 0 | 原图362张 | 81.95% | 84.25% |
| 暗光专家 | 已完成22轮并早停，最佳第10轮 | R740 RTX 3090 GPU 0 | 暗光三档1086张 | 78.71% | 83.52% |
| 弱对比专家 | 已完成38轮并早停，最佳第26轮 | A100 GPU 0 | 弱对比三档1086张 | 78.86% | 82.32% |
| 反光专家 | 已完成22轮并早停，最佳第10轮 | A100 GPU 1 | 反光三档1086张 | 77.89% | 82.32% |
| MAE路由 | 已完成5＋12轮，最佳阶段2第1轮 | R740 RTX 3090 GPU 0 | 三场景并集3258张 | 77.01% | 80.51% |

专家成绩取各自完整验证epoch中Macro-F1最高轮，暗光／弱对比／反光分别选中第10／26／10轮；三个专家在各自场景上的分数与MAE并集分数按上表标注的验证范围引用。同范围横向比较见下方统一矩阵。全量31923张场景图及A100的14880张副本沿用冻结协议，新增图片排除；此前77.73%验证Macro-F1属于旧专家和冻结ResNet18上的BCE路由。

## 本轮统一验证与最终测试（2026-11-12）

下表均为Macro-F1（%），每行在同一列使用相同来源与样本。验证原图362张，各场景三档1086张，三场景并集3258张；最终测试原图541张，各场景三档1623张，三场景并集4869张。最终测试沿用验证集选定的权重与固定最佳单专家，未按测试结果重新选择。

**验证集：**

| 模型 | 原图 | 暗光 | 弱对比 | 反光 | 三场景并集 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 暗光专家 | 77.19 | 78.71 | 73.58 | 74.69 | 75.72 |
| 弱对比专家 | 78.41 | 67.38 | 78.86 | 73.59 | 73.63 |
| 反光专家 | 77.66 | 60.57 | 68.25 | 77.89 | 69.60 |
| MAE | 78.63 | 78.15 | 77.76 | 74.99 | 77.01 |

**最终测试：**

| 模型 | 原图 | 暗光 | 弱对比 | 反光 | 三场景并集 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 暗光专家 | 73.58 | 73.45 | 63.02 | 71.44 | 69.85 |
| 弱对比专家 | 71.14 | 65.19 | 69.49 | 68.68 | 67.99 |
| 反光专家 | 73.33 | 61.06 | 63.09 | 74.54 | 66.82 |
| MAE | 72.73 | 72.80 | 67.29 | 69.07 | 69.98 |

MAE三场景并集验证Accuracy为80.51%、最终测试Accuracy为76.34%。验证选定的最佳固定单专家为暗光专家：MAE验证Macro-F1高约1.29个百分点，最终测试高约0.12个百分点，测试集上的路由收益很小。反光测试切片MAE为69.07%，对应反光专家为74.54%，相关逐图预测与路由归因保留在完整报告中。pooled仍为后续完整比较的缺项，当前表覆盖本轮既定的三个专家与MAE。

路由训练的17个完整epoch合计524.16秒（8分44秒），其中冻结特征头阶段5轮约1.48秒，SigLIP2末端微调12轮约522.68秒；SigLIP2特征提取57.93秒另计。三专家在8354张路由训练及验证图上的预测矩阵合计1274.04秒（21分14秒），最终测试run从08:25:31至08:38:53，约13分21秒。此前等待主要发生在三专家训练阶段。旧medium版冻结ResNet18后的MLP头曾实测3.071秒，见[首轮成本记录](/semantic/entities/projects/cyanobacteria/history/classification-morphology-first-round.md)；两版路由更新的网络范围不同。

单图实际推理验收已完成，执行分类专家数量为1。验证报告为数据根下`router/seed42/validation_report.json`，最终测试报告为`reports/seed42-test/evaluation_report.json`；九个强度切片、逐类指标、混淆矩阵与路由分析在报告中。路由best／last／部署权重、三个专家checkpoint和`pipeline/method_freeze.json`均已保存。

**2026-11-12效果诊断：** 固定当前三专家，测试Macro-F1的精确oracle上限为77.62%，与实际相差7.64个百分点；验证上限为83.63%。测试1,152个错误中804个为三专家全错、348个为路由错选。反光专家在反光测试图上仅获4.07%的分配，片状与堆积的专家覆盖也偏低。完整计算、逐类证据与下一轮优先级见[上限与低收益诊断](/episodic/2026/11/12/experiments/cyanobacteria/classification/morphology-v2-diagnosis.md)。

**同日旧版回归排查：** 在逐字节相同的1,086张medium验证图上，旧BCE路由为77.73%、v2为77.36%；专家池oracle上限由89.32%降至83.89%。堆积类覆盖从20/21降至12/21，三个新专家的共同误判均指向片状。12张验证图的E0小规模推理确认，这三张原图及九张场景图在共同初始化时已存在相同误判，微调后保留。下一轮优先分项验证初始化、低学习率和在线颜色增强，再固定专家池检查路由；具体证据与二维决策交换见上述诊断报告。

**同日论文方法深读：** 已结合现有五视图融合、加权CE和BCE＋TCP代码整理[方法适配与最小实验顺序](/semantic/concepts/computer-vision/bloom-classification-methods.md)。本人随后要求尝试前三条方法，执行状态见本页“方法对照”；MixStyle、形态对比学习和显式互补目标按错误类型后续选择。

## 汇报口径与基线核对（2026-11-11）

本人要求分类汇报参照此前分割报告，完整展示每个专家及Baseline在各场景的表现。已回看[10月9日导师报告](/archive/records/semantic/entities/projects/cyanobacteria/delivery/advisor-report-20261009.md)及[分割工作总结](/episodic/2026/10/09/experiments/cyanobacteria/segmentation/SEGMENTATION_WORK_SUMMARY_20261009.md)：Baseline是pooled混合通用模型，使用三场景训练集并集；E0承担共同初始化与原图参照。分割报告比较了pooled、三个专家和MAE的总体及三个场景结果。

分类沿用此定义。“全部训练数据”指固定专家训练来源所生成的三场景并集；路由训练、验证和测试来源继续独立保留。旧medium版pooled每轮使用6354张图；按当前weak／medium／strong三档配方，匹配的pooled应使用2118个专家训练来源生成的19062张场景图。E0每轮使用2118张原图，每个场景专家每轮使用对应场景6354张图。

**当前对照缺口：** 16:56核查现行v2源码与启动配置，完整配方只训练E0和三个专家，路由矩阵及最终评估均显式设置`include_pooled=False`；新三档pooled尚未训练或入队。已有medium版pooled成绩保留为历史结果。完成本轮完整比较仍需补齐同数据、同E0初始化及专家微调配方的pooled和跨场景评估，报告中明确列为待完成项。

本人随后明确，当前只看v2结果，可以先不报告pooled。当前进度表据此列E0、三个专家及MAE，给出已经产生的v2指标和待训练／待评估状态；旧medium版不填入当前表。pooled作为后续完整比较的待完成项保留，本次汇报调整不增加训练任务。

后续报告以Baseline（pooled）、暗光专家、弱对比专家、反光专家、MAE为行，以原图、暗光、弱对比、反光、三场景并集为列；三个场景再展开弱／中／强九个切片。E0原图参照另外标注。每个模型在全部评测列使用相同来源及样本，不将专家各自在本场景选模时的分数拼成总体比较。主表列Macro-F1，另列Accuracy、逐类指标、存在性漏检及路由错误分析；验证与最终测试分别成表。训练进度与完整跨场景成绩分别注明状态，未完成项显示待训练／待评估。

## 本轮启动与运行入口（2026-11-11）

主队列于12:42:43启动，R740控制器PID为`3060946`，首次状态为`running / scene_build`，接管同一数据目录已有场景构建进程`2988804`，避免重复生成。初始代码提交`9e32e554f2599136d3f47297bd087e39a7bdf3d2`已合入R740本地main；实际运行工作树为`/home/tsk/projects/worktrees/cyanobacteria_mae/classification-seed42-v2-20261111`，分支`user/tangshaokun/classification-seed42-v2`，启动时源码干净。该工作树继续由恢复后的训练进程使用，训练结束前保留。

初次E0于12:59:44报`ModuleNotFoundError: No module named 'torch'`，A100交接于13:03:39随之退出。14:18核查确认原因：`scripts/run_classification_pipeline.py:41`对`args.python`调用`resolve()`，将`/home/tsk/projects/cyanobacteria_mae/.venv/bin/python`的符号链接解析到底层uv Python，随后以该路径启动E0。只读探针确认原虚拟环境的`sys.prefix`指向`.venv`且可定位torch；解析后的解释器`sys.prefix`指向uv基础安装且`torch_spec=None`。该失败发生在训练入口执行前，当时未产生训练run或checkpoint。

14:54恢复：提交`ca2b7a13a53ceef00d863f376d3890b327b09543`将解释器路径改为`expanduser().absolute()`，保留虚拟环境符号链接。新增真实符号链接虚拟环境的子进程回归，先重现旧版失败，修复后CPU回归36项通过、4项GPU测试未选中。修复已合入R740本地main，并将A100执行副本同步到同一提交；两份执行源码均干净。主控制器PID为`3618662`，E0子进程为`3618664`，已成功加载官方预训练权重及启用16-mixed CUDA。旧失败状态、启动记录、外部失败标记和交接脚本保存在数据根的`pipeline/recovery-20261111-1454/`，旧日志继续保留。A100复用副本经全量14880张文件存在性检查，数据生成提交仍记录为`9e32e55`，执行提交另记为`ca2b7a1`；恢复脚本直接接续等待E0，未重复传输5.59GB图像。

本版数据及产物根目录为R740的`/data1/tsk/cyanobacteria_mae/classification-mae-seed42-v2-20261111/`。四份原图清单和参考图清单直接复制自11月9日冻结协议，未重扫图库或重新划分；旧版产物保留。12:51实查确认3547个来源清单逐字节相同、来源和日期组互斥，原图文件大小全部匹配冻结盘点，报告在`reports/source_isolation_audit.json`。五类各一张专家训练来源的原图与九档场景抽样已查看，保留既定参数；抽样及观察在`reports/scene-training-review/`。原图E0契约和三档唯一ID的定向检查已通过，全量场景构建已完成，协议记录scene_build_status=success及scene_images=31923。

E0完成后三个专家并行启动：R740 GPU 0训练暗光专家，A100 GPU 0训练弱对比，A100 GPU 1训练反光。三个专家从同一E0最终最佳权重初始化，各卡运行一个专家，CUDA分配器上限45%，保留两机现有服务。16:32实查A100为两张80GB卡：GPU 0空闲，GPU 1的既有SAM3与Qwen服务合计占15493MiB，剩余约65GiB。双卡控制器在启动前再次核对显存，为每个专家的45%上限额外保留8GiB余量；GPU 0仍需连续三次空闲检查。专家全部导回后，R740自动执行8354行三专家矩阵、5＋12轮路由、验证报告、单图实际执行一个专家的验收、版本冻结及seed42最终评估；不训练新的pooled，也不启动43/44路由或旧统一测试。测试阶段依赖`method_freeze.json`及绑定权重检查。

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

## 首轮与方案演进记录

11月9—11日的medium首轮协议、四模型训练与成本、验证结果及监督候选已分出为[首轮与监督探索历史](/semantic/entities/projects/cyanobacteria/history/classification-morphology-first-round.md)。其中[低成本BCE对照](/semantic/entities/projects/cyanobacteria/history/classification-morphology-first-round.md#已完成的低成本监督对照)使用旧专家及冻结ResNet18特征；[首轮验证表](/semantic/entities/projects/cyanobacteria/history/classification-morphology-first-round.md#seed-42-验证结论与方法冻结)与[初始工期及实施记录](/semantic/entities/projects/cyanobacteria/history/classification-morphology-first-round.md#原定实施计划2026-11-09)保留当时口径。当前三档v2沿用本页配方和运行入口，旧版数值按各自来源与评测切片引用。
