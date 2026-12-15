---
type: Research Record
title: "三场景完整训练数据集与专家训练"
description: "研究记录：三场景完整训练数据集与专家训练；适用日期与验证范围见正文"
status: draft
sources:
  - id: original-research-record
    resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/cyanobacteria-scene-augmentation/THREE_SCENES_V1.md"
    author: project:lifekernel
generated:
  by: agent:jarvis
  at: "2026-12-15T20:19:16+08:00"
---

# 三场景完整训练数据集与专家训练

2026-10-03 已补齐四模型在 V1 validation/test 三场景固定增强上的交叉评测，当前结果见[场景评测记录](/episodic/2026/10/03/experiments/cyanobacteria/segmentation/SCENE_EVALUATION_V1.md)及[完整矩阵](s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/results-heldout-20261003/report.md?versionId=8513cbd2-8f6f-4fe0-a195-87bed3784dd4)。下文“test 未使用”描述的是此前训练与原图 validation 评测阶段；本次场景评测后 test 已使用。

2026-10-02，用户明确要求先按第一性原理选定三个场景，直接完成整套数据集，再训练专家；不再以小规模增益、样图逼真或逐项视觉复核作为前置。此前 8-epoch 小试队列已停止，已保存的权重保留，训练 manifest 标为 `superseded`。

## 场景与增强配方

工程上先按成像困难分成三类，作为第一版专家分工；这些是训练域假设，不是蓝藻生态类别，也不宣称三类覆盖全部真实问题。

| 专家 | 要解决的困难 | 弱 / 中 / 强增强 |
| --- | --- | --- |
| `dark_shadow` 暗光与阴影 | 光线不足、局部照明不均 | 在线性 RGB 上曝光 -0.5 / -1.0 / -1.5 EV；平滑阴影幅度 0.15 / 0.30 / 0.45 |
| `low_contrast` 低对比 | 水华与背景的外观分离度下降 | 线性 RGB 相对通道均值的差异缩放至 0.8 / 0.6 / 0.4 |
| `glare_wave` 反光与波纹干扰 | 局部高亮与起伏反射纹理遮扰目标 | 椭圆区域叠加不规则反射纹理，最大白光混合系数 0.12 / 0.25 / 0.40 |

三类仅改变 RGB，所有掩膜只进行与图像一致的最近邻缩放。反光纹理以随机空间场生成，不读取真值掩膜决定位置，不移动像素；它是合成光学干扰，不是经过标定的水面反射模型，也不是生成真实水动力波浪。当前接受其近似性，之后由真实验证集检验用途。

## 数据集规模与目录

使用全部 **821 张 V1 train**，每张每类生成 3 档增强：

- 每类 2,463 张增强图，加原图 821 张，共 **3,284 张训练图**。
- 三类合计 **7,389 张新增增强图**；原图在三份训练集中复用，不是三个互不重叠的原始数据划分。
- validation 186 张、test 193 张保留原图／原掩膜引用，未增强；数据构造程序和训练程序均不读取 test 像素。
- 增强图最长边 1,996 像素，对应已有训练器的 `int(1536 * 1.3)` 缩放平面；训练仍执行 896 crop。
- 原始数据不覆盖，三个场景目录用符号链接引用原图和原标签，增强图以质量 95 的 JPEG 落盘；每张原图的增强标签只存一份最近邻缩放 PNG，多个变体通过链接共享。

服务器数据根：

```text
/home/tsk/projects/cyanobacteria_mae/data/scene-experts/nationalday-three-scenes-v1/
  manifest.json
  samples.jsonl
  shared_masks/
  dark_shadow/{images,masks,splits}
  low_contrast/{images,masks,splits}
  glare_wave/{images,masks,splits}
```

`samples.jsonl` 逐图记录来源、原划分与日期、场景、档位、参数、seed 和尺寸。`manifest.json` 只有全量生成及计数完成后才为 `complete`；训练队列直接消费此版本。底线检查仅覆盖既定划分／日期隔离、仅 train 产生增强、图像标签几何对齐以及训练名单数量与唯一性，不设额外视觉验收门槛。

## 三位专家的训练

直接复用项目原有训练入口和评测脚本，不再额外安排小试或续训对照组。

- E0 `exp-20260828-v1-date-s42-gamma-r1/best.pt` 只提供初始模型权重；各专家从 epoch 1 和新的优化器开始。
- MiT-B3 DeepLabV3+，三份数据集分别训练；统一 `geometry` 随机裁剪和翻转，不再叠加会抵消场景分工的随机光度配方。
- 单卡 batch 2、梯度累积 4、seed 42；encoder 配置 LR 3e-5，按现有训练器解冻逻辑乘 0.2，head LR 3e-5；warmup 1，cosine 衰减，weight decay 0.01。
- 每位专家最多 60 epochs，真实 validation 前景 IoU 连续 12 轮不改善则早停；每轮覆盖该场景完整 3,284 张训练输入。
- GPU 0 顺序训练 `dark_shadow`、`glare_wave`；GPU 1 训练 `low_contrast`。每个专家完成后自动运行未经增强的真实 validation 正式评测。
- 全部成功后自动汇总相对 E0 的全局、日期、逐图和场景代理桶结果，以及专家互补性上限。场景代理桶不是人工真值；后续根据结果迭代，不以先证明互补性作为建立专家池的门槛。

