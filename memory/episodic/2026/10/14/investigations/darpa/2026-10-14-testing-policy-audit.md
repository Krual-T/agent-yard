---
type: Research Record
title: DARPA 测试指导与门禁修改记录
description: 少坤确定了 DARPA 开发规则、测试指导和自动门禁的分工。后端推送改为按累计变更选测，本地 CI 保留完整回归，指导文件和脚本均已合入开发机默认工作区。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/14/investigations/darpa/2026-10-14-testing-policy-audit.md
  title: DARPA 测试指导与门禁修改记录（重写前全文）
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/2026-10-14-testing-policy-audit.md"
  title: "DARPA 测试指导与门禁修改记录 · original-research-record"
- resource: "https://git-scm.com/docs/githooks"
  title: "Git 官方说明"
- resource: "https://martinfowler.com/articles/continuousIntegration.html"
  title: "DARPA 测试指导与门禁修改记录 · Continuous Integration"
- resource: "https://martinfowler.com/articles/practical-test-pyramid.html"
  title: "DARPA 测试指导与门禁修改记录 · The Practical Test Pyramid"
- resource: "https://nx.dev/docs/features/ci-features/affected"
  title: "DARPA 测试指导与门禁修改记录 · Nx Affected"
- resource: "https://abseil.io/resources/swe-book/html/ch11.html"
  title: "Software Engineering at Google，第 11 章"
---

# DARPA 测试指导与门禁修改记录

少坤希望测试覆盖这次改动及其影响范围。审查时，后端 `app/AGENTS.md` 要求无条件运行整个 `tests`，几个子目录还指向已不存在的测试文件。推送脚本虽然接收 `--base`，却只用它检查变更过的测试文件。即使待推送差异为空，预览仍列出 unit、contract、api、integration 四个完整目录。当时 DARPA 没有远程 CI，必要的合并和发布验证都由本地承担。

少坤授权实施后，我把目录职责、依赖方向、事务归属等开发约束留在 `AGENTS.md`，把测试方法和执行时机集中到 `write-darpa-tests`，将安装目录直接纳入 fullstack Git。项目继续禁止 mock/fake，可通过纯函数、隔离的真实组件和共享 fixture 降低验证成本。

- 开发中，一个行为单元可运行后即可按反馈价值选测。优先验证直接行为和受影响的消费者，数据库事务、消息投递等由相应集成测试验证。
- `pre-commit` 检查暂存变更。`pre-push` 合并全部引用更新的选测结果，已有引用与远端当前提交比较，新引用取 HEAD 与 `DARPA_TEST_GATE_BASE`（默认 `origin/main`）的共同基线。历史缺失或待测代码与推送版本不一致时停止。
- 共享改动影响难以限定、重大合并或发布时，使用本地 `ci` 完整回归。外部依赖测试和模型 Eval 另选真实环境。静态选择器遗漏的业务关系仍需人工补充。

启用 Hooks 后避免手动预跑相同集合。这次没有增加跨调用缓存，提交和推送仍可能重复执行。

首次验证发现临时仓库继承了调用方的 Git 变量。我恢复了仓库配置，在干净工作区保留并验证同期合入的隔离修复 `21c55ab`。真实提交门禁通过 113 条行为、438 处测试引用检查，治理测试 44 项、选中业务测试 5 项通过。隔离仓库验证了推送失败拦截和修复后放行。后端合入 `c33604a`，fullstack 合入 `51f5b1a`。未跑完整业务回归，也未向外部推送、部署或重启服务。

[《DARPA 测试指导与门禁修改记录》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/14/investigations/darpa/2026-10-14-testing-policy-audit.md)
