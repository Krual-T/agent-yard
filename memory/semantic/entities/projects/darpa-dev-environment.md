---
type: Note
title: DARPA 开发机前后端联调环境
description: DARPA 在松风开发机上从各仓库最新的 `origin/main` 建独立主题工作树，开发、验证和修订沿用同一工作树，默认交付到面向 `main` 的 PR。组合验收、合并和共享服务更新分别按少坤的授权执行。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa-dev-environment.md
  title: DARPA 开发机前后端联调环境（重写前全文）
- resource: "/episodic/2026/10/16/darpa-startup.md"
  title: "DARPA 统一启动、停止与沙箱依赖"
- resource: "git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/lifekernel/pre-question-judgments/2026-W43.md"
  title: "提问前判断记录：2026-W43"
- resource: "/semantic/entities/projects/development.md"
  title: "通用开发协作原则"
- resource: "/semantic/entities/projects/lifekernel/development/development-workflow-design.md"
  title: "DARPA 开发流程改造方案：依赖复用与独立 PR"
- resource: "/semantic/entities/projects/lifekernel/evolution-effectiveness.md"
  title: "LifeKernel 演进 Skill 效果评估与退役"
- resource: "/semantic/entities/projects/darpa-benchmark-retrieval-model.md"
  title: "DARPA 对标镜鉴实体与检索建模"
- resource: "/semantic/entities/projects/darpa/agent/benchmarking.md"
  title: "DARPA 对标镜鉴应用与查询契约"
- resource: "/semantic/entities/projects/darpa/agent/research-and-writing.md"
  title: "DARPA 调研与写作协作"
- resource: "/semantic/entities/projects/darpa/agent/async-messaging.md"
  title: "DARPA 异步子智能体与消息投递"
- resource: "/semantic/entities/projects/darpa/agent/context-memory.md"
  title: "DARPA 对话容量与上下文整理"
- resource: "/semantic/entities/projects/darpa/agent/clarification-ui.md"
  title: "DARPA 提问与回答交互"
- resource: "/semantic/entities/projects/darpa/agent/thinking-model.md"
  title: "DARPA Agent 模型配置与思考展示"
- resource: "/semantic/entities/projects/darpa/agent/architecture.md"
  title: "DARPA Agent 角色、资源与平行对话"
- resource: "/semantic/entities/projects/darpa/task-queue.md"
  title: "DARPA 后台任务与 Taskiq 切换"
- resource: "/semantic/entities/projects/darpa/testing-governance.md"
  title: "DARPA 测试与提交门禁"
- resource: "/semantic/entities/projects/darpa/development-history.md"
  title: "DARPA 开发环境历史与提交映射"
- resource: "conversation://codex/01a16830-bb8d-7dd0-82a6-88aaae63f351"
  title: "DARPA 开发机前后端联调环境 · owner-independent-development-20261023"
- resource: "conversation://codex/01a16204-3d21-7ab2-a7ca-897a35459f3e"
  title: "DARPA 开发机前后端联调环境 · owner-branch-prefix-20261022"
- resource: "conversation://lifekernel/2026-10-22-worktree-practices"
  title: "DARPA 开发机前后端联调环境 · owner-parallel-pr-policy-20261022"
- resource: "conversation://codex/01a1535e-1f30-7f60-9073-f6c1c544f204"
  title: "DARPA 开发机前后端联调环境 · owner-worktree-lifecycle-20261019"
- resource: "conversation://codex/01a13fd1-8351-7761-86e9-0bea7ccb5603"
  title: "DARPA 开发机前后端联调环境 · owner-unified-startup-20261016"
- resource: "conversation://codex/01a13ec8-6b21-7bd2-bfdf-f22c84935ce1"
  title: "DARPA 开发机前后端联调环境 · owner-development-service-restart-20261015"
- resource: "conversation://lifekernel/2026-10-15-worktree-integration-policy"
  title: "DARPA 开发机前后端联调环境 · owner-worktree-integration-policy-20261015"
- resource: "conversation://codex/01a13e13-0701-7523-84d9-051033eea512"
  title: "DARPA 开发机前后端联调环境 · owner-development-location-policy-20261015"
- resource: "git://lifekernel/263ccb9/wiki/projects/darpa-dev-environment.md"
  title: "DARPA 开发机前后端联调环境"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/35"
  title: "DARPA 开发机前后端联调环境 · fullstack PR #35"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/58"
  title: "DARPA 开发机前后端联调环境 · backend PR #58"
---

# DARPA 开发机前后端联调环境

## 每个主题从哪里开始

在 `fayu-dev-tsk` 上用 `tsk` 开发，主工作区为 `/home/tsk/projects/darpa_fullstack`，`darpa_backend` 有独立 Git 根。个人电脑副本供查阅，开发机不可达时说明阻塞，少坤另指定环境时按其要求执行。

先检查两仓实际状态，保留其他任务的修改。分别抓取远端 `main`，从更新后的 `origin/main` 建 `user/tangshaokun/` 前缀的主题分支。外层工作树放在 `/home/tsk/projects/worktrees/darpa/<任务名>/darpa_fullstack`，后端由自己的仓库在其中另建 `darpa_backend` 工作树。已有任务树就复用，开发、测试、提交和 PR 修订都在原树完成。同步新 `main` 用普通 merge，冲突在主题分支解决并验证。交付后回收闲置工作树，保留分支和提交。

旧流程曾主动集成到 `develop`。PDF 任务集成后换了 Hook 入口，容器又缺 Pandoc、挂载有误，说明直接测试和提交检查都要使用任务自身的环境。新树需准备后端 `.env`、前端 `.env.local`，分别用 `uv sync --locked` 和 `pnpm install --frozen-lockfile` 安装依赖。脚本沿用配置中的数据库和 Redis，测试要选可丢弃资源。

各主题直接向 `main` 提 PR。少坤希望在开发机模拟合并多个 PR 做组合验收，当时尚未落实 test 分支和容器方案。

## 共享实例怎样更新

收到更新要求后，先确认两仓版本、目标实例、活动任务、构建、锁和未交付代码。前端构建会先停服务，占用情况不清时先复查。主工作区内仅后端用 `./service/backend-start.sh`，仅前端用 `./service/frontend-build.sh && ./service/frontend-start.sh`，两端一起用 `./service/frontend-build.sh && ./service/run.sh`。

规则 PR #35、#58 合入后的运行验收中，外层 `be5aee7b`、后端 `49e8b632` 构建启动通过，API、两类 worker 和调度器就绪，开发机内 7000 登录页、7006 文档和 OpenAPI 均返回 200，未跑完整业务回归。旧转发入口当时连接失败，可通过 VS Code 或 SSH 转发 7000。6006 属于 DATGS。

延伸阅读　[Git worktree 最佳实践与当前开发流程诊断](/semantic/concepts/engineering/git-worktrees.md) · [Worktree 回收盘点与开发规则执行链路](/episodic/2026/10/23/investigations/git-worktrees/2026-10-23-worktree-inventory.md) · [DARPA Agent 评测与 Langfuse 平台](/semantic/entities/projects/darpa/agent/evaluation.md) · [DARPA 并发开发冲突核查：规则版本、共享集成与 PR 入口](/episodic/2026/10/23/investigations/git-worktrees/2026-10-23-concurrent-development-audit.md)

[《DARPA 开发机前后端联调环境》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa-dev-environment.md)
