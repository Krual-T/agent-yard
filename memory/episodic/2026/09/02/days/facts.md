---
type: Daily Fact Record
title: 2026-09-02 当日事实记录
description: '少坤合入后端 PR #726 和 #729，修复 Word 导出问题并统一业务文档与工作区的导出流程。四项写作批注需求交给刘洋，潘孝权报告的部署流水线故障尚无排查结果。'
tags:
- report
- daily
- personal
status: stable
x-lifekernel:
  period: day
  period_id: 2026-09-02
  start: 2026-09-02 08:05:00+08:00
  end: 2026-09-03 08:05:00+08:00
  coverage: complete
  profile: periodic-review/v2
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/episodic/2026/09/02/days/facts.md
  title: 2026-09-02 当日事实记录（重写前全文）
---

# 2026-09-02 当日事实记录

## Word 导出修复与统一配置

少坤下午合入 PR #726。公共文档清理逻辑改为保留两种 Markdown 加粗标记，Pandoc 最低版本和期望版本都定为 3.8.2。带脚注的工作区 Word 下载会引用已删除的目录常量，导致 500，修复后用 `PROTOCOL_AREAS` 判断公共目录。少坤说已覆盖加粗、版本约束、升级失败和脚注下载回归，还用同一会话文件发起了真实请求。Release 中的加粗问题已标为完成。

晚间合入的 #729 把消息、大纲、合规报告和工作区文档导出统一到类型化 Profile、请求模型和服务中。Workspace API 与 Service 分开，正式引用、Word 样式、参考模板和 Pandoc 选项集中配置，另加 Profile 等价性和 API 契约测试。部署后的文件树、文件内容、归档下载及实际 Word 产物仍待联合检查。

## 批注交互有了四项明确需求

少坤把界面截图中的问题逐项讲给刘洋。批注要能跳到上一条或下一条，diff 要更易读，评论像 PDF 阅读器一样放在右侧并在正文给选区加下划线或高亮，最后一条批注也要渲染 citation。刘洋当天优先做 DARPA，次日凌晨的 Release 仍把四项列在他名下，均未完成。

## 同步会与团队进展

上午陈泽因材料未备好、10:30 另有会，请少坤和其他人先开 DATGS & RAG 同步会。会议没有留下具体结论。少坤名下的“两个草稿”在 13:16 完成，草稿题目和交付位置未写明。

潘孝权下午报告部署流水线连续失败，怀疑数据库同步脚本，少坤建议交给 Codex 排查，尚无修复或重跑结果。覃梦媛另发布 PR #727，介绍了学术知识加工流程，先确认目标、材料和输出，生成 Codebook 与少量预览，用户确认后批量编码并导出 CSV/XLSX，支持版本管理、校验和断点恢复。

延伸阅读　[当日事实记录](/episodic/2026/09/01/days/facts.md)

[《2026-09-02 当日事实记录》的完整记录与原始材料](/archive/records/episodic/2026/09/02/days/facts.md)
