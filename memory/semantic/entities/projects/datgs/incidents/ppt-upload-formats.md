---
type: Note
title: DATGS Agent 聊天 PPT 上传排查
description: 2026年11月16日用本人原文件复现：内部为PPTX但后缀为ppt，prod 和 test 的后端均在内容校验时拒绝该文件；样本没有幻灯片，按pptx解析也没有有效文字
tags: [datgs, incident, upload, ppt, agent-chat]
status: draft
generated:
  by: agent:jarvis
  at: "2026-12-15T20:07:39+08:00"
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
  - id: original-sample-validation
    resource: command://ssh/datgs-backend-prod+datgs-backend-test/2026-11-16-user-ppt-sample-validation
    author: agent:jarvis
---

# DATGS Agent 聊天 PPT 上传排查

2026-11-16，汤少坤要求排查 DATGS prod、test 为什么 `.ppt` 无法上传而 `.pptx` 可以，随后明确只看 `/chat/agent_chat` 的对话附件链路，并提供原文件《新建 PPT 演示文稿.ppt》。此前普通聊天、知识库的白名单发现不适用于这个入口。

## 当前结论

本人提供的样本内部是 PPTX，扩展名为 `.ppt`。两台服务器都会按后缀进入旧 PPT 的 OLE 内容校验，并抛出 `AttachmentError: Invalid or corrupted PPT file`；API 将该异常映射为 HTTP 400，发生在附件入库和解析排队之前。

`/chat/agent_chat` 的前端和两台后端白名单均支持 `.ppt`、`.pptx`。这份样本的问题落在后端文件内容与后缀的匹配校验。先前 test 合成的真实旧格式 PPT 已通过内容校验、LibreOffice 转换和正文解析。

## 原文件复现

样本大小为 38,441 字节，文件头为 ZIP 的 `50 4b 03 04`；包内存在 `ppt/presentation.xml`，其内容类型为 `application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml`，确认属于 PPTX。ZIP 完整性检查通过。`presentation.xml` 未声明任何幻灯片，包内也没有幻灯片 XML。

将原始字节经 SSH 标准输入送入两台现有业务 Python 环境，在内存调用实际附件服务 `_validate_content`，只改变传入的文件名参数：

| 验证 | prod | test |
| --- | --- | --- |
| 原文件名 `.ppt` | `AttachmentError: Invalid or corrupted PPT file` | 相同错误 |
| 同一内容、文件名参数使用 `.pptx` | 格式校验通过 | 格式校验通过 |
| 按 PPTX 调用真实 `parse_attachment` | 未执行文件解析 | `presentation_local`，0 节、0 字符 |

test 解析临时副本已清理，原始附件保持不变；原文件和派生文件均未进入 Git。没有发送业务上传请求、写附件数据库或触发 Celery。prod 本次仅在内存执行内容校验，没有落盘或执行转换。

使用 `.pptx` 后缀可通过这份样本的格式检查。样本本身没有幻灯片和正文，解析得到 0 字符后，`service.py:293` 会将附件判为 `failed`，错误为 `Attachment contains no valid text`。

## 链路定位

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

## 先前合成样本验证

从前端 TypeScript AST 提取实际附件按钮调用的 `isAllowedAgentAttachmentFile` 及其依赖，在内存执行原函数。非空、大小合规的 `diagnosis.ppt`、`diagnosis.PPT`、`diagnosis.pptx` 均返回 `{ok: true}`。

在 test 服务器临时目录生成含文字的 PPTX，经 LibreOffice `ppt:MS PowerPoint 97` 导出真正的二进制 PPT，然后调用现有附件服务的 `_validate_content` 和真实 `parse_attachment`：

| 样本 | 内容校验 | 解析结果 |
| --- | --- | --- |
| PPTX，28,285 字节 | 通过 | `presentation_local`，`pptx → pptx`，1 节、92 字符 |
| PPT，648,192 字节 | 通过 | `presentation_local`，`ppt → pptx`，1 节、92 字符，约 2.19 秒 |

验证没有发送业务上传请求，没有写附件数据库或触发 Celery；临时文件已自动清理。prod 仅检查源码、依赖和进程状态，未执行实际转换。

## 处理方式与范围

用 PowerPoint、WPS 或 LibreOffice 打开文件，添加至少一页含文字的幻灯片，按实际格式另存为 `.pptx`；需要旧 `.ppt` 格式时，选择 PowerPoint 97–2003 格式另存。系统当前会分别校验这两种格式的内部结构。

本轮较早的只读数据库查询未发现 `.ppt` 附件记录，日志检索未找到对应 PPT 转换错误。本次原文件复现确认拒绝发生在内容校验阶段，尚未进入转换步骤。

未修改 DATGS 业务代码、配置或服务，未重启和部署。