运行根：`/home/tsk/projects/cyanobacteria_mae/experiments/three-scenes-v1/`；每卡日志 `gpu0.log`、`gpu1.log`，主控 `supervisor.log`。checkpoint 分别保存于项目 `checkpoints/exp-20261002-three-scenes-v1-{dark_shadow,low_contrast,glare_wave}/`。三份评测在运行根 `evals/<scene>/`，最终汇总在 `comparison/`。

## 本次执行状态

2026-10-02 15:17（Asia/Shanghai），全量构造正常结束，manifest 为 `complete`：每场景 3,284 张训练图，其中增强图 2,463 张，合计新增 7,389 张。随后启动完整训练队列；22:53 实时查询确认三位专家的 manifest 均为 `success`，正式评测与 `comparison/` 汇总均已生成，双卡空闲。所有 best/last 权重保留。

| 模型 | 完成轮数 / 最佳轮 | 训练结束（北京时间） | 真实 validation 全局前景 IoU | 相对 E0（百分点） |
| --- | --- | --- | ---: | ---: |
| E0 | 原始性能参照 | — | 78.4658% | — |
| dark_shadow | 33 / 21 | 19:07 | 77.6239% | -0.8419 |
| low_contrast | 29 / 17 | 18:49 | 77.5013% | -0.9645 |
| glare_wave | 29 / 17 | 22:23 | 77.5991% | -0.8666 |

三组均在最佳轮之后连续 12 轮未改善而早停，未跑满 60 轮。评测使用同一组 186 张未经增强的 validation。三位专家的全局前景 IoU 均略低于 E0；逐图胜过 E0 的张数分别为 98、85、95，说明存在逐图互补性，但尚不能直接认定增强名称对应真实场景专长。

按逐图前景 IoU 的等权均值，当前四个模型中的最佳单模型为低对比专家 0.616002；在 E0 加三专家中借助真值逐图选择最佳模型，oracle 为 0.649415，比该最佳单模型高 0.033414（3.34 个百分点）。这是验证集上的理想选择上限，不是已经实现的 MAE 路由收益，也不能与上述全局 IoU 混用，或解释为相对全场景混合训练基线的增益。

## 主要基线口径纠正

用户明确主要基线应使用全部场景混合数据训练。E0 保留为初始化与原始性能参照；上述已经产出的 E0 比较不改数值，但不能代替混合训练对照。应补训全场景通用模型，再评价专家及 MAE 相对该模型的收益。

用户已要求补训，并明确只用 V1、V2 暂不用。已通过生成 manifest 确认增强源为 `/data1/tsk/cyanobacteria_mae/蓝藻-分割/v1/dataset`，划分为 `splits/v1-date-group-s42`（821/186/193），三位专家与本次混合补训均复用它。

混合数据并集为 821 张原图加 7,389 张增强图，共 8,210 个独立训练样本；只建立链接，不重新生成像素，不将原图的三份引用重复计数。均匀遍历并集，原图占 10%，各场景增强各占 30%。模型架构、E0 初始化、学习率、batch、几何变换与专家一致，最多 60 轮、早停 patience 12。每轮 4,105 个 batch，约为单专家 1,642 个的 2.5 倍；本轮属于完整混合数据训练对照，不宣称相同计算预算，原图比例也不同于专家的 25%。

数据根为 `/home/tsk/projects/cyanobacteria_mae/data/scene-experts/nationalday-three-scenes-v1-pooled/`，构建 manifest 已为 `complete`。入口 `build_pooled_dataset.py`、`run_pooled_training.sh`，复用现有服务器环境。2026-10-02 23:07（Asia/Shanghai）在 GPU 0 启动补训，supervisor PID `2344895`（恢复时实时核验）；日志 `experiments/three-scenes-v1/pooled.log`，checkpoint `checkpoints/exp-20261002-three-scenes-v1-pooled/`。已确认进入首轮实际训练，启动核查时为 84/4105 batch，GPU 0 占用 14,085 MiB、利用率 95%；尚无最终结果。

完成后自动生成 `experiments/three-scenes-v1/evals/pooled/`，再生成 `comparison-pooled/`，以 `pooled` 为主要基线同时比较 E0 和三位专家；原 `comparison/` 的历史 E0 结果保留。汇总脚本新增 `--baseline-name`，新生成 JSON 中相对项统一为 `vs_baseline`；已用既有 186 张 validation 回归确认默认 E0 全部组结果不变，并验证切换参照后的差值方向与报告名称。

