# 官方 Mini 的 Web 宿主适配

适用于固定 renderer `26.1013.40934`。自有代码为 TypeScript，安装包编译资源保持原样。

## 实现边界

`browser-pet.ts` 只维护页内窗口的开启、关闭、位置、点击区域和故障提示。它通过 iframe 打开官方 `/avatar-overlay?initialRoute=%2Favatar-overlay` 路由。`browser-entry.ts` 在此路由执行原有 `Ag()`、`jg()` 启动流程；`isMiniWindow` 阻止递归挂载另一个 Mini。

该路由由官方 `app-initial-a68277f60b93.js` 懒加载 `avatar-overlay-native-page-d1ea5f6255c7.js` 的 `AvatarOverlayNativePage`，并加载官方 CSS。独立入口建立自己的官方 Provider、会话 manager、设置查询和 daemon 连接。活动栈、活动排序、等待请求、回复与 quick-chat 的功能开关、草稿及提交逻辑都属于官方页面。Web 宿主没有读取 DOM 来重建任务状态，也没有自行实现聊天或审批动作。

原来的 `renderer.i9` 精灵包装、悬停跳跃、点击挥手和自制工具栏已删除。官方精灵现在由官方完整页面渲染。

## 宿主契约

| 入口 | Web 适配 |
| --- | --- |
| `avatar-overlay-open/close/hide` | `pet-overlay.ts` 保留已有开关持久化和广播 |
| `avatar-overlay-element-size-changed` | 把官方测量值转换为 iframe 内的布局，再回传 `avatar-overlay-layout-changed` |
| `avatarOverlay.setPointerRegions` | 将官方命中区域变成 iframe 的 CSS clip path；空白区域允许点击落到主网页 |
| `avatar-overlay-keyboard-interaction-changed` | 回传焦点就绪；需要时恢复主窗口焦点 |
| `avatarOverlay.completeQuickChatFocus` | 校验当前布局版本，完成官方焦点握手 |
| `open-in-main-window` / `show-settings` | 向父窗口转发官方导航动作 |
| `avatar-overlay-drag-*` | 在浏览器视口内移动窗口，复用已有位置持久化 |
| `settings.readAll/read/write/subscribe` | 复用现有设置端点；Mini 订阅四项宠物设置变更，无需重载页面 |

父窗口只接受当前 iframe 的 `contentWindow` 且 `origin === location.origin` 的 Mini 消息。iframe 首次有效命中区域返回前不可点击。异常和超时会移除 iframe，显示重试与关闭入口；移除时关闭该 iframe 自己的 WebSocket。清理不作用于主窗口，`pagehide.persisted` 不触发销毁。

Web 宿主不声明空的 `showContextMenu` 能力，原版共享菜单 helper 因而使用自带的 React 菜单。Mini 内只隔离菜单的 `pointerdown` 冒泡，防止 React portal 的按下事件进入宠物拖动容器；点击选择、设置、隐藏及 `avatar-overlay-close` 回调仍由官方菜单处理。

## 运行验证

构建后在整个浏览器进程生命周期持有共享重型锁：

```bash
flock /tmp/agents-workbench-heavy.lock \
  env AGENTS_TEST_CHROMIUM=/home/Shaokun.Tang/.cache/ms-playwright/chromium-1228/chrome-linux64/chrome \
      AGENTS_MINI_SNAPSHOT=/home/Shaokun.Tang/Projects/LifeKernel/projects/agents-workbench/.local/configuration-snapshot \
      AGENTS_PET_EVIDENCE=<独立证据目录> \
  node --use-env-proxy scripts/verify-pet.ts
```

脚本复制只读配置快照到临时 dataDir，使用随机端口与协议 fixture，通过已有官方 `avatar-overlay-open` 消息开启 Mini。结束后退出浏览器、服务和 fixture，清理临时目录。等待请求及动作验证不向真实 daemon 提交 Agent 回合或审批。

fixture 的 `getAuthStatus` 使用匿名身份；`experimentalFeature/list` 返回协议规定的 `data`、`nextCursor`。配置快照只匹配匿名 targeting profile，伪造 ChatGPT 账号或 plan 会使该快照不再适用。验收没有修改官方菜单 gate、Statsig 结果或安装包资源。

真实共享 daemon 的单独只读验收已从官方个人菜单开启 Mini，看到多个真实活动任务及官方活动卡堆叠，页面错误为零。该次未发起 Agent 回合、命令或审批。截图和 Mini DOM 已归档至主仓库忽略目录 `projects/agents-workbench/.local/evidence/official-mini-20261027/` 的 `real-daemon-active.png`、`real-daemon-mini.html`，不会随本工作树回收而丢失。

