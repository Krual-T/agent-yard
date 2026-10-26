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

## 保留边界

- 窗口留在网页内，不模拟原生跨 App 置顶、系统鼠标穿透或屏幕边缘弹跳。
- 保留官方 quick-chat 能力与功能开关。配置没有开启时，不通过修改官方包或伪造能力强行显示。
- 本任务不管理 Codex App 或共享 daemon 生命周期，也不修改正式 8765 实例。
- iframe 是独立官方入口，会增加一个 renderer 上下文及一条 daemon 连接；关闭或失败后回收。

验收结果及固定资源摘要在交付时补充。
