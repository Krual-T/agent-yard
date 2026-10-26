# 图片粘贴的官方附件链路

开发环境：DT-Home（`Shaokun.Tang-ThinkPad`），工作树 `worktrees/agents-workbench/official-clipboard`，分支 `user/tangshaokun/agents-official-clipboard`，基线 `8279c93c`。协调对话：`01a177f5-0b1c-7240-ab06-794d8a7a0427`。

## 失败位置与修复

基线 Web 宿主的 AppHost 没有注册 `fileAttachments`。真实 Chromium Ctrl+V 已收到可信的 paste 事件及 PNG File，随后官方编辑器报出 `Cannot read properties of undefined (reading 'persistImageFileToTemp')`，图片数量为零。固定 renderer 的处理器在调用上传逻辑前直接读取 `Zr.fileAttachments.persistImageFileToTemp`，因此缺失服务阻断了原版缩略图和附件创建。浏览器粘贴事件本身、文件选择器上传入口是分开的环节。

新增 `BrowserClipboard.persistImageFileToTemp({ bytes, mimeType })`，在 Web 宿主注册同名官方服务。适配器用既有 `BrowserFiles.importFiles` 上传原始字节并返回服务器路径。官方编辑器、附件状态、缩略图、发送序列化及历史消息组件继续处理后续流程。暂存失败通过官方 toast 显示，原版处理器继续保留 data URL 回退。

`getPathForFile` 在普通网页中无法取得客户端原生路径；官方 `A2o` 对 paste 会主动忽略该路径，转而调用持久化服务。修复入口应放在 AppHost 服务注册。

## 分段证据

以下是对固定 `26.1013.40934` renderer 的定点源码读取；没有整包解析主 bundle。`app-initial-a68277f60b93.js` 与 `app-shared-61271c39e3c5.js` 中的压缩符号仅适用于这个版本。

| 环节 | 官方证据 | Web 适配职责 |
| --- | --- | --- |
| paste 事件 | ProseMirror `handlePaste` 读取 `clipboardData`；`O2o` 按文件类型分组，`p2o` 决定图片或文本优先，发出 `pasted-images` | 使用浏览器原始事件；保持原版粘贴策略 |
| 图片读取与缩略图 | `Yhd` 调用 `A2o`，由 `ej` 读取图片生成 `src`；`A2o` 调用 `fileAttachments.persistImageFileToTemp` | 将 `Uint8Array` 转为浏览器 File，通过现有上传入口返回路径 |
| AppHost RPC | `app-shared` 导出的 `Eot` 是服务基类，`kot` 连接 MessagePort | `FileAttachments` 继承原版基类；服务字节参数走原版 RPC |
| 本机暂存 | 现有 `/api/files/uploads`、`/api/files/upload` 创建私有目录并以 `wx` 写入，限制单文件 10 MiB | 复用上传服务、来源检查、权限和防覆盖约束；每张图片使用不同 UUID 文件名 |
| SSH 附件归属 | `Phd` 调用 manager 的 `uploadLocalFileAttachments`；原版 `m7t.uploadLocalFiles` 从本机读取字节，向选定 host 发 `fs/createDirectory`、`fs/writeFile` | 沿用文件任务维护的接口映射；剪贴板模块不接管远端文件后端 |
| 模型输入 | `Uon` 调用 `oS`：本机有 `localPath` 时产生 `localImage`，SSH 的 data URL 产生 `image` | 保留官方 payload；SSH 图片不引用 Web 宿主路径 |
| 历史显示 | 原版消息与图片组件恢复已保存的 `image`/`localImage`，宿主已有 `read-file-binary` 读取入口 | 复用既有文件读取契约 |
| 上传失败提示 | `A2o` 捕获持久化失败并保留 data URL；`app-shared.sot()` 返回官方 toast 控制器 | 显示具体暂存错误；保持官方回退策略 |

发送协议核对来自实际 daemon 导出的 `v2/UserInput.ts` 和 `v2/FsWriteFileParams.ts`：`image` 使用 URL 或 fileId，`localImage` 使用绝对路径，写入文件使用 `dataBase64`。

