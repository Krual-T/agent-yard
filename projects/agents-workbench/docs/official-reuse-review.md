# 官方复用与 TypeScript 审查

2026-10-27 整改已将自有运行模块迁为严格 TypeScript，终端切至 daemon process 接口，文件目录与元数据切至 daemon fs 接口，侧聊恢复官方临时 fork，Mini 接入完整官方页面，Chrome 接通原版右侧面板；图片缺失的 AppHost 暂存服务也已补齐。各项来源、验证、部署与剩余边界以[整改交付](official-repair-delivery.md)为准。

以下保留 2026-10-26 的原始审查，描述整改前代码，旧路径与行号仅用于复查当时发现。

## 原始审查范围

2026-10-26，审查本地 `main` 已合入的六项成果。六任务最后提交为 `612faf9b`，开始审查时仓库 `main=15f02f26`；两者之间没有工作台运行代码变化。另审阅外部主文档导航403修复，该修复 `a4bcf587` 经 `2e85ee42` 进入main并于23:29部署。

当时结论：原版 React 主界面得到复用，六项新增生产源码均为 TypeScript，宠物和侧聊扩展使用带类型的 React `createElement`，Chrome 预览使用 TSX。实现包含自行补充的宿主后端和产品行为，完整的 React + TypeScript 源码迁移尚未完成。按“优先复用官方能力”验收，终端、文件、宠物和侧聊存在以下问题。

## 审查发现

### P1：终端和部分文件操作重复实现了当前 daemon 已有的能力

`src/native/terminal.ts:110` 使用 `node-pty` 新建本机 shell 或 SSH PTY，并自行维护输入、输出、缩放和回收。`src/native/files.ts:94` 起使用 Node 文件 API及远端 `stat`、`find`、`head` 处理元数据、目录和读取。官方界面和宿主方法名称得到了复用，执行后端由本项目实现。

本次从正在运行的 daemon 可执行文件 `/proc/847336/exe` 导出实验性 TypeScript 协议，确认为 `codex-cli 0.163.0`，包括 `process/spawn`、`process/writeStdin`、`process/resizePty`、`process/kill` 与 `fs/readFile`、`fs/readDirectory`、`fs/getMetadata`。另用独立连接实测：PTY 输出、输入、32×96 缩放、终止和退出通知全部通过，三个文件接口也成功。测试只创建并关闭自己的短时进程，没有发起 Agent 回合或修改项目文件。

建议保留原版终端/文件 React 组件及薄的 TypeScript 接口映射，将已有官方操作交给相应 host 的 daemon。文件大小限制、浏览器上传/下载及官方接口未提供的字段继续按实际需要适配。上述实测覆盖本机0.163.0；已有 SSH 主机版本不同，迁移前逐台验证，不能据本机结果删除远端兼容路径。

