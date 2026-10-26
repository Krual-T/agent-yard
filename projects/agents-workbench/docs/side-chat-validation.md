# 右侧聊天接通与验收

2026-10-26，在 `Shaokun.Tang-ThinkPad` 的独立工作树完成。分支为
`user/tangshaokun/agents-side-chat`，基线为
`3b5e30820c154b1d54beceb273e85ac3efab164e`。工作树：
`/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/side-chat`。

## 复现与根因

打开一段本地对话，在右上角“聊天操作”菜单选择“新建侧边聊天”
（快捷键 Ctrl+Alt+S）。基线显示“打开侧边聊天失败”：原版入口确实发送
`thread/fork`，但 Web 宿主方法白名单拒绝该请求；只接通 fork 后，原版用于
标明侧聊上下文边界的 `thread/inject_items` 仍被拒绝。

原版 `26.1013.40934` 的本地侧聊默认是临时 fork，关闭标签会丢弃缓存，
其 durable route 只覆盖原版云端侧聊。仅放行两个方法能创建和发送，仍不能
满足关闭重开与刷新恢复。原版 Activity 隐藏侧聊时，时间线清理读到了隐藏布局
的滚动值；实测切换回来后侧区变成 0px，等待四秒也没有恢复。

工具栏复用主会话配置新建侧聊时，不能同步读取原版 manager 的 RPC 结果；
配置尚未取得会使发送被 daemon 拒绝为 `missing field mode`。当前入口沿用
原版创建器的 `O8n`（collaboration mode）和 `t8n`（cwd）atom，并为省略的
`mode` 补上 `default`。

## 原版边界与改动

原版菜单调用 `mbl → Uyl → fork manager → thread/fork → thread/inject_items`。
本地 `local-side-chat` 位于同一 React 树，使用独立的 `clientThreadId`、
conversation scope、编辑器和时间线。`browser-sidebar-owner-sync` 用于原生
浏览器的窗口归属与路由同步；原包主进程只接受 primary WebContents 的这类消息。
本次可达故障没有指向 shared-object repository，因此保留现有 shared atom 宿主行为。

- 宿主接通 fork 和边界注入；只把带原版侧聊指令、`excludeTurns:true` 和
  `ephemeral:true` 的 fork 改为持久保存。普通 fork 参数继续按原样传递。
  本地 fork 同 thread/start 使用当前服务的工具 socket 配置。
- 通过原版 React dispatcher 装饰原版侧聊 tab，复用输入、流式消息、停止和
  等待输入 UI。增加历史搜索、分页及选择入口；恢复历史时先由原版 manager
  resume，再绑定原来的 client alias 和打开右侧 tab，主路由保持原位。
- 为本地侧聊补充 durable descriptor，并取消临时侧聊的关闭丢弃回调。
  alias 和标题按主会话、host、侧会话保存；主侧草稿继续使用原版编辑器状态。
- 阅读位置按主会话及侧会话分别保存最后可见的滚动值，在布局可恢复时写回；
  用户滚轮、触摸、指针或键盘操作立即接管滚动。空侧聊说明改为实际的自动保存行为。

实现集中在 `src/native/side-chat.ts`、`side-chat-reading.ts` 和
`side-chat-fork.ts`。共享入口仅增加 import、注册和必要协议衔接。

## 实际验证

数据目录 `/tmp/aw-sc`，测试 workspace 在该目录内，端口 `8773`。使用单独的
Chromium context，仅操作本次创建的测试对话；真实消息由已有 daemon 执行。
浏览器、测试服务的创建至关闭都在 `/tmp/agents-workbench-heavy.lock` 内。

主对话 `01a17821-7a99-74c1-b0de-693a8d628a63`，主要侧聊
`01a17846-7c99-7cd3-9f6b-8549976f2e73`。

| 操作 | 观测结果 |
| --- | --- |
| 原版菜单新建、两边真实发送 | 独立编辑器可输入，主侧均收到真实流式回复 |
| 主侧同时输出各 100 行 | 两个停止按钮同时可见；WebSocket 各有一次 turn/start，daemon 各有一个对应标记的用户回合 |
| 两边保留不同草稿、切换侧聊 | 主草稿和各侧聊草稿互相独立 |
| 关闭侧聊、从历史选择重开 | 会话、草稿保留；历史项显示侧聊标签标题 |
| 刷新 | 两个侧聊标签、主侧草稿恢复，主 URL 保持原会话 |
| 主区 1231px、侧区 1233px，切换后返回 | 位置分别恢复为 1231px、1233px |
| 同样位置刷新、关闭后历史重开 | 位置分别恢复为 1231px、1233px；观测间隔至少 1.5 秒 |
| 侧聊 `/plan` 后请求 Tea/Coffee 选择 | 真实 requestUserInput 只关联侧聊；点击 Tea 后提交一次响应，收到 `Tea it is.`；主草稿保留 |
| 主侧分别执行 sleep18、sleep30，停止侧聊 | turn/interrupt 仅指向侧聊；daemon 主回合 completed、侧回合 interrupted |
| 新建空侧聊 | 显示“侧边聊天会自动保存，可在历史对话中重新打开。” |
| 工具栏新建后真实发送 | 完整 default 模式；收到 `SC_FINAL_OK`，一次 turn/start，主草稿保留 |
| 侧聊运行时关闭、从历史重开 | 关闭后 daemon 为 active，重开仍显示停止按钮；历史标题随首条侧聊消息更新 |
| 运行中发起刷新，等待回复后回读 | 收到 `SC_CLOSE_OK`；两个最终测试回合均 completed、各提交一次，关闭未发送 interrupt |

