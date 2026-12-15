---
type: Project
title: Fayu Service Hub
description: 法雨服务工作台；新版已部署在 fayu-dev-tsk，HTTPS 7006 提供前端、API 和 MCP
tags: [fayu, dashboard, service-catalog]
status: stable
sources:
- id: user-request-20261110
  resource: conversation://codex/01a1c374-94fd-7fe0-811c-4c499b19150c
  author: human:tang-shaokun
  title: 公司看板开发、合并部署、公司名称与真实资产纠正；端口确认及多客户前端在同环境共享后端的需求
- id: private-repository
  resource: https://codeup.aliyun.com/650e8d2192108620057189c1/fayu-service-hub
  author: project:fayu-service-hub
  title: Fayu Service Hub私有代码库
- id: usability-feedback-20261111
  resource: conversation://codex/01a1c861-f30a-7cc2-9708-c15354271628
  author: human:tang-shaokun
  title: 反馈工作台杂乱，明确仅替换系统导航组、保留其余入口，并要求环境标签及部署地址
- id: data-provenance-request-20261111
  resource: conversation://codex/01a1c861-f30a-7cc2-9708-c15354271628
  author: human:tang-shaokun
  title: 要求标明人工或 API 来源、禁止自行补录，授权清空旧库；明确清单须列逐条实际值，要求 xlsx 每个数据表一个 Sheet
- id: catalog-reset-20261111
  resource: ssh://fayu-dev-tsk/home/tsk/projects/company-dashboard/var/backups/20261111-110639-catalog-reset/reset-report.json
  author: agent:jarvis
  title: 备份与目录清理报告；含清理前后计数、数据库校验与正式 HTTPS API 空目录验证
- id: runtime-field-review-20261111
  resource: ssh://fayu-dev-tsk/home/tsk/projects/company-dashboard/backend/company_dashboard/domain/runtime.py
  author: project:fayu-service-hub
  title: 只读核对 main 的运行数据模型与 probes.py 采集实现，确认 DATGS 指标、HTTP 及数据库字段
- id: project-boundary-correction-20261111
  resource: conversation://codex/01a1c861-f30a-7cc2-9708-c15354271628
  author: human:tang-shaokun
  title: 明确 ragservice 与 paddleocr 各自是独立项目，纠正原 RAG与OCR 合并归类
- id: catalog-model-discussion-20261111
  resource: conversation://codex/01a1c861-f30a-7cc2-9708-c15354271628
  author: human:tang-shaokun
  title: 询问仓库与项目的归属、共享基础设施分类，以及 DATGS 内 Web、API、Celery 等服务的组成和依赖
- id: organized-catalog-workbook-20261111
  resource: conversation://codex/01a1c861-f30a-7cc2-9708-c15354271628
  author: human:tang-shaokun
  title: 要求按项目、仓库、共享资源和服务依赖的讨论给出整理后的 xlsx
- id: catalog-model-research-20261111
  resource: /semantic/entities/projects/fayu/service-hub/fayu-service-hub-data-model/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md
  author: agent:jarvis
  title: 应本人要求，对照 Backstage、NetBox、GitLab 和 iTop 的实际模型及来源规则
- id: fresh-schema-examples-20261111
  resource: conversation://codex/01a1c861-f30a-7cc2-9708-c15354271628
  author: human:tang-shaokun
  title: 要求给出改好的表设计，不受已有表约束，每表只需一条示例
- id: catalog-implementation-20261111
  resource: https://codeup.aliyun.com/650e8d2192108620057189c1/fayu-service-hub/change/10
  author: agent:jarvis
  title: 本人确认开始修改后完成新版目录实现，随后授权合并部署；41项测试及正式HTTPS验证通过
- id: per-record-insertion-confirmation-20261111
  resource: conversation://codex/01a1c861-f30a-7cc2-9708-c15354271628
  author: human:tang-shaokun
  title: 要求每条先确认再插入；将首条人工信源location改为开发机IP后，明确确认插入
- id: catalog-deployment-20261111
  resource: ssh://fayu-dev-tsk/home/tsk/projects/company-dashboard/var/backups/20261111-200930-catalog-model/deployment-report.json
  author: agent:jarvis
  title: PR10快进合入main并部署88ef7a2；迁移保留账号与审计，12张业务表为空
generated:
  by: agent:jarvis
  at: "2026-12-15T20:39:12+08:00"
---

# Fayu Service Hub

## 目标与约束

