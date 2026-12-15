---
type: Note
title: DATGS Agent 聊天 PPT 上传排查
description: 少坤提供的《新建 PPT 演示文稿.ppt》实际是一个没有幻灯片的 PPTX。DATGS Agent 聊天在 prod 和 test 都会因后缀与内容不符拒绝它，改成 `.pptx` 后仍缺少可解析的正文。
tags:
- datgs
- incident
- upload
- ppt
- agent-chat
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/datgs/incidents/ppt-upload-formats.md
  title: DATGS Agent 聊天 PPT 上传排查（重写前全文）
- resource: "https://datgsdev.com/_next/static/chunks/8139-5dfa6e17fac89748.js"
  title: "DATGS Agent 聊天 PPT 上传排查 · live-chat-upload"
- resource: "https://datgsdev.com/_next/static/chunks/9181-0727d35ad1e36f77.js"
  title: "DATGS Agent 聊天 PPT 上传排查 · live-agent-chat-component"
---

# DATGS Agent 聊天 PPT 上传排查

排查 `/chat/agent_chat` 的附件问题，要把文件选择、内容校验和正文解析分开看。此次核对的线上前端及 prod `6c256531`、test `7a8d4f2f` 后端均允许 `.ppt` 和 `.pptx`。普通聊天和知识库各有自己的上传规则。

少坤的原件共 38,441 字节，文件头为 `50 4b 03 04`，ZIP 完整，含 PPTX 的 `ppt/presentation.xml`。两台后端用原文件名调用 `_validate_content` 时，都会按旧 PPT 格式查找 OLE 容器中的 `PowerPoint Document` 流，报 `AttachmentError: Invalid or corrupted PPT file`。API 会返回 HTTP 400，此时尚未写附件记录或排队转换。

保持字节不变，只把文件名参数改成 `.pptx`，两端均通过校验。但包内没有幻灯片，test 实际解析得到 0 节、0 字符，按服务规则会报 `Attachment contains no valid text`。作为对照，test 用 LibreOffice 从含文字的 PPTX 导出真正的旧 PPT，两种文件都解析出 1 节、92 字符，旧格式转回 PPTX 并解析约用 2.19 秒。

处理这份原件时，应先添加至少一页含文字的幻灯片，再另存为 `.pptx`，需要 `.ppt` 时选择 PowerPoint 97–2003 格式。此次在服务内部复现，prod 只做了内存校验，未发起完整业务上传或修改服务。

[《DATGS Agent 聊天 PPT 上传排查》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/datgs/incidents/ppt-upload-formats.md)
