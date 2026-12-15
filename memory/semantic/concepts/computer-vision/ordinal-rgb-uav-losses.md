---
type: Research Report
title: RGB无人机与跨领域有序分类损失对照
description: 区分RGB无人机与跨领域损失；11月21日v1.1.1八项对照已完成四项，Sugar KL训练中、CORAL修正解码后重跑
status: draft
tags: [cyanobacteria, ordinal-classification, uav, rgb, loss, label-distribution-learning]
generated:
  by: agent:jarvis
  at: '2026-11-21T01:51:32+08:00'
sources:
  - resource: conversation://codex/01a1f863-b0f6-7e23-b4ee-fa77dd2e663a
    author: human:tang-shaokun
    title: 本人要求讨论专家路由训练的有序损失、各领域成熟与领先方法，并强调区分RGB无人机遥感
  - resource: https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0318097
    title: SugarViT，PLOS ONE 2025；无人机病害程度、RGB-only实验与三项KL损失
  - resource: https://arxiv.org/html/2505.03808
    title: Nasios，2025；多源卫星蓝藻密度回归及阈值分级
  - resource: https://www.mdpi.com/2072-4292/18/13/2147
    title: Bloom or Bluff，2026；卫星RGB合成图像的四级水华判断
  - resource: https://www.sciencedirect.com/science/article/pii/S0168169926002607
    title: B-COR，2026；无人机多光谱时序产量预测，有序分类与边界调制
  - resource: https://arxiv.org/html/2504.17813
    title: CLOC，CVPR 2025；CE与多间隔N-pair损失，医疗五级分级基准
  - resource: https://proceedings.mlr.press/v306/lee26bd.html
    title: ConOrd，ICML 2026正式入口
  - resource: https://arxiv.org/html/2607.08109
    title: ConOrd全文；有序对比与中心损失、年龄和图像视频质量基准、kNN推理
  - resource: https://github.com/Raschka-research-group/coral-pytorch
    title: CORAL与CORN作者实现；累计阈值及条件阈值BCE
  - resource: https://rauldiaz.github.io/pdfs/sord_cvpr_2019.pdf
    title: SORD，CVPR 2019；距离软标签与交叉熵
  - resource: https://arxiv.org/abs/1709.05424
    title: NIMA，TIP 2018；评分直方图与累积分布EMD损失
  - resource: https://arxiv.org/html/2501.11561
    title: DeQA-Score，CVPR 2025；质量等级分布KL、文本CE及多数据集fidelity loss
  - resource: https://arxiv.org/html/2511.07812
    title: Q-Scorer，AAAI 2026；score token CE与连续质量MSE
  - resource: https://arxiv.org/html/2507.14533
    title: ArtiMuse作者稿；两阶段token CE、Token As Score与多美学数据集比较
  - resource: https://openaccess.thecvf.com/content/CVPR2026/papers/Cao_ArtiMuse_Fine-Grained_Image_Aesthetics_Assessment_with_Joint_Scoring_and_Expert-Level_CVPR_2026_paper.pdf
    title: ArtiMuse，CVPR 2026正式论文
  - resource: https://aclanthology.org/2022.coling-1.240.pdf
    title: NPCR，COLING 2022；作文相对分数差的MSE，发表时ASAP领先结果
  - resource: https://www.frontiersin.org/journals/artificial-intelligence/articles/10.3389/frai.2026.1842542/full
    title: PaSTO-GNN，2026；作文CORAL与期望分数辅助回归，区分校准前后验证结果
  - resource: https://github.com/inbarnachmani/SLACE
    title: SLACE，AAAI 2025作者代码；软标签累积交叉熵与表格基准
  - resource: https://www.statsmodels.org/stable/generated/statsmodels.miscmodels.ordinal_model.OrderedModel.html
    title: OrderedModel官方文档；传统有序logit与probit
  - resource: /semantic/entities/projects/cyanobacteria/thesis/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md
    title: 蓝藻开题文献核查；无人机RGB有序识别的既有先例与检索范围
  - resource: /semantic/entities/projects/cyanobacteria/classification/overview.md
    title: 项目已完成实验与当前冻结标签版本的权威记录
  - resource: /semantic/entities/projects/cyanobacteria/experiments/deeplab-v121.md
    title: 分割端CORN、Squared-CDF与CSNP的已完成实验，和整图分类分别记录
---

# RGB无人机与跨领域有序分类损失对照

