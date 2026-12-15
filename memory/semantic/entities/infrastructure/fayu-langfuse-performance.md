---
type: Note
title: Langfuse 部署、DARPA 轨迹观察与数据保留
description: 11月12日查明生产中间件重复采集完整状态，现场保留期已改为两天；开发机按环境保留并每日物理回收，eval长期保留
tags: [infrastructure, fayu, datgs, langfuse, performance, retention]
status: draft
generated:
  by: agent:jarvis
  at: "2026-12-15T20:40:53+08:00"
sources:
  - id: trace-and-archive-fixes-20261112
    resource: /episodic/2026/11/12/experiments/langfuse-storage/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md
    author: agent:jarvis
    title: 当日采集去重、摘要预算和归档失败降级的交付记录
  - id: production-instrumentation-audit-20261112
    resource: command://ssh/datgs-backend-prod/2026-11-12-langfuse-readonly-storage-instrumentation-audit
    author: agent:jarvis
  - id: development-physical-reclamation-20261110
    resource: command://ssh/fayu-dev-tsk/2026-11-10-physical-reclamation-and-daily-retention
    author: agent:jarvis
  - id: development-storage-audit-20261110
    resource: command://ssh/fayu-dev-tsk/2026-11-10-clickhouse-deleted-mask-audit
    author: agent:jarvis
  - id: production-physical-reclamation-20261109
    resource: command://ssh/datgs-backend-prod/2026-11-09-clickhouse-physical-reclamation
    author: agent:jarvis
  - id: production-storage-audit-20261109
    resource: command://ssh/datgs-backend-prod/2026-11-09-disk-retention-audit
    author: agent:jarvis
  - id: fayu-identity-request-20261021
    resource: conversation://codex/01a15a1a-f1a2-77b0-9cad-63069ed238b3
    author: human:tang-shaokun
  - id: fayu-identity-verification-20261021
    resource: command://ssh/fayu-dev-tsk/2026-10-21-langfuse-identity
    author: process:codex
  - id: eval-environment-retention-20261020
    resource: command://ssh/fayu-dev-tsk/2026-10-20-darpa-eval-environment
    author: process:codex
  - id: public-access-diagnosis-20261020
    resource: command://ssh/fayu-dev-tsk/2026-10-20-langfuse-public-access
    author: process:codex
  - id: evaluation-migration-20261020
    resource: conversation://codex/01a1582a-83dc-7783-bc07-fa26a73bc02a
    author: human:tang-shaokun
  - id: evaluation-retention-20261020
    resource: command://ssh/fayu-dev-tsk/2026-10-20-langfuse-evaluation-retention
    author: process:codex
  - id: reasoning-display-authorization
    resource: conversation://codex/01a144fd-b1fa-70b3-aae3-a4dfa22b11b3
    author: human:tang-shaokun
  - id: reasoning-display-deployment
    resource: command://ssh/fayu-dev-tsk/2026-10-17-langfuse-reasoning-display
    author: system:jarvis
  - id: owner-report
    resource: conversation://lifekernel/2026-10-14-langfuse-performance
    author: human:tang-shaokun
  - id: live-inspection
    resource: command://ssh/fayu-dev-tsk/2026-10-14-langfuse-performance
    author: system:jarvis
  - id: upgrade-request
    resource: conversation://lifekernel/2026-10-14-langfuse-upgrade-and-darpa-skill
    author: human:tang-shaokun
  - id: deployment-verification
    resource: command://ssh/fayu-dev-tsk/2026-10-14-langfuse-v4-darpa-verification
    author: system:jarvis
  - id: retention-audit
    resource: command://ssh/fayu-dev-tsk/2026-10-15-langfuse-retention-audit
    author: system:jarvis
  - id: storage-control-purpose
    resource: conversation://lifekernel/2026-10-15-langfuse-storage-control
    author: human:tang-shaokun
  - id: storage-inventory
    resource: command://ssh/fayu-dev-tsk/2026-10-15-langfuse-storage-inventory
    author: system:jarvis
  - id: retention-authorization
    resource: conversation://lifekernel/2026-10-15-langfuse-seven-day-retention
    author: human:tang-shaokun
  - id: retention-deployment
    resource: command://ssh/fayu-dev-tsk/2026-10-15-langfuse-retention-deployment
    author: system:jarvis
  - id: production-upgrade
    resource: command://ssh/datgs-backend-prod/2026-10-15-langfuse-upgrade-retention
    author: system:jarvis
---

# Langfuse 部署、DARPA 轨迹观察与数据保留

## 当前统一入口

2026-12-09，汤少坤确认 Langfuse 统一使用 `http://59.110.116.189:2649/`。当天从 LifeKernel 直连 `/api/public/health`，返回 `OK`，版本 `4.59.0`。

- DATGS 生产机当日迁移记录 `/root/langfuse/.migration-20261209/README.md` 确认：Langfuse 迁到公网 `59.110.116.189`、内网 `172.26.232.149` 的主机，Compose 位于 `/root/langfuse/compose.yaml`。旧生产机 `172.26.232.148:2649` 由 `langfuse-relay.socket` / `langfuse-relay.service` 转发到新机。复查时三个入口返回相同的登录回调地址，迁移记录也确认旧入口写入的验收 trace 能从新实例读到。
- DATGS 和箴研生产的 `.env` 均指向新机内网，并使用同一对项目 Key；两者测试部署仍指向旧生产机的兼容入口。迁移后首次排查抽取的最新 100 条根观测记录均属于 `default`。随后 DATGS 后端测试、生产的 `.env` 分别写入 `LANGFUSE_ENVIRONMENT=test`、`prod`，当时未重启；箴研配置未改。
- `darpa-test` 的 `darpa-backend.service` 已从开发机 `172.31.254.224:2222` 切换到新机内网 `172.26.232.149:2649`，使用新实例的 `darpa` 项目；环境仍为 `test`。发布版本 `2dee7cfd0fed-20261123T133321Z` 未变，重启后 OpenAPI 返回 HTTP 200；从测试机用部署配置发送的验收记录 `936db36db99ebcfd28b1dcd0005c6321` 已在新项目读回。切换范围为测试后端，旧记录及独立评测配置未迁移。

下文保存旧部署的观测和保留策略快照。引用其中的旧地址、主机或清理规则前，应先核对实际部署。

## 2026-11-12 南网培训磁盘告警与采集粒度排查

汤少坤要求查看南网群并调查Langfuse最佳实践。群内监测图确认“箴研”对应`datgs-backend-prod`，与本页既有生产实例相同。只读核验发现大量中间件重复记录完整Agent状态；现场保留策略已被调整，最新生产快照、真实API样本、官方依据和整改顺序统一见[排查报告](/episodic/2026/11/12/experiments/langfuse-storage/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md)。

