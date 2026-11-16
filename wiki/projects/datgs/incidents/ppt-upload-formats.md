---
type: Note
title: DATGS PPT 上传入口的格式差异
description: 记录2026年11月16日prod和test的PPT排查：知识库前端及AI4SS资料校验拒绝ppt，聊天附件已有转换能力；具体失败入口待本人确认
tags: [datgs, incident, upload, ppt, knowledge-base]
status: draft
generated:
  by: agent:jarvis
sources:
  - id: prod-readonly-inspection
    resource: command://ssh/datgs-backend-prod/2026-11-16-ppt-upload-readonly-inspection
    author: agent:jarvis
  - id: test-readonly-inspection
    resource: command://ssh/datgs-backend-test/2026-11-16-ppt-upload-readonly-inspection
    author: agent:jarvis
  - id: frontend-source-inspection
    resource: command://ssh/fayu-dev-tsk/2026-11-16-datgs-upload-format-inspection
    author: agent:jarvis
  - id: live-knowledge-upload
    resource: https://datgsdev.com/_next/static/chunks/1135-39033768de5dec90.js
    author: project:datgs-frontend
  - id: live-agent-knowledge-upload
    resource: https://datgsdev.com/_next/static/chunks/7564-1c61ba1860be6377.js
    author: project:datgs-frontend
  - id: live-chat-upload
    resource: https://datgsdev.com/_next/static/chunks/8139-5dfa6e17fac89748.js
    author: project:datgs-frontend
---

# DATGS PPT 上传入口的格式差异

2026-11-16，汤少坤要求排查 DATGS prod、test 为什么 `.ppt` 无法上传而 `.pptx` 可以。已确认知识库入口存在格式限制；本人遇到问题的具体入口和报错仍待确认，聊天附件的单次失败原因尚未定位。

## 已确认的代码行为

| 入口 | `.ppt` | `.pptx` | 直接原因 |
| --- | --- | --- | --- |
| 原知识库页面、Agent 页面中的知识库上传弹窗 | 前端拒绝 | 前端允许 | 两个组件的格式白名单均包含 `pptx`，缺少 `ppt`；`beforeUpload` 提示类型不支持后返回 |
| AI4SS 空间资料上传 | 后端文件名校验拒绝 | 文件名校验通过 | `SUPPORTED_EXTENSIONS` 缺少 `ppt`；抛出 `knowledge.file_type_unsupported`，状态码 415 |
| Agent 聊天附件 | 前后端允许，解析时先转换 | 前后端允许，直接解析 | Presentation provider 将旧 PPT 经 LibreOffice 转成临时 PPTX，再复用现有解析 |

原普通聊天组件 `src/components/Chat/file-upload.tsx:38` 也使用缺少 `ppt` 的白名单；其调用方包括 `ChatInput.tsx`。本轮未逐一验证这些旧页面的线上实际操作。

## 部署与复现证据

两台后端均在 `/root/datgs-backend`，本轮核验的版本为：

| 环境 | 分支 | HEAD |
| --- | --- | --- |
| prod | `main` | `6c256531823e1281c0a2ae68d596a70a65961ff6` |
| test | `develop` | `7a8d4f2f06c4183a0e25a1bf39550b38e6fe83a0` |

在两台机器分别读取真实源码，通过 AST 提取并在内存执行原有 `_filename` 函数及其白名单，得到一致结果：`diagnosis.ppt`、`diagnosis.PPT` 抛出状态码 415 的 `knowledge.file_type_unsupported`；`diagnosis.pptx` 通过。这项复现只执行文件名校验，没有发送上传请求或写入业务数据。

生产网页当前构建 ID 为 `ACKvbq8B2y0HgF3vyu42X`。上述两个知识库上传组件的实际 JS 均包含缺少 `ppt` 的白名单；聊天附件 JS 的白名单和选择器均包含 `.ppt`、`.pptx`。前端源码从开发机读取，位置为 `/home/tsk/projects/datgs/datgs-frontend`；本轮没有确认独立 test 前端的部署版本。

两台后端均可导入 `olefile==0.47`、`python-pptx==0.6.23`，并已安装 LibreOffice Impress，存在 LibreOffice 25.8.7.3 的可执行入口。未执行真实文件转换，转换成功率仍需真实 PPT 验证。

以 `default_transaction_read_only=on` 和只读事务查询两台配置所指的附件表，查询时均未发现 `.ppt` 记录；这条结果用于辅助判断接收阶段，具体失败仍须对应入口和请求。生产当日应用日志及测试 `app.log` 中未查到针对 PPT 的转换错误。

## 定位与后续修复位置

前端路径相对 `datgs-frontend/`：

- `src/components/knowledge-drawer/file-upload/index.tsx:8`：知识库通用白名单；第 65 行检查，拒绝后提示“不支持该文件类型”。
- `src/components/agent-chat/knowledge-drawer/file-upload/index.tsx:33`：Agent 页面知识库上传白名单；第 50 行检查。
- `src/services/agentSessionAttachmentService.ts:47`：聊天附件选择器和白名单已允许 `.ppt`。
- `src/components/agent-chat/Chat/file-upload.tsx:49`：聊天附件弹窗已允许 `ppt`。

后端路径相对 `/root/datgs-backend/`，两端相同：

- `app/modules/agent/applications/ai4ss/knowledge/material_service.py:24`：空间资料白名单；`_filename` 第 46 行开始，拒绝逻辑位于第 50 行。
- `app/modules/agent/applications/ai4ss/knowledge/processing_service.py:158`：资料解析已经复用通用 `parse_attachment`，可继续复用现有 PPT 转换 provider。
- `app/modules/agent/attachment_runtime/service.py:35`：聊天附件支持集合包含 `.ppt`；第 634 行开始验证旧 Office OLE 中的 `PowerPoint Document` 流。
- `app/modules/agent/attachment_runtime/providers/presentation_local.py:184`：旧 PPT 转成 PPTX 后解析。
- `app/modules/agent/attachment_runtime/providers/office_conversion.py:14`：现成 LibreOffice 转换函数，使用独立临时 profile 和 120 秒超时。

建议按实际失败入口修复：原知识库补齐前端白名单，并用真实旧 PPT 验证当前 RAG 全链路；AI4SS 资料补齐后端白名单，复用已有转换 provider。验收应包含真实旧 PPT、正常 PPTX、损坏文件及转换错误的可见提示。

临时使用方式是通过 PowerPoint、WPS 或 LibreOffice 另存为真正的 `.pptx` 后上传。[python-pptx 官方文档](https://python-pptx.readthedocs.io/en/latest/user/presentations.html)说明旧 `.ppt` 需要转换；[LibreOffice 官方文档](https://help.libreoffice.org/latest/en-US/text/shared/guide/convertfilters.html)提供命令行格式转换方式。修改扩展名不会转换文件内部格式。

本轮只读排查，未修改两台服务器的代码、配置或数据，未重启和部署。后续如本人确认是在聊天附件入口失败，应优先取得这次报错或原文件，对照内容校验和转换阶段继续定位。
