---
type: Note
title: DATGS Agent 聊天 PPT 上传排查
description: 2026年11月16日确认仅排查/chat/agent_chat：线上前端及prod、test后端均允许ppt，test合成真PPT通过内容校验、转换和解析；实际失败待原文件或请求响应定位
tags: [datgs, incident, upload, ppt, agent-chat]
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
  - id: live-chat-upload
    resource: https://datgsdev.com/_next/static/chunks/8139-5dfa6e17fac89748.js
    author: project:datgs-frontend
  - id: live-agent-chat-component
    resource: https://datgsdev.com/_next/static/chunks/9181-0727d35ad1e36f77.js
    author: project:datgs-frontend
---

# DATGS Agent 聊天 PPT 上传排查

2026-11-16，汤少坤要求排查 DATGS prod、test 为什么 `.ppt` 无法上传而 `.pptx` 可以，随后明确只看 `/chat/agent_chat` 的对话附件链路。此前普通聊天、知识库的白名单发现不适用于这个入口。本页按本人确认的范围更新；实际失败文件和请求响应尚未取得。

## 当前结论

`/chat/agent_chat` 的前端和两台后端白名单均支持 `.ppt`、`.pptx`。test 服务器用合成的真实旧格式 PPT 验证，内容校验、LibreOffice 转换和正文解析通过。实际失败的根因仍待原文件或上传响应定位。

| 环节 | 已核实行为 | 证据位置 |
| --- | --- | --- |
| 页面与附件按钮 | 页面加载 `agent-chat/Chat/Chat`；标准、定制输入框均使用 `AttachmentUploadButton` | `src/pages/chat/agent_chat/index.tsx:19`、`ChatInputStandard.tsx:49`、`ChatInputCustom.tsx:1123` |
| 前端选择与校验 | `accept` 和 `ALLOWED_EXTENSIONS` 包含 `.ppt`；扩展名转小写，另检查大小、空文件和数量 | `src/services/agentSessionAttachmentService.ts:47`、`:237`；`AttachmentUploadButton.tsx:281`、`:560` |
| 前端发送 | 已有会话调用 `uploadThreadAttachments`，新会话先创建上传草稿再调用 `uploadSessionAttachments` | `AttachmentUploadButton.tsx:210`；`agentSessionAttachmentService.ts:450`、`:495` |
| 后端接收 | 两种入口均调用附件服务 `create`，先校验内容，再写原件和数据库 | `app/modules/agent/sessions/upload_api.py:381`、`:593`；`attachment_runtime/service.py:139` |
| 后端格式校验 | 支持集合包含 `.ppt`、`.pptx`；PPT 要求 OLE 容器中存在 `PowerPoint Document` 流；PPTX 要求 ZIP 中存在 `ppt/presentation.xml` | `attachment_runtime/service.py:35`、`:618`、`:634` |
| 队列与解析 | 两种格式均进入 heavy 队列；PPT 先转换成临时 PPTX，再复用正文解析 | `sessions/upload_queue.py:20`；`providers/presentation_local.py:184`；`providers/office_conversion.py:14` |

表中前端路径相对 `datgs-frontend/`，后端路径相对 `/root/datgs-backend/app/modules/agent/`，以 `app/` 开头的路径除外。

## 部署证据

| 环境 | 路径、分支 | 本轮核验 HEAD |
| --- | --- | --- |
| prod | `/root/datgs-backend`，`main` | `6c256531823e1281c0a2ae68d596a70a65961ff6` |
| test | `/root/datgs-backend`，`develop` | `7a8d4f2f06c4183a0e25a1bf39550b38e6fe83a0` |
| 开发机前端 | `fayu-dev-tsk:/home/tsk/projects/datgs/datgs-frontend`，`user/tangshaokun/write-genre-cleanup-20261112` | `86436ab7e4a5e4a18f0ce0fcf12bb11ec79fbf71` |

`https://datgsdev.com` 当前构建 ID 为 `ACKvbq8B2y0HgF3vyu42X`。实际 `/chat/agent_chat` 加载的 JS 中，附件选择器、扩展名集合均包含 `.ppt`、`.pptx`，与开发机相关源码一致。本轮没有确认独立 test 前端的部署版本。

两台后端均可导入 `olefile==0.47`、`python-pptx==0.6.23`，并已安装 LibreOffice Impress，存在 LibreOffice 25.8.7.3 的可执行入口。实际 Celery 进程 PATH 中，prod 可找到 `/usr/bin/libreoffice`，test 可找到 `/usr/local/bin/libreoffice` 和 `/usr/bin/libreoffice`。

## 隔离验证

从前端 TypeScript AST 提取实际附件按钮调用的 `isAllowedAgentAttachmentFile` 及其依赖，在内存执行原函数。非空、大小合规的 `diagnosis.ppt`、`diagnosis.PPT`、`diagnosis.pptx` 均返回 `{ok: true}`。

在 test 服务器临时目录生成含文字的 PPTX，经 LibreOffice `ppt:MS PowerPoint 97` 导出真正的二进制 PPT，然后调用现有附件服务的 `_validate_content` 和真实 `parse_attachment`：

| 样本 | 内容校验 | 解析结果 |
| --- | --- | --- |
| PPTX，28,285 字节 | 通过 | `presentation_local`，`pptx → pptx`，1 节、92 字符 |
| PPT，648,192 字节 | 通过 | `presentation_local`，`ppt → pptx`，1 节、92 字符，约 2.19 秒 |

验证没有发送业务上传请求，没有写附件数据库或触发 Celery；临时文件已自动清理。prod 仅检查源码、依赖和进程状态，未执行实际转换。

## 继续定位所需证据

优先取得失败的原始 `.ppt`，或浏览器中这次附件 POST 的状态码和响应正文，再对照以下实际失败分支：

- 接收阶段内容校验失败：返回 400，可能出现 `Invalid PPT file`、`Invalid or corrupted PPT file`；校验发生在附件入库前。
- 解析阶段转换失败或超时：附件状态变为 `failed`，`error_message` 保存具体转换错误；现有转换超时为 120 秒。
- 解析结果没有有效文字：附件状态变为 `failed`，错误为 `Attachment contains no valid text`。

本轮较早的只读数据库查询未发现 `.ppt` 附件记录，日志检索也未找到对应 PPT 转换错误；缺少具体失败请求，尚无法把这些观测与本人遇到的上传对应。

未修改 DATGS 业务代码、配置或服务，未重启和部署。
