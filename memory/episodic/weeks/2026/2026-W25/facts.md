---
type: Weekly Fact Record
title: 2026-W25 周事实记录（历史迁移）
description: 从旧周报目录迁入的 2026-W25 最终事实记录
tags: [report, weekly, work, legacy]
status: stable
generated:
  by: lifekernel-legacy-import/1
  at: 2026-08-12T15:42:16+08:00
sources:
  - id: legacy-origin
    resource: legacy://weekly-report/2026-W25/facts
x-lifekernel:
  period: week
  period_id: 2026-W25
  start: 2026-06-15
  end: 2026-06-20
  coverage: legacy
  profile: legacy-import/v1
  migrated_from: 周报/2026-W25/本周事实记录.md
---

# 本周事实记录

> 归档说明: 本文从旧周报目录迁入，正文内容沿用原文，证据路径随归档位置更新。[legacy-origin](legacy://weekly-report/2026-W25/facts)

- [legacy-origin](legacy://weekly-report/2026-W25/facts): 迁移前位置为 `周报/2026-W25/本周事实记录.md`；旧 raw/drafts 未纳入 Git。

> 时间范围: 2026-06-15 ~ 2026-06-20（不含结束日）
> 生成时间: 2026-06-19 21:14
> 当前用户: 汤少坤
> 说明: 本文只记录可从飞书消息、任务、文档、日历、会议、妙记中追溯的事实，不做主观评价。图片、语音、文件内容无法从文本判断时不推断其含义。

## 主题 1: DeepAgent 引用记录、引用校验与 Skill 泄漏修复

### 时间线
- **06-15 15:07** | DATGS开发组 | 汤少坤提出 Skill 是否应暴露内部 prompt，并判断“应该不要”；随后在 15:10 反馈搜索异常，在 15:11 记录为 bug。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W25/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **06-15 16:21** | 私聊-潘孝权 | 汤少坤展示“引用校验”结果，说明 52 条 citation 标签均通过机械校验，并判断问题“好像是前端的”。
  - 证据: [p2p_潘孝权.md](s3://lifekernel/data/legacy/weekly_log/2026-W25/drafts/p2p_%E6%BD%98%E5%AD%9D%E6%9D%83.md)
- **06-15 17:16** | 私聊-潘孝权 | 潘孝权回复正则转译问题已修复；汤少坤继续确认 citation 标签显示策略。
  - 证据: [p2p_潘孝权.md](s3://lifekernel/data/legacy/weekly_log/2026-W25/drafts/p2p_%E6%BD%98%E5%AD%9D%E6%9D%83.md)
- **06-15 18:27** | DATGS开发组 | 汤少坤提交并汇报 PR #558《【Feat】新增 Agent 搜索引用记录与引用校验工具》，包含搜索记录落盘、`verify_citations` 工具、引用校验提示词更新、Agent runtime 子地图与测试；同时列出 DeepResearch 并发、写作/审验调用顺序、Skill 内容暴露等待修复问题。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W25/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **06-15 18:31** | DATGS开发组 | 汤少坤说明 PR #558 “无人使用，merged”。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W25/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **06-15 22:56** | DATGS开发组 | 汤少坤提交并汇报 PR #559《【BugFix】修复 Skill 目录读取结果在工具 artifact 中泄漏》，说明对 read、bash、glob、grep 的 Skill 目录访问生成安全 artifact，复用路径脱敏，并补充回归测试；随后说明“无人使用，merged”。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W25/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **06-17 14:29** | 任务 | 任务记录出现【P0】Cite Bug？。
  - 证据: [tasks.md](s3://lifekernel/data/legacy/weekly_log/2026-W25/drafts/tasks.md)

### 当前状态
- 状态: 已完成
- 结果或产出: PR #558、PR #559 已合并；引用记录/校验与 Skill artifact 脱敏均有测试覆盖。
- 待跟进: 前端 citation 渲染偶发问题仍曾在 06-15 22:48 出现，是否完全消除待确认。

## 主题 2: Agent Runtime 编排、缓存命中与成本问题

### 时间线
- **06-16 08:24** | 私聊-陈泽 | 汤少坤看到智能问答指令遵循问题，计划梳理 system prompt 并尝试做渐进式披露；10:49 反馈“所有初始化信息都放到系统提示词了”。
  - 证据: [p2p_陈泽.md](s3://lifekernel/data/legacy/weekly_log/2026-W25/drafts/p2p_%E9%99%88%E6%B3%BD.md)
- **06-16 11:51** | DATGS开发组 | 汤少坤指出第三个中间件会导致多轮对话缓存不命中，第一个也需排查是否包含分钟/秒数。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W25/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **06-16 17:45** | DATGS开发组 | 陈泽询问缓存修复上线时间；汤少坤回复正在设计，预计“明天后天”，并说明还要排查工具顺序、中间件触发时间、task_board 是否进入系统提示词。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W25/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **06-17 15:45** | 文档 | 汤少坤创建《Agent 运行时与缓存设计笔记》，内容包含 Agent 与工具、state/configurable、中间件注意事项、缓存命中示例、系统提示词设计建议、避免高频动态变量等。
  - 证据: [doc_Agent_运行时与缓存设计笔记.md](s3://lifekernel/data/legacy/weekly_log/2026-W25/drafts/doc_Agent_%E8%BF%90%E8%A1%8C%E6%97%B6%E4%B8%8E%E7%BC%93%E5%AD%98%E8%AE%BE%E8%AE%A1%E7%AC%94%E8%AE%B0.md)
- **06-17 17:45** | 私聊-陈泽 | 陈泽要求 cache 尽快上线，说明问答初期时间写死也可以，用户要用来写书；汤少坤承诺“好 今晚”。
  - 证据: [p2p_陈泽.md](s3://lifekernel/data/legacy/weekly_log/2026-W25/drafts/p2p_%E9%99%88%E6%B3%BD.md)
- **06-17 19:04** | 私聊-陈泽 | 汤少坤反馈“改完了”“在写 pr”，并说明顺手改了 summarization。
  - 证据: [p2p_陈泽.md](s3://lifekernel/data/legacy/weekly_log/2026-W25/drafts/p2p_%E9%99%88%E6%B3%BD.md)
- **06-17 19:08** | DATGS开发组 | 汤少坤提交 PR #560《【Feat】新增 Agent Runtime 编排基础设施》，统一装配助手、工具、子智能体、技能、上下文、中间件和计费流程，分层处理上下文，并把任务看板和子智能体启动迁移为显式工具。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W25/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **06-17 19:15** | DATGS开发组 | 汤少坤汇报专业版、学术版、quick 测试无问题（包括 vip），但测试中复现了前端不显示、过一会消息全了的问题。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W25/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **06-17 19:17** | DATGS开发组 | 汤少坤说明 PR #560 “无人使用，merged”，并分享设计文档链接。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W25/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **06-18 20:31** | DATGS开发组 | 陈泽反馈 agent chat 长时间运行；汤少坤表示“断了估计”并开始排查，随后发现“忘记加 Redis 了”，承诺晚上改好。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W25/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **06-19 04:21** | DATGS开发组 | 汤少坤提交 PR #564《【Refactor&Fix】重组 agent runtime 编排器与运行时子模块结构》，明确修复新链路缺少心跳与 Redis 写入的 bug，并重组 orchestrator、runtime_context、skills manager、assistants、middleware、subagents 等模块。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W25/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **06-19 04:40** | DATGS开发组 | 汤少坤说明 PR #564 已 merged。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W25/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **06-19 15:36** | 私聊-陈泽 | 陈泽反馈修复后相近 token 量价格差约 10 倍，并向汤少坤致谢；汤少坤回应“还好发现了”，并说明从代码分析 step 和时间都会导致该问题。
  - 证据: [p2p_陈泽.md](s3://lifekernel/data/legacy/weekly_log/2026-W25/drafts/p2p_%E9%99%88%E6%B3%BD.md)

### 当前状态
- 状态: 已完成
- 结果或产出: PR #560、PR #564 已合并；缓存命中与 Redis 写入问题完成修复，并出现成本下降反馈。
- 待跟进: 前端消息显示延迟、部署导致部分问答挂掉、旧链路清理后的新功能开发仍需继续跟进。

## 主题 3: DATGS / Jina 搜索链路与代理稳定性

### 时间线
- **06-15 15:10** | DATGS开发组 | 汤少坤反馈本地和线上都搜不到；15:22 反馈恢复，并提出需要在操作节点或 callback 时自动找到可用节点。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W25/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **06-16 10:25** | 开发群 | 汤少坤向揭熔阳转发火山引擎文档，判断其“故意不让搜索的，要买套餐”。
  - 证据: [group_开发群.md](s3://lifekernel/data/legacy/weekly_log/2026-W25/drafts/group_%E5%BC%80%E5%8F%91%E7%BE%A4.md)
- **06-17 10:20-10:29** | 开发群 | 陈泽、汤少坤围绕 cc/kimi/火山搜索能力差异讨论；汤少坤判断联网能力可能由 provider 提供，kimi 有，火山需要单独配置 key。
  - 证据: [group_开发群.md](s3://lifekernel/data/legacy/weekly_log/2026-W25/drafts/group_%E5%BC%80%E5%8F%91%E7%BE%A4.md)
- **06-17 11:07** | DATGS开发组 | 陈泽点名揭熔阳、汤少坤、潘孝权排查异常；汤少坤 11:17 回复“我看看”，11:26 触发重新部署并切换到 Claude 排查。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W25/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **06-17 11:49** | DATGS开发组 | 汤少坤汇报搜索已修复：修改 `/root/clashctl/resources/runtime.yaml`，将 JinaProxy 从坏的 TW 直连节点换到可用 FlyintPro 节点，补 hosts 静态解析并重载 mihomo；用 `curl` 验证 `https://s.jina.ai/` 返回 200 和代理延迟正常，同时提示静态 hosts IP 变更风险。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W25/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **06-17 12:18** | DATGS开发组 | 汤少坤说明改成 30 秒轮询，以应对供应商 IP 可能变化。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W25/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **06-17 13:14** | DATGS开发组 | 汤少坤上传 `mihomo-jina-search-outage-2026-06-17.md` 文件，内容未从草稿中采集，文件具体内容低置信度。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W25/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **06-18 15:37-16:08** | DATGS开发组 | 群内再次反馈网络搜索异常；汤少坤检查后判断没挂、正在撰写，并指出一个 log 方面的 bug；随后 DATGS 网络巡检机器人入群，16:08 报告搜索服务、VPN/代理和自动巡检正常。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W25/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **06-18 16:11-16:35** | DATGS开发组 | 汤少坤建议“出错再提醒”，询问巡检是机械验证还是 codex 轮询，并建议 webhook 更轻量；随后服务器侧网络告警 webhook 接入，说明后续仅在异常或恢复时自动通知。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W25/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **06-18 16:41 / 17:34 / 18:33 / 20:35 / 22:33** | DATGS开发组 | 巡检机器人多次同步状态：16:41 需关注 Jina API key 或请求头，17:34、18:33、20:35 正常，22:33 Reader 无鉴权探针轻度异常需关注。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W25/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **06-17 14:12** | 任务 | 任务记录出现“DATGS 不用 tun，改为 request 传入 proxies（trust_env=false），直接编码 http_proxy 和 https_proxy=CLASH_PROXY”。
  - 证据: [tasks.md](s3://lifekernel/data/legacy/weekly_log/2026-W25/drafts/tasks.md)

### 当前状态
- 状态: 推进中
- 结果或产出: 06-17 已完成一次 JinaProxy/mihomo 修复；06-18 接入群内巡检机器人与服务器侧告警 webhook。
- 待跟进: 需继续确认 Jina API key / 请求头、Reader 无鉴权探针偶发失败、业务真实请求与巡检口径是否一致。

## 主题 4: 会话压缩、Summarization 可见性与前端展示协同

### 时间线
- **06-17 14:26** | 任务 | 任务记录出现【P1】超出会话界限会话没有进行压缩。
  - 证据: [tasks.md](s3://lifekernel/data/legacy/weekly_log/2026-W25/drafts/tasks.md)
- **06-17 17:08-17:11** | DATGS开发组 | 陈泽询问是否将文案改成“正在压缩”、summary 结果是否要展示；汤少坤回复“不用”，并要求提 task，后续改成不可见消息追加。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W25/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **06-17 21:43** | 任务 | 任务记录出现“Summarization 用户不可见”。
  - 证据: [tasks.md](s3://lifekernel/data/legacy/weekly_log/2026-W25/drafts/tasks.md)
- **06-17 19:08** | DATGS开发组 | PR #560 中包含“修复摘要压缩过程中的 summarization 内容被输出到用户侧的问题”。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W25/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **06-18 18:03-18:08** | DATGS开发组 | 陈泽反馈并行智能体详情显示异常；汤少坤确认并行智能体能看到详情，判断问题可能是过滤 summarization 的规则误删，要求记录。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W25/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **06-18 22:32** | DATGS开发组 | 当日总结机器人将“并行智能体详情显示异常，初步怀疑与 summarization 过滤规则有关”列为仍需关注。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W25/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)

### 当前状态
- 状态: 推进中
- 结果或产出: summarization 用户侧泄漏在 PR #560 中修复；相关任务已记录。
- 待跟进: 并行智能体详情显示异常、summary 过滤误删是否修复仍待确认。

## 主题 5: Agent Runtime 上传链路异步化与前后端工具命名适配

### 时间线
- **06-17 18:52** | DATGS开发组 | 汤少坤指出 `agent_upload_session_repository` 实现都是同步的，并 @揭熔阳 说明需要改成异步，否则会阻塞。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W25/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **06-17 19:08** | DATGS开发组 | PR #560 中为兼容前端暂保留 `write_task_board` 和 `task` 命名，同时说明后续替换为 `update_task_board` 和 `spawn_agent`。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W25/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **06-17 22:06** | 任务 | 任务记录出现“前后端同步修改为 spawn_agent 和 update_task_board”。
  - 证据: [tasks.md](s3://lifekernel/data/legacy/weekly_log/2026-W25/drafts/tasks.md)
- **06-17 22:06** | 任务 | 任务记录出现“迁移上传文件夹挂载到 workspace 但是返回文件夹树时过滤，修改类工具不能修改这里”。
  - 证据: [tasks.md](s3://lifekernel/data/legacy/weekly_log/2026-W25/drafts/tasks.md)
- **06-18 14:54** | 私聊-潘孝权 | 汤少坤说明任务看板和子智能体启动迁移为显式工具，并请潘孝权适配，可先兼容。
  - 证据: [p2p_潘孝权.md](s3://lifekernel/data/legacy/weekly_log/2026-W25/drafts/p2p_%E6%BD%98%E5%AD%9D%E6%9D%83.md)
- **06-19 17:57-17:59** | DATGS开发组 | 汤少坤提交 PR #566《【Refactor】agent_runtime upload 路线全链路异步化》，先因有人使用暂不 merge，随后说明 merged。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W25/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)

### 当前状态
- 状态: 已完成
- 结果或产出: PR #566 已合并；异步化改造完成。前端命名适配任务已记录。
- 待跟进: `spawn_agent` / `update_task_board` 前后端最终切换状态未在草稿中看到明确完成结论。

## 主题 6: DARPA / 长文撰写效果、DeepResearch 与学术版优化

### 时间线
- **06-15 10:30** | 日历 | 本周有 `darpa` 日程。
  - 证据: [calendar.md](s3://lifekernel/data/legacy/weekly_log/2026-W25/drafts/calendar.md)
- **06-16 08:21-10:29** | 私聊-陈泽 | 汤少坤主动询问智能问答是否已能做 DARPA 以及效果，陈泽提供多版报告文件；汤少坤比较 DATGS、Codex 新旧框架和 cc + DeepSeek V4 pro 输出，认为 20260616 版本较差，DATGS 版本偏决策类、论证更简洁、信息密度更高。
  - 证据: [p2p_陈泽.md](s3://lifekernel/data/legacy/weekly_log/2026-W25/drafts/p2p_%E9%99%88%E6%B3%BD.md)
- **06-17 17:24-17:40** | DATGS开发组 | 汤少坤询问 DeepResearch 是否要和写作绑定，并说明原先将 DeepResearch Skill 定义为输出调研报告；陈泽回复 DeepResearch 感觉两边通用。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W25/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **06-17 19:08** | DATGS开发组 | PR #560 将子智能体启动、任务看板等能力纳入 Agent Runtime 编排链路，为 DeepResearch / 写作 / 审验协同提供运行时基础。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W25/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **06-19 08:55** | DATGS开发组 | 汤少坤上传 `GLM-5.2_行业研究报告.docx`，文件内容未从草稿采集，具体质量与用途低置信度。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W25/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **06-19 18:07-19:16** | 私聊-陈泽 | 汤少坤表示看到可用于论文撰写的材料；陈泽提出后续一起优化学术版，说明侯老师当前用专业版撰写论文，汤少坤反馈学术版 skill 太多、提升空间很大。
  - 证据: [p2p_陈泽.md](s3://lifekernel/data/legacy/weekly_log/2026-W25/drafts/p2p_%E9%99%88%E6%B3%BD.md)
- **06-17 19:19** | 文档 | 《垂类开发进展》被打开，文档当前快照记录了 deepresearch 项目调研、计划新增 deepresearch 到工具箱，以及决策咨询报告、政策规划、比较分析等写作结构和提示词内容。
  - 证据: [doc_垂类开发进展.md](s3://lifekernel/data/legacy/weekly_log/2026-W25/drafts/doc_%E5%9E%82%E7%B1%BB%E5%BC%80%E5%8F%91%E8%BF%9B%E5%B1%95.md)

### 当前状态
- 状态: 推进中
- 结果或产出: DARPA 报告效果完成多版比较；DeepResearch 与写作/审验的绑定方式进入方案讨论；学术版优化被提出。
- 待跟进: DeepResearch 是否与写作强绑定、学术版 skill 收敛方案、文献数据不足问题仍待确认。

## 主题 7: Release/0619 与 DATGS 需求池维护

### 时间线
- **06-19 16:40** | 文档 | 陈泽编辑《【Release/0619】优化 DeepAgent & AlgoRAG》，文档列出 DATGS、深度智研、混合智研、对话、DeepAgent 增强、基础设施等条目。
  - 证据: [doc__Release_0619_优化_DeepAgent___AlgoRAG.md](s3://lifekernel/data/legacy/weekly_log/2026-W25/drafts/doc__Release_0619_%E4%BC%98%E5%8C%96_DeepAgent___AlgoRAG.md)
- **06-19 当前快照** | 文档 | Release 文档中 @汤少坤 的事项包括 Langfuse 定期删除保留 7 天、对话相关问题链接、项目模型制度、支持手动压缩上下文等。
  - 证据: [doc__Release_0619_优化_DeepAgent___AlgoRAG.md](s3://lifekernel/data/legacy/weekly_log/2026-W25/drafts/doc__Release_0619_%E4%BC%98%E5%8C%96_DeepAgent___AlgoRAG.md)
- **06-17 14:00-14:30** | 日历 | 本周有一次 DATGS & RAG 同步会，日程为例外时间。
  - 证据: [calendar.md](s3://lifekernel/data/legacy/weekly_log/2026-W25/drafts/calendar.md)
- **06-17 14:07** | 视频会议 | 视频会议记录显示 `DATGS & RAG 同步会` 关联云文档《【Release/0619】优化 DeepAgent & AlgoRAG》。
  - 证据: [vc.md](s3://lifekernel/data/legacy/weekly_log/2026-W25/drafts/vc.md)
- **06-17 14:33** | DATGS开发组 | 群内出现 DATGS & RAG 同步会视频会议消息。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W25/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **06-19 10:00-10:30** | 日历 | 本周还有一次 DATGS & RAG 同步会。
  - 证据: [calendar.md](s3://lifekernel/data/legacy/weekly_log/2026-W25/drafts/calendar.md)

### 当前状态
- 状态: 推进中
- 结果或产出: Release/0619 文档形成本周需求池与同步会锚点。
- 待跟进: 文档正文来自当前快照，不能精确判断哪些条目是在本周新增；@汤少坤 条目的完成状态需继续核对。

## 主题 8: RAG / AlgoRAG 解析失败、ES 容量与附件解析迁移

### 时间线
- **06-18 18:16** | DATGS开发组 | 陈泽反馈知识库大量解析失败并 @揭熔阳 处理。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W25/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **06-18 18:34-18:37** | DATGS开发组 | 揭熔阳定位为 ES 满了，日志显示 `read_only_allow_delete = true`、dense vector mem usage 超过 2GB 限制，chunk 插入失败。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W25/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **06-18 18:37-18:39** | DATGS开发组 | 陈泽表示查看处理方式，随后反馈“好了”。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W25/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **06-18 18:54** | DATGS开发组 | 王岚鑫提交 PR #562《rag附件解析迁移》，内容包括 DATGS 本地附件 Gateway/provider 架构、PDF overlap 与 chunk 拆分、PPTX 清洗、XLSX 分 sheet、fast/heavy Celery 队列隔离、manifest、质量指标、warning、artifacts 持久化等。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W25/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **06-18 22:32** | DATGS开发组 | 当日总结机器人记录：解析失败原因为 ES 存储打满 2GB 并进入只读删除状态，已处理恢复；建议为 ES 容量与解析失败建立更前置的阈值提醒。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W25/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)

### 当前状态
- 状态: 推进中
- 结果或产出: ES 满导致的解析失败已恢复；附件解析迁移 PR #562 已提交。
- 待跟进: PR #562 合并、回归测试和灰度验证未在草稿中看到结论；ES 容量阈值提醒仍是建议。

## 零散事实

- **06-15 09:39** | 私聊-陈泽 | 汤少坤提出图片/图表是否要支持放大，以及上传文件是否应在消息历史中可见。
  - 证据: [p2p_陈泽.md](s3://lifekernel/data/legacy/weekly_log/2026-W25/drafts/p2p_%E9%99%88%E6%B3%BD.md)
- **06-15 10:50** | 私聊-陈泽 | 汤少坤提出短篇问答可以用数据库维护阶段字段，由用户确认后按字段渲染不同 prompt 或清空上下文。
  - 证据: [p2p_陈泽.md](s3://lifekernel/data/legacy/weekly_log/2026-W25/drafts/p2p_%E9%99%88%E6%B3%BD.md)
- **06-17 15:39** | 私聊-潘孝权 | 潘孝权询问测试环境 Langfuse 账号，汤少坤提供登录信息。该条涉及账号密码，不在本文复述具体凭据。
  - 证据: [p2p_潘孝权.md](s3://lifekernel/data/legacy/weekly_log/2026-W25/drafts/p2p_%E6%BD%98%E5%AD%9D%E6%9D%83.md)
- **06-17 15:58** | DATGS开发组 | 汤少坤判断某问答列表异常“听起来像 Redis 没拿到，完成后写入历史了，又能拿到了”。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W25/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **06-18 16:21** | DATGS开发组 | 汤少坤反馈只能 ssh 到线上服务器，无法用 VS Code 连接；揭熔阳建议删除 server 文件后重装 VS Code Server。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W25/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **06-19 15:07** | DATGS开发组 | 汤少坤提交 PR #565《【Chore】清理无用的测试用例》，15:08 说明 merged。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W25/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **06-19 16:43** | 私聊-陈泽 | 汤少坤建议将高频“提问”交互后续做成 HITL 中断，作为工具返回而不是用户消息；16:57 表示先做方案再记 task。
  - 证据: [p2p_陈泽.md](s3://lifekernel/data/legacy/weekly_log/2026-W25/drafts/p2p_%E9%99%88%E6%B3%BD.md)

## 数据覆盖与缺口

- 已使用数据源: [_meta.json](s3://lifekernel/data/legacy/weekly_log/2026-W25/raw/_meta.json)、`drafts/group_DATGS开发组.md`、`drafts/group_开发群.md`、`drafts/p2p_陈泽.md`、`drafts/p2p_潘孝权.md`、`drafts/tasks.md`、`drafts/calendar.md`、`drafts/vc.md`、`drafts/minutes.md`、`drafts/doc_Agent_运行时与缓存设计笔记.md`、`drafts/doc__Release_0619_优化_DeepAgent___AlgoRAG.md`、`drafts/doc_垂类开发进展.md`。
- 未采集或不可用数据源: `minutes.md` 显示未采集到妙记记录；视频会议只有标题、组织者、ID 等摘要，没有逐字稿或会议纪要；多数云文档没有上一版快照，正文只能作为采集时当前快照，不等同于本周新增内容。
- 低置信度记录: 多条图片、文件、语音/媒体内容未能从文本判断具体含义；`mihomo-jina-search-outage-2026-06-17.md`、`GLM-5.2_行业研究报告.docx` 仅能确认曾上传，不能确认内容；若需精确复盘，需要回查原始文件或下载附件。
- 主要证据限制: PR 链接、任务标题和群聊说明能证明提交/合并/讨论事实，但不能替代代码 diff 或上线记录；部分“已恢复/merged”来自聊天汇报而非系统状态。
