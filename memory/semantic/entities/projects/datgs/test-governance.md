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
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/datgs/test-governance.md
  title: DATGS 自动化测试与团队门禁治理（重写前全文）
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/925"
  title: "2026-10-28 测试治理与模块目录交付，来源 8a7e96e9，目标 develop"
- resource: "git://datgs-backend/f6b5799df994480fa5f6793ea222b3d8b794ce11/tests/system/test_shutdown_all_script.py"
  title: "2026-09-18 加入已知辅助进程归属用例，包含当前被拦的 spawn_main 参数"
- resource: "git://datgs-backend/9b99620ff4ae873df941331a52e52d1155aa2ae5/scripts/test_governance/quality_gate.py"
  title: "本次改动前默认 commit 与 push 不含 system 组，ci 包含 system 组"
- resource: "https://www.alibabacloud.com/help/en/security-center/user-guide/malicious-behavior-defense"
  title: "阿里云安全中心进程防御告警与自定义命令行放行规则官方说明"
- resource: "https://docs.python.org/3.11/library/multiprocessing.html#contexts-and-start-methods"
  title: "Python 3.11 的 spawn 上下文、Process 与资源跟踪进程"
- resource: "conversation://codex/01a17ded-f9e4-7991-bccf-64745a97c175"
  title: "2026-10-27 按本人要求建立的独立测试治理实施对话"
- resource: "conversation://codex/01a17d26-829d-7963-ad5a-447ffb75889e"
  title: "2026-10-27 AI4SS 开工讨论中撤回每个 worktree 完整容器化，回看独立 PR、本地集成验收及测试精简"
- resource: "git://datgs-backend/17ecc5e66716cd468dabeeea8f411d7410626dd5"
  title: "10 月 27 日静态核对 quality_gate.py 与 write-datgs-tests Skill，旧 behavior 及门禁范围仍在"
- resource: "conversation://codex/01a169a9-dc19-7b21-a571-917e30311114"
  title: "DATGS 自动化测试与团队门禁治理 · use-case-first-decision"
- resource: "conversation://lifekernel/2026-09-12-datgs-test-governance"
  title: "DATGS 自动化测试与团队门禁治理 · datgs-test-governance-decision"
- resource: "conversation://codex/01a18048-6c27-7bf3-b916-114a3fc66fdb"
  title: "本轮会话"
- resource: "https://docs.pytest.org/en/stable/reference/fixtures.html"
  title: "pytest 已有按目录限定 fixture 的机制"
- resource: "https://github.com/fastapi/fastapi/blob/79cab5bed28b24d92c185d236feb33f5783dfeb3/.pre-commit-config.yaml"
  title: "提交配置"
- resource: "https://github.com/fastapi/fastapi/blob/79cab5bed28b24d92c185d236feb33f5783dfeb3/.github/workflows/test.yml"
  title: "DATGS 自动化测试与团队门禁治理 · CI"
- resource: "https://github.com/fastapi/fastapi/tree/79cab5bed28b24d92c185d236feb33f5783dfeb3/tests"
  title: "DATGS 自动化测试与团队门禁治理 · tests"
- resource: "https://github.com/pydantic/pydantic-ai/blob/ca2e78a9c192d55203f1e993ac280c877f0f611e/AGENTS.md#when-to-verify"
  title: "贡献规则"
- resource: "https://github.com/pydantic/pydantic-ai/blob/ca2e78a9c192d55203f1e993ac280c877f0f611e/.pre-commit-config.yaml"
  title: "提交配置"
- resource: "https://github.com/pydantic/pydantic-ai/blob/ca2e78a9c192d55203f1e993ac280c877f0f611e/.github/workflows/ci.yml"
  title: "DATGS 自动化测试与团队门禁治理 · CI"
- resource: "https://github.com/pydantic/pydantic-ai/tree/ca2e78a9c192d55203f1e993ac280c877f0f611e/tests"
  title: "DATGS 自动化测试与团队门禁治理 · tests"
- resource: "https://github.com/pytest-dev/pytest/blob/a7b2446ee41a7298d3a0bc22c52f3b8bacae1566/.pre-commit-config.yaml"
  title: "提交配置"
- resource: "https://github.com/pytest-dev/pytest/blob/a7b2446ee41a7298d3a0bc22c52f3b8bacae1566/.github/workflows/test.yml"
  title: "DATGS 自动化测试与团队门禁治理 · CI"
- resource: "https://github.com/pytest-dev/pytest/tree/a7b2446ee41a7298d3a0bc22c52f3b8bacae1566/testing"
  title: "DATGS 自动化测试与团队门禁治理 · testing"
- resource: "https://github.com/fastapi/full-stack-fastapi-template/blob/f4bcfaba7c85be3c6332cc74a20819f586dcdbc6/.github/workflows/test-backend.yml"
  title: "后端 CI"
- resource: "https://github.com/fastapi/full-stack-fastapi-template/blob/f4bcfaba7c85be3c6332cc74a20819f586dcdbc6/.github/workflows/playwright.yml"
  title: "DATGS 自动化测试与团队门禁治理 · Playwright CI"
- resource: "https://git-scm.com/docs/gitworkflows#_throw_away_integration"
  title: "Git 官方工作流"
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

[《DATGS 自动化测试与团队门禁治理》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/datgs/test-governance.md)
