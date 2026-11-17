# codex-yard

## 文档

* [Codex Yard 10月部署与迁移历史](deployment-history-2026-10.md) - 早期发布、宿主实现、部署、回退及原验收安排，保留日期与限制
* [Codex Yard 独立定时任务](independent-scheduling.md) - 11月6日独立调度实现、隔离验收、正式切换与复盘任务迁移
* [Codex Yard 11月交互与宿主修复](interaction-fixes-2026-11.md) - 发送气泡立即显示、模型长等待与轻量续接、附件粘贴、会话历史按需加载、HTML跨设备打开与文件预览
* [Codex Yard 已停止的 React 迁移](react-migration-2026-10.md) - 10月28—30日React重建、审查及停止恢复原版快照的历史
* [Yard 左侧对话列表启动耗时](sidebar-startup-performance.md) - 11月18日已部署99f43de6；正式HTTPS列表冷0.32秒、刷新0.26秒，完整工作区6.37/3.21秒，首次输入隔离对照约提前1.7秒
* [Yard 的 DS Super-agent 适配架构](superagent-architecture.md) - 以DS公开原型为首版功能基线，保留Router、并行Worker、订阅直通与主动研判，适配Yard执行宿主
* [Yard 状态归属与后端复用](thread-state-ownership.md) - 11月18日已部署39947232；最近50条优先排序与共享状态迁移完成，331项测试及独立CLI和界面验收通过
