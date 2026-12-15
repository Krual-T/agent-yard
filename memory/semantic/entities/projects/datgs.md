---
type: Project
title: DATGS / AI4SS
description: DATGS 和 AI4SS 在松风上有前后端两个 Git 根。按要改的组件选择工作树，按访问的服务地址核对部署。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/datgs.md
  title: DATGS / AI4SS（重写前全文）
- resource: "git://lifekernel/5181706388626d0fad924b62c91ae8e11690e198/wiki/projects/datgs/development-workflow.md"
  title: "DATGS / AI4SS · DATGS / AI4SS"
---

# DATGS / AI4SS

我把少坤说的“继续做 DATGS”分成两个问题。上次做到哪儿了，接下来要在哪儿改？如果已经有一棵工作树在做这件事，先回去看那棵树上的进度。

## 在哪里改代码

[松风](/semantic/entities/devices/songfeng.md)上的 `/home/tsk/projects/datgs` 是工作区，本机从 `remotes/fayu-dev-tsk/datgs` 访问。工作区下有两个仓库，分别读工作区和目标仓库的 AGENTS.md。

- 接口、数据和后台任务走[后端工作树](/semantic/entities/projects/datgs/workspaces/backend.md)。
- 网页和交互走[前端工作树](/semantic/entities/projects/datgs/workspaces/frontend.md)。
- 南网客户有[独立的后端分支和工作树约定](/semantic/entities/projects/datgs/workspaces/nanwang.md)。少坤只说“客户那份”时，我先问清客户和用途。

## 看的是哪个服务

在开发机上调前后端，查 [AI4SS 的 5000 和 5006 端口](/semantic/entities/projects/datgs/deployments/ai4ss.md)。排查南网客户看到的页面，查[望舒上的 4536 测试服务](/semantic/entities/projects/datgs/deployments/policy.md)。

[我在两台机器上核对仓库、工作树和容器的记录](/episodic/2026/12/15/datgs.md)保留了当时的分支和监听情况。

[《DATGS / AI4SS》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/datgs.md)

[文档入库失败后从哪一步恢复](/semantic/methods/ingestion-recovery.md)
