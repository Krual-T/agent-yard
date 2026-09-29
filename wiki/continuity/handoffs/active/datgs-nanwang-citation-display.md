---
type: Continuity Handoff
title: DATGS 南网引注标题编码与连续脚注格式
description: 恢复旧测试会话中百分号编码标题及连续引注顿号不上标的排查证据和新版本影响范围
tags: [continuity, datgs, nanwang, citation]
status: draft
generated:
  by: lifekernel-continuity/1
  at: 2026-09-29T22:18:17+08:00
sources:
  - id: encoded-title-thread
    resource: http://39.107.193.134:4520/chat/agent_chat?id=b90b3437-a1aa-4f39-b244-2d96c5ce5c4c&assistant_id=survey
    author: project:datgs-backend
  - id: adjacent-citation-report
    resource: ssh://root@39.107.193.134/srv/nanwang-qa-datgs/runtime/sandboxes/a8b3c543-b6b2-4526-9c4d-6a8e3ada9c4b/outputs/南方电网人工智能+推广优先级专题研究报告.md
    author: project:datgs-backend
---

# DATGS 南网引注标题编码与连续脚注格式

2026-09-29 用户要求排查引注中文显示百分号编码，并补充 Word 截图：正文“强制排序上报”后的脚注 19 和 20 之间出现正文大小的顿号。本轮仅只读调查与内存复现，未改部署、报告或业务代码。

## 环境边界

当前默认测试机已切换为 `47.98.132.245`，但其 `DATGS_C86` 库没有用户提供的 `b90b3437…` 会话，本地文件也未发现该会话。用户明确同意继续查看旧地址。证据来自旧机 `39.107.193.134`，访问时用显式地址与原有 SSH key，不要把默认别名改回旧机。

旧机后端 `southnet-datgs-v7-package-check`，前端 `southnet-frontend-evaluation`；会话根目录 `/srv/nanwang-qa-datgs/runtime/sandboxes/`。新机后端 `datgs-api`，前端 `c86-frontend-southnet-frontend-1`。新旧版本对应引注处理代码仍存在下述缺口，不能认为换机器已修复。

## 标题百分号编码

`b90b3437-a1aa-4f39-b244-2d96c5ce5c4c/outputs/南方电网虚拟电厂规模化发展条件评估专题研究报告.md` 共 88 处 citation。第 14、25、42 处引用同一来源 index 197，其 `title` 为 `final-0508-2026%E7%94%B5...pdf`，解码对应 `final-0508-2026电力市场化改革与电价体系洞察.pdf`。这些引用的 `desc` 是正常中文；并非所有中文字段都被编码。

该会话 `workspace/artifacts/search_records.sqlite3` 以只读模式查询 `web_record.index_number=197`，原始 title 已含同样编码；网页提炼文件、分方向材料、证据综合报告均沿用该标题。

随后按用户要求追查当次达梦工具记录：子会话 `04cefd9f-2905-5d2d-83c4-df9455c5e8e8`（调研执行 Agent）在 public cell position 6055 的 `web_search` 已返回 index 197、上述 PDF URL 和编码标题；输入只有需求响应补贴、广东分时电价、虚拟电厂收益等查询词与 `top_k=20`，并非 AI 提供该标题。6210、6269、6405 的后续检索重复返回相同标题。6406 的 `web_reader` 公开输入为该 PDF URL，输出标题仍编码、状态 success。原始检索摘要已经包含正常中文报告名称《2026 电力市场化改革与电价体系洞察：面向市场参与者的十大趋势》和部分 PDF 正文。

因此已确定：AI 经检索发现 PDF，异常 title 已存在于首次检索工具结果，后续写作沿用；不是前端把正常中文变成编码，也不是写作 Agent 首次编造标题。后端 `search_impl._web_record()` 直接取上游 `item.title`，`_commit_search_results()` 写入来源账本后返回模型。尚未确认搜索服务内部由哪一层用文件名作为标题；“PDF 无标题时按 URL 文件名兜底且未解码”仍是解释性推断，不能写成已查到具体上游代码。

用户曾授权修改百分号编码处理，但随后要求先暂停、查明来源。本次未改业务代码；修复准备阶段发现开发机南网目录已在 `user/tangshaokun/20260929_fix_nanwang_exclusive_tool_retry@86d33ce4`，前端 develop 有既存 `.env.local` 改动，后续不得接管或覆盖。若恢复修复，先重新检查分支与工作树归属。

前端 `src/components/agent-chat/Chat/utils/citationMarkdown.ts` 抽取 title/desc 原文，将 JSON 经 URI 编码与 base64 包装；`ChatMessage.tsx`、`TaskMarkdown.tsx` 和 `WriteCitation.tsx` 解开包装后直接展示 title。实用新部署的编码函数做内存复现：输入正常中文，输出仍正常；输入百分号编码标题，输出仍是编码标题。包装的编码/解码配对正确，但没有对已编码的显示字段做规范化。后端 `server/document/citation_footnotes.py` 的属性解析仅做 HTML entity 解码，导出同样保留编码标题。

建议修复来源标题归一化，并在历史引注的共享解析/显示与导出路径兼容已编码文本；只处理需要展示的文字字段，保留 URL 和来源身份，不对全文重复 URI 解码。

## 19、20 连续引注

截图对应另一会话 `a8b3c543-b6b2-4526-9c4d-6a8e3ada9c4b`，报告为《南方电网人工智能+推广优先级专题研究报告》。原文“刚性约束集中在两处”段落是 `强制排序上报<citation index="159" ... />、<citation index="38" ... />；以及…`，两个来源共同支持前面的表述。顿号是模型写入 Markdown 的正文字符。

实用旧部署 `convert_citation_tags_to_footnotes()` 转换完整报告，得到 `强制排序上报[^19]、[^20]；以及…`，与截图编号精确对应。导出模块 `_ADJACENT_FOOTNOTE_RUN_RE` 仅匹配无任何间隔的 `[^1][^2]`，替换为 `[^1]^,^[^2]`（逗号上标）；不匹配已有顿号/空白的情况，所以原顿号留在正文基线。内存最小复现结果：无分隔的两条引注会插入上标逗号，有顿号的两条仍保留正文顿号。新部署相同函数和正则未变。

建议把纯引注之间的空白、顿号、逗号视作同一连续引用组，统一输出上标分隔符；不能删除分隔后让数字黏成 1920，也不能合并成一条脚注。保留两个不同来源和各自编号，不动引用组外的正文标点。后续修复需覆盖直接相邻、顿号、逗号、空格及组后分号的导出回归，并检查 Word run 的上标属性。
