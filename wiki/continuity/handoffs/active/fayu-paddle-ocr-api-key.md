---
type: Continuity Handoff
title: Fayu PaddleOCR 公网鉴权与 API Key 管理
description: 恢复 AutoDL PaddleOCR 服务的公网暴露现状、用户目标和上线前待确认边界
tags: [continuity, fayu, paddleocr, security]
status: draft
generated:
  by: lifekernel-continuity/1
  at: 2026-09-24T13:55:56+08:00
sources:
  - id: owner-requirement
    resource: conversation://lifekernel/2026-09-24-fayu-paddle-ocr-autodl
    author: human:tang-shaokun
  - id: remote-inspection
    resource: command://ssh/fayu-paddle-ocr-autodl/2026-09-24
    author: system:remote
---

# Fayu PaddleOCR 公网鉴权与 API Key 管理

2026-09-24，汤少坤提出：Fayu 的 AutoDL PaddleOCR 解析服务不应继续被公网匿名调用；希望通过请求头 API Key 鉴权，并有账号密码登录的前端管理页，可按名称发放 Key。用户提出浏览器 Base64 加公钥加密密码和 Key、后端私钥解密，同时强调方案应符合行业密钥管理实践。此加密形式尚未确认为不可变的业务约束。

## 已核验状态

- 设备身份、SSH 别名、两个端口映射见[设备与访问](../../../infrastructure/devices-and-access.md)；本机已建立该服务器专用 ED25519 密钥并验证免交互公钥登录。密码和私钥不进入 Wiki 或 Git。
- 容器 6008 运行 PaddleX 内置的 `PaddleOCR-VL-1.6` FastAPI 服务，实际启动参数将其绑定到 `127.0.0.1:6008`。AutoDL 公网 6008 映射使 `/openapi.json` 可匿名访问，`/docs` 在容器内可访问；这是 2026-09-24 的只读快照。
- 容器 6006 当时没有监听，第一条公网映射对 `/openapi.json` 返回 404。Fayu 的 RAG 服务配置中存在指向 `127.0.0.1:6008` 的解析服务地址；不能在不了解调用方凭据迁移的情况下直接强制所有请求带 Key。
- 只完成 SSH 访问配置和设备记录，尚未改动 PaddleX、鉴权、管理页面或公网代理配置。

## 当前技术判断

公网映射必须指向统一的鉴权入口，PaddleX 只在容器内部供入口转发，避免绕过 Key 直连。Key 宜由服务端生成高熵随机值、只在创建时展示一次、存不可逆摘要，持有名称、创建时间、状态、可选到期时间和最后使用时间；支持撤销、轮换与按 Key 限流。后台密码用 Argon2id 保存，登录会话使用安全 Cookie，并对管理操作做 CSRF 防护和审计。全程 HTTPS 是密码与 Key 传输的基础；Base64 是编码，不提供保密性，额外浏览器公钥加密不应被当作 TLS 的替代。细节需结合现有部署路径形成实施方案。

## 继续前确认

- 与汤少坤确认浏览器额外公钥加密是否为不可变的集成约束，还是可按 HTTPS 标准方案替换。
- 盘点实际调用 6008 的 Fayu 服务及其他客户端，确定首批 Key 如何交付和切换窗口，防止开启强制鉴权后解析调用中断。
- 明确管理后台初始管理员的安全建立方式及上线时是否允许修改公网映射。未确认前不改变线上可用性。
