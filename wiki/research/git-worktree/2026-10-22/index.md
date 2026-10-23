# 2026-10-22

## 文档

* [DARPA 并发开发冲突核查：规则版本、共享集成与 PR 入口](2026-10-23-concurrent-development-audit.md) - 2026-10-23 傍晚核查三个开发对话，确认 main 与 develop 的规则和 Hook 不同、PDF 集成停留在共享工作区及 PR 入口执行问题
* [Fayu 开发机磁盘占用与 DATGS 工作树回收](2026-10-23-development-disk-audit.md) - 记录开发机工作树回收及约 11.86 GiB 文件清理，说明旧异步任务仓库副本的来源与删除、系统日志权限及剩余 147 MiB 归档材料
* [Worktree 回收盘点与开发规则执行链路](2026-10-23-worktree-inventory.md) - 盘点 DARPA、DATGS、RAG 与 LifeKernel 工作树，记录回收与恢复入口，核实 AGENTS、Skill、Hook 和 Docker 开发规则的执行链路
* [DARPA 开发流程改造方案：依赖复用与独立 PR](开发流程改造方案.md) - 独立主题 PR 方法论与 Docker 验证入口已实施；前后端依赖跨 worktree 复用，本地 develop 已集成，远端 main 尚未发布
* [Git worktree 最佳实践与当前开发流程诊断](调研报告.md) - 对照官方文档与相关 skill，分析 worktree、Docker 依赖复用、独立 PR 冲突处理及 develop 与 main 的验收一致性
