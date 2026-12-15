---
type: Research Record
title: "V1 三专家性能监督路由：调研与推荐方案"
description: "研究记录：V1 三专家性能监督路由：调研与推荐方案；适用日期与验证范围见正文"
status: draft
sources:
  - resource: git://lifekernel/c7a80f9/research/cyanobacteria-scene-augmentation/ROUTING_REVIEW_20261005.md
    title: 迁移前已保存的完整工作区文稿
  - resource: conversation://codex/01a152cf-812f-7530-a02c-e6d77ce2e485
    author: human:tang-shaokun
---

# V1 三专家性能监督路由：调研与推荐方案

2026-10-05。状态：调研与 validation 性能矩阵已完成；尚未训练 router。本文方案为 Jarvis 建议。

目标是将现有专家的逐图互补转化为实际分割收益。固定三个场景专家，轻量 RGB router 先选一个，再执行被选专家；混合通用模型继续作为独立基线。

## 已有空间与矩阵

统一 1,674 张增强 validation 上，混合模型前景／背景／二类 mIoU 为 77.91%／86.77%／82.34%；按场景选同名专家为 77.96%／86.79%／82.37%；三专家全局前景最优 oracle 为 80.77%／88.62%／84.70%。当前关键是学习场景内部的相对优势。完整结果见[互补分析](s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/results-mechanism-20261005/complementarity.md?versionId=730049eb-fc91-4f3b-a955-a06379b38038)。

性能矩阵是路由的监督数据，不是与路由方法二选一。已用四份现有逐图 confusion 构建 1,674×4 的质量表：三专家为选择候选，pooled 列用于比较。每行保存源图、日期、增强场景与强度、各模型 TP/FP/FN/TN、前景 IoU、背景 IoU、mIoU、三专家 winner、前两名差距、两两差值及相对 pooled 收益。

| 从矩阵直接统计 | 数量 | 含义 |
| --- | ---: | --- |
| 原始来源图 | 186 | 每源图有九个增强变体 |
| 拍摄日期组 | 6 | router 开发按日期留组 |
| 暗光／弱分离／反光获得最高单图前景 IoU | 765／504／405 | 平局按此固定顺序处理 |
| 第一、第二名差距小于 1 个百分点 | 526（31.4%） | 硬 winner 标签放大了微小差异 |
| 第一、第二名差距小于 5 个百分点 | 1,082（64.6%） | 差距应参与监督 |
| 场景同名专家严格不是最优 | 768（45.9%） | 场景分类不足以替代收益路由 |
| 选同名专家比单图最优低超过 5 个点 | 259（15.5%） | 有值得重点减少的高代价错选 |

