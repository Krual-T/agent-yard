---
type: Note
title: DATGS RAG 部署与 MinerU 解析链路
description: 恢复 DATGS 线上与测试共用的 RAG Server、AutoDL Worker 登录入口，以及知识库、聊天附件、审验三条解析链路
tags: [datgs, rag, mineru, deployment]
status: stable
generated:
  by: lifekernel-continuity/1
  at: 2026-10-04T12:48:01+08:00
sources:
  - id: rag-document-ranking-20261014
    resource: ../../journal/investigations/2026/10/14/darpa/2026-10-14-rag-kb-document-ranking.md
    author: system:jarvis
  - id: rag-kb-ranking-20261014
    resource: ../../journal/investigations/2026/10/14/darpa/2026-10-14-rag-kb-memory-ranking.md
    author: system:jarvis
  - id: rag-count-reconciliation-20261014
    resource: ../../journal/investigations/2026/10/14/darpa/2026-10-14-datgs-rag-count-reconciliation.md
    author: system:jarvis
  - id: owner-investigation-request
    resource: conversation://lifekernel/2026-10-04-datgs-rag-mineru
    author: human:tang-shaokun
  - id: server-address-message
    resource: https://applink.feishu.cn/client/chat/open?openChatId=oc_026bd1bb129658d27e4eb811b12132a8&position=2855
    author: human:pan-xiaoquan
  - id: worker-address-message
    resource: https://applink.feishu.cn/client/chat/open?openChatId=oc_e87987c66ffb4464369f1495192d254a&position=3901
    author: human:deng-caifang
  - id: deployment-inspection
    resource: command://ssh/datgs-rag/2026-10-04-readonly-inspection
    author: system:remote
  - id: topology-reinspection-20261012
    resource: command://ssh/datgs-rag/2026-10-12-readonly-topology
    author: system:remote
---

# DATGS RAG 部署与 MinerU 解析链路

## 2026-10-14 DATGS 与 ES 数据量对账

15:26 按本人要求补充非向量口径的原件体积及页数排名：883 个未删除知识库中 785 个有文档、98 个为空；未删除文档且父库未删除仍为 17,638 份，登记原件大小合计 43.372 GB，平均 2.459 MB/份。该体积不含 ES 向量，不等同于 RAM、ES 纯正文磁盘或去重后的对象存储用量。14,422 份 PDF 中，3,892 份有正整数总页数记录，共 137,335 页；其余未知，不作为零页。排名及页数覆盖见[全部知识库文档排名](../../journal/investigations/2026/10/14/darpa/2026-10-14-rag-kb-document-ranking.md)。

同日 15:17 按本人要求补充[知识库文档数与内存排名](../../journal/investigations/2026/10/14/darpa/2026-10-14-rag-kb-memory-ranking.md)：覆盖 882 个未删除库及 1 个已删除残留库，提供文档数排名、现存向量数、图谱子集、主分片向量内存估算和每份未删除登记文档的整库摊销值。现存向量估算约 2.932 GB，ES 含待合并旧删除项的估算约 3.052 GB；不当作账单用量。平均值含图谱和业务删除残留，不等于每份文档的实测内存。

按本人要求只读对账，`algorag-22m` 当前 2,683,228 条有效向量可精确拆为：未删除文档及未删除知识库的非图谱向量 2,478,582，图谱向量 181,138，已删除对象残留 23,508。RAG 元数据中未删除文档且父知识库未删除的登记有 17,638 份；全部 770 个有 ES 记录的 RAG 知识库 ID 均能在元数据找到。生产 DATGS 当前有效同步用户的创建／成员关系可关联 96.88% 向量，此为跨账户关系覆盖，不等于某一用户的页面可见数量。生产／测试根配置仍指向同一 RAG API，未重查进程内配置或重新登录 RAG Server。