## 失败回退与发送边界

本机验收故意让 `/api/files/uploads` 返回 503。官方 toast 同时显示标题“图片暂存失败”和错误正文 `Clipboard acceptance upload failure`；适配器向原版处理器抛出错误，原版 `A2o` 保留已读取的 data URL 和缩略图。用户继续发送时，这张图进入模型输入，不会被静默丢弃。toast 报告的是暂存失败，发送结果由后续 turn 决定。

| 场景 | 实际 `turn/start.input` | 验收结果 |
| --- | --- | --- |
| 本机暂存成功的三张图 | 三个 `localImage`，`path` 分别等于上传响应的 Web 宿主绝对路径 | 模型识别 Red、Blue、Green，刷新后显示历史图片 |
| 本机暂存 503 的第四张图 | 一个 `image`，`url` 为 `data:image/png;base64,…`，没有 `localImage.path` | 模型识别 Blue，刷新后显示历史图片 |
| fayu / hhu SSH 各一张图 | 文本注明选定远端的附件路径，图片项为 `image` data URL；整个 input 不含 Web 宿主私有 dataDir 路径 | 原版管理器先向该 host 的 `fs/writeFile` 写入相同字节，模型识别 Red，刷新后显示历史图片 |

失败回退的真实模型验收覆盖本机 PNG 暂存 503；SSH 暂存失败回退未单独注入验证。单文件 10 MiB 是现有暂存服务的限制，本适配器沿用它；它不表示原版 data URL 回退或模型输入具有相同的大小限制。空内容、不支持的 MIME、超限与缺失返回路径覆盖适配器单测，未把这些情况宣称为成功识图。

## 验收入口

`scripts/verify-clipboard.ts` 在私有 dataDir、随机端口和独立 Chromium profile 中运行，连接已有 daemon。默认验收本机；`--ssh` 加入每台已登记 SSH host 的一个项目，`--host=<hostId>` 可以限定目标。脚本创建自己的验收对话，完成后归档，关闭浏览器、Web 服务及自己的连接。

```sh
flock /tmp/agents-workbench-heavy.lock npm run build
flock /tmp/agents-workbench-heavy.lock npm run typecheck
flock /tmp/agents-workbench-heavy.lock node --test test/clipboard.test.ts test/browser-host.test.ts
AGENTS_TEST_CHROMIUM=/home/Shaokun.Tang/.cache/ms-playwright/chromium-1228/chrome-linux64/chrome \
AGENTS_TEST_CONFIGURATION_SNAPSHOT=/home/Shaokun.Tang/Projects/LifeKernel/projects/agents-workbench/.local/configuration-snapshot \
flock /tmp/agents-workbench-heavy.lock node --use-env-proxy scripts/verify-clipboard.ts --ssh
```

基线失败证据在 `.local/clipboard-evidence/baseline.json`、`baseline.png`；该初始探针使用 ephemeral 测试线程，另有 resume rollout 提示，粘贴异常发生在已挂载的官方编辑器。修复验收改用自己的持久测试线程，确认恢复成功后才粘贴。

本机完整验收记录为 `.local/clipboard-evidence/1793032324518/result.json`，同目录包含 `0-composer.png`、`0-history.png`：

- 可信 Ctrl+V 产生官方缩略图，服务器文件与 paste 事件收到的字节完全一致。Chromium 可能重新编码写入剪贴板的 PNG，因此以事件中的 File 为字节基准。
- 两张同名图片产生不同上传路径，文本可与已有图片共存；同一次混合事件保留原版文本优先策略。
- 注入上传 503 时显示官方“图片暂存失败” toast，第四张图片仍由原版 data URL 回退发送。
- 原版 `turn/start` 包含三个 `localImage` 和一个 `image`；模型识别出 `Red, Blue, Green, Blue`，刷新后四张历史图片均加载成功，页面没有运行异常。模型回复另含标题技能提示，因此这里只验收识图结果。
- 该阶段 `npm run typecheck`、`npm test`（93/93）与 `npm run build` 通过，均持 heavy 锁运行。

