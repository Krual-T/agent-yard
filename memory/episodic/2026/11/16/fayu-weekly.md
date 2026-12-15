---
type: Note
title: Fayu 周报：2026-11-16 当周
description: 2026年11月16日至22日，少坤完成了 AI4SS Wiki 增量维护、全空间知识图谱和生成控制等改造，前后端 PR 均合入 develop。同期还查明了 DATGS 一份 PPT 上传失败的原因，并梳理了 Wiki 与项目记忆共用存储和检索能力时需要解决的问题。
tags:
- fayu
- weekly-report
- ai4ss
- datgs
- wiki
- knowledge-base
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/fayu/weekly-2026-11-16.md
  title: Fayu 周报：2026-11-16 当周（重写前全文）
- resource: "https://lawftech.feishu.cn/wiki/FbaCwcSiFipz0vkVEQ0c3Y0UnZS"
  title: "公司周报1116至1120，11月23日本人确认草稿后写入汤少坤两栏，revision292回读核对完整"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/1098"
  title: "Wiki增量生成与维护内核，11月17日已合入develop"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1429"
  title: "Wiki图谱、生成控制与表格渲染，11月17日已合入develop"
- resource: "https://applink.feishu.cn/client/chat/open?openChatId=oc_3743f6aa8c6fe6bc563fec5dc2a5a850&position=8058"
  title: "11月19日与陈泽讨论知识库和看板范围，试用与存储观点结合本轮定点读取的同日私聊解释"
- resource: "https://lawftech.feishu.cn/wiki/FbaCwcSiFipz0vkVEQ0c3Y0UnZS#doxcng4hbyoQODchxYFBusZQbQ1"
  title: "1116至1120周报"
---

# Fayu 周报：2026-11-16 当周

## AI4SS 如何在资料变化后维护知识

这周改造的重点是让同一主题的知识随资料增删持续更新。后端 PR 1098 参照 WeKnora，将新资料归入已有主题页，结合全文证据和完整旧正文进行融合，保留人工编辑，并用版本校验处理并发更新。删除资料时撤回其独占贡献，共享页面按剩余资料重建。分块启停通过持久任务传到相关页面。索引失败后的状态处理也得到修复，用户主动要求重建时，任务合批、收尾和重投都会保留这一要求。

目录优先复用已有分类，空目录延后清理。自动补链跳过代码、已有链接、自链和歧义名称，生成后清理失效链接并更新知识导读。生成端还增加了循环、重复和内容异常膨胀检查。

前端 PR 1429 改用全空间图谱接口，解决了只加载部分页面时图谱也随之残缺的问题。图谱区分正文链接与同来源关系，支持概览、邻域查询和跳转。用户可以设置 Wiki 开关、自动生成和专用模型，重建时可选重新解析或复用分块。正文与历史版本统一支持 HTML 和 Markdown 表格。两项 PR 于11月17日合入 `develop`，当周未核实部署版本。

## 审阅发现与后续计划

对照 WeKnora v0.9 的处理流程，发现目录分页会隐藏页面、移动目录会额外产生正文修订、界面缺少搜索入口。静态核查还发现 Agent 版本冲突反馈、全文档案接入和尾章主题覆盖有缺口。少坤试用自建 AurTrace 空间后，与陈泽讨论了跨资料知识完整性、全局后处理，以及 Wiki 与项目记忆如何共用表示、版本控制和检索机制。

下周计划先明确 RAG、Wiki 与项目记忆的复用范围及存储、权限方案，修复界面和冲突恢复问题，再用尾章独有主题、跨资料关联和人工修改案例检验生成与撤回效果，决定全文档案和全局后处理的接入方式，随后拆分工作量与排期。

## DATGS 附件排查

在 prod 和 test 用原件复现后，发现文件内部为 PPTX，后缀却是 `.ppt`，后端在格式校验时拒收，文件本身也没有有效幻灯片正文。真实旧格式 PPT 可以正常转换和解析，给出的处理办法是按实际格式另存并补充有效内容。

少坤确认完整草稿后，我将9项工作和4项计划写入公司周报，回读修订版292时核对了全部正文和6处 PR 链接。

[Wiki增量生成与维护内核，11月17日已合入develop](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/1098) · [Wiki图谱、生成控制与表格渲染，11月17日已合入develop](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1429)

延伸阅读　[WeKnora v0.9生命周期对照与三项界面问题](/episodic/2026/11/17/reviews/datgs/2026-11-17-wiki-v090-review.md) · [prod和test原文件格式校验复现](/semantic/entities/projects/datgs/incidents/ppt-upload-formats.md) · [存储、并发、入库、向量及Agent接口核查](/semantic/entities/projects/datgs/2026-11-19-wiki-storage-ingest-agent/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md) · [Wiki内核实现、六项复审修复及来源生命周期](/semantic/entities/projects/datgs/knowledge-base-v2/wiki-generation-and-concurrency.md)

[《Fayu 周报：2026-11-16 当周》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/fayu/weekly-2026-11-16.md)
