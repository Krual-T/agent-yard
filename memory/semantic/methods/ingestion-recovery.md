---
type: Method
title: 文档入库失败后从哪一步恢复
description: 从原件、解析结果、检索索引和 Wiki 批次判断 AI4SS 或 DARPA 入库卡在哪里，保留已成功的工作。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:20:00+08:00'
---

# 文档入库失败后从哪一步恢复

我会先找一份失败的文档，沿它的版本往下查。页面上的“失败”常常只描述最后的结果。

## 有正文，搜索却找不到

AI4SS 有一次连 PDF 和 DOCX 都失败了。两份文件已有解析结果，开发环境却缺了检索表和 pg_trgm 扩展。补齐后，我们沿用原来的解析版本重试，索引、导读和 Wiki 都恢复了。[两份原文恢复检索的经过](/episodic/2026/11/24/ai4ss-index.md)

## 能搜索，Wiki 只生成了一部分

蓝藻开题报告卡在第三批，连续三次没通过校验。手动重试时保留成功批次，最后顺利发布。再遇到这种情况，我会先读失败批次的字段错误，确认现场版本支持哪些自动恢复操作。当时改动已经合入开发分支，部署还没跟上。[开题报告第三批怎样恢复](/episodic/2026/11/25/ai4ss-wiki.md)

## 连正文都没有

我会回到文件格式和转换过程。DARPA 的 Office 转换曾在超时后留下子进程，清理后重试能继续推进。最后剩下的一份 IFM 缺少解析器，重复入队也读不出正文。[Office 转换超时的处理](/episodic/2026/10/13/darpa-conversion.md) · [正式批次的验收结果](/semantic/entities/projects/darpa/knowledge/import-status.md)
