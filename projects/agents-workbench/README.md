# AGENTS 工作台

在已有浏览器中使用 Codex。灰色会话栏、白色对话区、底部输入框；先提供真实对话，任务队列和 dashboard 后续再做。

工作台直接连接本机运行中的 Codex Unix socket，复用其登录和执行能力。启动、停止工作台只管理工作台自己的连接，Codex 进程继续运行。当前已验证运行版 `0.162.1`；PATH 中 CLI 的版本可能与运行进程不同。

## 启动

需要 Linux、Node.js 22 或更新版本，以及已提供控制 socket 的 Codex 实例。

```bash
cd /home/Shaokun.Tang/Projects/LifeKernel/projects/agents-workbench
npm ci
npm start
```

打开 [AGENTS 工作台](http://127.0.0.1:8765/)。页面只显示工作台创建的会话。可以直接输入任务，也可以点“新对话”选择工作目录和模型。默认工作目录是 `.local/workspace`，适合初次试用；选择真实项目目录后，Codex 可以在该目录执行任务。

支持发送和流式回复、展开工具、停止、运行中补充要求、会话切换、历史分页，以及实际收到的提问和单次审批。Enter 发送，Shift + Enter 换行。请求结果不明时会保留草稿并同步历史，核对后再决定是否重发。

服务只监听 `127.0.0.1`，通过同源 HTTP 和 SSE 提供页面及事件。当前入口供本机使用；远程访问需要另行设计访问控制。

## 本机配置与数据

| 环境变量 | 默认值及用途 |
| --- | --- |
| `PORT` | `8765`，HTTP 端口 |
| `AGENTS_CODEX_SOCKET` | `$CODEX_HOME/app-server-control/app-server-control.sock`；未设置 `CODEX_HOME` 时使用 `~/.codex` |
| `AGENTS_DATA_DIR` | 源码目录的 `.local/`，保存工作台会话登记表 |
| `AGENTS_WORKSPACE` | 数据目录下的 `workspace/`，新会话的默认工作目录 |

`.local/threads.json` 仅保存会话 ID、标题、工作目录和时间；消息历史由 Codex 保存。页面草稿和选中会话保存在浏览器当前标签页的 sessionStorage。`.local/` 不进入 Git。迁移源码目录时保留登记表，并将 `AGENTS_DATA_DIR` 指向原来的固定目录，才能继续列出原会话。

新会话采用 `workspace-write` 与 `on-request`。工作台过滤其他会话的读取、操作和事件；目前没有导入 App 既有会话的入口。连接失败会显示原因并自动重连，也可点“重连”；工作台不会自动启动或重启 Codex。

如果 Node 与 Codex 重新建立连接，旧审批 ID 会失效。仅展示实际再次收到的请求；等待状态存在但请求内容缺失时，页面会提示返回原客户端处理或停止任务。

## 验证

```bash
npm test
npm run probe
npm run smoke
```

- `test` 使用临时 Unix socket 夹具，不连接真实 Codex，覆盖会话隔离、分页、恢复、审批、连接变化和状态合并。
- `probe` 只检查现有实例的初始化和模型列表。
- `smoke` 会产生真实模型请求：在临时目录新建自己的会话，执行 `pwd`，中断 `sleep 20`，继续发言，再重连读取三轮历史。结束后清理本次临时目录；Codex 保存的测试会话仍可能出现在 App 历史中。

2026-10-23：25 项自动回归通过；真实文本、工具、停止、继续及工作台重连恢复验证通过，独立设计复审通过。Browser 没有可连接的浏览器，本版的页面视觉、中文输入法、手机布局、滚动锚点和浏览器性能尚待实测。状态夹具覆盖 2,000 轮与 50,000 条输出事件，不将该结果当作浏览器渲染性能。

历史按 20 轮、每轮 60 项分页；页面最多挂载 24 轮、每轮 60 项。工具预览保留末尾 20,000 字符，命令完整输出按需读取。实现取舍与接口见 [DESIGN.md](DESIGN.md)，产品方向见 [产品记录](../../wiki/projects/agent-task-workbench.md)。
