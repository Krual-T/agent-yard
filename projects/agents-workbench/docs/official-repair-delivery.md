# 官方能力复用整改

用户要求修复[官方复用审查](official-reuse-review.md)的全部问题，并继续采用聊天记录可见的独立 Codex 主对话与独立工作树。2026-10-26 从 DT-Home 的本地 `main=8279c93c` 启动以下六项，协调和交付跨至2026-10-27。未使用子智能体。

工作树公共目录为 `/home/Shaokun.Tang/Projects/LifeKernel/worktrees/agents-workbench/`；主题分支前缀为 `user/tangshaokun/agents-official-`。整合工作树是 `official-integration/`。

| 可见对话 | 工作树与分支后缀 | 整改范围 |
| --- | --- | --- |
| [终端](codex://threads/01a178ed-1341-7280-92d2-adbabdb32b85) | `official-terminal/`；`terminal` | 原版终端组件连接各 host 的 daemon process 接口，验证输入输出、cwd、PTY 尺寸与生命周期 |
| [文件](codex://threads/01a178ed-1c71-7631-b9c0-0d2f24d3b65a) | `official-files/`；`files` | 使用官方 fs 接口，保留有界读取和浏览器上传下载需要的宿主适配，修复下载报错 |
| [Mini](codex://threads/01a178ed-1d52-7302-b595-1b9991d4aa51) | `official-mini/`；`mini` | 接入官方 `/avatar-overlay` 与 `AvatarOverlayNativePage`，使用原版活动栈和 quick-chat |
| [侧聊](codex://threads/01a178ed-1e7c-72d0-852b-0e5d520ebd91) | `official-sidechat/`；`sidechat` | 恢复官方临时 fork 与关闭语义，保留以前的持久会话及草稿数据 |
| [TypeScript](codex://threads/01a178ed-1f89-7511-92ff-b525843bdaaf) | `official-typescript/`；`typescript` | 迁移自有运行模块、脚本与消费者，使用严格类型检查 |
| [Chrome](codex://threads/01a178ed-20a5-7e83-b1ca-81bf85903231) | `official-chrome/`；`chrome` | 接通原版 `browserHost` 与右侧面板，通过官方 Chrome DevTools MCP 复用已有 Chrome |
| [图片粘贴](codex://threads/01a178f8-9ad5-7ec3-8816-c9bb5092fa40) | `official-clipboard/`；`clipboard` | 根据新增反馈排查剪贴板、原版附件与发送链路，定位后修复 |
| [工具可用性](codex://threads/01a178f8-9bc9-7ab1-928b-bc071c8181b0) | `official-tools/`；`tools` | 根据截图核查改名工具声明与实际宿主注册，区分单项接口失效和通用工具可用性 |

各任务只修改自己的工作树，正式8765由协调对话统一更新。依赖和可写产物隔离；安装、构建、完整测试和浏览器验收持 `/tmp/agents-workbench-heavy.lock` 串行。原版界面的固定编译资源保持原样，自有源码采用 TypeScript，新增 Web 界面采用 React。

个人 Chrome 的调试授权通过浏览器原生许可完成。隔离验收使用已安装的浏览器与独立 profile，不修改个人 Chrome 调试配置。旧会话、正式数据目录、共享 daemon、桌面 App 与常驻工具宿主在本轮保留。
