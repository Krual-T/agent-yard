---
type: Research Report
title: RGB无人机与跨领域有序分类损失对照
description: 无人机RGB蓝藻分级选损失时，SugarViT提供了相近航拍任务的分布监督先例，E0和CLOC有本项目v1.1测试支持。v1.1.1的八项筛选固定了标签、日期划分和预训练起点，同时保留各方法所需的输出头与解码。
tags:
- cyanobacteria
- ordinal-classification
- uav
- rgb
- loss
- label-distribution-learning
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/computer-vision/ordinal-rgb-uav-losses.md
  title: RGB无人机与跨领域有序分类损失对照（重写前全文）
- resource: "/semantic/entities/projects/cyanobacteria/classification/overview.md"
  title: "蓝藻分类研究"
- resource: "conversation://codex/01a1f863-b0f6-7e23-b4ee-fa77dd2e663a"
  title: "本人要求讨论专家路由训练的有序损失、各领域成熟与领先方法，并强调区分RGB无人机遥感"
- resource: "https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0318097"
  title: "SugarViT，PLOS ONE 2025；无人机病害程度、RGB-only实验与三项KL损失"
- resource: "https://arxiv.org/html/2505.03808"
  title: "Nasios，2025；多源卫星蓝藻密度回归及阈值分级"
- resource: "https://www.mdpi.com/2072-4292/18/13/2147"
  title: "Bloom or Bluff，2026；卫星RGB合成图像的四级水华判断"
- resource: "https://www.sciencedirect.com/science/article/pii/S0168169926002607"
  title: "B-COR，2026；无人机多光谱时序产量预测，有序分类与边界调制"
- resource: "https://arxiv.org/html/2504.17813"
  title: "CLOC，CVPR 2025；CE与多间隔N-pair损失，医疗五级分级基准"
- resource: "https://proceedings.mlr.press/v306/lee26bd.html"
  title: "ConOrd，ICML 2026正式入口"
- resource: "https://arxiv.org/html/2607.08109"
  title: "ConOrd全文；有序对比与中心损失、年龄和图像视频质量基准、kNN推理"
- resource: "https://github.com/Raschka-research-group/coral-pytorch"
  title: "CORAL与CORN作者实现；累计阈值及条件阈值BCE"
- resource: "https://rauldiaz.github.io/pdfs/sord_cvpr_2019.pdf"
  title: "SORD，CVPR 2019；距离软标签与交叉熵"
- resource: "https://arxiv.org/abs/1709.05424"
  title: "NIMA，TIP 2018；评分直方图与累积分布EMD损失"
- resource: "https://arxiv.org/html/2501.11561"
  title: "DeQA-Score，CVPR 2025；质量等级分布KL、文本CE及多数据集fidelity loss"
- resource: "https://arxiv.org/html/2511.07812"
  title: "Q-Scorer，AAAI 2026；score token CE与连续质量MSE"
- resource: "https://arxiv.org/html/2507.14533"
  title: "ArtiMuse作者稿；两阶段token CE、Token As Score与多美学数据集比较"
- resource: "https://openaccess.thecvf.com/content/CVPR2026/papers/Cao_ArtiMuse_Fine-Grained_Image_Aesthetics_Assessment_with_Joint_Scoring_and_Expert-Level_CVPR_2026_paper.pdf"
  title: "ArtiMuse，CVPR 2026正式论文"
- resource: "https://aclanthology.org/2022.coling-1.240.pdf"
  title: "NPCR，COLING 2022；作文相对分数差的MSE，发表时ASAP领先结果"
- resource: "https://www.frontiersin.org/journals/artificial-intelligence/articles/10.3389/frai.2026.1842542/full"
  title: "PaSTO-GNN，2026；作文CORAL与期望分数辅助回归，区分校准前后验证结果"
- resource: "https://github.com/inbarnachmani/SLACE"
  title: "SLACE，AAAI 2025作者代码；软标签累积交叉熵与表格基准"
- resource: "https://www.statsmodels.org/stable/generated/statsmodels.miscmodels.ordinal_model.OrderedModel.html"
  title: "OrderedModel官方文档；传统有序logit与probit"
---

# RGB无人机与跨领域有序分类损失对照

## 先分清相似之处

少坤特别要求区分无人机RGB与其他遥感输入。找先例时要同时看拍摄平台、实际波段、标签含义和输出尺度。那次检索尚未找到无人机RGB蓝藻视觉程度显式有序训练的统一榜单。

最接近的SugarViT用无人机拍摄甜菜，按单株裁块分病害程度。RGB实验取自五波段反射率影像，预训练另有环境参数监督。它以人工等级为高斯分布中心，人为设定宽度，联合三项KL，分别比较离散分布、由均值方差构成的高斯分布，以及移位分布的平滑性，推理取期望。迁移到普通相机整图时，这些差异都要保留。

同样研究水华的Nasios用Sentinel-2、气象和地形回归现场密度平方根，再用折外预测调分级阈值。Bloom or Bluff用卫星RGB合成图提示视觉语言模型做四级判断。两者回答的问题与航拍五级视觉监督各有差别。

## 损失与解码一起比较

- SORD按距离生成软标签，保留五类softmax。固定目标时KL与软目标交叉熵梯度相同。
- RPS对四个阈值的累计概率误差平方取平均，可加到CE上。NIMA用归一化CDF范数，单位间隔上的累计差绝对值之和对应Wasserstein-1。
- CORAL用四个累计阈值，2级编码为 `[1,1,0,0]`。CORN在条件样本上学习阈值，再连乘恢复累计概率。解码要匹配输出结构。

## 蓝藻实验给出的选择依据

v1.1同709张原图测试中，按验证Macro-MAE选模，CLOC五项主指标均优于E0。按Macro-F1选模，E0的Macro-MAE、F1和QWK更好，两者MAE相同，CLOC跨级大错更少，却低估了38张重度中的25张。ConOrd验证领先，按F1选模测试落后于E0，SOL总体较弱。三专家、路由和pooled均已完成，pooled验证略优于路由。

v1.1.1采用固定超参、单种子筛选，测试集封存。该轮阶段结果中，SORD、CORN、CE＋CDF/RPS、NIMA式EMD已完成双选模验证，SugarViT式KL在训。CORAL曾因统一argmax限制可预测等级，旧成绩撤出，改用阈值计数从头重跑。SLACE与CE＋期望分数回归尚待运行。

[Bloom or Bluff，2026；卫星RGB合成图像的四级水华判断](https://www.mdpi.com/2072-4292/18/13/2147) · [SugarViT，PLOS ONE 2025；无人机病害程度、RGB-only实验与三项KL损失](https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0318097)

延伸阅读　[蓝藻分类 v1.1.1：八项有序损失与 CORAL 诊断](/semantic/entities/projects/cyanobacteria/experiments/classification-v111-losses.md) · [分割端CORN、Squared-CDF与CSNP的已完成实验，和整图分类分别记录](/semantic/entities/projects/cyanobacteria/experiments/deeplab-v121.md) · [蓝藻开题文献核查；无人机RGB有序识别的既有先例与检索范围](/semantic/entities/projects/cyanobacteria/thesis/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md) · [蓝藻五级分类v1.1：日期划分、专家与路由](/semantic/entities/projects/cyanobacteria/experiments/classification-severity-v11.md)

[《RGB无人机与跨领域有序分类损失对照》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/computer-vision/ordinal-rgb-uav-losses.md)
