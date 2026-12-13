# Phase 5 模块迁移验收
- [x] 5A 合并重复实现，核查历史入口
- [x] 5B 服务端与 Node 依赖归入 host-server
- [x] 5C 分离 HTTP、WebSocket 与 RPC
- [x] 5D 按业务组织前端
- [x] 5E 浏览器能力、Worker、脚本和测试归位
- [x] 5F 包边界检查、清理与回归

## 验收说明

- 22 对同名文件中，17 对一致。模型设置保留 HostClient，新标签保留 CSS，通知和插件共享契约，侧栏共用核心投影。
- server.ts 负责服务组装和启停。transport/http 管理页面和 API，websocket 管理连接和会话，rpc 分为消息分发与端点处理。
- 浏览器协议归 protocol/src/browser，UI 归 web-ui/src/features/browser，主机工具归 host-server/src/tools/browser。工具运行时独立，portable-tools.d.mts 通过协议包引用类型。
- agent-core 使用 protocol 和现有补丁解析库 diff。纯逻辑包只启用 ES2023。前端与服务端通过 HTTP、WebSocket 交互。
- npm run typecheck 检查四包及根目录。scripts/build/check-boundaries.ts 覆盖静态导入、再导出、类型引用及字面量动态导入和 require。动态生成的资源 URL 通过构建和浏览器场景检查。
- 运行 npm run build、npm test、npm run test:app-tools。隔离模拟宿主串行验证 scripts/verify 下的 verify-sidebar-visibility、verify-sidebar-state-ui、verify-message-submission、verify-state-convergence、verify-conversation-history、verify-style-parity。
