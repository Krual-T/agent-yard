<div align="center">

<img src="public/brand/icon.svg" alt="Agent Yard" width="68" height="68" />

# Agent Yard

**面向 Codex 与 Antigravity (ACP) 的自托管浏览器工作台与多 Agent 控制平面：本机与 SSH 常驻后端、跨宿主子代理血缘追踪、站内文件编辑与后台自动化。**

[English](README.md) · [简体中文](README.zh-CN.md) · [工作区详细参考](docs/workspace-reference.md) · [安全边界](SECURITY.md)

<p>
  <img alt="Node.js >=24.5" src="https://img.shields.io/badge/Node.js-%3E%3D24.5-111827?style=flat-square&logo=nodedotjs&logoColor=85B5FF">
  <img alt="Harnesses" src="https://img.shields.io/badge/Harnesses-Codex%20%2B%20ACP%20(Antigravity)-193B65?style=flat-square">
  <img alt="MCP" src="https://img.shields.io/badge/Control%20Plane-yard--mcp%20%2B%20OAuth%20HTTP-111827?style=flat-square">
  <a href="LICENSE"><img alt="MIT License" src="https://img.shields.io/badge/License-MIT-111827?style=flat-square"></a>
</p>

<br />

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/hero-dark.png" />
  <source media="(prefers-color-scheme: light)" srcset="docs/assets/hero-light.png" />
  <img src="docs/assets/hero-light.png" alt="Agent Yard 浏览器工作台界面预览：SSH 主机、多轮对话、产出物与侧边对话" width="100%" />
</picture>

</div>

---

## 为什么做 Agent Yard？

大多数编码 Agent 网页端只是薄外壳——关掉标签页任务就断、只绑定单一后端。**Agent Yard 是独立常驻的客户端与能力宿主**：即便关闭全部浏览器标签、甚至不安装桌面版 Codex App，你的共享后端 daemon、SSH 会话、定时任务和 MCP 编排照常运转。

### 核心亮点

- **Codex + Antigravity (ACP) 双引擎统一工作台**：在同一套 React 界面里统一驱动本机/SSH 的 **Codex** 会话以及 **Antigravity (ACP)** / 多 ACP 宿主，共享右侧工作区面板、Diff、持久化侧边对话、steer/queue 排队与空闲会话回收。
- **跨宿主血缘追踪与 `yard-mcp` 编排控制面**：支持让一个 Agent 通过 MCP 拉起、等待、读取并向另一宿主上的 worker 线程发消息（如 Antigravity 主会话派生 Codex worker），侧栏直接以父子血缘胶囊分组展示。同时提供本地 stdio/HTTP（`npm run yard-mcp:config` 一键打印配置）与 **`yard-mcp-http`** OAuth 2.0 Streamable HTTP 网关（支持把多个外部 stdio MCP 合并挂载进同一远程端点）。
- **多端共享常驻后端**：通过同一个 `CODEX_HOME` 让 Yard、CLI 与桌面端/WSL 共享一个常驻 daemon（[docs/shared-backend.md](docs/shared-backend.md)）；自动发现 `~/.ssh/config` 主机、跨端同步未读与置顶状态（[docs/state-ownership.md](docs/state-ownership.md)），并原生支持并列接入多模型供应商（如 DeepSeek Flash / V4 Pro，见 [docs/model-providers.md](docs/model-providers.md)）。
- **站内文档编辑、知识图谱与实时开发预览**：
  - 站内渲染 `.docx`、`.xlsx`、`.pptx`、PDF、Markdown、Jupyter Notebook 与沙箱 HTML；支持在本机/SSH 上直接编辑 UTF-8 文本、`.xlsx` 与 `.pptx`（带版本冲突保护与 PDF 导出）。
  - 通过 **Files → 文档网络** 以 Obsidian 风格力导向图浏览项目文档关联，或直接在 Markdown 中内嵌交互式 HTML 图表。
  - 右栏直接渲染网页；配置 Tailscale Serve 后，本机会话里的 `localhost:<port>` 开发链接自动获得临时 HTTPS 转发预览（[docs/development-previews.md](docs/development-previews.md)），同时内置跨设备 SSH **端口转发管理**。
- **飞书日历触发自动化、Web Push 与用量诊断**：
  - 支持用定时表达式**或飞书日历事件**（含节假日与重复日程规则）触发 Codex 与 ACP 后台任务（[docs/scheduled-tasks.md](docs/scheduled-tasks.md)），关闭页面仍可通过浏览器 **Web Push** 收到完成/审批提醒（[docs/browser-notifications.md](docs/browser-notifications.md)）。
  - 内置双语 **用量与宿主诊断看板**、Hook 信任审核、独立插件与 Computer Use（[docs/standalone-plugins.md](docs/standalone-plugins.md)），以及 **飞书**（[docs/feishu.md](docs/feishu.md)）与 **Codeup**（[docs/codeup.md](docs/codeup.md)）协作集成。

---

## 快速启动

需要 **Node.js `>=24.5`**（Linux x64 验证）以及 **Codex CLI `0.169.1+`**（或 ACP 宿主）。

