# 官方临时侧聊恢复与验收

2026-10-27，DT-Home（`Shaokun.Tang-ThinkPad`），分支
`user/tangshaokun/agents-official-sidechat`，基线 `8279c93c`。
工作树：`/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/official-sidechat`。
本任务只交付本地提交，由协调对话统一审查、合入和部署。

侧聊实现提交为 `810b6569`。随后将 `main` 的 `5b640890` 普通 merge 到本分支，
合并提交为 `78459ea7`，纳入来源 `a36537a7` 的 TypeScript 迁移。合并无冲突，
沿用主线 `lib/*.ts`、`test/fake-codex.ts` 和严格 `allowJs:false`，无需额外
消费者类型修复。相对该 main 的代码差异仍限于下述侧聊实现和测试。

## 实现与官方依据

固定 renderer 为 `26.1013.40934`。以下结论来自对
`assets/app-initial-a68277f60b93.js` 的定点文本读取，没有全量解析主 bundle：

- `Uyl` 使用 `ephemeral:!0` 创建本地侧聊；fork 请求构造器在
  `sideConversation` 为真时发送 `excludeTurns:!0`。`excludeTurns` 省略 fork
  响应中的历史回合，不表示移除继承的参考上下文。
- `Iyl` 用 `thread/inject_items` 注入侧聊边界。创建、编辑器、消息、停止和
  主侧独立状态均由原版 React 组件及会话 manager 负责。
- `mbl` 为临时侧聊安装 `onBeforeClose` 和 `onClose`。有侧聊回合时显示
  `Zyl/qyl` 的关闭确认；`vbl → discardConversationFromCache → din`
  在需要时中断该侧聊，再发送 `thread/unsubscribe`，随后释放前端缓存。
- `Syl` 的原版 durable route 恢复原版云端侧聊；本地临时侧聊不注册持久
  descriptor。刷新不能恢复本地临时侧聊标签。

删除 `side-chat.ts`、`side-chat-fork.ts`、`side-chat-reading.ts`：取消
`ephemeral:false` 拦截、React 组件装饰、durable route 接管、关闭回调替换、
自有历史工具栏、自动保存文案和阅读位置覆盖。没有新增侧聊业务实现。

`server.ts` 仅删除 fork 参数改写的 import 和调用，保留 fork、上下文注入、
unsubscribe 白名单，以及本地 fork 所需的工具 socket 配置。
`browser-entry.ts` 仅删除安装自有侧聊装饰层的 import 和调用。

## 数据保护与行为边界

没有数据迁移或清理，不调用 thread/delete 或 thread/archive 清除旧侧聊。
已经持久化的侧聊仍是普通持久 thread，可通过官方历史列表及 `/local/<id>`
入口访问。旧版 `workbench-side-chat-bindings-v1`、
`workbench-chat-reading-v1` 和原版草稿/别名数据继续保留。

旧版自定义右侧历史入口与本地 durable 标签恢复停止提供。旧记录不会自动
变成临时侧聊；重新打开旧持久会话与新建官方临时侧聊是两种操作。
阅读位置和当前输入状态遵循原版组件，本任务不再承诺自定义的跨刷新、关闭
重开恢复。旧版验证中“自动保存”和“运行时关闭后继续”的结果属于此前
持久化扩展，不适用于本次恢复后的临时侧聊。

## 验证

依赖安装、构建、测试以及浏览器/验收服务的完整生命周期均持有
`/tmp/agents-workbench-heavy.lock`。依赖和构建输出位于本工作树；固定
renderer 通过只读用途的 symlink 使用主仓库副本。配置快照只读复制到短临时
dataDir。浏览器使用已有隔离 Chromium，不修改个人浏览器配置。

实现提交通过 `npm run typecheck`、`npm run build`、`npm test`（90 项）。
合入 TypeScript 主线后，重新运行三个门禁均通过；`npm test` 为 102/102，
失败、取消和跳过均为 0。该轮门禁结束后立即释放 heavy 锁。
`test/native-host.test.ts` 经真实 WebSocket 对假 daemon 检查：

- 官方侧聊的 `ephemeral:true`、`excludeTurns:true`、developer instructions
  和边界注入保持原样，保留本地工具配置。
- 普通 ephemeral fork、不指定 ephemeral 的 fork 和明确持久 fork 均保持原参数。
- unsubscribe 指向侧聊；宿主不额外发送 turn/start、delete 或 archive。

删除的 `test/side-chat.test.ts` 专门验证已移除的自定义 durable route。
临时生命周期以真实浏览器和 daemon 行为验收，不能沿用“关闭不回收、刷新
恢复右侧标签”的旧扩展断言。

## 真实浏览器与 daemon 结果

