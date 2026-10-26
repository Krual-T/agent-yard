# 自有运行模块 TypeScript 迁移

本次将原有连接、App Tools、权限与改名命令纳入 TypeScript 严格检查。开发基线为 `8279c93c`，开发主机为 DT-Home（`Shaokun.Tang-ThinkPad`），分支为 `user/tangshaokun/agents-official-typescript`。正式服务的合入、部署和工作树回收由协调对话负责。

## 迁移清单

| 原文件 | 当前文件 | 类型边界 |
| --- | --- | --- |
| `lib/codex.mjs` | `lib/codex.ts` | Unix／SSH Duplex、事件、RPC 响应、在途请求、错误与写请求不确定性 |
| `lib/app-tools.mjs` | `lib/app-tools.ts` | 工具描述、调用来源及上下文、取消信号、分帧响应、socket 生命周期 |
| `lib/host-tools.mjs` | `lib/host-tools.ts` | 工具参数校验、已验证回调参数、当前会话改名、结构化结果 |
| `lib/permissions.mjs` | `lib/permissions.ts` | 审批策略、权限配置、管理员限制、服务端原生参数和公开视图 |
| `scripts/set-thread-title.mjs` | `scripts/set-thread-title.ts` | 命令参数、RPC 错误输出及连接清理；新增 `npm run thread:title -- ...` 入口 |
| `test/fake-codex.mjs` | `test/fake-codex.ts` | 隔离 daemon fixture、请求记录、可变对话与测试处理函数 |

`server.ts`、相关验收脚本和测试均已调整 import 与消费者类型。`tsconfig.json` 显式设置 `allowJs: false`，移除 `checkJs: false`，检查范围包含 `lib`、`src`、`scripts` 与 TypeScript 测试。依赖版本保持锁定，`package-lock.json` 无需变化。

## RPC 与安全边界

`lib/codex-protocol.ts` 保存宿主实际读取字段的类型投影，依据从现有 codex-cli 0.163.0 导出的 `InitializeResponse`、`v2/Config`、`v2/ConfigRequirements`、权限、Thread 和 Turn 等协议定义。它不复制完整协议目录，也不读取或解析官方主 bundle。

已登记方法根据方法名推导响应，例如 `request('thread/read', ...)` 返回带 `thread` 的响应。动态 renderer 转发返回 `unknown`。其他宿主可使用 `request<Response>(...)`、`requestWithCursor<Response>(...)`，或通过声明合并扩充 `RpcResponses`。显式泛型声明的是调用方的协议契约，连接层不会据此验证完整响应；实际读取未知字段的消费者需要缩窄类型。

连接通知继续使用 `message` 事件，参数为 `unknown`，携带单调递增的 `seq`。RPC 回复在分发时记录 `eventCursor`，保留回复与相邻通知的顺序。超时和断连按请求是否写入设置 `RpcError.uncertain`；连接层不自动重发写请求，也不管理共享 daemon 生命周期。

共用 WebSocket 连接显式设置 `perMessageDeflate: false`。2026-10-27，协调对话转述文件任务的 hhu 实测：0.147.0 经已找到的 binary proxy 连接时，默认压缩协商会卡住 `initialize`，仅关闭压缩即可成功。本次在 Unix 与 SSH Duplex 共用入口应用该设置；真实 hhu 进程验收由终端任务承担。

App Tools 继续执行来源、host、thread／turn／call 标识、namespace／工具白名单、参数字段及范围检查，保留 8 MiB 帧上限、128 个在途调用限制、取消与迟到结果隔离、0700 目录和 0600 socket 要求。权限目录保留管理员限制和自动审查约束，公开视图继续省略原生路径与敏感配置。

## 验证与交接

2026-10-27 在当前独立 worktree 验收：

| 检查 | 实际结果 |
| --- | --- |
| `npm run typecheck` | 通过，包含迁移后的 lib、运行脚本及共享 fixture |
| `npm test` | 103/103 通过，无跳过；含 12 个新增回归 |
| `npm run build` | 通过，复用固定 26.1013.40934 renderer，在本工作树生成宿主 bundle |
| 本机 0.163.0 daemon 只读冒烟 | 初始化、禁用压缩及 `thread/loaded/list` 响应验证通过；0 个写请求、0 个遗留在途请求，完成后关闭自己的连接 |
| 运行源码扫描 | `lib/src/scripts` 无 `.js/.mjs`；迁移模块无 `any`、`@ts-ignore`、`@ts-nocheck` 或对象类型断言 |

依赖通过离线 `npm ci --offline --no-audit --no-fund` 安装在本工作树，renderer 使用只读固定副本 symlink。依赖安装、构建和全量测试全过程持有 `/tmp/agents-workbench-heavy.lock`。本任务没有启动 Playwright 或改动正式 8765 服务。

首轮全量测试发现既有进程回收测试的竞态：读取 `/proc/<pid>/stat` 时进程退出，内核返回 `ESRCH`。该测试现在同时接受 `ENOENT` 与 `ESRCH`；终端业务实现未改动，随后完整测试通过。首轮失败日志与最终通过日志均保留。

独立于待回收 worktree 的证据目录：`/home/Shaokun.Tang/Projects/LifeKernel/projects/agents-workbench/.local/official-typescript-validation-20261027-01a178ed/`。保存 `typecheck.log`、`build.log`、`test.log`、`test-initial.log` 和 `codex-connection-smoke.json`。

新增回归覆盖 Unix 和普通 Duplex 的初始化与非压缩协商、通知和事件游标、审批回复、RPC 错误、读写超时、断连与清理、权限分页及限制、配置脱敏、工具白名单与参数过滤。已有真实官方 App Tools adapter 测试继续使用安装包适配器和私有测试 socket。

剩余自有 `.mjs` 为 `test/app-tools.test.mjs` 与 `test/host-tools.test.mjs`，均只由测试入口执行。它们保留为 JavaScript 黑盒测试，并通过 `npm test` 验证；生产和验收运行模块均为 TypeScript。官方 renderer 编译 JS、安装包 MCP adapter 和 `.local` 构建输出继续作为固定依赖或生成产物。

本次范围不包含终端、文件、宠物和侧聊业务逻辑，也不修复另一个诊断任务负责的改名工具动态注册问题。按协调要求，主 README、PARITY、总审查报告和 Wiki 保持原文；其中旧 `.mjs` 路径由协调合入后统一更新。
