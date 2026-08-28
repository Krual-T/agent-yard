---
type: Research Literature Map
title: 蓝藻视觉识别论文库与研究脉络
description: 维护蓝藻分割、数据增强、域适应、场景专家与 MAE 路由相关的已核验论文和项目判断
tags: [research, literature, cyanobacteria, segmentation, domain-adaptation, mixture-of-experts]
status: draft
generated:
  by: lifekernel-agent
  at: 2026-08-28T14:56:44+08:00
sources:
  - id: paper-collection-request
    resource: conversation://lifekernel/2026-08-28-paper-library
    author: human:tang-shaokun
  - id: fewtd-paper
    resource: https://doi.org/10.1016/j.patcog.2026.113198
    author: Elsevier
  - id: lmod-yolo-paper
    resource: https://doi.org/10.1038/s41598-026-66858-7
    author: Springer Nature
  - id: orchardda-yolo-paper
    resource: https://doi.org/10.1007/s10044-026-01754-4
    author: Springer Nature
  - id: hvi-cidnet-paper
    resource: https://openaccess.thecvf.com/content/CVPR2025/html/Yan_HVI_A_New_Color_Space_for_Low-light_Image_Enhancement_CVPR_2025_paper.html
    author: CVF
  - id: mamba-adaptor-paper
    resource: https://openaccess.thecvf.com/content/CVPR2025/html/Xie_Mamba-Adaptor_State_Space_Model_Adaptor_for_Visual_Recognition_CVPR_2025_paper.html
    author: CVF
  - id: lwtformer-paper
    resource: https://openaccess.thecvf.com/content/CVPR2026F/html/Ruan_LWTformer_A_Detail-Aware_Learnable_Wavelet-Transformer_for_Ancient_Chinese_Character_Image_CVPRF_2026_paper.html
    author: CVF
  - id: tg-ecnet-paper
    resource: https://proceedings.mlr.press/v267/sun25k.html
    author: PMLR
---

# 蓝藻视觉识别论文库与研究脉络

## 当前结论

论文库不应只放在 Wiki，也不应把 PDF 直接提交到 Git。当前建议采用三层结构：

1. **文献与附件层**：以 Zotero 作为题录、引用键、Collection、标签和 PDF 的权威库；Git 忽略的 `.lifekernel/papers/` 仅作为导入暂存区，不作为长期文献库。
2. **研究知识层**：Wiki 只保存已经核验的正式题名、来源、代码状态、阅读结论、与当前项目的关系、采用或排除理由以及研究脉络。
3. **项目行动层**：具体复现、实验设计和待办仍进入蓝藻项目 handoff，不让论文库退化成任务流水账。

Wiki-only 方案虽然便于 Agent 检索和 Git 审计，但不适合管理 PDF、BibTeX、引用键、重复文献、附件同步和数百篇条目。文献管理器只解决“有什么资料”，Wiki 解决“这些资料对汤少坤的目标意味着什么”；二者不应互相替代。

## 当前工具落地

2026 年 8 月 28 日，本机已安装 Zotero 10.0.1 和官方 Chrome Connector，并建立 `蓝藻硕士论文 / 00-待核验`：首批 7 篇论文题录全部导入，其中 5 篇带 Stored File PDF，2 篇仅保留已核验题录与出版社入口。导入后已撤销初始化用的持久写授权；LifeKernel 当前只能通过 Zotero 官方本地 API 免认证读取，未经再次授权不能写入或修改 Zotero 库。

当前不安装 Obsidian，也不安装 Better BibTeX、Zotero Integration 等第三方插件。后续维护边界为：

- Zotero 保存单篇论文的题录、PDF、原始批注、阅读状态和正式引用关系；
- Wiki 保存跨论文比较、方法脉络、采用或排除判断，以及这些判断对蓝藻实验和论文结构的影响；
- LifeKernel 从 Zotero 读取数据时只生成可重建的单向派生内容，不建设 Zotero、Obsidian、Wiki 三套双向同步；
- 等正式写作工具明确为 Word、LibreOffice、LaTeX 或 Markdown 后，再判断是否需要 Better BibTeX 或 Obsidian 界面。

## 首批小红书线索核验

截至 2026 年 8 月 28 日，7 条小红书线索已全部还原为正式论文。已在本机收集 5 篇开放原文；FEWTD 和 OrchardDA-YOLO 当前只有出版社付费全文入口。6 篇存在论文指定或作者官方 GitHub；Mamba-Adaptor 尚未找到官方代码。