16,759 个有非图谱 ES 记录的有效文档中，14,691 个文档计数精确一致，2,068 个不一致，不能把知识库累计 chunk_num 当作当前向量条数。单份大型 CSV 的 127,920 条分段与元数据一致；资本论现有 200 条样本字符中位数仍为 27，证明短分段问题仍存在于存量数据，不能据此宣称最新解析代码仍有旧缺陷。没有清理或重建。完整表格、抽样边界及对账口径见[数据量对账](../../journal/investigations/2026/10/14/darpa/2026-10-14-datgs-rag-count-reconciliation.md)。

## 2026-10-12 线上拓扑复查：知识库已迁移至 PaddleOCR

本节为 2026-10-12 只读核验的更新快照，覆盖下文 10-04 关于知识库使用 MinerU 的旧结论。此次只检查生产 DATGS，不据此重申测试 DATGS 当天的状态；未改线上配置、重启或提交解析任务。

- 生产 DATGS 为 `112.126.84.162:/root/datgs-backend`，HEAD `f4f67961`。根 `.env:95` 及 API 主进程 `1169660` 的环境均直接确认 `ALGORAG_BASE_URL=https://api.algoragdev.cn/`；API 于 10-08 启动。本次未读取进程内存中的 Settings。
- `api.algoragdev.cn` DNS 指向 `60.205.255.95`，Nginx 配置第 88 行转发到该机 `6006`。RAG Server 和 Worker 的 `/root/ragservice` 均为 `37b751c`，对应合并 #347；核心提交 `81ab13e` 为“将知识库解析从 MinerU 迁移至 PaddleOCR”。Server API 于当天 11:02 启动，Worker 的 5 个 `rag/svr/task_executor.py` 于 14:36 启动。
- 知识库链路为：DATGS → RAG API → Redis 任务队列 → AutoDL Worker 上的 5 个 `task_executor` → 按文件与解析策略使用本地解析或 PaddleOCR 服务。消费者是通用知识库执行器，不是一个 MinerU 执行器加一个 Paddle 执行器。
- 当前 `api/utils/parser_config.py:7` 会把历史 `layout_recognize=MinerU/DeepDOC` 归一为 `PaddleOCR`；`api/apps/sdk/kb_manager.py:115` 新知识库默认同样为 PaddleOCR。`rag/app/naive.py` 和 `presentation.py` 已接入 PaddleOCR，Office 等文件保留本地解析，不是每份文件都请求 OCR。
- 审验链路仍使用兼容名称 `/api/v1/parser/mineru/tasks`，经独立 Redis 队列 `raw_paddle_review_local`，由 `raw_review_worker` 消费。Server 上 4 个、AutoDL Worker 上 4 个，已读取这 8 个进程的环境并确认均为 `RAW_REVIEW_PARSER=paddle`。同日用户提醒后进一步用 Redis `XINFO CONSUMERS` 核查，发现另有 Fayu 开发机上的 4 个消费者，故先前“审验只有 8 个消费者”的结论不完整；当前确认合计 12 个，属于同一消费者组 `raw_paddle_review_local_workers`，分布在 3 台主机。知识库执行器的 `RAW_MINERU_CONSUMER_COUNT=0`，未内嵌消费这条审验队列。
- 新发现的审验机器为 `fayu-dev-tsk` → `182.92.185.42:22`，SSH 实测主机名 `iZ2ze51uio4oupbxi7ln58Z`。`dcf` 用户下 PID `64950/64953/64954/64956` 自 09-29 启动，命令为 `/home/dcf/projects/ragservice/.venv/bin/python -m rag.svr.raw_review_worker`。Redis 中对应 `review_iZ2ze51uio4oupbxi7ln58Z` 及后缀 `_1/_2/_3` 的消费者，复查时 idle 均小于 1 秒，证实当前仍轮询该队列，不能归为历史注册残留。`tsk` 无权直接读取这些进程环境，`sudo -n -u dcf` 要求密码，因此尚未确认这 4 个进程实际配置的 OCR 下游地址。
- 已读取环境的知识库与审验消费者均配置 Paddle 服务地址 `https://uu211235-825d-f8670bee.nmb2.seetacloud.com:8443`。已登录其独立 AutoDL 主机 `fayu-paddle-ocr-autodl`，确认主机 `autodl-container-9bdc48825d-f8670bee` 正在运行 6008 网关、6010 HPS 网关、PaddleOCR-VL 推理与 Triton 服务。加上新发现的 Fayu 开发机，目前确认这条业务链涉及 DATGS、RAG Server、AutoDL RAG Worker、Fayu 开发机、PaddleOCR 服务五个部署节点；Redis 是额外的云托管服务，不把队列本身当成另一台 Worker。
- 对 `TASKEXE` 集合的只读检查当前只见 `task_executor_0` 至 `_4`，最近心跳均在半分钟内。此注册名不包含主机名，不能据此证明绝无其他同名实例；当前已登录机器的进程证据确认这 5 个进程位于 AutoDL Worker。
- Worker 当天 `logs/ragflow_2026-10-12.log` 中，当前进程 `269540` 在 14:44 记录 PaddleOCR `succeeded` 与解析完成，证实新版本实际调用 Paddle。上午 09:49–09:50 的 MinerU 调用属于已退出的旧进程 `467377/467378`，不能作为下午部署仍使用 MinerU 的证据。
- 旧 Worker 上的本地 `mineru-api :6008` 仍在运行，部分进程仍保留 MinerU URL；当前知识库进程中的 `MINERU_APISERVER` 甚至指向另一远程地址。但进程或配置残留不能证明当前知识库仍走 MinerU，实际应以新代码路由及当前 PID 的日志判断。本次未追查该残留远程 MinerU 地址的主机。
- 同日继续核对 Worker 职责：`rag/svr/task_executor.py` 不只等待 OCR，还取文件、执行本地解析与分块（`build_chunks`）、调用 Embedding（约 1462 行）、写入检索索引（约 1495 行）、更新文档和任务状态，并处理重试、取消与按配置启用的 GraphRAG/RAPTOR。Paddle 的解析队列不能直接替代这些入库职责。
- `raw_review_worker` 的职责较轻，但 `rag/svr/paddle_review.py` 仍负责提交/轮询 Paddle 任务、恢复已有 OCR task ID、转换坐标和 chunks、裁剪并保存图片，随后 `raw_mineru_task.py` 持久化结果与完成状态。讨论中提出可把后台消费者合并部署到 RAG Server，以减少独立 AutoDL Worker 节点；这只是建议，尚未核验 Server 容量或执行迁移，也未获准停机。合并机器与删除后台任务职责是两项不同改动。

