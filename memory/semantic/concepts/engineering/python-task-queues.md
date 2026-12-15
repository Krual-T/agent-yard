---
type: Research Record
title: "Python 异步任务队列与 FastAPI 新项目选型"
description: "研究记录：Python 异步任务队列与 FastAPI 新项目选型；适用日期与验证范围见正文"
status: draft
sources:
  - id: original-research-record
    resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/2026-10-12-async-task-queue-evaluation.md"
    author: project:lifekernel
generated:
  by: agent:jarvis
  at: "2026-12-15T20:09:02+08:00"
---

# Python 异步任务队列与 FastAPI 新项目选型

调研日期：2026-10-12。范围为官方文档、发布源码及公开采用案例；没有安装候选、跑性能对照或修改 DARPA 服务。以下建议是 Jarvis 的分析，不代表用户已决定迁移。

用户补充要求：从当下 Python 新项目、原生异步和 FastAPI 生态出发比较，不仅考虑现有 Celery 的迁移成本。

## 判断

普通 FastAPI 后台任务优先评估 Taskiq，SAQ 是轻量备选；要求多阶段恢复、运行历史及任务治理时，应同时比较 Hatchet、DBOS、Temporal。Celery 仍是已有大生态的选择，但不应仅因历史普及而成为 async-first 新项目的默认答案。创建年份本身也不应成为排除依据。

本轮没有找到能区分新旧项目的可靠采用率调查，不能声称某框架已是新项目第一。PyPI 下载包含 CI、重复安装及间接依赖，GitHub 星标代表关注，均不等于生产项目数。

具体采用证据：

