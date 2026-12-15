---
type: Research Report
title: 蓝藻论文Introduction精读与开题第一章重写
description: 五篇蓝藻论文Introduction精读与助手第一章的历史版本；11月22日本人另给修订稿后进入第二章写作
status: draft
generated:
  by: agent:jarvis
  at: "2026-12-15T20:20:18+08:00"
sources:
  - id: chapter-one-applied-closing-feedback
    resource: conversation://codex/01a1fea9-8ab1-7440-9993-21c88606f739
    author: human:tang-shaokun
    title: 本人建议删去题目用词解释，以实际需求、研究工作和业务支撑收束第一章
  - id: implementation-plan-applied-context
    resource: ../../../../projects/lab/蓝藻水华图像自适应智能识别模型库及水华面积算法研发/文档/蓝藻水华图像自适应智能识别模型库及水华面积算法研发实施方案.docx
    author: project-document
    title: 本轮经AnyDoc核读第1.1、1.2及2.3节，确认太湖业务目标及面积换算所需的信息
  - id: chapter-one-selection-rationale-feedback
    resource: conversation://codex/01a1fea9-8ab1-7440-9993-21c88606f739
    author: human:tang-shaokun
    title: 本人认为第一章不应引用论文，原稿过于像研究现状
  - id: chapter-one-label-noise-feedback
    resource: conversation://codex/01a1fea9-8ab1-7440-9993-21c88606f739
    author: human:tang-shaokun
    title: 本人说明Kappa只是顺带提及，第一章删去该指标，保留程度标注偏差影响F1评价的动机
  - id: chapter-one-narrative-request
    resource: conversation://codex/01a1fea9-8ab1-7440-9993-21c88606f739
    author: human:tang-shaokun
    title: 本人对开题整体叙事不满意，要求实际下载蓝藻论文精读Introduction，先重写第一章并提出两类挑战的叙事
  - id: chapter-one-draft-artifact
    resource: s3://lifekernel/data/wiki/cyanobacteria-proposal-literature/introduction-reading-20261121/chapter-1-draft.md?versionId=16cc44e1-705b-40cd-b07b-b15a14f1ba96
    author: process:codex
    title: 第一章候选Markdown固定版本，已完整回读核对
  - id: wang-2023-publisher
    resource: https://doi.org/10.3390/su15021215
    author: Zhiyong Wang et al.
    title: 巢湖岸基相机水华语义分割与覆盖度监测
  - id: wang-2023-downloaded-pdf
    resource: s3://lifekernel/data/wiki/cyanobacteria-proposal-literature/introduction-reading-20261121/wang2023-chaohu.pdf?versionId=9c942cd7-55be-45c3-8a51-a7195a4f443c
    author: paper-authors
    title: 实际下载的19页PDF，Introduction为PDF第1—3页
  - id: tao-2026-publisher
    resource: https://doi.org/10.3390/electronics15204639
    author: Ran Tao et al.
    title: 太湖无人机与固定相机影像的Transformer水华分割
  - id: tao-2026-downloaded-pdf
    resource: s3://lifekernel/data/wiki/cyanobacteria-proposal-literature/introduction-reading-20261121/tao2026-taihu.pdf?versionId=50d73eea-45d9-49fd-9a3e-e992c2f5b461
    author: paper-authors
    title: 实际下载的20页PDF，Introduction为PDF第1—3页
  - id: nasios-2025-author-version
    resource: https://arxiv.org/abs/2505.03808v1
    author: Ioannis Nasios
    title: 卫星多源水华严重程度识别作者稿v1；关联期刊DOI为10.1016/j.rsase.2025.101800
  - id: nasios-2025-downloaded-pdf
    resource: s3://lifekernel/data/wiki/cyanobacteria-proposal-literature/introduction-reading-20261121/nasios2025-severity.pdf?versionId=80741a77-d3ac-49c4-9444-3611ab29dc12
    author: paper-authors
    title: 实际下载的21页作者稿，Introduction为PDF第1—4页，另核读第2.5节
  - id: schloer-2025-paper
    resource: https://elib.dlr.de/219745/
    author: Conrad Schloer and Ronny Hänsch
    title: Sentinel-2与CyAN监督的三级蓝藻风险像素预测
  - id: schloer-2025-downloaded-pdf
    resource: s3://lifekernel/data/wiki/cyanobacteria-proposal-literature/introduction-reading-20261121/schloer2025-risk.pdf?versionId=c2ada708-216b-4b03-8676-76bbd045b667
    author: paper-authors
    title: 实际下载的11页PDF，首页标记为接收作者稿，Introduction为PDF第1—2页，另核读III-B及III-C
  - id: hsieh-2025-paper
    resource: https://arxiv.org/abs/2510.18751v2
    author: Patterson Hsieh et al.
    title: Seg the HAB预印本v2
  - id: hsieh-2025-downloaded-pdf
    resource: s3://lifekernel/data/wiki/cyanobacteria-proposal-literature/introduction-reading-20261121/hsieh2025-segthehab-v2.pdf?versionId=4b50b281-8fae-4269-b98f-b896ac842810
    author: paper-authors
    title: 实际下载的9页预印本，Introduction为PDF第1—2页，另核读第3.3节
  - id: introduction-handbook
    resource: https://dy8q0bnq8y.feishu.cn/wiki/ULATwBu2MiLqqRkXxV6c2S7AnPd
    author: Research Starter Kit
    title: 如何写论文-Introduction，飞书文档revision 15
  - id: expert-gate
    resource: https://openaccess.thecvf.com/content_cvpr_2017/html/Aljundi_Expert_Gate_Lifelong_CVPR_2017_paper.html
    author: Rahaf Aljundi et al.
    title: 输入驱动的完整专家模型选择
  - id: crack-expert-selection
    resource: https://doi.org/10.3390/electronics15020407
    author: Ammar M. Okran et al.
    title: 裂缝分割专家选择与Top-K推理
  - id: sugarvit
    resource: https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0318097
    author: Maurice Günder et al.
    title: 无人机病害程度有序建模、RGB-only实验及标签分布监督
  - id: ordinal-segmentation
    resource: https://arxiv.org/html/2407.20959v2
    author: Ricardo P. M. Cruz et al.
    title: 像素有序表示与空间结构约束
  - id: f1-definition
    resource: https://scikit-learn.org/stable/modules/generated/sklearn.metrics.f1_score.html
    author: scikit-learn developers
    title: F1的计算定义及参考标签参数
  - id: test-label-errors
    resource: https://arxiv.org/abs/2103.14749
    author: Curtis G. Northcutt et al.
    title: Pervasive Label Errors in Test Sets Destabilize Machine Learning Benchmarks