核查日期：2026-11-21。用途：支持v1.1.1多专家、路由与pooled训练策略讨论，以及随后授权的八项损失对照。本人最初要求先讨论，后确认先完成八项损失训练，当前状态由[训练记录](/semantic/entities/projects/cyanobacteria/experiments/classification-v111-losses.md#v111八项有序损失对照2026-11-21)维护。本文按论文的数据集、输入、划分和指标描述领先结果；跨论文成绩按各自协议保留。

**当前判断：RGB无人机程度分级应优先查同类航拍任务，其次查其他平台的水华等级任务，再参考跨领域的通用有序损失。** 损失的基本机制可跨模态使用，具体效果还依赖可见信息、等级定义、采样及解码。SugarViT值得进入新候选；结合本项目已经完成的测试，E0和CLOC优先保留，ConOrd作为后续研究对照。

## RGB无人机需要怎样区分

每篇论文同时记录四项：拍摄平台与视角；实际进入模型的波段；标签的物理或视觉含义；输出是整图等级、像素类别还是连续量。RGB卫星合成图、由多光谱截取的RGB反射率、普通相机RGB照片，分别保留成像条件。

| 对照位置 | 已核查工作与实际设置 | 实际监督及可迁移部分 |
| --- | --- | --- |
| 优先：无人机RGB程度识别 | [SugarViT，PLOS ONE 2025](https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0318097)：甜菜病害程度，原始五波段反射率影像，包含RGB-only实验；单株裁块 | 人工等级构造标签分布；三项KL联合训练。可借鉴程度歧义与分布监督，迁移时记录相机和裁块差异 |
| 同对象、不同平台及波段 | [Nasios，2025](https://arxiv.org/html/2505.03808)：Sentinel-2与气象、地形融合，标签源于现场蓝藻密度 | 先回归密度平方根，再用折外预测调分级阈值。保留回归到等级的思路；浓度标签与本项目视觉严重程度分别定义 |
| 同对象、RGB卫星图 | [Bloom or Bluff，2026](https://www.mdpi.com/2072-4292/18/13/2147)：卫星RGB合成图，视觉语言模型四级程度判断 | 可作视觉分级先例。专用有序训练损失需有方法或代码依据后记录，提示分级本身单独归类 |
| 无人机、多光谱时序 | [B-COR，2026](https://www.sciencedirect.com/science/article/pii/S0168169926002607)：小麦产量，包含连续产量和有序产量类别 | 摘要确认回归项、有序分类项、边界偏差调制；具体公式待全文核对。输入信息和任务尺度按多光谱时序记录 |
| 跨领域同类等级结构 | CLOC医疗分级、ConOrd年龄与质量、NIMA美学评分 | 提供阈值、分布和有序表征的机制与公开实现；效果迁移由蓝藻验证集比较 |

SugarViT把人工病害等级作为高斯标签分布的中心，目标分布宽度是建模设定；推理用预测分布的期望。论文Eq.5—9为：

`L = L_ld + L_exp + L_smooth`

`L_ld`比较目标与预测离散分布；`L_exp`比较以其均值、方差构成的高斯分布；`L_smooth`用移位分布的对称KL约束平滑。其RGB实验来自多光谱传感器可见光通道，环境参数用于预训练监督。该论文提供相关先例和组内对照，后续选择方法时保留这些条件。

蓝藻领域已有先例、检索范围和开题定位统一见[开题文献核查](/semantic/entities/projects/cyanobacteria/thesis/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md#第二项工作的定位调整)。截至本轮检索，尚未找到“RGB无人机＋蓝藻视觉程度＋显式有序训练”的公开统一榜单和同设定直接论文；本项目比较应预先固定日期隔离、标签版本和评价指标。

## 成熟损失怎样利用类别顺序

这是经典有序回归／有序分类问题。等级有先后关系，相邻等级的实际间隔由任务另行约定。通用方法主要把顺序放进输出阈值、目标分布、预测分布距离或样本间关系。

| 成熟方法 | 损失与编码 | 对五级蓝藻任务的影响 |
| --- | --- | --- |
| 有序logit／probit | 对阈值划出的类别概率求负对数似然 | 传统表格评分与等级基准；与神经网络阈值BCE分别命名。见[官方实现](https://www.statsmodels.org/stable/generated/statsmodels.miscmodels.ordinal_model.OrderedModel.html) |
| CORAL | K−1个累计阈值目标，BCE；配合保证秩一致的参数结构 | y=2可编码为[1,1,0,0]，表示是否高于0、1、2、3；需要更换输出头。见[作者实现](https://github.com/Raschka-research-group/coral-pytorch) |
| CORN | 条件阈值BCE，在对应条件样本子集训练，再用概率乘积恢复累计概率 | 同样学习阈值顺序，采样与概率还原遵循其定义 |
| SORD／标签分布学习 | 按等级距离生成软标签，再用软目标CE或KL | 可保留五类softmax；需要确定目标宽度。见[SORD](https://rauldiaz.github.io/pdfs/sord_cvpr_2019.pdf) |
| CDF损失／NIMA EMD | 比较预测和目标的累计概率，按所跨等级累计误差 | 保留五类概率；适合按距离计罚。NIMA用r=2的归一化CDF范数，公式与单纯CDF平方项分别记录。见[NIMA](https://arxiv.org/abs/1709.05424) |
| 分数回归／成对排序 | MAE、MSE、Huber，或对成对分数差、相对顺序监督 | 等级被映射到数轴；需要明确间隔及连续预测的等级解码规则 |

固定目标分布时，KL与软目标CE对模型参数的梯度相同。软标签的分布形状承担了部分有序建模。CORAL依赖其输出约束，普通多分类CE搭配one-hot时则对各错误类别采用相同的目标形式。

对本项目的单位间隔0—4序位，可定义：

`F_p(t) = sum_{k<=t} p_k`

`L_RPS = (1/4) * sum_{t=0}^3 (F_p(t) - 1[y<=t])^2`

它是归一化的CDF平方损失，可作为`CE + lambda * L_RPS`的距离项。`sum abs(F_p-F_q)`在单位间隔上对应一维Wasserstein-1；名称和平方CDF损失分别使用。期望分数MSE还会受到不同分布具有相同期望的影响，使用时保留类别或分布监督。

## 各领域近期领先方法实际用了什么

“领先范围”保留论文发表时的比较对象。质量、美学和部分年龄研究预测连续分数，属于有序评分／回归，与固定五级分类共享顺序结构。

| 领域与任务 | 成熟方法及loss | 近期领先或代表工作：实际loss与范围 |
| --- | --- | --- |
| 医疗：糖网、骨关节炎程度 | 累计阈值BCE、距离软标签CE、分数回归 | [CLOC，CVPR 2025](https://arxiv.org/html/2504.17813)：**CE＋多间隔N-pair有序对比损失**，学习相邻等级间隔。论文ResNet-50统一对照中，IDRiD五级413／103划分Accuracy73.79%、MAE0.4078；KOA五级MAE0.4167 |
| 年龄／年龄段 | CORAL／CORN阈值BCE、SORD软标签CE、标签分布KL、MAE | [ConOrd，ICML 2026](https://arxiv.org/html/2607.08109)：**按等级差连续加权的对比损失＋中心损失**，完整方法用训练参考特征kNN推理。Table 1在MORPH II报告MAE1.96；各数据集名次分别判断 |
| 图像／视频质量 | MAE／MSE、成对排序、NIMA式EMD | [DeQA-Score，CVPR 2025](https://arxiv.org/html/2501.11561)：**五级质量分布KL＋其他文本token CE**，多数据集联合训练另加fidelity loss。[Q-Scorer，AAAI 2026](https://arxiv.org/html/2511.07812)：**score token CE＋连续MOS的MSE**；KonIQ单数据集训练及跨数据集比较中报告强结果。ConOrd在自身质量协议使用有序对比＋中心损失 |
| 图像美学评分 | NIMA：**评分直方图EMD／CDF距离** | [ArtiMuse，CVPR 2026](https://arxiv.org/html/2507.14533)：两阶段均为**普通next-token CE**；用专用评分token及概率期望解码。Table 3的AVA PLCC0.826、PARA PLCC0.958；各模型训练数据与适配协议一并比较 |
| 作文／能力评分 | 分数MSE、成对排序、[NPCR](https://aclanthology.org/2022.coling-1.240.pdf)的**成对相对分数差MSE**（COLING 2022发表时ASAP领先） | [PaSTO-GNN，2026](https://www.frontiersin.org/journals/artificial-intelligence/articles/10.3389/frai.2026.1842542/full)：**CORAL＋0.08倍期望分数辅助回归**，作为近期显式有序方案；AES2.0的80／20验证QWK为0.8144，校准后0.8329，论文表内另有更高的ET-GNN结果。此处不把该方法列为当前总榜第一 |
| 表格等级：质量、满意度、风险等 | 有序logit／probit NLL；树模型的CE、回归或定制有序目标 | [SLACE，AAAI 2025](https://github.com/inbarnachmani/SLACE)：**距离软标签＋累积概率交叉熵**，作者在表格有序基准报告领先；代码包含葡萄酒质量、汽车评价等真实等级及回归离散化数据。领域应用与其实际基准分别记录 |

QWK、MAE、SRCC、PLCC在这些论文中经常承担评价职责。训练是否使用相应损失，以方法公式和作者实现为准；QWK高的模型可能训练于CE、BCE、KL或MSE。

## 回到蓝藻训练策略

### 本项目已经试过与尚未试过

11月21日01:51回看已完成记录：整图分类v1.1已完整训练E0、CLOC、ConOrd和SOL，并完成固定双best的同709张原图测试。ConOrd验证领先，测试按相同Macro-F1选模时落后于E0；CLOC的Macro-MAE选中模型测试等级误差更小。具体两套选模结果统一见[分类训练记录](/semantic/entities/projects/cyanobacteria/experiments/classification-severity-v11.md#e0与cloc原图测试2026-11-19)、[ConOrd测试](/semantic/entities/projects/cyanobacteria/experiments/classification-severity-v11.md#11月20日conord与已完成专家原图测试)和[SOL测试](/semantic/entities/projects/cyanobacteria/experiments/classification-severity-v11.md#11月20日sol完成与原图测试)。前版建议优先ConOrd侧重了验证表现，本次结合已有测试调整后续候选顺序；测试查看范围随方法选择一并披露。

| 方法或系统 | 已有实验状态 |
| --- | --- |
| E0正则化CE配方 | v1.1完整训练及测试；v1.1.1完整训练及独立验证，新版尚未测试 |
| CLOC、ConOrd、SOL | v1.1完整训练、验证与测试；v1.1.1尚未训练 |
| 相同采样的纯加权CE消融 | v1.1运行16轮后暂停，尚无完整对照结论 |
| 三场景专家、rank_mae有序RGB路由、pooled | v1.1均完成；暗光和低对比专家对应场景优于E0，pooled验证略优于路由；v1.1.1尚未训练 |
| SORD、CORN、CE＋CDF/RPS、NIMA式EMD | 11月21日已完成v1.1.1训练与双best独立验证；其中CORN、Squared-CDF此前也在DeepLab像素分割中试过 |
| SugarViT式三项KL | 11月21日训练中 |
| CORAL | 11月21日发现统一argmax适配限制预测等级，旧结果退出排名；已修正原生阈值计数解码，从原始预训练独立重跑 |
| SLACE、独立CE＋期望分数回归方案 | 11月21日正式队列待跑 |
| DeQA-Score、Q-Scorer、ArtiMuse完整模型方案 | 已调研，尚未训练；其视觉语言评分结构需另行适配 |

[DeepLab分割实验](/semantic/entities/projects/cyanobacteria/experiments/deeplab-v121.md)已试CE＋Dice、CORN＋Dice、基线＋Squared-CDF、基线＋CSNP。旧日期留出实验中，不同方法在等级误差和mIoU上各有取舍；最新88张全量训练没有验证或测试集，暂按实图复核比较。分割实验不作为整图分类效果证据。

### 后续候选

输入相近程度、监督语义和本项目已有验证、测试结果共同决定候选优先级。当前建议：

1. **成熟的少改动对照：SORD或CE＋CDF/RPS。** 保留五类头和单图推理，先明确软标签宽度或距离项权重；两个目标分别比较。
2. **相近航拍任务候选：SugarViT式标签分布学习。** 按五级定义重建目标分布，完整记录三个KL项、离散支持与解码。原论文的环境预训练另列条件。
3. **已有测试支持的有序方法：CLOC。** 旧v1.1按验证Macro-MAE选中的模型测试等级误差更小；其完整方法有批内正负配对和两阶段训练要求。E0完整配方继续保留为基线，结果和方法差异由[训练记录](/semantic/entities/projects/cyanobacteria/experiments/classification-severity-v11.md#a100有序方法串行比较)维护。
4. **后续表征对照：ConOrd。** 验证较好、测试回落，优先级随完整结果下调；适配时保留中心项和训练特征库kNN。SOL本轮总体较差，降低优先级。CORAL／CORN可作为需要改头的阈值方法候选。

11月21日本人确认先完成八项损失对照，02:33—02:34在R740与A100启动v1.1.1正式队列，沿用E0骨干、冻结标签与日期划分；各项从同一外部图像预训练重新开始。09:07已完成四项，两项训练、两项待跑；CORAL于09:03修正解码后重启。方法参数、目标／输出头／解码差异、实际成绩及E0同期比较统一见[八项损失训练记录](/semantic/entities/projects/cyanobacteria/experiments/classification-v111-losses.md#v111八项有序损失对照2026-11-21)。本轮为固定超参、单种子筛选，测试集保持封存。

选定分类目标后，三专家与pooled统一使用该目标及可比配方；路由沿用已含等级绝对误差的rank_mae目标。E0保留已有CE配方作为对照，后续专家初始化另按策略决定。输入为RGB不会直接决定唯一最优loss；独立日期上的Macro-MAE、Macro-F1、跨两级错误与重度低估共同支持后续取舍。
