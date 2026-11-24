---
type: Weekly Fact Record
title: 2026-W23 周事实记录（历史迁移）
description: 从旧周报目录迁入的 2026-W23 最终事实记录
tags: [report, weekly, work, legacy]
status: stable
generated:
  by: lifekernel-legacy-import/1
  at: 2026-08-12T15:42:16+08:00
sources:
  - id: legacy-origin
    resource: legacy://weekly-report/2026-W23/facts
x-lifekernel:
  period: week
  period_id: 2026-W23
  start: 2026-06-01
  end: 2026-06-06
  coverage: legacy
  profile: legacy-import/v1
  migrated_from: 周报/2026-W23/2026-W23/本周事实记录.md
---

# 本周事实记录

> 归档说明: 本文从旧周报目录迁入，正文内容保持不变。[legacy-origin](legacy://weekly-report/2026-W23/facts)

- [legacy-origin](legacy://weekly-report/2026-W23/facts): 迁移前位置为 `周报/2026-W23/2026-W23/本周事实记录.md`；旧 raw/drafts 未纳入 Git。

> 时间范围: 2026-06-01 ~ 2026-06-06（不含结束日）
> 生成时间: 2026-06-05 18:11
> 当前用户: 汤少坤
> 说明: 本文只记录可从飞书消息、任务、文档、日历、会议、妙记中追溯的事实，不做主观评价。聊天中出现的管理员密码已脱敏处理。

## 主题 1: RAG 检索故障、网络代理与搜索兜底

### 时间线

- **06-01 23:01** | DATGS开发组 | 汤少坤: 发现 RAG 挂了并表示会重启。
  - 证据: `drafts/group_DATGS开发组.md`
- **06-01 23:25 ~ 23:29** | DATGS开发组 | 汤少坤: 反馈 RAG 无法使用 Codex，检索处于挂掉状态；随后定位到批量超时配置问题，指出 `_HYBRID_BATCH_TASK_TIMEOUT = 20 秒` 小于单查询超时 `_ENGINE_SINGLE_QUERY_TIMEOUT = 90 秒`，并结合日志说明 5 个 query 并发时整体卡在 20 秒超时。
  - 证据: `drafts/group_DATGS开发组.md`
- **06-01 23:31 ~ 23:48** | DATGS开发组 | 陈泽、揭熔阳、汤少坤: 讨论 VPN、外网搜索、国内密塔搜索兜底等因素；揭熔阳建议增加国内搜索兜底，陈泽确认已有相关能力。
  - 证据: `drafts/group_DATGS开发组.md`
- **06-02 00:04 ~ 00:49** | DATGS开发组 | 汤少坤和陈泽继续排查代理模式；汤少坤建议关闭 TUN、请求时设置代理端口，陈泽反馈 TUN 打开后服务恢复。
  - 证据: `drafts/group_DATGS开发组.md`
- **06-02 23:29 ~ 23:40** | 私聊陈泽 | 汤少坤和陈泽讨论新 VPN 状态，汤少坤反馈“一个错误没有”，陈泽说明设置了故障处理模式。
  - 证据: `drafts/p2p_陈泽.md`
- **06-03 00:02 ~ 00:25** | DATGS开发组 | 揭熔阳反馈 web search 已从 AlgoRAG 解耦并测试成功；陈泽表示先不部署，因为 DATGS 服务器没有 VPN。
  - 证据: `drafts/group_DATGS开发组.md`

### 当前状态

- 状态: 推进中
- 结果或产出: 已定位过 RAG 检索批量超时和代理/TUN 相关问题；web search 从 AlgoRAG 解耦测试成功，但 DATGS 服务器无 VPN 导致当时未部署。
- 待跟进: 搜索兜底、代理配置、部署环境网络依赖仍需结合后续发版验证。

## 主题 2: 自动撰写回调、取消重试与 Celery 异步稳定性修复

### 时间线

- **06-02 09:58 ~ 09:59** | DATGS开发组 | 陈泽@汤少坤反馈文章撰写回调有问题，统计没有完成，并判断问题从 5 月 31 日开始出现。
  - 证据: `drafts/group_DATGS开发组.md`
- **06-02 10:47** | DATGS开发组 | 汤少坤回复“这个我修复了”。
  - 证据: `drafts/group_DATGS开发组.md`
- **06-02 22:44** | DATGS开发组 | 汤少坤提交 PR: `【BugFix】修复自动撰写取消重试导致的代际串扰和 Celery 异步连接异常`。
  - 证据: `drafts/group_DATGS开发组.md`
- **06-02 23:02 ~ 23:03** | DATGS开发组、私聊陈泽 | 陈泽说明“现在可以发，明早不要发”；汤少坤在私聊确认“不发版”口径后表示“一会我自己合”。
  - 证据: `drafts/group_DATGS开发组.md`; `drafts/p2p_陈泽.md`
- **06-02 23:08 ~ 23:14** | DATGS开发组 | 汤少坤说明修复背景：并发取消和重试导致字段更新顺序错乱、数据库状态错误；强制杀死 Celery 子进程会导致 worker 失联；修复思路改为任务内部检查任务轮次、加锁，并用 Redis 命名空间和 guard task 处理取消语义。
  - 证据: `drafts/group_DATGS开发组.md`
- **06-05 16:48** | 任务 | 创建任务“加入审验智能体，写作完了需要去审查和润色，不断打磨。”
  - 证据: `drafts/tasks.md`; `raw/raw_tasks.json`

### 当前状态

- 状态: 已完成 / 推进中
- 结果或产出: 自动撰写回调问题已有修复反馈，并提交取消重试与 Celery 异步连接异常相关 PR；审验智能体仍以任务形式进入后续打磨。
- 待跟进: 审验智能体接入后的审查、润色效果需要后续验证。

## 主题 3: DeepAgent 附件模块与会话 assistant_id 一致性

### 时间线

- **06-01 10:00 ~ 10:30** | 日历 | 参加 `DATGS & RAG 同步会`。
  - 证据: `drafts/calendar.md`
- **06-01 10:02** | DATGS开发组 | 陈泽分享 `【Release/0607】优化 DeepAgent & AlgoRAG` 文档链接。
  - 证据: `drafts/group_DATGS开发组.md`
- **06-01 10:20** | 云文档 | `DATGS 附件模块V1~V8规划` 被打开；当前快照显示 V1 已实现上传、列表、详情、重新解析、下载接口，支持 PDF/DOCX/TXT，解析链路使用 PyMuPDF、python-docx、TXT reader，并接入 Celery 异步解析队列。
  - 证据: `drafts/doc_DATGS_附件模块V1_V8规划.md`
- **06-01 17:57 ~ 17:58** | DATGS开发组 | 揭熔阳指出附件 read 场景中 text 需要隐藏，并需要附件图标。
  - 证据: `drafts/group_DATGS开发组.md`
- **06-01 15:39 ~ 16:29** | DATGS开发组 | 陈泽要求记录一个 bug，并随后 @潘孝权 提出两项改动：都改成专业版，新建聊天逻辑和 DATGS 保持一致。该记录包含图片证据，图片具体内容未在本文推断。
  - 证据: `drafts/group_DATGS开发组.md`
- **06-02 21:10** | DATGS开发组 | 揭熔阳提交 PR `fix(agent-sessions): keep thread assistant for existing chats (#540)`，说明已有会话继续运行时 `assistant_id` 可能被覆盖，导致 prompt、工具白名单、subagent、uploads/workspace/outputs 文件空间错位；第三次复现发生在 2026-06-01 19:40-19:42，表现为附件上传成功但 Agent 读不到附件。
  - 证据: `drafts/group_DATGS开发组.md`
- **06-02 22:02 ~ 22:04** | DATGS开发组 | 汤少坤追问问题出现原因，并提出前端可能也需要修改，否则页面可能报错。
  - 证据: `drafts/group_DATGS开发组.md`
- **06-04 11:07 ~ 14:58** | DATGS开发组 | 揭熔阳说明附件问题在 #540 中处理，存在代码冲突；随后补充新对话和已有会话的上传附件逻辑：新对话先创建 `upload_session_id`，发送第一条消息时绑定正式 thread；已有会话继续使用 thread 附件接口。
  - 证据: `drafts/group_DATGS开发组.md`
- **06-04 22:51** | DATGS开发组 | 揭熔阳提交 PR `将附件绑定到用户消息并更新相关测试 (#545)`，说明用于回显的附件信息放在 user message 的 `attachments` 字段中，包含附件 id、名称、MIME、大小、解析状态和下载 URL。
  - 证据: `drafts/group_DATGS开发组.md`
- **06-05 10:54 ~ 11:14** | DATGS开发组 | 汤少坤复现“子智能体的 skill 配置不生效”，描述为子智能体使用主智能体 skill 目录而非自己的目录；随后建议“改成 sandbox 做集合，prompt 保持不动”。
  - 证据: `drafts/group_DATGS开发组.md`
- **06-05 17:47 ~ 17:48** | DATGS开发组 | 汤少坤提交 PR `【Feat】增强智能体学术写作与画图能力`，其中包含“修复子智能体技能未挂载到共享沙箱的问题”，随后反馈 merged。
  - 证据: `drafts/group_DATGS开发组.md`

### 当前状态

- 状态: 已完成 / 推进中
- 结果或产出: #540、#545 和 #546 覆盖了 assistant_id 一致性、附件绑定回显、子智能体 skill 共享沙箱挂载等问题；部分 PR 已有 merged 反馈。
- 待跟进: 新旧会话附件路径、前端回显、子智能体 skill 挂载仍需在后续测试中确认稳定性。

## 主题 4: 学术写作、画图技能与模型配置优化

### 时间线

- **06-04 20:51 ~ 21:48** | 私聊陈泽 | 汤少坤与陈泽讨论模型成本和效果，汤少坤认为 V4 pro“好用又便宜”，并建议把子智能体换成 V4 pro；随后检查到部分配置已是 `inherit`。
  - 证据: `drafts/p2p_陈泽.md`
- **06-04 23:48** | 私聊陈泽 | 汤少坤说明已优化写作 skill，并加入学术专用绘图技能，计划后续慢慢吸收到 data-viz。
  - 证据: `drafts/p2p_陈泽.md`
- **06-05 14:59 ~ 15:22** | DATGS开发组 | 陈泽分享 GPT 5.5 与 deepseek v4 写作效果对比，汤少坤反馈“左边好一点，像摘要”。
  - 证据: `drafts/group_DATGS开发组.md`
- **06-05 17:47** | DATGS开发组 | 汤少坤提交 PR `【Feat】增强智能体学术写作与画图能力`，内容包括新增 `academic-figure` 学术画图技能、增强学术写作技能资料结构、修复子智能体技能未挂载到共享沙箱、补充仓库地图与反模式文档入口。
  - 证据: `drafts/group_DATGS开发组.md`
- **06-05 17:47 ~ 17:53** | DATGS开发组 | 陈泽提出“不要 R”；汤少坤说明会记录并准备统一改，随后指出当前输出已经出现 Python/R，后续需要加约束。
  - 证据: `drafts/group_DATGS开发组.md`
- **06-05 17:54 ~ 17:55** | DATGS开发组 | 陈泽要求帮忙加一个后续用 drawio 绘图的 task，汤少坤回复确认。
  - 证据: `drafts/group_DATGS开发组.md`
- **06-05 17:58** | 云文档 | 汤少坤编辑并评论 `【Release/0607】优化 DeepAgent & AlgoRAG`；当前快照中 `DeepAgent增强`、`专业版`、`学术版` 小节包含新增 Skill DeepResearch、问答专业版绘图、专业版用 drawio 绘图、学术版测试优化、去掉 R 支持等待办。
  - 证据: `drafts/doc__Release_0607_优化_DeepAgent___AlgoRAG.md`

### 当前状态

- 状态: 推进中
- 结果或产出: 学术写作与画图能力增强 PR 已提交并 merge；去掉 R 支持、drawio 绘图、data-viz 吸收仍是后续待办。
- 待跟进: 统一约束画图后端、补充 drawio 任务、验证学术写作和画图技能效果。

## 主题 5: 引号、工具调用解析和 DOCX 导出问题

### 时间线

- **06-04 17:23** | DATGS开发组 | 揭熔阳提交 PR `修复CJK引号规范化以改进docx导出功能 (#543)`，说明下载回答或 workspace output 里的 Markdown 为 DOCX 时存在引号问题；修复是在导出 Word 前增加中文正文引号归一化，并跳过代码块、行内代码、HTML tag、JSON-like 字段，同时关闭 Pandoc smart quotes 推断。
  - 证据: `drafts/group_DATGS开发组.md`
- **06-05 10:20 ~ 10:29** | DATGS开发组 | 陈泽和汤少坤讨论流式返回中双引号未转义问题；汤少坤判断是“一带一路”带双引号未转义，并在 10:29 反馈“fix了”。
  - 证据: `drafts/group_DATGS开发组.md`
- **06-05 17:04 ~ 17:12** | DATGS开发组 | 陈泽再次提到引号问题并 @揭熔阳；揭熔阳反馈昨天下午已修好；陈泽追问撰写下载是否有类似问题。
  - 证据: `drafts/group_DATGS开发组.md`
- **06-03 10:15** | 云文档 | `【Release/0531】优化 DeepAgent & AlgoRAG` 当前快照记录了多一个引号导致工具调用解析失败、`invalid_tool_calls` 未转失败状态或自动修复重试的问题，并给出“修复重试”的建议方向。
  - 证据: `drafts/doc__Release_0531_优化_DeepAgent___AlgoRAG.md`

### 当前状态

- 状态: 推进中
- 结果或产出: DOCX 导出引号规范化已有 PR；流式返回双引号问题已有修复反馈。
- 待跟进: 撰写下载是否仍存在类似引号问题待确认；工具调用解析失败后的自动修复/重试仍需看后续实现证据。

## 主题 6: Codex 运行稳定性与团队配置约定

### 时间线

- **06-01 10:17 ~ 10:48** | DATGS开发组 | 汤少坤建议 DATGS 开发最后 review 时让 AI 参考 `docs/guides/ASYNC_REFACTOR_ANTI_PATTERNS.md`，并说明 `.codex/AGENTS.md` 可放项目 map 加入 git、团队共同维护；陈泽追问 `.codex` 是否被 ignore，以及是否分享异步编程。
  - 证据: `drafts/group_DATGS开发组.md`
- **06-01 13:44 ~ 13:45** | DATGS开发组 | 汤少坤回复 `.codex` 可从 ignore 中移除，并表示异步编程分享下周再说。
  - 证据: `drafts/group_DATGS开发组.md`
- **06-04 13:43 ~ 18:57** | 开发群 | 刘洋提醒维护 Codex；陈泽、王岚鑫、揭熔阳、汤少坤讨论 Codex 连接不稳定、第五轮才回复、代理/TUN 和 `supports_websockets = false` 配置。
  - 证据: `drafts/group_开发群.md`
- **06-05 09:09 ~ 09:11** | 开发群 | 王岚鑫补充 OpenAI/Codex 连接可能先尝试直连，直连不通后降级到 HTTPS 代理，建议在 env 或 config 中写死代理。
  - 证据: `drafts/group_开发群.md`
- **06-05 17:47** | DATGS开发组 | 汤少坤在 #546 中补充仓库地图与反模式文档入口，作为团队协作辅助。
  - 证据: `drafts/group_DATGS开发组.md`

### 当前状态

- 状态: 推进中
- 结果或产出: 团队已讨论 Codex/AGENTS 维护方式、反模式文档入口和连接配置；#546 包含仓库地图与反模式文档入口。
- 待跟进: Codex app 连接稳定性、代理配置和团队 review 规范需要继续验证和沉淀。

## 主题 7: RAG/MinerU 长文档解析与 overlap 调研

### 时间线

- **06-01 10:30 ~ 11:00** | 日历 | 参加 `darpa` 日程。
  - 证据: `drafts/calendar.md`
- **06-03 10:00 ~ 10:30** | 日历/会议 | 参加 `DATGS & RAG 同步会`；对应会议记录显示关联 `【Release/0531】优化 DeepAgent & AlgoRAG`。
  - 证据: `drafts/calendar.md`; `drafts/vc.md`
- **06-03 12:12** | DATGS开发组 | 王岚鑫分享 `overlap架构计划` 文档链接并 @揭熔阳、陈泽。
  - 证据: `drafts/group_DATGS开发组.md`
- **06-05 18:04** | 云文档 | `0601 🛹0605 🍃` 当前快照记录了 AlgoRAG/RAGFlow 长文档解析任务拆分与 overlap 方案调研、Oxford 981 页 PDF 性能测试、双服务器四端口 MinerU pipeline 测试链路、小 PDF 上传优化、以及解析瓶颈从上传传输转移到 MinerU pipeline 服务端解析。
  - 证据: `drafts/doc_0601__0605__.md`

### 当前状态

- 状态: 推进中
- 结果或产出: 已有 RAGFlow overlap、981 页 PDF、MinerU pipeline 与小 PDF 上传优化的调研记录。
- 待跟进: 当前文档只有快照证据，具体本周新增过程和最终方案仍需后续会议纪要或编辑历史补强。

## 零散事实

- **06-01 11:37** | 任务 | 创建任务 `【P0】Bug fix`。
  - 证据: `drafts/tasks.md`; `raw/raw_tasks.json`
- **06-03 14:35** | DATGS开发组 | 汤少坤回复 `merged`，上下文为陈泽和潘孝权分享多个 datgs-backend PR 链接。
  - 证据: `drafts/group_DATGS开发组.md`
- **06-03 11:20** | DATGS开发组 | 潘孝权提交 PR，内容包括混合智研会话搜索使用字符集拆分匹配，以及 deep_agent 支持用户消息编辑重跑并保留版本。
  - 证据: `drafts/group_DATGS开发组.md`
- **06-04 16:57** | DATGS开发组 | 揭熔阳询问量化库是否改成数据库，陈泽回复“嗯嗯”。
  - 证据: `drafts/group_DATGS开发组.md`
- **06-04 19:30** | DATGS开发组 | 潘孝权提交 PR #544，包含知识库用户与 ALGORAG 用户映射处理、变更数据结构强调子智能体任务提示、写作专家/调研专家标题层级规范。
  - 证据: `drafts/group_DATGS开发组.md`
- **06-05 13:29** | DATGS开发组 | 陈泽发布箴研/DATGS SuperAdmin 密码变更信息；密码原文已脱敏，不在本文记录。
  - 证据: `drafts/group_DATGS开发组.md`
- **06-05 16:47 ~ 17:02** | 私聊陈泽/会议 | 陈泽询问是否方便 call，汤少坤确认不需要电脑则可以 call；视频会议记录出现 `陈泽 今天 16:59 | ID: 114 107 393`。
  - 证据: `drafts/p2p_陈泽.md`; `drafts/vc.md`
- **06-05 17:00 ~ 17:03** | 开发群 | 群内机器人和揭熔阳提醒填写周报，并分享周报链接。
  - 证据: `drafts/group_开发群.md`
- **06-05 17:55 ~ 17:58** | 云文档 | 汤少坤打开、编辑并评论 `【Release/0607】优化 DeepAgent & AlgoRAG` 文档；同日开发群出现周报填写提醒，说明 Release 文档和周报协作在周五集中推进。
  - 证据: `drafts/doc__Release_0607_优化_DeepAgent___AlgoRAG.md`; `drafts/group_开发群.md`

## 数据覆盖与缺口

- 已使用数据源: `drafts/group_DATGS开发组.md`、`drafts/group_开发群.md`、`drafts/p2p_陈泽.md`、`drafts/tasks.md`、`drafts/calendar.md`、`drafts/vc.md`、`drafts/doc__Release_0607_优化_DeepAgent___AlgoRAG.md`、`drafts/doc__Release_0531_优化_DeepAgent___AlgoRAG.md`、`drafts/doc_DATGS_附件模块V1_V8规划.md`、`drafts/doc_0601__0605__.md`、`raw/_meta.json`、`raw/raw_tasks.json`。
- 未采集或不可用数据源: `drafts/minutes.md` 显示妙记 0 条；`raw_p2p_蛋炒饭.json` 对应私聊 0 条；文档正文未找到上一份可比对快照，不能精确判断本周新增内容。
- 低置信度记录: 多条图片、文件、无效 JSON、系统消息无法直接判断内容，只在与主题上下文强相关时记录“出现相关素材”，未推断图片或文件具体含义。