最终浏览器 `pageerror=[]`。切回原侧聊后，主侧草稿及 1231px/1233px 位置仍保留，
主区没有出现最终侧聊消息。真实回合及请求计数排除本机已有
标题 hook 的额外提示，只统计本次 `SC_` 标记；没有修改 hook 或正式用户对话。

自动门禁采用项目入口：

```bash
flock /tmp/agents-workbench-heavy.lock npm run build
flock /tmp/agents-workbench-heavy.lock npm run typecheck
flock /tmp/agents-workbench-heavy.lock npm test
```

功能提交通过 build、typecheck 及全部 71 项测试；同步 main 的图标动效改动后，
重新通过 build、typecheck 及全部 72 项测试。合并冲突仅为同一位置新增的两个
import，保留双方功能。
`test/native-host.test.ts` 验证真实 WebSocket 到假 daemon 的 fork/边界注入，
以及普通 fork 参数和零自动发送；`test/side-chat.test.ts` 验证恢复顺序、
alias、现有标签激活、主路由保留、descriptor 版本检查及原版云路由回退。

## 复验步骤

1. 在独立工作树准备依赖并运行上述门禁。使用短的隔离 `AGENTS_DATA_DIR`
   和空闲端口，在持锁 runner 内启动本项目服务及测试浏览器，退出时关闭两者。
2. 新建一段测试主对话，打开“聊天操作 → 新建侧边聊天”。分别发送不同标记，
   观察两边流式更新；同时发送较长回复，核对每个 threadId 各提交一次。
3. 分别填写不同草稿、滚动到不同位置；新建另一个侧聊并切回。关闭原侧聊，
   用“打开历史对话”选择它；刷新页面。每步核对草稿、阅读位置及主 URL。
4. 在隔离侧聊输入 `/plan`，要求用 request_user_input 提问并等待答案；操作
   选项，核对一次响应及主区草稿。在两边运行非修改性的等待命令，只停止侧区，
   回读 daemon 的两个回合状态。

## 证据与限制

安装包为 `/usr/lib/chatgpt/resources/app.asar`。定点阅读的原包位置：
`webview/assets/app-initial-a68277f60b93.js` 中 `Uyl`（字符偏移 11447621）、
`Syl`（11442004）和 `mbl`（11458160）；主进程
`.vite/build/main-CLu1A25j.js` 的 owner-sync 分支（约 2135812）。
REA 只完整解析了 side-chat-composer、local-conversation-side-chat、
browser-address-shortcut 三个小模块，并保留了少量有来源偏移的原包片段；
跨模块图不完整，不据此声称全应用分析完成。证据记录：
`ev_2dda071e41f7264ccb3a7e63508980203871c3885b99c8f073490c208f8a446a`，
摘要 `ev_fdf42d6d2200d4b46a673bb16c5916c9036eceb757552d39daba48b28354d5b4`。

原始截图、请求日志和 REA JSON 在验收期间保存在 `/tmp/aw-sc`，浏览器 storageState
含本机历史元数据，仅用于隔离验收；这些临时数据随合入后的任务清理回收，
不属于仓库交付文件。`behavior-v1.json` 和 `turn-states.json` 记录并行、
等待输入及中断；`behavior-v2.json` 和 `reading-refresh-v2.png` 记录位置恢复。
`behavior-final.json` 和 `final.png` 记录最终发送、运行中关闭重开和刷新后的回读；
该轮侧聊 ID 为 `01a17877-dc8f-7fb1-b8e6-e476ba975472`。

适配依赖固定 renderer 的导出接口，升级安装包后需重新核验。新 fork 的原版
renderer 内部仍将其标为临时侧聊，daemon 保存为持久会话；本次对所需关闭、
恢复和输入行为逐项验收。SSH 只有项目既有协议 fixture 覆盖，没有执行真实 SSH
双聊浏览器验收。根据用户后续要求，本任务合入 main 并回收工作树；
正式 `8765` 更新和共享文档仍由协调对话处理。
