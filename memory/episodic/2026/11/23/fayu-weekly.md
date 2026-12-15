---
type: Note
title: Fayu 周报：2026-11-23 当周
description: 2026年11月23日至29日，少坤推进了 AI4SS 共享解析迁入、资料入库与 Wiki 失败恢复、多格式预览和社科知识构建交接。两种社科知识构建方式仍待用同一组长文比较质量与成本。
tags:
- fayu
- weekly-report
- ai4ss
- datgs
- knowledge-base
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/fayu/weekly-2026-11-23.md
  title: Fayu 周报：2026-11-23 当周（重写前全文）
- resource: "https://lawftech.feishu.cn/wiki/DxI2wjCNcif6QHkYAU4cHuzYnee#doxcnmmW5Tk5SLBB1NqTPFaV0lf"
  title: "公司周报《1123–1127》汤少坤一行，正文与计划的权威入口"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/1127"
  title: "AI4SS资料解析及Wiki失败恢复，11月25日合入develop"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1463"
  title: "多格式资料预览及知识素材入口调整，11月25日合入develop"
---

# Fayu 周报：2026-11-23 当周

## 资料解析与失败恢复

AI4SS 迁入共享解析能力后，恢复了两份真实文件的入库，并处理了 Wiki 生成失败批次的续跑。前端补充多格式资料预览，调整了知识素材入口。后端 PR 1127 和前端 PR 1463 于11月25日合入 `develop`，测试环境实际运行的版本还待核对。

## 社科知识如何构建

少坤完成了社科知识构建交接，周末又对照了两种构建方式。当时还没有选定实施方案。下周计划先用同一组社科长文比较两种方式的构建质量和成本，再据此确定首版社科抽取规则，以及摘要工作如何分配。工程验证还要核对测试环境版本，回归测试资料入库和失败续跑，并补充 CSV、Excel 样例。

这份周报包含周末工作。少坤确认提纲后，我将6项工作、3项计划写入公司《1123–1127》周报的“汤少坤”一行，回读修订版198时核对了正文和两个 PR 链接。

[多格式资料预览及知识素材入口调整，11月25日合入develop](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1463) · [AI4SS资料解析及Wiki失败恢复，11月25日合入develop](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/1127)

延伸阅读　[AI4SS社科知识构建交接与解析迁入记录](/semantic/entities/projects/datgs/knowledge-base-v2.md)

[《Fayu 周报：2026-11-23 当周》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/fayu/weekly-2026-11-23.md)
