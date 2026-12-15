---
type: Note
title: Fayu PaddleOCR 公网鉴权与 API Key 管理
description: 恢复 Fayu PaddleOCR 鉴权网关的已部署状态、管理入口、凭据位置和运维边界
tags: [fayu, paddleocr, security]
status: draft
generated:
  by: agent:jarvis
  at: 2026-11-16T15:36:00+08:00
sources:
  - id: endpoint-migration-20261116
    resource: command://ssh/fayu-paddle-ocr-autodl/2026-11-16-endpoint-migration
    author: agent:jarvis
    title: 新实例密钥登录、网关运行配置、开发机三个OCR URL替换及既有API Key鉴权验证
  - id: owner-requirement
    resource: conversation://lifekernel/2026-09-24-fayu-paddle-ocr-autodl
    author: human:tang-shaokun
  - id: remote-inspection
    resource: command://ssh/fayu-paddle-ocr-autodl/2026-09-24
    author: system:remote
  - id: ragservice-inspection
    resource: command://ssh/ragservice-and-fayu-dev-tsk/2026-09-28
    author: system:remote
---

# Fayu PaddleOCR 公网鉴权与 API Key 管理

2026-09-24，汤少坤授权直接实施并部署：保护 Fayu AutoDL 的 PaddleOCR 公网解析服务，提供账号密码登录的管理页，可创建有名称的 Key，并能在以后再次查看、复制。用户撤回浏览器 Base64/公钥加密要求，接受成熟密码与传输保护；明确不需要代配其他调用方，会自行把 Key 交给别人。无需再次询问现有调用方迁移许可。

## 当前入口与开发机配置（2026-11-16）