可重建矩阵位于 `tmp/router-matrix-20261005/performance_matrix.jsonl`，统计为同目录 `summary.json`。生成代码 [build_router_matrix.py](s3://lifekernel/data/wiki/cyanobacteria/scene-augmentation-202610/files/build_router_matrix.py?versionId=13e75e7b-5c88-4f06-99dd-18d6a92186b5)；无需新推理：

```bash
python3 projects/lab/蓝藻水华图像自适应智能识别模型库及水华面积算法研发/场景增强与路由归档-202610/build_router_matrix.py \
  --input-dir tmp/mechanism-results-20261005-uVavyV \
  --output-dir tmp/router-matrix-20261005
```

原 CSV 权威来源：服务器 `/home/tsk/projects/cyanobacteria_mae/experiments/v1-mechanism-scenes-20261004/evals/{pooled,dark_shadow,low_contrast,glare_wave}/per_image_metrics.csv`。

## 最相关的论文

### 分割直接先例：逐图 IoU 监督 RGB gate

*Adaptive Expert Selection for Crack Segmentation Using a Top-K Mixture-of-Experts Framework with Out-of-Fold Supervision*，Electronics 2026，15(2):407。[原文](https://www.mdpi.com/2079-9292/15/2/407)。

四个异构裂缝分割专家，五折 OOF 生成每图四个前景 IoU。gate 为 ResNet-18＋MLP，只输入 RGB；软标签为 `t_j = IoU_j / sum(IoU)`，用 KL 训练。注意标签是直接归一化，不是温度 softmax。OOF 阶段冻结专家 backbone、每折微调 decoder 2,160 iterations；副本仅生成监督，部署专家保持冻结。未定位到该论文官方公开代码。

2026-10-05 补查：完整 MoE 训练／OOF／融合代码和 gate 权重仍未找到，但已找到作者官方 [CrackRefineNet 仓库](https://github.com/AmmarOkran/CrackRefineNet)。这是 E4 单专家资源，基于 MMSegmentation 1.1.1，Apache-2.0 许可。README 提供 [RCFD 权重](https://drive.google.com/file/d/1p2KSbGwrH6LdBhFh92eUEbPgshkP-CXt/view)、[CFD 权重](https://drive.google.com/file/d/1gjXX9tE6y2I8udP8SKZmjd419NXPx9IK/view)、[Crack500 权重](https://drive.google.com/file/d/1hhGWZ-6jt9Drpjacs01ZAK9SqJyT3wFF/view)；本轮已打开三个文件落地页，未下载或加载 checkpoint。它们不是整套 MoE 权重，也未核实与 MoE 论文实验所用 E4 checkpoint 完全一致。

表 3 中，RCFD 最强单专家 65.41%，硬监督 Top-1 为 65.48%，软监督 Top-2 概率融合为 67.82%；后两项同时改变了监督和融合方式。可借鉴质量表、RGB gate 和软监督；Top-2 作为后续融合对照，需要逐像素概率图，现有 confusion 不能推导融合收益。我们的主系统仍先执行一个专家。

#### 训练到推理的实际流程

1. 专家池为 CEN’23、ECSN’24、CrackMaster、CrackRefineNet，来自作者此前不同架构的工作；以前未覆盖的数据集按原配置补训。
2. 在训练集内做五折，用其余四折微调专家 decoder，再在留出折预测并算单图 IoU，拼成 N×4 表。四专家乘五折是二十次短微调。原文没有充分展开 OOF 初始化 checkpoint 的来源；自己实现时需确保初始化也未见留出图像。
3. 每行 IoU 直接除以行和得到软目标；硬目标则取最大值的专家编号。ResNet-18＋MLP 看 RGB 预测四维 softmax，分别以 KL／CE 训练；专家不参与 gate 的反向更新。
4. 原文图片统一 512×512；AdamW，lr=1e-4，weight_decay=1e-4，batch=16，最多50 epochs，cosine＋linear warmup，前5轮冻结 gate backbone，随后解冻，patience=7。硬／软 gate 分别训练；准确 MLP 宽度等未由公开代码确认。
5. 推理时 gate 先给权重，选择前两名，仅在两者间重新归一化，再融合像素概率图。例如权重为0.5／0.3／0.15／0.05，Top-2输出为0.625P1＋0.375P2，随后得到二值分割；不是先二值化再投票。
6. gate 训练增强包括颜色扰动、灰度、翻转、±7°旋转、模糊，并沿用原 IoU 标签。我们强场景增强可能改变专家排名，应使用每个增强版本已实测的质量，不能沿用原图标签。

原文表3的前景IoU／二类mIoU如下（%）：

| 模型 | RCFD | Crack500 | CFD |
| --- | --- | --- | --- |
| 最强单专家 E4 | 65.41／81.97 | 62.02／79.56 | 54.57／76.81 |
| 硬监督 Top-1 | 65.48／81.62 | 63.11／80.02 | 55.21／77.24 |
| 软监督全专家融合 | 67.12／83.03 | 63.74／80.29 | 55.78／77.53 |
| 软监督 Top-2 | 67.82／83.34 | 64.31／80.65 | 56.24／77.86 |

来源为[论文原文](https://www.mdpi.com/2079-9292/15/2/407)，另可访问[作者上传的完整论文](https://www.researchgate.net/publication/399852306_Adaptive_Expert_Selection_for_Crack_Segmentation_Using_a_Top-K_Mixture-of-Experts_Framework_with_Out-of-Fold_Supervision)。文章以 CC BY 4.0 开放。原文表4的K=4结果与表3Soft略异；我们用同一个soft gate比较K=1/2/3，统一后处理，避免混入监督差异。

落地顺序建议：先实现本文的 IoU 软目标＋KL，得到可复用的文献对照；在相同编码与划分下加入 gap 排序。主比较仍为三个专家 Top-1 对 pooled，同时评估同一个 soft gate 的 Top-2 作为精度／计算量对照。裂缝权重不是蓝藻路由的必要依赖，直接复用现有蓝藻专家即可。尚未启动这些实验。

### 视觉代价敏感选择：保存专家差值

*Revisiting Example Dependent Cost-Sensitive Learning with Decision Trees*，ICCV 2013。[原文](https://openaccess.thecvf.com/content_iccv_2013/papers/Aodha_Revisiting_Example_Dependent_2013_ICCV_paper.pdf)。

用每样本的完整专家表现向量监督选择，式 8–10 使用两两正向表现差构建森林分裂准则；另比较预测各专家绝对表现再取最大值。ALOI 描述子选择实验中，winner 分类／性能回归／两两代价敏感森林的 precision 为 0.5675／0.5770／0.5878。它直接支持“错选代价应进入监督”，原实现是森林，不是神经网络排序损失。

### 可迁移排序实现与固定专家理论

*RouteLLM: Learning to Route LLMs with Preference Data*，2024。[原文](https://arxiv.org/html/2406.18665v3)、[官方训练代码](https://github.com/lm-sys/RouteLLM/blob/main/routellm/routers/matrix_factorization/train_matrix_factorization.py)。其 matrix factorization router 以 `sigmoid(s_a-s_b)` 建模两模型偏好，使用 logistic 损失。我们可将文本编码换成图像编码、人工偏好换成实测 IoU 胜负；再加入质量差权重属于本项目适配。

*Mastering Multiple-Expert Routing: Realizable H-Consistency and Strong Guarantees for Learning to Defer*，ICML 2025。[原文](https://proceedings.mlr.press/v267/mao25c.html)。支持固定专家后学习代价敏感路由。二专家损失为 `c_a softplus(s_a-s_b) + c_b softplus(s_b-s_a)`；令代价为各自相对两者最好表现的 regret，可导出下方单对损失。三对共享分数求和是我们的方案，不直接继承论文多专家一致性定理。

## 推荐的一条主路线

```text
RGB → 与专家一致的可见中心裁剪 → 224px 图像编码
    → 小型 MLP 输出三个分数 → argmax → 运行一个分割专家
```

先使用冻结的 ImageNet 预训练 ResNet-18，只训练小型 MLP，适应当前仅 186 个独立源图的规模。第一版不叠加手工统计、原型库或复杂门控。三个输出共享同一网络，避免三个独立 pair 分类器产生循环偏好。

设 `q_ia` 是图 i 上专家 a 的实测前景 IoU，`s_ia` 为 router 分数：

```text
L = mean_over_images_and_3_pairs(
    abs(q_ia-q_ib) * softplus(-sign(q_ia-q_ib) * (s_ia-s_ib))
)
```

这让近乎平手的选择轻罚、损失大的错选重罚。例如 81% 对 80% 与 81% 对 50%，普通 winner CE 都只表示“选前者”；差值监督区分 1 点与 31 点。平局权重为零，不逐图归一化差值。分数表示相对适配性，不解释成校准后的绝对 IoU。

同一编码器、同一日期折比较 winner CE、IoU 直接归一化＋KL、无 gap 的 pairwise logistic、gap 加权 pairwise logistic。前两项是常见监督对照，第三项隔离 gap 权重的作用。先完成这组路由，不重训专家、不自动增加种子；Top-2 融合和 pooled 第四候选以后独立消融。

## 开发与评测协议

- 现有 validation 作为 router 开发数据，按六个日期做 leave-one-date-out；同源九变体全部同折。预处理保持专家实际可见范围：`SmallestMaxSize(896) → CenterCrop(896,896)`，再缩小供 router 使用。
- 外折仅产生 router 折外预测，不用于该折逐 epoch 选模；需早停时在其余日期内部留组。最终配置确定后，在全部开发数据拟合最终 router，再评测机制增强 test 的 1,737 张图。
- 原 validation 曾用于专家 checkpoint 选择，因此这是固定已选专家条件下的 router CV，不称为 expert OOF。机制增强 test 尚未推理，但源图对应的旧增强 test 以前评测过，不声称这些源图从未用于项目分析。
- 主表统一报告混合模型、三个专家、实际 router、三专家 oracle 的全局 fgIoU／bgIoU／mIoU、分场景指标与 router＋一个专家的实测延迟；平均单图 regret 单列。
- 路由训练用单图 fgIoU 差值，最终指标用被选预测的混淆计数重新汇总。单图最高 IoU 选择与全局 IoU 最优 oracle 不是同一个目标，保留现有两种 oracle 口径。
- RGB 是推理输入；场景、真值 IoU、所有专家输出只用于离线监督或评测，不进入在线 router。

论文方法主线建议表述为“成像机制驱动专家专化＋性能差异感知路由”。当前已有互补空间与监督矩阵，下一阶段要获得实际路由成绩和 gap 消融结果。

## 毕业论文定位复核

2026-10-05，用户指出裂缝论文与自己 idea 高度重合，要求明确判断是否仍可作为毕设。Jarvis 的判断：按本人此前提出的两个大模块／主要创新点要求，当前方案原样完成不足以支撑两个已成立的创新点；保留蓝藻项目、数据、专家及性能矩阵，把已有质量监督路由定位为文献基线。此判断是研究建议，不是学校评审结论，也不是用户已经决定转题。

裂缝论文已经覆盖完整模型专家池、逐图 IoU 监督、RGB gate、软监督与 Top-K。换应用、三个代替四个专家、换 gate 骨干，以及把 KL 换成已有代价敏感排序，都不能自动成为独立主要创新。此前“成像机制驱动专家专化＋性能差异感知路由”仅是技术路线名称，不等于两个论文创新点已成立。

优先研究问题建议转为“怎样构造能被图像路由器实际利用的互补专家”，将固定人工场景增强作为起点，而不是将其直接命名为新方法。对照需要固定路由器，比较场景专化专家、相同数据和架构的无场景专化专家池及 pooled，以区分专化机制、多个模型容量和路由收益。现有 oracle 空间提供继续研究的理由，但不替代实际系统收益或新机制。第二个主要模块仍未冻结；不将一个流程的专家训练与 gate 训练自然拆成两个创新点。本轮只评估定位，未启动新训练。
