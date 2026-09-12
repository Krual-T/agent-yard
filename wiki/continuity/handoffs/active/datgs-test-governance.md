---
type: Continuity Handoff
title: DATGS 自动化测试与团队门禁治理
description: 恢复 DATGS 测试 Skill、测试实现和提交前自动化门禁的目标与当前判断
tags: [continuity, work, datgs, testing, pytest, quality-gate]
status: stable
generated:
  by: lifekernel-continuity/1
  at: 2026-09-12T11:48:47+08:00
sources:
  - id: datgs-test-governance-decision
    resource: conversation://lifekernel/2026-09-12-datgs-test-governance
    author: human:tang-shaokun
    last_modified: 2026-09-12T11:48:47+08:00
---

# DATGS 自动化测试与团队门禁治理

## 已确认目标

汤少坤在 2026-09-12 明确确认，DATGS 测试治理的目标不是继续堆积零散测试，而是形成以下闭环：

1. 在提交前或 push 前自动执行测试；
2. 自动化流程同时运行生产代码测试和测试规范审计，使测试本身也接受验证；
3. 测试规范必须成为团队门禁，而不是仅供参考的文档；
4. `write-datgs-tests` Skill 提供清晰的分层测试编写指导，覆盖当前已有原则和本轮审阅补出的权限矩阵、用例设计、风险追踪、失败副作用、并发幂等、迁移、可靠性与门禁规则；
5. 不通过断言 Prompt 自然语言句子验证 Agent 行为。Prompt 测试应转向结构化合同、能力装配、权限、阶段政策和实际运行行为。

## 当前判断

截至 2026-09-12，对 `fayu-dev-tsk:/home/tsk/projects/datgs-backend` 的只读审阅表明：测试基础设施已经能够支持真实 PostgreSQL、Redis、Celery、异步应用、身份与 HTTP 测试，并覆盖部分并发、CAS、幂等、恢复和迁移场景；但规范与实现尚未闭环。

静态规范审计发现大量存量违规，包括 Prompt 或语义文本断言、私有实现访问、测试规格缺失和过大测试文件。默认 `make test` 只运行 unit 与 API，仓库内未见覆盖 integration、contract、system 和测试审计的统一门禁。写作 HTTP 权限测试还存在局部 FastAPI 应用、路由内部结构检查和生产函数 monkeypatch，不能证明正式应用中的真实权限链。

这些数量来自静态审计，不等于对应测试均为错误；正式文本产物可能需要单独合同。但当前存在足够多的确定性反模式，不能把现有测试体系视为已经符合 Skill。

## 后续实施方向

1. 先定义快速门禁与完整门禁：快速门禁服务于本地提交反馈，完整门禁服务于 push 或远端合并；不能把所有 Testcontainers 和系统测试无差别塞入每次提交。
2. 将测试审计接入门禁，并采用“存量基线不增长、改动文件零违规、逐模块清偿”的迁移方式，避免一次性重写全部历史测试。
3. 重写 `write-datgs-tests` Skill，使其成为从风险识别、用例设计、层级选择、基础设施、断言到验证命令的完整指导。
4. 删除或改造逐句 Prompt 断言；确需稳定的正式文本产物使用独立、显式的产物合同，不混入普通行为测试。
5. 优先把 `/write` 任务、正文和权限测试迁入正式 `create_app()`、真实身份和真实 PostgreSQL 路径，并验证拒绝后无副作用。
6. 建立身份、资源归属、资源状态、操作和字段五个维度的权限矩阵，补认证缓存失效、横向/纵向越权、多租户隔离和批量权限场景。
7. 门禁落地后，再用风险覆盖、分支覆盖和必要的变异测试判断测试充分性；不把单一行覆盖率作为质量目标。

## 尚待确定

- 本地门禁采用 Git hook、pre-commit 框架还是仓库脚本封装；无论选型如何，开发者必须能够用一个正式命令复现门禁。
- 快速门禁和完整门禁的精确测试集合、时间预算及 Testcontainers 执行位置。
- 团队当前使用的远端 CI 平台及仓库外已有流水线，实施前需要核对，避免重复建设。
