---
type: Deployment and Diagnostic Record
title: 星曜 Yard 部署与兼容性排查
description: 2026年11月20日已升级至3f1e1ae9，记录代理端口错位、WSL重启冲突、MCP缺口及App依赖，问题配置保留原值
tags: [infrastructure, codex-yard, xingyao, windows, wsl, mcp]
status: stable
generated:
  by: agent:jarvis
sources:
  - id: owner-request
    resource: conversation://codex/01a1f952-5f22-7763-a636-222faaedf41a
    author: human:tang-shaokun
    title: 要求更新DCF星曜的Yard，检查网络、权限、MCP差异和Windows与WSL兼容性，发现的问题先不改
  - id: remote-inspection
    resource: command://ssh/dcf-xingyao/2026-11-20-yard-deployment-and-readonly-audit
    author: agent:jarvis
  - id: deployment
    resource: ssh://dcf-xingyao/home/clingmoon/.local/share/codex-yard/deployment-backups/20261120-1438/deployment-result.json
    author: agent:jarvis
  - id: public-release
    resource: https://github.com/Krual-T/codex-yard/commit/3f1e1ae9ed7f9fcc66d9ba3db81f2722b2a546f3
    author: project:codex-yard
  - id: microsoft-networking
    resource: https://learn.microsoft.com/en-us/windows/wsl/networking
    author: Microsoft
  - id: openai-wsl
    resource: https://learn.chatgpt.com/docs/windows/wsl
    author: OpenAI
  - id: openai-mcp
    resource: https://learn.chatgpt.com/docs/extend/mcp?surface=cli
    author: OpenAI
---

# 星曜 Yard 部署与兼容性排查

2026-11-20，按汤少坤要求更新邓采方星曜上的 Yard，并检查现有配置。网络、权限、MCP 和系统配置中的问题保留原值。本页是当晚快照；11 月 16 日的修复历史见[两机 WSL 排查](wsl-network-and-performance.md)，设备身份见[设备与访问](devices-and-access.md)。

## 本次部署

22:45（UTC+8），`dcf-xingyao` 的 Ubuntu WSL2 中，`/home/clingmoon/projects/codex-yard` 的 `main` 已从 `11b35634` 快进至 GitHub 最新 `3f1e1ae9`。该公开版本对应本机已部署的 React 工作区。此次增加 `AGENTS_SOURCE_WORKSPACE=1`，启用相同的新界面；其余 `.env` 配置保留。

