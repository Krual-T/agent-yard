# 官方终端 process 接入与验收

2026-10-27，DT-Home（`Shaokun.Tang-ThinkPad`）。工作树 `worktrees/agents-workbench/official-terminal`，分支 `user/tangshaokun/agents-official-terminal`，来源 `main=8279c93c`。本任务交付本地提交；协调会话 `01a177f5-0b1c-7240-ab06-794d8a7a0427` 负责组合审查、合入、部署及回收。

## 实现

保留安装包 `26.1013.40934` 的 React 终端、原 RPC service 和标签页控制。`terminal.ts` 将操作交给页面在所选 host 上已有的 `CodexConnection`：

| 原版 service 操作 | 官方 daemon 操作 |
| --- | --- |
| `create`、首次 `attach` | `process/spawn`，`tty:true`，绝对 `cwd`，初始 `size` |
| `write`，包括 Ctrl+C | `process/writeStdin`，UTF-8 字节编码为 `deltaBase64` |
| `resize` | `process/resizePty`，`size:{rows,cols}`；原版强制重绘保留一次尺寸变动 |
| `close`、页面断开、host 关闭 | 同连接 `process/spawn` 定向 SIGHUP，等待退出，未退出时 `process/kill` 收尾 |
| 输出、退出 | 监听连接的 `message` 事件，映射 `process/outputDelta`、`process/exited` |

每次创建生成新的 `processHandle`，并与连接对象共同匹配通知。相同页面同一 host 共用已有连接；页面之间的终端独立。断线后旧 handle 失效，重新打开需要显式创建，输入不会重发。创建过程中关闭会等待 spawn 返回，再在原连接终止；创建结果不确定时尝试终止原 handle。终止结果尚未确认的 handle 继续留给页面清理，不提前丢弃。

Web 适配保留 shell 名称、16,000 字符快照、重挂载重放和原版快捷键。输出用独立的 stdout/stderr UTF-8 decoder 处理分块。shell 启动标记记录该 host 的 `SHELL` 和 exec 前 `$$`，随后 exec 交互 shell，PID 不变。目录、PTY、输入输出由 daemon 管理。`timeoutMs:null` 和 `outputBytesCap:null` 防止交互 shell 被默认执行超时或输出上限截断。

协议字段来自运行中 `0.163.0` 二进制导出的实验性 v2 类型，入口为协调工作树 `.local/official-protocol/v2/Process*.ts`。本次没有新增自有 JS、shell 引擎或直接 SSH PTY。

## 三台主机的协议证据

| host | initialize 返回版本 | 实测结果 |
| --- | --- | --- |
| 本机 | `codex-tui/0.163.0` | `process/spawn`、PTY 输出、退出成功；完整生命周期验收见下文 |
| `fayu-dev-tsk` | `Codex Desktop/0.156.0` | `process/spawn` 在 `/home/tsk/projects/darpa_fullstack` 执行，输出和退出成功 |
| `hhu-lab-3090-tsk` | `Codex Desktop/0.147.0` | spawn、stdin、30×90→31×93 resize、kill、退出成功，cwd 为 `/home/tsk/projects/cyanobacteria_mae` |

hhu 的非交互登录环境没有把已有 `~/.nodejs/node-v24.11.1-linux-x64/bin` 放进 PATH。`ssh.ts` 保留 `CODEX_INSTALL_DIR` 和原 PATH 优先，只在找不到 `codex` 时接受 `~/.nodejs/*/bin` 下唯一同时包含可执行 node/codex 的安装。多个候选明确报错。脚本不写远端配置，不安装软件，不固定 PID。

hhu 还存在 WebSocket 压缩协商问题：默认协商下 initialize 等待；独立探针设置 `perMessageDeflate:false` 后立即成功。正式选项由 TypeScript 迁移任务在 `lib/codex.ts` 修改。本工作树旧 `lib/*.mjs` 保持原样。三台都已证明具有官方 process 接口，没有远端降级为自管终端的分支。

## 验证记录

