---
type: Project Note
title: LifeKernel 对象存储与知识归档
description: RustFS 已在 ThinkPad 部署；正文归 Wiki，原件用 S3 引用直读，日报与收藏不保留常驻缓存
tags: [lifekernel, storage, evidence, s3, self-hosted]
status: draft
sources:
  - id: owner-storage-boundary-20261019
    resource: conversation://codex/01a152cf-812f-7530-a02c-e6d77ce2e485
    author: human:tang-shaokun
  - id: storage-selection-20261019
    resource: /semantic/entities/projects/lifekernel/storage/2026-10-19/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md
    author: agent:jarvis
generated:
  by: agent:jarvis
  at: "2026-12-15T20:23:56+08:00"
---

# LifeKernel 对象存储与知识归档

2026-10-19，本人准备推进 [TODO](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/TODOS.md) 中“Wiki 记忆接入与每日采集证据对象存储”，要求先判断 MinIO 是否合适，再分析纳入目录。本人在本轮明确选择：**原文只放在自己控制的设备，优先自建。** 该边界针对本次原始证据存储，不外推为所有项目的云服务政策。[本人说明](conversation://codex/01a152cf-812f-7530-a02c-e6d77ce2e485)

同日，本人明确决定先试用 RustFS，随后授权部署、日报／复盘归并、收藏迁移，并将两篇已有未提交修改的蓝藻文稿一并迁入 Wiki。此前 Jarvis 建议对比 SeaweedFS 与 RustFS，现按本人选择实施 RustFS 单机试用，SeaweedFS 保留为备选。[本人选择与授权](conversation://codex/01a152cf-812f-7530-a02c-e6d77ce2e485)

MinIO、RustFS 这类产品统称“对象存储系统”，本次采用的接口类别为“兼容 S3 的对象存储”。当前范围同时包含证据、业务数据和研究资料，统一简称“对象存储”；“原始证据库”只描述其中一种用途。事实来源、候选差异和内容边界见[选型报告](/semantic/entities/projects/lifekernel/storage/2026-10-19/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md)。

2026-10-19 核对官方 issues 与安全公告：当前正式版为 1.0.3；历史版本覆盖和 Object Lock 强制删桶漏洞已在 1.0.2 修复，单盘失控读盘问题也已有报告人在 1.0.2 预览版复测时发现有所改善。仍有旧数据升级后的单机扫描恢复、1.0.3 集群重启就绪异常报告，不能仅凭 Open 状态认定最新版存在同样故障，也不能把集群条件直接套到单机。小样按当前正式版验证后台 I/O、重启恢复和历史版本内容。具体版本、触发条件、证据限制和官方链接统一保存于[问题核查](/semantic/entities/projects/lifekernel/storage/2026-10-19/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md#2026-10-19-官方问题核查)，以后部署前重新核实。

同日核实 SeaweedFS 的生产适用性：官方明确支持 `weed mini` 单机生产，EPFL 的 LCMD 项目也公开记录了该方式的生产使用；该案例的数据可重建，不能替代本项目的原文备份验证。当前正式版 4.48 仍有 S3 空目录列举兼容报告，另有丢失 master 状态后的恢复问题正在修复。生产用途成立，但尚未实测证明它在本场景比 RustFS 更可靠；后续若启用该备选，沿用相同恢复目标比较。来源与适用条件见[生产适用性](/semantic/entities/projects/lifekernel/storage/2026-10-19/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md#seaweedfs-的生产适用性)。

本人随后明确纠正目标：正式日报等知识归 Wiki，证据与 `data/` 业务数据进入对象存储；最新说明将研究正文也归入 Wiki，将旧周报证据归入 `legacy`。此前“完整 research 进入对象存储”的范围已被替代。对 `improvements/`，最初提出先纳入、以后可能删除，后又要求按实际用途筛选，不能照搬全部现存目录。已确认的分工统一见[数据策略](/semantic/methods/decisions/lifekernel-data-placement.md#已确认的迁移目标)。

`backfills` 指旧日期的补采、补算和采集流程验证材料，既有有效历史证据，也有未完成的试验事务；`supplements` 指本人主动补充、自动采集未覆盖的会议记录、评审说明等材料。`improvements` 原来保存旧改进追踪的历史评估证据，原流程与旧改进项已退役，见[退役记录](/semantic/entities/projects/lifekernel/evolution-effectiveness.md)；本地目录已按本人最新要求删除，保留材料与恢复位置见下文。迁移前的目录、容量和消费者核查见[目录盘点](/semantic/entities/projects/lifekernel/storage/2026-10-19/%E8%B0%83%E7%A0%94%E8%B5%84%E6%96%99/%E7%9B%AE%E5%BD%95%E7%9B%98%E7%82%B9.md)。

本人提出按 `data/<topic>/xhs`、`data/daily_log/<year>/<month>/<day>/` 组织对象，随后明确：**收藏更新频率低，不需要日期路径；review 内容应归 Wiki。** Jarvis 此前保留收藏日期批次、将复盘正文再存入对象存储的建议已撤回。收藏目标为各平台稳定的数据文件，日期和覆盖范围留在元数据；首次迁移须合并已有增量，不能只取最近一批。正式日志、复盘及有用的本人补充统一由 Wiki 管理，保留陈述时间和会话来源。[本人纠正](conversation://codex/01a152cf-812f-7530-a02c-e6d77ce2e485)

Jarvis 建议取消独立的 `backfills/` 与 `improvements/` 归档主题：有效日证据归所属日期，研究分析与正式结论归 Wiki，必要原件与实验数据由 Wiki 引用；可重建收藏索引、视图、旧看板、预览图、完成后的提要及无独有信息的重复尝试退出长期资料库。正在使用的进度和临时稿只作为运行状态。本轮已改造 facts 与发布校验，个人复盘正文统一引用 Wiki。具体去留见[范围分析](/semantic/entities/projects/lifekernel/storage/2026-10-19/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md#目录纳入范围)；`improvements/` 已完成筛选和删除，其余未筛选的回补与实验材料继续按项判断。

## 历史日证据回查

2026 年 7 至 11 月的日证据按月保存在 `s3://lifekernel/data/legacy/daily_log_2026/`；11 月 30 日整天不在此次迁移范围。原 Wiki 页面保留当时的 URI 用于定位。

1. 读取[归档清单](s3://lifekernel/data/legacy/daily_log_2026/manifest.json?versionId=ade75685-e26a-43b9-9d71-08e1acb1d030)。`months` 记录每月对象数、原体积、归档体积和 SHA-256；`previous_versions` 保存被替代版本的原 key、版本 ID、字节数、SHA-256 和 Base64 编码的原字节，`delete_markers` 记录原删除标记。
2. 旧 URI 若指定 `versionId`，先用原 key 与 ID 查 `previous_versions`。命中时将对应 `base64` 解码，并用该条的 SHA-256 核验。
3. 未指定版本或查的是迁移时的当前版本，按月下载 `2026-MM.tar.zst`，用清单校验 SHA-256，再执行 `tar --zstd -xOf <包路径> -- '<DD/原对象剩余路径>'` 读取指定成员。例如旧 key `data/daily_log/2026/08/17/runs/<run_id>/manifest.json` 对应 8 月包内的 `17/runs/<run_id>/manifest.json`。URI 中编码的空格和特殊字符先解码。

## 2026 年 10 月实施记录

- 原 `research/` 的 126 篇正文已进入 [Wiki 研究目录](/semantic/concepts/index.md)。两篇蓝藻稿的原有未提交修改先保存于 Git `c7a80f9`，再迁移：[路由审阅](/episodic/2026/10/05/experiments/cyanobacteria/segmentation/ROUTING_REVIEW_20261005.md)、[导师汇报](/archive/records/semantic/entities/projects/cyanobacteria/delivery/advisor-report-20261009.md)。导师汇报导出入口已同步，实测仍可导出含 8 幅图的 PDF，Wiki 元数据不进入打印正文。收藏库原 `queues/pdf-parsing.md` 的研究分析另迁入 [Wiki](/semantic/concepts/document-processing/pdf-parsing.md)。
- 正式日、周、月、年报告共 200 篇归入 [wiki/logs](/episodic/index.md)，16 篇已收尾的个人复盘全文归入对应日目录。状态机、聚合、自动化入口和引用同步改造；待聊日期不自动成稿。95 份原 sealed manifest 不改字节，读取时解析历史路径；首轮迁移时旧 `.incomplete` 保持原位，后续 tmp 迁移规则见下文。
- 首轮上传了 84 个日报日期实际引用的 84 个 sealed run，路径为 `data/daily_log/YYYY/MM/DD/runs/<原 run_id>/`，共 54,257 份 run 对象、921,778,406 字节，另保存所引用的外置 supplement。撤销本地日目录时又补存了 11 个旧 sealed run，当前归档总数和本地清理结果见下文；正式日报绑定的 evidence_run 未因此改变，采集完整度仍由原 manifest 定义。
- 5 批收藏合并为 708 条，平台稳定路径为 `data/favorites/{xhs,douyin,bilibili}/`；保留原日期、批次、覆盖口径及收藏夹、合集、订阅资料。新旧统一索引逐字节一致；当前查询直接读取固定 manifest 与平台版本，在内存构建索引，实测仍为 708 条且不生成本地缓存。版本清单最后发布；实现与入口见[收藏库](/semantic/entities/projects/private-favorites-library.md)。
- legacy 旧周报 1,964 份证据及 1 份说明已上传 `data/legacy/weekly_log/`，Wiki 已按 S3 引用。研究原件与实验配套数据仍由现有路径提供，后续按实际引用迁入 `data/wiki/`；本轮不把整棵实验目录上传。

RustFS 1.0.3 运行于个人 ThinkPad 的用户服务 `lifekernel-rustfs.service`，S3 与 Console 仅监听本机 9000/9001。桶 `lifekernel` 已启用版本控制；服务数据在 `~/.local/share/lifekernel/rustfs/`，凭据在 Git 外且权限 600。具体访问、命令与停用方式见[运行说明](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/scripts/rustfs/README.md)，技术契约见[实施方案](/semantic/entities/projects/lifekernel/storage/2026-10-19/%E5%AE%9E%E6%96%BD%E6%96%B9%E6%A1%88.md)。

首次实施提交 `a6f14af` 已合入 `main`，完成正文和证据路径迁移、收藏发布及恢复验证；随后按本人要求改为直接读取对象，直读改造 `19df432` 也已合入 `main`。10-17 的复盘为 `completed`、证据为 `complete`，23 份来源包含 Wiki 中的本人复盘。备用 systemd 报告服务已同步新写入范围并重新加载配置，没有启用备用定时器或触发报告通知。服务、凭据与业务数据均不依赖临时任务工作树。

首次部署已验证版本覆盖后可读旧版、服务重启后数据保留、immutable 对象拒绝变更及失败下载不破坏原文件，10-17 和 08-17 的完整导出也与原 sealed 清单一致。直读改造后，在没有本地原件的任务工作树中验证了这两日来源与原件读取：10-17 返回 23 份来源，08-17 返回 12 份并能读回外置补充的固定版本，未生成持久原件，轻元数据字节保持不变。收藏另外验证并发互斥、半途上传和发布响应丢失后的确认。

**独立备份设备尚未落实**，同盘服务和恢复副本不能应对整盘损坏；本轮未宣称完成异机灾备。增量版本化备份工具 `scripts/rustfs/backup.py` 已于 2026-12-09 就绪，待选定独立物理盘或自控远端设备后执行首轮异机同步。

## 本地副本与后续使用

2026-10-19，本人明确日常直接访问 RustFS，不需要缓存；Wiki 统一采用 `s3://lifekernel/<key>` 引用，不增加额外本机 HTTP 入口。该决定替代此前保留常驻工作缓存和本地收藏索引的建议。[本人说明](conversation://codex/01a152cf-812f-7530-a02c-e6d77ce2e485)

清理前实读主工作区：新日证据目录约 1.1 GiB，旧日证据目录约 1.5 GiB，legacy 旧周报约 805 MiB，收藏约 1.2 MiB。新目录 95 个 sealed run 中，84 个有归档回执，另 11 个旧批次未归档；旧目录另有 10 个未结束的 `.incomplete`。清理须核对具体归档，保留未上传批次和未完成事务。

同日已完成清理：核对远端固定 manifest、对象清单及原 sealed 校验值后，释放 84 个已归档 run 和 4 份日根补充的本地原件，共 54,177 文件、910,442,553 字节。旧日目录中的相同副本、逐对象确认字节相等的 1,965 份 legacy 文件及已发布收藏副本／衍生索引，共 56,158 文件、1,750,940,614 字节，集中移入回收站 `~/.local/share/Trash/files/rustfs-duplicate-cleanup-dts7eljh/`，内部保留原仓库相对路径。这部分尚可从回收站恢复，不计作已释放的物理磁盘空间；原件也可从 RustFS 显式导出。

上述清理阶段结束时，主工作区 `data/` 约 25 MiB，收藏目录只剩程序、说明与忽略规则，约 64 KiB。当时保留了 95 份原 manifest、84 份 archive 回执、复盘状态、11 个未归档 run 及两个仍被引用的本地 dialogue；旧目录的 10 个 `.incomplete`、backfills 与未筛选实验材料未清理。这些是该阶段的盘点，不代表后续运行仍需常驻这些文件。旧收藏迁移快照仍作为历史备份保留在 `~/.local/share/lifekernel/migration-backups/20261019/favorites-snapshots/`，不参与查询。

清理后的真实主工作区再次验证：10-17 的 23 份来源、22 个 S3 draft 及原件可读，收藏直读为 708 条；读取前后本地数据文件和元数据未变化，全库日志校验无错误、无警告。周期回归 245 项、收藏测试 9 项、共享存储与归档测试 7 项通过。

本人随后明确要求临时材料统一放在 `tmp/`，上传成功后自动清理。该改造已完成：原件和 run manifest、latest、archive、review 状态都保存在 S3，不留常驻本地副本、不进入 Git。未完成采集与上传前材料暂存 `tmp/periodic-review/daily_log/YYYY/MM/DD/`，核验回执和远端对象后连本地 manifest 一并清理，失败保留现场。旧 prepared 迁入 tmp 时用一次性原路径链接保持冻结原文与预算，正常 seal 后清链接。[本人要求](conversation://codex/01a152cf-812f-7530-a02c-e6d77ce2e485)

本轮已将 84 个日期的 95 个 sealed run 全部归档，共 54,615 份 run 对象、932,827,867 字节，并将 84 份 latest、84 份 archive 和 16 天已完成复盘状态发布到 S3。95 份 sealed manifest 保持原字节；279 份旧本地日清单与状态退出 Git，另释放 352 份经远端核验的本地文件。主工作区 `data/daily_log/` 已撤销。

34 份已完成复盘的提要、对话转存和准备笔记移入系统回收站，尚可恢复；有用的本人补充及来源已归并 Wiki。10-18 的未完成准备笔记、10 个旧 `.incomplete` 事务，以及旧 backfills、aggregation、automation-logs、visualizations 移入 `tmp/periodic-review/`。它们仍是未完成或未筛选现场，不按目录名和文件年龄自动删除。10 个旧 prepared 的恢复链接及对应 JSON 均已实读确认，原冻结路径继续可用。

同日，本人指出 `feishu/logs/` 仍存在。补查发现首轮遗漏了旧报告网页和旧目录副本，随后将 519 个文件、12,418,548 字节移入回收站 `~/.local/share/Trash/files/legacy-log-cleanup.4aEoFX/`，内部保留仓库相对路径：其中 352 份证据逐文件与 RustFS 读回字节一致；100 个旧网页均可从对应 Wiki analysis 重建；16 篇旧 reflection 的内容已由 Wiki 保存（其中 4 篇已核对归并差异）；另有 34 份重复过程稿、1 份已在 tmp 保存的未完成笔记副本和 16 个未占用空锁。该批仍可从回收站恢复，不计作已释放的物理磁盘空间。

存储迁移收尾时，`feishu/logs/` 保留线程排除名单、10 个指向 tmp 的 prepared 恢复链接和 1 个 backfills 恢复链接。随后[复盘信源提取](/semantic/entities/projects/lifekernel/upstream/2026-10-19/T0%E5%A4%8D%E7%9B%98%E6%8F%90%E5%8F%96%E4%B8%8E%E9%AA%8C%E6%94%B6.md)将实际名单迁至 `.agents/skills/memory-pack/periodic-review/sources/codex/excluded-threads.json`，旧 `evidence/excluded-threads.json` 保留为迁移副本。正式日志正文在 Wiki，原件实存 RustFS，未完成采集实存 tmp；旧网页和已归档原件副本已清理。仍在使用的恢复链接服务于冻结的旧路径，不能把整个 `feishu/logs/` 当作可直接删除的空目录。

验证时，在完全没有本地日目录的任务工作树中成功读取 10-17 已完成复盘、恢复 S3 sealed 证据并准备 2026-W32 的七日日报聚合输入，没有生成日证据缓存；聚合临时输入已按本次返回路径清理。真实日志全库校验无错误、无警告。共享存储与迁移测试 14 项、周期模块 258 项通过；随后精简聚合临时指针，受影响的周期报告测试 48 项通过。独立设计复审通过。清理后的主区仍能读取同一复盘与证据。

本人实质补充及时写入 Wiki draft `reflection.md`，取代本地 dialogue 交接；状态仍须本人明确收尾才进入成稿。brief 在证据归档后由 `ready` 上传 S3 并清本地 tmp，报告 completed 后删除远端 brief 当前版本。Wiki facts、analysis、reflection 进入 Git。收藏程序、测试与说明已迁至 `scripts/favorites/`，本地 `data/favorites/` 退出当前结构；新入口真实查询仍返回 708 条收藏，`PDF` 命中 6 条，9 项收藏测试通过。

根目录遗留项已于 2026-12-09 完成收口：`feishu/` 联系人画像与群组协作知识已并入 `wiki/people/`，目录仅保留账号、群组和联系人 `meta.yaml` 运行配置；原 `research/` 资产已按用途归并至 `wiki/`、`tmp/`、`projects/lab/` 与 RustFS，旧目录退役。

收藏继续用 `sync.mjs query/list/status` 读取已发布清单。直接引用的原件用 `object_store.py read URI` 读取；已打包的历史日证据按[月包回查](#历史日证据回查)定位。现行复盘入口见[周期复盘实例](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/memory-pack/periodic-review/AGENTS.md)。

存取命令、日常更新流程及清理边界集中在 [RustFS 使用与维护](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/scripts/rustfs/README.md)。根 `AGENTS.md` 的记忆地图保留常驻入口，周期复盘和收藏沿用各自已有流程；这些上下文不依赖本次对话或“最近”入口继续存在。

## improvements 清理

2026-10-19，本人明确表示“`improvements/` 可以删除了”。已删除主工作区该目录及 Git 中仅剩的忽略规则。删除前无进程占用；完整旧目录共 60 个文件、约 780 KiB 磁盘占用，已移入回收站 `~/.local/share/Trash/files/lifekernel-improvements-cleanup.OF0FIG/improvements/`，仍可恢复，不计作已释放的物理磁盘空间。[本人要求](conversation://codex/01a152cf-812f-7530-a02c-e6d77ce2e485)

保留的内容按用途接入现有体系：

- [日报新增信源影子观察](/episodic/2026/10/08/experiments/lifekernel-periodic-review/source-expansion-observation-20261008.md)完整迁入 Wiki，原分析正文核对一致；明确 10-08 的验收状态属于历史，当前状态由周期复盘项目页维护。
- 退役评估的审计脚本与聚合结果、写作基线与最终答复统计共 4 份、48,898 字节，上传至 `data/wiki/lifekernel-evolution/`，逐份读回的固定版本与原文件一致。引用、统计口径和历史 Git 依赖统一见[演进评估](/semantic/entities/projects/lifekernel/evolution-effectiveness.md)。

旧看板、重复 HTML／预览图、中间统计、失效提案、旧追踪状态及无现用消费者的技术设计实验目录退出长期资料库，不整包上传对象存储。活动 Wiki 引用已改为新页面或固定版本 S3 URI；旧盘点、研究建议和 Git 历史路径保留其当时语义。
