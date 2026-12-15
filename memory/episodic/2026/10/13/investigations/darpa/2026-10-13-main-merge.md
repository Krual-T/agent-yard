---
type: Research Record
title: DARPA 前后端同步远程 main
description: DARPA 前后端分别合入远程 main，开发分支推进到 `b7b1cd7` 和 `d23d46d`，保留了少坤原有的本地修改。前端构建成功，后端分段回归去重后 1,237 项通过、28 项跳过。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/13/investigations/darpa/2026-10-13-main-merge.md
  title: DARPA 前后端同步远程 main（重写前全文）
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/2026-10-13-main-merge.md"
  title: "DARPA 前后端同步远程 main · original-research-record"
---

# DARPA 前后端同步远程 main

少坤要在开发机现有分支上继续修改。我在 `fayu-dev-tsk:/home/tsk/projects/darpa_fullstack` 为前端及独立仓库 `darpa_backend` 分别建工作树验证合并。前端从 `7998fa2` 合入远程 `b881c4d`，后端从 `49b6f27` 合入 `319b7f7`，验证后分别快进到 `b7b1cd7` 和 `d23d46d`。

前端预算反演页面迁移造成三处冲突。合并后保留报告目录与 `/simulator/inverse/budget-deduction-process` 过程演示页，页面和组件统一从 `data/demo/fy2027-mainlines.ts` 导入阶段定义。远程开始跟踪根目录 `AGENTS.md`，原本地规则备份后保留在工作区，并补上远程禁止无头浏览器截图的要求，私人规则未提交。

后端自动合并后，测试暴露了知识库重构留下的依赖问题。修复了人物顾问测试的 PostgreSQL fixture 和导入路径，让上传测试 worker 同时消费 `knowledge_core`、`knowledge_documents`，并给真实 embedding 交付测试补齐 `identity_redis`。Taskiq 实验分支仍独立。原主提示词、TODOS 及暂存内容保持不变。

前端构建及 7 项 Agent 测试通过，ESLint 留下 7 个未使用导入警告。后端用隔离资源分段验证，真实 embedding 用例调用了模型服务，去重共 1,237 项通过、28 项跳过。

此次未推送、迁移业务数据库或重启。后续部署需核对 `2026-10-11_add_eri_baa_profile.sql` 涉及的 PDF 和 profile 两张表及数据。新版 `dev.sh` 默认后端端口改为 6016，当时环境启动需指定 `prod` 和 `BACKEND_PORT=7006 FRONTEND_PORT=7000`。

[《DARPA 前后端同步远程 main》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/13/investigations/darpa/2026-10-13-main-merge.md)
