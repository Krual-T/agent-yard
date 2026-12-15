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
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/methods/decisions/lifekernel-data-placement.md
  title: LifeKernel 数据放置与 Git 策略（重写前全文）
- resource: "/semantic/entities/projects/development.md"
  title: "通用开发协作原则"
- resource: "/semantic/entities/projects/agent-yard.md"
  title: "Agent Yard"
- resource: "/semantic/entities/projects/lifekernel/skills-map.md"
  title: "LifeKernel 方法论与技能使用地图"
- resource: "/semantic/entities/projects/lifekernel/template-upstream.md"
  title: "LifeKernel 能力源与 LifeKit 公共发布"
- resource: "/semantic/entities/projects/lifekernel-periodic-review-v2.md"
  title: "LifeKernel 周期复盘"
- resource: "conversation://codex/01a20b4b-d578-7d71-a373-9554937ab924"
  title: "LifeKernel 数据放置与 Git 策略 · wiki-layout-approval-20261124"
- resource: "conversation://codex/01a1583c-5aef-74a3-b4f0-6324bd039ca4"
  title: "LifeKernel 数据放置与 Git 策略 · workspace-closeout-20261020"
- resource: "conversation://codex/01a1535e-1f30-7f60-9073-f6c1c544f204"
  title: "LifeKernel 数据放置与 Git 策略 · owner-development-rules-location-20261019"
- resource: "conversation://codex/01a152cf-812f-7530-a02c-e6d77ce2e485"
  title: "LifeKernel 数据放置与 Git 策略 · object-storage-target-20261019"
- resource: "conversation://codex/01a152f9-d962-7362-9c29-f3a212fa38a1"
  title: "LifeKernel 数据放置与 Git 策略 · template-and-personal-wiki-intent"
- resource: "conversation://codex/01a14fd6-b520-7453-8262-5c6738023d56"
  title: "LifeKernel 数据放置与 Git 策略 · legacy-weekly-archive"
- resource: "conversation://lifekernel/2026-10-19-git-data-policy-wiki"
  title: "LifeKernel 数据放置与 Git 策略 · policy-wiki-migration"
- resource: "git://lifekernel/4853a6fdd8eeeb4c6d838173b474ebc058153a3e/GIT_DATA_POLICY.md"
  title: "LifeKernel 数据放置与 Git 策略 · migrated-policy"
- resource: "conversation://lifekernel/2026-09-08-local-data-placement"
  title: "LifeKernel 数据放置与 Git 策略 · data-placement-correction"
- resource: "conversation://codex/01a14fc4-6d98-7320-a7aa-11f17af33207"
  title: "LifeKernel 数据放置与 Git 策略 · official-feishu-suite"
- resource: "s3://lifekernel/data/wiki/<主题"
  title: "LifeKernel 数据放置与 Git 策略"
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

延伸阅读　[LifeKernel Wiki 的 sources、topics、journal 与 ingest 流程](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/lifekernel/wiki-organization-ingest.md) · [LifeKernel 对象存储与知识归档](/semantic/entities/projects/lifekernel/evidence-storage.md) · [LifeKernel 对象存储：技术选型与知识归档范围](/semantic/entities/projects/lifekernel/storage/2026-10-19/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md) · [LifeKernel Jarvis 个人助手演进](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/lifekernel/jarvis-assistant.md)

[《LifeKernel 数据放置与 Git 策略》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/methods/decisions/lifekernel-data-placement.md)
