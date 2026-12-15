---
type: Research Record
title: "DARPA 统一启动、停止与沙箱依赖"
description: "研究记录：DARPA 统一启动、停止与沙箱依赖；适用日期与验证范围见正文"
status: draft
sources:
  - id: original-research-record
    resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/2026-10-16-unified-startup.md"
    author: project:lifekernel
generated:
  by: agent:jarvis
  at: "2026-12-15T19:49:01+08:00"
---

# DARPA 统一启动、停止与沙箱依赖

2026-10-16，汤少坤要求修复沙箱启动依赖，将启动和停止提示改为中文并增加颜色、图标，同时统一管理 API 和 worker。实现沿用现有 `app.sh`、`startup.py` 与 `app/core/process_manager.py`，fullstack 的 `service/` 继续作为日常入口。

## 实施与运行版本

开发主机为 `fayu-dev-tsk`，任务工作树为 `/home/tsk/projects/worktrees/darpa/unified-startup/darpa_fullstack`，后端位于其独立 `darpa_backend` 仓库；两个任务分支均为 `dev/unified-startup`。

fullstack `73962e1b`、backend `67ae6f33` 已分别快进合入主工作区 `/home/tsk/projects/darpa_fullstack` 及其后端仓库的 `develop`。后端已通过 `./service/backend-start.sh` 重启，2026-10-16 14:12 的主 PID 为 `830946`；API、业务任务 worker、维护任务 worker、调度器均就绪，管理进程下共 10 个子进程。前端代码未变，本次未重建前端。

重启前核对了同项目任务、运行进程、服务锁、主工作区修改、数据库任务状态和 Redis 队列。当时没有正在进行的对话或资料解析，任务队列也没有积压，Agent 运行租约为零；4 个历史等待输入的轮次没有运行租约。其他活跃 DARPA 任务当时在制作独立评测原型，没有使用该实例。fullstack 原有 `.vscode/settings.json` 修改保留。

## 启动与停止规则

启动依次完成：

1. 检查 Docker 引擎和 `agent-harness/sandbox:latest` 镜像。
2. 读取既有 Compose 配置，创建缺失的网络和代理，或者复用已有代理；验证 Squid 健康状态和配置中的网络地址。
3. 启动 API、两类 Taskiq worker 和调度器。
4. 等待全部 worker 就绪及 API HTTP 检查通过，再发布 `.tmp/app.pid` 并报告成功。

依赖失败会阻止应用子进程启动；服务启动失败会清理已创建的进程。API 或其他受管理服务运行中意外退出，管理进程停止其余服务并返回失败。启动期间持续显示本次管理进程的中文进度，后台入口使用管理进程的阶段超时，不另设固定的 65 秒总期限。

每个进程拥有自己的 PID，统一管理对象是主进程。各服务有独立进程组，由主进程发送 `SIGTERM`、等待正常收尾；默认 60 秒后清理剩余进程组与后代进程。服务主进程退出后遗留的 worker 仍能被清理。按项目工作目录识别主进程，停止外层项目不会接管嵌套工作树。PID 文件丢失时仍可找到当前项目的管理进程。

`kill <主 PID>` 默认发送 `SIGTERM`，支持上述收尾流程。`kill -9` 无法触发程序清理，因此日常使用统一停止入口。生产环境进一步需要宿主机或容器平台托管异常恢复时，沿现有 README 的 systemd、Compose 或 Kubernetes 部署方式管理；本次没有额外安装服务管理器。

共享 Squid、网络和 Docker 引擎始终保留。`app.sh stop` 只清理同时符合当前项目路径、用户和组件标签的沙箱容器；`--keep-docker` 保留这些容器，fullstack 的 service 停止入口使用该选项。直接向主 PID 发送 `SIGTERM` 停止后端子进程，不执行额外 Docker 容器清理。

## 日常命令与日志

在开发机 `/home/tsk/projects/darpa_fullstack` 执行：

| 目的 | 命令 |
| --- | --- |
| 启动或重启前后端 | `./service/run.sh` |
| 停止前后端 | `./service/run.sh stop` |
| 仅启动或重启后端 | `./service/backend-start.sh` |
| 仅停止后端 | `./service/backend-start.sh stop` |
| 查看后端状态和主 PID | `./darpa_backend/app.sh status` |

管理提示采用中文，`◷` 表示进行中，`✓` 表示成功，`⚠` 表示警告，`✗` 表示失败。脚本进度在终端使用颜色，重定向或设置 `NO_COLOR=1` 时输出纯文本；第三方框架原始日志及异常详情仍保留，供定位故障。

完整后端日志位于 `darpa_backend/logs/app.log`；本次真实启动输出保存为开发机 `service/.run/backend-startup-20261016.log`，包含四个阶段、服务 PID、健康检查及耗时。运行日志不进入 Git。实际启动成功输出为：

```text
✓ 沙箱网络与代理已就绪，耗时 0.5 秒
✓ API 健康检查通过：http://127.0.0.1:7006/docs，耗时 11.9 秒
✓ 后端全部就绪，主 PID=830946，总耗时 18 秒
```

## 验证证据与范围

- 后端提交门禁：治理检查 44 passed；相关测试 895 passed、1 skipped。跳过项不计为通过。验证环境使用独立 Python 3.12 虚拟环境、可丢弃 PostgreSQL、Redis 和文件目录，安装项目已有的 `knowledge-parsers` 可选依赖。
- 正式 `startup.py` 的真实跨进程验证覆盖 API、两类 Taskiq worker、调度器、认证 HTTP 附件上传、异步解析和主 PID 停止后的进程退出。
- 生命周期覆盖重复启动拒绝、PID 文件丢失、API 意外退出、忽略终止信号的进程、服务退出后遗留的 fork 后代，以及嵌套工作树隔离。
- Docker 验证使用真实 Compose、Squid 和独立测试网络，覆盖依赖创建、健康代理复用、健康检查失败阻止应用启动、按项目及用户清理容器和 Docker 不可连接时明确失败。
- fullstack 的 4 项真实 Next.js 停止回归通过，覆盖普通停止、持续 SSE、重复停止及错误身份或目录的拒绝；Shell 语法与差异检查通过。
- 开发环境共享代理 `running/healthy`，配置挂载来自主工作区。真实沙箱镜像在 `sandbox_network` 中执行 Python 命令成功，并连接 `172.28.0.2:3128`；该检查不等同于外网站点可达性验证。
- 重启后 `7000/login`、`7006/docs`、`7006/openapi.json` 均返回 HTTP 200。后端主 PID 及四个直属服务进程的父子关系符合设计。

本次没有推送中央远程、修改业务数据库或重置会话。此前沙箱网络缺失的调查依据见[工具界面验收中的沙箱排查](/semantic/entities/projects/darpa/2026-10-15-agent-tool-display.md#沙箱不可用原因排查2026-10-16)。
