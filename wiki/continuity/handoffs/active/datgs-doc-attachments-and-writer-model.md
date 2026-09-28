---
type: Continuity Handoff
title: DATGS DOC 附件支持与默认写作模型调整
description: 恢复 DOC 附件的 DOCX 优先和 PDF 兜底实现、默认 Writer 百炼 Pro 配置及待发布状态
tags: [continuity, work, datgs, attachment, doc, model-routing]
status: stable
generated:
  by: lifekernel-continuity/1
  at: 2026-09-28T18:55:31+08:00
sources:
  - id: owner-doc-and-writer-request
    resource: conversation://lifekernel/2026-09-28-datgs-doc-attachments
    author: human:tang-shaokun
  - id: implementation
    resource: ssh://fayu-dev-tsk/home/tsk/projects/datgs-backend?ref=user/tangshaokun/20260928_feat_doc_attachments_writer_model
    author: project:datgs-backend
  - id: codeup-pr-826
    resource: https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/826
    author: project:datgs-backend
---

# DATGS DOC 附件支持与默认写作模型调整

## 当前状态

2026-09-28 在开发机 `fayu-dev-tsk:/home/tsk/projects/datgs-backend`，从 `origin/develop@f10fb340` 完成以下两项用户要求。已形成独立提交：`1bb63ce4`（DOC 附件与 PDF 兜底）、`d20438bd`（默认写作模型）。原 `codex/doc-attachments` 按服务器 generate-pr Skill 改名为 `user/tangshaokun/20260928_feat_doc_attachments_writer_model`，两条提交均已推送。

按用户明确授权，用 `yx` 创建了 [PR #826「【Feat】支持 DOC 附件解析并调整默认写作模型」](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/826)，并已合入 `develop@386a37cf`。用户随后决定将 develop 全量合入 main；2026-09-28 19:29 用 `yx` 创建并合并 [PR #827「【Feat】发布 DOC 附件、百炼模型路由与审验报告改进」](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/827)，状态 `MERGED`，合并提交 `a56993e4`。本会话没有执行部署，未核实自动发布或线上版本。

## main 发布范围排查

2026-09-28 刷新远端后，`origin/main..origin/develop` 为 14 个 Git 提交，对应第一父链 5 个 PR：#818（政研角色命名）、#820（审验标题搜索）、#822（审验报告）、#824（通用入口百炼模型路由）、#826（DOC 与 Writer）。反向 main 独有 6 个提交均为历史合并节点。

- `git merge-tree --write-tree origin/main origin/develop` 返回 0，完整合并没有文本冲突。
- 从 main 初始化临时索引，依次对 #824（`f10fb340`）及 #826（`386a37cf`）相对第一父提交的差异执行 `git apply --cached --3way`，均成功；可通过 main 派生发布分支按此顺序摘取两项 PR，不需携带 #818、#820、#822。
- 只摘本会话两个功能提交时，DOC `1bb63ce4` 可干净应用，Writer `d20438bd` 在 `tests/behaviors/agent_runtime.toml` 和 `tests/unit/agent_runtime/test_vip_model_routing.py` 冲突。Writer 测试基于 #824 新结构；生产代码无文本冲突，main 已有百炼 Pro/Flash 模型配置，不能误报为缺少模型配置。
- 以上仅验证 Git 合并与差异依赖，没有在 main 组合上运行功能测试，也未修改持久分支、实际合并或推送。直接把 develop 合入 main 会包含全部 5 个 PR，不能只选择最近两项。

用户先授权按 #824 → #826 摘取，在 main 派生的本地分支 `user/tangshaokun/20260928_feat_release_bailian_doc` 生成 `3b23a3ba`、`83c48c21`，无冲突；随后改为全量合并。该摘取分支保留本地以便恢复，没有推送，专项验证未形成可用结论。全量合并后的代码树与已验证的 develop 完全相同，因此复用此前完整门禁结果，没有再次执行同一源码的门禁。PR #827 使用 no-fast-forward 合并，包含上述全部 5 个 PR。

## DOC 附件

排查时，前端通用附件入口已允许 `.doc`，但开发、测试和生产后端均在上传白名单拒绝它，Word provider 也只接受 `.docx`。

当前实现：

- 上传白名单加入 `.doc`，MIME 规范为 `application/msword`；复用旧 Office 的 OLE 校验，要求存在 `WordDocument` 流，拒绝非 Office 文件和改名 XLS。
- `DocxLocalProvider` 先用 LibreOffice Writer 把 DOC 转成临时 DOCX，复用现有正文、表格和脚注提取。用户明确补充：DOC 转 DOCX 失败时可以转 PDF；已接入 PDF 转换和 `PdfLocalProvider` 兜底，并记录 `DOCX_CONVERSION_FAILED_PDF_FALLBACK` warning。
- 从既有 PPT 转换抽出 `providers/office_conversion.py`，共享隔离 profile、120 秒超时、目标文件校验及临时目录清理。原始 DOC 保留供下载；两路转换均失败时附件为 `failed`。
- 通用附件入口生效；未扩大智能审验前端的 `.pdf/.docx/.txt` 文件选择范围。
- 当日只读检查确认测试、生产环境均已安装 LibreOffice Writer 7.1.8.1，无需为本改动新增 Python 依赖或现场安装软件；未来发布仍应以目标环境实际依赖为准。

## 默认写作子智能体

用户要求把 default 的写作子智能体改用百炼 V4-Pro：

- `default/writer` 显式配置 `dashscope/deepseek-v4-pro`。
- `vip/writer` 显式保留 `inherit`，继续继承 VIP 主模型 `codex/codex`。
- AI4SS General 复用 `default/writer`，其写作角色同步改用百炼 Pro；已向用户说明。其余主子模型保持现有策略，没有新增运行时路由机制。

## 验证与后续

- 先用真实 LibreOffice 生成 Word 97 DOC，确认旧代码在解析入口以“不支持 .doc”失败；实现后 DOC、PDF 兜底、DOCX/PPT 回归和 Office 上传测试为 **18 passed**。
- 共享上传、附件服务和表格解析回归为 **30 passed**。
- 默认/VIP/共享角色及动态子智能体模型路由为 **74 passed**；只验证模型装配，没有调用外部模型。
- 完整提交门禁通过：治理测试 **67 passed**，Unit/Server/非 external Contract 快速组 **1517 passed**；新增代码 Ruff 检查与 diff 空白检查通过。
- 发布 PR 前的 push 门禁通过：治理 **67 passed**、快速组 **1517 passed**、API **191 passed**、集成核心组 **46 passed**。仓库 pre-push 会自动执行相同完整门禁；本轮先手工预检再推送导致重复运行，用户指出同一提交已经验证就应跳过重复检查。后续应让推送钩子承担首次验证；同一提交已通过且无改动时，复用结果并按本次明确授权的范围单次跳过重复钩子，不修改持久钩子配置。本轮确认时重复钩子已经完成，实际没有使用跳过参数。

后续按用户安排发布或核实部署结果；不能把已合入 main 等同于线上已经支持 DOC。核心代码在 `server/attachment_runtime/`，模型改动在 `server/agent_runtime/subagents/definitions/default/writer.py` 与 `vip.py`，真实 DOC 测试入口为 `tests/integration/agent_sessions/test_doc_parsing.py` 和 `tests/api/test_office_upload_flow.py`。
