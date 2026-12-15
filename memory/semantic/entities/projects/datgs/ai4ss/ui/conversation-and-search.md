---
type: Note
title: AI4SS 对话、搜索与运行问题
description: AI4SS 的对话按线程独立运行，消息按即时引导和下一轮投递处理，联网搜索同时受空间授权和任务选择控制。几次看似相同的运行失败，分别涉及空间互斥、跨实例调度和存档连接失效。
tags:
- wiki-curation
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/datgs/ai4ss/ui/conversation-and-search.md
  title: AI4SS 对话、搜索与运行问题（重写前全文）
- resource: "/semantic/entities/projects/datgs/ai4ss-mailbox-event-driven-design.md"
  title: "AI4SS 消息盒子按轮次接续设计"
- resource: "ssh://fayu-dev-tsk/home/tsk/projects/datgs/.dev/ai4ss-redeploy-20261111.YOGoe6/verified-result.json"
  title: "AI4SS客户构建、5000切换与公网及代理验证"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1409"
  title: "即时投递、下一轮排队与乐观显示修复"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/1038"
  title: "对话独立并发、共享写入身份校验及归档删除竞争修复"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1401"
  title: "AI4SS 对话、搜索与运行问题 · answer-bookmark-footer-pr1401"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/1030"
  title: "AI4SS 对话、搜索与运行问题 · checkpointer-pool-health-pr1030"
- resource: "git://lifekernel/cabc4621e8e9e089c6c5e082abdcc20068530891/wiki/projects/datgs/ai4ss-ui-issues.md"
  title: "AI4SS 对话、搜索与运行问题 · original-record-1"
- resource: "http://182.92.185.42:5000/ai4ss"
  title: "AI4SS入口"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1318"
  title: "AI4SS 对话、搜索与运行问题 · PR1318"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1319"
  title: "AI4SS 对话、搜索与运行问题 · PR1319"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/973"
  title: "后端PR973"
- resource: "https://react.dev/reference/react/useOptimistic"
  title: "React官方说明的乐观更新方式"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1326"
  title: "AI4SS 对话、搜索与运行问题 · PR1326"
- resource: "https://www.psycopg.org/psycopg3/docs/advanced/pool.html#connection-quality"
  title: "Psycopg官方连接质量方案"
- resource: "https://docs.sqlalchemy.org/en/20/core/pooling.html#disconnect-handling-pessimistic"
  title: "SQLAlchemy断连文档"
- resource: "https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/"
  title: "AWS重试实践"
- resource: "https://www.postgresql.org/docs/current/libpq-connect.html#LIBPQ-PARAMKEYWORDS"
  title: "PostgreSQL连接参数"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/1031"
  title: "AI4SS 对话、搜索与运行问题 · PR1031"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/1032"
  title: "AI4SS 对话、搜索与运行问题 · PR1032"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1402"
  title: "AI4SS 对话、搜索与运行问题 · PR1402"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1403"
  title: "AI4SS 对话、搜索与运行问题 · PR1403"
---

# AI4SS 对话、搜索与运行问题

### 消息什么时候进入对话

少坤把 steer 定义为 `immediate`，另一种投递是 `after_current`。两者都逐条存入 `agent_sessions_message`，`queued` 表示尚未采用。PR973 将普通 API 的全库扫描改为消息到达和轮次完成时定向接续，重启遗留的排队消息等用户操作相应线程再处理。旧版5006与6007共用 PostgreSQL，却分别用 Redis 42、33库，曾因争抢同一线程触发 `PublicationFenceLost` 和503。开发机后来将 broker、result、cache 对齐 test 的31、32、33库，跨机互斥验证通过。

PR1409让首页首发、空闲发送和引导使用 `immediate`，运行中普通发送等下一轮。HTTP返回前就显示消息，队列只留未绑定轮次的 `queued/after_current`。引导修改原消息，正式正文按消息ID替换临时项。结果不明时重试沿用原ID、投递方式、正文和附件，避免幂等校验失败。

### 运行、搜索与阅读

空间整轮加锁曾让另一条研究创建时收到409。PR1038改为同线程串行、独立线程并行，知识写入核对线程、轮次、修订和活动Run，保留短时写锁与版本校验。共享Sandbox文件仍会后写覆盖。

联网须同时开启空间 `resource_scope.use_search` 和任务 `config.use_search`。空间默认关闭，撤销授权会保留任务选择。空闲冻结任务可在材料ID不变时切换，运行中禁改。真实检索 asyncio 文档展示了8个网页来源。长回复由消息区独立滚动，加载历史补偿阅读位置，输入框和右栏保持可见。

### 存档与发布

两次“你好”已获202，随后在 LangGraph `aget_tuple` 读到断开的连接，模型用量均为0。长驻 Psycopg 池增加借出前验活，真实断连回归通过，最初断连原因仍缺数据库日志。收藏主入口也改到成功轮次末尾的完整助手正文，过程说明可选段收藏。

我误将这两项修复合入 `main`，触发正式后端发布。撤回后已核验正式后端及本机恢复，重提 `develop` 的PR1032、1403当时待合并。含PR1409的 `develop@60a8d1b74` 用 `yarn build:customer ai4ss` 恢复5000，页面、28项静态资源、公网和5006代理检查通过。通用构建会选默认客户 `datgs`。

[现场记录《AI4SS客户构建、5000切换与公网及代理验证》](ssh://fayu-dev-tsk/home/tsk/projects/datgs/.dev/ai4ss-redeploy-20261111.YOGoe6/verified-result.json)

延伸阅读　[AI4SS UI 问题入口](/semantic/entities/projects/datgs/ai4ss-ui-issues.md) · [AI4SS 10月31日集成与续验记录](/episodic/2026/10/31/ai4ss-acceptance-2026-10-31.md) · [AI4SS 10月前端部署与验收历史](/semantic/entities/projects/datgs/ai4ss/frontend-deployment-2026-10.md) · [AI4SS 前端页面与组件约定](/semantic/entities/projects/datgs/ai4ss-frontend-components.md)

[《AI4SS 对话、搜索与运行问题》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/datgs/ai4ss/ui/conversation-and-search.md)
