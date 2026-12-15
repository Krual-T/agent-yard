---
type: Decision Record
title: LifeKernel 数据放置与 Git 策略
description: LifeKernel 按数据归属、长期价值、可重建性、体积和凭据风险决定存放位置。私有 Git 保存持续有用的正文与代码，个人快照和少量核心原件进入 RustFS，项目资产留在所属系统。
aliases:
- LifeKernel 本地数据规则
- LifeKernel 数据按所有权与生命周期放置
- .lifekernel 整理决定
- GIT_DATA_POLICY
tags:
- decision
- lifekernel
- data
- git
- runtime
- storage
keywords:
- data placement
- git policy
- local state
- cache
- evidence
- artifacts
- tmp
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/semantic/methods/decisions/lifekernel-data-placement.md
  title: LifeKernel 数据放置与 Git 策略（重写前全文）
- resource: "/semantic/entities/projects/development.md"
  title: "通用开发协作原则"
- resource: "/semantic/entities/projects/agent-task-workbench.md"
  title: "Agent Yard"
- resource: "/semantic/entities/projects/lifekernel/skills-map.md"
  title: "LifeKernel 方法论与技能使用地图"
- resource: "/semantic/entities/projects/lifekernel/template-upstream.md"
  title: "LifeKernel 能力源与 LifeKit 公共发布"
- resource: "/semantic/entities/projects/lifekernel-periodic-review-v2.md"
  title: "LifeKernel 周期复盘"
---

# LifeKernel 数据放置与 Git 策略

少坤曾指出，`.lifekernel/` 堆满了用途难辨的目录。这个目录已停用。决定文件去向时，先弄清谁还会用它、丢失后能否重建、是否需要跨设备恢复或核对历史，再考虑体积和凭据风险。私人内容和工具生成的文件都可能值得提交。

## 正文、原件和项目资产

旧 Wiki 迁移时，126 篇研究正文、正式日志和个人复盘归入 Wiki，后续记忆由 Mneme 维护。研究结论、技术交接和复盘保留完整正文，原件通过已核验的版本引用关联。`research/`、`reports/` 已退役。活跃代码、生成器和有实际使用方的无密钥共享配置随所属模块维护。

个人 ThinkPad 上部署的 RustFS 只通过 `127.0.0.1` 访问。日摘要放 `data/daily_log/YYYY/MM/DD/summary.md`，易逝飞书原件按需合成一个 `snapshot.tar.zst`。周准备材料放 `data/weekly_review/YYYY/YYYY-Www/`，旧周报独有证据归 `data/legacy/weekly_log/<周>/`。收藏按内容 ID 合并，放 `data/favorites/<平台>/`，日期和覆盖范围写入元数据。直接读取发布版本，在内存中查询。

精读原件和正文直接引用的核心证据放 `data/wiki/<主题>/`。远端训练数据、权重、批量图片、业务知识库和 OSS 原件留在原处，记下路径和版本。一次性脚本、网页、截图和诊断文件放 `tmp/`，验收后清理。需长期保存的材料先按上传返回的版本回读核验，正文和导航验证、提交后再清理暂存。核验失败或归属不明时保留现场。

## 提交前的判断

私有 Git 可保存少坤直接陈述、持续有用且无冲突的私人信息。凭据和可重放鉴权材料留在原凭据系统。原始聊天附件、派生索引、缓存、构建产物及外部项目副本不提交。公共版本另起干净历史。

用 `git status --short --ignored` 检查分类，按明确路径暂存，检查暂存差异中的凭据和大文件。交互任务范围清楚、验证通过且少坤未要求免提交时，可主动本地提交。自动化还须事先获授权，开始时目标范围有修改就停止。禁止 `git add -A`，不夹带原有无关修改，不自动推送或改写历史。

延伸阅读　[LifeKernel Wiki 的 sources、topics、journal 与 ingest 流程](/archive/records/semantic/entities/projects/lifekernel/wiki-organization-ingest.md) · [LifeKernel 对象存储与知识归档](/semantic/entities/projects/lifekernel/evidence-storage.md) · [LifeKernel 对象存储：技术选型与知识归档范围](/semantic/entities/projects/lifekernel/storage/2026-10-19/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md) · [LifeKernel Jarvis 个人助手演进](/archive/records/semantic/entities/projects/lifekernel/jarvis-assistant.md)

[《LifeKernel 数据放置与 Git 策略》的完整记录和引用](/archive/records/semantic/methods/decisions/lifekernel-data-placement.md)
