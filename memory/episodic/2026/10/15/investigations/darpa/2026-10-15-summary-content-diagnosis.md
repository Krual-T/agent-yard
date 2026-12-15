---
type: Research Record
title: DARPA 摘要质量与生成过程诊断
description: DARPA 公告卡片出现索要附件的回复，源于逐文档生成摘要时误读导航文字，保存环节又接受了所有非空输出。对 13,921 份文档扩大检查后，共确认 473 份存在摘要问题，涉及拒答、无依据扩写、截断和事实错误。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/15/investigations/darpa/2026-10-15-summary-content-diagnosis.md
  title: DARPA 摘要质量与生成过程诊断（重写前全文）
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/2026-10-15-summary-content-diagnosis.md"
  title: "DARPA 摘要质量与生成过程诊断 · original-research-record"
- resource: "s3://lifekernel/data/wiki/darpa/research-202610/2026-10-15-summary-review-398.jsonl?versionId=9690eee9-3e22-4f75-81cb-bbe23beb857a"
  title: "逐条英文摘要审计清单"
- resource: "https://www.darpa.mil/about"
  title: "DARPA 介绍"
- resource: "https://www.darpa.mil/work-with-us/communities/industry"
  title: "面向企业的参与方式"
- resource: "https://sam.gov/opportunities"
  title: "SAM.gov 官方说明"
- resource: "s3://lifekernel/data/wiki/darpa/research-202610/2026-10-15-summary-semantic-new-17.json?versionId=c4ea687d-c791-4ce9-a065-59de2083baa1"
  title: "新增 17 份审计清单"
- resource: "s3://lifekernel/data/wiki/darpa/research-202610/2026-10-15-summary-full-coverage.json?versionId=ab132b52-599d-49a4-b9ce-d4e23c6fa292"
  title: "全量覆盖清单"
- resource: "s3://lifekernel/data/wiki/darpa/research-202610/audit_summary_coverage.py?versionId=9631d7b4-899b-4d0a-a19b-ccecc30d90cc"
  title: "DARPA 摘要质量与生成过程诊断 · audit_summary_coverage.py"
- resource: "s3://lifekernel/data/wiki/darpa/research-202610/2026-10-15-summary-semantic-review-results.json?versionId=c55654e0-b7a8-49c3-9b72-c953b2515424"
  title: "统计与确认项证据"
- resource: "s3://lifekernel/data/wiki/darpa/research-202610/2026-10-15-summary-semantic-review-908.jsonl?versionId=3b1e582e-d2e1-4944-8f4d-f7270e3809f9"
  title: "908份逐条判定"
---

# DARPA 摘要质量与生成过程诊断

少坤贴出的 PERFECT Proposers Day 和 N-ZERO Workshop 两条公告，中文摘要都在要求用户提供附件。我核对了存储原件、数据库分块、历史生成记录、Elasticsearch 和后端 `0ee7188`，发现两份公告正文各只有 41 个字符，完整内容就是请读者查看附件。对应 PDF 已另行入库，中英文摘要正常。

### 拒答怎样进入检索结果

当时系统按 document 取材，关联附件没有进入公告页的摘要请求。英文和中文各自从同一份正文生成，模型把“看附件”理解成了对自己的要求，又没有读取附件的工具。两条生成路径都接受非空输出，中文随即标为 `completed`。公告卡片优先取已完成的中文摘要，英文拒答则进入向量索引，中文保存在分块元数据里。

### 从拒答查到事实错误

13,921 份活动摘要中，明确拒答开头命中英文 391 份、中文 85 份，重叠 77 份，并集 399 份。另按英文第一人称开头逐条读了 398 份，全部含拒答或索材，其中 364 份是公告页，34 份是导航性质的附件。正文含 `attached` 的 3,188 份只覆盖其中 245 份。简短公告也可能准确传达延期或新增问答，判断要分别对照正文和两种摘要。

排除已知 405 份后，8 路英文向量检索从 511 份候选中再确认 17 份。随后全库扫描中英文，并让剩余 13,499 份英文摘要全部参与 8 路检索。宽规则另选出 916 份，先确认 8 份，再由 `gpt-6-luna` 分批读完其余 908 份，我复核疑点，新增 38 份实质问题、5 份轻微问题。新增项中有 31 份实质截断、7 份事实或范围错误，二者有重叠。另有生成指令混入中文摘要。历史请求缺少结束原因，截断发生在哪一环仍不清楚。

累计确认 473 份，含轻微项。另列 10 份来源问题，两份 DD Form 254 还需看扫描图才能辨认勾选项。全库完成了筛查，逐项事实核验集中在疑点上。少坤要求先分析，期间没有重写摘要、停用文档或修改服务。

[《DARPA 摘要质量与生成过程诊断》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/15/investigations/darpa/2026-10-15-summary-content-diagnosis.md)