附带观察到新知识库日志里存在 PPTX 的 `soffice` 转换失败后保留原生文本，以及 CSV 编码导致解析失败；本次未展开故障定位或修复，不能将这些文件级问题推断为整条 Paddle 服务不可用。[核验来源](command://ssh/datgs-rag/2026-10-12-readonly-topology)

## 排查范围与时效

汤少坤要求找到 DATGS 线上、测试实际依赖的 RAG Server 和 Worker，核对当前源码及部署是否使用 MinerU，并通过飞书发给本人。用户随后要求先验证登录，缺地址时从飞书聊天找。2026-10-04 已只读完成配置、进程、源码与既有日志核对；未部署、改配置、重启或提交解析任务。以下均为当日快照，后续操作必须重查运行态。

## 登录与实际部署关系

2026-10-04 汤少坤明确要求记住 RAG Server 和 Worker 地址，已将这两个访问身份纳入[设备与访问](../../infrastructure/devices-and-access.md#ssh-服务器)；该页为长期地址的权威记录，下表保留本次部署核验快照。

| 对象 | SSH 入口 | 当日实测 |
| --- | --- | --- |
| DATGS 生产 | `datgs-backend-prod`，`root@112.126.84.162:22` | 公钥登录成功；代码 `/root/datgs-backend`，HEAD `3a067f8c` |
| DATGS 测试 | `datgs-backend-test`，`root@60.205.162.239:22` | 公钥登录成功；代码 `/root/datgs-backend`，HEAD `a6d4badd` |
| 两套 DATGS 使用的 RAG Server | `root@60.205.255.95:22` | 从飞书已有登录信息验证成功；主机 `iZ2zeisw0vj7lk7pp2cwf5Z`；代码 `/root/ragservice`，`develop@2c69898` |
| 对应 RAG Worker | `ssh -p 22482 root@connect.westx.seetacloud.com` | 从 2026-09-28 私聊已有登录信息验证成功；主机 `autodl-container-4c5e4083c6-ceb67e0d`；实际运行代码 `/root/ragservice`，`develop@2c69898` |
| 开发机 RAG 源码 | `fayu-dev-tsk:/home/tsk/projects/ragservice` | 同为 `2c69898`；当日工作区干净 |

新找到的两台机没有创建 SSH 别名或写入公钥；未保存密码。再次连接可从来源消息取已有认证信息，仅在进程内使用，不输出或保存原消息中的凭据。Worker 上另有 `/root/autodl-tmp/ragservice`，不是运行进程工作目录，且无 Git 元数据，不要混淆。

两套 DATGS 的 `ALGORAG_BASE_URL` 都是 `https://api.algoragdev.cn/`。测试 API 主子进程环境直接确认；生产 API 没有继承该字段，按 `server/asgi.py:5` → `load_settings()` → `server/application/settings.py:693,1300,1546` 读取根 `.env:95`。生产 `.env` 修改早于现存 API 启动，未直接读取进程内存中的 Settings。

域名 DNS 指向 `60.205.255.95`，该机 Nginx `/www/server/panel/vhost/nginx/api.algoragdev.cn.conf:88` 转发到本机 `6006`，实际为 `/root/ragservice` 的 Gunicorn API。RAG Server 与 AutoDL Worker 都加载 `service_conf_dev.yaml`，共用相同 Redis endpoint 的 DB 31、PostgreSQL 数据库 `fayurag-dev`。因此这两套 DATGS 当前并未使用两套独立 RAG 基础设施；是否有业务级数据隔离未在本次审计范围内，不能由共用基础设施直接推断数据串用。

历史消息把 `60.205.255.95` 标作 AlgoRAG 测试 Server、`60.205.162.239` 标作 AlgoRAG 正式 Server。后者当日仍有 `/root/ragservice`、6006 API，HEAD `99d1b8b`，同时承载 DATGS 测试后端。但本次两套 DATGS 的地址指向前者，不能把历史环境标签当成当前调用关系。历史旧 Worker 未逐台追查。

## MinerU 的实际使用范围

| 业务场景 | 当日部署行为 |
| --- | --- |
| AlgoRAG 知识库文件入库/重解析 | 仍使用 MinerU 分支；受文件类型、`layout_recognize` 与 PDF 路由策略控制，不是所有文件都必经 MinerU |
| DATGS 普通聊天附件 | 本地解析：PDF 为 PyMuPDF，DOCX 为 python-docx，表格为 openpyxl/xlrd，PPTX 为 python-pptx；未走 MinerU |
| DATGS 智能审验 | DATGS 仍调用名字带 `mineru` 的 raw 解析接口，但消费进程实际设置 `RAW_REVIEW_PARSER=paddle`，当前执行 PaddleOCR |

RAG Worker 有 5 个 `rag/svr/task_executor.py` 进程（索引 0–4），知识库解析使用 `MINERU_APISERVER=http://127.0.0.1:6008`、`MINERU_BACKEND=pipeline`。同机 `mineru-api` 进程由 `/root/autodl-tmp/mineru_install/.venv/bin/mineru-api` 启动，包版本 `3.1.14`，绑定 `127.0.0.1:6008`。只读 OpenAPI 请求返回 HTTP 200，并存在 `/file_parse`。

Worker `logs/ragflow_2026-10-04.log` 中有 7 条 `Using MinerU`、7 条 `/file_parse` 调用、7 条 MinerU `CHUNK:PARSE_END`；前一日日志有 113 条调用。该计数是日志事件/解析调用数量，不等同于独立文件数。10-04 的调用证据在日志第 66、101、109 行等位置；足以证明当前仍在调用而非仅保留依赖。

知识库调用链：DATGS `server/api.py:369,389` → `server/algoragservice/rag_sync_service.py:486,615` → RAG `/{kb_id}/upload_and_parse` / `/{kb_id}/parse` → Redis 任务 → `rag/svr/task_executor.py:815,845` → parser chunk → MinerU `/file_parse`。

RAG 部署与开发代码的关键位置（均相对 `/root/ragservice` 或开发机仓库）：

- `api/apps/sdk/kb_manager.py:110`：SDK 新建知识库未指定解析器时默认 MinerU。
- `rag/app/naive.py:695,728,808,1070`：图片、DOCX、PDF、XLSX 的 MinerU 分支。XLSX 可回退本地 Excel；TXT/CSV/XLS 等仍有本地解析路径。
- `rag/app/presentation.py:467`：PPTX 在 presentation parser 内可走 MinerU。
- `rag/app/naive.py:913`：PDF 可先走 fast_text/LiteParse，质量不足再回退 MinerU，不能把配置 MinerU 等同于每份 PDF 均调用它。
- `deepdoc/parser/mineru_parser.py:585`：实际 HTTP `/file_parse` 调用。

审验链路：DATGS `server/review/pdf_parser.py:144,153,200`、`server/algoragservice/rag_sync_service.py:197` → `/api/v1/parser/mineru/tasks`。PDF/TXT 主稿、DOCX 转 PDF 的版面定位及待解析 PDF 材料都可进入该接口。DOCX 本地正文仍保留，远程定位失败可降级；普通聊天 PDF 不走该链路。

RAG `api/apps/sdk/parser_manager.py:43` 提交独立 raw 任务；`rag/svr/raw_mineru_task.py:373` 根据 `RAW_REVIEW_PARSER` 分派。Server 和 AutoDL 上各有 4 个 `rag.svr.raw_review_worker`，均为 `paddle`，消费 `raw_paddle_review_local` / `raw_paddle_review_local_workers`。知识库 task_executor 的 `RAW_MINERU_CONSUMER_COUNT=0` 只关闭其内嵌 raw 消费，不关闭知识库 MinerU。Paddle 审验服务入口为 `https://uu211235-825d-f8670bee.nmb2.seetacloud.com:8443`，本次未进一步登录该下游主机。

普通聊天 PDF 的 `server/attachment_runtime/providers/pdf_local.py:23,38,51` 使用 `fitz` 及 `page.get_text("text")`；缺文字层只记录警告，未接 MinerU/Paddle OCR 回退。两套部署未发现独立原生知识库源码及注册入口，不应把开发规划当作已部署行为。

## 后续边界

2026-10-04 12:52（北京时间），完整报告已由 `work-report` 应用 bot 私发给汤少坤工作飞书，发送成功，消息 ID `om_x100b6329f67488a0b2ab69517bc1d6d`。未发送到项目群或其他人。

本轮仅排查、汇报，无待部署改动。若下一步调整 MinerU，应限定在知识库 parser/Worker；若调整审验，应检查 raw 队列、`RAW_REVIEW_PARSER` 与 Paddle 服务。两套 DATGS 共用 RAG，修改会有共同影响，应先确认目标环境与范围。

HEAD 只标识提交基线：RAG Server 有配置等本地改动，Worker 有 `docker/.env` 改动，DATGS 生产也有既存未提交修改，本轮均保留原状。