2026-11-10，汤少坤要求在开发机开发公司全栈看板，管理服务、部署位置、env等配置、服务依赖，以及通过API读取运行状态，例如DATGS负载。服务较少，抽象保持适度。公司名称以[本人身份记录](/semantic/entities/you.md#当前技术角色)中的确认原文为准。指定SQLite，允许SQLAlchemy、FastAPI和React；后端采用API → Service → Repository三层，Service依赖抽象仓储，由FastAPI注入具体实现；队列使用Taskiq，代码使用Git。

本人确认产品名 **Fayu Service Hub**、仓库名 **fayu-service-hub**，授权通过yx创建仓库和开发，接入数据库、Redis等资源，并询问网页访问与保密权限。随后明确要求合并并部署，确认DATGS应合入 **develop**。名称讨论及原Fayu Hub候选见[提问前判断](/archive/records/semantic/entities/projects/lifekernel-pre-question-judgments.md#2026-11-10--公司看板的名称与首版边界)。

2026-11-11，本人明确 **`ragservice` 与 `paddleocr` 各自为独立项目**。此前目录将两者合为“RAG与OCR”的归类错误；后续项目、服务、部署及配置归属分别登记，实际调用关系通过跨项目依赖表示。RAG API、HTTPS 网关、知识库和审验 Worker 归 `ragservice`；PaddleOCR 网关、HPS 和模型服务归 `paddleocr`。

Jarvis建议以Software/Service Catalog为入口，集成配置管理、关联图和运行采集。配置和状态归部署实例，公共结构共用，专属指标使用明确DTO与适配器，不按每个服务单独建表。[Backstage服务目录](https://backstage.io/docs/features/software-catalog/)和[Forrester术语说明](https://www.forrester.com/blogs/cmdb-is-dead-long-live-the-it-management-graph/)保留行业定位依据。

本人随后要求用清楚的图展示依赖关系，并补齐前端、后端与完整调用链。按实际进程、配置和源码登记服务及依赖，复用现有资产模型，保留配置引用、运行观测及待核实项的具体来源。

## 2026-11-11 新版目录实现与部署

本人确认“OK，按照这个开始改”后，Jarvis按已交付工作簿在开发机独立工作树实现，提交 **88ef7a2**，已推送并建立 [PR #10](https://codeup.aliyun.com/650e8d2192108620057189c1/fayu-service-hub/change/10)。来源分支 `user/tangshaokun/catalog-model`，目标 `main`，基线 **b4488ac**。本人随后明确“合并然后部署”，PR #10 已快进合入 `main`，2026-11-11 20:09 正式 API、Taskiq Worker 和前端均已切换到 **88ef7a2**。

12 张业务表、83 个字段与工作簿逐项一致。项目拥有仓库与多项服务，API、Worker、Beat 可共用仓库并分别登记实例；资源独立管理，依赖具体区分调用、投递、消费。业务字段与来源同事务写入，可追溯具体位置、源字段、采样时间和记录人；运行采集追加历史，失败保留未知。配置仅保存非敏感参数和凭据引用，保留管理员权限、敏感读取审计及版本冲突检查；导出升级为格式 3。

导航保留总览、基础设施、变更记录和折叠管理资产，服务入口改为前端、后端。环境作为标签及筛选条件；实例展示主机名称、地址和访问入口。依赖页可沿同一队列同时查看 API/Beat 的投递关系和 Worker 的消费关系。

41 项后端测试通过、无跳过，含隔离 Redis/PostgreSQL 真实协议测试；Ruff、Prettier、TypeScript/Vite 构建和差异检查通过。真实隔离 API、Taskiq Worker 验证了登录、CRUD、同队列关系、采集、异步导出及下载，浏览器验证了来源、桌面和移动布局。账号、审计保留与拒绝非空旧库迁移的 3 项测试在提交前再次通过。详见 PR 中的 `docs/validation.md`。

正式迁移已升级到 **20261111_catalog**，12 张业务表全部为空，原 1 个账号与 482 条审计在迁移前后逐行一致。备份位于 `/home/tsk/projects/company-dashboard/var/backups/20261111-200930-catalog-model/`，保存数据库、原环境文件及旧前端，目录 0700、数据与环境文件 0600。未恢复旧盘点或导入示例，也未触发观测入库。

发布后验证公网 TLS、HTTPS 健康、新版静态资源、登录退出、安全 Cookie、匿名访问拒绝及管理员只读入口；目录 API 返回 12 个空列表。API 与 Worker 正常运行，Redis 队列 pending 与 lag 均为 0，固定目录 clean。浏览器连接已断开，本轮页面资源通过 HTTPS 验证，界面交互沿用提交前的隔离浏览器验收结果。发布工作树已回收，来源分支与提交保留。

## 仓库与部署

公司私有[代码库](https://codeup.aliyun.com/650e8d2192108620057189c1/fayu-service-hub)，repo ID **7678850**，组织ID `650e8d2192108620057189c1`。PR #1～#3完成初版；[PR #4](https://codeup.aliyun.com/650e8d2192108620057189c1/fayu-service-hub/change/4)统一配置命名、公司展示、共享环境与HTTPS网关，[PR #5](https://codeup.aliyun.com/650e8d2192108620057189c1/fayu-service-hub/change/5)先验证4000入口，[PR #6](https://codeup.aliyun.com/650e8d2192108620057189c1/fayu-service-hub/change/6)按本人选择改为7006，[PR #7](https://codeup.aliyun.com/650e8d2192108620057189c1/fayu-service-hub/change/7)交付交互式服务网络。均快进合入main。[PR #8](https://codeup.aliyun.com/650e8d2192108620057189c1/fayu-service-hub/change/8) 交付多环境工作台，快进合入 main 并发布前端 **202e1bd**。[PR #9](https://codeup.aliyun.com/650e8d2192108620057189c1/fayu-service-hub/change/9) 完成应用与运行组件分层，快进合入 main 并发布前端 **b4488ac**。[PR #10](https://codeup.aliyun.com/650e8d2192108620057189c1/fayu-service-hub/change/10) 重建目录及字段来源，已快进合入 main 并部署 **88ef7a2**。

- 开发与运行主机：`fayu-dev-tsk`；主仓库 `/home/tsk/projects/fayu-service-hub`，目标分支 `main`。2026-12-09 从 `/home/tsk/projects/company-dashboard` 迁入，旧名软链接已移除。主机身份见[设备记录](/semantic/entities/infrastructure/devices-and-access.md)。
- 2026-12-09，[PR #11](https://codeup.aliyun.com/650e8d2192108620057189c1/fayu-service-hub/change/11) 快进合入 `main@9887b64`，开发机主检出已同步并部署。重写工作树已回收，来源分支 `user/tangshaokun/service-hub-rewrite` 保留。旧容器仍记录旧路径，不能直接用于新版启动。
- SSH远端：`git@codeup.aliyun.com:650e8d2192108620057189c1/fayu-service-hub.git`。API仅绑定`127.0.0.1:8129`，只信任回环代理；systemd用户服务为`fayu-service-hub-api`和`fayu-service-hub-worker`，tsk已有linger。
- Docker gateway在开发机监听HTTPS7006，以host网络转发到回环API。Redis保持原容器、回环16389/DB1和持久数据。
- SQLite固定为Git外`var/dashboard.db`；运行目录0700，`.env`、数据库和私钥0600。配置统一为 **`FAYU_HUB_`**；迁移保留原密码、会话密钥、Fernet主密钥、Token及原连接，另加实际共享资源的采集别名。
- 首轮切换前数据库备份在`var/backups/20261110-205731-direct-access/`，环境和密钥独立备份在`~/.local/share/fayu-service-hub/key-backups/20261110-205731-direct-access/`；更早的`20261110-165733`备份保留。
- 全链补录前另备份数据库到`var/backups/20261110-full-chain/`。前端发布按`var/deploy.lock`串行，保留旧哈希资源并原子替换入口；发布前后产物在`var/frontend-releases/`。此前仅前端发布保持 API、Worker、Redis 及网关原进程/容器；PR #10 涉及后端与迁移，已优雅重启 API、Worker，Redis 和网关保持原容器。

## 当前访问入口

2026-12-09 部署 `main@9887b64`，入口为 [HTTPS 7006](https://182.92.185.42:7006/)，MCP 为同源 `/mcp`。复用原自签名证书。单进程 FastAPI 监听回环 `8129`，同时托管 React 构建产物；由 systemd 用户服务 `fayu-service-hub-api` 管理，HTTPS 由独立 Nginx 容器 `fayu-service-hub-gateway` 代理。部署配置位于新检出的 `var/deploy-v1/`。

新版使用独立数据库 `var/hub.sqlite3`，初始台账有 14 个项目、10 台主机、28 个实例。管理员和 MCP 只读引导令牌位于 `var/hub.bootstrap.env`（0600）。Hub 自身的契约探活指向回环入口，外部 HTTPS 单独验收。发布检查通过：23 项后端测试、TypeScript/Vite 构建、外部证书校验、浏览器登录及五页、授权台账、MCP 10 个工具及查询。旧 Worker 已停用开机启动；旧网关、Redis 和旧数据库未重启或迁移，`16389` 未监听。

以下为旧版停服前的入口与部署记录。Redis 数据仍在主仓库的 `var/redis/`。

浏览器直连 **[Fayu Service Hub](https://182.92.185.42:7006/)**，使用具名账号登录。7006 公网 TLS 校验及 HTTPS 200 已验证。2026-11-11 20:09 已部署新版 **88ef7a2**，使用前端/后端导航、环境标签和字段来源。目录在旧版清空后迁移到新结构，现已按本人逐条确认录入开发机；新增条目继续先确认具体字段及来源。

公司暂时没有工作台域名，当前使用带IP SAN的自签名证书；首次访问会提示不受信任。公有证书在服务器`var/tls/server.crt`，可经可信渠道配置终端信任；私钥不交付给访问者。用户明确要求开发机直接访问，旧Hub Tailscale Serve8443 handler已撤下，LifeKernel隧道已停用，仓库隧道unit已删除；其他Serve配置保持原样。

2026-11-10在空闲候选端口临时监听，从LifeKernel与本人Windows核实：4000、6000、6006、6007、7006当时空闲且网络可达；5000、5006已有服务且可达；2000、2024、4006、5007、7000、7007超时。2222由Langfuse占用且可达。6000随后在实际Chrome中触发`ERR_UNSAFE_PORT`，本人明确改选7006；[端口选择与依据](/archive/records/semantic/entities/projects/lifekernel-pre-question-judgments.md#2026-11-10--service-hub-的浏览器访问端口)保留原判断及回答。临时监听和测试容器已撤除。网络可访问范围取决于现有规则，应用逐请求验证账号和角色。

首次管理员用户名`admin`，引导密码在固定仓库`.env`的 **`FAYU_HUB_ADMIN_PASSWORD`** 中；仅用户表为空时引导，已有密码以数据库为准。账号由管理员创建，无公开注册。密码、Token和加密密钥不写入Wiki或Git。

## 真实资产与采集

[2026-11-11 法雨设备与服务盘点](/semantic/entities/projects/fayu-service-hub-inventory.md)保留清空前的盘点、关键共享关系和待核实项。旧目录已清空，现按逐条确认重建；以下为历史采集证据，不能作为当前目录或实时运行状态。

2026-11-10已登记 **4个项目、4台主机、27个服务、35条部署、69条依赖及11份无凭据配置摘录**。主机为法雨开发机、DATGS测试机、PaddleOCR AutoDL、RAG Server；资产使用真实地址，主机内监听及采集地址另存。

- DATGS开发Web5000使用同源`/api`，Node代理去前缀后转到本机5006；运行环境、当前构建和HTTP响应均已核实。部分磁盘`.env`仍写测试6007/3000，目录保留差异。测试机遵守STAGE只读限制，未部署观察接口；测试Web入口尚未核实。
- 开发/测试各运行10组Celery Worker、Beat和Flower，配置并发分别27/35；Agent run另在API asyncio中执行。两环境共用Redis DB31及同名队列，源码确认API/Beat任务可能被两边Worker消费；图中明确跨环境关系。配置容量附采样时间，实际活跃任务和空闲容量另看运行采集，Flower属于管理端点。
- DATGS两环境共用PostgreSQL `datgs_test`与Redis实例。DB31/32/33用于broker/result/cache，目录只登记一份共享Redis实例。PostgreSQL业务凭据具有写和创建schema权限，Redis ACL范围未确认；凭据留在服务器别名注册表，采集器仅执行固定只读查询或PING/INFO，本次未改角色或ACL。
- PaddleOCR公网网关`/health`为200、status=ok；图中连出主机内6008网关→6010 HPS→8118模型服务，依据运行配置与进程。RAG Server访问同一Paddle健康接口也返回200，未提交业务文件。
- `api.algoragdev.cn`转到RAG Server `60.205.255.95:6006`，Gunicorn工作目录`/root/ragservice`、工作副本49c43b1。实际加载dev配置，DATGS测试消费者指向这个dev入口；PostgreSQL `fayurag-dev`与Redis DB31有已建立连接。OSS、ES、可选Neo4j按配置登记，业务健康保留未知。
- Redis观察5个知识库执行器、4个审验消费者近期轮询；49c43b1源码确认API生产任务并经Redis Streams交给Worker。Worker宿主、可执行版本及有效配置待核实；旧SSH22482拒绝连接，目录未将其强挂到当前消费者。Worker→Paddle/OSS两条候选边留在备注，未画成确证关系。
- 开发配置入口`https://algoragdev.cn`返回HTML，归属与业务健康未知。ES节点表示共享实例，DATGS知识v2使用`ai4ss-knowledge-v2-<knowledge_base_id>`索引族。
- Langfuse2222健康接口已核实，Agent API配置了可选追踪，实际trace接收未验证；静态模型目录中的Codex兼容网关登记为条件依赖，实际模型选择及网关连通性待核实。
- 开发机RAG工作副本尚未确认运行，部署明确标为“本机配置（运行待核实）”，其边表示配置引用。

11份归档涵盖连接摘录、前端参数、Celery队列与容量、RAG运行配置和消费者观测，正文整份加密。私有清单在开发机`~/.local/share/fayu-service-hub/`：原`asset-inventory-20261110-datgs.json`含DSN；补充`dependency-inventory-20261110-datgs-134811.json`和`asset-inventory-20261110-rag-runtime.json`保存来源、关系与未知项。均0600，按需读取，不进入日志或Git。

## 已部署旧版实现与权限

项目、服务、主机、部署复用同一模型，托管部署可不指定主机。配置正文整份Fernet加密，revision条件更新处理并发；归档后由管理员自行决定应用方式。依赖允许循环和跨环境关系。

依赖页复用React Flow，以圆形图标和有向边展示网络。默认展示主要应用项目及环境，并递归保留依赖资源；支持全图、平移缩放、全屏、点击或键盘选择、上下游突出、链路隔离和部署详情。标签避让，初始视图适配完整链路；共享资源用实线，两个非共享环境之间用琥珀虚线。没有新增后端表或布局依赖。

2026-11-10～11日，本人反馈已上线的网络图仍然很乱、没有层次感，先询问树状结构是否更好；Jarvis提出分层依赖图示意后，本人进一步要求从产品经理和管理者角度思考，明确“展示一个好的布局就是最好的展示语言”，认为现有展示有种注释的感觉。当前待解决的重点是整个工作台的信息层次、管理路径和直接可用的版面。

Jarvis曾据此制作“公司总览→系统工作区→服务详情”的对话内原型，区分系统与共享基础设施，支持查看配置、运行和依赖；该原型尚未部署。本人随后继续反馈不满意，要求先想清楚进入页面希望看到什么、prod/test/dev如何区分、各环境配置如何管理，并调研同类产品，记录每个产品的UI形式及功能。

2026-11-11，本人进一步确认：**DATGS有多个独立前端，每个环境内共用一套后端。** 客户前端、部署环境和运行版本分别管理；[已有客户配置调查](/semantic/entities/projects/datgs/2026-10-26-customer-configuration/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md)提供20份源码配置的核查线索，实际在用客户端入口和后端绑定仍需逐个补齐。

Jarvis完成[多环境、客户前端与配置管理调研](/semantic/entities/projects/fayu/service-hub/fayu-service-hub-product-ui/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md)，记录Railway、Coolify、Port、Infisical的官方界面与功能，查看7张官方图片并注明版本和证据边界。建议公司首页采用“系统×prod/test/dev”矩阵；进入DATGS某个环境后，以客户前端列表和一份共享后端为主体，再展开任务、资源及局部依赖。配置绑定部署，区分客户构建参数与运行参数，以保存、发布、应用、实际采用版本表达生效过程；工作台请求状态与受控摘要，配置原文通过受控导入或发布路径管理。本人看过多环境原型后同意实施，并要求同时盘点实际设备和服务。

产品层次参考[Backstage系统模型](https://backstage.io/docs/features/software-catalog/system-model/)与[渐进披露](https://www.nngroup.com/articles/progressive-disclosure/)。依赖展开时可继续采用分层布局；[ELK Layered](https://eclipse.dev/elk/reference/algorithms/org-eclipse-elk-layered.html)支持按层排列、减少交叉和正交走线，[React Flow布局说明](https://reactflow.dev/learn/layouting/layouting)列出Dagre、ELK等现成方案。实际实现复用目录和依赖模型；环境内用三列显示上游、焦点部署和下游，以虚线标识跨环境边，全量图保留在目录入口。

RuntimeProbe通过依赖注入提供HTTP、DATGS、Redis、PostgreSQL、SQLite只读采集，分开报告采集结果及来源健康，缺失指标保留null。最多32目标、4并发、单项3秒、整批6秒，页面可见时15秒轮询；当前服务详情按所选部署采集。Taskiq生成格式2的JSON清单，排除配置正文、密文、采集地址及凭据引用。

viewer读目录、配置元数据、依赖和状态；operator另可维护资产/依赖及导出；admin另可读取配置正文、管理探测设置、账号和审计。请求验证当前账号及会话版本，改密码、角色或禁用后撤销旧会话。开发机管理员和应用运行用户属于受信任边界；现有实现提供内部运维资料的基础访问控制，具体公司、客户或行业保密制度尚未提供。

## 2026-11-11 多环境工作台

首页以系统 × prod / test / dev 展示部署覆盖，点进环境查看客户前端、共享后端、任务和资源。配置随部署切换，沿用加密归档、管理员读写权限和版本比较。归档保存在工作台，配置发布仍走各服务的部署流程；实际生效版本待服务侧回报。运行页使用现有只读采集，未接探针的部署展示登记状态。设备页显示主机及所属部署，另列无主机的托管资源。

前端和实机盘点数据在隔离实例通过浏览器验收，覆盖登录、DATGS 四个生产前端、环境切换、配置隔离、局部依赖、运行页、设备展开、变更记录、移动布局和登出。后端回归 47 项通过、2 项跳过。生产先备份 SQLite，经既有鉴权 API 登记资产，再原子替换前端入口；API 和 Taskiq Worker 未重启，原有 11 份配置归档未修改。备份与盘点导入清单位于开发机固定目录 `var/backups/20261111-092616-environment-workspace/`，前端回退产物位于 `var/frontend-releases/20261111-092616-environment-workspace/`。

## 2026-11-11 应用与运行组件分层

本人看到配置页的部署下拉框后，询问 API、Celery Worker、Beat、Flower 是否属于同一个服务，并在解释后明确要求修改。DATGS 的 API、Worker、Beat 使用同一套后端代码，以独立进程运行；工作台将它们归入一个“共享后端”入口，客户前端和 Flower 运维工具分别展示。配置页默认显示公共配置，Worker/Beat 的现有档案折叠在组件专属配置中，旧的组件直达链接继续定位到对应档案。公共配置仍保存在主后端部署上，实际发布沿用服务的部署流程。

运行页按组件分别展示登记状态和现有采集结果。环境内直接依赖的资源折叠在资源导航中，间接依赖保留在依赖图。目录模型、实际进程和已有加密配置未迁移。首页将业务系统、设备、运行组件及依赖资源分开统计，统计口径见[设备与服务盘点](/semantic/entities/projects/fayu-service-hub-inventory.md)。

本轮前端构建、格式检查、Ruff 及差异检查通过，后端 47 项测试通过、2 项跳过。隔离真实 API、Redis、Taskiq Worker 的浏览器验收覆盖分组、组件折叠、旧链接、公共和组件档案、环境切换、Flower、共享资源、空环境、5 个视口、任务导出及登出，JavaScript 异常为零。上线后验证公网 TLS、入口与资源、登录和目录，11 份配置保持原样；API、Worker 未重启。回退产物和数据库备份分别位于开发机固定目录的 `var/frontend-releases/20261111-095213-component-hierarchy/` 与 `var/backups/20261111-095213-component-hierarchy/`。

## 2026-11-11 当前界面的理解成本

本人反馈工作台给人的感觉是“乱”“不知道什么是重点”，且很多条目“根本看不懂这个是啥”，截图以 RAG API、云端 dev、HTTPS 网关和本机待核实配置的并列列表为例。这是应用与运行组件分层上线后的继续反馈，不能根据本人此前同意实施就推定本人已满意现行版面。

本轮只读核对现行代码与目录：RAG 网关和 API 同被归为后端条目；仅有配置的记录也参与同级展示。首页“需关注”同时包含停止维护、状态未知和未登记前端，界面未区分运行问题与资料完整度。Jarvis建议按用户能理解的服务用途组织入口，将网关放在服务的访问入口与组件内，将尚未核实归属的地址和本机配置放在待核实资料中；常用信息优先显示服务用途、使用方、访问地址、部署位置及有证据的运行状态。已制作可切换概览、配置和调用关系的对话内示意，技术组件和待核实资料默认折叠。该建议为本轮讨论方向，尚未修改或部署工作台。

本人随后明确三项改版要求：

- 部署位置增加地址。
- 将左侧原“系统”分组改为前端、后端分组；保留其余现有导航。
- 生产、测试、开发作为 tag，不作为分类。

这些要求更新了此前按系统和环境组织应用入口的方向。上一份对话内示意仅保留前端应用、后端服务两个入口，扩大了导航删改范围。本人随后明确纠正：“我本来只是想把系统这个分组改成前后端的”，并要求重新分析左侧还需要哪些入口。该份示意不能作为完整左侧导航的已确认方案。

本轮建议恢复总览，以及管理区内的基础设施、变更记录和折叠的管理资产，仅将原系统分组替换为前端、后端两组；两组下按应用列入口，从具体应用进入配置、运行和局部依赖页面。环境继续以标签识别并筛选部署，系统归属放在条目内容中。部署位置展示真实主机名、地址和服务端口，访问入口另列；主机未确认的保留待核实，不从访问域名推定部署位置。环境标签不改变配置与具体部署的绑定。这些要求已纳入 PR #10 并部署到正式页面。

## 2026-11-11 数据来源要求与目录清空

2026-11-11，本人进一步要求：**准备插入数据，每插一条都先询问是否插入。** 后续按依赖顺序展示每条记录的完整具体值、来源与配套来源写入，收到针对该条的确认后才写入并核对；上一条的同意不延伸到下一条，不批量恢复旧盘点，也不自动触发观测入库。准备时核对正式库仍为旧版空目录，随后本人授权合并部署。

新版上线后，本人将首条人工信源的 `location` 指定为开发机 IP `182.92.185.42`，并确认“插入”。2026-11-11 20:34，通过正式 API 写入 `sources` **ID 1**：`name=本对话人工确认`、`method=manual`、`location=182.92.185.42`、`request_json={}`；读回与目录计数核对一致，当时其余 11 张业务表仍为空。

本人进一步询问云厂商及地域，20:54 已通过 SSH 在开发机内部调用 ECS 元数据接口实查，结果保存在[设备记录](/semantic/entities/infrastructure/devices-and-access.md#ssh-服务器)。本人确认接口信源后，21:02 通过正式 API 写入 `sources` **ID 2**：`name=法雨开发机 ECS 元数据`、`method=api`、`location=http://100.100.100.200/latest/meta-data/`、`request_json={"method":"GET","kind":"http"}`；读回一致，当时其余 11 张业务表仍为空。

2026-11-12，本人确认开发机设备及字段来源后，14:05 通过正式 API 写入 `hosts` **ID 1「法雨开发机」**，具体设备信息见上述设备记录。名称与管理地址使用人工信源 ID 1，云厂商与地域使用接口信源 ID 2，保留 11 月 11 日元数据查询时间。4 个业务字段及 4 条来源记录均读回核对通过。

14:14，本人确认项目全部具体值（含负责人汤少坤）后，写入 `projects` **ID 1「Fayu Service Hub」**，`key=fayu-service-hub`；4 个业务字段均使用人工信源 ID 1，字段与来源读回一致。目录当前有 2 条信源、1 台设备、1 个项目、8 条字段来源，其余业务表为空。下一条候选为关联到该项目的 `fayu-service-hub` 代码仓库；正式仓库地址及远端默认分支 `main` 已只读核对，尚待单独确认写入。

本人要求每项信息能看出来源是人工录入还是 API 获取，明确不要由 Jarvis 自行填入资料，授权清空数据库，并要求先列出建议加入的信息。后续不自行恢复旧清单或补录推断值。此前资产是 Jarvis 根据进程、配置和盘点结果整理后，经工作台 API 脚本导入；这类内容应标为“人工导入”。运行指标的采集方式另行记录。

2026-11-11 11:06:39（Asia/Shanghai），Jarvis 在开发机固定目录对 SQLite 完成备份，再以事务清理目录、配置和历史导出。清除 **6 个项目、8 台主机、49 项服务、71 条部署、106 条依赖、11 份配置归档、4 个已完成导出任务**；保留表结构、1 个账号和原有 479 条审计，另写入 `catalog.reset` 维护审计。未对实际服务、业务数据库和主机执行清理。

- 原数据库：`/home/tsk/projects/company-dashboard/var/dashboard.db`。
- 备份：`/home/tsk/projects/company-dashboard/var/backups/20261111-110639-catalog-reset/dashboard.db`。
- 报告：同目录 `reset-report.json`，含清理前后计数及验证结果；备份目录和文件分别为 0700、0600。
- 校验：备份完整性通过、计数与清理前一致，清理后外键检查通过；正式 HTTPS 首页 200、登录 200、目录 API 200 且所有资产列表为空、退出 204。

本轮没有修改应用代码、表结构或部署前端。现有目录表尚无完整的字段来源；以下是待讨论的信息清单及来源展示建议，尚未实现或填充。

建议每项信息显示**获取方式、具体来源、录入或采集时间、录入人或采集任务、最近采集结果**。API 来源需定位接口和返回字段；人工资料需保留录入人、时间及可用依据。一个服务内的字段可以来自不同来源。Redis、数据库当前通过只读协议采集，标明真实方式；配置修订和审计由系统自动记录。

**实际值清单交付**

本人两次纠正清单粒度，并举例明确：设备记录需要列出准备写入的真实设备名和 IP。此前字段说明未满足要求。本轮要求把准备展示的实际值全部列出，以 `.xlsx` 交付，每张数据表一个 Sheet；原有禁止自行补录的要求继续适用。

Jarvis只读提取清空前备份，生成实际值清单。初版为 6 张业务表的 251 条备份记录；将原项目 ID 3 改为 `ragservice`、新增 `paddleocr` 候选项目 ID 7 后为 252 条。新增项目明确标注原库无独立记录，原库创建和更新时间留空。

已同步更正 7 项服务、10 条部署、22 条依赖的项目展示及 5 份配置归属，依赖端点与关系保持原样。外键同时展开关联名称，保留实际名称、地址、端口、环境、原登记状态、备注、记录时间、来源方式及原表 ID，并提供核对结果和修改说明列。原始数据追溯到清空前的人工盘点导入，项目边界纠正标明本人来源；实时采集配置与历史登记值分别注明。空值未补填，配置正文和密文未导出，本次未恢复或写入工作台数据库。

已核对导出文件的记录数、全部设备名称及地址、关联外键、筛选、冻结窗格和核对下拉选项，完成全部 Sheet 的视觉检查，汇总公式无错误。

**项目、仓库与依赖模型（本轮清单）**

2026-11-11，本人继续质疑表设计，要求调查其他系统。[数据模型对照调研](/semantic/entities/projects/fayu/service-hub/fayu-service-hub-data-model/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md)已核对 Backstage、NetBox、GitLab 的公开模型源码和 iTop 的同步文档，并回查现行 `main b4488ac`。Jarvis建议先明确组件、资源、实例的含义，修正 `shared` 与环境混用、资源强制归项目、依赖缺少类型和来源无法逐字段追溯的问题，再确定物理拆表。以下保留的是已交付清单的候选组织方式，尚未定为最终表设计；新调研建议也未实施。

本人继续询问：代码仓库是否应归项目、共享基础设施是否应作为项目，以及完整 DATGS 中 Web、API、Docker、Celery 等条目的组成和依赖如何表达。

Jarvis只读核对现行代码：`ServiceInput.project_id` 已支持一个项目包含多项服务；仓库 URL 当前在服务上；资源类型服务也被强制关联项目，旧盘点因此建了“共享基础设施”占位项目。依赖表以两个部署 ID 表达有向关系，目前仅另有备注。

Jarvis建议项目管理仓库列表，服务关联具体仓库及必要的代码目录，允许 API、Worker、Beat 共用后端仓库。共享 Redis、数据库、OSS 等归基础设施资源，可被多个项目使用；“共享基础设施”仅作为导航分类。资源登记可复用现有结构，解除资源必须归业务项目的约束，无需仅为分类新增一套表。DATGS 包含前端、API、Celery Worker、Beat 及 Flower 等服务；Docker 记录在部署的运行方式、镜像和容器信息中。

服务归属继续由项目关联表达；运行依赖落在具体部署，向服务及项目页面汇总，避免重复手填。Celery 业务依赖注明异步任务经 Redis 队列到 Worker，并分别展示 API/Beat 投递、Worker 消费等关系；实际队列和消费方需凭配置或采集证据登记。关系类型应明确 HTTP、异步任务、队列或数据库等用途。[Backstage 模型](https://backstage.io/docs/features/software-catalog/system-model/)及[关系定义](https://backstage.io/docs/features/software-catalog/well-known-relations/)提供包含与依赖分别表达的参考。以上调整已用于本人随后要求的整理版 Excel；工作台表结构和数据库未修改。

此前实际值清单为[法雨服务工作台整理后数据](/home/Shaokun.Tang/.codex/visualizations/2026/11/11/01a1c861-f30a-7cc2-9708-c15354271628/outputs/01a1c861-f30a-7cc2-9708-c15354271628/法雨服务工作台-整理后数据.xlsx)，**7 张候选数据表各一 Sheet，另有说明页，共 253 条**：项目 6、项目仓库 2、服务与资源 49、设备 8、部署 71、依赖 106、配置元数据 11。移除“共享基础设施”项目 ID 4，将其原属 14 项资源或共享服务的项目关联留空，使用登记类别和归属范围区分；49 项中有 15 项基础设施资源，其余项目内资源保留原归属。

仓库表只归并原清单已有的 Fayu Service Hub 和 DATGS 后端两个 URL，仓库 ID 1、2 均标为候选。服务关联仓库，DATGS Worker、Beat 按已确认的共用后端代码关系关联 `datgs-backend`；其他缺失地址留空。106 条依赖未增删端点，按原备注整理关系类型；其中 8 条 DATGS API/Beat 到 Worker 的关系注明 Redis DB31 中介，保留开发与测试可能跨环境消费的原证据，未编造具体 Celery 队列名。原备注、原时间、来源方式、核对结果及修改说明均保留。已核对保存后的关联、数据与原值、筛选和下拉选项，并检查全部 Sheet 的排版及汇总公式。

**重新设计与单条示例交付**

本人随后明确：“给我改好后的，别管之前有什么，你给出每个表的一条示例即可。”本轮采用全新业务表设计，不要求兼容旧表或沿用旧盘点数据。交付[新版表结构与单条示例](/home/Shaokun.Tang/.codex/visualizations/2026/11/11/01a1c861-f30a-7cc2-9708-c15354271628/outputs/01a1c861-f30a-7cc2-9708-c15354271628/法雨服务工作台-新版表结构与单条示例.xlsx)：12 张业务表各一 Sheet，另有设计说明，共 12 条相互关联的虚构记录。每条记录纵向按字段展示具体值、类型、必填条件和关联；共核对 83 个字段值。示例中的名称、地址、指标和人员均不作为真实资产资料。

12 张表为 `projects`、`repositories`、`services`、`hosts`、`instances`、`resources`、`endpoints`、`dependencies`、`configurations`、`sources`、`observations`、`field_origins`。示例串起 DATGS API 开发实例向 Redis DB0 的 `example.tasks` 队列投递任务，运行 API 的 `metrics.celery_active` 对应观测值 2。正式数据要求每个展示业务值均可追溯来源；本文件来源表只演示一条，其余来源记录省略，系统标识、记录时间和来源元数据不递归追溯。

独立设计复审通过：依赖唯一性明确包含发起实例，多个投递方可共用队列；删除本次无须引入的来源轮询间隔、启用开关和字段覆盖策略，保留来源与目标值同步写入的要求。已验证跨表引用、目标二选一、入口归属、配置队列名与资源一致、来源字段路径及导出后的全部示例值，并检查全部 Sheet 排版。该阶段仅交付设计与示例；本人随后授权开始修改，进展见上方新版目录实现。

**此前字段层面的建议**

以下保留此前只读核对代码后形成的字段与接口建议，供后续讨论参考，未获本人确认，也未写入工作台。

候选前端包括 DATGS 主站及数智皮书研创、ZYSZPS、ISRP 客户前端，DARPA 常规及演示前端、南网研究写作、工作台自身。候选后端包括 DATGS 共享后端、DARPA 后端、南网研究写作后端、RAG、OCR 和工作台后端。API、Worker、Beat 作为应用内组件，网关放在访问链路内，实际在用条目仍需确认；详见[历史盘点](/semantic/entities/projects/fayu-service-hub-inventory.md)。

**应用与部署登记字段**

| 具体字段 | 建议来源及边界 |
| --- | --- |
| 显示名称、用途说明、所属系统、前后端类型、使用方或客户、负责人 | 人工录入；名称与用途由本人确认 |
| 环境标签、访问 URL、部署主机名、主机地址、监听端口 | 人工登记；部署平台自动同步待接入，访问地址与主机地址分开 |
| 代码仓库、部署目录、启动方式、systemd unit 或容器名 | 人工登记；自动检查主机进程、容器的采集器尚未实现 |
| 前端绑定的后端地址、代理前缀和是否改写路径 | 人工导入部署配置并确认；自动提取或应用报告待接入 |
| 前端客户标识、构建配置、启用功能 | 人工导入对应客户配置；自动解析展示待实现 |
| 后端包含的 API、Worker、Beat，及运维入口 | 人工确认组件关系；当前不从静态登记推断进程存活 |
| 使用的数据库与库名、Redis 实例与逻辑库、队列、RAG 和 OCR 等上游 | 人工导入配置并确认；自动报告依赖待接入 |
| 实际运行提交号或镜像版本、启动时间、最近部署时间 | 服务或部署平台 API 待接入；已存在的手填版本需标明人工来源 |
| 配置原始来源、归档版本、更新时间、适用部署与组件 | 人工导入与系统归档记录；原始来源需补充追溯信息 |
| 实际生效配置版本、是否与归档一致 | 服务侧报告待接入；保存版本与运行版本分别展示 |

**DATGS 任务指标**

已有接口为 `GET /internal/ops/status`；清空前仅开发后端登记 `http://127.0.0.1:5006/internal/ops/status`，生产、测试未登记该探针。下表为源接口返回字段，工作台包装后位于 `details` 内。目录已清空，需在后续确认并重新登记采集目标。

| 展示信息 | 源接口字段 | 指标来源与含义 |
| --- | --- | --- |
| Agent 待执行记录数 | `metrics.agent_db_pending` | API 汇总数据库生命周期记录 |
| Agent 运行中记录数 | `metrics.agent_db_running` | API 汇总数据库生命周期记录，包含可恢复及子任务记录 |
| 自动撰写排队数 | `metrics.autowrite_db_queued` | API 汇总数据库状态 |
| 自动撰写写作中数 | `metrics.autowrite_db_writing` | API 汇总数据库状态 |
| 各 Celery 队列等待数 | `metrics.celery_broker_waiting[队列名]` | API 从 broker 采样，按队列展开 |
| Celery 正在执行数 | `metrics.celery_active` | 实际响应 Worker 的 active 结果 |
| Celery 已领取待执行数 | `metrics.celery_reserved` | 实际响应 Worker 的 reserved 结果 |
| Celery 已预约任务数 | `metrics.celery_scheduled` | 实际响应 Worker 的 scheduled 结果 |
| 本次响应 Worker 数 | `metrics.workers_responded` | 统计接口实际收到的响应，保留节点名单 |
| 响应 Worker 的并发容量 | `metrics.worker_slots` | API 汇总实际响应节点报告的容量 |

来源组件状态、采样时间和响应节点来自 `components.*.status/source_at/responders/coverage`；页面不将数据库生命周期数当作即时执行数，也不把未响应节点计为已离线。当前 `reported_health` 为 `unknown`。

**HTTP 与基础资源指标**

| 展示信息 | 已有具体来源 |
| --- | --- |
| 探测地址响应码、探测请求耗时 | HTTP `GET` 的状态码与工作台计时；源地址由人工登记，已有健康入口包括 Hub `/health`、OCR `/health`、Langfuse `/api/public/health` |
| Redis 可连接 | 只读连接的 `PING` 结果；成功采集后显示连接结果 |
| Redis 版本、连接客户端数、已用内存、每秒操作数 | `INFO` 的 `redis_version`、`connected_clients`、`used_memory`、`instantaneous_ops_per_sec`；范围为实例 |
| PostgreSQL 版本、当前库名、该库连接数 | 只读 SQL：`version()`、`current_database()`、`pg_stat_database.numbackends`；范围为连接所选数据库 |
| SQLite 页数、数据库页占用字节数 | 只读 `PRAGMA page_count/page_size`；字节数为两者乘积，不含 WAL 等附属文件 |

**仍需新增来源的具体信息**

- 主机：CPU 使用率、内存已用与总量、磁盘已用与总量、负载与开机时间；主机监控采集器尚未实现。
- RAG：知识库与审验各队列积压、执行中任务、Worker 最近心跳和最近任务错误；当前无已接入的统一运行 API，旧 Redis 盘点不等于持续采集。
- OCR：识别队列长度、执行中请求、最近错误；当前 HTTP 探测仅使用响应码与耗时，尚无这些业务指标的采集实现。
- DARPA、南网及其他后端：若需要与 DATGS 相同的任务指标，须核对各自接口后接入，不能沿用 DATGS 的值或默认状态。

每个字段的来源详情建议展示：来源方式、源系统及环境、接口或录入入口、返回字段或配置键、录入人或采集任务、源采样时间、工作台获取时间、最近采集结果。来源信息随实际取值过程生成。手填数据可编辑，自动采集值通过更正源端更新；是否允许覆盖另行明确。

## DATGS接入

原[PR #1033](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/1033)的目标分支被Jarvis误设为main，尚未合并时发现并关闭；Codeup公开更新API未能切换目标，故建立替代[PR #1034](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/1034)，目标 **develop**。普通merge同步最新develop `7f4b1b83`，完整差异仍为观察接口的16个文件；经过既有规则允许的当前身份评审，已快进合入develop **fab5db84**。

开发机共享后端 `/home/tsk/projects/datgs/datgs-backend` 在本会话初次接入时更新到该develop提交，完整启动5006 API、10类Celery Worker及Beat、Flower。重启前核对相关活跃任务仅使用独立工作树，主运行目录clean，部署门禁HTTP200/true；遵循 `.dev/ai4ss-integration.lock` 串行优雅停止、切版本及启动。部署门禁按既有可恢复任务政策判断，不能据此推断环境内没有任何持久运行记录。

专用 `OPS_OBSERVER_TOKEN` 启用 `/internal/ops/status`，工作台通过Git外 `datgs-dev` 凭据别名采集，匿名访问401、响应no-store。接口分开统计Agent持久生命周期、Celery队列与实际响应Worker，范围为 `datgs_environment`，reported_health保持unknown；超时和未响应分量保留null。数据库pending/running包含测试账号、子任务及可恢复批次，不直接代表当前进程执行数。真实环境首次采样出现scheduled inspect超时，其余成功来源仍正常展示。

源端授权及实际响应已验证，工作台正式HTTPS页面已成功采集DATGS并通过DTO与浏览器验收，零JavaScript异常。

## 验证与历史

已部署旧版后端47项pytest通过，另有2项需显式资源的用例跳过；新增回归验证 dev/test 共用一个托管数据库，以及目录和导出保留 shared 环境。运行采集独立15项测试包含真实临时Redis、PostgreSQL、SQLite，全部通过。Ruff、前端构建及格式检查通过。独立审阅发现并修复session公开投影带出密码哈希、operator并发覆盖管理员探测设置，两处有回归并通过复审。真实浏览器11项联调通过，包含配置原文与409草稿、依赖图、运行采集、账号、公有字段白名单、敏感读取审计、390px布局与登出。

DATGS此前13项首次验证、5项最后修复回归及同步main后6项配置/装配回归通过；改为develop目标后，本轮12项配置、权限与装配测试，以及同步最新develop后的3项端点/装配消费者测试通过。独立定点复审通过。已有一项Agent路由清单测试遗漏现存retry端点，曾在基线归档复现，记录于PR，未纳入本次修复。

此前部署验证了真实HTTPS登录、安全Cookie、API/SQLite/Redis采集、配置加密读写与清理、Taskiq导出及DATGS正式页面采集。早期重命名与首轮资产补录后，API、SQLite、项目Redis、DATGS、云PostgreSQL、云Redis、Paddle共7个采集均成功；5份摘录加密存取正常，真实Taskiq导出含16条部署且排除敏感字段。桌面截图保存在本会话可视化目录，测试正文和临时凭据未进入Git。

首版CRUD/Taskiq导出 `100ffbb` 曾合入本地main `820737f`；资源设计 `47acd1c` 合入main `cb39d81`。旧预览与独立8130均已停止，由固定目录systemd服务和开发机HTTPS网关接替。

Taskiq固定0.13.0、taskiq-redis固定1.2.4。该版空闲读取不会触发pending回收，自动恢复没有完成时限保证；页面对超过1分钟的任务停止自动轮询，可手动刷新或新建导出，旧任务继续保留。[上游PR #142](https://github.com/taskiq-python/taskiq-redis/pull/142)。

2026-11-10完整链路发布后，正式公网Chrome验收35节点/69条边、默认范围、标签避让、全图与筛选、Enter/空格/Escape、方向键、详情跳转和390px布局全部通过，零JavaScript异常。8个已接入采集均成功（加上Langfuse），实际Taskiq导出成功，含35部署/69依赖及11份配置元数据，敏感字段排除。前端构建、Prettier和差异检查通过，后端代码保持PR #4已验证版本。
