---
type: Project Note
title: LifeKernel 对象存储与知识归档
description: 少坤选择在自控设备上用 RustFS 保存原件和业务数据，知识正文由记忆系统维护，日报证据和收藏按需直读。迁移已验证版本恢复与无缓存读取，整盘损坏所需的独立设备备份仍缺首次同步。
tags:
- lifekernel
- storage
- evidence
- s3
- self-hosted
status: draft
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/semantic/entities/projects/lifekernel/evidence-storage.md
  title: LifeKernel 对象存储与知识归档（重写前全文）
- resource: "/episodic/2026/10/05/experiments/cyanobacteria/segmentation/ROUTING_REVIEW_20261005.md"
  title: "V1 三专家性能监督路由：调研与推荐方案"
- resource: "/semantic/entities/projects/cyanobacteria/delivery/advisor-report-20261009.md"
  title: "蓝藻分割项目进度汇报"
- resource: "/semantic/concepts/document-processing/pdf-parsing.md"
  title: "PDF 解析收藏核验"
- resource: "/semantic/entities/projects/private-favorites-library.md"
  title: "私人收藏库与小红书增量续存"
- resource: "/semantic/entities/projects/lifekernel/storage/2026-10-19/%E5%AE%9E%E6%96%BD%E6%96%B9%E6%A1%88.md"
  title: "LifeKernel 对象存储接入与正文归并"
- resource: "/semantic/entities/projects/lifekernel/upstream/2026-10-19/T0%E5%A4%8D%E7%9B%98%E6%8F%90%E5%8F%96%E4%B8%8E%E9%AA%8C%E6%94%B6.md"
  title: "LifeKit 阅读式复盘提取与私人接入"
- resource: "/episodic/2026/10/08/experiments/lifekernel-periodic-review/source-expansion-observation-20261008.md"
  title: "日报新增信源影子观察（2026-09-08 至 10-08）"
---

# LifeKernel 对象存储与知识归档

## 正文与原件怎样分工

少坤要求这批原文只放在自己控制的设备上。评估 MinIO 等方案后，他选择先试用 RustFS，SeaweedFS 留作备选。单机部署采用 ThinkPad 上的 RustFS 1.0.3，`lifekernel` 桶启用版本控制，S3 和管理界面只监听本机 9000、9001 端口。知识页用 `s3://lifekernel/<key>` 引用原件，多处需要同一证据时可共用固定版本。

迁移时，126 篇研究正文、200 篇正式日周月年报告和 16 篇已完成复盘进入旧 Wiki，现行记忆由 Mneme 维护。少坤补充的实质内容随来源写入复盘草稿，等他确认收尾再成稿。研究原件和实验数据按实际用途留存，旧周报的 1,964 份证据及说明归入 `data/legacy/weekly_log/`。

84 个日期共保存 95 个 sealed run，计 54,615 个对象、932,827,867 字节。原 manifest 字节和日报所绑定的批次保持不变。原件、清单、最新批次指针、归档回执及复盘状态都存入 S3。采集和上传暂用 `tmp/periodic-review/`，核验远端对象与回执后清理，失败时保留现场。五批收藏合并为 708 条，按平台使用稳定路径，日期和覆盖范围写入元数据。查询时在内存建索引，日报和收藏均无常驻本地缓存。

## 怎样找回历史证据

普通原件由 `object_store.py read URI` 直读。2026 年 7 至 11 月的历史日证据按月打包在 `data/legacy/daily_log_2026/`，不含 11 月 30 日。旧 URI 指定版本时，先用原 key 和 `versionId` 查清单的 `previous_versions`，解码 Base64 并核验 SHA-256。迁移时的当前版本从相应 `2026-MM.tar.zst` 读取，先校验月包，再按 `DD/原对象剩余路径` 提取。

部署试验验证了覆盖后读旧版、重启恢复及完整导出。版本控制和同盘副本都无法应对整盘损坏。增量备份工具 `scripts/rustfs/backup.py` 已备好，当时还缺独立物理盘或自控远端设备，尚未完成首次异机同步。

延伸阅读　[LifeKernel 对象存储：技术选型与知识归档范围](/semantic/entities/projects/lifekernel/storage/2026-10-19/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md) · [LifeKernel 数据放置与 Git 策略](/semantic/methods/decisions/lifekernel-data-placement.md) · [LifeKernel 演进 Skill 效果评估与退役](/semantic/entities/projects/lifekernel/evolution-effectiveness.md) · [LifeKernel 证据目录盘点](/semantic/entities/projects/lifekernel/storage/2026-10-19/%E8%B0%83%E7%A0%94%E8%B5%84%E6%96%99/%E7%9B%AE%E5%BD%95%E7%9B%98%E7%82%B9.md)

[《LifeKernel 对象存储与知识归档》的完整记录和引用](/archive/records/semantic/entities/projects/lifekernel/evidence-storage.md)
