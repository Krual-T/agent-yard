---
type: Deployment Assessment
title: DARPA 测试环境部署准备
description: 2026-10-19 部署准备：确认共用 PostgreSQL，Redis 支持 0–255，开发机与 test 配置差异及知识文件目录
status: draft
generated:
  by: agent:jarvis
  at: 2026-10-19T14:19:54+08:00
sources:
  - id: existing-service-reachability
    resource: command://ssh/darpa-test/2026-10-19-existing-service-reachability
    author: system:remote
  - id: shared-database-confirmation
    resource: conversation://codex/01a152a5-11e4-7d83-8e69-53782e083115
    author: human:tang-shaokun
  - id: configuration-comparison
    resource: command://ssh/darpa-test/2026-10-19-configuration-comparison
    author: system:remote
  - id: tair-database-limit
    resource: https://help.aliyun.com/en/redis/support/what-is-the-size-of-each-database-on-an-apsaradb-for-redis-instance-and-how-can-i-choose-databases
    author: organization:alibaba-cloud
  - id: request
    resource: conversation://codex/01a152a5-11e4-7d83-8e69-53782e083115
    author: human:tang-shaokun
  - id: test-inspection
    resource: command://ssh/darpa-test/2026-10-19-deployment-preflight
    author: system:remote
  - id: source-inspection
    resource: command://ssh/fayu-dev-tsk/2026-10-19-deployment-preflight
    author: system:remote
---

# DARPA 测试环境部署准备

