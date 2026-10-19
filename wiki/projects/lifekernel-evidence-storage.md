---
type: Project Note
title: LifeKernel 对象存储与知识归档
description: RustFS 已在 ThinkPad 部署；研究、日报与个人复盘归 Wiki，收藏和有效日证据已接入对象存储
tags: [lifekernel, storage, evidence, s3, self-hosted]
status: draft
sources:
  - id: owner-storage-boundary-20261019
    resource: conversation://codex/01a152cf-812f-7530-a02c-e6d77ce2e485
    author: human:tang-shaokun
  - id: storage-selection-20261019
    resource: ../research/lifekernel-object-storage/2026-10-19/调研报告.md
    author: agent:jarvis
---

# LifeKernel 对象存储与知识归档

2026-10-19，本人准备推进 [TODO](../../TODOS.md) 中“Wiki 记忆接入与每日采集证据对象存储”，要求先判断 MinIO 是否合适，再分析纳入目录。本人在本轮明确选择：**原文只放在自己控制的设备，优先自建。** 该边界针对本次原始证据存储，不外推为所有项目的云服务政策。[本人说明](conversation://codex/01a152cf-812f-7530-a02c-e6d77ce2e485)

同日，本人明确决定先试用 RustFS，随后授权部署、日报／复盘归并、收藏迁移，并将两篇已有未提交修改的蓝藻文稿一并迁入 Wiki。此前 Jarvis 建议对比 SeaweedFS 与 RustFS，现按本人选择实施 RustFS 单机试用，SeaweedFS 保留为备选。[本人选择与授权](conversation://codex/01a152cf-812f-7530-a02c-e6d77ce2e485)

MinIO、RustFS 这类产品统称“对象存储系统”，本次采用的接口类别为“兼容 S3 的对象存储”。当前范围同时包含证据、业务数据和研究资料，统一简称“对象存储”；“原始证据库”只描述其中一种用途。事实来源、候选差异和内容边界见[选型报告](../research/lifekernel-object-storage/2026-10-19/调研报告.md)。

2026-10-19 核对官方 issues 与安全公告：当前正式版为 1.0.3；历史版本覆盖和 Object Lock 强制删桶漏洞已在 1.0.2 修复，单盘失控读盘也已有报告人在 1.0.2 预览版复测改善。仍有旧数据升级后的单机扫描恢复、1.0.3 集群重启就绪异常报告，不能仅凭 Open 状态认定最新版存在同样故障，也不能把集群条件直接套到单机。小样按当前正式版验证后台 I/O、重启恢复和历史版本内容。具体版本、触发条件、证据限制和官方链接统一保存于[问题核查](../research/lifekernel-object-storage/2026-10-19/调研报告.md#2026-10-19-官方问题核查)，以后部署前重新核实。

同日核实 SeaweedFS 的生产适用性：官方明确支持 `weed mini` 单机生产，EPFL 的 LCMD 项目也公开记录了该方式的生产使用；该案例的数据可重建，不能替代本项目的原文备份验证。当前正式版 4.48 仍有 S3 空目录列举兼容报告，另有丢失 master 状态后的恢复问题正在修复。生产用途成立，但尚未实测证明它在本场景比 RustFS 更可靠；后续若启用该备选，沿用相同恢复目标比较。来源与适用条件见[生产适用性](../research/lifekernel-object-storage/2026-10-19/调研报告.md#seaweedfs-的生产适用性)。

本人随后明确纠正目标：正式日报等知识归 Wiki，证据与 `data/` 业务数据进入对象存储；最新说明将研究正文也归入 Wiki，将旧周报证据归入 `legacy`。此前“完整 research 进入对象存储”的范围已被替代。对 `improvements/`，最初提出先纳入、以后可能删除，后又要求按实际用途筛选，不能照搬全部现存目录。已确认的分工统一见[数据策略](../decisions/lifekernel-data-placement.md#已确认的迁移目标)。

`backfills` 指旧日期的补采、补算和采集流程验证材料，既有有效历史证据，也有未完成的试验事务；`supplements` 指本人主动补充、自动采集未覆盖的会议记录、评审说明等材料。`improvements` 当前主要剩下旧改进追踪的历史评估证据，原流程与旧改进项已退役，见[退役记录](lifekernel-evolution-effectiveness.md)。具体目录、容量和消费者核查见[目录盘点](../research/lifekernel-object-storage/2026-10-19/调研资料/目录盘点.md)。

本人提出按 `data/<topic>/xhs`、`data/daily_log/<year>/<month>/<day>/` 组织对象，随后明确：**收藏更新频率低，不需要日期路径；review 内容应归 Wiki。** Jarvis 此前保留收藏日期批次、将复盘正文再存入对象存储的建议已撤回。收藏目标为各平台稳定的数据文件，日期和覆盖范围留在元数据；首次迁移须合并已有增量，不能只取最近一批。正式日志、复盘及有用的本人补充统一由 Wiki 管理，保留陈述时间和会话来源。[本人纠正](conversation://codex/01a152cf-812f-7530-a02c-e6d77ce2e485)

Jarvis 建议取消独立的 `backfills/` 与 `improvements/` 归档主题：有效日证据归所属日期，研究分析与正式结论归 Wiki，必要原件与实验数据由 Wiki 引用；可重建收藏索引、视图、旧看板、预览图、完成后的提要及无独有信息的重复尝试退出长期资料库。正在使用的进度和临时稿只作为运行状态。本轮已改造 facts 与发布校验，个人复盘正文统一引用 Wiki。具体去留见[范围分析](../research/lifekernel-object-storage/2026-10-19/调研报告.md#目录纳入范围)；未完成所有旧实验目录逐项筛选，不进行整目录删除。

## 当前实施结果

- 原 `research/` 的 126 篇正文已进入 [Wiki 研究目录](../research/index.md)。两篇蓝藻稿的原有未提交修改先保存于 Git `c7a80f9`，再迁移：[路由审阅](../research/cyanobacteria-scene-augmentation/ROUTING_REVIEW_20261005.md)、[导师汇报](../research/cyanobacteria-scene-augmentation/advisor-report-20261009/report.md)。导师汇报导出入口已同步，实测仍可导出含 8 幅图的 PDF，Wiki 元数据不进入打印正文。收藏库原 `queues/pdf-parsing.md` 的研究分析另迁入 [Wiki](../research/favorites/pdf-parsing.md)。
- 正式日、周、月、年报告共 200 篇归入 [wiki/logs](../logs/index.md)，16 篇已收尾的个人复盘全文归入对应日目录。状态机、聚合、自动化入口和引用同步改造；待聊日期不自动成稿。95 份原 sealed manifest 不改字节，读取时解析历史路径；冻结的旧 `.incomplete` 保持原位直到正常 seal。
- 84 个日报日期实际引用的 84 个 sealed run 已按 `data/daily_log/YYYY/MM/DD/runs/<原 run_id>/` 上传，共 54,257 份 run 对象、921,778,406 字节，另保存所引用的外置 supplement。`archive.json` 记录成功归档，采集完整度仍由原 manifest 定义；未采用的旧批次保留本机恢复材料，不据 sealed 状态一律永久归档。
- 5 批收藏合并为 708 条，平台稳定路径为 `data/favorites/{xhs,douyin,bilibili}/`；保留原日期、批次、覆盖口径及收藏夹、合集、订阅资料。新旧统一索引逐字节一致，已从 S3 空目录恢复并重建相同索引。版本清单最后发布，读取固定对象版本；实现与入口见[收藏库](private-favorites-library.md)。
- legacy 旧周报 1,964 份证据及 1 份说明已上传 `data/legacy/weekly_log/`，本机原件保留。研究原件与实验配套数据仍由现有路径提供，后续按实际引用迁入 `data/wiki/`；本轮不把整棵实验目录上传。

RustFS 1.0.3 运行于个人 ThinkPad 的用户服务 `lifekernel-rustfs.service`，S3 与 Console 仅监听本机 9000/9001。桶 `lifekernel` 已启用版本控制；服务数据在 `~/.local/share/lifekernel/rustfs/`，凭据在 Git 外且权限 600。具体访问、命令与停用方式见[运行说明](../../scripts/rustfs/README.md)，技术契约见[实施方案](../research/lifekernel-object-storage/2026-10-19/实施方案.md)。

实施提交 `a6f14af` 已合入 `main`，主工作区已完成 54,580 个本地证据文件的路径迁移，保留旧原件；收藏也已从 RustFS 拉取并恢复 708 条统一索引。主工作区全部日志校验无错误、无警告，10-17 的复盘读取为 `completed`、证据为 `complete`，23 份来源包含 Wiki 中的本人复盘。备用 systemd 报告服务已同步新写入范围并重新加载配置，没有启用备用定时器或触发报告通知。服务、凭据与业务数据均不依赖临时任务工作树。

已验证版本覆盖后可读旧版、服务重启后数据保留、immutable 对象拒绝变更及失败下载不破坏原文件。2026-10-17 的 run `20261018T102430+0800` 从空缓存恢复成功：4,922 项原清单与 manifest 均存在，清单大小和既有校验值全部匹配，22 份 draft 可读，manifest 与迁移前原件逐字节一致。2026-08-17 的空缓存恢复也通过，12 份来源和 6,563 字节外置 supplement 与原件一致；本地 raw 缺失或大小不符会触发完整恢复，恢复后按原清单核验。收藏另外验证并发互斥、半途上传和发布响应丢失后的恢复。

原始本机资料及 Git 历史保留恢复入口，旧收藏快照还保存在 `~/.local/share/lifekernel/migration-backups/20261019/favorites-snapshots/`。**独立备份设备尚未落实**，同盘服务和恢复副本不能应对整盘损坏；本轮未宣称完成异机灾备。后续待办是研究原件、人物知识及历史实验材料筛选和独立备份，不再把已完成的部署与核心迁移列为未开始。

## 本地副本与后续使用

2026-10-19，本人追问本地副本是否可以去掉、以后如何维护，以及 Jarvis 在新对话中是否知道使用 RustFS。[本轮问题](conversation://codex/01a152cf-812f-7530-a02c-e6d77ce2e485)

当天实读主工作区：新日证据目录约 1.1 GiB，旧日证据目录约 1.5 GiB，legacy 旧周报约 805 MiB，收藏约 1.2 MiB。新目录 95 个 sealed run 中，84 个有归档回执，另 11 个旧批次未归档；旧目录另有 10 个未结束的 `.incomplete`。这些是当日盘点，不代替后续清理前核对；本轮没有删除这些资料。

Jarvis 建议保留程序、轻元数据、活动状态和小型收藏索引，已归档的历史工作缓存按需取回、按实际使用回收，并减少已核对的重复迁移副本；单机试用阶段保留一份原始恢复材料。当前缺失恢复已接入个人复盘 `show` 和收藏 `pull`，普通 Wiki 附件链接、早期无 review 的日报及通用文件读取仍需显式 `get/restore`，因此不能把所有本地文件都视作可直接删除的缓存。

存取命令、日常更新流程及清理边界集中在 [RustFS 使用与维护](../../scripts/rustfs/README.md)。根 `AGENTS.md` 的记忆地图保留常驻入口，周期复盘和收藏沿用各自已有流程；这些上下文不依赖本次对话或“最近”入口继续存在。
