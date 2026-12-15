---
type: Research Record
title: Python 异步任务队列与 FastAPI 新项目选型
description: 面向原生异步的 FastAPI 新项目，我倾向先用 Taskiq 评估普通后台任务。若失败后需要从已完成的步骤继续，Hatchet、DBOS 和 Temporal 更值得优先比较。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/engineering/python-task-queues.md
  title: Python 异步任务队列与 FastAPI 新项目选型（重写前全文）
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/2026-10-12-async-task-queue-evaluation.md"
  title: "Python 异步任务队列与 FastAPI 新项目选型 · original-research-record"
- resource: "https://benavlabs.github.io/FastAPI-boilerplate/user-guide/background-tasks/"
  title: "Python 异步任务队列与 FastAPI 新项目选型 · Fastro / FastAPI Boilerplate"
- resource: "https://docs.fullstack.litestar.dev/latest/"
  title: "Python 异步任务队列与 FastAPI 新项目选型 · Litestar Fullstack"
- resource: "https://pydantic.dev/docs/ai/capabilities/durable_execution/overview/"
  title: "Python 异步任务队列与 FastAPI 新项目选型 · Pydantic AI"
- resource: "https://fastapi.tiangolo.com/tutorial/background-tasks/"
  title: "FastAPI 官方后台任务文档"
- resource: "https://taskiq-python.github.io/framework_integrations/taskiq-with-fastapi.html"
  title: "Taskiq 集成"
- resource: "https://github.com/tobymao/saq"
  title: "Python 异步任务队列与 FastAPI 新项目选型 · SAQ"
- resource: "https://docs.hatchet.run/v1"
  title: "Python 异步任务队列与 FastAPI 新项目选型 · Hatchet"
- resource: "https://docs.dbos.dev/python/tutorials/workflow-tutorial"
  title: "DBOS 异步工作流"
- resource: "https://github.com/temporalio/sdk-python"
  title: "Python 异步任务队列与 FastAPI 新项目选型 · Temporal Python SDK"
- resource: "https://procrastinate.readthedocs.io/en/stable/discussions.html"
  title: "Python 异步任务队列与 FastAPI 新项目选型 · Procrastinate"
- resource: "https://github.com/python-arq/arq"
  title: "Python 异步任务队列与 FastAPI 新项目选型 · ARQ"
- resource: "https://taskiq-python.github.io/guide/cli.html"
  title: "Python 异步任务队列与 FastAPI 新项目选型 · Taskiq CLI"
- resource: "https://taskiq-python.github.io/guide/state-and-deps.html"
  title: "状态与依赖"
- resource: "https://raw.githubusercontent.com/taskiq-python/taskiq-redis/1.2.4/taskiq_redis/redis_broker.py"
  title: "taskiq-redis 1.2.4 源码"
- resource: "https://docs.hatchet.run/v1/architecture-and-guarantees"
  title: "Hatchet 保证"
- resource: "https://docs.dbos.dev/python/programming-guide"
  title: "DBOS 编程指南"
---

# Python 异步任务队列与 FastAPI 新项目选型

## 先问任务失败后要从哪里继续

文档处理会依次经历转换、提取文本和图片、模型处理、写入 ES、生成摘要。若 ES 写入失败后可以整篇重跑，普通持久队列就值得评估。若希望复用昂贵的模型结果，只重试写入，就要把阶段和输出显式建模。Hatchet 提供运行界面、并发控制和恢复能力，DBOS 可借 PostgreSQL 保存步骤结果，Temporal 适合长时间、跨服务流程，但要承担工作流确定性、版本兼容和服务运维成本。大文件宜外存并传引用，外部写入仍需幂等。

普通 FastAPI 异步任务我优先考虑 Taskiq，有 `taskiq-fastapi` 集成且可替换 broker。SAQ 支持 Redis 或 PostgreSQL，附简易管理界面。希望统一用 PostgreSQL 排队时也可看 Procrastinate。FastAPI 的 `BackgroundTasks` 在应用进程内执行，满足不了持久队列需求。调研时 ARQ 已进入仅维护模式，公开采用案例也不足以排出新项目市场份额。

## DARPA 换执行器能得到什么

当时 Celery 用一个 worker、五个 prefork 子进程，各自复用 `asyncio.Runner`。Taskiq 可让一个进程并发执行五个协程，直接 await 投递和资源管理，共用连接池，每项任务仍独享数据库会话与业务上下文。全局文档上限仍由数据库控制为五。阻塞操作要主动移出事件循环，协程取消也缺少单独终止子进程的隔离能力。

我读过 Taskiq 0.13.0 与 taskiq-redis 1.2.4 的源码。PubSub 缺少持久确认，ListQueue 弹出即领取。RedisStreamBroker 支持确认，但默认十分钟就可能接管仍在运行的任务，静默队列还会因监听循环跳过 pending 接管而延迟恢复。应保留数据库定时恢复，验证领取保护、幂等和各层重试是否重叠。

现有 `TaskDispatcher`、数据库待办和进度机制可以复用。迁移仍涉及附件、沙箱、索引、Wiki 等消费者，以及调度、超时、监控和直接投递调用。那次只做了源码和资料比较，未跑故障或性能对照，少坤也未决定迁移。

[《Python 异步任务队列与 FastAPI 新项目选型》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/engineering/python-task-queues.md)
