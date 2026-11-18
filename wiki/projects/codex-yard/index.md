# codex-yard

## 文档

* [Codex Yard 10月部署与迁移历史](deployment-history-2026-10.md) - 早期发布、宿主实现、部署、回退及原验收安排，保留日期与限制
* [Codex Yard 独立定时任务](independent-scheduling.md) - 11月6日独立调度实现、隔离验收、正式切换与复盘任务迁移
* [Codex Yard 11月交互与宿主修复](interaction-fixes-2026-11.md) - 发送气泡立即显示、模型长等待与轻量续接、附件粘贴、会话历史按需加载、HTML跨设备打开与文件预览
* [Codex Yard 已停止的 React 迁移](react-migration-2026-10.md) - 10月28—30日React重建、审查及停止恢复原版快照的历史
* [Yard 左侧对话列表启动耗时](sidebar-startup-performance.md) - 11月18日启动优化99f43de6列表冷0.32秒、刷新0.26秒；主模块含2.3万函数，425个异步模块反向依赖，需恢复边界拆包
* [Yard 侧边对话归入父对话](sidebar-thread-tree.md) - 侧边对话自动挂入左侧父对话；0.169.1附属会话接口已隔离验证，现用0.164仍需适配
* [Yard 左侧边栏开合与过渡动画](sidebar-toggle-performance.md) - 11月18日复核正式仍运行旧版；新版起步有55ms样式重算，首屏文件夹图标已改内联SVG并通过阻断资源与CLI验证，待部署
* [Yard 的 DS Super-agent 适配架构](superagent-architecture.md) - 以DS公开原型为首版功能基线，保留Router、并行Worker、订阅直通与主动研判，适配Yard执行宿主
* [Yard 状态归属与后端复用](thread-state-ownership.md) - 11月18日已部署39947232；已定位重复项目并修复空白预热对话，修复待部署
