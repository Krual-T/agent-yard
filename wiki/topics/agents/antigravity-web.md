---
type: Research Report
title: Antigravity（agy）的 Web 访问：官方远控、云端 Agent 与社区方案
description: 核查官方 Web 入口、远控命令和账号条件，比较三种社区方案，并记录本机 agy 1.5.21 的只读检查结果
status: draft
tags: [antigravity, agy, web, remote-control, acp]
generated:
  by: agent:jarvis
sources:
  - resource: https://antigravity.google/docs/remote-control/
  - resource: https://antigravity.google/docs/cli/reference/
  - resource: https://antigravity.google/docs/remote-agents/
  - resource: https://antigravity.google/docs/ssh/
  - resource: https://antigravity.google/docs/changelog?tab=cli
  - resource: https://antigravity.google/blog/remote-control-for-antigravity
  - resource: https://github.com/sjadalarshd-gif/agy-web
  - resource: https://github.com/keremuysal/antigravity-web
  - resource: https://github.com/AFSlayer/antigravity-server
---

# Antigravity（agy）的 Web 访问

调研日期：2026-12-03。将用户所说的“agy 的 web”暂按 Google Antigravity CLI 的浏览器使用方式理解，同时核查同名社区项目。资料来自 Google 官方文档、更新记录和项目自己的 README；本机只读核对版本与命令，没有启动远控、安装第三方服务或完成浏览器登录验证。

**主要判断：使用自己机器上的 agy，先试官方 Remote Control；希望本机关机后任务继续，考虑 Remote Agents；需要自托管或统一接入多种编码 Agent，再评估社区项目。** 这三种需求对应不同的执行位置和维护成本。

## 官方 Web 入口与执行位置

