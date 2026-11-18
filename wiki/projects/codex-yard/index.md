# codex-yard

## 文档

* [Codex Yard 10月部署与迁移历史](deployment-history-2026-10.md) - 早期发布、宿主实现、部署、回退及原验收安排，保留日期与限制
* [Codex Yard 独立定时任务](independent-scheduling.md) - 11月6日独立调度实现、隔离验收、正式切换与复盘任务迁移
* [Codex Yard 11月交互与宿主修复](interaction-fixes-2026-11.md) - 发送气泡立即显示、模型长等待与轻量续接、附件粘贴、会话历史按需加载、HTML跨设备打开与文件预览
* [Yard 整体交互动效优化](interaction-motion.md) - 11月18日首轮菜单进出场、HTML模式状态保留及卡片反馈已随3096b160/v36上线；独立界面验收通过，其余动效继续核对
* [Codex Yard 已停止的 React 迁移](react-migration-2026-10.md) - 10月28—30日React重建、审查及停止恢复原版快照的历史
* [Yard 左侧对话列表启动耗时](sidebar-startup-performance.md) - 11月18日正式4dcd2295完整工作区冷接管6.15–6.65秒；本人要求按原版工作区实际绘制和可操作验收1秒
* [Yard 侧边对话与 Summary](sidebar-thread-tree.md) - 11月18日20:45已部署3096b160：保留原生Side chats与右侧打开，侧边智能体可用现有工具自主改名
* [Yard 左侧边栏开合与过渡动画](sidebar-toggle-performance.md) - 11月18日63721a4e/v32已上线；合成负载位移起步42–56ms，正式长对话单次收起57ms、展开91ms；整体动效另待逐项验收
* [Yard 的 DS Super-agent 适配架构](superagent-architecture.md) - 以DS公开原型为首版功能基线，保留Router、并行Worker、订阅直通与主动研判，适配Yard执行宿主
* [Yard 状态归属与后端复用](thread-state-ownership.md) - 11月18日按官方宿主生命周期修复预热New chat，移除内容过滤；修复待部署
