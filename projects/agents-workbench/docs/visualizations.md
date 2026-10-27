# 聊天中的交互可视化

2026-10-27，用户反馈回答里的交互可视化没有显示。固定原版 `26.1013.40934` 已能解析 `visualize` 指令，但 Web 宿主缺少 `AppHost.services.visualizations`，组件直接返回空内容。补齐读取后，还需要将 Electron 的沙盒传输接到浏览器。

现在沿用原版 React 可视化组件、HTML kit、尺寸通知、展开预览、交互状态保存和后续消息确认。新增 TypeScript 宿主负责读取 HTML，浏览器沙盒负责执行 HTML 并通过 MessagePort 连接原版处理器。标准指令中的 `path` 指向对话所在主机的 `.html` 或 `.htm` 文件；源文件不可用时显示原版错误提示。

## 实现边界

- `browser-host.ts` 注册原版 RPC 服务；`files.ts` 的 `visualization-read` 复用已登记 host、本地或 SSH 文件读取，限制为 5,000,000 字节并严格解码 UTF-8。
- `visualization-sandbox.ts` 实现原版 MessagePort 的调用与生成器传输，接收原版封装好的 HTML，提供 `window.openai` 的交互接口。后续消息交给原版确认框，状态保存交给原版 widget state 处理器。
- `visualizations.ts` 只在响应时适配四个固定编译模块的传输边界：`app-shared` 的沙盒 URL 与协议、`visualization-sandbox-broker` 的 iframe 创建、`mcp-sandbox-element` 的 iframe 权限、`mcp-sandbox-rpc` 的 opaque origin 校验。每个替换要求唯一命中，版本不匹配时明确报错；磁盘上的原版副本保持原样。
- 所有原版界面模块统一使用 `/web-renderer-v1/` 地址，避免浏览器复用旧的 immutable Electron 模块，并保持单一 React runtime。

沙盒使用单层 iframe，属性与 HTTP CSP 均设置 `sandbox allow-scripts`。HTML 可以运行脚本和交互控件；页面 DOM、工作台 API、嵌套 frame 与表单提交保持隔离。脚本、样式、字体和图片只允许可视化契约中的固定 CDN，以及对应的 data/blob 资源。HTTP CSP 在 HTML 重写后仍生效，主工作台的 CSP 保持原有策略。iframe 的导航也继续受属性沙盒限制。[浏览器 sandbox 语义](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/iframe#sandbox)

父页面仍校验消息来源窗口、来源 URL 与初始化 ID；本地 opaque iframe 的消息 origin 按 `null` 校验。MessagePort 只连接原版可视化处理器。当前适配面向聊天可视化，其他 MCP App 的网页导航和工具数据切换没有增加支持。

静态定位使用 REA，主要证据为 `ev_10369b5898d62d0e1c510e898e3379f716832c15aa1a9c5656defd3a7daf7449`，随后实读上述固定模块核对调用契约。运行行为由下列浏览器验收确认。

## 验证与交付

`npm run test:visualizations` 使用可丢弃 daemon fixture、真实原版界面和独立 Chromium profile，验证：

- 标准 `visualize` 指令显示 HTML，按钮和滑块可交互；
- 刷新恢复选择，悬停后展开预览，关闭后保留状态；
- 后续分析操作进入原版确认框，没有提交模型 turn；
- iframe 无法读取工作台 DOM 或请求工作台 API；
- 402px 布局没有横向溢出；源文件删除后出现错误提示，后续聊天文本仍可读。

```bash
AGENTS_TEST_CONFIGURATION_SNAPSHOT=/path/to/configuration-snapshot \
  flock /tmp/agents-workbench-heavy.lock npm run test:visualizations
```

证据默认保存在忽略目录 `.local/visualization-verification/`；可用 `AGENTS_VISUALIZATION_EVIDENCE` 指定独立目录。测试主动阻止外部遥测，控制台会记录相应网络错误以及预期的 CSP 拒绝；页面未捕获异常单独检查。

2026-10-27，上述 10 项浏览器验收通过，严格类型检查、构建与 132 项标准测试通过。资源 URL 调整后，另通过既有 `test:tabs:ui`，确认聊天与文件标签切换、快捷键、刷新草稿及手机尺寸布局仍正常。本地与 SSH 文件选择、大小及 UTF-8 错误由文件测试覆盖；真实 SSH 会话的完整可视化流程和 iPhone 真机仍待验收。

修复提交 `27f05c01` 已随 `94adb3b5` 集成到本地 main；验证截图及结果已保存在主项目 `.local/visualization-verification-20261027/`，标签栏回归证据位于 `.local/visualization-tabs-regression-20261027/`。

同日用户授权更新后，16:45 从 `main=bbadc2a7` 持重型锁与重启锁构建、更新正式8765。旧网页 PID1333045 退出，新网页 PID1387244 健康；共享 daemon PID847336及工具宿主 PID847944、PID1300123的启动标识保持不变。构建前核对同项目任务、业务请求、进程占用和主项目源码；一次检查遇到在途请求时暂停，待连续三次 pending 为0后重试。

本机HTTP与Tailscale HTTPS均通过真实已有对话中的 `ai4ss-page-navigation.html`：从空间首页进入项目，再点击“撰写”能切换内容；沙盒隔离有效，没有页面异常或模型 turn。验证使用独立浏览器 profile，操作后恢复原型初始状态并关闭浏览器。正式截图已查看，部署及验证材料保存在 `.local/visualization-delivery-20261027/`。页面刷新后会加载本次新增的资源地址。