官方入口是 [antigravity.google.com](https://antigravity.google.com)。网页通过实例选择器切换自己的主机和 Remote Conversations。下面列出三种官方远程方式，方便按文件和工具实际所在的位置选择。[Remote Agents](https://antigravity.google/docs/remote-agents/)、[SSH 方式比较](https://antigravity.google/docs/ssh/)

| 方式 | Agent 和命令在哪里运行 | 使用入口 | 适合的任务 |
| --- | --- | --- | --- |
| Remote Control | 自己的电脑或服务器，主机需保持开机联网 | 官方网页，桌面或手机浏览器 | 接着处理本机文件、未提交代码、已有工具链 |
| Remote Agents | Google 托管的隔离环境 | 官方网页、App 或 CLI | 仓库任务和离开本机后的持续执行 |
| Connect over SSH | 自己的远程 Linux 主机 | Antigravity App，经 OpenSSH 连接 | 在桌面 App 中直接使用远程开发环境 |

Remote Control 保留主机的文件、工作区、构建工具和凭据环境，并支持多实例切换及任务完成、等待输入时的推送通知。手机可以监看任务、审阅结果和批准操作。[官方 Remote Control 介绍](https://antigravity.google/blog/remote-control-for-antigravity)

## 官方 Remote Control 怎么用

CLI 支持临时会话和常驻服务。以下是使用方式说明，本轮没有执行启动或停止命令。[CLI 命令参考](https://antigravity.google/docs/cli/reference/)

```bash
# 新开一个可从网页访问的交互会话
agy --remote-control
```

已有 agy 会话可输入 `/remote-control` 开启远控，输入 `/remote-control off` 关闭远控。浏览器使用 CLI 输出的链接，并登录同一个 Google 账号；关闭交互进程后，对应连接结束。两端同步消息、工具执行与批准操作，远端网页的 CLI 设置面板仍受限制，设置需从 CLI 修改。[Remote Control 文档](https://antigravity.google/docs/remote-control/)

需要随时从网页连接某台服务器时，官方提供后台服务：

```bash
agy remote-control start --name "my-workstation"
agy remote-control status
agy remote-control stop
```

后台服务使用 CLI 的登录身份；该身份与同机桌面 App 的登录分开。Linux 使用 systemd 用户服务，服务名为 `antigravity-cli-daemon`。可用 `journalctl --user -u antigravity-cli-daemon -n 50` 查看日志。[后台服务说明](https://antigravity.google/docs/remote-control/#remote-control-headless-daemon)

账号条件需要单独核对：官方列出了账号或组织尚未开放 Remote Control 的错误。另据 CLI 1.5.12 更新记录，使用 `GEMINI_API_KEY` 的连接方式不支持 Remote Control 和 Remote Agents，相关启动参数会直接报错退出。[远控排查](https://antigravity.google/docs/remote-control/#cli-troubleshooting)、[CLI 更新记录](https://antigravity.google/docs/changelog?tab=cli)

## Remote Agents 的条件

Remote Agents 面向使用个人 Google 账号的 Google AI Pro、Ultra 订阅者，逐步开放；文档明确排除免费、Google AI Plus 和企业账号。它使用远程项目附加的 GitHub 仓库、Google Drive 文件或上传文件，本机的目录和硬件不会自动出现在云端环境里。[Remote Agents 文档](https://antigravity.google/docs/remote-agents/)

CLI 的入口是 `agy --remote-agent`，官方要求 CLI 1.4.12 或更新版本。本机休眠或关闭浏览器后，远程任务仍可继续。对于依赖现有服务器数据、GPU 或未提交文件的工作，Remote Control 与现有环境更匹配。[CLI 远程会话说明](https://antigravity.google/docs/remote-agents/#start-a-remote-agent-session)

## 三个社区项目有什么差别

下面是项目作者在 README 中描述的能力；本轮没有安装或做功能验收。项目同名或近似，选择时应核对仓库所有者。

| 项目 | 接入方式与主要用途 | 需要考虑的条件 |
| --- | --- | --- |
| [sjadalarshd-gif/agy-web](https://github.com/sjadalarshd-gif/agy-web) | 自建 Web UI，通过 ACP（Agent Client Protocol，客户端与 Agent 之间的通信协议）驱动 `agy acp` 等进程；也提供 Codex、Claude Code、OpenCode 等预设及 Android 客户端 | 适合统一多种 Agent；部分 Agent 依赖额外 ACP 适配器。默认监听 `127.0.0.1:4097`，需维护独立服务与登录配置 |
| [keremuysal/antigravity-web](https://github.com/keremuysal/antigravity-web) | FastAPI 与 PWA，读取 Antigravity 本地会话文件，通过 `agy --output-format stream-json` 交互；提供桌面历史同步和检索 | 数据文件格式随上游变化；桌面历史续聊采用上下文桥接，服务端会话采用原生恢复。README 明示默认跳过工具权限确认 |
| [AFSlayer/antigravity-server](https://github.com/AFSlayer/antigravity-server) | 使用 Antigravity 的 language server 和 Web 界面，加代理与手机交互补丁，经自己的域名、局域网或 VPN 访问 | 当前 README 推荐独立 Linux 服务；明确说明桌面伴随模式从 Antigravity 2.34.0 起失效，旧教程需核对适用版本 |

由接入机制判断：第一种适合做多 Agent 工作台；第二种侧重 Antigravity 历史聚合；第三种侧重原界面的自托管访问和手机适配。它们都增加了需要自行维护的组件。官方远控已能覆盖从浏览器访问自有主机的基本用途，初次尝试可以先从官方方式验证需求。

## 本机检查结果与待验证项

2026-12-03，在当前 LifeKernel 执行环境运行：

| 检查 | 结果 |
| --- | --- |
| `agy --version` | `1.5.21`；这是本机安装版本，未将它认定为全网最新版本 |
| `agy --help` | 列出 `--remote-control`、`--remote-agent`、`acp` 和 `remote-control` 子命令；未列出独立 `agy web` 子命令 |
| `agy help remote-control` | 列出 `start`、`status`、`stop` |
| `agy remote-control start --help` | 确认 `--name` 和 `--session` 参数；后者用于随登录会话运行、退出登录后停止 |
| `agy remote-control status` | 当前执行环境返回 `Failed to connect to bus: No medium found`，实例名尚未分配；无法由此确认主机用户服务的实际运行状态 |

还需验证的是：实际 Google 账号是否开放远控、主机到官方服务的网络是否可用，以及浏览器能否连入会话。最小验证可在普通用户终端打开 `agy --remote-control`，使用输出链接在同账号浏览器中测试一次消息和批准操作；成功后再决定是否需要后台常驻。当前资料中没有针对用户网络环境的延迟、稳定性或手机体验实测。
