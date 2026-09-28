---
type: Continuity Handoff
title: Fayu PaddleOCR 公网鉴权与 API Key 管理
description: 恢复 Fayu PaddleOCR 鉴权网关的已部署状态、管理入口、凭据位置和运维边界
tags: [continuity, fayu, paddleocr, security]
status: draft
generated:
  by: lifekernel-continuity/1
  at: 2026-09-24T15:03:12+08:00
sources:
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

## 已上线与验收

- 设备身份、SSH 别名、两个端口映射见[设备与访问](../../../infrastructure/devices-and-access.md)；本机已建立该服务器专用 ED25519 密钥并验证免交互公钥登录。密码和私钥不进入 Wiki 或 Git。
- 后台 URL：`https://uu211235-825d-f8670bee.nmb2.seetacloud.com:8443/admin/`。
- 6008 已切为 FastAPI 网关；原 PaddleX `PaddleOCR-VL-1.6` 使用相同模型与 Transformers 环境，改为仅内部 `127.0.0.1:6010`。6006 未提供服务，公网返回 404。
- `POST /layout-parsing` 和 `POST /restructure-pages` 均要求 `X-API-Key`；无效、过期、撤销返回 401。公网不暴露模型 OpenAPI。请求体与解析返回格式保持兼容。
- 六项自动化测试在本机及服务器通过，涵盖 Key 生命周期、CSRF/Origin、会话与密码变更、管理员权限、初次强制改密、请求体限制、转发与限流。本机浏览器已验证登录、创建、再次查看、关闭和审计页，公网登录页亦可打开。
- 公网 HTTPS 实际验收成功：临时管理员登录、创建/查看 Key、真实合成图片解析 HTTP 200 且 errorCode=0、识别 FAYU 字样、撤销后两个解析接口返回 401、退出。临时管理员已删除，验收 Key 已撤销，保留审计。

## 实现与数据位置

- FastAPI Users 数据库会话 + Secure/HttpOnly/SameSite=Strict Cookie，8 小时有效；退出撤销当前会话，改密撤销全部会话。密码由 pwdlib 用 Argon2id 哈希；会话令牌数据库仅存 SHA-256 摘要。未采用 JWT 登录。
- SQLAlchemy/SQLite 保存用户、会话、Key 和审计；SQLAdmin 提供只读审计页，复用管理员鉴权。starlette-csrf 加 Origin 校验保护后台，limits 提供限流。
- Key 为高熵随机值，校验查摘要；可恢复副本用 cryptography.Fernet 加密。查看与撤销要求再次验证管理员密码。主密钥在独立 secrets.json，目录 0700、文件 0600，不进入 Git。
- 本机独立代码仓库：`/home/Shaokun.Tang/Projects/LifeKernel/projects/fayu/paddleocr-gateway`；不并入 LifeKernel Git。
- 远端代码：`/root/autodl-tmp/paddleocr-gateway`，独立 Python 3.12 `.venv`；运行数据：`/root/autodl-tmp/paddleocr-gateway-data`。部署说明见代码仓库 README.md。
- 管理员账号：`admin@fayu.local`。初始随机密码在本机受限文件 `/home/Shaokun.Tang/.local/share/lifekernel/credentials/fayu-paddleocr-admin.txt`；服务器数据目录有 bootstrap-credentials.txt。首次登录强制修改，改密后初始密码失效。Wiki 只记录位置，不保存凭据。
- 每个 Key 30 次/分钟，GPU 同时 1 个请求，超限返回 429；请求体 48 MiB、读取上游超时 300 秒。必须保持单 worker，不能直接多进程扩容内存限流器。

## 运维边界与后续

- Supervisor 管理 gateway 与 paddleocr，进程退出自动拉起；配置在 `deploy/supervisord.conf`，日志在数据目录并轮转。启动命令为 `bash /root/autodl-tmp/paddleocr-gateway/deploy/start.sh`。
- 原 `paddleocr-vl-eval/runtime/start_transformers_service.sh` 已替换为上述安全入口，原脚本备份在数据目录 `start_transformers_service.original.sh`。不要恢复原脚本直接占用 6008，会重新开放匿名解析。
- 容器整体关机/重启后的自动启动未验证，未擅自重启容器。若未运行，经 SSH 执行 start.sh；不能把进程守护等同于已验证开机自启。
- 未配置异地自动备份或 KMS；备份需保留 SQLite 一致性快照与独立加密保存的主密钥。当前用户请求不含备份基础设施建设。
- 汤少坤下一步：用本机凭据文件登录、修改初始密码、创建并分发调用 Key。其他调用方未改动，匿名调用现已被拒绝。

