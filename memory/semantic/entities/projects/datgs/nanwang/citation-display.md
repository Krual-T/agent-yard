---
type: Note
title: DATGS 南网引注标题编码与连续脚注格式
description: 南网报告的百分号标题从检索结果进入来源账本，自动补全会反复带回旧值。Word 连续脚注间的正文顿号则来自 Markdown，导出规则漏掉了已有分隔符的情形。
tags:
- datgs
- nanwang
- citation
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/datgs/nanwang/citation-display.md
  title: DATGS 南网引注标题编码与连续脚注格式（重写前全文）
- resource: "http://39.107.193.134:4520/chat/agent_chat?id=b90b3437-a1aa-4f39-b244-2d96c5ce5c4c&assistant_id=survey"
  title: "DATGS 南网引注标题编码与连续脚注格式 · encoded-title-thread"
- resource: "ssh://root@39.107.193.134/srv/nanwang-qa-datgs/runtime/sandboxes/a8b3c543-b6b2-4526-9c4d-6a8e3ada9c4b/outputs/南方电网人工智能+推广优先级专题研究报告.md"
  title: "DATGS 南网引注标题编码与连续脚注格式 · adjacent-citation-report"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/838"
  title: "DATGS 南网引注标题编码与连续脚注格式 · #838"
---

# DATGS 南网引注标题编码与连续脚注格式

### 来源标题为什么反复出现百分号

《南方电网虚拟电厂规模化发展条件评估专题研究报告》的 88 处引注中，第 14、25、42 处共用来源 197。标题解码后为 `final-0508-2026电力市场化改革与电价体系洞察.pdf`，三处说明都是正常中文。

我追到旧测试会话的首次 `web_search`，输入只有查询词和 `top_k=20`，返回的 PDF 标题已经带百分号编码，检索摘要却有正常中文报告名。后续 `web_reader` 也返回编码标题。搜索服务内部是否用未解码的 URL 文件名补标题，尚缺对应实现证据。

来源号在各工作区的 SQLite 账本内分配。网页按规范化 URL 去重，已有非空标题优先保留。`verify_citations` 检查标签、正整数编号、说明和来源是否存在，全部通过后才从账本补全并写回。模型手填标题也会被覆盖，重跑校验仍会得到旧值。前端包装解码和脚注导出都保留了原值。修复宜在入账时规范化显示标题，同时兼容历史引注的展示和导出，保留 URL 与来源身份。

### Word 脚注 19、20 之间的顿号

《南方电网人工智能+推广优先级专题研究报告》中，“强制排序上报”后依次引用来源 159 和 38，模型在两者之间写了顿号。完整报告按出现顺序转换后得到 `强制排序上报[^19]、[^20]；以及…`。导出器只给直接相邻的脚注插入上标逗号，原顿号因此留在正文基线。

建议把引注间的空白、顿号和逗号统一处理为上标分隔符，保留两个编号及组外分号，导出后检查 Word 文本片段的上标属性。

两项显示修复当时均未实施。另交付的 PR #838 同步了引用错误附近各最多 80 字符的反馈、属性换行转义和取消时等待已启动写入结束的保护，48 项测试通过。少坤要求留给他检查，交付时未合并或部署。

[《DATGS 南网引注标题编码与连续脚注格式》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/datgs/nanwang/citation-display.md)
