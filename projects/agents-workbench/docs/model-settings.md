# 模型与推理强度设置

2026-10-27，用户在新建对话页调整模型或推理强度，原版提示 `Couldn’t update model settings`。原版 `26.1013.40934` 的模型选择器通过 `setDefaultModelConfig` 调用 `defaultTurnConfig.writeModel`，实际发送 `config/batchWrite`；Web 宿主的转发名单遗漏了该方法。

已将官方 `config/batchWrite` 接入现有写请求通道。原版 `P$t` 将 `model` 与 `model_reasoning_effort` 组成一批，使用 `mergeStrategy: upsert`、`filePath: null`、`expectedVersion: null` 和 `reloadUserConfig: true`。配置存在当前 profile 时，原版自动写入 `profiles.<name>.model` 和 `profiles.<name>.model_reasoning_effort`。宿主现在保留读取结果中的 profile 名称，完整 profile、provider 凭据和环境变量继续留在服务端。[官方配置 RPC](https://learn.chatgpt.com/docs/app-server#config-rpc-examples-for-app-settings)

配置解析、原子保存、profile 路径、配置覆盖与界面回退由原版界面及 daemon 处理。Web 层沿用对应 host 的独立连接与写请求断线处理；后端错误的 code、message、data 保留，传输断开时继续报告结果待确认且不重发。已有对话的下一轮设置继续使用原有 `thread/settings/update`。

## 验证

`test/native-host.test.ts` 验证本地与 SSH 配置写入隔离、profile 目标与原版参数、`okOverridden` 返回、后端校验错误、凭据过滤及回执丢失不重发。

原版界面验收使用独立 Chromium profile、可丢弃 daemon fixture 和临时配置，操作模型选择器与推理强度控件，验证默认配置与 profile 的保存、刷新恢复、拒绝后回退及重试。它不修改个人配置、不启动模型 turn：

```bash
AGENTS_TEST_CONFIGURATION_SNAPSHOT=/path/to/configuration-snapshot \
  flock /tmp/agents-workbench-heavy.lock npm run test:model-settings
```

结果默认保存在忽略目录 `.local/model-settings-verification/`。`AGENTS_MODEL_EVIDENCE` 可为每轮指定独立目录，保存截图、可访问性树和实际模型配置 RPC。

2026-10-27，默认配置与 `work` profile 的上述原版页面流程均通过，实际产生8次配置请求、没有页面异常或模型 turn。合并顶部标签栏后再次通过相同流程、严格类型检查、131项标准测试与构建；成功材料已复制到主项目 `.local/model-settings-verification-20261027/`。

11:47，正式8765从 `045a0480` 构建并更新；实际运行代码等同已组合验收的 `2de6f7e9`。本机与 Tailscale HTTPS 健康，正式页面可打开原版模型及强度菜单，截图已查看；个人模型配置保持原值。部署记录与正式页面证据位于 `.local/model-settings-delivery-20261027/`。
