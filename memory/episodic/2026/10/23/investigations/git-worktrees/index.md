# git-worktrees

## 文档

* [DARPA 并发开发冲突核查：规则版本、共享集成与 PR 入口](/episodic/2026/10/23/investigations/git-worktrees/2026-10-23-concurrent-development-audit.md) - 10 月 23 日已退出后端 cherry-pick，保留未提交文件和暂存区；确认测试容器仅在本地 develop，main 仍使用宿主 uv
* [Fayu 开发机磁盘占用与 DATGS 工作树回收](/episodic/2026/10/23/investigations/git-worktrees/2026-10-23-development-disk-audit.md) - 记录开发机工作树回收及约 11.86 GiB 文件清理，说明旧异步任务仓库副本的来源与删除、系统日志权限及剩余 147 MiB 归档材料
* [Worktree 回收盘点与开发规则执行链路](/episodic/2026/10/23/investigations/git-worktrees/2026-10-23-worktree-inventory.md) - 盘点 DARPA、DATGS、RAG 与 LifeKernel 工作树，记录回收与恢复入口，核实 AGENTS、Skill、Hook 和 Docker 开发规则的执行链路