| 优先级 | 收藏别名 | 正式论文 | 原文状态 | 官方代码状态 | 对蓝藻项目的判断 |
| --- | --- | --- | --- | --- | --- |
| A | MSDSA | *Frequency-enhanced wavelet transformer based decoder for medical image segmentation*，Pattern Recognition 2026 | 出版社入口；未取得开放全文 | [FEWTD](https://github.com/yongchangxu/FEWTD)，源码可访问，文档和权重不足 | 与分割解码器、多尺度边界和频域建模直接相关；先评估高分辨率复杂度 |
| A | TaskMoE | *Task-Gated Multi-Expert Collaboration Network for Degraded Multi-Modal Image Fusion*，ICML 2025 | [PMLR 开放全文](https://proceedings.mlr.press/v267/sun25k.html)，已下载 | [TG-ECNet](https://github.com/LeeX54946/TG-ECNet)，含 `TaskMoE` 实现 | 与“场景提示 → 稀疏专家路由”的结构最直接，优先拆解并改造到 MAE/分割 |
| A | OrchardDA-YOLO | *OrchardDA-YOLO: a semi-supervised domain adaptation object detection framework for orchard scenarios*，Pattern Analysis and Applications 29 (2026)，文章号 170 | 出版社付费全文；未下载 | [OrchardDA-YOLO](https://github.com/moc5402-sketch/OrchardDA-YOLO)，可访问但无许可证和论文权重 | 域适应机制值得研究，但检测到分割的改造成本较高 |
| B | Mamba-Adaptor | *Mamba-Adaptor: State Space Model Adaptor for Visual Recognition*，CVPR 2025 | [CVF 开放全文](https://openaccess.thecvf.com/content/CVPR2025/html/Xie_Mamba-Adaptor_State_Space_Model_Adaptor_for_Visual_Recognition_CVPR_2025_paper.html)，已下载 | 尚未找到官方仓库 | 采用 Vision Mamba 时再深入；当前复现风险较高 |
| B | WACGA | *LWTformer: A Detail-Aware, Learnable Wavelet-Transformer for Ancient Chinese Character Image Restoration*，CVPR 2026 Findings | [CVF 开放全文](https://openaccess.thecvf.com/content/CVPR2026F/html/Ruan_LWTformer_A_Detail-Aware_Learnable_Wavelet-Transformer_for_Ancient_Chinese_Character_Image_CVPRF_2026_paper.html)，已下载 | [LWTformer](https://github.com/INWLY/LWTformer)，核心代码可访问，完整复现资产不明确 | 可作为边界和方向性高频细节模块消融，不是场景专家论文 |
| B | LCA | *HVI: A New Color Space for Low-light Image Enhancement*，CVPR 2025 | [CVF 开放全文](https://openaccess.thecvf.com/content/CVPR2025/html/Yan_HVI_A_New_Color_Space_for_Low-light_Image_Enhancement_CVPR_2025_paper.html)，已下载 | [HVI-CIDNet](https://github.com/Fediory/HVI-CIDNet)，代码、权重和 MIT 许可可访问 | 只作为低照度、亮度与颜色解耦增强支线，不直接替代原图或分割模型 |
| C | LMOD-YOLO | *LMOD-YOLO: a lightweight YOLO model for marine organism visual detection*，Scientific Reports，2026 年 8 月 28 日仍为 Article in Press | [开放全文](https://www.nature.com/articles/s41598-026-66858-7)，已下载 | [LMOD-YOLO](https://github.com/yangxyyy/LMOD-YOLO)，论文指定但复现资产不完整 | 主要是轻量检测和 Jetson 部署参考，不是蓝藻分割核心文献 |

两个收藏别名不能被当成独立论文：`WACGA` 是 LWTformer 中的模块，`TaskMoE` 是 TG-ECNet 官方代码中的模块。保留别名是为了从小红书和未来检索中命中，但正式引用必须使用论文题名。

## 维护合同草案

每篇论文至少经过以下状态，而不是收藏后直接进入“已读文献”：

`线索 → 正式身份已核验 → 原文可访问/受限已记录 → 粗读筛选 → 深读 → 复现评估 → 采用或排除`

最小记录字段：正式题名、作者、年份与 venue、DOI/arXiv/官方页面、开放性、官方代码及许可证、数据与权重状态、任务类型、核心方法、关键证据、局限、与蓝藻项目的关系、当前状态和下一步。只有形成跨论文关系、项目判断或可复用结论时才写入 Wiki；原始 PDF、BibTeX 导出、临时批注和自动抓取结果留在文献管理器或 `.lifekernel/`。

## 下一步

1. 深读 TG-ECNet 的 task prompt、noisy top-k gating、专家负载均衡和 Stage 1/2 代码，形成面向蓝藻场景专家与 MAE 的最小改造草图。
2. 读取 FEWTD 的 `MSDSA.py` 与 `MDWA.py`，估算在当前分辨率下的显存和复杂度，决定是否值得进入 V1 增强之外的模型支线。
3. 结合 OrchardDA-YOLO 代码恢复论文方法；若需要完整付费原文，再通过学校数据库合法访问。
4. 把 HVI-CIDNet、LWTformer 和 Mamba-Adaptor 保留为模块候选，不立刻并入近期 V1-only 增强实验。
5. 后续新增论文统一先进入 Zotero 的 `00-待核验`，核验题录、原文和代码后再进入阅读与研究判断；Wiki 不镜像全部条目，也不自动把收藏或 Zotero 收录等同于认可。