以下 UI 结果对应实现提交 `810b6569`。后续普通 merge 保留了这些侧聊改动，
通过上述严格类型、测试和构建检查；合并后没有重复启动浏览器或验收服务。

私有 dataDir `/tmp/aw-oe-0ZN7TP`，隔离服务端口 `43423`，浏览器为
`/home/Shaokun.Tang/.cache/ms-playwright/chromium-1228/chrome-linux64/chrome`。
只操作专门创建的测试记录，没有修改正式用户会话。

| 场景 | 实际结果 |
| --- | --- |
| 官方入口新建 | fork 保持 `ephemeral:true`、`excludeTurns:true`；边界注入成功，持久列表中没有该侧聊 |
| 侧聊发送 | 真实收到 `SC_SIDE_READY`；一次 turn/start，主草稿原值不变 |
| 独立输入 | 主侧分别保留 `SC_MAIN_UNSENT_DRAFT` 与 `SC_SIDE_UNSENT_DRAFT` |
| 主侧并行 | 主执行 sleep45，侧执行 sleep90，同时显示两个原版 Stop 控件 |
| 只停止侧聊 | 唯一 turn/interrupt 指向侧线程；侧回合 interrupted，主继续并返回 `SC_MAIN_DONE` |
| 关闭确认与取消 | 原版警告“无法恢复”；取消保留侧聊，确认移除标签、保留主路由并发送 unsubscribe |
| 运行中关闭 | 确认后按顺序发送该侧聊的 turn/interrupt、thread/unsubscribe；主草稿和主路由保留 |
| 运行中刷新 | 临时标签不恢复，主草稿和主路由恢复；没有发送 turn/interrupt，刷新后侧线程仍为 active、path 为 null |
| 旧记录与草稿 | 主聊切换、刷新后，从原版历史列表重新打开旧持久记录，草稿原文恢复；旧绑定、阅读位置与原版 alias 数据原值不变 |

关闭返回 `unsubscribed` 后，实测等待 120 秒，该临时线程仍在共享 daemon
的 loaded 列表中，状态为 idle、path 为 null，未进入持久 thread/list。
因此关闭会释放侧聊界面并退订，不能承诺 daemon 立即释放线程内存。
刷新也不能当成停止按钮使用：网页已经失去临时标签，daemon 中的工作仍可能
继续。本任务保留这些官方行为，没有新增清理、后台回收或刷新恢复逻辑。

主要测试记录：

- 主聊 `01a178f4-b216-7ea3-bc49-ac89142f7b9e`。
- 旧持久样本 `01a178f5-69b2-71e1-8591-50c5369f2a72`。
- 主要临时侧聊 `01a178f9-b82f-7fa0-94b1-adc00deedff4`。
- 运行中关闭样本 `01a17901-c99f-71c0-a47a-b20e6ba479b3`。
- 刷新样本 `01a17902-fe8d-7220-a26d-b5c5281d0585`。

原始验证记录的 `errors=[]`。冷启动期间出现过既有宿主配置查询超时；待原版
Send 可用后提交，一次请求收到真实回复，没有改写侧聊代码绕过初始化。
自动化中“unsubscribe 后应立即卸载”的等待失败保留为上述生命周期边界。

旧草稿补验使用 `/tmp/aw-ol-mMGdDI`，没有发送 fork、turn/start、delete 或
archive。实际草稿键为 `composer-prompt-drafts-v2`；初始夹具误用 ChatGPT
草稿命名空间，改为检查原版实际存储后，导航、刷新和原版历史回读均通过。
此检查的 `passed:true`、`errors:[]`、`cleanedUp:true` 见 `legacy-verified.json`。

本轮真实 UI 验收覆盖本地 daemon。SSH、云端侧聊及 requestUserInput 没有重新
进行实机验收；这些流程继续由未改写的原版组件负责。

证据位于主仓库已忽略的
`projects/agents-workbench/.local/official-sidechat-validation-20261027/`，不依赖
本任务工作树继续存在。包含 `verified.json` 中的断言、执行命令、协议请求和
事件摘要、`legacy-verified.json`、两份 TypeScript 验收脚本和 `01` 至 `06`
截图。归档脚本记录 TypeScript 主线合入前的验收环境，相对 import 以项目
`.local/` 为运行位置；以后重跑时需将旧 `.mjs` 引用改为主线 `.ts` 模块。
浏览器、隔离宿主、工具 socket 与本任务
daemon 连接均已关闭；交互 runner 退出后释放 heavy 锁。正式 8765、App 和
共享 daemon 生命周期未作变动。
另按测试专属 `CODEX_APP_TOOLS_PIPE_PATH` 核对并终止了三个残留的官方 MCP
adapter 子进程，没有操作其他连接或 daemon；`cleanup.json` 记录清理结果。