## ragservice 调用方核查（2026-09-28）

- 本次只读核查目标为 `root@connect.westx.seetacloud.com:22482`。实际运行目录 `/root/ragservice`，分支 `develop`，工作区干净，HEAD 为 `c20fec788c6cda6e440f6d9b3c04968970c1ca92`（9 月 16 日）；5 个 task executor 自 9 月 22 日运行，使用 `service_conf_dev.yaml`。该版本尚无 Paddle 接入，`docker/.env` 和检查的 worker 启动环境均未配置 Paddle 变量。未更新代码、配置或重启服务。
- 目标机器的 Codeup HTTPS Git 缺少可用认证；改从已授权的 `fayu-dev-tsk:/home/tsk/projects/ragservice` 执行 `git ls-remote`，核实远端 develop 为 `2c69898f384a3b1f6023bf1d271efb727bd6c11c`。目标落后 6 次主线提交，包含合并分支共 13 个提交；后续操作前应重新核查远端。
- 最新两次主线提交：`ce87dd4`（9 月 24 日 16:31，合并 #343，功能提交 `1f18fd1`）为知识库和审查解析增加共享环境变量 `PADDLE_OCR_API_KEY`，作为 `X-API-Key` 请求头；`2c69898`（同日 21:41）将审查改为完整 PDF 异步提交、状态轮询、结果获取、Redis 恢复与有界重试。
- 启动器读取仓库内 `docker/.env`。知识库解析使用 `PADDLEOCR_BASE_URL`；审查使用 `RAW_REVIEW_PARSER=paddle`、`PADDLE_REVIEW_BASE_URL`、`PADDLE_REVIEW_IMAGE_BUCKET`，共享上述 Key。审查还必须配置独立的 `RAW_MINERU_QUEUE_NAME`（不能用默认 `raw_mineru_tasks`），生产者和消费者保持一致；示例同时设置独立 consumer group、`RAW_MINERU_CONSUMER_COUNT=0` 和 `RAW_REVIEW_WORKERS=4`。Paddle 审查 worker 由 `docker/launch_server.sh` 启动，仅运行 task_executor 不会自动启动它。不要把真实 Key 写入 Wiki 或提交到 Git，也不要只在 shell export 后被 `.env` 的同名值覆盖。
- 协议边界：最新审查要求提交返回 HTTP 202，再调用 `/layout-parsing/tasks/{task_id}/status` 和 `/result`；知识库 parser 仍要求同步 HTTP 200。9 月 28 日后续只读核查 Paddle 网关代码确认 `/layout-parsing` 为异步 202；用户提供的 Key 经状态接口验证有效（合法鉴权访问不存在任务返回 `task_not_found` 404，无 Key 返回 401）。因此该 URL 可用于异步审查，但直接作为当前知识库 Paddle parser 地址会遇到协议不兼容。
- 用户随后提供完整配置并要求代配，也要求协助使用最新代码；无需用户输入 Codeup 密码，可通过开发机已授权仓库生成增量 Git bundle。更新材料已传到目标 `/root/ragservice-config-backup.7YkcekNf/develop.bundle`，校验通过并 fetch 为 `deployment/develop`；旧版本保留分支 `codex/before-paddle-20260928`。原 `.env` 已备份为同目录 `docker.env`，准备配置为 `configured.env`，均由 root 访问，目录 0700、配置 0600，含凭据的文件不得复制到 Wiki/Git。正式工作区仍是旧代码、原配置，服务尚未重启。用户已退出编辑 `.env` 的 Vim。
- 部署当前等待两个明确选择：是否在该机额外启动 4 个 Paddle 审查 worker（原来仅运行 5 个 task executor）；以及 MinerU 地址处理。用户给的远端 `https://u211235-b730-3d87c5e5.westx.seetacloud.com:8443` 对 `/openapi.json`、`/docs`、`/health`、`/file_parse` 均返回平台 HTML 404，而原 `http://127.0.0.1:6008/openapi.json` 返回 200 且包含 `/file_parse`。已询问保留原本机地址，或按新地址保存但暂不重启，也可提供正确新地址；不得在用户确认前把正在工作的知识库解析切到已证实不可用的新地址。代码依赖清单无变化，目标 Python 3.10.8 已有 requests、pypdf 和 pytest。
