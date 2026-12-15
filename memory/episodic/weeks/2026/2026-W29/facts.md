---
type: Weekly Fact Record
title: 2026-W29 周事实记录（历史迁移）
description: 从旧周报目录迁入的 2026-W29 最终事实记录
tags: [report, weekly, work, legacy]
status: stable
generated:
  by: lifekernel-legacy-import/1
  at: 2026-08-12T15:42:16+08:00
sources:
  - id: legacy-origin
    resource: legacy://weekly-report/2026-W29/facts
x-lifekernel:
  period: week
  period_id: 2026-W29
  start: 2026-07-13
  end: 2026-07-18
  coverage: legacy
  profile: legacy-import/v1
  migrated_from: 周报/2026-W29/本周事实记录.md
---

# 本周事实记录

> 归档说明: 本文从旧周报目录迁入，正文内容沿用原文，证据路径随归档位置更新。[legacy-origin](legacy://weekly-report/2026-W29/facts)

- [legacy-origin](legacy://weekly-report/2026-W29/facts): 迁移前位置为 `周报/2026-W29/本周事实记录.md`；旧 raw/drafts 未纳入 Git。

> 时间范围: 2026-07-13 ~ 2026-07-18（不含结束日）
> 生成时间: 2026-07-19 22:53
> 说明: 本文只记录可从飞书消息、任务、文档、日历、会议、妙记中追溯的事实，不做主观评价。

## 主题 1: DATGS 后端 Review 责任与代码质量治理

### 时间线

- **07-13 01:25** | 私聊/揭熔阳 | 汤少坤: 表示“我主动申请当 reviewer 吧”，同时说明因身份和过往反馈，对直接给代码建议会谨慎。
  - 证据: [p2p_揭熔阳.md](s3://lifekernel/data/legacy/weekly_log/2026-W29/drafts/p2p_%E6%8F%AD%E7%86%94%E9%98%B3.md)
- **07-13 10:28** | 私聊/陈泽 | 汤少坤: 说明团队人多后开发容易乱、PR 较随意，认为需要了解后端架构的人 review，因此主动申请当 reviewer。
  - 证据: [p2p_陈泽.md](s3://lifekernel/data/legacy/weekly_log/2026-W29/drafts/p2p_%E9%99%88%E6%B3%BD.md)
- **07-13 10:39** | 私聊/陈泽、DATGS开发组 | 陈泽: 提到已加“软约束”，并在群里称“加了一个软约束，辛苦少坤”。
  - 证据: [p2p_陈泽.md](s3://lifekernel/data/legacy/weekly_log/2026-W29/drafts/p2p_%E9%99%88%E6%B3%BD.md)；[group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W29/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **07-13 10:54** | 私聊/潘孝权 | 汤少坤: 将后端 PR #602 发给潘孝权并请求 review；随后讨论兼容性、产出物数据、搜索摘要处理函数与测试是否合并。
  - 证据: [p2p_潘孝权.md](s3://lifekernel/data/legacy/weekly_log/2026-W29/drafts/p2p_%E6%BD%98%E5%AD%9D%E6%9D%83.md)
- **07-14 22:10** | DATGS开发组 | 汤少坤: 对当前后端测试体系做结构化评估，指出大量迁移/边界测试、源码字符串断言、公共 `conftest.py` 缺失等问题，并提出按单元、服务层、数据库集成、接口契约、外部边界、架构约束分层整理。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W29/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **07-14 22:12** | DATGS开发组 | 汤少坤: 提出后续维护公共 `AGENTS.example.md`，让大家基于它复制自己的 `AGENTS.md`，并计划将更多公共 `.codex/skills` 放到仓库。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W29/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **07-15 11:47** | DATGS开发组 | 汤少坤: 提交 PR #610“新增团队版 AGENTS 协作说明文件”，称先抛砖引玉，后续大家一起优化。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W29/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **07-15 12:04** | DATGS开发组 | 汤少坤: 明确下一个基础设施改进方向是“测试及其 skill”。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W29/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **07-17 01:00** | DATGS开发组 | 汤少坤: 提交 PR #620“新增 PR 分支整理与云效创建技能”，新增 `generate-pr` 技能，支持规范分支命名、生成中文 PR 文案，以及云效 CLI 安装认证和可选 PR 创建流程。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W29/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **07-17 01:20** | DATGS开发组 | 汤少坤: 说明该 PR 技能已自用较久，触发方式设为 `$` 手动触发，用于解决分支命名和 Codeup 短信登录带来的流程问题。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W29/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)

### 当前状态

- 状态: 推进中
- 结果或产出: PR review 软约束已建立；团队版 `AGENTS` 协作说明 PR 已提交；`generate-pr` Team Skill PR 已提交；测试规范化与 Team Skill 体系被列为 P0。
- 待跟进: 测试分层规范、公共夹具、Team Skill 体系仍在计划中，未看到完成证据。

## 主题 2: Agent Session 项目管理、config 继承与前端对齐

### 时间线

- **07-13 16:58** | 私聊/潘孝权 | 汤少坤: 发现项目接口“好像只给了 create，没给 update”，潘孝权确认需要补 update；随后潘孝权提出删除 project 接口，给出 `DELETE /api/agent-sessions/projects/{project_id}`。
  - 证据: [p2p_潘孝权.md](s3://lifekernel/data/legacy/weekly_log/2026-W29/drafts/p2p_%E6%BD%98%E5%AD%9D%E6%9D%83.md)
- **07-13 23:11** | 私聊/潘孝权 | 汤少坤: 将 `init_config` 改名为 `config`，并说明新增 `PATCH /projects/{project_id}`，项目字段含 `project_name`、`description`、`config`。
  - 证据: [p2p_潘孝权.md](s3://lifekernel/data/legacy/weekly_log/2026-W29/drafts/p2p_%E6%BD%98%E5%AD%9D%E6%9D%83.md)
- **07-13 23:19** | 私聊/潘孝权 | 汤少坤: 给出项目创建、列表、更新、删除与聊天配置规则，明确会话配置来源：已有会话用保存配置，首次对话携带 `project_id` 用项目配置，普通首次对话用前端入参。
  - 证据: [p2p_潘孝权.md](s3://lifekernel/data/legacy/weekly_log/2026-W29/drafts/p2p_%E6%BD%98%E5%AD%9D%E6%9D%83.md)
- **07-13 23:20** | DATGS开发组 | 汤少坤: 提交并合并 PR #605“完善 Agent Session 项目管理与会话配置继承”，包含项目局部更新、级联软删除、项目描述、config 数据迁移、会话配置继承，以及接口、仓储事务、配置继承和路由契约测试。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W29/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)；[doc_DATGS_每日开发进度_2026-07-14.md](s3://lifekernel/data/legacy/weekly_log/2026-W29/drafts/doc_DATGS_%E6%AF%8F%E6%97%A5%E5%BC%80%E5%8F%91%E8%BF%9B%E5%BA%A6_2026-07-14.md)
- **07-13 23:23** | DATGS开发组 | 汤少坤: 发现前端仍先调用 `/api/agent-sessions/threads` 创建会话且创建时未传 `config`，而后端统一读配置后非项目会话也受影响。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W29/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **07-13 23:26 ~ 23:34** | DATGS开发组 | 汤少坤: 表示要改前端传参；陈泽建议先 revert，汤少坤随后确认已 revert。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W29/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **07-13 23:36 ~ 23:39** | DATGS开发组、任务 | 陈泽: 要求记 task；汤少坤回复 done。任务系统记录“对齐好 thread 创建的 config 等参数，明确每个参数的作用和结构”创建于 2026-07-13 23:39。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W29/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)；[tasks.md](s3://lifekernel/data/legacy/weekly_log/2026-W29/drafts/tasks.md)；[raw_tasks.json](s3://lifekernel/data/legacy/weekly_log/2026-W29/raw/raw_tasks.json)
- **07-14 15:37** | 私聊/潘孝权 | 汤少坤: 主动约潘孝权对齐 config 事项并发起 call。
  - 证据: [p2p_潘孝权.md](s3://lifekernel/data/legacy/weekly_log/2026-W29/drafts/p2p_%E6%BD%98%E5%AD%9D%E6%9D%83.md)
- **07-14 22:05** | 私聊/潘孝权 | 汤少坤: 给出 Agent 对话接口变更说明，标明 `POST /agent-sessions/threads` 已废弃，推荐首轮直接调用 `POST /agent-sessions/chat/stream`，由后端自动创建会话并保存配置；同时说明旧流程短期兼容和字段迁移建议。
  - 证据: [p2p_潘孝权.md](s3://lifekernel/data/legacy/weekly_log/2026-W29/drafts/p2p_%E6%BD%98%E5%AD%9D%E6%9D%83.md)
- **07-14 22:27 ~ 22:32** | DATGS开发组 | 汤少坤: 提交并合并 PR #609“统一 Agent Session 会话配置结构”，说明已前端测试过并兼容现有调用方式，随后反馈“线上无 bug”。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W29/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **07-15 11:00** | 私聊/潘孝权 | 汤少坤: 反馈“项目智研目前应该是无法对话了，可能是不太兼容”，潘孝权表示查看。
  - 证据: [p2p_潘孝权.md](s3://lifekernel/data/legacy/weekly_log/2026-W29/drafts/p2p_%E6%BD%98%E5%AD%9D%E6%9D%83.md)
- **07-15 14:51 ~ 15:19** | 私聊/潘孝权 | 潘孝权与汤少坤围绕知识库/量化库虚假 ID、write-agent 创建接口、废弃对话创建接口、项目配置是否走全局等问题继续对齐；汤少坤表示“我大概知道了”。
  - 证据: [p2p_潘孝权.md](s3://lifekernel/data/legacy/weekly_log/2026-W29/drafts/p2p_%E6%BD%98%E5%AD%9D%E6%9D%83.md)
- **07-17 10:05** | 日历/视频会议 | DATGS & RAG 同步会关联 `【Release/0717】` 和“2026-07-17 箴研写作模块：交互调研与参考设计”；Release 文档中项目模式共享 workspace 标为已完成，相关人为潘孝权、汤少坤。
  - 证据: [calendar.md](s3://lifekernel/data/legacy/weekly_log/2026-W29/drafts/calendar.md)；[vc.md](s3://lifekernel/data/legacy/weekly_log/2026-W29/drafts/vc.md)；[doc__Release_0717_.md](s3://lifekernel/data/legacy/weekly_log/2026-W29/drafts/doc__Release_0717_.md)

### 当前状态

- 状态: 推进中
- 结果或产出: #605 曾合入后回滚；#609 已合并且群内反馈线上无 bug；项目共享 workspace 在 Release 文档中标记为完成。
- 待跟进: write-agent 创建流程、项目私有对话与全局配置边界仍有对齐记录，未看到最终验收结论。

## 主题 3: 自动撰写、RAG、上传解析与线上稳定性排查

### 时间线

- **07-14 11:37** | DATGS开发组 | 潘孝权: 说明已定位并修复 Jina/Tavily 兜底链路问题，原因是 Jina 走代理、Tavily 兜底也命中 Mihomo 代理规则；已增加 Tavily 直连、Jina 代理规则并通过测试。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W29/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **07-14 14:41 ~ 15:34** | DATGS开发组 | 陈泽: 让汤少坤查看自动撰写卡死；汤少坤先建议着急可改为 complete，随后上传 `20260714_autowrite_465217cddf1c_incident_report.md`，并指出 Dify 正常结束但没有返回内容给 DATGS，询问 Redis 缓存扩到 3 小时。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W29/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **07-14 14:54** | DATGS开发组 | 汤少坤: 反馈线上无法访问 `codex-sub.313091.xyz` 也是因为未走直连，已配置规则且可正常访问；随后向刘洋说明该域名只是排查问题偶尔使用。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W29/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **07-14 16:21 ~ 16:33** | DATGS开发组 | 陈泽: 指派汤少坤修复演示中出现的 bug；汤少坤回复 done，又发现 RAG 挂了，表示重启并上去查看；陈泽要求关掉 TUN、配置到 `.env`，并将问题设为 P0。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W29/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **07-14 17:35 ~ 17:38** | 私聊/陈泽 | 汤少坤: 反馈问题修复，原因是 worker 卡住，已单独重启两个 worker，并换成自己的 VPN 后可用。
  - 证据: [p2p_陈泽.md](s3://lifekernel/data/legacy/weekly_log/2026-W29/drafts/p2p_%E9%99%88%E6%B3%BD.md)
- **07-14 20:24 ~ 20:30** | DATGS开发组 | 汤少坤: 对上传解析波动判断为“阿里那边出问题”，建议陈泽查看阿里 Redis 记录；潘孝权反馈本地上传没问题但线上仍上传不了，陈泽回复 Redis 未看出异常。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W29/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **07-16 00:22 ~ 00:34** | 私聊/陈泽、DATGS开发组 | 汤少坤: 排查 VPN 不稳定，发现线上订阅上次更新是 3 月，确认这是原因，并设置每天定时更新；群内同步“正常了”“破案了”。
  - 证据: [p2p_陈泽.md](s3://lifekernel/data/legacy/weekly_log/2026-W29/drafts/p2p_%E9%99%88%E6%B3%BD.md)；[group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W29/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **07-16 00:42 ~ 00:48** | 私聊/陈泽 | 汤少坤: 夜间继续排查 DATGS/箴研可用性问题，发现对话发送报错后又恢复，表示“尽力抢修了”；陈泽反馈当时有用户仍在使用。
  - 证据: [p2p_陈泽.md](s3://lifekernel/data/legacy/weekly_log/2026-W29/drafts/p2p_%E9%99%88%E6%B3%BD.md)
- **07-16 01:16** | DATGS开发组 | 汤少坤: 提交 PR #612“重构 Web Search 服务”，移除旧 gateway/router/native provider，新增内部 service、类型定义、搜索配置、Jina 与 Tavily provider、MIHOMO_PROXY 支持、错误上下文和相关测试。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W29/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **07-16 10:08** | DATGS开发组 | 汤少坤: 说明当天某个 PR 合并后不会触发相关问题，只有 Jina 受影响。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W29/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **07-16 18:39** | DATGS开发组 | 汤少坤: 提交 PR #619“新增网页轻量阅读模型与搜索结果数量控制”，包括 web_reader 结构化入参、网页内容落盘、输入输出截断、DeepSeek v4 flash 配置、搜索默认返回数和文本预算控制、展示脱敏、并发失败隔离及测试。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W29/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **07-16 21:01** | DATGS开发组 | 汤少坤: 提交并合并 ragservice PR #320“支持 Jina 请求配置独立代理”，为 Jina Search/Reader 增加 `CLASH_PROXY`，设置 `trust_env=False`，补充 Docker env 示例和单测；同时说明线上已关闭 TUN，撰写模块测试无误。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W29/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)；[doc__Release_0717_.md](s3://lifekernel/data/legacy/weekly_log/2026-W29/drafts/doc__Release_0717_.md)
- **07-17 16:05** | DATGS开发组 | 潘孝权: 反馈解析卡死主因是 MinerU 后端 GPU 显存爆了，日志中有 `CUDA out of memory`，部分 PDF 分片失败；另有大文件或损坏 PDF 问题但不是整体主因。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W29/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)

### 当前状态

- 状态: 推进中
- 结果或产出: 已完成 web search 重构、web_reader 轻量阅读与落盘、Jina 独立代理配置；线上关闭 TUN 后撰写模块已测试无误；VPN 订阅定时更新已配置。
- 待跟进: 自动撰写状态链路、上传解析 worker/MinerU 显存、Redis 队列与前端实时消费仍有后续风险，未看到完整端到端验收记录。

## 主题 4: 动态 SubAgent、Agent 工作流与网页阅读设计

### 时间线

- **07-13 15:49** | DATGS开发组 | 覃梦媛: 发出 `SubAgent优化实施方案` 文档初版链接，表示已先写一版方案。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W29/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)；[doc_SubAgent优化实施方案.md](s3://lifekernel/data/legacy/weekly_log/2026-W29/drafts/doc_SubAgent%E4%BC%98%E5%8C%96%E5%AE%9E%E6%96%BD%E6%96%B9%E6%A1%88.md)
- **07-14 16:39** | DATGS开发组 | 覃梦媛: 提交 PR #608“支持运行时动态创建与执行 SubAgent”，包含 `create_subagent` 工具、运行时注册表、定义模型、校验逻辑、动态定义 TTL、去重、工具子集限制、任务树记录和测试等。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W29/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **07-14 16:42 ~ 16:51** | DATGS开发组 | 汤少坤: 因正在排查问题表示晚点看，同时追问“临时 subagent 注册表”放在哪里，以及当前 thread 临时注册的 Agent 如何存储、如何绑定到 thread；覃梦媛回复存在 `runnable_config["configurable"]["dynamic_subagents"]` 并通过同一个 id 绑定 thread。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W29/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **07-15 10:01 ~ 10:06** | DATGS开发组 | 汤少坤: 就 drawio/结构化图方案讨论时说明当前因模型不是多模态先去掉看图，现有 6 个常用 drawio 模板用于迭代；并提出可用 SubAgent 多模态模型处理视觉/审美判断。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W29/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **07-15 19:59 ~ 20:01** | DATGS开发组 | 陈泽发现专业版可读某技能；汤少坤判断是“子智能体的”，团队确认可能早已有之。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W29/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **07-17 14:52 ~ 15:02** | DATGS开发组 | 汤少坤: 提出 web_reader 应留存原文，不应只通过子智能体处理；随后说明“2 已有但要下放到子 Agent”，陈泽建议先将相关能力下放到子 Agent 以减少主 Agent 上下文压力，并引出论证卡片设计。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W29/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **07-17 15:31 ~ 16:00** | DATGS开发组 | 汤少坤: 解释 web_reader 改为智能体调用时传 URL 和 prompt，用 flash 根据阅读目标提取摘要；网页大于 500K 时取中间窗口，结果超过 10K 时截断并提示用 `sed` 查看完整落盘内容；说明落盘方案来自调研 opencode、deerflow，并回应潘孝权“工件后续会隐藏掉”。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W29/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **07-17** | Release 文档 | Release 中将“LLM 自己创建 subagent”标为已完成，并列出动态/共享上下文子智能体、Claude Code dynamic workflow/deep-research 调研、汇总 SubAgent、主智能体只负责把关、部分内容下放到 subagent 等后续事项。
  - 证据: [doc__Release_0717_.md](s3://lifekernel/data/legacy/weekly_log/2026-W29/drafts/doc__Release_0717_.md)

### 当前状态

- 状态: 推进中
- 结果或产出: 动态 SubAgent 方案与 PR 已进入讨论；Release 文档中“LLM 自己创建 subagent”标记完成；web_reader 已采用轻量模型摘要和落盘方案。
- 待跟进: 动态 SubAgent 数据库持久化、任务树接入、汇总 SubAgent、主 Agent 把关/replan 等仍在后续规划中。

## 主题 5: DATGS/箴研写作质量、评测与 Release 跟进

### 时间线

- **07-13 10:00 ~ 10:30** | 日历/会议 | 本周开始进行 DATGS & RAG 同步会，后续 07-15、07-17 也有同名同步会；视频会议记录显示 07-13、07-15、07-17 的同步会关联 `【Release/0717】`。
  - 证据: [calendar.md](s3://lifekernel/data/legacy/weekly_log/2026-W29/drafts/calendar.md)；[vc.md](s3://lifekernel/data/legacy/weekly_log/2026-W29/drafts/vc.md)
- **07-13 21:31 ~ 21:55** | 私聊/陈泽 | 陈泽将“数智皮书快反研报平台”文档发给汤少坤参考；汤少坤反馈工作台和审校设计不错，认为后端能力仍可复用但前端形态会明显不同，并讨论 `agent_runtime`、`session`、`agent_provider` 等命名。
  - 证据: [p2p_陈泽.md](s3://lifekernel/data/legacy/weekly_log/2026-W29/drafts/p2p_%E9%99%88%E6%B3%BD.md)；[doc_数智皮书快反研报平台.md](s3://lifekernel/data/legacy/weekly_log/2026-W29/drafts/doc_%E6%95%B0%E6%99%BA%E7%9A%AE%E4%B9%A6%E5%BF%AB%E5%8F%8D%E7%A0%94%E6%8A%A5%E5%B9%B3%E5%8F%B0.md)
- **07-16 10:13 ~ 10:35** | DATGS开发组 | 陈泽上传两版教育评估专报并指出写作差异巨大；揭熔阳提出之后做 arena；陈泽建议定期用模型对撰写结果评分以便监控；汤少坤回复“我来做测试系统”。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W29/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **07-16 11:46 ~ 11:47** | DATGS开发组 | 揭熔阳提交 PR #614 下线 drawio 子智能体和 skill，PR #615 上线 5 月版本混合智研；陈泽确定名称为“专业版-5月”，并讨论金色版本模型切换。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W29/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **07-17 11:52 ~ 11:58** | DATGS开发组 | 揭熔阳、陈泽讨论 5 月版本报告质量与 APA 格式；陈泽认为内容质量高，汤少坤建议分析执行轨迹看差异原因。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W29/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **07-17 14:20 ~ 14:36** | DATGS开发组 | 揭熔阳发上午评估材料；汤少坤判断“没有好好利用证据”可能是迭代方向，并说明对方分析的是 agent 执行链路，不是单纯评测，画图更清晰。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W29/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **07-17 15:12 ~ 15:16** | DATGS开发组 | 揭熔阳提交 PR #621“review mechanical source attribution”，修改 Deep Research Skill、Writer 和 Reviewer 中关于来源归因、去 AI 味和审验维度的规则；汤少坤指出测试里出现不合理内容，并因有人在用建议先不合并。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W29/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **07-17 17:13** | DATGS开发组 | 揭熔阳分享发改委“把握九要写好信息稿”参考资料，用于写作风格或内容改进。
  - 证据: [group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W29/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **07-17** | Release 文档 | `【Release/0717】` 中记录写作助手待优化项，包括减少“报告指出”等机械归因、低质量信源只参考不引用、章节撰写关联词优化、图表三线表、减少连接符表述等。
  - 证据: [doc__Release_0717_.md](s3://lifekernel/data/legacy/weekly_log/2026-W29/drafts/doc__Release_0717_.md)

### 当前状态

- 状态: 推进中
- 结果或产出: 已提出撰写评测系统方向；5 月专业版路线进入上线/命名讨论；来源归因审验 PR 已提交但因使用中暂缓合并。
- 待跟进: 撰写 benchmark/arena、执行轨迹分析、写作风格规则与实际输出效果仍需验证。

## 主题 6: 数智皮书快反研报 PRD 与平台方案沉淀

### 时间线

- **07-13 16:19** | 云文档 | `数智皮书快反研报 PRD` 本周被打开，文档当前内容覆盖产品目标、用户与权限、信息架构、智研问答、皮书仓库阅读、快反专报、皮书撰写、文献仓库、数据 Copilot、知识回流等模块。
  - 证据: [doc_数智皮书快反研报_PRD.md](s3://lifekernel/data/legacy/weekly_log/2026-W29/drafts/doc_%E6%95%B0%E6%99%BA%E7%9A%AE%E4%B9%A6%E5%BF%AB%E5%8F%8D%E7%A0%94%E6%8A%A5_PRD.md)
- **07-13 21:31** | 私聊/陈泽 | 陈泽向汤少坤发送 `数智皮书快反研报平台` 文档，说明非实际产品、更多用于 PR，但可以参考。
  - 证据: [p2p_陈泽.md](s3://lifekernel/data/legacy/weekly_log/2026-W29/drafts/p2p_%E9%99%88%E6%B3%BD.md)
- **07-13 21:36 ~ 21:49** | 私聊/陈泽 | 汤少坤阅读后反馈“工作台和审校是真的很不错”，并判断“agent_runtime 抽出来是对的”。
  - 证据: [p2p_陈泽.md](s3://lifekernel/data/legacy/weekly_log/2026-W29/drafts/p2p_%E9%99%88%E6%B3%BD.md)
- **07-17 20:17** | 云文档 | `数智皮书快反研报平台` 本周被打开，文档当前内容强调人机协同研究生产机制、资料处理、数据分析、内容组织、问题发现、专家审阅、来源追溯、审校确认、知识回流等方向。
  - 证据: [doc_数智皮书快反研报平台.md](s3://lifekernel/data/legacy/weekly_log/2026-W29/drafts/doc_%E6%95%B0%E6%99%BA%E7%9A%AE%E4%B9%A6%E5%BF%AB%E5%8F%8D%E7%A0%94%E6%8A%A5%E5%B9%B3%E5%8F%B0.md)

### 当前状态

- 状态: 推进中
- 结果或产出: 已形成 PRD 与平台方案文档，且被用于产品形态和后端架构命名/能力抽象讨论。
- 待跟进: 本周没有采集到汤少坤对这两个文档的直接编辑记录；文档正文变化缺少上一版快照，无法判断本周具体新增内容。

## 零散事实

- **07-13 15:32** | 开发群 | 汤少坤分享 Microsoft ResearchStudio 链接。
  - 证据: [group_开发群.md](s3://lifekernel/data/legacy/weekly_log/2026-W29/drafts/group_%E5%BC%80%E5%8F%91%E7%BE%A4.md)
- **07-15 14:47** | 开发群 | 汤少坤分享论文 `Self-Improvements in Modern Agentic Systems: A Survey`。
  - 证据: [group_开发群.md](s3://lifekernel/data/legacy/weekly_log/2026-W29/drafts/group_%E5%BC%80%E5%8F%91%E7%BE%A4.md)
- **07-16 18:39** | 云文档 | 汤少坤打开自己所有的 `Fayu工作簿`，该文档包含历史周报素材，如 DATGS 流式优化、Dify/AlgoRAG bug 修复、自动撰写、量化问答、知识库、部署等条目；但草稿说明没有上一份快照，不能确认这些条目是本周新增。
  - 证据: [doc_Fayu工作簿.md](s3://lifekernel/data/legacy/weekly_log/2026-W29/drafts/doc_Fayu%E5%B7%A5%E4%BD%9C%E7%B0%BF.md)
- **07-17 11:21** | 私聊/蛋炒饭 | 汤少坤发送文件 `HohaiAutoLogin_v1.4.1_Setup.exe`。
  - 证据: [p2p_蛋炒饭.md](s3://lifekernel/data/legacy/weekly_log/2026-W29/drafts/p2p_%E8%9B%8B%E7%82%92%E9%A5%AD.md)

## 数据覆盖与缺口

- 已使用数据源: [_meta.json](s3://lifekernel/data/legacy/weekly_log/2026-W29/raw/_meta.json)、[group_DATGS开发组.md](s3://lifekernel/data/legacy/weekly_log/2026-W29/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)、[group_开发群.md](s3://lifekernel/data/legacy/weekly_log/2026-W29/drafts/group_%E5%BC%80%E5%8F%91%E7%BE%A4.md)、[p2p_陈泽.md](s3://lifekernel/data/legacy/weekly_log/2026-W29/drafts/p2p_%E9%99%88%E6%B3%BD.md)、[p2p_潘孝权.md](s3://lifekernel/data/legacy/weekly_log/2026-W29/drafts/p2p_%E6%BD%98%E5%AD%9D%E6%9D%83.md)、[p2p_揭熔阳.md](s3://lifekernel/data/legacy/weekly_log/2026-W29/drafts/p2p_%E6%8F%AD%E7%86%94%E9%98%B3.md)、[p2p_蛋炒饭.md](s3://lifekernel/data/legacy/weekly_log/2026-W29/drafts/p2p_%E8%9B%8B%E7%82%92%E9%A5%AD.md)、`data/legacy/weekly_log/2026-W29/drafts/doc_*.md`、[tasks.md](s3://lifekernel/data/legacy/weekly_log/2026-W29/drafts/tasks.md)、[calendar.md](s3://lifekernel/data/legacy/weekly_log/2026-W29/drafts/calendar.md)、[vc.md](s3://lifekernel/data/legacy/weekly_log/2026-W29/drafts/vc.md)、[minutes.md](s3://lifekernel/data/legacy/weekly_log/2026-W29/drafts/minutes.md)、[raw_tasks.json](s3://lifekernel/data/legacy/weekly_log/2026-W29/raw/raw_tasks.json)、[raw_docs_edited.json](s3://lifekernel/data/legacy/weekly_log/2026-W29/raw/raw_docs_edited.json)、[raw_docs_commented.json](s3://lifekernel/data/legacy/weekly_log/2026-W29/raw/raw_docs_commented.json)、[raw_weekly_context.json](s3://lifekernel/data/legacy/weekly_log/2026-W29/raw/raw_weekly_context.json)。
- 未采集或不可用数据源: `minutes.md` 显示未采集到妙记记录；`raw_p2p_刘洋.json`、`raw_p2p_汤少坤.json` 存在但未生成对应可读 draft，推测为空或低内容量；视频会议只有 display_info 和 ID，缺少会议纪要/逐字稿。
- 低置信度记录: 多条图片、文件、Invalid JSON、卡片消息未展开或内容依赖图片识别；本文没有猜测图片内容，只在必要处记录“出现过图片/文件/截图”或省略。
- 采集限制: 多个文档草稿提示“未找到上一份可比对快照”，因此正文摘录只能代表采集时当前内容，不代表本周新增内容；`【Release/0717】` 的最近编辑时间为 2026-07-19 17:28，晚于本周时间范围，本文仅引用其中可与本周消息/任务交叉验证的条目或作为 Release 当前状态记录。
