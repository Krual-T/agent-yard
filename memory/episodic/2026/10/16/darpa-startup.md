---
type: Research Record
title: DARPA 统一启动、停止与沙箱依赖
description: DARPA 曾因共享沙箱网络和代理缺失而无法执行命令，普通文件读写仍然正常。统一启动改造把 Docker、沙箱依赖、API、两类 worker 和调度器纳入同一套就绪检查与进程管理。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/2026-10-16-unified-startup.md
  title: DARPA 统一启动、停止与沙箱依赖（重写前全文）
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/2026-10-16-unified-startup.md"
  title: "DARPA 统一启动、停止与沙箱依赖 · original-research-record"
---

# DARPA 统一启动、停止与沙箱依赖

DARPA 对话验收时，沙箱在创建容器前就返回 `sandbox_network_unavailable`。开发机已有镜像，Docker 也能正常查询，缺的是 `sandbox_network` 和 `sandbox-squid-proxy`。普通文件读写走主机目录，所以写稿和稿件检查仍能成功。

旧停止流程可能通过 Compose down 删除闲置网络和代理，启动流程却没有对应的恢复步骤，API 和 Taskiq 就绪检查也没覆盖沙箱。日志没能定位具体是哪次停止删除了资源。DARPA 和 DATGS 共用这套网络与代理，停止单个项目时应保留它们。

### 统一启停

少坤要求统一管理 API 和 worker，并用中文、颜色和图标显示进度。改造沿用 `app.sh`、`startup.py` 和 `process_manager.py`。先检查 Docker 引擎及 `agent-harness/sandbox:latest`，再按 Compose 配置创建或复用网络与代理，验证 Squid 健康和地址。依赖就绪后才启动 API、业务与维护两类 Taskiq worker 及调度器，全部通过检查后发布 `.tmp/app.pid`。

任一受管服务意外退出，主进程停止其余服务并返回失败。正常停止先发 `SIGTERM`，默认等待 60 秒后清理残留进程组和后代。按项目目录识别主进程，PID 文件丢失也能查找，嵌套工作树互不接管。

在开发机 `/home/tsk/projects/darpa_fullstack`，前后端启停用 `./service/run.sh`，仅后端用 `./service/backend-start.sh`，停止时追加 `stop`。`./darpa_backend/app.sh status` 查看状态，完整日志在 `darpa_backend/logs/app.log`。service 停止入口使用 `--keep-docker` 保留沙箱容器，普通 `app.sh stop` 只清理项目、用户及组件标签均匹配的容器。

fullstack `73962e1b` 和后端 `67ae6f33` 已合入开发机 `develop`。该次启动耗时 18 秒，管理进程下 10 个子进程就绪。真实沙箱成功执行 Python 并连接 `172.28.0.2:3128`，外网站点可达性未测。后端治理检查 44 项通过，相关测试 895 项通过、1 项跳过。

延伸阅读　[DARPA Agent 对话与工具展示改造记录](/semantic/entities/projects/darpa/2026-10-15-agent-tool-display.md)

[《DARPA 统一启动、停止与沙箱依赖》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/2026-10-16-unified-startup.md)