## 三位专家当前表现的解释

### 2026-10-03 混合基线完成

12:45（Asia/Shanghai）实时查询：混合训练 manifest 为 `success`，于 11:35:18 结束，完成 45 轮，最佳第 33 轮，连续 12 轮未改善后早停。正式评测与 `comparison-pooled/` 已生成，双卡空闲，best/last 权重已保存。

| 模型 | 真实 validation 全局前景 IoU | 相对混合基线（百分点） | 逐图胜/负/平 vs 混合基线 |
| --- | ---: | ---: | --- |
| pooled 混合基线 | 78.4293% | 0 | — |
| dark_shadow | 77.6239% | -0.8054 | 70/111/5 |
| low_contrast | 77.5013% | -0.9280 | 70/111/5 |
| glare_wave | 77.5991% | -0.8302 | 71/110/5 |
| E0 原始参照 | 78.4658% | +0.0365 | 72/110/4 |

混合模型在整体前景 IoU 上高于三个专家，尚无实际路由胜过它的结果。五模型（混合、E0、三专家）逐图 IoU 均值的最佳单模型为混合 0.619595，oracle 为 0.657439，差 0.037844；这是含 E0 的五模型理想上界，不是三专家或已部署路由的收益。

### 验证集划分核查

实际复用 `splits/v1-date-group-s42/split_manifest.json`，创建时间为 2026-08-28。V1 共 1,200 张、29 个拍摄日期，按日期整组隔离：train 17 日期/821 张，validation 6 日期/186 张，test 6 日期/193 张。同一日期及图像不跨集合，先划分原图，再仅对 train 做增强；所有模型共用未经增强的 validation，test 未用于本轮评测。

manifest 明确通过 `--force-val-date` 和 `--force-test-date` 指定六个验证日期与六个测试日期，seed 42；因此不是逐图随机切分，也不能描述成单纯随机抽取 15%。验证日期及张数为 2025-04-20（9）、2025-05-07（25）、2025-05-14（16）、2025-08-11（32）、2025-08-28（54）、2025-09-10（50）。这些是拍摄日期，不是训练日期；当时选定日期的具体理由未由该 manifest 记录。

实际限制：validation 的原始标签 `empty_ratio=0`，没有完全无蓝藻的负样本，且相机后缀只含 V；train/test 包含 V、W。因此当前 validation 对纯净水面误报及 W 相机泛化的覆盖不足；日期隔离也不代表按地理位置隔离。它用于选最佳轮和早停，结果是模型选择用验证结果，不能当作独立 test 成绩。未擅自改动冻结划分。

### 相对 E0 的历史观察

相对 E0，暗光、低对比、反光专家的整体 precision 分别从 87.25% 提升到 87.51%、88.00%、88.30%，recall 则从 88.63% 降到 87.30%、86.66%、86.50%。三者总体更保守，漏检增加，整体 IoU 略降；各自在 98、85、95 张图上改善，仍有逐图互补性。低对比专家逐图平均 IoU 为 61.60%，略高于 E0 的 61.40%，与全局 IoU 下降并不矛盾，两个指标权重不同。

现有场景桶只是图像统计代理，不能当作真实场景真值：15 张低对比候选上，低对比专家 68.83% 低于 E0 73.28%；20 张反光候选上，低对比专家 80.65%、反光专家 78.70%，均高于 E0 74.55%；82 张波纹候选上，三专家均低于 E0。没有已确认的暗光真值桶。因此场景命名目前说明训练方式，不能宣称已验证对应真实场景专长，也不能直接按增强名称硬路由。当时仍需等待本次混合训练完成，才能与主要基线比较。

## 复现命令

代码为本目录的 `build_three_scene_datasets.py`、`prototype.py`、`run_three_scene_training.sh`、`summarize_experts.py`，运行于服务器已有环境，无新依赖安装。

```bash
.venv/bin/python -B build_three_scene_datasets.py \
  --project /home/tsk/projects/cyanobacteria_mae \
  --output /home/tsk/projects/cyanobacteria_mae/data/scene-experts/nationalday-three-scenes-v1 \
  --workers 8

bash run_three_scene_training.sh \
  /home/tsk/projects/cyanobacteria_mae \
  /home/tsk/projects/cyanobacteria_mae/data/scene-experts/nationalday-three-scenes-v1 \
  /home/tsk/projects/cyanobacteria_mae/experiments/three-scenes-v1
```

数据构造要求目标目录尚不存在；重新运行应使用新版本目录，不覆盖本版。训练器会拒绝非空 checkpoint 目录，不自动覆盖已有权重。
