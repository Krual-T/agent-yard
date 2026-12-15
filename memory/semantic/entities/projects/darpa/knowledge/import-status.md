---
type: Note
title: DARPA 交付材料导入与验收
description: DARPA 正式批次共有 13,922 份独立文档，13,921 份处理完成，唯一失败是缺少解析支持的历史 IFM 原件。另有 517 份 ZIP 按归档原件保存，材料覆盖和摘要质量需要分别验收。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/knowledge/import-status.md
  title: DARPA 交付材料导入与验收（重写前全文）
- resource: "/episodic/2026/10/13/darpa-conversion.md"
  title: "Office 转换超时与收尾修复方案"
- resource: "/episodic/2026/10/10/investigations/darpa/2026-10-10-delivery-package-audit.md"
  title: "范浩良 DARPA 交付包检查"
- resource: "/semantic/entities/projects/darpa/knowledge/delivery-contract.md"
  title: "DARPA 材料交付契约与身份映射"
- resource: "/semantic/entities/projects/darpa/knowledge/parsing-and-recovery.md"
  title: "DARPA 解析、失败恢复与收尾"
- resource: "git://lifekernel/263ccb9/wiki/projects/darpa-benchmark-retrieval-model.md"
  title: "DARPA 交付材料导入与验收"
---

# DARPA 交付材料导入与验收

## 为什么交付数量和处理数量不同

正式包最初有 14,433 份材料。对照官网补入 6 份实质公告正文后增至 14,439 份，其中 517 份 ZIP 保留为归档，成员各自作为独立文档处理，因此解析任务为 13,922 份。

ZIP 放在公告的 `attachments/_archives/<archive_id>/`，由根目录 `archives.csv` 登记并逐字节核对。成员名称保留压缩包名和 `(zip)` 提示。该批次的 ZIP 与成员关系只存在 CSV 中，尚未写入数据库。

正式库“DARPA 项目与公告知识库”的 UUID 为 `3b310c70-d348-4d11-ad19-830b988f7004`。转换及供应商错误重试完成后，13,921 份 `completed`，无排队或运行任务。`DARPAForm601.ifm` 因 `no parser supports this document type` 保持失败。少坤要求保留原件，缺模板无需反复提醒。

## 哪些资料仍缺证据

203 条缺正文中，186 条对应的 SAM 正文为空，6 条有实质内容且已补采入库，5 条简短或为占位文字，6 条 SBIR 因官网返回 403 未核实。AutoDIDACTS 的旧 ID 替代关系和附件覆盖仍待核定。

早期 demo 核对过 16 份正文和 8 份附件，未同步活动维护状态、公告 Inactive 和响应期限，ASIMOV 也有未选入的新版 FAQ。准备评测时旧测试库已无有效文档，需重新选取正式库材料。

该版 CLI 支持完整包和同包重试。材料集合、内容或归属变化仍需另行设计增量同步。包与文件对账、缺失接受、关系、解析索引、检索和回答质量各有独立的验收问题。

延伸阅读　[DARPA demo 官方来源核对](/episodic/2026/10/09/investigations/darpa/2026-10-09-demo-official-source-audit.md) · [DARPA ZIP 原件归档与交付校验](/episodic/2026/10/12/investigations/darpa/2026-10-12-archives-validation.md) · [DARPA 知识库配置、归属与材料界面](/semantic/entities/projects/darpa/knowledge/configuration-and-ui.md) · [DARPA 摘要内容质量核查](/semantic/entities/projects/darpa/knowledge/summary-quality.md)

[《DARPA 交付材料导入与验收》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/knowledge/import-status.md)
