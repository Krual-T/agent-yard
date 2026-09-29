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

2026-09-29 用户要求排查引注中文显示百分号编码，并补充 Word 截图：正文“强制排序上报”后的脚注 19 和 20 之间出现正文大小的顿号。后续按用户要求同步主仓库的引用错误反馈、属性换行转义和取消写入保护，已推送并创建 PR #838；用户要求先自行检查，禁止合并。尚未部署，百分号标题及连续脚注修复仍未实施。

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

## 当前索引、检查与自动补全机制

2026-09-29 实读新测试机 `datgs-api` 容器源码，并与开发机仓库最新 `origin/develop@f0b6c5e0` 对比（已 fetch；本地 develop 仍旧，不以它代表主仓库最新实现）。核心机制相同，但实现并非完全同步：

- 每个 Sandbox 工作区的 `workspace/artifacts/search_records.sqlite3` 保存来源账本；`citation_index` 自增分配来源号。网页按规范化 URL 去重，知识库按 `(kb_id, doc_id)` 去重，论文维护多种身份及归并别名。搜索先入账，再把带 index 的结果返回模型；编号不是全站全局号，也不是最终脚注号。
- `get_search_results(indices)` 从现有账本恢复来源元数据，返回缺失编号；不执行新检索或读取原文。
- 模型可只写 `<citation index="197" desc="该来源支持的事实" />`。`citation_hydration.py` 仅提取 index 和 desc，再从账本重建 title、URL、来源类型等属性；模型手写的 title 同样会被账本值覆盖。
- `verify_citations(file_path)` 检查标签格式、正整数编号、desc 和账本来源存在性；全通过才原子写回补全后的 Markdown，任一错误保留原文件。它不判断来源是否支持论断，也不检测百分号标题或连续引注标点。
- 新部署 policy-research、survey 主 Agent 及相关研究、写作、审阅子 Agent 已配置 verify_citations，提示词要求正式文件完成后调用；不要沿用旧版本“主 Agent 未挂此工具”的结论。工具配置与提示词要求不代表每次运行必然实际调用。
- 公开消息流及结束投影自动补全，完整消息路径对无效引注采用 drop；正式文件走 verify 工具的 error 策略，写作模块阶段/正文提交也有严格补全入口。普通文件 write/edit 本身不保证自动调用检查。
- 导出脚注按文中出现顺序重新编号，来源 index 197 不等于脚注 197；同一来源多次出现仍可产生多个脚注。

主仓库比当前南网多出的相关改进：校验失败给模型返回错误附近文本和引用规则；补全属性时把换行转成 HTML 实体；账本与文件宿主写入通过 `finish_host_write` 在取消时等待实际写入结束；搜索日期元数据有额外兜底。两边脚注转换文件相同。两边都直接采用账本 title，没有百分号解码。

这使编码问题的链路更明确：异常标题在检索入账时已经存在，自动补全会机械回填，而不只是模型自行复制。网页账本更新还优先保留已有非空 title（`row["title"] or incoming["title"]`），后续搜索给出正常标题也不会自动替换旧值。因此单改模型提示词或重新运行 verify 不能修复已有编码标题。百分号编码修复仍未实施。

## 已同步代码，待合并发布

用户随后明确要求同步引用报错反馈和属性换行转义，了解取消保护后又明确要求同步、提交、按 generate-pr Skill 推送并创建 PR，保留给本人检查，不得合并。

- 开发机独立 worktree：`/home/tsk/projects/datgs-backend-nanwang-citations`，分支按 generate-pr Skill 从 `codex/nanwang-citation-feedback` 改名为 `user/tangshaokun/20260929_fix_nanwang_citation_safety`，基于 `origin/nanwang/develop@a63ce26a`。提交 `ba767776`（引用反馈/转义）和 `f169124b`（取消写入保护）均已推送，工作树干净。原南网工作树仍由另一个修复任务使用，未切换或修改。
- 从主仓库复用 `citation_feedback.py`，`verify_citations` 失败时返回每处错误附近各最多 80 字符及统一引用规则；账本读取失败不附正文位置。共享 hydration 渲染属性中的 CR/LF 为 HTML 实体，保证多行来源标题补全后再次校验通过。
- 复用主仓库 6 项引用工具合同测试，并去掉固定自然语言措辞的断言；登记多行补全幂等行为。同步前相关 3 项按预期失败，同步后 6 项通过；所属运行时单元层最终 45 项全通过，Ruff check 通过。格式检查提示 hydration 文件原有一处长行，与本次改动无关，未做无关格式化。南网没有主仓库的 test_governance 脚本，未迁入整套治理框架。
- 验证用主仓库现有 venv 加 uv 临时 minio 依赖，`PYTHONPATH=.` 保证加载新工作树；全层测试用内存环境变量设置假的检索/模型配置和本机拒绝连接端口，未读真实 `.env` 或调用测试库/模型。运行形式为 `UV_PROJECT_ENVIRONMENT=/home/tsk/projects/datgs-backend/.venv uv run --no-sync --with minio python -m pytest -q --tb=short -o "markers=behavior(id): business behavior contract" tests/unit/agent_runtime`，另需 `PLATFORM=datgs`、`ENV=test`、长度至少 32 的假 SEARCH_SERVICE_API_KEY 及非空 DeepSeek 测试配置。
- 同步主仓库 `finish_host_write`，接入来源账本初始化/写入、引用补全回写、正文保存/删除及论文缓存清理/发布。南网没有 data_chart 模块，不引入新功能或写作门禁。取消协程时等待已启动的后台写入结束再传播取消；不是事务回滚，也不会继续生成内容。
- 取消保护新增真实 SQLite 锁等待、文件替换、重复取消回归；主仓库正文取消测试在同步前按预期失败。同步后相关 9 项通过，运行时单元层加 `tests/unit/write/test_workspace_cancellation.py` 共 48 项通过，Ruff check、git diff --check 通过。
- PR [#838](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/838)：`【BugFix】同步南网引用校验反馈、换行转义与取消写入保护`，目标 `nanwang/develop`，创建时 `UNDER_REVIEW`、ahead 2 / behind 0。未合并、部署或重启服务。用户要自行 check，不得自动合并。Codex attach_artifact 不支持此云效 PR URL，已尝试但失败，聊天里保留普通链接。

## 19、20 连续引注

截图对应另一会话 `a8b3c543-b6b2-4526-9c4d-6a8e3ada9c4b`，报告为《南方电网人工智能+推广优先级专题研究报告》。原文“刚性约束集中在两处”段落是 `强制排序上报<citation index="159" ... />、<citation index="38" ... />；以及…`，两个来源共同支持前面的表述。顿号是模型写入 Markdown 的正文字符。

实用旧部署 `convert_citation_tags_to_footnotes()` 转换完整报告，得到 `强制排序上报[^19]、[^20]；以及…`，与截图编号精确对应。导出模块 `_ADJACENT_FOOTNOTE_RUN_RE` 仅匹配无任何间隔的 `[^1][^2]`，替换为 `[^1]^,^[^2]`（逗号上标）；不匹配已有顿号/空白的情况，所以原顿号留在正文基线。内存最小复现结果：无分隔的两条引注会插入上标逗号，有顿号的两条仍保留正文顿号。新部署相同函数和正则未变。

建议把纯引注之间的空白、顿号、逗号视作同一连续引用组，统一输出上标分隔符；不能删除分隔后让数字黏成 1920，也不能合并成一条脚注。保留两个不同来源和各自编号，不动引用组外的正文标点。后续修复需覆盖直接相邻、顿号、逗号、空格及组后分号的导出回归，并检查 Word run 的上标属性。