本节最初调查为只读。当天随后按本人授权修复采集重复、摘要预算及内部摘要归档失败时的执行中断；据[当日交付记录](/episodic/2026/11/12/experiments/langfuse-storage/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md#补充修复内部摘要归档失败时继续执行)，原PR1066／1065和补充PR1071／1072均已分别合入`develop`与`nanwang/develop`。本次修复未部署，生产新增对象、ClickHouse压缩数据及整盘增速仍待部署后测量。合成长历史的导出量对照见报告，不将其百分比外推为生产磁盘降幅。

开发机`development/test`七天、保护`eval`的保留与每日物理回收规则继续按11月10日及10月20日记录维护；生产现场两天保留的观察归上述排查报告。后续操作前分别核对目标实例。

## 2026-11-10 开发机删除掩码与磁盘排查

汤少坤要求检查开发机是否存在生产机同类问题。北京时间约00:15—00:20，通过 `fayu-dev-tsk` 对 `/home/tsk/projects/langfuse` 的 `main` 部署只读核验：根盘约394 GiB，已用326 GiB、可用53 GiB，使用率87%，inode使用率30%。ClickHouse数据卷约2.30 GiB，MinIO数据目录约449.8 MiB；本轮未盘点Docker镜像、构建缓存及其他业务目录。

确有已标记删除、物理记录仍保留的积压，全部位于十月分区：

| 表 | `_row_exists=0` 行数 | 含删除掩码的数据文件总大小 |
| --- | --- | --- |
| `events_full` | 18,210 | 751.56 MiB，四个数据块 |
| `events_core` | 17,589 | 7.39 MiB，两个数据块 |

约759 MiB是受影响文件的总大小；其中混有存活记录，实际可回收量需按重写结果核算。`events_full`中两个完全删除的数据块共897行、115.64 MiB；另两个块混有存活记录。两表各有4,374行可见记录，其中2,063行属于`eval`，均在十月分区；其他受保护环境还有`prod`及`langfuse-llm-as-a-judge`。整月分区不可直接删除，若后续授权回收，应应用既有删除掩码并保留可见数据。[APPLY DELETED MASK官方说明](https://clickhouse.com/docs/reference/statements/alter/apply-deleted-mask)

`min_age_to_force_merge_seconds=0`，事件表没有覆盖设置；现场未完成mutation和正在执行的merge均为0。最近七天，`events_full`十月分区发生过一次普通merge，`events_core`没有普通merge，现存删除掩码仍未全部物理清除。当时每日脚本负责逻辑删除，未安排强制应用删除掩码的物理回收步骤。

定时删除正常运行，开发机继续按环境保护评测：

- cron仍为每天03:20，`crond`为active；最近八份日志均以`complete`结束且没有错误。最新为北京时间11月9日03:20，两个项目处理完成、当次无到期候选；11月10日当天任务在排查时尚未到执行时间。
- 实际配置为七天、`development/test`。`eval`及其他环境、混合环境轨迹、近期子步骤与近期评分保护整条trace，独立score保留。PostgreSQL中691条`pending_deletions`均已完成，没有正数的项目级`retention_days`。
- MinIO桶`langfuse`读回`NoSuchLifecycleConfiguration`，与10月20日保护共享eval原件的策略一致；原件依赖每日脚本按活引用及七天条件关联清理。
- Web健康接口HTTP 200、`OK / 4.59.0`；Web、Worker、ClickHouse和MinIO重启计数均为0。

00:15—00:20阶段仅作排查，删除积压涉及的文件不足1 GiB，对根盘整体占用的影响有限。随后本人明确要求“清理，并且让定时一起清理”，实施情况见下节。

### 开发机回收与定时任务衔接

在`fayu-dev-tsk:/home/tsk/worktrees/langfuse/physical-reclamation`的`user/tangshaokun/langfuse-physical-reclamation`分支开发，基线为部署主分支`main@3b32c53ed`。提交`76cc4fdba`已快进合入`/home/tsk/projects/langfuse`的`main`并生效，原有Compose修改与`clickhouse/`保留；该部署的保留脚本按既有方式在本机维护，未向上游公开仓库推送。

- 新增`reclaim`预览／应用命令，通过`system.parts`选择`events_core/events_full`中活跃且带删除掩码的数据块所属分区，串行执行参数绑定的`APPLY DELETED MASK IN PARTITION ID`。每次等待mutation完成，连接和查询限时30分钟；存在未完成的事件表mutation时，停止新增回收任务，等待完成后重试。
- 每天03:20的原cron继续调用同一入口，改为逻辑清理成功后执行`reclaim --apply`，全程共用原`.retention/run.lock`和每日日志。任一步失败都会返回非零，逻辑阶段失败时不启动物理阶段。没有删除掩码的分区跳过。
- `development/test`七天保留、`eval`等环境保护、S3关联删除及TTL规则保持原策略。按`insert-optimize-avoid-final`、`insert-mutation-avoid-delete`及`schema-partition-lifecycle`规则核查；本次回收仅应用已有掩码，混有评测记录的月分区继续保留。

北京时间00:48左右通过完整每日入口手动执行：两个项目均无新的到期候选；00:48:51—00:48:52完成`events_core`十月回收，00:48:52—00:49:02完成`events_full`十月回收。两表对应的`mutation_2591.txt`均为完成、待处理数据块为0、无失败原因，剩余`_row_exists=0`行数均为0。

逐条比较两表回收前后的可见记录标识、时间、环境与版本：每表均为4,374条，新增和缺失均为0，各自2,063条`eval`记录完整保留。00:51:40再次应用回收命令，候选分区为0；Web健康接口HTTP 200、`OK / 4.59.0`，Web、Worker、ClickHouse重启计数均为0且无OOM。

验证包括18项模拟／shell行为测试通过，以及2项真实只读ClickHouse测试通过；真实SQL覆盖环境选择及跨trace／项目的共享原件保护。S3行为未修改，未重跑创建临时桶的写入测试。独立静态审阅确认串行回收、锁及失败传播没有阻塞问题。语法检查与`git diff --check`均通过。

01:01:20监测确认六个带删除掩码的旧数据块全部物理移除，后台监测正常结束。事件表活跃文件由810,221,675字节降至41,899,902字节，减少768,321,773字节，约732.73 MiB；这是本次事件数据回收量。01:02:55读回ClickHouse数据卷为1,626,062,848字节（约1.51 GiB），相较执行前净减少约987.83 MiB，差额包含期间内部日志等数据变化，单独记账。根盘使用率86%，可用约53 GiB；未完成mutation及带删除掩码的非活跃数据块均为0，健康接口继续HTTP 200。

操作证据保存在开发机`.retention/physical-reclamation-20261110T004818/`，包含前后记录标识、初始数据块与卷大小、每日日志、物理文件清理监测及最终大小；不进入Git。远程任务工作树已回收，提交保留在开发机主题分支与部署主分支，未重启服务。

## 2026-11-09 DATGS 生产磁盘与保留策略排查

汤少坤反馈生产磁盘满，要求核查 Langfuse 占用及定时删除。北京时间约 21:08—21:18，通过 `datgs-backend-prod` 对 `/root/langfuse` 的 `main` 部署只读检查，确认根文件系统为约 492 GiB，已用 427 GiB、可用约 45 GiB，使用率 91%，inode 使用率 7%。容量记录同步到[设备与访问](/semantic/entities/infrastructure/devices-and-access.md)；扩容时间未查证。

| 占用对象 | 实际空间 | 核验结果 |
| --- | --- | --- |
| Langfuse MinIO 卷 | 200.3 GiB | 完整 S3 元数据遍历共 24,327 个对象，逻辑大小 200.3 GiB，全部在 `events/`；最早对象为 UTC 11月4日，处于当前五天保留窗口内。按 UTC 日期，11月5日约 104.2 GiB、11月6日约 46.8 GiB；单个对象最大约 127.3 MiB。 |
| Langfuse ClickHouse 卷 | 62.5 GiB | `events_full` 活跃数据文件约 60.0 GiB，其中十月分区约 26.1 GiB；数据库诊断日志约 1.2 GiB，其他卷及 Docker 日志较小。 |
| DATGS `data/agent_runtime` | 49.8 GiB | 另属业务运行数据，本轮未分析内容与删除条件。 |
| DATGS `logs/` | 15.8 GiB | 含二月、八月、九月的历史日志目录，另有可核对的日志保留需求。 |
| Langfuse 升级前备份 | 26.9 GiB | `/root/backups/langfuse-20261015-before-upgrade` 仍保留，恢复边界沿用10月15日记录。 |

Langfuse 的 ClickHouse 与 MinIO 两卷合计约 263 GiB，占根盘已用空间约 62%。当前可用空间偏低的主要因素是保留窗口内的大体量原始事件，以及 ClickHouse 删除后尚未释放的数据文件。

实际保留策略与执行证据：

- root cron 为 `20 3 * * * /bin/bash /root/langfuse/scripts/retention/run-daily.sh`，`crond` 为 active。完整 trace 的全部 observation 的最后活动时间均早于七天前时，脚本调用固定 4.59.0 Worker 的官方删除入口。最近八次日志均记录完成；北京时间11月9日03:20删除180条，`pending_deletions` 中4,059条均为完成状态，没有未完成项。
- MinIO 读回规则为 `events/` 五天、`exports/` 七天，均 Enabled，桶未启用版本管理。五天规则已在现场既有 `maintenance-20261106/storage-5d-result.jsonl` 的 UTC 11月6日16:06记录中应用；该目录的命名不代表本次会话实施。源码 `eventDays=5`，轨迹 `days=7`。README及脚本成功消息仍统一写七天，后续维护应同步文案。
- ClickHouse `system.*_log`、`scores` 和 `blob_storage_file_log` 为七天 TTL，staging 为48小时；`events_core/events_full` 由上述 trace 关联删除管理。Docker 六个 Langfuse 服务均为 `100m × 3` 日志轮转。
- PostgreSQL 项目 `retention_days` 仍为空；当前业务轨迹到期调度由外部 cron 实际承担。[官方项目保留说明](https://langfuse.com/docs/administration/data-retention)
- 后端 `.env` 及运行进程环境均读到 `LANGFUSE_SAMPLE_RATE=0.5`、`LANGFUSE_ENABLED=true`。[官方采样说明](https://langfuse.com/docs/observability/features/sampling)

ClickHouse 十月分区的327,125行均为 `_row_exists=0`：普通查询已过滤，物理文件仍占约26.1 GiB。十一月另有17,764行被同样标记。`system.parts.has_lightweight_delete`、关闭查询删除掩码后的计数及空的未完成 mutation/merge 列表相互吻合。此机制通过删除掩码隐藏记录，物理清理由后续数据文件重写完成。[ClickHouse 官方说明](https://clickhouse.com/blog/handling-updates-and-deletes-in-clickhouse)

当时建议先针对十月分区执行 `ALTER TABLE default.events_full APPLY DELETED MASK IN PARTITION '202610'` 回收已删除记录占用，再依据排障需要调整原始事件保留期、采样率或大字段采集。21:08—21:18阶段为只读排查；后续本人授权的实际回收见下节。

Web 实际映射为宿主机2649端口；`http://127.0.0.1:2649/api/public/health` 返回HTTP 200、`OK / 4.59.0`，Web/Worker运行且重启计数为0。Docker整体空间汇总在30秒内未完成，不据此报告可回收镜像或构建缓存大小。

### 标记删除未释放的原因与当晚回收

本人追问为何标记后仍占空间。21:35左右补查确认：十月分区的327,125条物理记录全部被删除掩码隐藏，仍分布于10个数据块；最近七天 `part_log` 有60次 `MutatePart`，没有 `MergeParts`。实例 `min_age_to_force_merge_seconds=0`，事件表没有覆盖该配置，按数据块年龄强制合并未启用。当前清理依赖普通后台合并选择，缺少确保物理空间及时回收的步骤。[ClickHouse轻量删除说明](https://clickhouse.com/docs/reference/statements/delete)

本人随后明确要求“帮我回收一下”。执行前复核十月 `events_full/events_core` 均无存活行、没有未完成的mutation或merge，健康接口正常，并持有既有 `.retention/run.lock` 串行操作：

- 北京时间21:40:51—21:44:18，执行 `events_full` 十月分区的 `APPLY DELETED MASK`；21:44:18—21:44:19完成 `events_core` 同分区。删除掩码对应的物理行数分别为327,125和334,551。
- 21:45:17—21:45:50，继续对两表十一月分区应用已有删除掩码；每表清走17,764条已标记记录。该操作按已有掩码移除记录，分区中的存活数据继续保留。[APPLY DELETED MASK官方说明](https://clickhouse.com/docs/reference/statements/alter/apply-deleted-mask)
- 四项mutation均使用当前连接的 `mutations_sync=1` 等待完成；对应ID依次为 `events_full/mutation_72565.txt`、`events_core/mutation_72403.txt`、`events_full/mutation_72615.txt`、`events_core/mutation_72420.txt`。重写后两表剩余 `_row_exists=0` 记录均为0。`old_parts_lifetime=480`，旧文件经历默认八分钟保留期，再由清理线程移除；该线程 `max_cleanup_delay_period=300`，到期与实际释放之间仍有调度间隔。
- 本次为已删除数据的一次性物理回收，沿用现有清理锁；生产代码、cron、合并设置与服务进程未变更。相关维护规则为 `insert-optimize-avoid-final`、`insert-mutation-avoid-delete` 和 `schema-partition-lifecycle`；本次按分区应用删除掩码，未执行全表 `OPTIMIZE FINAL`。后续仍需为日常策略补充受控物理回收。

空间核算单独使用ClickHouse卷，避免把其他目录同时发生的变化计入本次操作。执行前21:40根盘可用已约63 GiB，较首次排查时增长，触发源未追查；21:44左右又读到MinIO卷约47.6 GiB、实际 `events/` 规则已变为三天，`exports/` 仍为七天。该S3规则变化由现场直接读回，本次ClickHouse回收操作没有修改MinIO。

21:56实测ClickHouse数据卷由首次排查的67,083,329,536字节（约62.5 GiB）降至36,973,879,296字节（约34.4 GiB），在持续写入期间净减少约28.0 GiB；根盘使用率53%，可用约224.9 GiB。两张事件表各有545,319条可见记录，十月可见行数与剩余删除掩码行数均为0；四项mutation均为完成且没有失败原因，健康接口HTTP 200、4.59.0。Web、Worker、ClickHouse均运行，重启计数均为0。MinIO当时约48.3 GiB，其变化单独记账。

21:58:28监测确认，本次针对的十月数据文件和十一月两个旧数据块均已被物理清理；十月仅剩约36 KiB的空块元数据，继续交给常规清理。回收完成后未留下后台维护进程。

## 2026-10-21 开发机组织与管理员邮箱

汤少坤明确要求将组织 ID 改为 `org-fayu`，登录邮箱改为 `admin@fayu.tech`。已在 `fayu-dev-tsk:/home/tsk/projects/langfuse` 的现有实例完成修改。

- 组织 ID 为 `org-fayu`，名称为 `Fayu 开发部`；管理员邮箱为 `admin@fayu.tech`，显示名为 `Fayu Admin`，权限保持 `OWNER`。原用户 ID 和密码保留，使用新邮箱与原密码重新登录。
- PostgreSQL 单事务更新原组织 ID、用户邮箱和两条审计记录的组织引用；项目、成员和项目授权通过现有外键级联更新。`DARPA`、`datgs-backend` 的项目 ID、API Key 和业务数据保留。现场没有组织级角色记录、第三方登录绑定、待处理审计事件或 ClickHouse 审计记录，无需调整数据库约束。
- 部署 `.env` 的 `LANGFUSE_INIT_ORG_ID/ORG_NAME/USER_EMAIL/USER_NAME` 已同步；团队观测工具 `.agents/skills/fayu-team/observe-darpa-agents/.env` 的 `LANGFUSE_UI_EMAIL` 同步为新邮箱。初始化会按 ID／邮箱创建缺失对象，后续不得恢复旧初始化值。变更前两份配置备份位于 `/home/tsk/backups/langfuse-identity-20261021.HCTOcw`，权限为 `600`，不进入 Git。
- 已通过官方内部函数刷新该组织及项目的 API 认证缓存，并使用原镜像重建 Web；Worker 保持运行。启动后的首次健康请求超时，初始化结束后健康接口返回 `OK / 4.59.0`。新邮箱登录、两个项目页面及现有 `datgs-backend` API Key 请求均返回 HTTP 200；重启后确认只有一个组织和一个管理员，旧组织没有重新生成。

本次范围为开发机 Langfuse，其他部署保持原配置。旧组织链接中的 `org-datgs` 需要改为 `org-fayu`；项目链接继续使用原项目 ID。

## 2026-10-20 公网访问排查

汤少坤询问 DARPA test 是否复用开发机 Langfuse，并反馈无法打开 `http://182.92.185.42:2222/`。只读检查确认当前 test 服务的工作目录仍为已发布的 `d37c5e1503e3-20261019T0850Z`，其中 Langfuse 仍启用，配置仍使用开发机内网地址及 `test` 环境；配置和采集验收的权威记录见 [DARPA 测试环境部署](/semantic/entities/projects/darpa/deployment/release-history-2026-10.md#发布历史2026-10-19前后端发布与验收完成)。

- 开发机 `127.0.0.1:2222` 的健康接口返回 HTTP 200、`OK / 4.59.0`，登录页返回 200；Docker 将 Web 端口发布到 `0.0.0.0:2222` 和 IPv6。
- DARPA test 访问开发机内网 `172.31.254.224:2222` 返回同样的健康结果，约 0.087 秒。LifeKernel 主机与 DARPA test 访问公网 `182.92.185.42:2222` 均连接超时，LifeKernel 经代理重试返回 502。
- 故障范围为公网 TCP 2222 的可达性。云安全组或来源限制是待核查方向；开发机阿里云 CLI 未配置管理身份，当前 SSH 用户也不能免密读取宿主机防火墙规则，因此尚未确认具体拦截规则。没有修改网络配置或重启服务。
- 经本机 SSH 转发到开发机 `127.0.0.1:2222` 后，健康接口和网页均返回 200。可在浏览器所在电脑运行 `ssh -N -L 127.0.0.1:12222:127.0.0.1:2222 fayu-dev-tsk`，再访问 `http://127.0.0.1:12222/`；该电脑需已有对应 SSH 别名。排查用的临时转发已关闭，未验证经转发登录后的完整操作。

## 2026-10-20 按环境保留

汤少坤要求 DARPA 普通观测和评测统一使用现有 `DARPA` 项目，评测使用 `eval` 环境，按日期自动过期只包含开发与 test。开发机保留策略已应用：每日北京时间 03:20 的既有 cron 读取 `LF_RETENTION_ENVIRONMENTS=development,test`。2026-10-21 凌晨，单项目切换与旧项目删除已完成，现存评测原始轨迹也已改为 eval；数据核对和运行证据见[评测记录](/semantic/entities/projects/darpa/agent/evaluation.md#统一-darpa-项目与-eval-环境)。其他部署本轮未更新。

- 只有完整 trace 的全部 observations 和关联 scores 都属于 `development/test`，且所有活动时间都早于七天前，才调用官方 `traceDeletionProcessor`。近期子步骤、近期评分或其他环境保护整条 trace；无 trace 的独立 scores 保留。
- 已移除 `scores`、旧 `traces/observations` 和 `blob_storage_file_log` 的全局 TTL；`events_core/events_full` 保持无 TTL。项目原生整项目到期必须关闭，避免绕过按环境选择。
- 已取消桶 `langfuse` 中 `events/exports` 的统一到期规则。OTLP 原件可能由多条 trace 共用；清理前跨项目检查 full/core 的全部活引用，只有全部属于本批合格 trace 且 S3 对象的时间早于七天前，才删除原件。共享 eval、近期对象、未知路径与本批外引用保留；S3 失败会在删除业务记录前中止，引用继续支持重试。
- 原件清理后由官方 Worker 关联删除业务记录、评分、文件索引与无引用媒体。导出文件没有新的自动到期策略；不扫描并清除无法证明归属的孤儿对象。
- 18 张 ClickHouse system 日志表继续保留七天；staging 的 48 小时 TTL、Docker 和 ClickHouse 文件日志的 `100 MiB × 3` 轮转保持原设置。cron、显式 `--apply` 与迁移共用 `.retention/run.lock`。
- 16 项检查通过，包括真实 ClickHouse 查询、真实 S3 的旧对象删除、共享与近期对象保留、404/403 行为及文件锁；真实 S3 临时桶已删除。原有适配器模拟测试不冒充真实服务验证。应用策略后的只读预览候选为零，未执行正式业务 trace 删除。

实现与操作入口为开发机 `/home/tsk/projects/langfuse/scripts/retention/README.md`。部署保留策略的提交为 `2490a9b4d`，包含最终合并核对脚本的主分支为 `main@3b32c53ed`。Web 与 Worker 镜像本轮未更换。官方删除原件与业务记录存在并行步骤；本轮已知的验收原件先通过现成清理入口删除，再删除业务引用，避免失败重试失去查找依据。日常自动策略不扫描孤儿对象。

## 2026-10-20 Web 评审支持与首次迁移

首次迁移使用独立 `DARPA Evaluation` 项目，并通过 `37397404a` 配置项目保留。随后本人明确要求统一到 DARPA 并使用 eval；当前保留规则以上节为准，迁移数据与验收状态见[评测项目记录](/semantic/entities/projects/darpa/agent/evaluation.md#langfuse-平台取舍)。当前写入模式为 `events_only`，overflow 关闭。

北京时间 20:02，开发机 Web 已更新为 `langfuse/local-web:4.59.0-evaluation-2`，镜像 revision 为 `b65998cf906d7b8517a71c2b655cac30a8244775`，镜像 ID 为 `sha256:3b49acd06e75878056aba5877611ff899809f0e672d867a9c980fac2a21c46f9`；该提交已合入 `main`。Worker 和存储继续运行原版本。健康接口返回 `OK / 4.59.0`，Web 容器无重启或 OOM。

- Web 构建保留 AI SDK 所需的同步模块加载。模型预检把 JSON Schema 加入提示；DeepSeek 评估器使用已有 `providerOptions.response_format=json_object`，结果继续通过本地 Schema 校验。网页试评与 Worker 使用相同的模型输出字段 `scoreExplanation/score`，对外返回 `reasoning/score`。
- v3 Scores 查询在筛选前取得最新记录，更新成待核查文本的评分不会继续以旧数字命中筛选。跨天更新保持同一评分 ID 和原始时间。
- 已完成 shared 全包与本轮 Web 文件 ESLint、shared 编译、Worker 类型检查、三包 scoped Knip、Web 生产构建及 TypeScript 检查、87 个页面生成和 213 个客户端文件扫描。全仓库 lint／Knip 仍受未修改组件的本地工具及依赖缺失影响，未认定全仓库通过。原生 server suite 没有隔离数据库配置，实际回归使用独立 Validation 项目的公开 API。
- 网页真实试评和七项 Worker 评分全部通过，均核对当前评估器版本、root 与理由；重复配置及只读复验保持相同资源和评分 ID。跨天真实 API 回归为 `1 passed in 33.04s`：`NUMERIC → TEXT` 后 v3 数值查询为空、原生 metrics 为 `count=0/avg=null`，恢复后同一 ID 的统计为 `count=1/avg=2`，并覆盖两题隔离、长正文和空答卷回读。
- 构建容器限制为 10 GiB 内存、2.5 CPU，Node heap 为 6 GiB；构建结束后已移除容器。Langfuse 临时工作树已在合入、部署和验收后回收，构建与验证材料保存在 `/home/tsk/backups/darpa-evaluation-20261020/langfuse-validation.tgz`。本地构建与回退说明保存在 `web/LOCAL_BUILD.md`；回退镜像为保留的 `4.59.0-evaluation-1`，数据库和存储卷保持原样。

## 2026-10-17 DeepSeek Thinking 展示修复

汤少坤指出 Langfuse 页面看不到已采集的 reasoning，要求修改代码并重启。开发机旧版 Formatted 页面已真实复现：能看到正文和两次 `read_document`，没有 Thinking。原因是 LangChain 消息归一化未处理嵌套的 `additional_kwargs.reasoning_content`；修复将其接入已有 reasoning part 和 Thinking 折叠组件，保留正文、工具调用和 Raw 原始数据。历史记录直接生效，无需重新采集或迁移。

- 开发位置：`fayu-dev-tsk:/home/tsk/worktrees/langfuse/reasoning-content`，分支 `dev/reasoning-content`；已快进合入 `/home/tsk/projects/langfuse` 的 `main@e249156f9`，未推送远端。主工作区原有 Compose 修改和 `clickhouse/` 保留。
- 源码先对齐已部署的官方 4.59.0。Web 使用本地镜像 `langfuse/local-web:4.59.0-reasoning-1`，镜像 revision 为 `e249156f9ca58bf9f407615694c360af99fd2031`，镜像 ID 为 `sha256:7cb5fee84fd81574dfbf6e7b15402207a373940013f1738e075cacf70729bc4f`；Worker 继续使用官方 4.59.0。
- 北京时间 00:38，通过既有 `.retention/run.lock` 和 `docker compose up -d --no-deps --pull never langfuse-web` 重建 Web。执行前确认无活跃评测、Agent 回合、执行 owner、Langfuse 活跃队列或相关构建进程。Worker、数据库和 DARPA 服务未重启；启动确认无待执行迁移。运行镜像与提交一致，容器无重启或 OOM，预热后健康入口 HTTP 200，约 0.037 秒。
- 浏览器验收使用原 trace `d13c7804e089e7cf77fe54bfd269acfd` 的模型步骤 `c84cf7cd934a6871`。在 **DeepSeekChatModel → Preview → Formatted → Assistant → Thinking** 可展开与收起，正文和两次工具调用仍正常。该步 4481 字符 reasoning 经归一化后与原文一致。未调用子智能体的诊断见[协作记录](/semantic/entities/projects/darpa/agent/async-messaging.md#全面调研未委派的实例2026-10-16)。
- 验证通过：normalized-io 84 项、Web 定向 11 项、Worker 定向 1 项，shared/Web/Worker 完整 ESLint，三包 scoped Knip，生产构建及类型检查、87 页生成、213 个客户端文件扫描、镜像内 Prisma 引擎与 OTel worker 检查。全仓库 lint 曾被无关 ai-gateway 的缺失 `cargo` 阻断，全仓库 Knip 因未安装的其他工作区依赖未通过，不冒充全仓库验证完成。
- 重启后使用 DARPA 的现有 SDK 写入一条不调用模型的测试 span，flush 约 0.769 秒，v2 Observations API 成功读回；测试后通过官方删除接口清除，并确认查询结果为空。此前评测期间曾出现 OTLP 导出 5 秒超时；本次测试仅证明此时采集链路可用，不能证明历史超时根因已消除。

本地构建与回滚入口为开发机仓库的 `web/LOCAL_BUILD.md` 和 `web/Dockerfile.prebuilt`。使用 Node 24、pnpm 12.8.2，Docker 限制 8 GiB 内存、2.5 CPU，Node heap 6 GiB。该主机用户级 systemd scope 未实际挂入内存／CPU controller，不能依赖其显示的限额。为完成构建，生产 source maps 关闭，保留压缩、instrumentation 和错误采集；生产报错因此缺少源码级映射。回滚时将 override 中 Web 镜像恢复为 `langfuse/langfuse:4.59.0` 并执行同一 Web 重建命令，不回退数据卷。

## 部署入口

- SSH 身份为 `fayu-dev-tsk`，设备关系见[设备与访问](/semantic/entities/infrastructure/devices-and-access.md)。
- Compose 工作目录为 `/home/tsk/projects/langfuse`。
- Web 容器 `langfuse-langfuse-web-1`，宿主机 `2222` 映射容器 `3000`。Web 和 Worker 的镜像标签为 `:3`，实际版本均为 `3.166.0`。
- ClickHouse 容器 `langfuse-clickhouse-1`，实际版本 `26.3.4.11`；宿主机仅在 `127.0.0.1:8123` 暴露 HTTP。Web 配置指向同一 Compose 网络内的 ClickHouse 和 PostgreSQL。
- Web、Worker、ClickHouse 的 Docker 记录均为 `RestartCount=0`、`OOMKilled=false`；这些记录不能代替整个宿主机的历史资源审计。

## 实测现象

| 对象 | 现场结果 |
| --- | --- |
| 主机 | 8 个逻辑 CPU、约 30 GiB 内存，初始可用内存约 13 GiB |
| 根磁盘 | 295 GiB，已用 245 GiB，使用率 87% |
| I/O 等待 | 多次 `vmstat`、`iostat` 短采样约 57%—78% |
| 磁盘忙碌度 | `vda` 短采样约 91.8%—95.5%，写请求平均等待约 39—52 ms |
| swap | 已用约 0.6—0.7 GiB，采样期间持续发生换入与换出；同时主机仍有较多可用内存，具体回收原因未确定 |
| Langfuse 健康接口 | 开发机本机 HTTP 200，四轮请求分别约 2.202、0.288、0.332、1.390 秒 |
| 登录页 | 开发机本机 HTTP 200，四轮请求分别约 0.761、0.125、0.094、0.143 秒 |
| 未登录会话接口 | HTTP 200，三轮约 0.088、0.106、0.658 秒 |
| ClickHouse 简单查询 | `SELECT version(), uptime()` 三轮约 0.510、0.691、3.300 秒，最后一次服务端查询执行约 1.972 秒 |

容器 cgroup 三次短采样中，ClickHouse 读取约 7.9—16.1 MiB/s，Web 读取约 2.7—4.3 MiB/s；其中两次测试 PostgreSQL 容器写入约 3.2 MiB/s。同期存在 DARPA `benchmarking-context` 工作区的 Python 进程和刚创建的测试数据库容器。以上证明多个工作负载同时占用磁盘，尚不能据此认定测试任务是全部瓶颈的来源。最后一次样本中测试数据库写入降为零，ClickHouse 简单查询仍有延迟。

## 轨迹数据

`system.tables` 元数据和直接 `count()` 均确认：本次连接的 `default.traces`、`default.observations` 为 0 行。ClickHouse 系统日志表仍有数据，其中 `system.trace_log` 约 0.89 GB；它是数据库自身的诊断日志，不是 Agent 业务轨迹。

当前数据库不支持“积累了大量 Agent 轨迹导致查询缓慢”的解释。空表的原因、此前是否有数据以及业务采集链路是否正常，均未调查完成。若用户页面显示历史轨迹，应核对浏览器完整地址和实际访问实例。

## 判断与边界

已经确认开发机存在持续的磁盘等待，且 Langfuse 和 ClickHouse 的本机响应出现秒级波动。磁盘 I/O 是当前有证据的性能瓶颈；尚未定位所有读写与内存回收的根因，也未完成用户浏览器页面的网络及渲染分析。

LifeKernel 主机直连开发机公网 `2222` 超时，代理重试返回 502，因此本次 HTTP 测量经 SSH 在开发机本机发起，不能代表用户访问链路。未登录业务界面，未重启、升级、停止测试、调整配置或修改业务数据。

后续性能诊断应把慢页面请求与同期磁盘、进程 I/O 及内存回收指标对应。以上只读排查没有完整解释用户浏览器中的卡顿；后续经本人授权的升级与采集实施见下文。

## 2026-10-14 升级与接入

汤少坤要求在 DARPA 新增团队 Skill，保存 Langfuse 登录凭据到私有 `.env`，以 benchmarking 为例说明观察方法并提供应用路由；随后明确要求创建 DARPA 项目并升级 Langfuse。

- 升级路径为 `3.166.0 → 3.225.11 → 4.59.0`。Web 与 Worker 由 `/home/tsk/projects/langfuse/docker-compose.override.yml` 固定到 `4.59.0`，部署提交为 `9805f7c81`。既有 Compose 自定义配置与 ClickHouse 配置保留。
- PostgreSQL、ClickHouse、Redis、MinIO 的数据卷及配置在升级前备份到 `/home/tsk/backups/langfuse-20261014-before-upgrade`；最新 v3 迁移完成后另存 `/home/tsk/backups/langfuse-20261014-before-v4`，后一份约 821 MiB。备份包括 PostgreSQL custom dump、四个卷的归档和配置，已通过 `pg_restore --list`、归档目录读取检查；未做恢复演练。v4 数据库迁移后恢复旧版本需要配套备份，不能只改镜像版本。
- v3 历史后台迁移完成后才进入 v4；预置的 v4 回填任务由环境开关在 v4 启动时激活，步骤 1—4 完成。步骤 5 是可选的中间表清理，保持默认关闭；没有迁移失败。
- 在已有 DATGS 组织中新增 `DARPA` 项目，ID 为 `cmv87gdy80006o907l68nt5j7`，原 `datgs-backend` 项目保留。项目入口为 `http://182.92.185.42:2222/project/cmv87gdy80006o907l68nt5j7`；开发机本机查询用 `http://127.0.0.1:2222`。
- DARPA 后端 `.env` 已设置专属项目双 Key、`LANGFUSE_ENABLED=true`、本机地址、`LANGFUSE_SAMPLE_RATE=1.0` 和 `LANGFUSE_ENVIRONMENT=development`。通过 `service/backend-start.sh` 重启后端，前端与后端 HTTP 入口均返回 200。

### 团队 Skill

开发机目录为 `/home/tsk/projects/darpa_fullstack/.agents/skills/fayu-team/observe-darpa-agents`。Skill 源码归 fullstack 仓库管理，开发机提交 `ad98727`，本地独立分支 `codex/observe-darpa-agents` 的对应提交为 `0112cab`。本次没有向中心远端推送。

- `.env` 保存已有 UI 登录凭据与新项目双 Key，权限 `600`，Git 忽略；秘密值不进入 Wiki、Skill 正文或模板。
- `SKILL.md` 说明新版 Observations 页面、按应用及 Thread 路由、问题定位步骤；`references/benchmarking.md` 说明目标与成果混淆的追查方法。
- `scripts/observe.py` 使用后端已有 `httpx`、`python-dotenv`，通过 v4 Observations API v2 只读查询。提供 `status`、`traces`、`steps`、`step`，支持游标分页、带时区的时间范围、摘要字段和按需读取单步 I/O。
- 应用共用 DARPA 项目，以根 observation 的 `assistant:benchmarking/default`、`assistant:persona/default`、`assistant:test/default` 标签路由。Thread 对应 `sessionId`，步骤通过 `traceId` 查询；子步骤不保证重复携带根节点的应用标签。
- API Key 的项目名必须与配置匹配；未配置 Key 时不会继承终端中其他项目的 Key。项目检查、错误项目拒绝、空查询、缺 Key、时区、时间顺序和分页范围检查均已验证。Skill 校验与 Python 编译通过。

### 真实验收

22:52 创建了 benchmarking 会话“Langfuse 接入验收：功耗目标与成果”，要求检索一个功耗相关项目、读取一份原文并区分目标和已验证成果。

- Thread：`029659c9-b916-4077-9121-ebaece25a994`。
- Turn：`37f72df1-8ac9-4e2e-8eea-16cc1fc8c9d2`，状态 `completed`。
- Langfuse trace：`19e91c94181780983f82198764992285`，根节点 `1ac785503eefbc33`，记录耗时约 21.1 秒。
- Skill 按 benchmarking 标签和 Thread 查到正确 trace，分页合计 31 个 observations，包括 3 次 `deepseek-v4-pro` 模型调用、`search_knowledge` 和 `read_document`。单步详情确认模型 system 输入、模型工具调用输出、文档 ID 与原文返回均可读取；本轮没有委派子任务，未验证子任务观测。
- Langfuse Web 与 Worker 健康检查通过，两个容器没有重启或 OOM 记录；账号登录验证成功。升级后一次开发机本机 HTTP 测量：健康接口约 0.013 秒、登录页约 0.140 秒、项目入口约 0.022 秒。这些是服务器 HTTP 测量，不代表用户浏览器的网络、资源加载与渲染耗时。

开启采集前的旧会话没有 Langfuse 轨迹，不能自动补回。此前磁盘 I/O 等待的根因未完整解决，不能仅凭升级和上述短采样认定整站卡顿已经消失。

## 2026-10-15 自动清理兼容性检查

汤少坤要求检查开发机上的自动清理定时脚本是否适配升级后的 Langfuse，并明确指服务器脚本。检查对象为 `fayu-dev-tsk:/home/tsk/projects/langfuse`，分支 `main`；Web 和 Worker 仍运行 `4.59.0`。本轮没有执行清理、修改部署配置或重启服务。

- ClickHouse 实际表定义确认：`default.traces` 和 `default.scores` 按 `timestamp` 保留 7 天，`default.observations` 按 `start_time` 保留 7 天。
- v4 的 `default.events_full`、`default.events_core` 均没有 TTL。检查时两表已存在业务数据，因此旧表的 7 天清理规则没有覆盖新版轨迹存储。
- PostgreSQL 中 `DARPA`、`datgs-backend` 两个项目的 `retention_days` 均为空，没有项目级保留策略。
- `/home/tsk/projects/langfuse/clickhouse/config.d/logging.xml` 仍以只读方式挂载进 ClickHouse；`system.text_log`、`trace_log`、`metric_log`、`asynchronous_metric_log`、`part_log` 的实际表定义均保留 7 天 TTL。这部分数据库内部日志清理仍生效；它不负责 Agent 业务轨迹。
- 已查 `tsk`、root、fhl 的 cron、系统 cron 目录、系统与 tsk 的 systemd timer，以及 Langfuse 部署目录和常见脚本位置，未定位到独立 Langfuse 清理脚本或对应定时入口。`tsk` 没有 crontab；root、fhl 现有条目为其他业务任务。此结果不能证明脚本不存在，脚本本身是否兼容仍需其准确路径或任务名。

当前可确认的缺口是：数据库已有的 7 天轨迹 TTL 未覆盖 v4 新表。不能把这个发现描述成已经审阅了用户所指的独立脚本，也不能据此宣称所有存储已配置自动清理。[官方 v4 数据模型变化](https://langfuse.com/self-hosting/upgrade/upgrade-guides/upgrade-v3-to-v4)

## 2026-10-15 存储占用与周期清理方式

汤少坤明确说明第一目的是控制 Langfuse 持续产生的数据，需要列出主要占用、存储位置和定期清理手段；是否存在原先的定时脚本不影响这个目标。本轮完成只读盘点，没有配置或执行删除。

当次根磁盘为 295 GiB，已用约 257 GiB，使用率 91%。以下为同一次检查期间的近似值；表级大小来自 ClickHouse 活跃数据块，卷和文件大小来自 `du`，二者统计口径不同。不能把整机磁盘占用都归因于 Langfuse。

所有命名卷均位于开发机 `/var/lib/docker/volumes/<卷名>/_data`。

| 数据 | 当前占用与位置 | 已有规则及适合的周期清理方式 |
| --- | --- | --- |
| Agent 轨迹、模型输入输出、工具返回、评分 | `langfuse_langfuse_clickhouse_data` 卷；`default.events_full` 约 1.30 MiB，`events_core` 约 135 KiB；旧轨迹表为空 | 新表没有 TTL，项目保留期限为空。当前没有配置企业版许可证；社区部署可由定时脚本按项目、时间查询 v4 observations，收集完整过期 trace，再调用官方批量删除接口，关联处理步骤、评分及相关媒体。单独给业务表加 TTL 不能替代跨存储关联删除。 |
| ClickHouse 内部诊断日志 | 同一 ClickHouse 数据卷；`system.trace_log` 约 806 MiB，异步指标 104 MiB，指标 99 MiB，part 日志 72 MiB，OTel 日志 67 MiB，query 日志 35 MiB。整个 ClickHouse 数据卷约 1.44 GiB | 前述已配置的五类日志保留 7 天；OTel、query、background schedule 等日志未配置 TTL。可通过 ClickHouse 日志配置和表 TTL 自动淘汰，无需额外 cron。`system.trace_log` 是数据库诊断信息，不是 Agent 轨迹。 |
| 原始上传事件 | `langfuse_langfuse_minio_data` 卷，桶 `langfuse` 的 `events/`；目录约 101 MiB，整个 MinIO 卷约 102 MiB | S3 API 确认只有一条已启用的 7 天生命周期规则，范围为 `events/otel/project-datgs-backend/`。它没有覆盖 DARPA 或 `events/project-datgs-backend/` 的旧事件。可在 `events/` 下按实际需要设置生命周期期限，并给 ClickHouse 的 `blob_storage_file_log` 配置相同期限。当前桶未开启版本控制。 |
| 媒体和导出文件 | 同一个 MinIO 桶的 `media/`、`exports/`；本轮未发现这两个数据目录，批量导出开关为 false | 媒体随对应轨迹和引用关系清理，数据集媒体需按用途保留；导出文件可单独设置前缀生命周期。不要把原始事件的短期规则应用到整个桶。 |
| Docker 标准输出日志 | `/var/lib/docker/containers/<容器ID>/`；六个服务合计约 253 MiB，其中 ClickHouse 约 235 MiB，Redis 约 15 MiB | 只有 ClickHouse 配置 `max-size=100m`、`max-file=3`；其余五个服务为无限大小的 json-file 默认配置。可在 Compose 为各服务设置日志轮转，重建对应容器后生效，无需定时删除日志文件。 |
| ClickHouse 自身文件日志 | `langfuse_langfuse_clickhouse_logs` 卷，约 1.06 MiB | 与 ClickHouse 表内诊断日志、Docker stdout 日志分开管理；可使用 ClickHouse logger 的文件大小及保留数量配置。 |
| PostgreSQL、Redis | `langfuse_langfuse_postgres_data` 约 63 MiB；`langfuse_langfuse_redis_data` 约 0.93 MiB | PostgreSQL 保存用户、项目、Prompt、数据集等持久业务信息；Redis 保存队列和缓存。按应用生命周期及队列保留设置管理，不按文件修改时间删除数据库卷。 |
| 升级备份 | `/home/tsk/backups/langfuse-20261014-before-upgrade` 约 825 MiB，`/home/tsk/backups/langfuse-20261014-before-v4` 约 821 MiB，合计约 1.61 GiB | 按明确的恢复窗口和保留份数轮换；两份当前备份属于升级恢复材料，本轮保留。 |
| Langfuse 镜像 | Docker 镜像存储；当前 Web/Worker 镜像显示约 1.08/1.28 GB，另有四个旧镜像分别约 0.93—1.31 GB | 镜像层共享，不能将显示大小相加当成可回收容量。升级维护时按明确的旧镜像 ID 清理，并保留需要用于恢复的版本；不使用全机无差别清理。 |

当前适合的组合是：业务轨迹由一个周期脚本调用官方 API；原始事件和导出文件使用 MinIO 生命周期；诊断日志使用 ClickHouse TTL；Docker 日志使用大小和数量轮转。上述机制互补，只有第一项需要新增外部调度。保留天数尚未由本人指定，本轮没有启用新删除策略。

官方依据：[数据保留与自部署企业版限制](https://langfuse.com/docs/administration/data-retention)、[批量轨迹删除接口](https://langfuse.com/docs/administration/data-deletion)、[原始事件生命周期与文件索引 TTL](https://langfuse.com/self-hosting/deployment/infrastructure/blobstorage#bucket-lifecycle-policies)、[ClickHouse TTL](https://clickhouse.com/docs/concepts/features/operations/delete/ttl)、[Docker 日志轮转](https://docs.docker.com/engine/logging/drivers/json-file/)。官方建议原始事件保留期限涵盖失败重试与恢复需要；删除提交和磁盘空间回收都可能异步发生。

## 2026-10-15 七天保留策略实施

汤少坤明确授权清理旧备份和旧镜像、配置上述四种机制，并升级 DATGS 生产和测试环境；随后确认轨迹、原始事件和诊断日志统一保留 7 天。测试机未运行 Langfuse 容器，且没有 `/root/langfuse`，本人追加要求“如果测试机没有就先不弄了”，因此测试机不部署、不升级。

### 开发机

- 实施工作树为 `fayu-dev-tsk:/home/tsk/worktrees/langfuse/retention`，分支 `dev/langfuse-retention`；部署目录 `/home/tsk/projects/langfuse` 的 `main` 已快进到 `b0986a0bf`。原有 `docker-compose.yml` 修改和未跟踪的 `clickhouse/` 保留，未推送远端。
- 新增 `scripts/retention/retention.cjs`、`run-daily.sh`、`clickhouse.xml` 和操作 README；`docker-compose.override.yml` 固定 Web/Worker `4.59.0`，挂载脚本和日志配置。
- tsk 的 cron 每天北京时间 `03:20` 执行 `/bin/bash /home/tsk/projects/langfuse/scripts/retention/run-daily.sh`，使用 `flock` 防止重入。`.retention/YYYY-MM-DD.log` 按 UTC 日期命名并保留 7 天；失败返回非零并写 syslog，失败时也轮换旧运行日志。
- 轨迹按每个项目的完整 `trace_id` 聚合全部 observation 的开始、结束时间，全部早于 7 天前才删除。每批最多 500 个，复用运行中 4.59.0 Worker 的 `traceDeletionProcessor`，即官方 DELETE API 背后的入口，并等待对应 pending-deletion 记录完成。它关联删除 v4 事件、旧轨迹和步骤、评分、原始对象及无引用媒体；已由数据集认领的媒体受到该版本 Worker 的引用检查保护。脚本不另存项目 API Key，新项目自动纳入。
- MinIO 的实际生命周期已读回确认：桶 `langfuse` 中 `events/`、`exports/` 都为 7 天；没有给 `media/` 或整个桶设置统一过期。原先仅覆盖 DATGS 子目录的规则已替换。
- 所有现存 ClickHouse `system.*_log` 及其历史 `_0` 表配置 7 天 TTL；原始文件索引 `blob_storage_file_log` 按 `created_at` 保留 7 天，独立评分保留 7 天。`observations_batch_staging` 的 48 小时功能性 TTL 保持不变。
- OTel 内部日志表必须把 TTL 写入已有 `<engine>` 定义，使用 `finish_date`，不能与 `<ttl>` 并列。首次重启因该差异失败，修正后已恢复健康。其他日志用 `event_date`；ClickHouse 自身文件日志限制为 `100M × 3`。
- 六个容器已重建，逐个 `docker inspect` 确认 json-file 的 `max-size=100m`、`max-file=3`。Web 健康接口返回 `OK / 4.59.0`，数据库、Redis、MinIO 均健康；每日脚本已手动成功执行。
- 通过真实 OTLP 接口写入三组测试轨迹，验证超过 7 天的轨迹从 `events_core`、`events_full` 都被删除，近期轨迹及“旧根节点＋近期子步骤”保留。验证后已通过官方删除入口清走测试数据。测试未调用模型。
- 已删除 `/home/tsk/backups/langfuse-20261014-before-upgrade` 和 `langfuse-20261014-before-v4`，旧备份约 1.61 GiB，无回收副本；四个旧 Langfuse 镜像按明确 ID 删除，镜像可重新拉取。当次根盘可用空间由约 25 GiB 增至 31 GiB。后续为生产升级临时重新拉取的 v3 镜像不构成备份恢复。
- 后续为生产升级重新拉取的两张 v3 镜像、约 407 MiB 的镜像传输临时文件也已删除，临时 HTTP 服务已停止。开发机所有后台迁移均完成，包括官方步骤 5 的中间表清理；最终版每日脚本再次执行成功，根盘可用空间约 31 GiB。

业务保留策略由外部 cron 执行，没有伪设 PostgreSQL `retention_days` 来表示企业版调度已启用。脚本依赖固定 4.59.0 镜像中的内部删除接口，后续升级必须复验；TTL、MinIO 生命周期和轻量删除的物理空间回收都是异步的。

### DATGS 生产环境

- SSH 为 `datgs-backend-prod`，主机 `112.126.84.162`。活动目录 `/root/langfuse`，工作树 `/root/worktrees/langfuse/retention`，实施分支 `dev/langfuse-retention`；活动 `main` 已快进到 `b6a83e409`。原有未提交 Compose、ClickHouse、MinIO 和旧脚本保留，未推送远端。
- 原 Web/Worker 为 `3.166.0`，按 `3.225.11 → 4.59.0` 升级。进入 v4 前确认未完成的 v3 后台迁移为 0；预置的 v4 迁移随后由 4.59.0 自动启动。ClickHouse 保持 `26.3.4.11`。
- 升级前 MinIO 卷约 65 GiB，ClickHouse 卷约 14 GiB；业务 observations 约 8.1 GiB，内部诊断日志为另一批主要占用。生产目录中原有 `scripts/retention/apply-7d-retention.sh` 仅覆盖 v3 业务表，原有 cron 不调用它。
- 一致性备份保存在 `/root/backups/langfuse-20261015-before-upgrade`，约 27 GiB，包括 PostgreSQL custom dump、四个存储卷和原配置。备份写入期间暂停 Langfuse 服务，约北京时间 15:00 恢复；`pg_restore --list` 和全部归档的 `pigz -t` 通过，未做完整恢复演练。该生产新备份保留，目录内 README 记录恢复边界。
- 镜像仓库直连超时；过渡 v3 镜像通过可用镜像源拉取并核对镜像 ID，v4 Worker 的大层最终经两台主机的内网传输。开发机内网 `172.31.254.224` 到生产机 `172.26.232.148` 的实际连通性在本次验证；只传输公开容器镜像，临时传输服务和文件随后已移除。
- DATGS 后端 Python Langfuse SDK 为 `4.14.1`，没有发现旧版评估或导出集成。通过后端虚拟环境中的真实 SDK 写入验收 trace `7c2634084bf93cda50b040b8f8ffde85`，v2 Observations API 返回 HTTP 200，并读回唯一匹配记录；Web 健康接口返回 `OK / 4.59.0`。
- 六个容器均已重建，日志配置读回为 `100m × 3`。MinIO 读回确认 `events/`、`exports/` 均保留 7 天；所有现存 system 日志表及历史表均补上 7 天 TTL。大日志表首次配置曾触发客户端超时，脚本随后增加已配置判断和 180 秒请求超时，重试成功。
- root 的 cron 增加每天北京时间 `03:20` 执行 `/bin/bash /root/langfuse/scripts/retention/run-daily.sh`，保留原有条目。两台主机的 `crond` 均为 active，时区为 CST +0800。迁移未完成时脚本拒绝删除；迁移完成后从 `/root` 执行同一入口，成功清理 28 条整条 trace 的最后活动时间早于 7 天前的记录。
- 2026-10-15 北京时间 15:39，v4 历史迁移步骤 1—4 全部完成，无失败。清理前按 ID 核对：89,574 条旧 observations 和 965 条旧 traces 的对应根节点在新表中均存在，缺失数都为 0。
- 开启官方步骤 5 后，约 7.32 GiB 的 `observations_pid_tid_sorting` 中间表已删除；查询确认不存在该表，后台迁移无未完成或失败记录。旧 v3 轨迹和 observation 表保留原有 7 天 TTL，未执行 TRUNCATE。
- SDK 验收轨迹已通过官方删除流程清除，`events_full` 中为 0 行，pending deletion 已完成。删除曾等待一轮约 6.25 GiB 的 ClickHouse 合并；这不是队列失败。批次等待上限因此由 10 分钟改为 30 分钟，实际生产清理及关联删除均已完成，最终 pending trace deletion 为 0。
- 两张临时 v3.225.11 过渡镜像及镜像源标签已清理；原 3.166.0 回滚镜像和本次新备份保留。最终活跃 ClickHouse 诊断日志约 637 MiB，业务数据库约 15.67 GiB（含仍按原 TTL 淘汰的旧表）；根盘约 146 GiB 可用。MinIO 物理空间回收由生命周期扫描异步执行，不把规则配置成功等同于所有过期对象已即时释放。
