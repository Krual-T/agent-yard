---
type: Weekly Fact Record
title: 2026-W22 周事实记录（历史迁移）
description: 从旧周报目录迁入的 2026-W22 最终事实记录
tags: [report, weekly, work, legacy]
status: stable
generated:
  by: lifekernel-legacy-import/1
  at: 2026-08-12T15:42:16+08:00
sources:
  - id: legacy-origin
    resource: legacy://weekly-report/2026-W22/facts
x-lifekernel:
  period: week
  period_id: 2026-W22
  start: 2026-05-25
  end: 2026-05-30
  coverage: legacy
  profile: legacy-import/v1
  migrated_from: 周报/2026-W22/本周事实记录.md
---

# 本周事实记录

> 归档说明: 本文从旧周报目录迁入，正文内容保持不变。[legacy-origin](legacy://weekly-report/2026-W22/facts)

- [legacy-origin](legacy://weekly-report/2026-W22/facts): 迁移前位置为 `周报/2026-W22/本周事实记录.md`；旧 raw/drafts 未纳入 Git。

> 时间范围: 2026-05-25 ~ 2026-05-30（不含结束日）
> 生成时间: 2026-05-31 16:04
> 说明: 本文只记录可从飞书消息、任务、文档、日历、会议、妙记中追溯的事实，不做主观评价。

## 主题 1: 后端异步化重构及迁移

### 时间线

- **05-27 21:39** | DATGS开发组 | 陈泽: 询问汤少坤 async 大概什么时候结束，并提到后续还需要聊 nature skill 和 deepresearch skill。
  - 证据: `drafts/group_DATGS开发组.md`
- **05-27 21:40** | DATGS开发组 | 汤少坤: 回复“周五吧估计，现在聊吗”。
  - 证据: `drafts/group_DATGS开发组.md`
- **05-27 21:41** | DATGS开发组 | 陈泽: 回复“做完再聊吧”，并提醒注意 conflict。
  - 证据: `drafts/group_DATGS开发组.md`
- **05-27 21:42** | DATGS开发组 | 汤少坤: 回复“会的”。
  - 证据: `drafts/group_DATGS开发组.md`
- **05-29 10:43** | DATGS开发组 | 汤少坤: 指出某处时区错误，说明传入的都是上海时间。
  - 证据: `drafts/group_DATGS开发组.md`
- **05-29 10:44** | DATGS开发组 | 汤少坤: 继续说明 SQLAlchemy 默认 `DateTime(timezone=False)`，同步链路校验较宽松，传入带时区的上海时间不会报错但会被吞掉，导致数据库时间不带时区。
  - 证据: `drafts/group_DATGS开发组.md`
- **05-29 12:24** | DATGS开发组 | 陈泽: 询问 async 今天能否完成，是否方便先提 PR。
  - 证据: `drafts/group_DATGS开发组.md`
- **05-29 13:41** | DATGS开发组 | 汤少坤: 回复“能 我在网页测试中”。
  - 证据: `drafts/group_DATGS开发组.md`
- **05-29 23:50** | DATGS开发组 | 汤少坤: 提交 PR《【Refactor】后端异步化重构及迁移》，并请潘孝权测试合规模块，说明其他模块已在 Web 页面测试且没有问题。
  - 证据: `drafts/group_DATGS开发组.md`
- **05-31 采集时快照** | Release 文档 | `【Release/0531】优化 DeepAgent & AlgoRAG` 中列出“【P0】数据库异步存储 @汤少坤”。
  - 证据: `drafts/doc__Release_0531_优化_DeepAgent___AlgoRAG.md`

### 当前状态

- 状态: 待测试 / 待确认
- 结果或产出: 已提交《【Refactor】后端异步化重构及迁移》PR；提交前由汤少坤完成部分 Web 页面测试。
- 待跟进: 合规模块测试结果、PR 合入状态、异步化后时区与数据库时间类型问题是否需要进一步修正。

## 主题 2: Codex / DeepAgent 工程经验沉淀

### 时间线

- **05-25 16:25** | 云文档 | 汤少坤创建 `Note: Codex`。
  - 证据: `drafts/doc_Note__Codex.md`
- **05-25 16:32** | 云文档评论 | 汤少坤评论“观察到codex的prompt几乎都是使用类xml形式”。
  - 证据: `drafts/doc_Note__Codex.md`
- **05-25 17:00** | 云文档评论 | 汤少坤针对 Codex CLI 中 MCP 工具枚举顺序影响提示缓存的内容评论“可以排查一下我们有没有这个情况”。
  - 证据: `drafts/doc_Note__Codex.md`
- **05-25 17:02** | 云文档评论 | 汤少坤评论 OpenAI 通过追加新消息而非修改历史消息来保障缓存命中。
  - 证据: `drafts/doc_Note__Codex.md`
- **05-25 17:33** | 云文档评论 | 汤少坤在“Guide the Goal, Not the Path”经验处评论“这个之前开发cei的时候也出现过类似的问题”。
  - 证据: `drafts/doc_Note__Codex.md`
- **05-25 17:58** | 云文档评论 | 汤少坤记录“3-7人团队协作方案”和“维护共同的harness（包括AGENTS.md）”。
  - 证据: `drafts/doc_Note__Codex.md`
- **05-28 14:09** | DATGS开发组 | 汤少坤发送截图并说明“codex也变成分叉的了”。
  - 证据: `drafts/group_DATGS开发组.md`

### 当前状态

- 状态: 推进中
- 结果或产出: 已形成 `Note: Codex` 文档，沉淀 Codex 指令结构、提示缓存、上下文控制、Plan Mode、多智能体编排等观察。
- 待跟进: 是否将这些经验转化为 DeepAgent 的提示词、工具生命周期、团队协作 harness 或缓存命中优化实践，当前没有本周完成证据。

## 主题 3: 计划确认与意图澄清交互优化

### 时间线

- **05-25 15:03** | DATGS开发组 | 陈泽发布 clarification 相关 PR，说明后端统一 structured clarification middleware，支持多题澄清、单选/多选、工具调用 JSON 格式规范，并列出前端需要渲染多题卡、按题目追加“其他”等改动。
  - 证据: `drafts/group_DATGS开发组.md`
- **05-25 15:06** | DATGS开发组 | 陈泽补充说明“其他”选项由前端统一渲染，后端只传业务选项并过滤模型误写的其他选项。
  - 证据: `drafts/group_DATGS开发组.md`
- **05-25 17:30** | DATGS开发组 | 揭熔阳发布“增加计划确认后再执行机制”PR，说明后端新增 `PlanConfirmationMiddleware`，首次调用 `write_todos` 时返回 `plan_confirmation_request`，用户确认后才进入执行，用户修改意见则触发重新生成计划。
  - 证据: `drafts/group_DATGS开发组.md`
- **05-25 18:06** | DATGS开发组 | 汤少坤发送一条无法解析的文本消息。
  - 证据: `drafts/group_DATGS开发组.md`
- **05-25 18:07** | DATGS开发组 | 汤少坤给出交互建议：“不要这样。像Claude code那样，一个横向tab，确认完后下一个”。
  - 证据: `drafts/group_DATGS开发组.md`
- **05-26 20:08** | DATGS开发组 | 陈泽针对多题交互提出“右下角，点击【下一题】”或“选择第一题后，自动跳转到下一题”。
  - 证据: `drafts/group_DATGS开发组.md`
- **05-26 20:30** | DATGS开发组 | 汤少坤建议按钮文案使用“【下一项】”。
  - 证据: `drafts/group_DATGS开发组.md`
- **05-26 20:35** | DATGS开发组 | 潘孝权回复“改了”。
  - 证据: `drafts/group_DATGS开发组.md`

### 当前状态

- 状态: 部分完成 / 待确认
- 结果或产出: 后端计划确认与澄清机制有 PR；前端交互文案“下一项”已被反馈为“改了”。
- 待跟进: 多题卡、横向 tab、自动跳转、前端结构化提交格式是否已完整上线，未见完整验收记录。

## 主题 4: AlgoRAG 搜索超时与知识库解析稳定性

### 时间线

- **05-26 17:12** | DATGS开发组 | 陈泽指出 AlgoRAG 老知识库默认解析是 deepdoc，需要全部改掉，并要求解析加拿大文件。
  - 证据: `drafts/group_DATGS开发组.md`
- **05-26 18:01** | DATGS开发组 | 揭熔阳回复“全都改了，Canada这个解析done”。
  - 证据: `drafts/group_DATGS开发组.md`
- **05-27 11:08** | DATGS开发组 | 陈泽发布排查结论，指出慢点集中在 `/api/v1/search/hybrid_search_batch` 和 `/api/v1/search/fetch_web_content`，外部搜索/网页抓取链路慢，超时实现没有真正快速返回，并列出立即止血、代码修复、搜索 timeout、engine_config 透传、fetch deadline 等建议。
  - 证据: `drafts/group_DATGS开发组.md`
- **05-27 11:33** | DATGS开发组 | 揭熔阳说明知识库解析进度没同步是网络导致，可增加防护。
  - 证据: `drafts/group_DATGS开发组.md`
- **05-27 12:38** | DATGS开发组 | 揭熔阳提交 ragservice PR，增强 progress scheduler 容错能力，Redis lock release 异常不再导致 scheduler 直接退出，并给启动脚本加 supervisor 自动重启。
  - 证据: `drafts/group_DATGS开发组.md`
- **05-27 17:59** | DATGS开发组 | 揭熔阳提交 DATGS 与 ragservice 搜索超时修复 PR，包含 hybrid search 超时后不等待底层线程、外部搜索全超时返回 504、Jina/Metaso 缩短超时、engine_config 参数透传、fetch_web_content 增加整体 deadline，以及 DATGS 不吞非 200 错误、返回 `success=false` 和 `retryable=true`。
  - 证据: `drafts/group_DATGS开发组.md`
- **05-27 18:01** | DATGS开发组 | 陈泽强调“失败时返回 success=false、retryable=true”。
  - 证据: `drafts/group_DATGS开发组.md`

### 当前状态

- 状态: 已推进 / 待验证
- 结果或产出: 知识库解析配置调整和 Canada 文件解析完成；progress scheduler 容错、搜索超时、错误透传相关 PR 已提交。
- 待跟进: 搜索接口线上响应、上游超时可观测性、Agent 对 `retryable=true` 的处理是否完成，未见本周验证闭环。

## 主题 5: 学术版与深度智研 / 撰写问题处理

### 时间线

- **05-25 10:31** | 任务 | 创建任务“学术版测试优化”。
  - 证据: `drafts/tasks.md`
- **05-27 10:26** | 任务 | 创建任务“新增医学数据库”。
  - 证据: `drafts/tasks.md`
- **05-27 10:27** | 任务 | 创建任务“优化现在的学术数据库，open”。
  - 证据: `drafts/tasks.md`
- **05-27 11:00** | 任务 | 创建任务“【P0】撰写有一个 bug”。
  - 证据: `drafts/tasks.md`
- **05-27 22:54** | DATGS开发组 | 陈泽提交 PR，内容包括 expand academic source search、agent tool call/message pairing middleware 修复、require explicit academic source selection。
  - 证据: `drafts/group_DATGS开发组.md`
- **05-29 12:28** | DATGS开发组 | 陈泽提醒读取文件前最好先看文档长度，防止超界。
  - 证据: `drafts/group_DATGS开发组.md`
- **05-29 13:28** | DATGS开发组 | 陈泽提出文件映射问题：用户上传 `Attention is all you need.pdf` 时，需要 alias 让 Agent 知道对应 `Attention is all you need.md`。
  - 证据: `drafts/group_DATGS开发组.md`
- **05-29 13:29** | DATGS开发组 | 揭熔阳回复“这个已经改了”。
  - 证据: `drafts/group_DATGS开发组.md`
- **05-29 16:21** | DATGS开发组 | 陈泽询问 autowrite workspace 中为何还有 145，并请汤少坤帮忙查看。
  - 证据: `drafts/group_DATGS开发组.md`
- **05-29 16:23** | DATGS开发组 | 汤少坤回复题目是“2025年机器人产业竞争力研究”，判断 2025 没问题。
  - 证据: `drafts/group_DATGS开发组.md`
- **05-31 采集时快照** | Release 文档 | `【Release/0531】优化 DeepAgent & AlgoRAG` 中“深度智研（长文撰写）”列有统计字数、低质量信源、审验智能体等待办；“DeepAgent增强”中记录计划收尾、invalid_tool_calls、outputs 读取等建议修复方向。
  - 证据: `drafts/doc__Release_0531_优化_DeepAgent___AlgoRAG.md`

### 当前状态

- 状态: 推进中
- 结果或产出: 学术版相关任务已创建；学术源搜索、工具调用配对、显式信源选择有 PR；文件 alias 问题有“已改”反馈。
- 待跟进: P0 撰写 bug、医学数据库、学术数据库优化、审验智能体和输出文件链路问题是否已全部完成，当前证据不足。

## 主题 6: DATGS 附件上传 V1

### 时间线

- **05-29 17:50** | DATGS开发组 | 揭熔阳发布“DATGS 附件 V1”PR，说明支持 PDF、DOCX、TXT 上传，限制单文件 10MB、单次最多 3 个文件、单 thread 最多 10 个附件、总大小 150MB；上传后保存到 uploads 并同步 OSS，后端生成 Markdown 和 manifest，新增 `agent_sessions_attachment` 表，使用 Celery 异步解析队列。
  - 证据: `drafts/group_DATGS开发组.md`
- **05-29 17:50** | DATGS开发组 | 揭熔阳补充 DATGS 附件模块 V1~V8 规划文档链接。
  - 证据: `drafts/group_DATGS开发组.md`
- **05-29 17:53** | DATGS开发组 | 陈泽询问单次 3 个文件是否太少，是否应调到 10 个；并询问解析未完成时能否问答。
  - 证据: `drafts/group_DATGS开发组.md`
- **05-29 17:58** | DATGS开发组 | 揭熔阳回复单次上传可调高到 10 个；当前简单解析很快，后续加入 MinerU 复杂解析时可考虑“问答但是暂时不出结果”的方案。
  - 证据: `drafts/group_DATGS开发组.md`
- **05-29 18:07** | DATGS开发组 | 陈泽梳理两种流程：上传后后台自动解析、用户提问等待解析完成；或用户提问后后台开始解析并等待完成，再询问当前属于哪一种。
  - 证据: `drafts/group_DATGS开发组.md`
- **05-31 采集时快照** | Release 文档 | `【Release/0531】优化 DeepAgent & AlgoRAG` 中列出“[P0]附件”，记录上传解析为 Markdown 文件、隐藏知识库属性、MinerU 可返回 Markdown、摆脱对 AlgoRAG 依赖等方向。
  - 证据: `drafts/doc__Release_0531_优化_DeepAgent___AlgoRAG.md`

### 当前状态

- 状态: 推进中 / 待方案确认
- 结果或产出: 附件上传 V1 PR 和分阶段规划文档已出现；核心能力包括上传、OSS 同步、Markdown/manifest 生成、附件状态和 Celery 异步解析。
- 待跟进: 单次上传数量、解析触发时机、复杂解析下用户等待体验、是否展示解析内容、知识库隐藏策略仍需确认。

## 主题 7: 会话分组、用户列表和前端细节优化

### 时间线

- **05-26 16:41** | DATGS开发组 | 陈泽要求权限方案加搜索框，并说明不好搜东西。
  - 证据: `drafts/group_DATGS开发组.md`
- **05-26 16:43** | DATGS开发组 | 陈泽补充按更新时间排序。
  - 证据: `drafts/group_DATGS开发组.md`
- **05-26 17:08** | DATGS开发组 | 陈泽指出不能显示邮箱，否则其他平台看到会尴尬，并再次强调最新更新时间排序。
  - 证据: `drafts/group_DATGS开发组.md`
- **05-27 21:29** | DATGS开发组 | 陈泽询问文件夹下 thread_id 是否来自 `api/agent-sessions/folders`，并说明数据库 folders 有数据但接口没有 folders 数据。
  - 证据: `drafts/group_DATGS开发组.md`
- **05-27 21:35** | DATGS开发组 | 陈泽判断这不是前端问题，应该是后端问题。
  - 证据: `drafts/group_DATGS开发组.md`
- **05-27 21:42** | DATGS开发组 | 陈泽指出 `/agent-sessions/folders` 只查 `agent_session_folder` 表。
  - 证据: `drafts/group_DATGS开发组.md`
- **05-27 21:45** | DATGS开发组 | 陈泽说明目前走的是 `/agent-sessions/threads`，返回所有 thread 且每个 thread 带 `folder_id`，并评价设计奇怪。
  - 证据: `drafts/group_DATGS开发组.md`
- **05-28 14:28** | DATGS开发组 | 潘孝权提交“会话分组列表懒加载”PR。
  - 证据: `drafts/group_DATGS开发组.md`
- **05-29 20:24** | DATGS开发组 | 潘孝权提交优化混合智研对话 Word 下载格式、优化学术版产物未进入 outputs、解决子智能体超时终止、用户列表搜索匹配错误等 PR。
  - 证据: `drafts/group_DATGS开发组.md`
- **05-29 20:46** | DATGS开发组 | 陈泽回复“没人用就合入吧”。
  - 证据: `drafts/group_DATGS开发组.md`
- **05-29 20:48** | DATGS开发组 | 汤少坤回复“merge了”。
  - 证据: `drafts/group_DATGS开发组.md`

### 当前状态

- 状态: 部分完成
- 结果或产出: 会话分组懒加载、用户列表搜索匹配、学术版 outputs、子智能体超时终止等有 PR；至少一批 PR 已合并。
- 待跟进: folder 接口设计与后端返回逻辑是否重构完成，当前未见明确闭环。

## 零散事实

- **05-25 10:00** | 日历 | 参加或被安排 `DATGS & RAG 同步会`。
  - 证据: `drafts/calendar.md`
- **05-25 10:30** | 日历 | 参加或被安排 `darpa`。
  - 证据: `drafts/calendar.md`
- **05-25 14:42** | DATGS开发组 | 陈泽 @汤少坤 等同步“停止更好”，上下文依赖图片，文字证据不足。
  - 证据: `drafts/group_DATGS开发组.md`
- **05-25 14:11 ~ 14:14** | 私聊蛋炒饭 | 邓采方发送表情和图片，内容无法从草稿判断。
  - 证据: `drafts/p2p_蛋炒饭.md`
- **05-25 16:33 ~ 16:56** | 开发群 | 刘洋反馈 Codex 未回复后恢复，原因是 tz 被刷了 400+G 流量，随后暂停并恢复。
  - 证据: `drafts/group_开发群.md`
- **05-25 10:40 ~ 11:28** | 私聊陈泽 | 汤少坤询问 v4 永久 2.5 折后后台价格是否需要改，陈泽回复“不改，就这样吧”，汤少坤确认。
  - 证据: `drafts/p2p_陈泽.md`
- **05-26 17:23** | 任务 | 创建任务“吸收经验”。
  - 证据: `drafts/tasks.md`
- **05-27 10:00** | 日历 | 参加或被安排 `DATGS & RAG 同步会`。
  - 证据: `drafts/calendar.md`
- **05-29 08:58** | 私聊陈泽 | 汤少坤因“老师找”说明“会先不开了”，陈泽回复“没事，去吧”。
  - 证据: `drafts/p2p_陈泽.md`
- **05-29 10:00** | 日历 / 会议记录 | `DATGS & RAG 同步会`，会议记录显示关联 `【Release/0531】优化 DeepAgent & AlgoRAG` 和 `DATGS 附件模块分阶段技术方案`。
  - 证据: `drafts/calendar.md`, `drafts/vc.md`
- **05-29 17:00 ~ 17:03** | 开发群 | 群里出现周报填写提醒和周报链接。
  - 证据: `drafts/group_开发群.md`
- **05-29 23:54** | 私聊陈泽 | 汤少坤发送“流畅”和表情，缺少上下文。
  - 证据: `drafts/p2p_陈泽.md`

## 数据覆盖与缺口

- 已使用数据源: `drafts/group_DATGS开发组.md`、`drafts/group_开发群.md`、`drafts/p2p_陈泽.md`、`drafts/p2p_蛋炒饭.md`、`drafts/tasks.md`、`drafts/calendar.md`、`drafts/vc.md`、`drafts/minutes.md`、`drafts/doc_Note__Codex.md`、`drafts/doc__Release_0531_优化_DeepAgent___AlgoRAG.md`、`raw/_meta.json`、`raw/raw_tasks.json`。
- 未采集或不可用数据源: 妙记为空；视频会议记录只有 display_info，缺少逐字稿和会议纪要；部分图片、语音、文件内容未解析。
- 低置信度记录: 纯图片、表情、`[Invalid text JSON]`、`[Invalid image JSON]`、文件消息和截图中的细节未做内容推断。
- 范围说明: 文档草稿中有 2026-05-31 的编辑和评论记录，超出本周范围，本文未将其作为本周事实结论，仅在数据覆盖中保留来源说明。