协议生成命令：`/proc/847336/exe app-server generate-ts --experimental --out <隔离输出目录>`。官方接口说明见 [App Server 的进程和命令执行](https://learn.chatgpt.com/docs/app-server#process-execution)。

### P1：宠物采用自有页内浮层，尚未复用完整官方 Mini

`src/native/browser-pet.ts:43` 建立独立 React root，`Pet` 组件自行管理位置、悬停、挥手和控制栏；实际复用的是 `renderer.i9` 精灵组件、素材、菜单与设置契约。`pet-overlay.ts` 自行处理开关和持久化。

固定原包还包含导出 `AvatarOverlayNativePage` 的 `assets/avatar-overlay-native-page-d1ea5f6255c7.js`，其模块内存在任务活动栈、等待请求及 quick-chat 等界面。当前页内浮层没有使用这个页面，也没有接入这些行为。因此当前可验收范围为宠物显示与基本交互，完整官方 Mini 继续待办。

后续先梳理该页面的原生窗口、输入焦点和宿主服务依赖，在 Web 容器中复用可用的官方组件与状态逻辑，再按真实差距迁移 React + TypeScript。普通网页内的浮层边界继续保留。

### P2：侧聊增加了持久化和历史入口，改变官方默认语义

`src/native/side-chat-fork.ts:6` 将符合原版侧聊特征的 `ephemeral:true` 改为 `false`。`side-chat.ts:146` 接管 durable route，`side-chat.ts:240` 清除原版关闭回调，并增加历史工具栏和阅读位置恢复。

原包 `app-initial-a68277f60b93.js` 的 `Uyl` 侧聊创建器明确使用 `ephemeral:!0`；官方 App Server 将 ephemeral fork 定义为不出现在存储列表中的内存分支。持久化属于当前工作台扩展，应明确保存范围、历史列表表现及清理方式，不能标注为原版默认行为。输入、消息、流式状态和停止界面仍由原版 React 组件负责。

### P2：运行链仍含未纳入严格检查的自有 JavaScript

`src/native/server.ts:11` 至13行仍导入 `lib/codex.mjs`、`lib/app-tools.mjs`、`lib/host-tools.mjs`，其依赖包含 `lib/permissions.mjs`。`tsconfig.json` 设置 `allowJs:true`、`checkJs:false`。这四个模块是前批保留代码，本次六项没有新增 `.js/.mjs` 生产源码，但全项目尚未达到自有源码全部 TypeScript 的要求。

后续将这四个实际运行模块迁为带真实接口类型的 `.ts`，再收紧 JavaScript 编译入口。原包编译 JS 与 TypeScript 构建生成的浏览器 JS 分别作为固定依赖和构建产物管理；原安装包没有提供可直接替换的 TS/TSX 源码。

## 六项复用范围

| 项目 | 实际复用 | 自有实现与当前边界 |
| --- | --- | --- |
| 图标与动效 | 官方240px图标、运行状态组件和状态转换 | TS生成Web manifest并附加CSS动画；Logo呼吸为本人要求的新增效果，尊重系统和App减少动态设置 |
| 终端 | 官方React终端、RPC引擎及service契约 | 自有node-pty/SSH后端；应按上述P1收敛 |
| 文件 | 官方树、预览、选择器和编辑器入口 | 自有文件宿主与浏览器上传/下载；部分底层操作已有官方接口 |
| 侧聊 | 官方fork/注入、会话manager、编辑器、消息和停止UI | 持久化、历史工具栏、阅读位置为扩展，见上述P2 |
| 宠物 | 官方精灵组件、素材、设置和开关消息 | 页内浮层与基础交互；完整Mini尚未接入 |
| Chrome | 官方`chrome-devtools-mcp@1.12.0`控制已有Chrome | React+TS独立截图PoC；官方右侧浏览器面板尚未连接，个人Windows Chrome尚待授权实测 |

Chrome 的连接、导航、输入和截图调用官方 MCP；本项目的 JSON-RPC stdio 客户端属于传输适配。当前显示为按操作刷新的截图，连续画面与坐标/IME交互没有交付。已有Chrome会话的连接方式和授权步骤见 [Chrome官方配置](https://developer.chrome.com/docs/devtools/agents/get-started/configuration#connect-to-an-existing-browser-session)。

## 证据与审查边界

- 从安装包 `/usr/lib/chatgpt/resources/app.asar` 定点读取，与正式固定副本直接比较字节；`app-initial-a68277f60b93.js`、`terminal-panel-6a10b9d8aaa5.js`、`avatar-overlay-native-page-d1ea5f6255c7.js` 均一致。本次没有修改这些原包资源。
- 运行验证保存在本对话产物目录的 `official-api-review.ts` 与 `official-api-review.json`，报告 `passed:true`，时间为 `2026-10-26T15:25:52Z` 至 `15:25:53Z`。
- 已有宠物、终端和侧聊的REA证据及真实浏览器验收记录分别见各任务交付记录。静态模块检查不构成完整原生窗口行为验收。
- 本次审查没有改写终端、文件、宠物或侧聊架构；上述问题作为后续修正依据。当前91项自动检查和既有真实场景结果用于确认已交付行为，官方复用结论以上述代码及协议证据为准。
- 外部导航403修复仅放行GET主文档导航到页面路由，API、脚本、iframe和WebSocket继续执行来源限制；已增加对应回归。