汤少坤提供新的 AutoDL SSH 地址和公网 URL，要求替换旧入口并核对开发机配置。SSH 身份与两端密钥路径由 [设备与访问](/semantic/entities/infrastructure/devices-and-access.md#ssh-服务器)维护，本机和开发机均已验证密钥登录。

- 当前 API：`https://uu211235-8547-d4eba495.nmb2.seetacloud.com:8443`；管理页为该地址的 `/admin/`。
- 新实例保留网关代码、数据库和既有 API Key。公网 `/health` 返回 200；开发机 RAG 与 DARPA 的既有 Key 分别访问未知任务状态接口，均返回鉴权后的 `task_not_found` 404，无 Key 返回 401。
- 当前实际网关 Supervisor 配置为 `/root/autodl-tmp/migration-20261111/production-gateway.conf`，其配置及运行进程的 `GATEWAY_ORIGIN` 均已是当前域名。HPS 配置为 `/root/autodl-tmp/paddleocr-gateway/hps/supervisord.conf`；核验时 gateway、ocr-worker、hps-gateway、Triton 与 vLLM 均为 RUNNING。

本次在 `fayu-dev-tsk` 的现有运行配置中，将下列三个值替换为当前 API 地址；逐项比对确认其他配置与 API Key 保持原值，真实凭据不进入 Git。

| 文件 | 更新的配置项 |
| --- | --- |
| `/home/tsk/projects/ragservice/docker/.env` | `PADDLEOCR_BASE_URL`、`PADDLE_REVIEW_BASE_URL` |
| `/home/tsk/projects/darpa_fullstack/darpa_backend/.env` | `KNOWLEDGE_PADDLEOCR_VL_ENDPOINT` |

本机 SSH 配置备份为 `~/.ssh/config.before-paddle-ocr-20261116-151645`；开发机 SSH、RAG 与 DARPA 配置备份位于 `/home/tsk/.local/share/lifekernel/backups/paddle-ocr-endpoint-20261116-1524/`，目录 0700、文件 0600。本次验证覆盖 SSH、健康入口和 API Key 鉴权；未提交新的 OCR 解析任务，也未重启业务服务。

开发机另有 `dcf` 用户运行 `/home/dcf/projects/ragservice` 的 RAG API（4007 端口，核验时 Gunicorn PID 64955、64961）。该用户主目录为 0700，现有 `tsk` 身份无法读取其配置或进程环境，免密码 sudo 与现有密钥的 root 登录均不可用；该独立实例的 OCR 地址待取得相应账号权限后核查。[本轮核验](command://ssh/fayu-paddle-ocr-autodl/2026-11-16-endpoint-migration)

## 2026-09-24 上线与验收记录

- 设备身份与 SSH 别名见[设备与访问](/semantic/entities/infrastructure/devices-and-access.md)；本机已建立该服务器专用 ED25519 密钥并验证免交互公钥登录。密码和私钥不进入 Wiki 或 Git。
- 6008 已切为 FastAPI 网关；原 PaddleX `PaddleOCR-VL-1.6` 使用相同模型与 Transformers 环境，改为仅内部 `127.0.0.1:6010`。6006 未提供服务，公网返回 404。
- `POST /layout-parsing` 和 `POST /restructure-pages` 均要求 `X-API-Key`；无效、过期、撤销返回 401。公网不暴露模型 OpenAPI。请求体与解析返回格式保持兼容。
- 六项自动化测试在本机及服务器通过，涵盖 Key 生命周期、CSRF/Origin、会话与密码变更、管理员权限、初次强制改密、请求体限制、转发与限流。本机浏览器已验证登录、创建、再次查看、关闭和审计页，公网登录页亦可打开。
- 公网 HTTPS 实际验收成功：临时管理员登录、创建/查看 Key、真实合成图片解析 HTTP 200 且 errorCode=0、识别 FAYU 字样、撤销后两个解析接口返回 401、退出。临时管理员已删除，验收 Key 已撤销，保留审计。

## 2026-09-24 实现与数据位置

- FastAPI Users 数据库会话 + Secure/HttpOnly/SameSite=Strict Cookie，8 小时有效；退出撤销当前会话，改密撤销全部会话。密码由 pwdlib 用 Argon2id 哈希；会话令牌数据库仅存 SHA-256 摘要。未采用 JWT 登录。
- SQLAlchemy/SQLite 保存用户、会话、Key 和审计；SQLAdmin 提供只读审计页，复用管理员鉴权。starlette-csrf 加 Origin 校验保护后台，limits 提供限流。
- Key 为高熵随机值，校验查摘要；可恢复副本用 cryptography.Fernet 加密。查看与撤销要求再次验证管理员密码。主密钥在独立 secrets.json，目录 0700、文件 0600，不进入 Git。
- 远端代码：`/root/autodl-tmp/paddleocr-gateway`（已直接部署并演进至此目录，含 `hps/` 与异步任务代码；原本地 2026-09-24 初版 Git 副本 `projects/fayu/paddleocr-gateway` 已于 2026-12-08 按本人确认清理），独立 Python 3.12 `.venv`；运行数据：`/root/autodl-tmp/paddleocr-gateway-data`。部署说明见远端代码目录 README.md。
- 管理员账号：`admin@fayu.local`。初始随机密码在本机受限文件 `/home/Shaokun.Tang/.local/share/lifekernel/credentials/fayu-paddleocr-admin.txt`；服务器数据目录有 bootstrap-credentials.txt。首次登录强制修改，改密后初始密码失效。Wiki 只记录位置，不保存凭据。
- 每个 Key 30 次/分钟，GPU 同时 1 个请求，超限返回 429；请求体 48 MiB、读取上游超时 300 秒。必须保持单 worker，不能直接多进程扩容内存限流器。

## 2026-09-24 运维记录

- Supervisor 管理 gateway 与 paddleocr，进程退出自动拉起；配置在 `deploy/supervisord.conf`，日志在数据目录并轮转。启动命令为 `bash /root/autodl-tmp/paddleocr-gateway/deploy/start.sh`。
- 原 `paddleocr-vl-eval/runtime/start_transformers_service.sh` 已替换为上述安全入口，原脚本备份在数据目录 `start_transformers_service.original.sh`。不要恢复原脚本直接占用 6008，会重新开放匿名解析。
- 容器整体关机/重启后的自动启动未验证，未擅自重启容器。若未运行，经 SSH 执行 start.sh；不能把进程守护等同于已验证开机自启。
- 未配置异地自动备份或 KMS；备份需保留 SQLite 一致性快照与独立加密保存的主密钥。当前用户请求不含备份基础设施建设。
- 汤少坤下一步：用本机凭据文件登录、修改初始密码、创建并分发调用 Key。其他调用方未改动，匿名调用现已被拒绝。

## ragservice 调用方核查（2026-09-28）

- 目标为 `root@connect.westx.seetacloud.com:22482`，实际运行目录 `/root/ragservice`。9 月 28 日已按用户配置与升级请求，将 `develop` 从 `c20fec7` 快进到当天经远端核实的 `2c69898f384a3b1f6023bf1d271efb727bd6c11c`，并写入配置、重启 5 个 task executor、独立启动 4 个 Paddle 审查 worker。使用 `service_conf_dev.yaml`。只有本机 `docker/.env` 保留必要修改，含真实 Key，未提交；代码无需额外修改，依赖清单无变化。
- 目标机器的 Codeup HTTPS Git 缺少可用认证；通过已授权的 `fayu-dev-tsk:/home/tsk/projects/ragservice` 读取远端 HEAD 并生成增量 Git bundle，再在目标校验、fetch、快进升级。`origin/develop` 和 `deployment/develop` 均已更新至核实的 HEAD。后续更新继续采用此方式，或由用户补充 Codeup 认证；不把旧远端跟踪缓存当成最新事实。
- 最新两次主线提交：`ce87dd4`（9 月 24 日 16:31，合并 #343，功能提交 `1f18fd1`）为知识库和审查解析增加共享环境变量 `PADDLE_OCR_API_KEY`，作为 `X-API-Key` 请求头；`2c69898`（同日 21:41）将审查改为完整 PDF 异步提交、状态轮询、结果获取、Redis 恢复与有界重试。
- 启动器读取仓库内 `docker/.env`。知识库解析使用 `PADDLEOCR_BASE_URL`；审查使用 `RAW_REVIEW_PARSER=paddle`、`PADDLE_REVIEW_BASE_URL`、`PADDLE_REVIEW_IMAGE_BUCKET`，共享上述 Key。审查还必须配置独立的 `RAW_MINERU_QUEUE_NAME`（不能用默认 `raw_mineru_tasks`），生产者和消费者保持一致；示例同时设置独立 consumer group、`RAW_MINERU_CONSUMER_COUNT=0` 和 `RAW_REVIEW_WORKERS=4`。Paddle 审查 worker 由 `docker/launch_server.sh` 启动，仅运行 task_executor 不会自动启动它。不要把真实 Key 写入 Wiki 或提交到 Git，也不要只在 shell export 后被 `.env` 的同名值覆盖。
- 协议边界：最新审查要求提交返回 HTTP 202，再调用 `/layout-parsing/tasks/{task_id}/status` 和 `/result`；知识库 parser 仍要求同步 HTTP 200。9 月 28 日后续只读核查 Paddle 网关代码确认 `/layout-parsing` 为异步 202；用户提供的 Key 经状态接口验证有效（合法鉴权访问不存在任务返回 `task_not_found` 404，无 Key 返回 401）。因此该 URL 可用于异步审查，但直接作为当前知识库 Paddle parser 地址会遇到协议不兼容。
- 原配置备份在 `/root/ragservice-config-backup.7YkcekNf/docker.env`，应用后的配置为同目录 `configured.env`，目录 0700、配置 0600；该目录也保留升级 bundle。旧版本保留分支 `codex/before-paddle-20260928`。如需回滚应保留现有配置并显式恢复对应版本，不能把 Key 提交或复制到 Wiki。
- 用户说明给出的配置从 server 服务器复制，并要求判断本机 MinerU 如何处理。检查确认本机 `mineru-api --host 127.0.0.1 --port 6008` 正常；复制来的 `https://u211235-b730-3d87c5e5.westx.seetacloud.com:8443` 对解析与健康路由均返回平台 HTML 404。因此保留原本机 MinerU，并将 `MINERU_APISERVER` 设为 `http://127.0.0.1:6008`。其他配置按用户提供值设置，包括审查专用队列 `raw_paddle_review_local`、consumer group `raw_paddle_review_local_workers`、`RAW_MINERU_CONSUMER_COUNT=0`、图片 bucket `datgs-dev`、4 个审查 worker；Key 只保存在服务器受限配置。
- 该机不额外启动 API server。5 个知识库 worker 继续使用原 `start.sh task_executor dev --task-workers=5` 管理；4 个审查 worker 由既有 `/bin/supervisord` 的独立实例守护，配置 `/root/.local/share/ragservice-runtime/paddle-review.ini`，状态命令 `/bin/supervisord ctl -s http://127.0.0.1:19091 status`，重启命令为同前缀的 `restart all`。审查进程稳定 index 为 1、2、3、4，日志在 `logs/launcher/paddle-review_*.log` 并轮转，退出自动重启。守护进程启动命令 `/bin/supervisord -c /root/.local/share/ragservice-runtime/paddle-review.ini -d`；未设置或验证容器整体重启后的自启动。
- 验证：目标 Python 3.10.8 环境通过 `test_paddleocr_vl_parser.py`、`test_pdf_task_split.py`、`test_raw_mineru_chunks.py` 共 56 项测试；9 个运行进程的启动环境与配置逐项匹配，审查进程稳定 Running，本机 MinerU `/openapi.json` 返回 200。未提交真实业务 PDF 做端到端验收，也未做大文档并发压测；知识库 Paddle 同步协议问题仍未修复。
- 用户询问 9 个 worker 是否够资源：核查容器 cgroup 限额为 15 核、100 GiB，不能采用 `free`/`nproc` 暴露的整台宿主机资源。启动稳定后短时快照：容器 CPU 约 0.18 核，进程 RSS 约 25.74 GiB、文件缓存约 36.29 GiB；5 个知识库 worker 各约 1.43 GiB，4 个审查 worker 各约 1.05 GiB。本机 3090 显存约占 15 GiB；Paddle 模型在另一台服务器执行。当前空闲负载有余量，大 PDF 峰值仍需真实负载观察。
