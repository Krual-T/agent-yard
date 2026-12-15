---
type: Research Record
title: Python 异步任务队列与 FastAPI 新项目选型
description: 面向原生异步的 FastAPI 新项目，我倾向先用 Taskiq 评估普通后台任务。若失败后需要从已完成的步骤继续，Hatchet、DBOS 和 Temporal 更值得优先比较。
status: draft
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/semantic/concepts/engineering/python-task-queues.md
  title: Python 异步任务队列与 FastAPI 新项目选型（重写前全文）
---

# Python 异步任务队列与 FastAPI 新项目选型

## 先问任务失败后要从哪里继续

文档处理会依次经历转换、提取文本和图片、模型处理、写入 ES、生成摘要。若 ES 写入失败后可以整篇重跑，普通持久队列就值得评估。若希望复用昂贵的模型结果，只重试写入，就要把阶段和输出显式建模。Hatchet 提供运行界面、并发控制和恢复能力，DBOS 可借 PostgreSQL 保存步骤结果，Temporal 适合长时间、跨服务流程，但要承担工作流确定性、版本兼容和服务运维成本。大文件宜外存并传引用，外部写入仍需幂等。

普通 FastAPI 异步任务我优先考虑 Taskiq，有 `taskiq-fastapi` 集成且可替换 broker。SAQ 支持 Redis 或 PostgreSQL，附简易管理界面。希望统一用 PostgreSQL 排队时也可看 Procrastinate。FastAPI 的 `BackgroundTasks` 在应用进程内执行，满足不了持久队列需求。调研时 ARQ 已进入仅维护模式，公开采用案例也不足以排出新项目市场份额。

## DARPA 换执行器能得到什么

当时 Celery 用一个 worker、五个 prefork 子进程，各自复用 `asyncio.Runner`。Taskiq 可让一个进程并发执行五个协程，直接 await 投递和资源管理，共用连接池，每项任务仍独享数据库会话与业务上下文。全局文档上限仍由数据库控制为五。阻塞操作要主动移出事件循环，协程取消也缺少单独终止子进程的隔离能力。

我读过 Taskiq 0.13.0 与 taskiq-redis 1.2.4 的源码。PubSub 缺少持久确认，ListQueue 弹出即领取。RedisStreamBroker 支持确认，但默认十分钟就可能接管仍在运行的任务，静默队列还会因监听循环跳过 pending 接管而延迟恢复。应保留数据库定时恢复，验证领取保护、幂等和各层重试是否重叠。

现有 `TaskDispatcher`、数据库待办和进度机制可以复用。迁移仍涉及附件、沙箱、索引、Wiki 等消费者，以及调度、超时、监控和直接投递调用。那次只做了源码和资料比较，未跑故障或性能对照，少坤也未决定迁移。

[《Python 异步任务队列与 FastAPI 新项目选型》的完整记录和引用](/archive/records/semantic/concepts/engineering/python-task-queues.md)
