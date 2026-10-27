# 待发消息的编辑与删除

2026-10-27，用户在运行中的对话删除待发消息，原版界面报 `Web 宿主尚未接入：thread/queue/delete`，编辑同样无法完成。Web 宿主转发名单误写为 `thread/queue/remove`，并遗漏原版“立即发送”调用的 `thread/queue/start`。

`src/native/protocol.ts` 现接通官方 `delete`、`start`，移除不存在的 `remove`，保留既有 `add`、`list`、`update`、`reorder`。这些写操作沿用当前页面对应 host 的 daemon 连接，断线后报告结果待确认，操作不自动重发。没有新增队列存储、编辑器或前端队列实现。

固定原版 `26.1013.40934` 的 `assets/app-initial-a68277f60b93.js` 中，编辑调用 `thread/queue/delete`，成功后将原内容恢复到输入框；重新提交和原位置更新分别调用 `thread/queue/add`、`thread/queue/update`。普通删除使用同一个 `delete`，按返回的 `deleted` 判断消息是否仍在队列；立即发送使用 `start`，运行中引导成功后用 `delete` 清理原排队条目。网页继续复用这一流程。

## 验证

`test/native-host.test.ts` 通过真实 WebSocket 宿主连接隔离协议端，覆盖本地与 SSH 的同名 thread/message ID 隔离、更新、删除、已消耗消息、立即发送、队列变更通知及三个写接口丢失回执时不重发。

`scripts/verify-queue.ts` 使用固定原版 React 界面、临时 Chromium profile 和隔离 fake daemon，点击删除与编辑，将恢复到输入框的中文改写并重新排队，再刷新核对恢复；不访问用户当前队列。运行入口：

```bash
AGENTS_TEST_CONFIGURATION_SNAPSHOT=/path/to/configuration-snapshot \
  flock /tmp/agents-workbench-heavy.lock npm run test:queue
```

证据默认保存在忽略目录 `.local/queue-verification/`，包括修改前、编辑菜单、输入框恢复、刷新后截图和队列 RPC。`AGENTS_QUEUE_EVIDENCE` 可指定独立归档目录。此 runner 验证真实界面的操作与协议传输，daemon 端业务数据为可丢弃 fixture。
