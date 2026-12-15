---
type: Note
title: 2026-11-24 复盘准备：明确评价取舍，接手知识构建
description: 11月24日的蓝藻分割验证中，SORD平均分割质量领先，EMD²找回了更多重度区域。少坤接手社科知识构建后追出了OCR迁移遗漏，当晚两份文件入库失败则另有数据库原因。
tags:
- daily-review
- personal-reflection
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/24/days/review.md
  title: 2026-11-24 复盘准备：明确评价取舍，接手知识构建（重写前全文）
- resource: "/episodic/2026/11/23/days/review.md"
  title: "2026-11-23 复盘准备：固定实验比较条件，让评审能独立判断"
- resource: "/episodic/2026/11/22/days/review.md"
  title: "2026-11-22 复盘准备：追查专家退化机制，明确开题表达层次"
- resource: "/episodic/2026/11/04/days/review.md"
  title: "2026-11-04 复盘：讲清交付流程，减少逐图用时"
- resource: "git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/lifekernel/jarvis-assistant.md"
  title: "LifeKernel Jarvis 个人助手演进"
- resource: "/semantic/entities/projects/cyanobacteria/segmentation.md"
  title: "蓝藻分割研究"
- resource: "/semantic/entities/projects/cyanobacteria/experiments/deeplab-v13-20261124.md"
  title: "DeepLab五级分割156张重训与v1.3覆盖"
- resource: "/episodic/2026/11/24/experiments/cyanobacteria-185-losses-validation.md"
  title: "185张五级分割的三组损失与日期留出验证"
- resource: "/semantic/entities/projects/cyanobacteria/annotation/multiuser.md"
  title: "蓝藻标注工作台：多人协作"
- resource: "/semantic/entities/projects/datgs/knowledge-base-v2.md"
  title: "DATGS 知识库 v2"
- resource: "/semantic/entities/projects/datgs/knowledge-base-v2/wiki-generation-and-concurrency.md"
  title: "DATGS Wiki 的生成链路、并发与冲突"
- resource: "git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/lifekernel/wiki-organization-ingest.md"
  title: "LifeKernel Wiki 的 sources、topics、journal 与 ingest 流程"
- resource: "/episodic/2026/11/24/maintenance/wiki-layout-ingest.md"
  title: "2026年11月24日 Wiki 目录迁移与 ingest 验收"
- resource: "/semantic/entities/sources/papers/hinton-2015-distilling.md"
  title: "Hinton 等（2015）：Distilling the Knowledge in a Neural Network"
- resource: "/semantic/entities/projects/codex-yard/composer-commands.md"
  title: "Yard 输入区命令与加号菜单"
- resource: "/semantic/methods/independent-judgment.md"
  title: "提问前判断记录"
- resource: "/semantic/entities/projects/cyanobacteria/experiments/catalog.md"
  title: "蓝藻实验总表"
- resource: "/episodic/2026/11/24/days/daily-weekly-catch-up.md"
  title: "截至11月24日的日周合看：最近做了什么，哪几道坎反复出现"
- resource: "conversation://codex/01a20e2d-f04f-7740-802b-93097c7d1362"
  title: "2026-11-24 复盘准备：明确评价取舍，接手知识构建 · preparation-conversation"
- resource: "git://lifekernel/6404ae19412822f041d0920bcbdbaed621d9de53/wiki/"
  title: "2026-11-24 复盘准备：明确评价取舍，接手知识构建 · notes-snapshot"
- resource: "conversation://codex/01a20b4b-d578-7d71-a373-9554937ab924"
  title: "优化现有 Wiki 流程，并补充轻量外部输入 sources"
- resource: "git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/scripts/rustfs/README.md"
  title: "2026-11-24 复盘准备：明确评价取舍，接手知识构建 · existing-storage"
- resource: "https://docs.aws.amazon.com/AmazonS3/latest/API/API_NoncurrentVersionExpiration.html"
  title: "S3 版本过期语义"
- resource: "s3://lifekernel/data/wiki/"
  title: "LifeKernel Wiki 的 sources、topics、journal 与 ingest 流程"
---

# 2026-11-24 复盘准备：明确评价取舍，接手知识构建

## 平均分割质量和重度漏检怎样取舍

少坤要求用孔星宇和qirz的人标重训，排除杜星宇来源。助手先用156张全量训练，保留人工标注，为其余1,044张生成初稿。晚间又纳入qirz保存的29份人标，统一回v1.2。qirz的进度和待标任务转给tangshaokun，保存历史仍归实际操作者。

185张按整日期拆成129张训练、56张验证。三组各跑40轮，用验证集选模。MAP解码下，CE、SORD、EMD²的mIoU分别为35.08%、38.79%、36.50%，EMD²重度召回55.48%，高于SORD的35.73%。此前约74%是156张训练集上的拟合成绩。

少坤追问训练是否照顾了少数等级。助手回放裁剪发现，中重度像素份额已相近，含重度的训练图却只有36张，中度有81张。训练重度像素的88.42%集中在一天。SORD中度召回85.39%，精确率只有35.66%，不少重度被划进中度。选模型还要看漏掉重度和多标一片各要花多少时间修，逐图操作、等待和返工总用时还缺对照。

## 接手社科知识构建

少坤与陈泽约定，少坤负责构建、抽取质量、摘要职责和文件格式，陈泽负责检索、推理及索引进度。少坤提出按文献、概念、理论、方法、带语境的论断和争鸣组织知识。助手查到午间版本的profile导读只取前40节、每节前6条要点，尾章独有结论能否保留还没验证。

少坤追问早先开发的PaddleOCR，才查出AI4SS两条原生流程迁入时漏掉了DARPA的这项能力。助手补齐共享解析，当晚两个PR待评审。另有PDF和DOCX已解析成功，入库卡在数据库缺少检索投影。补齐初始化后沿原版本重试，两份文件的索引、导读和Wiki都恢复了。

## 工具使用

当时的私人Wiki完成来源、通用知识、项目和过程记录分流，现行记忆由Mneme维护。Yard上线斜杠命令、技能与插件发现、文件夹上传，菜单经少坤指出差异后重新对齐原版。全息工作台仍是原型，尚缺实体平板体验。当天复盘随后转入日周合看。

延伸阅读　[AI4SS 原文入库缺少检索投影的恢复记录](/episodic/2026/11/24/ai4ss-index.md) · [156张五级分割的SORD与EMD加Dice损失对照](/episodic/2026/11/24/experiments/cyanobacteria-sord-emd-dice.md) · [DARPA 解析流程迁入 DATGS 的技术设计](/semantic/entities/projects/datgs/knowledge-base-v2/darpa-parsing-migration-design.md) · [Yard 全息工作台的现成实现与交互参考](/semantic/entities/projects/codex-yard/holographic-workspace-20261124/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md)

[《2026-11-24 复盘准备：明确评价取舍，接手知识构建》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/24/days/review.md)
