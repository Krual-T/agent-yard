---
type: Research Record
title: DARPA 文档失败重试的覆盖语义核查
description: DARPA 重试后能否避免重复产物，取决于各类结果如何覆盖以及完成标记是否仍对应当前版本。核查修复了启停正文后问题索引失效却被跳过的缺陷，也发现解析资源可能留下无人引用的文件。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/13/investigations/darpa/2026-10-13-retry-write-audit.md
  title: DARPA 文档失败重试的覆盖语义核查（重写前全文）
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/2026-10-13-retry-write-audit.md"
  title: "DARPA 文档失败重试的覆盖语义核查 · original-research-record"
---

# DARPA 文档失败重试的覆盖语义核查

核查 `16f3296` 上的恢复补丁时，我按少坤的要求逐项检查两件事，哪些步骤已经可以跳过，哪些步骤即使重做也能覆盖旧结果。

正文完整重跑时，数据库在同一事务里替换 chunks，ES 按文档删除旧正文及问题再写入。原文摘要在文档锁下复用同一行，索引按 `chunk:<id>` 覆盖。中文摘要整体更新 `metadata.summary_zh`。生成问题先按 chunk 替换 ES 集合，再写 `generated_questions`，字段缺失表示尚未完成，空数组是有效结果。ES 与数据库之间可能暂时不一致，成功重试后才恢复一致。

### 启停正文也会让问题过期

原实现只有改正文才清除问题标记，但禁用和重新启用同样会增加 `content_revision`。编辑后的索引更新只写正文，检索又会过滤旧版本问题。这样一来，恢复时看到已有标记就跳过，问题会一直检索不到。

真实 PostgreSQL、ES 和 FastAPI 测试复现了禁用后 revision 已到 1、metadata 仍保留空问题列表的情形。改成任何引起 revision 变化的编辑都清除标记，完全相同的编辑继续复用结果。正文修改和禁用两项测试均通过，未调用模型或改正式数据。

### 文件残留须另行处理

解析先上传图片、附件和 Markdown，再登记绑定。中途失败会留下随机路径的新文件。旧资源又在物理删除前就标为 `deleted`，删除中断后下次替换找不到它们。可行的修法是先查清提交结果再清理未绑定对象，旧资源经历 `deleting` 到 `deleted`，重试时继续扫尾。要覆盖 worker 硬退出，还需在上传前持久化路径清单。这次未实施资源清理修复。

[《DARPA 文档失败重试的覆盖语义核查》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/13/investigations/darpa/2026-10-13-retry-write-audit.md)
