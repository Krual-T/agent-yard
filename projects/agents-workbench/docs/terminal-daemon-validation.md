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
| 本机 | `codex-tui/0.163.0` | process 全生命周期和原版 React UI 全部通过 |
| `fayu-dev-tsk` | `Codex Desktop/0.156.0` | process 全生命周期和原版 React UI 全部通过，cwd 为 `/home/tsk/projects/darpa_fullstack` |
| `hhu-lab-3090-tsk` | `Codex Desktop/0.147.0` | process 全生命周期和原版 React UI 全部通过，cwd 为 `/home/tsk/projects/cyanobacteria_mae` |

hhu 的非交互登录环境没有把已有 `~/.nodejs/node-v24.11.1-linux-x64/bin` 放进 PATH。`ssh.ts` 保留 `CODEX_INSTALL_DIR` 和原 PATH 优先，只在找不到 `codex` 时接受 `~/.nodejs/*/bin` 下唯一同时包含可执行 node/codex 的安装。多个候选明确报错。脚本不写远端配置，不安装软件，不固定 PID。

hhu 还存在 WebSocket 压缩协商问题：默认协商下 initialize 等待；独立探针设置 `perMessageDeflate:false` 后立即成功。正式选项已随 main 合入 `lib/codex.ts`，本任务直接复用。三台都已证明具有官方 process 接口，没有远端降级为自管终端的分支。

## 验证记录

- `test/terminal.test.ts` 和 `test/terminal-ssh.test.ts`：11 项通过，覆盖早到输出、跨块 UTF-8、连接/host/页面/handle 隔离、重挂载、强制尺寸更新、创建与关闭竞争、不确定创建、终止失败保留 handle、旧版方法缺失报错、SSH 安装查找和浏览器断线不重发。另检查 SIGHUP 使用原连接/PID、等待辅助进程退出、不向已退出 session 再发信号、HUP 失败显式报错并继续 kill、多终端关闭等待全部结果后才允许断开 host。
- `test/native-host.test.ts` 的终端用例检查终端与 MCP 共用页面连接，并在连接关闭前完成 SIGHUP 和退出确认。
- `scripts/verify-terminal-process.ts` 直接验证本机及 SSH 的 host/cwd、实际 PID、Ctrl+C、PTY 尺寸、自然退出码、shell/子进程回收、transport 中断和显式重连。只创建自己的短时进程，不发起 Agent 回合。
- `scripts/verify-terminal.ts` 从项目首页操作原版 React 终端，使用私有端口/dataDir、配置快照副本和隔离 Chromium。验证完成后关闭浏览器与服务，删除私有 dataDir。

首次实现提交为 `6c9cbcfb`，随后普通合并 main `760bdc0a`，合并提交 `454144be`。已采用 `lib/*.ts`、`test/fake-codex.ts` 和 `allowJs:false`，未放宽类型门禁。合并后 `npm run typecheck`、`npm test`（109/109）、`npm run build` 均通过；后续多终端关闭修补的 11 项终端/SSH 回归和类型检查也通过。三台真实 process 生命周期验收再次通过，包括正常关闭后 shell 和后台作业停止。

三台原版 React UI 均通过项目选择、原版标签菜单、真实 host/cwd/PID、流式输出、Ctrl+C、实际 PTY 尺寸、隐藏后恢复、关闭与重开、自然退出、刷新与浏览器连接断开、显式重连和原版快捷键。关闭、刷新、浏览器断开三条路径都严格检查 shell 和后台 sleep 停止。首次脚本未悬停项目行就点击隐藏操作，截图和 DOM 显示其他元素拦截指针；补正常悬停后通过，未强制点击或修改产品。

HHU 首次 UI 验收已收到正确 host/cwd 的 attached 和 Bash prompt，但请求只有 create/resize，没有 write。夹具据此改为点击可见终端区域、等待焦点稳定，再发送一次命令；记录可信键盘事件与 write 入站，不重试已提交的命令。另一次启动出现官方模型介绍弹窗并关闭上下文菜单，夹具点击“继续使用当前模型”后重开菜单。最终 HHU 定向复验通过，记录 23 个可信 keydown、41 次 write，页面错误为 0；没有重跑已经通过的本机、Fayu 或三台 process 验收。

