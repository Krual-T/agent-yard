# 2026-10-22

## 文档

* [Fayu 开发机磁盘占用与 DATGS 工作树回收](2026-10-23-development-disk-audit.md) - 记录开发机容量、Docker 与共享缓存占用，回收 DATGS 五棵旧工作树和 RAG 工作树，保留分支、证据及重构现场
* [Worktree 回收盘点与开发规则执行链路](2026-10-23-worktree-inventory.md) - 盘点 DARPA、DATGS、RAG 与 LifeKernel 工作树，记录回收与恢复入口，核实 AGENTS、Skill、Hook 和 Docker 开发规则的执行链路
* [DARPA 开发流程改造方案：依赖复用与独立 PR](开发流程改造方案.md) - 独立主题 PR 方法论与 Docker 验证入口已实施；前后端依赖跨 worktree 复用，本地 develop 已集成，远端 main 尚未发布
* [Git worktree 最佳实践与当前开发流程诊断](调研报告.md) - 对照官方文档与相关 skill，分析 worktree、Docker 依赖复用、独立 PR 冲突处理及 develop 与 main 的验收一致性
