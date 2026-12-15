---
type: Note
title: Fayu PaddleOCR 公网鉴权与 API Key 管理
description: 法雨在 AutoDL 的 PaddleOCR 公网入口部署了支持具名 API Key 的鉴权网关。迁移后既有 Key 仍能通过鉴权，但 ragservice 异步审查与同步知识库解析的协议差异仍需处理。
tags:
- fayu
- paddleocr
- security
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/fayu/paddle-ocr-api-key.md
  title: Fayu PaddleOCR 公网鉴权与 API Key 管理（重写前全文）
- resource: "conversation://lifekernel/2026-09-24-fayu-paddle-ocr-autodl"
  title: "Fayu PaddleOCR 公网鉴权与 API Key 管理 · owner-requirement"
---

# Fayu PaddleOCR 公网鉴权与 API Key 管理

## 公网入口与密钥管理

少坤希望自己登录后台创建、再次查看和复制具名 Key，再分发给调用方。最终采用 HTTPS 和成熟的密码保护机制。FastAPI 网关接管 6008，原 PaddleOCR-VL-1.6 只监听 `127.0.0.1:6010`。`/layout-parsing` 和 `/restructure-pages` 都要求 `X-API-Key`，无效、过期或撤销均返回 401。初次上线时用合成图片实际识别出 FAYU，撤销 Key 后两个接口均拒绝访问。

后台 `/admin/` 使用 Argon2id 密码哈希和 8 小时数据库会话，改密使全部会话失效。Key 用摘要校验，另存 Fernet 加密副本，查看或撤销须再验管理员密码。远端代码在 `/root/autodl-tmp/paddleocr-gateway`，数据在同级 `paddleocr-gateway-data`。恢复数据需要 SQLite 一致性快照和单独加密保管的主密钥。初版未配置异地自动备份或 KMS。

每个 Key 每分钟 30 次，GPU 并发 1，超限返回 429。请求体上限 48 MiB，上游读取超时 300 秒。内存限流要求网关保持单 worker。原模型启动脚本会绕过鉴权，不能直接恢复到 6008。Supervisor 可拉起退出的进程，容器重启后的自启动尚未验证。

## 迁移与调用方

11 月迁移到 `uu211235-8547-d4eba495.nmb2.seetacloud.com:8443` 后，网关沿用原库和 Key。开发机 `tsk` 的 RAG 两个解析地址及 DARPA 知识库地址已切换。健康检查 200，既有 Key 查询虚构任务得到 `task_not_found` 404，匿名请求 401。未重启业务或重新解析文件。`dcf` 在 4007 运行的独立 RAG 实例因缺少权限尚未核查。

ragservice `2c69898` 的审查提交完整 PDF，接收 202 后轮询状态、获取结果；知识库仍要求同步 200。两者共享 `PADDLE_OCR_API_KEY`，鉴权成功后仍须核对协议。审查机保留本地 MinerU，5 个知识库进程之外另启 4 个审查 worker，使用独立队列 `raw_paddle_review_local`。容器限额 15 核、100 GiB，空闲时资源有余量，大 PDF 峰值和真实业务全程尚未验证。

延伸阅读　[设备与访问](/semantic/entities/infrastructure/devices-and-access.md)

[《Fayu PaddleOCR 公网鉴权与 API Key 管理》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/fayu/paddle-ocr-api-key.md)