```bash
# 1. 安装并登录 Codex CLI（如使用 Codex）
npm install -g @openai/codex@0.169.1
codex login

# 2. 克隆、安装依赖并启动
git clone https://github.com/Krual-T/agent-yard.git
cd agent-yard
npm ci
npm start
```

打开 **[http://127.0.0.1:8765](http://127.0.0.1:8765)** 即可进入工作台。退出 Yard 网页服务会保留共享 Codex daemon 继续运行。

### 常用部署配置

复制 `.env.example` 为 `.env` 按需调整端口、数据目录或公网来源：

| 使用目标 | 命令 / 文档 |
| --- | --- |
| 将 `yard-mcp` 接入 Antigravity 或 Codex | 执行 `npm run yard-mcp:config` 直接打印 JSON / TOML 配置 |
| Yard、CLI 与 Windows/WSL 桌面端共用后端 | 统一 `CODEX_HOME` — 见 [docs/shared-backend.md](docs/shared-backend.md) |
| 从笔记本、平板或手机远程访问 | 在 Tailscale 或带认证 HTTPS 反代后设置精确 `AGENTS_PUBLIC_ORIGIN` — 见 [SECURITY.md](SECURITY.md) |
| 让桌面客户端共用 12 项原生对话工具 | `npm run tools:configure` 预览，加 `-- --apply` 应用 — 见 [docs/native-app-tools.md](docs/native-app-tools.md) |
| 自定义 CLI 路径、socket 或短数据目录 | `AGENTS_CODEX_BIN`、`AGENTS_CODEX_SOCKET`、`AGENTS_DATA_DIR`（Unix socket 路径须 ≤ 107 字节） |

> **安全边界**：服务默认仅监听回环地址，并以当前账号权限访问文件和执行命令，不提供多用户登录系统；跨设备访问请务必置于私有隧道或带认证的 HTTPS 反向代理之后。

---

## 文档导航

| 主题 | 文档 |
| --- | --- |
| 工作区与交互细节 | [工作区详细参考](docs/workspace-reference.md)（`/`/`$`/`@` 快捷输入、剪贴板粘贴、Office/PDF/文档网络规格、端口转发与自定义字体） |
| 多端共享与工具 | [共享后端接入](docs/shared-backend.md) · [状态归属与迁移](docs/state-ownership.md) · [原生对话工具](docs/native-app-tools.md) · [侧边对话](docs/sidechat-threads.md) |
| 插件与模型供应商 | [独立插件接入](docs/standalone-plugins.md) · [模型供应商](docs/model-providers.md) |
| 自动化与开发预览 | [定时任务](docs/scheduled-tasks.md) · [浏览器通知](docs/browser-notifications.md) · [开发预览与生命周期](docs/development-previews.md) |
| 办公协作集成 | [飞书接入](docs/feishu.md) · [Codeup 合并请求](docs/codeup.md) |
| 测试与能力覆盖 | [验证测试套件](docs/verification-suites.md) · [宿主接口覆盖表](docs/host-interface-coverage.md) · [CONTRIBUTING.md](CONTRIBUTING.md) |

---

## 仓库结构与本地开发

| 目录 | 职责 |
| --- | --- |
| `packages/protocol/` | 跨运行时协议与用量契约 |
| `packages/agent-core/` | Codex + ACP 统一轮次管线、侧栏血缘与投递逻辑 |
| `packages/web-ui/` | React 工作区、文档预览器、Web Workers 与诊断界面 |
| `packages/host-server/` | Node 宿主、HTTP/WebSocket RPC、`yard-mcp` / `yard-mcp-http` 与调度器 |
| `scripts/` 与 `test/` | 构建、发布与隔离单元/Playwright/CLI 验证套件 |

```bash
npm ci
npm run typecheck
npm test
```

可移植测试全部使用临时隔离后端，不触碰个人会话。专项 UI 与 CLI 验证脚本见 [docs/verification-suites.md](docs/verification-suites.md)。

---

## 体积、边界与许可证

- **检出体积**：普通 `git clone` 包含约 531 MiB 的固定界面与运行时资源（普通 Git 文件，无需 Git LFS），界面基准为 Codex App `26.1013.40934`，不受桌面端自动更新影响（详见 [THIRD_PARTY.md](THIRD_PARTY.md)）。
- **当前边界**：完整桌面端对齐（含 Git/worktree 界面）及真机 iOS Safari 验证仍在推进中，详参 [docs/host-interface-coverage.md](docs/host-interface-coverage.md)。
- **许可证**：本项目自研代码采用 [MIT 许可证](LICENSE)；`runtimes/app-tools/` 下的第三方运行时资源保留原版权与条款。本项目与 OpenAI 无隶属或背书关系。

---

*属于 **Krual Agent Stack**：**Agent Yard** · [Mneme](https://github.com/Krual-T/mneme) · [agent-rspill](https://github.com/Krual-T/agent-rspill) · [Krual-Skills](https://github.com/Krual-T/Krual-Skills)*