- `test/terminal.test.ts` 和 `test/terminal-ssh.test.ts`：10 项通过，覆盖早到输出、跨块 UTF-8、连接/host/页面/handle 隔离、重挂载、强制尺寸更新、创建与关闭竞争、不确定创建、终止失败保留 handle、旧版方法缺失报错、SSH 安装查找和浏览器断线不重发。另检查 SIGHUP 使用原连接/PID、等待辅助进程退出、不向已退出 session 再发信号、HUP 失败显式报错并继续 kill。
- `test/native-host.test.ts` 的终端用例检查终端与 MCP 共用页面连接，并在连接关闭前完成 SIGHUP 和退出确认。
- `scripts/verify-terminal-process.ts` 直接验证本机及 SSH 的 host/cwd、实际 PID、Ctrl+C、PTY 尺寸、自然退出码、shell/子进程回收、transport 中断和显式重连。只创建自己的短时进程，不发起 Agent 回合。
- `scripts/verify-terminal.ts` 从项目首页操作原版 React 终端，使用私有端口/dataDir、配置快照副本和隔离 Chromium。验证完成后关闭浏览器与服务，删除私有 dataDir。

首次提交前：类型检查、10 项终端/SSH 回归、页面连接接线用例通过；三台真实 process 生命周期验收通过，包括正常关闭后 shell 和后台作业停止。原版 React 界面与合并 main 后的严格 TypeScript 门禁在后续记录。

## 关闭语义与实测边界

`process/kill` 的真实协议只有 `processHandle`，没有 signal 或 mode。单独调用它在三台机器上均出现 shell 消失、后台 `sleep 60 &` 仍存活的回归；本机补 `closeStdin:true` 也无效。原安装包 Linux backend 最终调用 `node-pty.kill()`，其默认信号为 SIGHUP；renderer 的 close 只传 sessionId。

本次薄适配只在原连接仍可用、对应 handle 尚未退出且已收到合法 shell PID 时，通过该连接的官方 `process/spawn` 执行 `/bin/kill -HUP -- <shellPid>`。辅助进程使用独立 handle、`cwd:/`、1 秒执行超时；等辅助进程退出后，给 shell 最多 1 秒向 jobs 传播信号。未退出的 shell 再调用 `process/kill`。没有进程树扫描、本机 pkill、直接 SSH shell 后端或断线后跨连接追杀。

三台实际 shell 均为 `/bin/bash`。小探针验证 exec 前后 PID 一致；SIGHUP 辅助进程退出码为 0，主 shell 退出码为 1，shell 和后台 sleep 均已消失。保留原有严格子进程退出断言，不把失败改成通过。

浏览器标签页关闭、页面刷新、页面与 Web 宿主断开时，宿主仍持有 daemon 连接，因此能先完成上述清理。若 Web 宿主与 daemon 的传输突然中断，原连接已不可用，无法再发送 SIGHUP。本机独立探针实测 daemon 结束 shell 后，后台 sleep 仍短暂存活至自然结束；这项异常断线边界仍存在。用户主动 `disown`、`nohup`、忽略 SIGHUP 的任务也不承诺回收。终端不会自动重建或重发输入。

## 协调合入点

- `server.ts`：为 `TerminalHost` 注入 `connectedFor(client, connections, hostId)`；页面断开先清理终端再关闭连接；关闭远端 host 在 `finally` 中关闭该页面的连接。这些接线需要与文件任务及 TypeScript 迁移的同文件修改合并。
- `ssh.ts`：增加上述已有安装查找。连接传输继续使用官方 `codex app-server proxy`。
- `protocol.ts` 无改动；process 方法通过终端 service 调用，未加入通用 MCP 放行列表。
- 协调合入时可删除 `package.json`、锁文件中的 `node-pty`，并更新验收脚本对迁移后 `lib/codex.ts` 的导入。本任务按分工保留 package/tsconfig 和旧 `lib/*.mjs`。
- 正式 8765、App 和现有 daemon 的启动、停止、重启均未由本任务操作。
