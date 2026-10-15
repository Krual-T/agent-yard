---
type: Note
title: "DARPA 测试与提交门禁"
description: "变更影响选测、Git 环境隔离和开发规则入口"
status: stable
generated:
  by: process:codex
sources:
  - id: testing-policy-audit-20261014
    resource: ../../../research/darpa/2026-10-14-testing-policy-audit.md
    author: system:jarvis
  - resource: git://lifekernel/263ccb9/wiki/projects/darpa-benchmark-retrieval-model.md
    author: process:codex
---

# DARPA 测试与提交门禁

2026-10-14，本人明确测试用于验证改动及其影响范围；AGENTS.md 承载开发规则或习惯，不重复 Skill；当前远程没有 CI，CI 仅在本地。本人授权“开始”后已实施：后端入口统一引用测试 Skill，模块保留架构约束；commit 保留暂存选测，push 按全部引用的累计差异选测，ci 保留本地完整回归。Skill 在 fullstack 原路径纳入版本管理，集中维护执行时机、自动／人工分工、范围扩大与停止条件。后端 `559d6a8`、`c33604a` 已合入默认工作区；fullstack `8fa2de1`、`51f5b1a` 保存规则与 Skill。真实提交门禁治理 44 passed、自动选中业务 5 passed；推送测试仅使用隔离的本地 bare 仓库。Git 环境隔离修复已保留并验证，异常测试工作区未合并。没有外部推送、部署或重启，没有跨调用结果缓存，commit／push 仍可能重叠执行。行业依据、恢复经过与实际验证边界见[测试指导与门禁修改记录](../../../research/darpa/2026-10-14-testing-policy-audit.md)。

此前 10 月 13 日“push 执行完整回归”的安排已被上述累计引用差异选测替代。公共 PostgreSQL fixture 复用定义，各测试数据库保持独立；commit 与 push 仍可能有重叠检查，没有跨调用结果缓存。

Git Hook 测试必须清除真实仓库定位环境变量，否则临时仓库测试可能写到真实仓库；相关修复和身份配置残留处理见[历史修复与映射](development-history.md)。这份记忆记录截至 2026-10-15 的约定，实际开发按开发机 AGENTS.md 与测试 Skill 执行。
