<div align="center">

<img src="public/brand/icon.svg" alt="Agent Yard" width="68" height="68" />

# Agent Yard

**自托管的 Codex 浏览器工作台：在一套界面里接管本机与 SSH 会话、预览编辑文件、使用终端、内嵌网页与运行定时任务。**

[English](README.md) · [简体中文](README.zh-CN.md) · [工作区详细参考](docs/workspace-reference.md) · [安全边界](SECURITY.md)

<p>
  <img alt="Node.js >=24.5" src="https://img.shields.io/badge/Node.js-%3E%3D24.5-111827?style=flat-square&logo=nodedotjs&logoColor=85B5FF">
  <img alt="Codex CLI 0.169+" src="https://img.shields.io/badge/Codex%20CLI-0.169%2B-111827?style=flat-square">
  <img alt="React + TypeScript" src="https://img.shields.io/badge/Stack-TypeScript%20%2B%20React-193B65?style=flat-square">
  <a href="LICENSE"><img alt="MIT License" src="https://img.shields.io/badge/License-MIT-111827?style=flat-square"></a>
</p>

<br />

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/hero-dark.png" />
  <source media="(prefers-color-scheme: light)" srcset="docs/assets/hero-light.png" />
  <img src="docs/assets/hero-light.png" alt="Agent Yard 浏览器工作台界面预览：SSH 主机、Codex 多轮对话、产出物与侧边对话" width="100%" />
</picture>

</div>

---

## 独立运行的 Codex 客户端与能力宿主

**即使未安装或已关闭桌面版 Codex App，Agent Yard 也能独立完成构建、启动、本机与 SSH 对话、文件预览、插件管理、定时任务与已支持的 Computer Use。**

部署机只需准备好 **Node.js (`>=24.5`)**、**Codex CLI** 和模型提供方登录态即可启动。普通 `git clone` 即包含构建与启动所需全部源码和固定界面资源（无需 Git LFS；检出约占 531 MiB，界面基准为 Codex App `26.1013.40934`，详见 [THIRD_PARTY.md](THIRD_PARTY.md)）。

---

## 快速启动

### 1. 运行前提

- **Node.js `>=24.5`**（Linux x64 使用 `24.16.0` 验证）
- **Codex CLI `0.169.1+`**（持久侧边对话与原生父子归属需要此版本；核心本机/SSH 流程亦在 `0.163.0`–`0.164.0` 验证）

```bash
npm install -g @openai/codex@0.169.1
codex login
```

### 2. 克隆并启动

```bash
git clone https://github.com/Krual-T/agent-yard.git
cd agent-yard
npm ci
npm start
```

