---
type: Deployment
title: AI4SS 开发机联调 5000 和 5006
description: AI4SS 曾在松风使用 5000 提供前端、5006 提供 API，上次检查时两个端口均无监听。再次联调需要重新确认运行位置和构建版本。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/datgs/deployments/ai4ss.md
  title: AI4SS 开发机联调 5000 和 5006（重写前全文）
- resource: "git://lifekernel/5181706388626d0fad924b62c91ae8e11690e198/wiki/projects/datgs/development-workflow.md"
  title: "AI4SS 开发机联调 5000 和 5006"
---

# AI4SS 开发机联调 5000 和 5006

松风上的 AI4SS 解析联调曾从任务工作树启动，前端 `5000` 将 `/api` 代理到后端 `5006`。重放 PR 提交后，源码已经变化，运行中的前端仍使用原构建，后端进程也沿用启动时的代码。

上次检查时，两个端口均无监听。接续联调时先查松风实际监听、进程和启动目录，再对照启动回执及前端 Build ID 确认运行版本。单看仓库 HEAD 容易把待交付代码当成正在提供服务的版本。

延伸阅读　[松风](/semantic/entities/devices/songfeng.md) · [DATGS 开发与部署核对记录](/episodic/2026/12/15/datgs.md)

[《AI4SS 开发机联调 5000 和 5006》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/datgs/deployments/ai4ss.md)
