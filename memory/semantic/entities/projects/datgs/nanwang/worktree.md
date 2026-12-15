---
type: Note
title: DATGS 南网独立开发环境
description: 南网源码开发在 `fayu-dev-tsk`，研究写作的 4536 实例在独立测试机 `datgs-nanwang-policy-test`。旧 `nanwang-develop` 工作树已回收，恢复开发要重新核对远端基线、工作树和运行依赖。
tags:
- work
- datgs
- nanwang
- worktree
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/datgs/nanwang/worktree.md
  title: DATGS 南网独立开发环境（重写前全文）
- resource: "conversation://codex/01a19299-8e3f-7d73-8ce7-f38d91ac4642"
  title: "DATGS 南网独立开发环境 · backend-worktree-cleanup-request"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/948"
  title: "DATGS 南网独立开发环境 · research-delegation-pr948"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/947"
  title: "DATGS 南网独立开发环境 · factual-templates-pr947"
- resource: "conversation://codex/01a18cb1-551c-71e3-b2f3-72e8c5bd972b"
  title: "DATGS 南网独立开发环境 · writing-handoff-deployment-request"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/946"
  title: "DATGS 南网独立开发环境 · writing-handoff-pr946"
- resource: "conversation://codex/01a18bd3-7ae4-7b72-9e30-1811ae8e6b10"
  title: "DATGS 南网独立开发环境 · direct-writing-deployment"
- resource: "conversation://lifekernel/2026-09-29-datgs-nanwang-worktree"
  title: "DATGS 南网独立开发环境 · owner-worktree-request"
- resource: "ssh://fayu-dev-tsk/home/tsk/projects/datgs-backend-nanwang"
  title: "DATGS 南网独立开发环境 · development-checkout"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/942"
  title: "DATGS 南网独立开发环境 · PR #942"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/856"
  title: "PR #856：迁移量化库与知识库描述为后端模型生成"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/855"
  title: "PR #855：优化南网知识库描述生成提示词"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/854"
  title: "DATGS 南网独立开发环境 · PR #854"
---

# DATGS 南网独立开发环境

## 先辨认开发机与测试实例

`fayu-dev-tsk` 上的后端主仓库曾整理到 `/home/tsk/projects/datgs/datgs-backend`。清理时从15棵工作树回收10棵，新建 `worktrees/datgs-backend/nanwang-develop`，当时与远端同为 `7f984e34`，只检出了源码。该树后来也已回收，分支与提交保留。最近一次复查时，本地 `nanwang/develop` 落后上次获取的远端27个提交。继续开发先查 `git worktree list`，刷新远端再选基线。

回收前要查未推送提交、未跟踪文件、进程、容器挂载和跨树依赖。`nanwang-direct-writing` 当时仍被沙箱和用户服务引用，`agent-input-control`、`agent-runtime-todos` 各有本地文档提交。已回收任务树的配置、锁文件和验证产物保存在 `/home/tsk/projects/datgs/.worktree-archives/backend-20261031.VNKxQx/`。恢复时先从分支或提交重建源码，再取对应 tar 包。

## 研究写作与达梦排查用过不同环境

- **4536** 在 `datgs-nanwang-policy-test`，复查时监听进程属于 `nanwang-pgsql-20261021-frontend-1`。台风研究的沙箱在 `/srv/nanwang-arm/pgsql-20261021/runtime/sandboxes/`。发布前核对实际镜像、活跃回合、队列和五个工作进程。过往有等待任务结束和经少坤授权中断两种处理。
- **5010／5016** 是开发机独立写作实例，使用 PostgreSQL 25436、Redis 26386，未接联网搜索和 RAG。停机时前后端、沙箱和附件服务已关闭，数据库、缓存及构建产物保留。
- **16006** 是早期达梦调试 API，曾通过隧道接入 `datgs-nanwang-test` 的 `DATGS_C86`、MinIO、RAG 和搜索。Redis 与本地文件独立，接口操作仍会影响测试数据。依赖同步需带 `--extra dameng`。异步连接报 `-70019` 时，单连接池和 `login_timeout=30` 分别解决过并发查询及登录问题，适合单人排查。切换 C86 后验证过查询和鉴权接口，完整模型对话验收发生在旧机。

延伸阅读　[LifeKernel Wiki 检索运行层与 DATGS 开发者 Wiki](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/lifekernel/wiki-retrieval-runtime.md) · [11 月 1 日回收记录](/semantic/entities/projects/datgs/ai4ss/ui/files-and-previews.md) · [南网研究智能体专业职责重构](/semantic/entities/projects/datgs/nanwang/research-agent-responsibilities.md) · [设备与访问](/semantic/entities/infrastructure/devices-and-access.md)

[《DATGS 南网独立开发环境》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/datgs/nanwang/worktree.md)
