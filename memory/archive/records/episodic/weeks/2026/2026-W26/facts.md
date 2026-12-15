---
type: Weekly Fact Record
title: 2026-W26 周事实记录（历史迁移）
description: 从旧周报目录迁入的 2026-W26 最终事实记录
tags: [report, weekly, work, legacy]
status: stable
generated:
  by: lifekernel-legacy-import/1
  at: 2026-08-12T15:42:16+08:00
sources:
  - id: legacy-origin
    resource: legacy://weekly-report/2026-W26/facts
x-lifekernel:
  period: week
  period_id: 2026-W26
  start: 2026-06-22
  end: 2026-06-27
  coverage: legacy
  profile: legacy-import/v1
  migrated_from: 周报/2026-W26/本周事实记录.md
---

# 本周事实记录

> 归档说明: 本文从旧周报目录迁入，正文内容沿用原文，证据路径随归档位置更新。[legacy-origin](legacy://weekly-report/2026-W26/facts)

- [legacy-origin](legacy://weekly-report/2026-W26/facts): 迁移前位置为 `周报/2026-W26/本周事实记录.md`；旧 raw/drafts 未纳入 Git。

> 时间范围: 2026-06-22 ~ 2026-06-27（不含结束日）
> 生成时间: 2026-06-28 19:45
> 说明: 本文只记录可从飞书消息、任务、文档、日历、会议、妙记中追溯的事实，不做主观评价。

## 主题 1: Agent 运行时、工具命名与 checkpoint 存储重构

### 时间线
- **06-22 10:37** | DATGS开发组 | 汤少坤: 在群内分享文档链接，作为当天运行时/工具体系讨论的材料入口。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W26/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **06-22 10:55** | 私聊: 潘孝权 | 汤少坤、潘孝权讨论“工具映射名字”和“长会话工具调用消失问题”，潘孝权建议先复现问题，汤少坤判断不太好复现。
  - 证据: [p2p_潘孝权.md](s3://lifekernel/data/legacy/weekly_log/2026-W26/drafts/p2p_%E6%BD%98%E5%AD%9D%E6%9D%83.md)
- **06-22 11:11** | 私聊: 潘孝权 | 汤少坤提出前端可缓存 `{thread_id:{index,sse_messages}}`，刷新后从 `from_index` 继续，并在 done 后清理缓存；潘孝权反馈最初没有 index、担心体积过大。
  - 证据: [p2p_潘孝权.md](s3://lifekernel/data/legacy/weekly_log/2026-W26/drafts/p2p_%E6%BD%98%E5%AD%9D%E6%9D%83.md)
- **06-22 11:22** | 私聊: 潘孝权 | 汤少坤说明 PR 568 将 `AgentContextState.messages` 改为 `DeltaChannel(snapshot_frequency=50)`，checkpoint 存储从 O(N²) 降为 O(N)，500 轮消息存储从约 200MB 降到约 20MB，并新增 `aget_state_messages()` 兼容读取。
  - 证据: [p2p_潘孝权.md](s3://lifekernel/data/legacy/weekly_log/2026-W26/drafts/p2p_%E6%BD%98%E5%AD%9D%E6%9D%83.md)
- **06-22 11:25** | DATGS开发组 | 汤少坤提醒“由于改了环境版本，uv sync一下”。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W26/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **06-22 19:21** | DATGS开发组 | 汤少坤发布 PR 571，重构工具管理与运行时上下文，收口任务板/子智能体工具命名：拆出 `runtime_context/`，工具注册收口到 `ToolManager`，`task` 改名 `spawn_agent`，`write_task_board` 改名 `update_task_board`，同步提示词路径、测试和注册入口。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W26/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **06-22 19:23** | DATGS开发组 | 汤少坤确认 PR 571 `merged`。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W26/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **06-22 11:11** | 云文档: ProverbsHarness 架构文档 | 揭熔阳打开汤少坤所有的 `ProverbsHarness 架构文档`；文档快照显示本周已将运行时拆为静态定义、运行时解析、执行编排三段，并记录 `AssistantDefinition`、`AssistantRuntimeContext`、`AssistantBundle`、子智能体、SSE、checkpoint 和 HITL 边界。
  - 证据: [doc_ProverbsHarness_架构文档.md](s3://lifekernel/data/legacy/weekly_log/2026-W26/drafts/doc_ProverbsHarness_%E6%9E%B6%E6%9E%84%E6%96%87%E6%A1%A3.md)

### 当前状态
- 状态: 已完成
- 结果或产出: PR 571 已合并；`ProverbsHarness 架构文档`形成了运行时分层与后续边界说明。
- 待跟进: 对大范围运行时重构做关键链路回归，重点覆盖 `spawn_agent`、`update_task_board`、工具 allowlist、提示词路径、SSE 与历史 checkpoint 兼容。

## 主题 2: DeepResearch、写作 Skill 与自动撰写链路调整

### 时间线
- **06-22 16:08** | DATGS开发组 | 汤少坤提到系统提示词资料“文件太多了看着费劲”，随后和陈泽讨论 WebFetch 是否应由轻量模型单独读取网页内容并总结，避免对外暴露“子智能体”概念。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W26/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **06-23 15:12** | 私聊: 陈泽 | 汤少坤主动讨论“写作场景是不是一定经过深度调研”，提出要设计写作 Skill，区分调研报告和正式正文报告的风格，并考虑放在独立 Skill 还是 DeepResearch reference。
  - 证据: [p2p_陈泽.md](s3://lifekernel/data/legacy/weekly_log/2026-W26/drafts/p2p_%E9%99%88%E6%B3%BD.md)
- **06-23 15:24** | 私聊: 陈泽 | 陈泽反馈“调研报告应该是调研专家写的”，汤少坤接受并继续说明设计方向。
  - 证据: [p2p_陈泽.md](s3://lifekernel/data/legacy/weekly_log/2026-W26/drafts/p2p_%E9%99%88%E6%B3%BD.md)
- **06-23 21:08** | DATGS开发组 | 汤少坤发布 PR 573，拆分 DeepResearch Quick/Standard/Deep 三套方法论、质量门禁和报告模板，更新主智能体、资料调研专家、审验专家和委派提示词，并修复审验优先调用 `verify_citations`、主智能体不使用 DeepResearch Skill、不并发使用子智能体、把并发子智能体当检索工具、调研后不使用写作智能体等问题。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W26/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **06-23 21:14** | DATGS开发组 | 汤少坤确认 PR 573 `merged`。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W26/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **06-24 11:21** | 私聊: 揭熔阳 | 揭熔阳询问序列化问题是否为某截图所示；汤少坤指出相关代码位于 `tools/utils.py` 的 `_parse_json_like_value`、`normalize_list_arg`、`normalize_string_list_arg`、`normalize_int_list_arg`，并建议确认是否同一问题及统一处理是否有隐藏风险。
  - 证据: [p2p_揭熔阳.md](s3://lifekernel/data/legacy/weekly_log/2026-W26/drafts/p2p_%E6%8F%AD%E7%86%94%E9%98%B3.md)
- **06-24 17:59** | DATGS开发组 | 揭熔阳发布 PR 577，修复意图澄清卡住的 JSON 引号问题，包含提示词限制和 invalid tool args 规则化修复。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W26/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **06-24 17:49** | 云文档: Release/0626 | 揭熔阳在 Release 文档评论中标注“json问题”，对应正文“意图澄清卡住了，看下是哪里解析出了问题”已勾选。
  - 证据: [doc__Release_0626_优化_DeepAgent___AlgoRAG.md](s3://lifekernel/data/legacy/weekly_log/2026-W26/drafts/doc__Release_0626_%E4%BC%98%E5%8C%96_DeepAgent___AlgoRAG.md)
- **06-25 10:52** | 私聊: 陈泽 | 陈泽评价汤少坤设计的好处是“上下文隔离”，调研上下文不会影响撰写；随后围绕短篇写作四阶段（输入、规划、撰写、人机互动修改）讨论折返成本和主动补调研问题。
  - 证据: [p2p_陈泽.md](s3://lifekernel/data/legacy/weekly_log/2026-W26/drafts/p2p_%E9%99%88%E6%B3%BD.md)
- **06-26 10:17** | 私聊: 揭熔阳 | 揭熔阳询问 Deep Research 是否不会把报告写到 `output`；汤少坤说明本意是调研是写作的一部分，用户也分不清调研报告和写作报告。后续双方讨论只要用户能看到链接即可，但当前前端依赖 `output` 是否有内容来展示。
  - 证据: [p2p_揭熔阳.md](s3://lifekernel/data/legacy/weekly_log/2026-W26/drafts/p2p_%E6%8F%AD%E7%86%94%E9%98%B3.md)
- **06-26 10:31** | DATGS开发组 | 揭熔阳反馈产物写了 `available at the link above` 但没有给出 link；汤少坤提出“加个工具检查字数怎么样”，陈泽回复 task 里有但未上优先级。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W26/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)

### 当前状态
- 状态: 推进中
- 结果或产出: PR 573 已合并；PR 577 已发布并在 Release 文档中对应为已处理项；写作/调研报告边界、output 可达性和质量 validator 仍在讨论。
- 待跟进: 明确调研产物是否必须进入 `output` 或以链接方式可达；补字数、链接、引用、产物入口等生成后 validator。

## 主题 3: Web Search / Jina 稳定性与 Tavily fallback

### 时间线
- **06-22 10:25** | DATGS开发组 | 自动巡检通知 DATGS 线上网络已恢复，Jina Search/Reader 鉴权与非鉴权检查符合预期，代理和 watchdog 正常。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W26/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **06-23 14:34** | DATGS开发组 | 自动巡检告警 Jina 检索不可用，Search/Reader 探针异常，并 at 陈泽、汤少坤、揭熔阳；揭熔阳请求汤少坤查看，汤少坤回复“线上是正常的”。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W26/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **06-23 15:25** | DATGS开发组 | 潘孝权发布 PR 572，添加 `web_search` 结果截断功能，确保大文本字段不丢失元数据，并适配 SummarizationMiddleware 清空语义到 DeltaChannel。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W26/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **06-24 10:48** | DATGS开发组 | 汤少坤贴出问题会话并标注“需修复 web_search + 兜底”，陈泽确认“同样的错误”。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W26/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **06-24 13:34** | 私聊: 揭熔阳 | 揭熔阳反馈 Web Search 遇到的情况较多；汤少坤回应后，揭熔阳补充还看到过用 `or` 连接字符串的问题。
  - 证据: [p2p_揭熔阳.md](s3://lifekernel/data/legacy/weekly_log/2026-W26/drafts/p2p_%E6%8F%AD%E7%86%94%E9%98%B3.md)
- **06-24 14:34 / 16:24 / 16:33** | DATGS开发组 | 自动巡检连续提示 Jina Search/Reader 探针失败，mihomo/JinaProxy 仍运行但 Search/Auth、Reader/Auth、Search/NoAuth、Reader/NoAuth 均无有效结果。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W26/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **06-24 16:28** | DATGS开发组 | 陈泽提出“搞一个 tavily 的分发”，刘洋分享 TavilyProxyManager；汤少坤随后查看 Jina status 并判断“jina看起来本身就不稳定，加个tavily还是很有必要的”。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W26/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **06-24 17:22** | 云文档: Release/0626 | 揭熔阳评论指出 web search 没截断、返回 18.7 万，会影响模型判断并把 finish reason 设为 stop。
  - 证据: [doc__Release_0626_优化_DeepAgent___AlgoRAG.md](s3://lifekernel/data/legacy/weekly_log/2026-W26/drafts/doc__Release_0626_%E4%BC%98%E5%8C%96_DeepAgent___AlgoRAG.md)
- **06-24 22:11** | DATGS开发组 | 陈泽发布 PR 578 `fix: add tavily fallback for web search`。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W26/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **06-25 04:33** | DATGS开发组 | 自动巡检显示搜索服务恢复，Search/Reader 与 no-auth 状态正常。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W26/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **06-25 15:46** | DATGS开发组 | 陈泽提供 Tavily proxy 本地调用样例并再次关联 PR 578，提醒揭熔阳。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W26/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)

### 当前状态
- 状态: 推进中
- 结果或产出: PR 572 处理 web_search 截断；PR 578 启动 Tavily fallback；自动巡检显示 Jina 有多次异常和恢复记录。
- 待跟进: 对 Web Search payload 压缩、上下文预算和 provider fallback 做回归；区分 Jina 供应商/API 问题、代理出口问题和业务可用性问题。

## 主题 4: 老会话恢复、前端状态与输出展示问题

### 时间线
- **06-22 19:14** | 私聊: 潘孝权 | 汤少坤反馈某会话中“并发子智能体也看不到另一个”，并指出“回答完了但是 loading 还在”；潘孝权询问流式返回是否 done，汤少坤表示没注意。
  - 证据: [p2p_潘孝权.md](s3://lifekernel/data/legacy/weekly_log/2026-W26/drafts/p2p_%E6%BD%98%E5%AD%9D%E6%9D%83.md)
- **06-23 10:51** | DATGS开发组 | 陈泽向潘孝权反馈一个会话问题，包括模型报错是否插入用户输入、web search 和 web reader 截断、web reader 轻量模型读取后续记录到 task。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W26/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **06-24 21:59** | DATGS开发组 | 陈泽反馈“暂停了也关不掉，不知为何”；随后又说“老对话，恢复这块有点问题”，并要求记录为大 bug。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W26/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **06-25 16:10** | DATGS开发组 | 潘孝权发布 PR 579，优化用户 ID 获取和线程状态刷新逻辑，添加用户缓存机制。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W26/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **06-25 17:44** | DATGS开发组 | 揭熔阳定位一类文件找不到问题：历史 checkpoint 中 `skill_store_root` 分别指向潘孝权和汤少坤不同开发目录，因此导致文件找不到；随后提出确实需要测试账号。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W26/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **06-26 10:19** | 私聊: 潘孝权 | 汤少坤反馈“文件夹和文档有点乱”，询问是否后端改；潘孝权确认后端改，汤少坤回复“好，那我后端改一下”。
  - 证据: [p2p_潘孝权.md](s3://lifekernel/data/legacy/weekly_log/2026-W26/drafts/p2p_%E6%BD%98%E5%AD%9D%E6%9D%83.md)
- **06-26 10:17** | 私聊: 揭熔阳 | 揭熔阳与汤少坤继续讨论 Deep Research 报告写入 `workspace/reports` 而不是 `output` 是否影响用户体验，汤少坤指出前端当前按 `output` 内容展示。
  - 证据: [p2p_揭熔阳.md](s3://lifekernel/data/legacy/weekly_log/2026-W26/drafts/p2p_%E6%8F%AD%E7%86%94%E9%98%B3.md)

### 当前状态
- 状态: 推进中
- 结果或产出: PR 579 已发布；checkpoint 路径错配被定位为一类老会话恢复问题原因；output 展示契约仍需收口。
- 待跟进: 用统一测试账号复现和回归老会话恢复；检查前端 done/loading、暂停/取消状态、文件路径和 `output` 展示契约。

## 主题 5: DeepSeek V4 Pro、Dify/撰写失败与日志可观测性

### 时间线
- **06-24 01:05** | DATGS开发组 | 揭熔阳发布 PR 574，记录 VIP 版 DeepSeek V4 Pro smoke，表示可替换。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W26/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **06-24 16:09** | DATGS开发组 | 揭熔阳发布 PR 576，针对上游模型服务偶发连接失败导致对话直接失败的问题，后端将对临时连接错误自动重试。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W26/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **06-25 20:58** | DATGS开发组 | 揭熔阳反馈 Aihubmix 仍出现连接/SSL 异常，陈泽追问是否又出现、开 VPN 是否也不行。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W26/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **06-26 14:13** | DATGS开发组 | 陈泽反馈“撰写卡住了，谁帮忙看一下”；汤少坤说明在上课没有电脑，陈泽转向请揭熔阳查看。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W26/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **06-26 14:27** | DATGS开发组 | 陈泽建议切到 DeepSeek，并使用 high/max 推理；揭熔阳随后反馈大纲也换成 DeepSeek V4 Pro。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W26/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **06-26 20:30** | 私聊: 陈泽 | 汤少坤询问写作是否都换成 DeepSeek v4 pro；陈泽要求看推理程度并让汤少坤和揭熔阳碰一下。汤少坤查看后说“我改完了”，随后发现不能开思考，因为 Dify 会把思考内容解析进去。
  - 证据: [p2p_陈泽.md](s3://lifekernel/data/legacy/weekly_log/2026-W26/drafts/p2p_%E9%99%88%E6%B3%BD.md)
- **06-26 20:17** | DATGS开发组 | 汤少坤发布 PR 580，修复 server 下 182 处 loguru `exc_info` 误用导致异常堆栈丢失和潜在二次 format 崩溃，error 级改用 `logger.exception()`，并统一部分日志风格。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W26/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **06-26 20:41** | DATGS开发组 | 汤少坤确认 PR 580 `merged`。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W26/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **06-22 15:06** | 任务记录 | 飞书任务中出现“【P1】f-string日志而不是%s”，与 PR 580 的日志风格和异常堆栈修复方向相关。
  - 证据: [tasks.md](s3://lifekernel/data/legacy/weekly_log/2026-W26/drafts/tasks.md)

### 当前状态
- 状态: 推进中
- 结果或产出: PR 576、PR 580 已发布/合并；DeepSeek V4 Pro 已在部分写作/大纲链路替换或验证；Dify 思考内容解析问题被识别。
- 待跟进: 用同一输入对比原模型与 DeepSeek V4 Pro high/max 的成功率、耗时、成本和质量；确认 PR 580 已部署并能恢复异常堆栈；避免 Dify 解析 thinking 内容。

## 主题 6: 周期性同步、Release 文档与任务沉淀

### 时间线
- **06-22 10:00 / 06-24 10:00 / 06-26 10:00** | 日历 | 本周有三次 `DATGS & RAG 同步会` 日程。
  - 证据: [calendar.md](s3://lifekernel/data/legacy/weekly_log/2026-W26/drafts/calendar.md)
- **06-22 10:17 / 06-24 10:10 / 06-26 09:59** | 视频会议 | 视频会议记录中出现三次 `DATGS & RAG 同步会`，并关联 `【Release/0626】优化 DeepAgent & AlgoRAG`、`ProverbsHarness 架构文档` 等云文档。
  - 证据: [vc.md](s3://lifekernel/data/legacy/weekly_log/2026-W26/drafts/vc.md)
- **06-26 10:12** | 云文档: Release/0626 | 潘孝权打开 `【Release/0626】优化 DeepAgent & AlgoRAG`；文档快照中列出 DATGS、深度智研、混合智研、对话、DeepAgent 增强、基础设施、专业版等任务项，其中多项 at 汤少坤。
  - 证据: [doc__Release_0626_优化_DeepAgent___AlgoRAG.md](s3://lifekernel/data/legacy/weekly_log/2026-W26/drafts/doc__Release_0626_%E4%BC%98%E5%8C%96_DeepAgent___AlgoRAG.md)
- **06-22 10:46** | 任务记录 | 飞书任务出现“梳理全部需要脱敏的信息统一处理”。
  - 证据: [tasks.md](s3://lifekernel/data/legacy/weekly_log/2026-W26/drafts/tasks.md)
- **06-22 15:06** | 任务记录 | 飞书任务出现“【P1】f-string日志而不是%s”。
  - 证据: [tasks.md](s3://lifekernel/data/legacy/weekly_log/2026-W26/drafts/tasks.md)

### 当前状态
- 状态: 推进中
- 结果或产出: Release/0626 文档成为本周任务和验收项的主要承载；同步会和视频会议持续围绕 DATGS/RAG 推进。
- 待跟进: 将 Release 文档中的未勾选项按 owner 和优先级继续拆分，特别是 at 汤少坤的基础设施、专业版、上下文压缩、输出展示和安全/绘图能力。

## 零散事实

- **06-23 12:28** | DATGS开发组 | 揭熔阳分享 Unlimited OCR，并 at 王岚鑫建议调研解析能力。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W26/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **06-24 21:13** | DATGS开发组 | 汤少坤分享 DeerFlow 2.0 多个 skills 链接，包括 deep-research、consulting-analysis、systematic-literature-review、bootstrap、chart-visualization。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W26/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **06-26 17:03** | DATGS开发组 | 揭熔阳在群内提醒大家写周报，并分享飞书文档链接。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W26/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)

## 数据覆盖与缺口

- 已使用数据源: `drafts/group_DATGS开发组.md`、`drafts/group_开发群.md`、`drafts/p2p_潘孝权.md`、`drafts/p2p_陈泽.md`、`drafts/p2p_揭熔阳.md`、`drafts/doc__Release_0626_优化_DeepAgent___AlgoRAG.md`、`drafts/doc_ProverbsHarness_架构文档.md`、`drafts/tasks.md`、`drafts/calendar.md`、`drafts/vc.md`、`raw/_meta.json`。
- 未采集或不可用数据源: `minutes.md` 显示本周未采集到妙记；`raw_docs_edited.json` 因飞书接口 `too many request` 返回 0 条；`raw_docs_deleted.json` 因当前 `lark-cli drive +search` 不支持 `--deleted-since` 返回 0 条。
- 低置信度记录: 多条图片、`Invalid text JSON`、`Invalid rich text JSON`、系统消息无法完整还原语义；视频会议记录只有 display_info，缺少逐字稿和会议纪要内容。