---

# 蓝藻论文Introduction精读与开题第一章重写

## 本轮目标与交付

2026年11月21日晚，汤少坤对已有开题的整体叙事不满意，要求先把第一章写成能够承担论文Introduction功能的内容：说明研究对象和实际任务、已有研究、具体挑战，再引出本课题的研究内容与题目。本人提供了两条叙事线索：复杂成像条件下的场景专家与轻量选择；治理需求下的程度有序监督、跨级误判及人工标注分歧。后续章节留待以后讨论。[本轮说明](conversation://codex/01a1fea9-8ab1-7440-9993-21c88606f739)

此前交付的[助手第一章候选稿](../../../../projects/lab/蓝藻水华图像自适应智能识别模型库及水华面积算法研发/论文/开题报告/20261121/第一章-选题依据-重写稿.md)按11月22日本人进一步反馈改为选题依据：正文约1700个汉字、9个自然段，无论文引文和本章参考文献表。同日本人另行提供其他Agent修改后的五段第一章，要求参考其叙事方向、保留此前Jarvis文风，开始写第二章。当前写作结构与交付统一见[开题文献记录](/semantic/entities/projects/cyanobacteria/thesis/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md#11月22日研究动态的组织与核验)；下文保留此前助手第一章的精读依据与形成过程。题目继续建议为“基于无人机遥感影像的蓝藻水华视觉感知与分级方法研究”，尚未确认。

## 实际下载与阅读范围

已从期刊资源服务器、作者机构库和arXiv下载以下五篇完整PDF，使用项目固定AnyDoc运行时转为临时Markdown，逐篇读取Introduction，并按需要核读任务及损失定义。五份原件共51,397,637字节，均通过PDF解析；上传对象存储后逐份回读，与下载内容逐字节一致。原件的固定版本URI见本页sources，后续可用[对象存储入口](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/scripts/rustfs/README.md#上传与取回)取回。

| 论文与PDF版本 | Introduction组织方式 | 对本章的启发 |
| --- | --- | --- |
| [Wang等，2023，巢湖岸基相机](https://doi.org/10.3390/su15021215)，19页，精读第1—3页 | 从近岸水华积聚与治理需求，进入现场和卫星观测的时空限制，再说明相机画面的背景干扰，最后落到语义分割、小时级处理与覆盖度输出 | 具体说明谁在监测什么、输入是什么、结果如何被使用。分别保留该文以43组岸基相机为影像来源的任务设定与本课题以无人机为影像来源的任务设定 |
| [Tao等，2026，太湖无人机分割](https://doi.org/10.3390/electronics15204639)，20页，精读第1—3页 | 从生态与供水需求，转到现场、卫星及无人机观测，再介绍分割模型，落到水华多尺度形态、弱边界和Mask2Former方案 | 将水面干扰连接到像素误差及覆盖度。该文942张影像来自无人机与固定相机，后续综述其结果时按混合来源理解 |
| [Nasios，2025，卫星多源分级](https://arxiv.org/abs/2505.03808v1)，21页作者稿，精读第1—4页 | 从水环境风险和遥感价值，进入小型水体分级任务、多源数据获取及计算成本，再说明数据融合研究的目标 | 明确分级依据：其标签来自现场蓝藻密度。核读§2.5确认先回归密度平方根，再优化阈值获得等级；与RGB表观程度的标签语义分别描述 |
| [Schloer与Hänsch，2025，三级风险分割](https://elib.dlr.de/219745/)，11页接收作者稿，精读第1—2页 | 先定义蓝藻、水华及监测需求，再用CyAN的空间采样限制与Sentinel-2的波段差异，具体解释为何需要新的预测任务及配对数据 | 用输入、监督和输出清楚界定任务。其三级风险来自CyAN，§III-B及III-C采用DeepLabv3与像素分布加权交叉熵 |
| [Hsieh等，2025，Seg the HAB](https://arxiv.org/abs/2510.18751v2)，9页预印本v2，精读第1—2页 | 从监测价值进入已有系统输出的局限，以程度判断和空间定位的结合引出ALGOS | 用实际需要的信息解释输出为何要有不同粒度。§3.3确认其五级程度与二值水华掩膜，分割目标为BCE与Dice |

Schloer稿件的AnyDoc结果丢失Introduction标题，并有双栏段落交错，因此另用Poppler抽取前三页，恢复第I节及其A、B小节的阅读顺序。其他四篇的Introduction起止均已定位到下一节标题。正文分析采用转述，完整PDF作为回查依据。

通过lark-suite读取了Research Starter Kit的Introduction手册（revision 15）。其组织建议是“研究领域—已有工作—未解决问题—本文工作”，并要求具体说明困难发生在哪个场景、影响什么能力。本份开题另设研究现状一章，11月22日据本人反馈进一步明确两章分工：第一章借鉴引言说明任务和困难的方式，具体论文与方法比较另供第二章使用。

## 本章采用的叙事

先说明水华监测要获取位置、范围和程度；再介绍无人机RGB输入及两类输出：整图表观严重程度、像素局部覆盖程度。随后直接从实际任务展开复杂成像条件与程度判读两类挑战，引出拟研究内容，结尾落到太湖监测需求、程度与分布信息的输出及业务支撑。拟题保留在文首。第一章已删除逐篇论文介绍、模型名称比较和论文引文。

11月22日本人进一步建议删除结尾对题目用词的解释，提供了面向太湖流域水文水资源监测中心、侧重分割与实际面积量化的示例。当前候选借鉴其需求、工作和价值的结构，按本人的自适应感知与有序分级两项研究表述分类、分割及程度信息输出。该机构名称来自本人本轮示例，正文以面向其监测需求的方式表述，未据此更新项目正式合作单位或合同主体记录。

本轮用固定AnyDoc运行时转换并核读了项目目录中的实施方案。其第1.1、1.2节将太湖水华监测、预警研判与治理调度列为应用目标，第2.3节说明面积测算需要将分割像素与无人机航拍参数结合。结尾据此围绕视觉信息对监测应用的支撑收束；面积算法作为项目既有范围，由实施方案及[交付记录](/semantic/entities/projects/cyanobacteria/delivery-and-report.md)维护。

第一类挑战来自成像条件。反光遮蔽颜色纹理，暗光削弱细节，低对比减小水华与清水的差异；这些机制分别连接到整图误判、区域遗漏、误检和边界偏移。本课题的研究问题是蓝藻场景下的专家互补、选择可行性与实际执行开销。专家选择／条件计算的已有方法留存在本页及主文献记录，供第二章组织。

本人提出“模型很难一次性掌握三种场景”作为叙事线索。本稿将其落实为需要检验的问题：全场景联合训练的单模型作为对照，分别验证专家互补及路由收益。现有分类验证中pooled曾略优于路由，实验事实由[训练记录](/semantic/entities/projects/cyanobacteria/experiments/classification-severity-v11.md#全部场景联合训练的单模型baseline)维护。第一章没有将某一组织方式的优越性写成既定结论。

按需选择可减少相对于全专家执行的重复计算，专家库的总存储、选择网络和模型切换仍有成本。“轻量”是本课题拟研究的设计目标，后续由参数量、计算量及实际时延检验；本稿未将当前分类路由骨干直接描述为已经实现的轻量网络。

第二类挑战来自程度关系。等级偏差的大小会影响整体研判、重点区域判断和覆盖度计算；仅按类别是否相同构造监督时，等级之间的距离没有得到明确表达。本章据此引出无人机RGB表观程度任务中的有序监督适配。密度回归与阈值、三级风险分类、整图分级与二值掩膜等文献的方法边界留给第二章，检索依据仍见[此前的研究记录](/semantic/entities/projects/cyanobacteria/thesis/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md#有序分类与有序分割的先例)。

人工判读方面，明确区分等级边界的合理分歧和需要纠正的误标。本人描述了前后判读可能不同的情形，本轮尚无重复标注数据及其统计结果。有序监督及软目标的作用属于拟研究内容，不能据此预先保证所有标注问题均可消除。

## 标注偏差与评价

11月22日本人要求收回Kappa的展开，只需说明程度标注容易出现偏差，F1评价也可能受影响；写作要求由[开题规划](/semantic/entities/projects/hhu-masters-research-planning.md#当前阶段)维护。本章据此将该段改为“相邻等级标注偏差—参考标签影响F1—结合判据、复核和等级误差分析”，不另行引入一致性指标。

F1基于预测与参考标签计算TP、FP和FN，参考标签的偏差会影响计算结果。[官方定义](https://scikit-learn.org/stable/modules/generated/sklearn.metrics.f1_score.html) 测试标签错误影响模型评价已有公开研究，可作为这一通用问题的依据。[标签错误研究](https://arxiv.org/abs/2103.14749) 本课题尚未估计实际误标比例与指标偏移方向。等级偏差和跨级误判有助于描述错误程度，其计算同样依赖参考标签质量；标签复核与这些指标分别承担校验参考和描述误差的作用。

## 写作边界与复核结果

- 本轮只形成第一章候选，未调整后续章节的技术方案、实验规模与进度，也未启动训练。
- “污染程度”在正式正文中落为“水华表观严重程度”和“局部覆盖程度”，使输出与RGB图像的可见证据一致。
- 业务需求按已核读的公开征求意见稿表述；第一章简要提及，不展开公告时间、附录和条款，该处沿本人此前偏好不加引用。完整公开稿依据保留在[主文献记录](/semantic/entities/projects/cyanobacteria/thesis/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md#公开行标提供的任务依据)。
- 专家选择按分类和分割分别研究；整图与像素等级各自定义。没有预设单一联合网络，也没有要求两种等级逐级相等。
- 第一章已删去论文引文及本章文献表。各论文的来源与精读记录继续保存在本页，供研究现状与后续写作使用；整份报告其他章节仍沿用此前版本。
- 复核中保留了全场景单模型对照、方法收益的拟研究状态以及标注偏差影响评价的边界；题目与正文尚待本人审阅。
