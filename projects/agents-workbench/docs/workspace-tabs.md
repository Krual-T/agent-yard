# 顶部工作区标签栏与侧聊机制

2026-10-27，工作台默认进入官方完整工作区视图，顶部显示当前聊天及文件等内容标签。复用固定 `26.1013.40934` 的 React 标签栏、菜单、布局和命令处理。已有明确的 `default-workspace-full-view:false` 偏好继续生效，右上角“退出完整视图”保留。

## 接入

TypeScript 宿主为 `default-workspace-full-view` 提供缺省值 `true`，并接通 `codex-command-keymap-state`，返回当前数字快捷键目标（缺省 `tabs`）。原版据此处理 Ctrl+1–9；按住 Ctrl 约半秒后显示对应提示。工作台未接入自定义快捷键文件编辑，因此接口如实返回 `supported:false`、空自定义绑定及 `keymapPath:null`。

点击标签切换主聊天或内容，聊天草稿由原版编辑器及既有存储保留。标签旁“…”继续使用聊天操作菜单；新增标签入口使用当前官方能力配置下的菜单，可打开文件、终端和侧聊。浏览器能力启用时，原版会显示相应的新标签入口。本次固定 renderer 仍为 `26.1013.40934`。

## 验证

`npm run test:tabs:ui` 使用真实固定 renderer、隔离 Chromium、临时工作台与可丢弃 Codex 协议端点。2026-10-27 通过：聊天标签选中、菜单打开文件标签、Ctrl+1 返回聊天、按住 Ctrl 显示提示、切换及刷新保留草稿、402px 无横向溢出。未提交模型消息，浏览器无未捕获错误。证据位于正式项目忽略目录 `.local/workspace-tabs-verification/`。

严格类型检查、128 项标准测试和构建通过。此处手机检查使用 Chromium 视口，iPhone Safari 真机范围沿用 [PARITY](../PARITY.md)。

2026-10-27 11:47:57（北京时间），正式 8765 服务随模型设置修复一并更新至 `045a0480`，包含本次标签栏接入；共享 Codex daemon 和工具宿主保持运行。随后在本机 HTTP 与 Tailscale HTTPS 入口分别验通聊天标签、Ctrl+1 提示、聊天操作菜单与新增标签入口，浏览器无未捕获错误，未提交模型消息。正式验收结果见 `.local/workspace-tabs-verification/formal.json`，对应截图为 `formal-http.png` 与 `formal-https.png`。

## 新版持久侧聊如何保存

以下来自官方 Debian 安装包 `26.1021.22027` 的静态核对，用于解释用户询问的机制；工作台普通侧聊继续采用[已验收的临时 fork](side-chat-validation.md)。

普通本地“新建侧边聊天”仍在 `local-conversation-side-chat-defccffe2056.js` 中使用 `ephemeral:true` 的 fork，默认临时，刷新后不恢复该临时标签。新版增加了持久侧任务创建路径，目前确认调用它的是“分享可视化”发布任务。

持久路径在 `persistent-38037e3e1cf4.js` 中创建独立会话，声明 `sideConversation.persistence:'persistent'`，沿用父对话的执行目录、工作区、权限、协作模式和服务档位。对话内容进入所属 Codex 后端的正式会话存储；前端保存会话 ID、父导航路径、主机、账号/用户、标题及上下文是否已注入等描述信息，标签的 `durableRoute` 保存恢复参数。

首次发送前优先附父会话引用；不支持引用时读取父上下文，最多50轮、每轮100项，整理后保留最近100条上下文记录再注入。恢复时校验账号与用户，按原会话 ID 调用 `resumeConversation`，并保留服务端配置。该实现提供创建时的上下文关联，没有看到父侧对话持续双向同步的逻辑。

`handoff-3948fa47bd6e.js` 的 `shareVisualizationToSites` 创建“分享可视化”独立任务，将会话描述信息保存到对应发布状态，后续可继续该任务。共享 Team 对话的持久创建路径明确返回暂不支持。包内实现及调用点已经核对，账号开放情况和实际发布恢复尚未运行验收。
