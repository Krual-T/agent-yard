# codex-yard

## 目录

* [design](/semantic/entities/projects/codex-yard/design/index.md)
* [document-network-20261123](/semantic/entities/projects/codex-yard/document-network-20261123/index.md)
* [holographic-workspace-20261124](/semantic/entities/projects/codex-yard/holographic-workspace-20261124/index.md)
* [providers](/semantic/entities/projects/codex-yard/providers/index.md)

## 文档

* [Yard 输入区命令与加号菜单](/semantic/entities/projects/codex-yard/composer-commands.md) - 对齐原版命令与加号菜单；长草稿默认限制25%视口高度，灰色箭头可向上展开至60%，11月25日部署8765并通过真实CLI和线上验收
* [Yard 特定对话进入慢与插件查询超时](/semantic/entities/projects/codex-yard/conversation-load-timeout.md) - 11月21日已部署并行加载和请求合并；本机点击365毫秒显示历史，元数据、摘要与恢复各一次，插件云端默认关闭
* [Codex Yard 10月部署与迁移历史](/semantic/entities/projects/codex-yard/deployment-history-2026-10.md) - 早期发布、宿主实现、部署、回退及原验收安排，保留日期与限制
* [Yard 收尾空回复导致重开正文缺失](/semantic/entities/projects/codex-yard/history-recovery-empty-final.md) - 标题插件本机已升级0.5.9并信任热刷新，61项测试和安装目录4项回归通过；旧异常历史可展开Work恢复
* [Codex Yard 独立定时任务](/semantic/entities/projects/codex-yard/independent-scheduling.md) - 11月21日日程已迁入React并部署8765，切换不再刷新；四项任务继续启用，原时间表和19条历史保留
* [Codex Yard 11月交互与宿主修复](/semantic/entities/projects/codex-yard/interaction-fixes-2026-11.md) - 11月22日正式8765已更新8a7e25e8，长文本卡片与Side chats短标题生效；新建对话刷新恢复已补齐，桌面与窄屏线上验收通过
* [Yard 整体交互动效优化](/semantic/entities/projects/codex-yard/interaction-motion.md) - 11月18日22:57已部署4b89a7a9/v37；首轮动效与侧栏正文回跳修复均已上线，线上两种缩放开合通过
* [Yard 对话与文件的 Markdown 渲染回归](/semantic/entities/projects/codex-yard/markdown-rendering.md) - Markdown图片引用可嵌入交互HTML，11月25日已部署本机，编写文档的主动配图规则已补入presentation-style；含Markdown行号切换及既有渲染修复
* [Codex Yard 已停止的 React 迁移](/semantic/entities/projects/codex-yard/react-migration-2026-10.md) - 10月28—30日React重建、审查及停止恢复原版快照的历史
* [Yard 左侧对话列表启动耗时](/semantic/entities/projects/codex-yard/sidebar-startup-performance.md) - 正式4dcd2295完整冷接管6.15–6.65秒，1秒目标待达成；11月19日启动输入卡片已对齐原版上线
* [Yard 侧边对话与 Summary](/semantic/entities/projects/codex-yard/sidebar-thread-tree.md) - 11月26日23:48正式8765已部署54774d0e：Outputs默认预览5项，超过显示Show more剩余数；GitHub main与CI同步完成
* [Yard 左侧边栏开合与过渡动画](/semantic/entities/projects/codex-yard/sidebar-toggle-performance.md) - 11月21日19:07手机侧栏82%推开布局与跟手滑动已部署8765，线上开合、左右拖动及草稿保留验收通过
* [Yard 的 DS Super-agent 适配架构](/semantic/entities/projects/codex-yard/superagent-architecture.md) - 以DS公开原型为首版功能基线，保留Router、并行Worker、订阅直通与主动研判，适配Yard执行宿主
* [Yard 状态归属与后端复用](/semantic/entities/projects/codex-yard/thread-state-ownership.md) - 后端状态归属、预热生命周期与重复项目；11月21日修复侧栏折叠漏看运行对话和长对话已读蓝点残留
* [Yard 对话、侧栏与文件的原生对齐审查](/semantic/entities/projects/codex-yard/ui-parity-audit-20261123.md) - 11月23日对话、侧栏和文件的原生差异诊断与隔离复现；后续44项实施、消息块丢失修复及验收统一见修复Items
* [Yard 原生对齐修复 Items](/semantic/entities/projects/codex-yard/ui-parity-items.md) - 原44项中43项已验收上线，TeX编译待补；Item45于11月25日21:31补齐原版图标、蓝色开关和路径栏，并修复399px桌面误判窄屏，已部署8765