- [Fastro / FastAPI Boilerplate](https://benavlabs.github.io/FastAPI-boilerplate/user-guide/background-tasks/) 当前后台任务采用 Taskiq。
- [Litestar Fullstack](https://docs.fullstack.litestar.dev/latest/) 参考项目采用 SAQ；这是异步 Web 项目的采用实例，不能据此推断 FastAPI 官方推荐 SAQ。
- [Pydantic AI](https://pydantic.dev/docs/ai/capabilities/durable_execution/overview/) 将 Temporal、DBOS、Prefect 等作为持久执行集成。这支持把工作流恢复纳入 AI 应用选型，不能据此推出市场份额。
- [FastAPI 官方后台任务文档](https://fastapi.tiangolo.com/tutorial/background-tasks/) 仍以 Celery 举例说明跨进程任务；没有指定唯一的原生异步队列。BackgroundTasks 在应用进程中执行，不满足本项目持久队列需求。

## 候选比较

| 候选 | 执行及部署方式 | 适用判断 |
| --- | --- | --- |
| Taskiq | 原生 asyncio；可插拔 broker，提供 taskiq-fastapi 集成 | 优先评估普通 FastAPI 异步任务；确认、恢复语义必须结合具体 broker |
| SAQ | asyncio；Redis 或 PostgreSQL；附简易任务管理 UI | 倾向少量配置、后台任务管理的轻量方案 |
| Hatchet | 原生异步 Python SDK；独立任务／工作流平台，可自托管 | 需要运行界面、并发限流、多阶段任务及恢复时重点评估；增加平台运维 |
| DBOS | Python 工作流库；数据库保存步骤结果，生产推荐 PostgreSQL | 希望以数据库和少量装饰器获得步骤恢复；需遵守工作流及步骤约束 |
| Temporal | Python 异步 SDK；独立服务或云服务 | 复杂、长时间、跨服务流程；工作流确定性、版本兼容及运维成本需要接受 |
| Procrastinate | PostgreSQL 持久任务队列，支持异步并发 | 想统一到 PostgreSQL 队列时值得考虑；应梳理与现有待办表的职责 |
| ARQ | asyncio + Redis | 官方仓库已标记仅维护模式，本轮不列为新项目首选 |

来源：[Taskiq 集成](https://taskiq-python.github.io/framework_integrations/taskiq-with-fastapi.html)、[SAQ](https://github.com/tobymao/saq)、[Hatchet](https://docs.hatchet.run/v1)、[DBOS 异步工作流](https://docs.dbos.dev/python/tutorials/workflow-tutorial)、[Temporal Python SDK](https://github.com/temporalio/sdk-python)、[Procrastinate](https://procrastinate.readthedocs.io/en/stable/discussions.html)、[ARQ](https://github.com/python-arq/arq)。

## Taskiq 对当前项目的直接价值与边界

当前 Celery 一个 worker、五个 prefork 执行子进程，每个子进程通过复用的 asyncio.Runner 运行异步业务。Taskiq 可由一个执行进程并发运行五个独立协程任务，也可多进程部署。每个任务完成后释放名额，不等待其他任务全部完成。数据库全局文档上限仍控制为五，不随框架参数自动增加。

可移除同步转异步 Runner 桥接，任务投递、资源初始化和关闭可以直接 await。异步任务可在同一进程复用连接池，但每份任务仍需独立数据库会话和业务上下文；不会共享原 HTTP 请求对象。[Taskiq CLI](https://taskiq-python.github.io/guide/cli.html)、[状态与依赖](https://taskiq-python.github.io/guide/state-and-deps.html)。

减少进程及重复资源的开销是合理预期，本轮没有测得节省比例。模型延迟、额度限制、磁盘和解析 CPU 不会因框架更换自动消失。同步顶层任务可由 Taskiq 调度至 executor，但 async 函数内部的阻塞代码仍需主动移至线程／进程。协程超时取消也不等价于 prefork 强制终止单个执行进程。

项目源码已读范围：开发机 darpa_backend 的 app/core/celery/dispatch.py、factory.py、topology.py、知识库 celery_tasks.py 和文档执行服务。现有 TaskDispatcher 已抽象 enqueue、health、queue_depths，可以复用；数据库待办、metadata、阶段错误、前端进度不需要因更换执行器而重建。

迁移仍涉及任务注册、直接 send_task 调用、启动关闭、取消、超时、周期调度、监控及健康检查。消费者除文档外还包括附件、sandbox、索引、Wiki 和维护任务。不能宣称只改装饰器即可全项目迁移。现有模型／ES 重试和应用队列恢复也不能无判断叠加框架重试。

## Redis broker 的固定版本源码发现

审查 Taskiq 0.13.0 与 taskiq-redis 1.2.4。以下是源码分析，未运行故障复现，不外推其他 broker。

[taskiq-redis 1.2.4 源码](https://raw.githubusercontent.com/taskiq-python/taskiq-redis/1.2.4/taskiq_redis/redis_broker.py)：PubSub 不提供任务持久确认；ListQueue 使用弹出领取，没有完成后确认。RedisStreamBroker 支持确认，但有两个与长文档直接相关的边界：

1. 默认未确认接管阈值为十分钟；原任务仍运行也可能达到该阈值，须结合执行时长、幂等及数据库领取保护配置。
2. listen 在没有新消息时直接继续下一轮，跳过后面的 pending 接管。因此仅靠该循环不能保证静默队列中遗留任务及时恢复；现有数据库定时恢复应保留并验证。

这些限制要求评估 broker 配置及恢复路径，不代表 Taskiq 的所有部署都会丢任务。

## 比更换执行器更大的收益

文档流程可表达为：转换 → 提取文本／图片 → 模型处理 → ES 写入 → 摘要。目前恢复主要以文档为单位。Taskiq 可以更自然地执行这份异步任务，但不会自动获得阶段级断点恢复。

若明确要求模型处理完成后 ES 失败只重试写入、进程重启后复用已完成步骤，应评估持久工作流，并将阶段及输出显式建模。Hatchet、DBOS、Temporal 可提供相关机制，但都不会自动持久化任意局部变量；大文件应存外部存储并传引用，外部写入仍需幂等。

[Hatchet 保证](https://docs.hatchet.run/v1/architecture-and-guarantees) 明确任务至少一次执行；[DBOS 编程指南](https://docs.dbos.dev/python/programming-guide) 解释步骤检查点恢复。不能将它们描述为 ES 等外部副作用绝对只执行一次。

因此，新建同类项目时：普通独立任务优先 Taskiq；若阶段恢复和运行可视化已是明确需求，将 Hatchet 与 DBOS 纳入第一轮评估，复杂跨服务工作流再重点比较 Temporal。当前只形成选型建议，没有迁移决定或部署变化。
