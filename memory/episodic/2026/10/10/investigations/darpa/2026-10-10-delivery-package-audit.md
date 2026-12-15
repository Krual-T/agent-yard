---
type: Research Record
title: 范浩良 DARPA 交付包检查
description: 范浩良交付的 DARPA 材料经核对和官网补采后共 14,439 份，全部登记进入正式库。共享 ES 向量内存满额导致导入中断，次日按少坤要求清空了解析数据，原件和业务数据保留。
status: draft
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/episodic/2026/10/10/investigations/darpa/2026-10-10-delivery-package-audit.md
  title: 范浩良 DARPA 交付包检查（重写前全文）
---

# 范浩良 DARPA 交付包检查

## 交付内容与官网缺口

我检查的是范浩良北京时间 01:02 发来的后一份 `DARPA实际数据交付_2026-10-09.7z`。原包有 825 份项目介绍、4,706 份公告正文和 8,902 份附件，共 14,433 份，文件与清单逐一相符。六张业务宽表的核心字段与约定一致。我按少坤要求改为按列名读取，额外列记提醒，同时规范了源数据库已有的 1,072 条含空格 URL。

4,909 条公告中有 203 条缺正文。我逐条核查后，从 SAM 补回 6 条实质正文，转换为 Markdown，并按少坤授权同步到业务数据库。其余 186 条官网正文为空，5 条只有简短或占位文字，6 条 SBIR 页面返回 403。另有 11 份已登记正文只有占位文字。随包核查表中还有 347 条公告的附件清单未知，36 条只有数据库线索。

补采后共 14,439 份材料，校验零错误、4,164 条提醒。材料页能关联到 825 个项目和 4,899 条公告。按项目检索时，直接关系只覆盖项目介绍，查附件还要经项目与公告的关系扩展范围。

## 从接收到清空

4,938 份可识别 PDF 均能打开，49 份 Office 实际解析成功，包括全部 27 份 XLS。517 个 ZIP 的 1,989 个非空成员都有内容一致的独立原件，因此压缩包只归档。WALRUS 公告的 `DARPAForm601.ifm` 缺少 `DARPA60.itp` 模板，仍无法解析。

首次接收因 4 份文件超过默认 50 MiB 失败。将导入进程上限调至 100 MiB 后，正式库接收全部材料，随后由串行改为 5 并发。次日上午共享 ES 达到 3 GB 向量内存上限，索引虽为 green，写入已被拒绝。暂停时完成 4,522 份，归档 517 份，尚有 9,400 份未完成。

为给线上业务腾出容量，少坤决定不备份解析结果。我删除了 DARPA 索引的 157,851 条记录，并清空四个相关库共 14,463 份文档、187,373 条分段及关联处理数据。知识库定义、配置、原件和业务表保留，RAG 索引计数未变。全量检索尚未验收，恢复需要重新导入。10 月 23 日又按授权删除了开发机上的原始 7z 副本，解压目录和接收材料仍在。

延伸阅读　[RAG 共享 ES 向量容量排查](/episodic/2026/10/11/investigations/darpa/2026-10-11-rag-es-capacity-audit.md) · [DARPA 资料交付约定与后端接入](/semantic/entities/projects/darpa/2026-09-30-delivery-spec.md) · [Fayu 开发机磁盘占用与 DATGS 工作树回收](/episodic/2026/10/23/investigations/git-worktrees/2026-10-23-development-disk-audit.md)

[《范浩良 DARPA 交付包检查》的完整记录与原始材料](/archive/records/episodic/2026/10/10/investigations/darpa/2026-10-10-delivery-package-audit.md)
