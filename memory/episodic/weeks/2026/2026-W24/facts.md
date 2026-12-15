---
type: Weekly Fact Record
title: 2026-W24 周事实记录（历史迁移）
description: 从旧周报目录迁入的 2026-W24 最终事实记录
tags: [report, weekly, work, legacy]
status: stable
generated:
  by: lifekernel-legacy-import/1
  at: 2026-08-12T15:42:16+08:00
sources:
  - id: legacy-origin
    resource: legacy://weekly-report/2026-W24/facts
x-lifekernel:
  period: week
  period_id: 2026-W24
  start: 2026-06-08
  end: 2026-06-13
  coverage: legacy
  profile: legacy-import/v1
  migrated_from: 周报/2026-W24/本周事实记录.md
---

# 本周事实记录

> 归档说明: 本文从旧周报目录迁入，正文内容沿用原文，证据路径随归档位置更新。[legacy-origin](legacy://weekly-report/2026-W24/facts)

- [legacy-origin](legacy://weekly-report/2026-W24/facts): 迁移前位置为 `周报/2026-W24/本周事实记录.md`；旧 raw/drafts 未纳入 Git。

> 时间范围: 2026-06-08 ~ 2026-06-13（不含结束日）
> 生成时间: 2026-06-12 19:08
> 说明: 本文只记录可从飞书消息、任务、文档、日历、会议、妙记中追溯的事实，不做主观评价。

## 主题 1: 线上 Langfuse 磁盘与日志治理

### 时间线
- **06-08 17:13** | DATGS开发组 | 汤少坤汇报线上 Langfuse 日志配置改动：处理 ClickHouse 日志膨胀和 MinIO 中 Langfuse ingestion 原始事件长期堆积，根分区恢复到约 45G 可用；改动包含 Docker 日志轮转、ClickHouse 日志 TTL、MinIO lifecycle 和 lifecycle 导入脚本。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W24/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **06-08 17:13** | DATGS开发组 | 汤少坤补充执行过的命令和注意事项：曾尝试给 `opentelemetry_span_log` 配 TTL 导致 ClickHouse 启动失败，已移除该配置并恢复正常；服务状态显示 clickhouse、minio、postgres、redis 等正常。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W24/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)

### 当前状态
- 状态: 已完成
- 结果或产出: 线上日志与对象存储生命周期配置已调整；磁盘占用恢复到可用水平。
- 待跟进: 后续按消息中列出的 `df -h /`、Docker volume、MinIO lifecycle 等命令复查。

## 主题 2: 写作审验智能体与默认助手交付规则

### 时间线
- **06-08 18:19** | DATGS开发组 | 汤少坤向陈泽展示写作审验后的交互形式，讨论是否用“意图澄清”或按点采纳审验结果。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W24/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **06-08 18:22** | DATGS开发组 | 陈泽指出不能把该交互包装成意图澄清，应由主智能体总结报告并输出沈研智能体结论，再询问用户是否继续修改。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W24/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **06-08 22:04** | DATGS开发组 | 汤少坤提交 PR `【Feat】新增默认助手写作审验智能体`，新增 `common/reviewer` 通用审验子智能体、审验 prompt、默认助手写作后审验规则、契约测试，并将 SQLAlchemy 最低版本提升到 2.0.48。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W24/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **06-08 22:14** | DATGS开发组 | 汤少坤报告该 PR 已 merged。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W24/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **06-11 22:09 ~ 22:28** | DATGS开发组 | 陈泽反馈测试环境写作/审验链路异常，汤少坤初步判断像是子智能体幻觉并计划调整 prompt；随后陈泽明确审验报告需要写入，双方澄清 subtask 返回给主智能体的结果只是摘要。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W24/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)；[p2p_陈泽.md](s3://lifekernel/data/legacy/weekly_log/2026-W24/drafts/p2p_%E9%99%88%E6%B3%BD.md)
- **06-11 23:27** | DATGS开发组 | 汤少坤提交 PR `【BugFix】修复写作审验子智能体最终回复输出完整正文问题`，要求写作正文和审验报告落盘，最终回复只返回摘要和路径，并为审验子智能体开放 write/edit 工具。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W24/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **06-12 18:45** | DATGS开发组 | 汤少坤提交并合并 PR `【Opt】优化 Default 写作审验后的正文交付规则`，明确写作、成稿、润色、改写场景应优先返回正文或正式交付物，只有明确审验/评价/找问题时以审验结果为主。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W24/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **06-12 10:22** | Release 文档 | `【Release/0614】优化 DeepAgent & AlgoRAG` 中包含“写作智能体执行完任务后，不需要把报告输出出来，而是做个总结”和“【P0】加入审验智能体”相关条目。
  - 证据: [doc__Release_0614_优化_DeepAgent___AlgoRAG.md](s3://lifekernel/data/legacy/weekly_log/2026-W24/drafts/doc__Release_0614_%E4%BC%98%E5%8C%96_DeepAgent___AlgoRAG.md)

### 当前状态
- 状态: 已完成
- 结果或产出: 写作审验智能体接入、最终回复输出问题修复、Default 写作审验后的交付规则优化均有 PR 和 merged 证据。
- 待跟进: Release 文档仍有专业版幻觉优化、写作智能体总结形式等相关条目，需继续跟进测试反馈。

## 主题 3: Deep Research、并发子智能体与 citation 方案

### 时间线
- **06-09 13:51 ~ 14:05** | 私聊陈泽 | 汤少坤表示先做 DeepResearch，并和陈泽讨论 `nature-skill`、`science skill`、`AutoSci` 等参考方向。
  - 证据: [p2p_陈泽.md](s3://lifekernel/data/legacy/weekly_log/2026-W24/drafts/p2p_%E9%99%88%E6%B3%BD.md)
- **06-09 21:34 ~ 22:52** | 私聊陈泽 | 汤少坤提出 DeepResearch Skill 是否由主智能体使用、是否需要并发子智能体；陈泽提到 Spawn、Fork、Assistant 并行度；汤少坤承诺次日梳理 fork/spawn 及 Codex/Claude 实现。
  - 证据: [p2p_陈泽.md](s3://lifekernel/data/legacy/weekly_log/2026-W24/drafts/p2p_%E9%99%88%E6%B3%BD.md)
- **06-10 11:40** | 私聊陈泽 | 汤少坤梳理 Codex `spawn_agent` 与 `fork_context`、Claude `CLAUDE_CODE_FORK_SUBAGENT` 的差异，并给出来源链接。
  - 证据: [p2p_陈泽.md](s3://lifekernel/data/legacy/weekly_log/2026-W24/drafts/p2p_%E9%99%88%E6%B3%BD.md)
- **06-10 20:53** | DATGS开发组 | 汤少坤描述 citation 索引失效 Bug：搜索结果返回给 Agent 的 citation 索引可能和 `_citations_store` 实际存储索引不一致，重复去重与并发搜索会放大风险。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W24/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **06-10 23:18 ~ 23:29** | 私聊陈泽 | 汤少坤和陈泽继续讨论 citation/save/submit 工具的价值与局限；汤少坤表示暂时不让子智能体和主智能体调用 save/submit，后续考虑落盘证据链。
  - 证据: [p2p_陈泽.md](s3://lifekernel/data/legacy/weekly_log/2026-W24/drafts/p2p_%E9%99%88%E6%B3%BD.md)
- **06-11 16:12** | DATGS开发组 | 汤少坤提交 PR `【Feat】新增 Deep Research 技能并调整资料调研执行链路`，内容包括调整调研子智能体角色、放开并发上限、run 结束后清理 citation 内存状态、补充回归测试；同时指出前端需适配并发逻辑。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W24/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **06-12 16:24 ~ 17:22** | 私聊陈泽 | 汤少坤提出四个 cite 方案，包含 `<cite:N>` 编译、完整 citation 校验、确定性编译校验和 DB 锚点；17:12 留痕确认采用“方案二：直接校验完整 citation”。
  - 证据: [p2p_陈泽.md](s3://lifekernel/data/legacy/weekly_log/2026-W24/drafts/p2p_%E9%99%88%E6%B3%BD.md)
- **06-12 14:38 ~ 14:46** | DATGS开发组 | 陈泽、汤少坤继续讨论通过 spawn 构建智能体、task/spawn 命名及未来模拟场景；汤少坤认为当前形式与 Team 类似。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W24/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **06-12 10:22** | Release 文档 | `【Release/0614】优化 DeepAgent & AlgoRAG` 中列出“新增 Skill DeepResearch for 专业版”“学习现在的并行模式：子任务/子智能体并行、Spawn、subagent、Teams、Fork”等条目。
  - 证据: [doc__Release_0614_优化_DeepAgent___AlgoRAG.md](s3://lifekernel/data/legacy/weekly_log/2026-W24/drafts/doc__Release_0614_%E4%BC%98%E5%8C%96_DeepAgent___AlgoRAG.md)

### 当前状态
- 状态: 推进中
- 结果或产出: Deep Research 技能和调研执行链路已有 PR；citation 方案已在私聊中确认采用方案二。
- 待跟进: citation 方案仍需实现和验证；前端并发展示适配仍有测试反馈。

## 主题 4: 自动撰写下载文件名过长问题

### 时间线
- **06-08 21:37** | 私聊陈泽 | 陈泽反馈自动撰写 workspace 下载文档报错，请汤少坤查看。
  - 证据: [p2p_陈泽.md](s3://lifekernel/data/legacy/weekly_log/2026-W24/drafts/p2p_%E9%99%88%E6%B3%BD.md)
- **06-08 21:54 ~ 21:59** | 私聊陈泽 | 汤少坤定位为文件名过长：任务标题加 `.docx` 后 268 个 UTF-8 字节，超过 Linux 单文件名 255 字节限制；随后通过数据库修改标题，确认下载正常。
  - 证据: [p2p_陈泽.md](s3://lifekernel/data/legacy/weekly_log/2026-W24/drafts/p2p_%E9%99%88%E6%B3%BD.md)
- **06-09 14:20 ~ 14:52** | 私聊陈泽 | 陈泽要求修复超长名称情况，汤少坤说明前端最大长度是 100 但英文容易超过字节限制，最终与陈泽确认后端在下载时按字节数截断。
  - 证据: [p2p_陈泽.md](s3://lifekernel/data/legacy/weekly_log/2026-W24/drafts/p2p_%E9%99%88%E6%B3%BD.md)
- **06-09 15:12** | DATGS开发组 | 汤少坤提交 PR `【BugFix】修复自动撰写下载文件名过长导致导出失败`。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W24/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **06-09 15:15** | DATGS开发组 | 汤少坤报告该 PR 已 merged。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W24/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)

### 当前状态
- 状态: 已完成
- 结果或产出: 文件名过长导致导出失败的问题已定位、临时修复并通过 PR 合并。
- 待跟进: 无明确待跟进。

## 主题 5: 学术版去 R 支持与 SQLAlchemy 兼容性修复

### 时间线
- **06-08 17:28** | DATGS开发组 | 汤少坤记录 SQLAlchemy 2.0.44 在 PostgreSQL JSONB 嵌套取值和 `CAST(... AS JSONB)` 组合下会生成 PostgreSQL 无法解析 SQL；确认 2.0.46 已修复，线上 2.0.48 不复现。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W24/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **06-08 22:04** | DATGS开发组 | 汤少坤在写作审验 PR 中同步将 SQLAlchemy 最低版本提升到 2.0.48。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W24/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **06-09 12:33** | DATGS开发组 | 汤少坤提交 PR `【BugFix】修复学术版绘图输出仍提供 R 实现的问题`，收敛 academic-figure 为 Python-only，删除 R 入口、R 工作流和 R 模板参考文件，并更新契约测试。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W24/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **06-09 12:35** | DATGS开发组 | 汤少坤报告去 R 支持 PR 已 merged。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W24/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **06-08 10:22 / 10:39** | 任务记录 | 本周任务包含“去掉 R 支持，主 Agent 是否知道沙盒环境”和“Draw.io 画图”。
  - 证据: [tasks.md](s3://lifekernel/data/legacy/weekly_log/2026-W24/drafts/tasks.md)

### 当前状态
- 状态: 已完成
- 结果或产出: 学术版绘图去 R 支持已合并；SQLAlchemy 版本下限已提升到 2.0.48。
- 待跟进: Draw.io 绘图仍仅看到任务记录，未看到完成证据。

## 主题 6: GPT/金色版本、专业版与运行中断问题排查

### 时间线
- **06-10 19:06 ~ 20:33** | DATGS开发组 | 陈泽反馈一个问题请汤少坤查看；汤少坤询问是否自动测试后 shutdown，并在 20:34 报告“应该是脏测试数据，删除了”，陈泽回复 ok。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W24/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **06-11 17:05 ~ 17:33** | DATGS开发组 | 陈泽要求测试学术金色版本；潘孝权反馈 GPT 账号挂了、切 key 后恢复。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W24/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **06-11 21:30 ~ 22:09** | DATGS开发组 | 陈泽反馈金色版本上传文档会挂、专业版也有问题，并要求汤少坤查看 datgsdev 链接。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W24/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **06-11 22:37** | DATGS开发组 | 潘孝权基于日志给出结论：21:35 的 run 不是异常结束，21:42 左右有 3 个 deep_agent run 失败，主要是上游流式响应 `incomplete chunked read` 或子任务摘要生成失败；刷新后重连机制没有启用导致后续显示问题。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W24/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **06-11 22:44 ~ 22:45** | DATGS开发组 | 陈泽建议后续补 test case 防止重要功能被误删；潘孝权回复前端已经加了。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W24/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **06-12 11:23 ~ 11:24** | DATGS开发组 | 陈泽反馈有人在问答并贴出显示 bug 链接，汤少坤确认问答结束并报告 merged。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W24/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **06-12 17:32 ~ 17:35** | DATGS开发组 | 汤少坤报告前后端 merged，并继续向潘孝权反馈同一链接中“看起来明显不是同一个智能体”的问题。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W24/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **06-12 10:24 / 10:29** | 任务记录 | 本周任务包含“问答专业版加一个 gpt-image-2 绘图功能”和“【P0】Cite Bug？”。
  - 证据: [tasks.md](s3://lifekernel/data/legacy/weekly_log/2026-W24/drafts/tasks.md)

### 当前状态
- 状态: 推进中
- 结果或产出: 部分前后端变更已有 merged 记录；异常原因中至少一类已定位为上游流式中断和前端重连机制缺失。
- 待跟进: “不是同一个智能体”的显示/状态问题、gpt-image-2 绘图功能、Cite Bug 后续实现仍需跟进。

## 主题 7: Dify 迁移、知识库/量化库与发布文档协作

### 时间线
- **06-09 17:38** | DATGS开发组 | 揭熔阳报告知识库和量化库描述打标 Dify 迁移测试完成，并提交 PR 替换 Dify 工作流为后端原生元数据打标。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W24/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **06-09 17:52 ~ 18:58** | DATGS开发组 | 揭熔阳列出后续 Dify 迁移计划：0611~0615 梳理短篇、长篇撰写逻辑，0616~0619 确定短篇架构并完成迁移，0622~0630 完成长篇迁移；陈泽建议短篇迁移可以作为试水，不必完全按旧逻辑。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W24/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **06-10 16:06 ~ 16:07** | DATGS开发组 | 陈泽反馈知识库权限分配和展示与量化库不一致，并与潘孝权电话沟通。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W24/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **06-12 10:22** | Release 文档 | `【Release/0614】优化 DeepAgent & AlgoRAG` 文档中记录量化库/知识库相关待办：普通用户不展示创建时间/创建人、知识库不依赖 AlgoRAG 步骤调研、打标逻辑由 Dify 转向 DeepAgent/LangGraph 等。
  - 证据: [doc__Release_0614_优化_DeepAgent___AlgoRAG.md](s3://lifekernel/data/legacy/weekly_log/2026-W24/drafts/doc__Release_0614_%E4%BC%98%E5%8C%96_DeepAgent___AlgoRAG.md)
- **06-12 10:22** | Release 文档评论 | 潘孝权和陈泽围绕普通用户是否展示创建人、充值记录名称、量化库被分配场景等进行了评论讨论。
  - 证据: [doc__Release_0614_优化_DeepAgent___AlgoRAG.md](s3://lifekernel/data/legacy/weekly_log/2026-W24/drafts/doc__Release_0614_%E4%BC%98%E5%8C%96_DeepAgent___AlgoRAG.md)

### 当前状态
- 状态: 推进中
- 结果或产出: 知识库/量化库描述打标迁移测试完成并有 PR；后续 Dify 迁移计划已列出。
- 待跟进: 普通用户展示规则、知识库脱离 AlgoRAG、短篇/长篇迁移仍在推进中。

## 零散事实

- **06-09 13:46** | 开发群 | 汤少坤分享 AGENTS.md 中让输出路径前后加空格的 IDE 交互技巧。
  - 证据: [group_开发群.md](s3://lifekernel/data/legacy/weekly_log/2026-W24/drafts/group_%E5%BC%80%E5%8F%91%E7%BE%A4.md)
- **06-09 16:00 ~ 16:01** | 私聊蛋炒饭 | 汤少坤向邓采方分享 AutoSci 和 patent-disclosure-skill 仓库链接。
  - 证据: [p2p_蛋炒饭.md](s3://lifekernel/data/legacy/weekly_log/2026-W24/drafts/p2p_%E8%9B%8B%E7%82%92%E9%A5%AD.md)
- **06-10 10:32 ~ 11:40** | DATGS开发组 | 汤少坤、揭熔阳、陈泽讨论 Kimi、MiniMax、Codex 的并行 UI 和子智能体团队触发方式，包含多张截图。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W24/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **06-12 17:01 / 17:48** | 开发群 | 群内出现周报填写提醒和周报链接。
  - 证据: [group_开发群.md](s3://lifekernel/data/legacy/weekly_log/2026-W24/drafts/group_%E5%BC%80%E5%8F%91%E7%BE%A4.md)

## 数据覆盖与缺口

- 已使用数据源: `drafts/group_*.md`、`drafts/p2p_*.md`、`drafts/doc_*.md`、`drafts/tasks.md`、`drafts/calendar.md`、`drafts/vc.md`、`drafts/minutes.md`、`raw/_meta.json`、`raw_doc_contents.json`、`raw_doc_comments.json`、文档操作 raw JSON。
- 未采集或不可用数据源: `drive +search --deleted-since` 在当前 `lark-cli 1.0.48` 下不可用，`raw_docs_deleted.json` 为空结果；`raw_minutes.json` 未采集到妙记记录；会议搜索输出为 10 条会议显示信息，但脚本汇总处显示 0 条会议记录，需以后核对 `vc +search` 解析逻辑。
- 低置信度记录: 多条图片、文件、Invalid JSON、系统消息仅能证明存在相关素材或异常消息，未在事实中推断图片和文件的具体内容。
