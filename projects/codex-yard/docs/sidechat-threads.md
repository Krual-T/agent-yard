# Summary 中的侧边对话

在本机或 SSH 对话中打开“新建标签页 → 侧边聊天”，新对话会自动保存在父对话的右上角 Summary 中。左侧保持原生对话列表样式。打开父对话的 Summary，在“侧边对话”区块中选择子对话；进入子对话后，可以返回父对话或继续查看它自己的侧边对话。

关闭侧边面板会保留消息和运行中的任务。刷新网页或重启 Yard 与 App Server 后也能恢复。Summary 子项复用原生导航、重命名、归档和已读控制，区块与列表沿用原版 Summary 组件。

## 后端与兼容边界

本机或 SSH **实际连接的 App Server 必须为 CLI 0.169.1 或更新版本**。宿主已启用 `experimentalApi`，通过原生接口保存关系：

```json
{"method":"thread/fork","params":{"threadId":"parent-id","attachToSource":true,"ephemeral":false,"excludeTurns":true}}
```

响应中的 `thread.attachedToThreadId` 是目录归属；`forkedFromId` 记录派生来源。普通 `thread/list` 不返回附属子项，显示 Summary 时使用：

```json
{"method":"thread/list","params":{"attachedToThreadId":"parent-id","limit":50,"sortKey":"created_at","sortDirection":"asc"}}
```

列表按创建时间排列，按需分页，同一父对话共享请求。只有可见 Summary 读取当前对话的子项，初始侧栏不扫描父项。浏览器只维护当前页面的列表、分页和通知投影，关系与历史均以 App Server 为准。恢复当前子对话时读取原始协议中的归属，避免固定旧界面的解码器丢弃新字段后把子项插入顶层。

该实验接口要求父对话已经持久化、使用分页历史并保存在目标主机。旧后端会在创建前显示升级提示；连接 SSH 不会自动升级远端 CLI。已有临时侧边对话与云端侧边对话沿用原有生命周期，本次没有提供已有对话的迁移或拖动换父目录。`parentThreadId` 属于子智能体的派生关系，目录使用 `attachedToThreadId`。

## 验证

```sh
npm run typecheck
npm test
flock /tmp/agents-workbench-heavy.lock npm run test:sidechat:cli
```

独立验证脚本使用真实 CLI、一次性的 `CODEX_HOME`、本地 Responses 测试服务和 Chromium，无需个人账号或外部模型。它覆盖真实创建入口、原生侧栏样式、Summary 按需查询、返回父对话、原生改名、关闭与重开、刷新、窄屏、嵌套子项、后台执行，以及 Yard 和 App Server 重启后的关系与消息恢复。

`AGENTS_TEST_CODEX_BIN`、`AGENTS_TEST_CHROMIUM` 可选择独立依赖；离线时 `AGENTS_TEST_CONFIGURATION_SNAPSHOT` 可提供匿名配置快照。证据写入忽略目录 `.local/sidechat-threads/`，`AGENTS_SIDECHAT_EVIDENCE` 可调整输出位置。`AGENTS_TEST_MASKED_APP` 用于验收时确认被隔离的 App 安装目录为空。

布局变更另外执行 `test:sidebar-toggle:ui` 与 `scripts/verify-conversation-history-cli.ts`，使用同一个重型浏览器锁。固定界面为 `26.1013.40934`；自有适配位于 `sidechat-thread-renderer.ts`、`sidechat-thread-view.tsx` 与 `browser-sidechat-threads.ts`，上游 vendor 原文件保持原样。
