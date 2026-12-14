# 独立工作区视觉验收清单

基线为 fd7c67413，历史设计参考 295266be2 中的 26.1013.40934。勾选代表对应缺陷已修复或场景已验证，像素一致性另验。

- [x] 运行环、工作详情与工具箭头、等待输入、成功与停止状态
- [x] 30 个项目标识与选择器、文件夹开合、Emoji 搜索
- [x] 新聊天、Dock、Summary、侧栏切换、文件树、用量与目标
- [x] Word、Excel、PowerPoint、PDF、文本文件在引用、附件、右栏和新建菜单的图形
- [x] 技能、插件、MCP、Plan、Status、添加文件、语音与发送按钮
- [x] 首页标题与输入框间距，长项目名与小屏
- [x] 表格、段落、标题、列表、任务、引用、分隔线、链接与行内代码
- [x] 代码块、复制与换行按钮、字号、文件引用、图片和数学公式
- [x] 主输入、编辑、侧聊与浮窗的富文本、附件、展开、工具栏和焦点
- [x] 异步提问、模板、任务卡、禁用、键盘焦点、详情折叠与渐隐
- [x] 侧栏固定会话裁切、项目分组、远端、选中与触屏操作、账户入口
- [x] 顶部导航、窄屏标题、多页签与右侧面板
- [x] 消息发送、排队、中断、重试、审批、等待与运行状态
- [x] Outputs、Side chats、Sources、文件树、预览、终端与图片编辑
- [x] 文档降级卡片
- [x] Office 与 PDF 完整阅读能力
- [x] 设置、通知、模型、插件、技能、定时任务、MCP、端口与项目设置
- [x] 亮暗、自定义配色、字号与减少动画
- [x] 侧栏切换与可见性旧脚本迁移
- [x] 桌面、平板与手机浏览器回归
- [ ] Android 实机横竖屏、软键盘、手势、长按与中文输入法
- [ ] 同数据、视口、字体、缩放与主题的原版截图差分

## 2026-12-14 验证记录

勾选项覆盖实现和代表性浏览器场景。具体图形使用 Yard 语义图标，未逐个比对原版路径。设置页验证导航与展示，未逐一修改真实账户配置。

| 场景 | 检查结果与复查入口 |
| --- | --- |
| 基线 | npm run typecheck、npm run build、npm test 通过。559 项通过，无跳过。日志在 .local/style-4c/ 的 finaltypes、rebuild、finaltest |
| 主题和布局 | verify-style-parity 亮暗各 212 个变量，缺失、默认边框、外露标题、静态 404 及页面错误均为 0。截图见 .local/style-parity-check.png 和 .local/style-parity-check-dark.png |
| 图标和侧栏 | 独立挂载 ProjectMarkerPicker 验证 30 格及搜索 rocket 后保存 🚀。verify-sidebar-toggle、sidebar-visibility、sidebar-state-ui、sidebar-gestures 覆盖收展、滚动、刷新、触摸与减少动画 |
| 会话 | verify-message-submission、state-convergence、workspace-async-questions、workspace-tool-groups 通过。工具历史额外在 --source 下用 800px 关闭 Summary，隔离资料索引的独立读取 |
| 面板与正文 | verify-workspace-tabs、workspace-pages、workspace-summary、markdown-rendering、workspace-message-images、workspace-image-editor 通过 |
| 文档 | verify-file-previews --source-workspace 覆盖 Word、大文档、Excel、PowerPoint、PDF、CSV。--floating-chat 说明.md 文档.pdf 联合检查通过。证据见 .local/file-previews/result.json 与 .local/style-4c/floating.log。覆盖常用阅读、翻页与下载，复杂文档排版精度和编辑能力未验。附件 PDF 生成封面，Office 使用类型图标 |

Android 尚无可调试设备。320、390、800、1440 CSS 像素的浏览器视口不能验证系统输入法。历史设计值可读，尚缺同一测试会话的原版截图，无法计算像素差。