功能先提交为 `4c6b07d3`，随后通过普通 merge 提交 `454c4e8e` 合入当时的 `main=5b640890`（TypeScript 来源 `a36537a7`）。验收脚本消费者已改用 `lib/codex.ts`，严格 `allowJs:false` 下 `npm run typecheck`、`npm test`（105/105）与 `npm run build` 通过，均持 heavy 锁运行。

收尾时再次普通 merge `main=760bdc0a`（包含侧聊任务成果），合并提交 `2f782490`，没有业务冲突。最终 `npm run typecheck`、`npm test`（104/104，0 skipped）与 `npm run build` 全部通过，整个门禁过程持有 heavy 锁；日志在 `.local/clipboard-evidence/final-gates.log`。测试数变化来自 main 删除旧侧聊实现和调整对应测试。该次合并未改动图片适配与发送路径，本机和 fayu 的真实识图证据沿用下述已完成验收。

合并 TS 后，fayu 的完整浏览器记录为 `.local/clipboard-evidence/1793032610841/result.json`，同目录包含 `0-composer.png`、`0-history.png`。可信 Ctrl+V、官方远端附件写入、实际模型识图及刷新历史均通过；`errors` 为空，清理没有报错。原始 JSON 与截图保存在工作树 `.local/clipboard-evidence/`，不进入 Git。

hhu 早期记录 `.local/clipboard-evidence/1793032667650/result.json` 在连接阶段出现 `socket hang up`。随后终端/TypeScript任务修复已有 CLI 发现及压缩握手，文件任务接入官方 fs；协调在整合来源 `bedc2048` 补验通过。真实 Ctrl+V、原版缩略图、相同字节的远端附件、模型回复 `Red` 及刷新后的图片恢复全部成功，页面错误为空，无 `cleanupError`。

整合补验第一次使用主机默认 `gpt-5.5`，账号返回 `model_not_found`。查询该 host 的 `model/list` 后，只为新建测试会话显式设置 `AGENTS_TEST_MODEL=gpt-5.6-sol`，没有修改个人配置。脚本增加模型失败立即报错，避免失败回合一直等超时。成功证据归档为主项目 `.local/official-clipboard-hhu-20261027/1793035743025/`，失败记录一同保留。原本机与 fayu 证据已归档到 `.local/official-clipboard-evidence-20261027/`，不再依赖已回收工作树。

## 归档与进程清理

验收脚本在 `finally` 中关闭自己的浏览器、Web 服务、MCP 连接及 SSH proxy，归档自建验收对话，删除远端验收附件目录和本机临时 dataDir。本机与 fayu 的记录均没有 `cleanupError`；交付前进程与 `/tmp/aw-clipboard-ui-*` 检查没有遗留验收服务、浏览器或 dataDir。本会话独占、cwd 属于本工作树的 `node_repl` MCP 工具进程已 reset 后停止；其他任务的浏览器和 MCP 进程保持原样。共享 daemon `847336` 的启动时间仍为 2026-10-26 08:32:43，正式 8765 未更新或重启。

## 合并接线与边界

- `browser-host.ts`：增加两个 import、官方 toast 方法类型、`FileAttachments` 服务类，并向 AppHost `services` 对象增加 `fileAttachments`。与终端、Mini 等任务合并时保留它们的服务键。
- `browser-files.ts`：仅把既有 `importFiles` 从 private 改为 public，方便粘贴复用。文件任务继续拥有上传端点和后端；本任务没有修改 `server.ts`、`files.ts`。
- `browser-clipboard.ts`：新增 TypeScript 服务适配，不改写原包、不增加自有附件 React 组件。
- 原版混合剪贴板策略保留：普通文本优先于同一次事件中的图片；只有文件名或纯图片时进入图片附件。多张图片、图片后再粘贴文本分别验收。
- 单图真实 Ctrl+V 使用浏览器 Clipboard API 写入 PNG，再触发可信键盘事件。Chromium 一次原生剪贴板写入只支持一个 item，多图验收使用明确标注的 DataTransfer 事件夹具。
- 交付为当前 worktree 的本地提交。main 合入、组合验收、正式 8765 部署及工作树回收由协调对话负责。
