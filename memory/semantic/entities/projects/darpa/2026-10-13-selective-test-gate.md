---
type: Research Record
title: DARPA 提交选测与测试环境复用
description: DARPA 后端提交检查改为根据暂存变更追踪直接测试和受影响的消费者，相关慢测试仍会运行。Agent 与 Knowledge 共用同一会话的 PostgreSQL 容器和迁移模板，每个测试仍有独立数据库。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/2026-10-13-selective-test-gate.md
  title: DARPA 提交选测与测试环境复用（重写前全文）
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/2026-10-13-selective-test-gate.md"
  title: "DARPA 提交选测与测试环境复用 · original-research-record"
---

# DARPA 提交选测与测试环境复用

少坤希望提交时既能验证改动本身，也覆盖依赖它的调用方。后端 `10f1f0c` 已合入开发机默认工作区，并通过 `manage_hooks.py install` 启用 `.githooks`。新克隆需要单独安装，版本化规则在 `docs/experience/selective-test-gate.md`。

### 怎样选出该跑的测试

门禁读取暂存清单，比较修改前后的绝对和相对导入、包导出、测试辅助模块、行为及资源依赖，按文件选择测试，覆盖移动和删除。`dependencies` 可写 `path:<仓库相对模式>` 或 `behavior:<行为ID>`，后者继续追踪行为消费者。动态调用和隐式共享资源需要登记，`fnmatch` 的 `*` 可以跨目录。

修改 `conftest` 会覆盖目录内使用方及显式外部消费者。缺少直接关联时，业务资源扩大到所属模块，全局配置或迁移扩大到全部测试。仍无法确定范围就停止提交。未暂存或未跟踪的运行文件也会阻止验证，避免测到与提交不同的代码。

普通说明文档只做差异检查，Prompt、Skill 和业务资源仍要测试。相关 slow 用例保留，显式诊断 `--group fast` 才排除。push／CI 保留完整层级回归，external 沿用真实服务条件。

### 耗时取决于影响范围

选中的业务测试合并到一次 pytest。Agent 和 Knowledge 在 session 内共用 PostgreSQL 容器与迁移模板，每例单独克隆和清理数据库。共享语言 Prompt 实测只选1个文件，`citation_hydration.py` 约36个，`knowledge/ingestion/package.py` 选11个并包含万附件测试。

这次改动公共 fixture，治理测试28项通过，业务测试545项通过、24项未选，业务步骤耗时657.31秒。此前约181–183秒的固定门禁只跑 unit／contract，两次覆盖范围不同，缺少可直接比较的加速数据。

[《DARPA 提交选测与测试环境复用》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/2026-10-13-selective-test-gate.md)