**成功信号**：`npm start` 构建自有宿主并启动或复用共享 Codex daemon，浏览器打开 **[http://127.0.0.1:8765](http://127.0.0.1:8765)** 即可进入工作台。退出 Yard 网页服务会保留共享 daemon 继续运行。

### 3. 常见部署配置

复制 `.env.example` 为 `.env` 即可按需调整端口、数据目录或连接目标：

| 使用场景 | 配置方式与文档 |
| --- | --- |
| Yard、CLI 与桌面 App 共用一个常驻后端（含 Windows/WSL） | 指定唯一 `CODEX_HOME` — 见 [docs/shared-backend.md](docs/shared-backend.md) |
| 从笔记本 / 平板 / 手机远程访问 | 在私有隧道或带认证 HTTPS 反向代理后设置精确 `AGENTS_PUBLIC_ORIGIN` — 见 [SECURITY.md](SECURITY.md) |
| 让桌面客户端共用 12 项原生对话工具 | 先执行 `npm run tools:configure` 预览，确认后追加 `-- --apply` — 见 [docs/native-app-tools.md](docs/native-app-tools.md) |
| 配置自定义模型供应商（如 DeepSeek Flash / V4 Pro） | 在 **Settings → General → 模型供应商** 管理 — 见 [docs/model-providers.md](docs/model-providers.md) |
| 自定义 CLI 路径、已有 socket 或私有数据目录 | 设置 `AGENTS_CODEX_BIN`、`AGENTS_CODEX_SOCKET`、`AGENTS_DATA_DIR`（Unix socket 全路径须 ≤ 107 字节） |

> **安全边界**：服务默认仅监听回环地址，并以当前账号权限访问文件和执行命令，不提供多用户登录系统；跨设备访问请务必通过 Tailscale 或带认证的 HTTPS 反向代理。

---

## 核心能力

- **本机与 SSH 多主机工作台**：自动从 `~/.ssh/config` 发现主机、置顶对话、跨项目标签切换、查看 Hook 执行统计，并在父对话右上角 Summary 中持久化管理 **侧边对话**（[docs/sidechat-threads.md](docs/sidechat-threads.md)）。
- **秒开侧栏与多端共享已读状态**：首批直出最近 50 条会话，按需懒加载轮次过程与 Work 展开，运行卡住两分钟提供续接草稿，已读/置顶/分组状态与后端同步（[docs/state-ownership.md](docs/state-ownership.md)）。
- **站内文档预览、直接编辑与文档网络**：直接渲染 `.docx`、`.xlsx`、`.pptx`、PDF、Markdown、交互式 HTML 可视化与源码；支持在标签页内编辑本机/SSH 文本与 `.xlsx`/`.pptx`（带版本冲突保护）；通过 **Files → 文档网络** 以 Obsidian 风格力导向图探索任意目录的知识关联。
- **右栏内嵌网页与 Tailscale 自动预览**：对话链接默认在右栏打开；配置 Tailscale Serve 后，本机会话里的 `localhost:<port>` 开发链接会自动建立临时 HTTPS 转发并内嵌渲染（[docs/development-previews.md](docs/development-previews.md)），同时内置跨设备 SSH **端口转发管理**。
- **独立定时任务与浏览器 Web Push**：关闭全部浏览器标签和 Codex App 后仍由 Yard 服务按计划运行任务（[docs/scheduled-tasks.md](docs/scheduled-tasks.md)），并通过 Web Push 向电脑/平板推送完成、失败或审批提醒（[docs/browser-notifications.md](docs/browser-notifications.md)）。
- **独立插件与办公协作集成**：云端插件目录默认关闭、支持独立运行 `node_repl`/文件/浏览器插件与 Linux/WSL Computer Use（[docs/standalone-plugins.md](docs/standalone-plugins.md)），并集成 **飞书** 日程/任务/文档（[docs/feishu.md](docs/feishu.md)）与 **Codeup** 合并请求评审（[docs/codeup.md](docs/codeup.md)）。

> **后续规划**：多 Agent 任务调度看板（需求澄清、工作分配与生产者—消费者任务队列）处于规划阶段。

---

## 文档导航

| 文档 | 内容 |
| --- | --- |
| [工作区详细参考](docs/workspace-reference.md) | 输入框快捷指令（`/`、`$`、`@`）、剪贴板粘贴文件、Office/PDF/Markdown/HTML 预览限制、文档网络图谱、端口转发与自定义字体说明 |
| [共享后端接入](docs/shared-backend.md) | Yard、CLI 与 Windows/WSL 桌面端共享同一常驻 `CODEX_HOME` daemon |
| [状态归属与迁移](docs/state-ownership.md) | 未读排序、侧栏预览条数、置顶与旧数据迁移规则 |
| [独立插件接入](docs/standalone-plugins.md) | 无桌面 App 运行 `node_repl`、文件/浏览器插件与 Computer Use |
| [原生对话工具](docs/native-app-tools.md) | 12 项常驻对话工具的注册、行为与迁移边界 |
| [开发预览与生命周期](docs/development-previews.md) | Tailscale 自动 HTTPS 预览与 `AGENTS_EMBEDDING_ORIGINS` |
| [定时任务](docs/scheduled-tasks.md) 与 [浏览器通知](docs/browser-notifications.md) | 后台调度、异常恢复与 Web Push 推送验证 |
| [模型供应商](docs/model-providers.md)、[飞书](docs/feishu.md)、[Codeup](docs/codeup.md) | 多供应商目录配置与外部协作接入 |
| [验证测试套件](docs/verification-suites.md) | 全量隔离 UI / CLI 自动化验收脚本说明（`npm run test:*`） |

---

## 仓库结构与本地开发

| 目录 | 职责 |
| --- | --- |
| `packages/protocol/` | 跨运行时协议契约 |
| `packages/agent-core/` | 轮次流转、侧栏状态与投递逻辑 |
| `packages/web-ui/` | React 工作区、浏览器 API 与 Web Workers |
| `packages/host-server/` | Node 宿主、HTTP/WebSocket、RPC 与工具运行时 |
| `scripts/` | 构建、发布与端测验收脚本 |
| `test/` | 单元测试、集成测试与模拟后端夹具 |

运行可移植测试（全部使用临时隔离后端，不触碰个人会话）：

```bash
npm ci
npm run typecheck
npm test
```

专项浏览器与隔离 CLI 验证脚本见 [docs/verification-suites.md](docs/verification-suites.md)，协作规范见 [CONTRIBUTING.md](CONTRIBUTING.md)。

---

## 已知边界与许可证

- 已接入能力与桌面宿主剩余差异见 [docs/host-interface-coverage.md](docs/host-interface-coverage.md)。
- 兼容性依赖上游桌面端接口与固定渲染器版本；完整桌面端对齐、Git/worktree 界面和通用自动化仍在推进中。
- 真机 iPhone 浏览器体验与 Windows Chrome 配对仍需专项设备验证；2 秒内首屏启动目标尚未完全达成。
- 本项目自研代码采用 [MIT 许可证](LICENSE)；`runtimes/app-tools/` 等第三方运行时资源保留原版权与许可条款，详见 [THIRD_PARTY.md](THIRD_PARTY.md)。本项目与 OpenAI 无隶属或背书关系。

---

## Krual Agent Stack 生态

| 项目 | 定位 |
| --- | --- |
| **Agent Yard** *(本仓库)* | 自托管 Codex 浏览器工作台（本机 + SSH、文件预览、定时任务） |
| [**OpenRelay**](https://github.com/Krual-T/OpenRelay) | 把本地 Codex 真实会话按目录接进飞书线程 |
| [**Mneme**](https://github.com/Krual-T/mneme) | 本地优先的纯 Markdown + Git 长期记忆系统（MCP） |
| [**agent-rspill**](https://github.com/Krual-T/agent-rspill) | Rust 输出精炼与落盘工具，节省 70%+ Agent 上下文 |
| [**Krual-Skills**](https://github.com/Krual-T/Krual-Skills) | 15 个可按需软链的 `SKILL.md` 工程/科研/写作技能库 |