`--lifecycle-only` 只复验独立宿主页、官方右键菜单关闭、窄视口和关闭后刷新。独立 `/mini-host-probe.html` 由私有服务实际返回，只加载 `native-host.js`；合成 persisted 事件后关闭探针自己的 socket，再等待重连。首次握手与重连均返回 101，Origin 为同源私有地址，Chromium 未发送 `Sec-Fetch-Site`。这项覆盖宿主代码的 persisted 分支，没有声称真实导航进入 BFCache，也没有向官方 React Provider 合成生命周期事件。

主窗口个人菜单的独立验收入口为 `scripts/verify-mini-menu.ts`，须显式设置 `AGENTS_MINI_SOCKET`、`AGENTS_MINI_SNAPSHOT`、`AGENTS_TEST_CHROMIUM`，并在同一重型锁下运行。该脚本只修改临时 dataDir 的 Mini 开关，不提交真实 Agent 回合或审批。

## 保留边界

- 窗口留在网页内，不模拟原生跨 App 置顶、系统鼠标穿透或屏幕边缘弹跳。
- 保留官方 quick-chat 能力与功能开关。配置没有开启时，不通过修改官方包或伪造能力强行显示。
- 本任务不管理 Codex App 或共享 daemon 生命周期，也不修改正式 8765 实例。
- iframe 是独立官方入口，会增加一个 renderer 上下文及一条 daemon 连接；关闭或失败后回收。

## 本地交付检查

实现提交为 `c78b7063`，菜单修复提交为 `a595cbba`；普通合并最新 main `bedc2048` 的提交为 `d3c04d16`。合并保留了严格 `allowJs:false`、`fake-codex.ts`、官方临时侧聊、Chrome 的 `installChromeWebviews`/`BrowserChrome`/`browserHost`、文件 worker 的发送/订阅/取消/断连映射和剪贴板 `fileAttachments`。`server.ts` 与 main 完全一致，保留文件连接以及 terminal.dispose 后关闭 daemon 连接的顺序。

共享文件的 Mini 差异限于 `browser-entry.ts` 的入口判断、`browser-host.ts` 的 Mini 服务与生命周期处理和删除空菜单 stub，以及 `renderer-assets.ts` 的两个固定资源路径。没有带回自定义侧聊或修改 Chrome、终端、文件业务。

2026-10-27 在此工作树完成 `npm run typecheck`、`npm test`（104/104）、`npm run build`。浏览器已通过官方页面加载、首次区域返回前的实际编辑器点击、活动卡、设置热更新、父窗口及兄弟 iframe 来源校验、等待审批拒绝回包、官方通知导航、刷新恢复和错误后的连接回收与重试。错误回归还覆盖了报错后晚到的 ready 消息。

同步 `bedc2048` 后再次通过严格 `npm run typecheck`、3 项 Mini/pet 相关测试和 `npm run build`；随后通过独立宿主页 persisted 分支、官方右键隐藏及真实 daemon 的主窗口个人菜单开启/隐藏。两种关闭都验证了连接回收及刷新后保持关闭，浏览器页面错误为零。已通过的核心交互没有重复跑，组合全套由协调对话统一验收。

随后实际通过了官方右键“隐藏 Mini”：原版回调发送 `avatar-overlay-close`，窗口和第二条宿主连接回收，刷新后保持关闭。修复前的调用证据显示空 stub 收到了 `pet-settings`、`close-avatar`；移除 stub 后又发现菜单按下事件触发宠物指针捕获，抬起时发送了 `open-current-main-window`。这两个真实适配缺陷均保留了证据，最终修复没有修改官方菜单代码或功能开关。

树外证据目录：`/home/Shaokun.Tang/Projects/LifeKernel/projects/agents-workbench/.local/evidence/official-mini-20261027/`。最终记录为 `final-validation.log`、`lifecycle-report.json`、`host-probe.json`、`profile-menu-report.json`，菜单截图为 `close-menu.png`、`profile-menu-close.png`。`fixture-core-report.json` 保留前八项通过以及当时独立探针失败的原始记录；`host-probe-initial.json` 记录 synthetic route 被 Chromium 本地网络检查阻止。后续结果另存，没有改写失败历史。`context-menu-probe.json`、`menu-drag-before.json` 保存菜单缺陷的实际调用与事件。

quick-chat 保留官方代码与开关，本次没有实际触发输入或提交。原生跨 App 窗口行为不在 Web 宿主验收范围内。正式 8765、Codex App 和共享 daemon 的生命周期均未改动。