2026-10-19 13:35–13:44，北京时间。汤少坤准备部署 DARPA test，要求登录检查条件和提前准备事项。本次完成 SSH、运行服务、资源、数据库、Redis、文件和配置的只读核查；未发布代码、安装依赖、修改数据库或配置、暂停任务、重启服务。数据库检查使用 `default_transaction_read_only=on`。以下是当时快照，发布前应重新查询变化项。[会话](conversation://codex/01a152a5-11e4-7d83-8e69-53782e083115)

同日后续，汤少坤确认开发机与 test 共用 PostgreSQL 是正常设计，并提出将 Redis 编号调整为 5000 / 5001 / 5002，同时询问四位编号是否支持。后续只读核对已取得实例限制和两端完整配置项差异，见下文；远端配置仍保持原状。

Jarvis 判断：机器已有运行基础，准备制品可以推进；继续按已确认设计共用 PostgreSQL，切换新版前处理 Redis 编号、知识库配置与文件目录、后台进程管理，并核清可疑 Nginx 规则。

## 已核实的运行基础

| 对象 | 核查结果 |
| --- | --- |
| 主机 | `darpa-test`，`123.56.234.128`，主机名 `iZ2ze38ip49hhur2qkh9cgZ`；SSH 公钥登录成功 |
| 系统与资源 | Alibaba Cloud Linux 3，x86_64，4 vCPU；内存总量 7.3 GiB、可用约 3.1 GiB；根分区剩余 41 GiB；Swap 已使用约 0.3 GiB；同机有多项其他业务 |
| 后端 | 6006，systemd 管理；运行目录 `/root/.darpa-deploy/releases/darpa-backend/319b7f70f2a8-20261013T011829Z`；实际 Python 3.13.0 |
| 后台进程 | `darpa-worker.service` 启动 Celery；`darpa-beat.service` 启动 Celery beat；API、worker、beat 均已设置开机启动 |
| 前端 | PM2 的 `darpa-frontend`：`/root/darpa_frontend`，5000；`darpa-frontend-demo`：`/root/darpa_frontend_demo`，51888 |
| 独立图谱应用 | `darpa-demo`：`/root/darpa_demo`，8077；与上述模拟器分别管理 |
| HTTP | 本机与 LifeKernel 主机通过公网访问正式版 `/login`、demo `/simulator`、后端 `/openapi.json` 均为 200；匿名 `/api/health` 为 401，不构成鉴权业务验收 |
| Node 与工具 | Node 24.12.0、pnpm 11.5.0、uv 0.9.18；后端专用 Pandoc 3.8.2；zip/unzip 可用；系统 Python 3.11 不代表后端解释器版本 |
| Docker | `darpa-docker.service` 运行专用 Docker 28.5.2；Compose 2.40.3；已有 `agent-harness/sandbox:latest`，约 2.43 GB；Squid healthy，网络 `172.28.0.0/16`、代理 `172.28.0.2` |
| 安装网络 | test 直连阿里 PyPI 镜像与 npm registry 均返回 200；未安装或拉取依赖、镜像 |
| 时间与系统服务 | Asia/Shanghai，NTP 同步；无 systemd failed unit |

Docker CLI 位于 `/root/.darpa-deploy/tools/docker-28.5.2/`，Compose 位于 `/root/.darpa-deploy/tools/compose-2.40.3/docker-compose`。后端 systemd 的 PATH 已包含 Docker 和专用 Pandoc；普通 SSH PATH 未包含 Docker。新进程管理配置应保留这些路径，并补齐 `docker compose` 的发现方式，以支持共享代理缺失时的重建。

继续沿用 5000 / 51888 / 6006 的部署端口关系。test 的 7006 已由 `/root/demo2` 的另一应用占用，不能照搬开发机的缺省端口。

## 共用数据库与 Redis 编号

2026-10-19，汤少坤明确确认开发机与 test 共用数据库是正常设计。部署继续沿用同一 PostgreSQL 数据库，不将共库本身列为部署阻塞。[本人确认](conversation://codex/01a152a5-11e4-7d83-8e69-53782e083115)

test 和开发机 `.env` 指向同一个 RDS PostgreSQL 实例、同一个 `DARPA` 数据库。只读查询得到 PostgreSQL 16.10、数据库约 15 GB、迁移版本 `20261018_0058`。当时数据库同时存在来自 test 公网地址及开发机公网地址的连接。新版所需迁移号已经存在；没有待执行迁移号的证据，不能把旧 release 内较早的 Alembic 文件列表当成数据库当前版本。

两端使用同一个 Redis 实例，配置如下：

| 用途 | test | 开发机 |
| --- | --- | --- |
| broker | 73 | 75 |
| result backend | 74 | 76 |
| cache | 75 | 77 |

test 的运行进程环境明确覆盖为 73 / 74 / 75；开发机运行进程没有覆盖所查 Redis 字段，`.env` 早于本次运行进程启动。75 的用途重叠，后续按本人要求调整 test 编号。不同 key 前缀仍可能区分具体数据；本次没有证明已发生键覆盖。

Redis 7.0.0 可连接、支持 `XAUTOCLAIM`，AOF 已开启、最近写入和 RDB 状态为 `ok`。test broker 73 的只读扫描没有发现 List 积压或 Taskiq Stream，`unacked=0`、`unacked_index=0`。没有暂停生产者或向 Celery 广播检查命令，因此这些结果不等于已满足正式排空条件。

实例实测 `CONFIG GET databases` 返回 `256`，尝试选择 5000、5001、5002 均返回 `DB index is out of range`。阿里云文档说明此产品固定支持 DB0–DB255，数量不能调整。因此本人提出的三个四位编号无法用于当前实例，配置尚未更改，需要在 0–255 内另选编号。选择逻辑库只改变探测连接的状态，本次没有向目标库写入数据。[官方说明](https://help.aliyun.com/en/redis/support/what-is-the-size-of-each-database-on-an-apsaradb-for-redis-instance-and-how-can-i-choose-databases)

Redis 编号生效时需要同时处理 `.env` 与 systemd 引用的 `production.env`；后者目前覆盖前三项编号。切换仍需确认旧任务排空，并让同一部署的 API、worker、scheduler 使用相同配置。

## 知识文件与服务配置

当前 release 的 `data_base/knowledge_objects` 保存约 8.7 GiB 文件。数据库中有 56,381 条未标记删除的资源记录；按创建时间抽查最新 50 条，在该目录下均存在且文件大小与数据库一致。该抽查不代表完整校验全部文件。

test 当前运行的旧版使用 `DATA_ROOT_PATH/knowledge_objects`，10 月 18 日的复制已将开发机文件放到该版本实际读取的位置，并完成文件引用和下载验证。目录的代码变更时间、前次复制依据及保留的压缩包见[知识文件复制与目录沿革](knowledge/configuration-and-ui.md#文件与延后事项)。

待部署新版的 `app/core/settings.py` 默认知识目录为 `<release>/data/knowledge`，本地对象子目录为 `objects`，由 `app/core/resources.py` 传给存储实现。test 的 `.env`、`production.env` 和运行进程没有覆盖知识目录；按新版默认值检查，当前 release 下对应的 `data/knowledge/objects` 目录不存在。此项属于升级时的目录衔接要求：发布时明确设置 `KNOWLEDGE_ROOT_PATH` 与 `KNOWLEDGE_LOCAL_STORAGE_SUBDIR`，或将文件迁至与新版一致的持久目录，并复核数据库资源能被读取。当前旧版仍从已有文件目录读取。

这些文件仍然保存在 test，数据库的 `physical_path` 为对象相对路径。读取时，程序将配置的存储根目录与对象相对路径组合；只要根目录指向已有对象，就可以继续读取，不需要重新解析或重新导入材料。针对当前文件位置，可明确配置以下两个值；这是配置说明，本次未写入远端：

```dotenv
KNOWLEDGE_ROOT_PATH=/root/.darpa-deploy/releases/darpa-backend/319b7f70f2a8-20261013T011829Z/data_base
KNOWLEDGE_LOCAL_STORAGE_SUBDIR=knowledge_objects
```

上面的根目录仍依赖旧 release，保留这份数据是后续版本清理的前提。若发布时改用独立持久目录，配置与文件位置应同批调整。

test 未设置 `KNOWLEDGE_ELASTICSEARCH_ENDPOINT`、用户名和密码；开发机配置了 Elasticsearch。test 到该 Elasticsearch 根入口可达并返回 401，仅证明网络和鉴权入口响应。新版索引实现缺少 endpoint 时明确返回 `index.configuration_required` / 503，因此知识库检索和索引需要提前补齐 endpoint、凭据、索引及允许访问的来源配置，并按测试环境边界验证。

既有 `.env` 已有模型、搜索、OSS 等凭据项；本次仅核查是否配置，未打印或复制凭据，未执行模型付费请求、OCR、上传、Agent 对话或索引写入。这些能力的真实业务验收仍待部署流程完成。

### 开发机已配置而 test 缺少的项目

后续比较读取两端 `.env`、test 的 `production.env` 及运行进程覆盖值，按配置读取器的大小写不敏感规则比较，只输出配置项名称、是否非空与必要的非敏感设置。开发机有 13 个非空配置项在 test 缺失：

| 用途 | 配置项 | 部署意义 |
| --- | --- | --- |
| Elasticsearch | `KNOWLEDGE_ELASTICSEARCH_ENDPOINT`、`KNOWLEDGE_ELASTICSEARCH_USERNAME`、`KNOWLEDGE_ELASTICSEARCH_PASSWORD`、`KNOWLEDGE_TRUSTED_VECTOR_STORE_ORIGINS` | 知识库索引、检索及允许访问的服务来源需要补齐 |
| PaddleOCR | `KNOWLEDGE_PADDLEOCR_VL_ENDPOINT`、`KNOWLEDGE_PADDLE_OCR_API_KEY` | 使用现有 PaddleOCR 解析后端时需要；代码也接受密钥项别名 `KNOWLEDGE_PADDLEOCR_API_KEY` |
| Langfuse | `LANGFUSE_ENABLED`、`LANGFUSE_BASE_URL`、`LANGFUSE_PUBLIC_KEY`、`LANGFUSE_SECRET_KEY`、`LANGFUSE_ENVIRONMENT`、`LANGFUSE_SAMPLE_RATE` | 执行轨迹观测；test 当前使用默认关闭状态。启用时地址须为 test 可达的服务，环境标识使用 `test`；开发机的值为本机 `127.0.0.1:2222` 和 `development` |
| 知识模型备用密钥 | `KNOWLEDGE_MODEL_API_KEY` | 在对应模型专用密钥为空时作为备用；当前默认模型从 `DASHSCOPE_API_KEY` 取得密钥，test 已有后者，缺少此备用项不能单独判为模型不可用 |

2026-10-19 14:19，进一步核对已有服务：开发机的 Elasticsearch 配置指向阿里云托管服务，PaddleOCR 指向已有 AutoDL 服务，因此 test 可以通过补齐连接配置接入。test 对 PaddleOCR 根入口的 HEAD 请求返回 HTTP 405，证明服务入口有响应；这不替代使用正确凭据执行解析的业务验收。

test 经内网请求开发机 `http://172.31.254.224:2222/api/public/health`，返回 HTTP 200、`status=OK`、`version=4.59.0`。因此启用 test 轨迹采集可以连接现有 Langfuse，在 DARPA 后端设置可达地址、对应项目双 Key 和 `LANGFUSE_ENVIRONMENT=test`；是否新部署独立实例取决于环境安排。本次未配置接入或写入测试轨迹。

开发机 Langfuse 主目录 `/home/tsk/projects/langfuse` 为 `main@e249156f9`，Web 当前运行自建镜像 `langfuse/local-web:4.59.0-reasoning-1`，Worker 运行官方 `4.59.0`。Thinking 展示修复、构建说明和七天保留策略集中见[Langfuse 部署记录](../../infrastructure/fayu-langfuse-performance.md)。复用现有实例可沿用这些改动；独立部署需要配齐 Web、Worker、PostgreSQL、ClickHouse、Redis 和对象存储，并带上自建 Web 镜像、保留策略脚本及配置。

开发机的 `APP_PORT=7006` 来自运行进程，test 当前由 systemd 命令行指定 6006，这是服务端口差异。`TASKIQ_WORKER_CONCURRENCY` 和 `TASKIQ_MAINTENANCE_CONCURRENCY` 在两端都未显式配置，新版默认分别为 5、2。知识文件目录的两个配置也不是“开发机已配置而 test 漏配”的项目，而是 test 现有文件布局需要显式指定的设置。

数据库业务状态快照为：文档 13,926 条 completed、1 条 failed；附件 3 条 available。由于两台机器共用数据库，这些状态不能单独归因于 test。

## 版本与进程切换准备

代码审查入口为 `fayu-dev-tsk:/home/tsk/projects/darpa_fullstack` 与嵌套独立后端仓库，当前分支均为 `develop`。远程 `git ls-remote` 确认 main：前端 `f85000b7b49c439bb0bf4ad49f32ddafceea0b07`，后端 `836867196a667810776ae2fa61fa1730d1a6a594`；PR 合入状态见[开发历史](development-history.md#2026-10-17-前后端-pr)。开发分支仍有额外差异，发布前需要固定两个仓库各自的版本。

新后端统一管理 API、业务 Taskiq worker、维护 Taskiq worker 和 scheduler。当前 test 的 systemd 分别直接运行 Uvicorn、旧 Celery worker、Celery beat；仅替换后端目录不足以切换后台执行器。维护步骤应包含：暂停相关生产者、按仓库 `docs/taskiq-production.md` 确认旧任务排空、停止旧执行器、使用统一后端入口、保留 systemd 开机启动和进程恢复能力，随后核对全部新进程就绪。禁止两个执行器同时领取同一业务待办。

前端按仓库 `deploy/` 既有流程在开发机独立构建目录编译，test 接收制品。正式版与 demo 分别构建；代理地址应使用 test 后端 6006。新版后端使用新 release 与独立虚拟环境安装锁定依赖，保留旧 release、systemd 配置和前端制品。当前约 3.1 GiB 可用内存只支持“具备继续准备条件”的判断；并发上限与完整负载能力尚未验证，需配置 Taskiq / Sandbox 并发并进行业务验收。

发布前还需确认数据库可恢复备份和文件备份。test 的 PATH 未发现 `pg_dump`，可由兼容客户端或 RDS 备份能力完成；本次未查询云控制台备份状态。数据库已经升级到 0058，代码恢复到旧目录不能逆转数据库变化。

## Nginx 可疑配置与访问入口

当前加载的 `/www/server/panel/vhost/nginx/phpfpm_status.conf` 包含 `location ~* /.*oxxm.*`，将匹配请求代理至 `xin126.wollsuakd.top`。文件修改时间为 2026-04-21；这条规则与 DARPA 已知部署入口无对应关系，需要维护者核清来源。仅凭该配置不能确定入侵原因或范围。本次未访问该外部域名，也未修改规则。

Nginx 配置语法检查通过；443 没有本机监听，现有 DARPA 通过公网 HTTP 端口访问。若测试环境承载登录和真实业务数据，应准备受限访问或 HTTPS 入口；在核清当前 Nginx 配置前，不直接沿用其 80 端口配置承载新服务。

## 准备顺序

1. 保持已确认的 PostgreSQL 共用方式，在 Redis 支持范围内确定 test 的三个编号；核清可疑 Nginx 配置。
2. 固定前后端版本，确认数据库及文件可恢复备份，在开发机完成制品与依赖准备。
3. 准备新 release 的知识文件目录、Elasticsearch、模型与搜索配置、并发设置，以及 systemd / Docker 命令路径。
4. 安排共享资源的维护窗口，暂停投递并确认 Celery 排空，切换统一 Taskiq 后端，再依次更新两个前端。
5. 验证登录、知识库检索、附件解析、Agent 对话与沙箱、后台任务完成及失败恢复；同时核对同机其他业务未受影响。

这份记录提供部署准备依据，不表示已执行发布或获得后续环境变更授权。