- 访问地址：[星曜 Yard](https://clingmoon-xingyao.taildeb999.ts.net:8765/)。WSL HTTP 后端仍为 `127.0.0.1:8765`。
- 网页进程为 `234955`。共享 Codex daemon `202514` 的启动标识保持不变，实际版本为 `0.170.0`。
- `CODEX_HOME=/home/clingmoon/.codex-app`，SQLite 指向 `/home/clingmoon/.codex/sqlite`；Yard 数据目录保留 `/home/clingmoon/projects/codex-yard/.local/shared-home`。
- 通知数据库、定时任务和界面状态保留，仍有 1 台通知订阅设备。没有发送测试通知或向真实会话发送模型请求。
- 源码和依赖已更新；Codex CLI、daemon、MCP 安装、代理、DNS、ACL、自启动脚本均沿用原配置。

星曜直连 GitHub 超时，旧代理不可用，因此从本机已核对的公开仓库经 SSH 传入增量 Git bundle。远端验证包的基线和目标提交后更新，仓库工作区保持干净。新增依赖通过 npm 直连安装。

回退源码、旧依赖、原 `.env` 和部署前状态保存在远端 `/home/clingmoon/.local/share/codex-yard/deployment-backups/20261120-1438/`。回退源码中的 `.env` 仍指向原固定数据目录。启动时需注意下述 Tailscale 与 WSL 端口顺序，不能直接重启网页后假定它一定能绑定成功。

## 优先处理的问题

| 问题 | 当晚证据 | 影响与建议，均未实施 |
| --- | --- | --- |
| 代理端口错位 | Windows 系统代理关闭；Clash 配置和实际监听是 `127.0.0.1:7900`。Yard 与 `.codex-app` daemon 的小写代理变量仍为 `127.0.0.1:7897`，该端口连接超时 | 统一实际端口与各消费者的环境；分别检查终端、后台和 Windows 的请求路径 |
| 重启会撞上 Windows 的同号端口 | Windows `tailscaled.exe` 在 Tailscale IPv4/IPv6 地址监听 HTTPS `8765`；停止 WSL 网页后，新旧 Yard 均无法重新绑定 `127.0.0.1:8765`，返回 `EADDRINUSE`。Linux `ss` 没有相应监听，Python 最小 bind 也失败 | Windows 与 WSL 的端口分配需要独立设计；当前依赖启动顺序，直接重启可能中断服务 |
| 自启动环境找不到 Node | Windows 启动项经 VBS 调用 `wsl --distribution Ubuntu --exec /home/clingmoon/.local/bin/codex-yard-start --background`；同类原始 `wsl --exec` 环境里 `/usr/bin/env node --version` 退出 127 | 启动脚本需显式设置 Linux 工具 PATH；登录终端可找到 Node，不代表自启动也能找到 |
| Yard 的 SSH 配置缺少 WSL 对应入口 | Yard 从 App 元数据读到 `Fayu-Dev-Personal`、`HHU-Lab-bb`、`HHU-Lab-A6000` 三个 alias；WSL `ssh -G` 未解析出配置，默认私钥均不存在；三条实际 SSH 探测均报域名无法解析 | 需要在执行 Yard 的 Linux 用户环境配置对应 SSH 入口和身份；Windows 已配置的 alias 不会自动进入 WSL |
| Draw.io MCP 启动失败 | `drawio.command=npx.cmd`；Linux 执行该文件返回 `Exec format error`；已加载会话中的 MCP 状态也是 `failed` | 换用 Linux 原生 Node/npx 入口并单独验证，避免把 Windows `.cmd` 直接交给 Linux 执行 |
| OpenAI 文档 MCP 不可用 | `openaiDeveloperDocs` 握手返回 HTTP 403；直连相同端点也返回 403。临时使用实际 7900 代理的探测仍出现 TLS 超时 | 检查该线路的域名分流、出口和服务端拒绝原因；修正端口后仍需复验 |
| 文档类插件仅有启用配置 | `documents`、`pdf`、`spreadsheets`、`presentations`、`template-creator` 写了 enabled，但原生 `plugin/list` 没有列为已安装，`skills/list` 也没有加载到这些 Skill | 按实际执行宿主补全插件安装与运行时，不能把缓存目录存在视为已可用 |

本次为完成已授权的服务更新，临时关闭了 Tailscale 的 **8765 这一条** Serve 入口，启动 WSL Yard，再恢复原 HTTPS 入口。前后 `tailscale serve status --json` 规范化比较完全一致。长期端口和网络模式没有调整，上表的重启隐患仍然存在。

## 网络实际可达范围

WSL 仍为 `mirrored`；`.wslconfig` 保留 `dnsTunneling=true`、`autoProxy=true`，`resolv.conf` 自动生成并使用 `10.255.255.254`。Windows 当前关闭系统代理，因此 autoProxy 不会替后台旧环境纠正端口。微软文档说明镜像网络允许 Windows/WSL 通过 localhost 通信，代理与防火墙仍需按实际应用路径核对。[说明](https://learn.microsoft.com/en-us/windows/wsl/networking)

| 探测 | 结果 |
| --- | --- |
| WSL 直连当前 `fayu` 模型供应商的 `/models`，不带认证 | HTTP 401，约 0.56 秒；完成 HTTP 往返 |
| WSL 直连 npm | 能收到 HTTP 200；随后所需依赖直连安装完成 |
| WSL 直连 GitHub | 6–7 秒探测上限内超时；经 7897 的 fetch 也超时 |
| WSL 临时经实际 7900 请求 GitHub | HTTP 301，约 0.55 秒 |
| WSL 直连 OpenAI API、配置服务 `ab.chatgpt.com`、FCM | 超时 |
| WSL 临时经 7900 请求 FCM 根地址 | HTTP 404，约 0.29 秒；证明该次 HTTP 往返可达，未测试推送投递 |
| WSL 临时经 7900 请求 OpenAI API、文档 MCP、配置服务 | TLS 连接阶段超时 |
| LifeKernel 主机请求星曜的 Tailscale HTTPS | 部署前后均可获得状态；部署后页面和资源 HTTP 200 |
| 星曜 WSL 直连自身 Tailscale HTTPS | 拒绝连接；Windows 侧相同 HTTPS 探测超时，Windows localhost HTTP 则返回 200 |

Yard 后台的 `no_proxy` 只有 `127.0.0.1,<local>`，未包括 Tailscale 地址和域名；使用代理访问自己的 Tailscale 地址也超时。这个跨接口路径与 localhost 可达性需要分别处理。Yard 的匿名配置快照当前为 null，失效的外部配置请求可能影响仍使用固定界面的工具页面。浏览器通知保留了订阅，当前后台代理线路可能阻碍 FCM 投递；本次没有发送通知验证。

Windows 防火墙三种配置均启用。LifeKernel 可以访问实际 HTTPS，现有证据没有指向整个 Yard 入口被防火墙统一阻断；没有修改任何防火墙规则。

## MCP 与插件差异

下表比较本机会话与星曜 Yard 使用的 `.codex-app` 后台。MCP 服务、通过 MCP 执行的插件 Skill、模型内置工具分别核对；插件 enabled、缓存存在和会话实际加载是三个不同状态。

| 能力 | 本机 | 星曜 |
| --- | --- | --- |
| `codex_app` 会话工具 | 已连接，12 个工具 | 已连接，同样 12 个工具；实际调用 `list_threads` 成功 |
| `node_repl` | 已连接；配置引用 Linux Codex App 安装资源 | 已连接；执行 Windows App 的 `node_repl.exe`，配合 Windows 控制服务 |
| `yard_computer` | 已连接，1 个 Computer 工具，Linux X11 独立运行时 | 没有挂载；未安装 Yard Computer 插件，也缺 `xdotool`、ImageMagick `import`、`xclip`、Xvfb 等工具 |
| `cua_repl` | 禁用 | 禁用；两边均不计为可用能力 |
| `codex_apps` 连接器桥接 | 本次会话有挂载，但连接 `chatgpt.com/backend-api/ps/mcp` 失败 | 本次检查的 Yard 会话未挂载；本机这项也有故障，不能当作正常可用的迁移基线 |
| `drawio` | 本次未配置同名 MCP | 有配置但启动失败，见上表 |
| `openaiDeveloperDocs` | 本次未配置同名 MCP | 有配置但握手 403 |
| 文档、PDF、表格、演示文稿、模板插件 | 五项均列为已安装且启用，Skill 已进入本机会话 | 配置启用，实际后端和 Skill 清单未加载到 |
| Browser / Chrome 插件能力 | 本机会话有相关 Skill 和缓存；`node_repl` 配置 browser 服务以及 `chrome,iab` 后端。本次 Browser 查询未找到可连接浏览器 | 未加载相应 Skill；`BROWSER_USE_AVAILABLE_BACKENDS` 为空，使用 Windows Computer Use 路线 |
| Codex 标题整理插件 | 已安装、启用 | 未列为已安装，也未加载对应 Skill |

星曜实际 `plugin/list` 中已安装的是 `codex-app-tools`、`unified-computer-use`、`computer-use` 和 `visualize`。这份清单针对当前 Yard 后台；普通 Linux CLI 的 `/home/clingmoon/.codex` 后台另有一套配置，本次其 MCP 和已安装插件清单都为空。

本会话的 Web 搜索、ImageGen 等平台工具未作为上述 MCP 服务出现，不能通过这份清单推断另一宿主是否具有相同的模型内置能力。飞书 CLI 等项目工具也需要各自的命令和登录态，不应直接复制本机凭据。

## 仍依赖 Codex App 的部分

星曜 Yard 的网页进程使用 Linux 原生 Node，`codex_app` 使用仓库内 `vendor/native-app-tools/26.1013.40934/server.mjs`，通过 Yard 数据目录下的 socket 提供服务；这些会话管理工具已经由 Yard 承载。仓库自带的固定 UI/适配资源也随源码存在。

以下运行依赖仍指向安装中的 Windows App：

1. `node_repl.command` 固定到 `C:\Program Files\WindowsApps\OpenAI.Codex_26.1111.2228.0_...\app\resources\cua_node\bin\node_repl.exe` 的 WSL 映射路径，Node 和模块目录也固定到同一安装版本。App 更新、卸载或清理旧安装目录会影响这些入口。
2. `NODE_REPL_TRUSTED_SERVICES` 使用 `@oai/sky/service`，`SKY_CUA_NATIVE_PIPE_DIRECTORY` 指向本次 App 实例的 Windows named pipe。Computer Use 依赖这个宿主服务的生命周期。
3. `CODEX_CLI_PATH` 指向 App 内 `codex.exe`；`notify` 保留 Windows App 的 `codex-computer-use.exe turn-ended` 命令。后者是 Windows 路径，需额外核对 Linux 通知钩子的执行方式，本次没有触发通知钩子。
4. `~/.codex/auth.json` 和 `~/.codex-app/auth.json` 都链接到 Windows 用户 `.codex/auth.json`。这依赖 Windows 文件和挂载的可用性；关闭 App 与删除该文件是不同情形。

本机的 `node_repl` 本身也引用 `/usr/lib/chatgpt/resources/cua_node/` 及 App 提供的 Node 模块，存在同类安装依赖；本机独立的 Yard Computer 不经过这个入口。星曜 WSLg 的 `DISPLAY=:0` 不等于 Windows 整个桌面。Yard Computer 目前支持 Linux X11，直接复制本机配置不能补成 Windows 原生桌面控制。

此次没有退出她的 Codex App、隐藏安装目录或重新授权桌面控制。独立性结论来自进程、配置、真实工具调用和独立 Linux 后台连接检查；App 缺失时的 Computer Use 端到端测试尚未进行。

## 权限、路径与后台生命周期

| 项目 | 现场状态及意义 |
| --- | --- |
| Linux 执行权限 | 用户 `clingmoon`，UID 1000；在 sudo 组，`sudo -n -l` 需要密码。没有发现本次检查的 Linux 临时目录被 root 所有 |
| 文件权限 | 两个 Linux Codex home 均 0700，`config.toml` 均 0600，daemon socket 0600。没有看到需要直接 chmod/chown 的证据 |
| Windows 认证文件 ACL | 所有者是 Clingmoon；SYSTEM、Administrators、本人有完全访问，另有继承的 `CodexSandboxUsers` 读取/执行权限。这是实际权限范围，未修改，也未据此认定已经发生泄露 |
| Codex 会话权限 | Yard 使用 `danger-full-access` 与 `approval_policy=never`；访问 Yard 的人可通过该用户权限执行操作。Yard 无独立多用户登录，外部访问边界依赖 Tailscale ACL；本次没有取得并审查 tailnet ACL |
| 继承错误 home | 原始 Windows→WSL 环境的 `CODEX_HOME=/mnt/c/Users/Clingmoon/.codex`，执行原生 CLI 可复现 stale arg0 清理 `Permission denied`。显式选 Linux `.codex` 或 `.codex-app` 时同一版本命令没有该警告 |
| 工具 PATH 差异 | 登录 Bash 命中 Linux Node/npm/Codex；原始 `wsl --exec` 没有 Linux `node`，默认 npm/npx/codex 搜索会落入 Windows 挂载目录 |
| 工作目录错误 | 至少两个历史会话 cwd 把旧 App `resources` 目录和 UNC `\\wsl.localhost\Ubuntu\...` 拼在一起，现场该目录不存在。继续这些会话可能在 cwd 阶段失败；保留原数据 |
| 跨盘文件开销 | Yard 自身和 Node 位于 Linux ext4；若干会话工作树与文档位于 `/mnt/c` 的 9p 挂载。高频小文件操作仍需考虑 11 月 16 日已测得的跨盘开销，本次没有迁移目录 |
| 常驻管理 | 该 Ubuntu 的 PID 1 是 WSL init，未启用 systemd；系统和 user systemctl 均不可用。Yard 通过 Windows 用户登录启动项和后台脚本启动，没有在本次检查中发现独立守护服务 |
| 自动网站预览 | WSL 没有 Linux `tailscale` 命令，只有 Windows `tailscale.exe`。项目自动 Tailscale 预览文档验证的宿主是 Linux/macOS，不能据 Windows Serve 已工作就认为自动预览也已满足前提 |

### 版本与配置分裂

| 使用入口 | Home / 实际版本 |
| --- | --- |
| 登录 shell 的独立 Linux CLI | `/home/clingmoon/.local/bin/codex`，`0.170.0` |
| Yard 使用的独立 daemon | `/home/clingmoon/.codex-app`，`0.170.0` |
| 普通 Linux Codex home 的 daemon | `/home/clingmoon/.codex`，`0.171.0` |
| Windows App 自管 WSL 后端 | Windows 用户 `.codex/bin/wsl/.../codex`，`0.169.0-alpha.11.1` |
| Windows App 安装包 | `OpenAI.Codex_26.1111.2228.0`；工具环境还记录了构建号 `26.1111.21308` |
| Yard 内置 UI/适配资源参考版本 | `26.1013.40934`；与正在执行的 CLI 和 App 安装版本分别维护 |

不同 home 的模型默认值、MCP 和插件状态不同；Windows App 与 WSL CLI 的默认配置本来就分别存储。[OpenAI WSL 说明](https://learn.chatgpt.com/docs/windows/wsl)与[MCP 配置说明](https://learn.chatgpt.com/docs/extend/mcp?surface=cli)可用于后续统一入口时核对边界。

## 验证与限制

远端安装、构建和类型检查完成。完整普通测试 **403/404 通过**；`test/port-forwarding.test.ts:37` 的停止连接用例在新旧版本都稳定返回 `ECONNRESET`，对应产品代码和测试文件在本次版本间未变。补充最小诊断验证字节转发成功、停止后状态变为 stopped，错误发生在停止时的测试客户端连接。保留了这项既有平台差异，没有修改产品代码或测试以获得通过结果。

新版隔离实例连接真实 `0.170.0` daemon，首页、状态、宿主脚本、React 入口和样式五项均返回 HTTP 200。正式部署后经 Tailscale HTTPS 验证新界面、项目与会话列表、选择现有会话和输入框；等待初始化完成后，已有会话正文、模型 `GPT-6.1-Sol`、Max 档位和 Full access 权限均已显示。后台直接读取最近两轮、模型列表和权限列表分别约 8、3、5 毫秒，无模型发送。

1440px 与 390px 页面无脚本异常和本站资源请求失败，390px 文档宽度为 390px。不过手机宽度下默认展开的侧栏约占 240px，正文和输入框被明显压缩；这是本次看到的另一项界面问题，尚未修改。截图和隔离浏览器结果保存在本机临时证据目录 `/tmp/yard-xingyao-audit-20261120/`，含私人会话内容，未纳入 Git。

部署过程遇到服务锁释放延迟、一次部署脚本遗漏导入和上述真实端口冲突，曾使入口暂时返回 502；最终以原配置恢复服务。共享 daemon 没有重启，线上源码与回退源码均保留。未修改本页列出的网络、权限、MCP、自启动和跨平台兼容问题。
