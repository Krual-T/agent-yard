---
type: Note
title: DATGS DOC 附件支持与默认写作模型调整
description: DATGS 通用附件增加了旧版 DOC 支持，优先转 DOCX，失败后转 PDF。默认 Writer 和复用它的 AI4SS General 改用百炼 DeepSeek V4-Pro，改动已合入 main，线上部署情况未核实。
tags:
- work
- datgs
- attachment
- doc
- model-routing
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/datgs/doc-attachments-and-writer-model.md
  title: DATGS DOC 附件支持与默认写作模型调整（重写前全文）
- resource: "conversation://lifekernel/2026-09-28-datgs-doc-attachments"
  title: "DATGS DOC 附件支持与默认写作模型调整 · owner-doc-and-writer-request"
- resource: "ssh://fayu-dev-tsk/home/tsk/projects/datgs-backend?ref=user/tangshaokun/20260928_feat_doc_attachments_writer_model"
  title: "DATGS DOC 附件支持与默认写作模型调整 · implementation"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/826"
  title: "DATGS DOC 附件支持与默认写作模型调整 · codeup-pr-826"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/827"
  title: "PR #827「【Feat】发布 DOC 附件、百炼模型路由与审验报告改进」"
---

# DATGS DOC 附件支持与默认写作模型调整

## 旧版 Word 附件怎样处理

当时前端通用入口已允许 `.doc`，后端上传白名单和 Word 解析器仍会拒绝。提交 `1bb63ce4` 将 MIME 规范为 `application/msword`，校验 OLE 中的 `WordDocument` 流，拦截伪装成 DOC 的 XLS 等文件。

`DocxLocalProvider` 用 LibreOffice Writer 将原件转成临时 DOCX，复用正文、表格和脚注提取。转换失败后按少坤的要求转 PDF，交给 `PdfLocalProvider`，并记录 `DOCX_CONVERSION_FAILED_PDF_FALLBACK`。两路都失败才将附件标为 `failed`，原件保留供下载。Office 转换共用隔离 profile、120 秒超时、产物校验和临时目录清理。智能审验入口仍限 PDF、DOCX、TXT。

## 写作模型与发布范围

`d20438bd` 将 `default/writer` 显式设为 `dashscope/deepseek-v4-pro`，AI4SS General 随之切换。`vip/writer` 保留 `inherit`，继续继承 `codex/codex`。

PR 826 合入 `develop@386a37cf`。单独摘取 Writer 会与旧版路由测试冲突，先取 PR 824 再取 826 可以干净应用。少坤最终选择全量发布，PR 827 合入 `main@a56993e4`，同时带入政研角色命名、审验标题搜索、审验报告和通用入口百炼路由。未执行部署或核实自动发布。

真实 Word 97 DOC 等回归通过 18 项，共享附件相关 30 项，模型装配 74 项，未调用外部模型。推送门禁通过治理 67、快速组 1517、API 191、集成 46 项。少坤指出同一提交无需重复验证，宜让推送钩子承担首次检查，已有未变更的通过结果时按授权复用。

[《DATGS DOC 附件支持与默认写作模型调整》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/datgs/doc-attachments-and-writer-model.md)