证据根目录位于主仓库忽略归档，不依赖本 worktree：

`/home/Shaokun.Tang/Projects/LifeKernel/projects/agents-workbench/.local/official-terminal-evidence/2026-10-27/`

- `probes/terminal-original-evidence.json`：安装包 close 与 `node-pty.kill()` 的定点代码片段及字节位置。
- `probes/terminal-close-probe.json`：原始 kill、closeStdin+kill、断线的存活子进程记录。
- `probes/terminal-hup-probe.json`：三台定向 SIGHUP、PID、退出事件及真实进程状态；shell/child 均不存在。
- `probes/terminal-hhu-process.json`：HHU 0.147.0 的独立无压缩握手与 process 方法证据。
- `process-final/verified.json`：合并 TS 后三台严格生命周期验收；异常断线的后台存活与最终自然结束分别记录。
- `ui-local/`：首次定位失败；`ui-local-hover/`：成功的完整本机 UI 验收和截图。
- `ui-fayu/`：成功的 Fayu UI 验收和截图；`ui-hhu/`：HHU 的首次焦点时序失败记录。
- `ui-hhu-focus/`：官方模型介绍弹窗记录；`ui-hhu-ready/`：成功的 HHU UI 验收、键盘/write 证据及截图。
- `cleanup.json`：所有六次 UI 验收的私有 dataDir 均已删除；本工作树和这些 dataDir 下没有遗留的 Node、SSH proxy、Chromium 或 Codex/MCP 运行进程。独立探针使用的有限寿命后台作业也已确认停止。

## 关闭语义与实测边界

`process/kill` 的真实协议只有 `processHandle`，没有 signal 或 mode。单独调用它在三台机器上均出现 shell 消失、后台 `sleep 60 &` 仍存活的回归；本机补 `closeStdin:true` 也无效。原安装包 Linux backend 最终调用 `node-pty.kill()`，其默认信号为 SIGHUP；renderer 的 close 只传 sessionId。

本次薄适配只在原连接仍可用、对应 handle 尚未退出且已收到合法 shell PID 时，通过该连接的官方 `process/spawn` 执行 `/bin/kill -HUP -- <shellPid>`。辅助进程使用独立 handle、`cwd:/`、1 秒执行超时；等辅助进程退出后，给 shell 最多 1 秒向 jobs 传播信号。未退出的 shell 再调用 `process/kill`。没有进程树扫描、本机 pkill、直接 SSH shell 后端或断线后跨连接追杀。

三台实际 shell 均为 `/bin/bash`。小探针验证 exec 前后 PID 一致；SIGHUP 辅助进程退出码为 0，主 shell 退出码为 1，shell 和后台 sleep 均已消失。保留原有严格子进程退出断言，不把失败改成通过。

浏览器标签页关闭、页面刷新、页面与 Web 宿主断开时，宿主仍持有 daemon 连接，因此能先完成上述清理。若 Web 宿主与 daemon 的传输突然中断，原连接已不可用，无法再发送 SIGHUP。最终三台实测均为 shell 停止、后台 `sleep 5` 继续存活并在自然超时后结束；这项异常断线边界仍存在，页面提示后台作业可能仍运行。用户主动 `disown`、`nohup`、忽略 SIGHUP 的任务也不承诺回收。终端不会自动重建或重发输入。

## 协调合入点

- `server.ts`：为 `TerminalHost` 注入 `connectedFor(client, connections, hostId)`；页面断开先清理终端再关闭连接；关闭远端 host 在 `finally` 中关闭该页面的连接。已吸收 main 的 TypeScript 接线；协调组合文件等任务时保留这些关闭顺序。
- `ssh.ts`：增加上述已有安装查找。连接传输继续使用官方 `codex app-server proxy`。
- `protocol.ts` 无改动；process 方法通过终端 service 调用，未加入通用 MCP 放行列表。
- 协调合入时可删除 `package.json`、锁文件中的 `node-pty`。本任务未自行修改 package/tsconfig；它们的变化只来自 main。验收脚本已使用迁移后的 `lib/codex.ts`。
- 正式 8765、App 和现有 daemon 的启动、停止、重启均未由本任务操作。
