---
type: Research Record
title: Benchmarking 场景的研究深度：方法、相似系统与采用建议
description: Benchmarking 的研究深度体现在能否从用户现象追到技术机制、验证证据和实际取舍，并随关键条件变化调整建议。DARPA 应用当时最先需要解决的是已有研究方法未被实际调用的问题。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/agents/research-depth.md
  title: Benchmarking 场景的研究深度：方法、相似系统与采用建议（重写前全文）
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/benchmarking-research-depth-20261015.md"
  title: "Benchmarking 场景的研究深度：方法、相似系统与采用建议 · original-research-record"
- resource: "https://publications.jrc.ec.europa.eu/repository/handle/JRC143235"
  title: "JRC 官方报告，2025"
- resource: "https://elicit.com/blog/systematic-review"
  title: "Elicit 官方说明"
- resource: "https://www.nasa.gov/reference/6-0-crosscutting-technical-management/"
  title: "NASA 决策分析 §6.8"
- resource: "https://www.gao.gov/products/gao-20-48g"
  title: "GAO 技术成熟度评估指南"
- resource: "https://www.darpa.mil/about/heilmeier-catechism"
  title: "DARPA 官方说明"
- resource: "https://www.dni.gov/files/documents/ICD/ICD-203.pdf"
  title: "ICD 203，正文第 5—6 页"
- resource: "https://engage.ifm.eng.cam.ac.uk/why-a-technology-roadmap-is-important/"
  title: "IfM 技术路线图说明"
- resource: "https://aclanthology.org/2024.naacl-long.347/"
  title: "Benchmarking 场景的研究深度：方法、相似系统与采用建议 · STORM，NAACL 2024"
- resource: "https://arxiv.org/html/2408.15232v1"
  title: "Benchmarking 场景的研究深度：方法、相似系统与采用建议 · Co-STORM，2024"
- resource: "https://arxiv.org/html/2409.13740v2"
  title: "Benchmarking 场景的研究深度：方法、相似系统与采用建议 · PaperQA2，2024"
- resource: "https://arxiv.org/html/1907.06554"
  title: "Benchmarking 场景的研究深度：方法、相似系统与采用建议 · Qulac，2019"
- resource: "https://arxiv.org/html/2504.21776v1"
  title: "Benchmarking 场景的研究深度：方法、相似系统与采用建议 · WebThinker，2025"
- resource: "https://arxiv.org/html/2506.11763v1"
  title: "DeepResearch Bench，2025 预印本"
- resource: "https://www.anthropic.com/engineering/multi-agent-research-system"
  title: "Anthropic 官方工程文章，2025"
- resource: "https://www.darpa.mil/research/programs/foundations-required-for-novel-compute"
  title: "FRANC 项目页"
- resource: "https://www.darpa.mil/research/programs/optimum-processing-technology-inside-memory-arrays"
  title: "OPTIMA 项目页"
---

# Benchmarking 场景的研究深度：方法、相似系统与采用建议

### 从用户的问题找到值得研究的项目

用户说小设备跑 AI 太耗电，听说减少数据搬移有帮助。耗电是已知现象，数据搬移是待验证的解释，计算、传感采集和通信也可能占主要开销。我可以沿这条线索查项目，同时保留其他解释。

DARPA 的 FRANC 探索内存中心计算拓扑和近存、存内计算，OPTIMA 研究紧凑、节能、可扩展的存内计算加速器，涉及存储计算单元和电路架构。两个项目都值得追查。最能改变建议的问题是设备能否更换或重新设计硬件。允许改硬件，就比较工作负载、存储访问、精度和外围开销。只能改软件，就保留这两个项目作原理参考，另查软件路线。用户暂时答不上来，也可以先讲清两条路线各自的依赖。

### 研究到什么程度可以作判断

借用 DARPA 的 Heilmeier 问题组，读项目时还原现有瓶颈、技术假设、作用机制及验证实验。按 NASA 决策分析的思路，优先调查那些答案不同就会改变选择的问题。初步调研可以止于候选及适用条件，正式选型还要核对同类任务、指标单位、验证环境和系统集成层级。公告目标、最低交付要求和结项状态都不足以确定 TRL，组件收益也要经过整机验证。

多项目比较可借鉴 Elicit，让每项指标展开到原文，缺失处留空。沿项目、公告和成果追查时，区分独立证据与同源转载，遇到反例先判断是条件差异、阶段变化还是真冲突，再更新推荐。布局问题还可按所需能力、候选技术、必要条件和验证节点组织路线图。

### DARPA 应用的改进顺序

当时两轮隔离用例里，模型都没读取 `technology-project-analysis`，还用最低交付要求判断成熟度，把研究重点扩大成排他限制。Skill 本身的效果仍待验证。我建议先查清加载问题，再完善项目发现和比较分析两个 reference，按真实任务补资料与工具，最后设计逐项展开证据的交互。

评测可沿用 S01，在相同资料和任务下分别检查方法调用、事实支持、机制解释、条件变化后的判断、表达及耗时成本，容许有依据的新候选。此次是定向研究，未改应用或 Skill，也未接入 `evidence-research`。

[《Benchmarking 场景的研究深度：方法、相似系统与采用建议》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/agents/research-depth.md)
