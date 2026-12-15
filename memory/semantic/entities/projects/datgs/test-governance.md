---
type: Note
title: DATGS 自动化测试与团队门禁治理
description: 'DATGS 后端 PR #925 已合入 develop，提交只做静态检查，推送不再自动跑测试，开发者通过 affected 显式验证受影响行为。测试按底座、应用和共享能力组织，业务用例直接写进需求或任务说明。'
tags:
- work
- datgs
- testing
- pytest
- quality-gate
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/semantic/entities/projects/datgs/test-governance.md
  title: DATGS 自动化测试与团队门禁治理（重写前全文）
---

# DATGS 自动化测试与团队门禁治理

## 先把要验证的行为说清楚

少坤希望开发者从业务需求出发，无需预先掌握全仓依赖。先沿公开入口找到行为变化、直接消费者、共享状态和协议，再在已有需求、方案或任务里列出完整用例，写清规则来源、身份与数据前提、操作和输入、预期结果、状态变化、副作用及验证入口。覆盖适用的正常、拒绝、临界值和失败恢复场景。少坤核对了哪些用例、测试实际跑出什么结果，分开填写。

`write-datgs-tests` 引入 DARPA 使用的 ISTQB CTFL v4.0.1 方法，用等价类、边界值、决策表和状态迁移检查遗漏。PR #925 删除了 37 份 behavior TOML、555 处 marker 及配套机制，保留业务断言。所有 Pytest 用例仍须按 `DOC001` 写有内容的 `Given:`、`When:`、`Then:`。Agent 测试检查能力装配、权限和实际行为，Prompt 表达质量交给 Agent Eval。

## 怎样选测和交付

`affected` 从暂存区、工作树或累计差异出发，沿 Python 反向导入和 fixture 使用关系选测，删除和重命名结合历史代码判断。动态加载等关系列入 `unknowns`，用 `--test` 补消费者。复用结果前核对实现、测试、共享准备、依赖和环境，变化或失败的部分重跑。

各 worktree 定向验证后独立向最终目标分支提 PR，按需用 Testcontainers 提供 PostgreSQL、Redis。多 PR 的完整产品流程在开发机临时集成分支固定组合验收。commit 只做静态检查，已删除 pre-push，远端 PR CI 后置。

## 合入时的验证范围

`8a7e96e9` 经 #925 合入 `develop@d229f33e`。329 个测试文件中迁移了 325 个，另 4 个治理文件留在原处。`harness` 放通用执行能力，`apps` 按应用归属，`shared` 放会话、附件、Sandbox 等，`support` 放复用工具。根 fixture 仍注册所有应用，共享配置变化仍可能选中全仓。

迁移前一次完整提交验证通过 3,355 项业务测试。迁移后收集核对保留原有业务实例，12 个代表实例通过。新版 `ci` 静态核得治理 143、单元 1,997、集成 1,356 项，另有 external 17 项。未重跑完整 CI、外部模型或多 PR 组合验收。

[2026-10-28 测试治理与模块目录交付，来源 8a7e96e9，目标 develop](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/925) · [对话《2026-10-27 AI4SS 开工讨论中撤回每个 worktree 完整容器化，回看独立 PR、本地集成验收及测试精简》](conversation://codex/01a17d26-829d-7963-ad5a-447ffb75889e)

延伸阅读　[Fayu 开发机磁盘占用与 DATGS 工作树回收](/episodic/2026/10/23/investigations/git-worktrees/2026-10-23-development-disk-audit.md) · [DARPA 开发机前后端联调环境](/semantic/entities/projects/darpa-dev-environment.md) · [AI4SS 初期范围与架构讨论](/semantic/entities/projects/datgs/ai4ss/scope-2026-10-27.md) · [FastAPI 测试源码实例与一次实际运行](/semantic/concepts/engineering/fastapi-testing.md)

[《DATGS 自动化测试与团队门禁治理》的完整记录和引用](/archive/records/semantic/entities/projects/datgs/test-governance.md)
