# Agent Yard 测试约定

通用测试设计、内部禁 Mock 铁律与开发/测试并发读写分离协议遵循 `write-tests` Skill；本文件只记录本仓库专属事实。

1. **测试目录与层级映射**：`test/unit/*.test.ts` 覆盖纯函数、协议适配和不依赖宿主装配的边界；`test/integration/*.test.ts` 穿透 host-server 工厂、SQLite、Codex/ACP 进程边界与真实 HTTP 适配。
2. **框架、运行命令与资源约束**：运行时使用 Node 内置 `node:test`，定向命令为 `node --test --test-reporter=dot <测试文件>`；全量命令为 `npm test`，其 `pretest` 会执行 `npm run build:host`，并发开发/测试时不要用全量命令抢占 host 构建锁；类型门禁为 `npm run typecheck`。
3. **已有共享测试设施与工厂**：Codex RPC 使用 `test/helpers/fake-codex.ts` 的 `createFakeCodex`、`fixtureTurn` 和 `agentItem`；原生 host 组装使用 `test/helpers/native-fixture.ts`；飞书 HTTP 适配沿用 `test/integration/feishu.test.ts` 的临时目录、`createFeishu` 和 `fetch` 进程外夹具；定时任务测试复用 `createAutomations` 的真实 SQLite 文件。
4. **允许与禁止的替身边界**：必须穿透 `createAutomations`、`createFeishuCalendarTriggers`、`createFeishu` 及其 SQLite/持久化；仅允许在 Feishu HTTP、Codex/ACP 外部进程、时钟和随机外部输入边界提供可控夹具；禁止替换 Yard 内部 Repository、Service、RPC 路由或决策函数。
5. **本仓高危坑点与环境红线**：不得读取 Codex Desktop 私有安装、私有 socket、用户凭据或共享 `agent-yard.service`；测试使用 `/tmp` 临时目录并在 teardown 关闭服务、连接和数据库；不得运行会与开发 Codex 抢锁的 `npm run build:host`，不得修改生产代码或既有正式测试。
6. **本仓自带测试技能与治理脚本**：通用规范见 `/home/Shaokun.Tang/Projects/Krual-Skills/skills/write-tests/SKILL.md` 及其 `references/checklists.md`；本仓无额外测试技能或治理脚本。
