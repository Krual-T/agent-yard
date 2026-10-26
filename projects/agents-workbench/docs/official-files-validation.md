# 官方文件接口复用

开发主机 DT-Home（`Shaokun.Tang-ThinkPad`），工作树 `worktrees/agents-workbench/official-files`，分支 `user/tangshaokun/agents-official-files`，基线 `8279c93c`。固定 renderer 为 `26.1013.40934`。本任务保留原包文件树、预览和选择器 React 组件，修改 TypeScript 宿主适配与文件测试。

## 公开入口与执行后端

| 入口 | 执行与边界 |
| --- | --- |
| `workspace-directory-entries`、`remote-workspace-directory-entries` | 所选 host 的 `fs/readDirectory`；`fs/getMetadata` 补目录条目缺少的 `isSymlink`。保留隐藏文件过滤、目录优先排序、空目录和工作区规范路径检查 |
| `read-file-metadata` | `fs/getMetadata` 提供类型、链接和时间；本机 stat/SSH stat 补 `sizeBytes`，采样保持有界 |
| `workspace-files/getMetadata`、`paths-exist` | `fs/getMetadata`；只有不存在或父级非目录可作为不存在，权限/连接/超时错误继续返回 |
| `read-file`、`read-file-binary`、`workspace-files/read` | daemon 元数据校验 + 有界字节读取；预览上限 10 MiB，二进制预览过大保留 `contentsBase64:null` |
| 原始 `fs/readFile` RPC | 同一有界读取入口，返回官方 `dataBase64` 形状，10 MiB 上限 |
| 原始 `fs/readDirectory`、`fs/getMetadata` RPC | 校验 host/path 后调用对应 daemon，保留官方返回形状 |
| `ensure-directory` | 本机与 SSH 均使用 `fs/createDirectory`，`recursive:true` |
| `/api/files/upload` | 私有上传目录内由 `fs/createDirectory`、`fs/writeFile` 执行；单文件 10 MiB。官方写接口缺少独占创建选项，宿主先用 `wx` 保留目标，重复上传拒绝覆盖 |
| SSH 附件的 `fs/createDirectory`、`fs/writeFile` | 限本次新建 UUID 附件目录及首次文件写入。父级递归创建，UUID 目录使用官方 `recursive:false`；未知结果不自动重试 |
| `/api/files/download`、浏览器保存/打开 | 下载上限 64 MiB；HEAD 只查元数据，GET 有界读取。浏览器等待 HTTP 成功才创建下载，错误传回原有宿主调用者 |

`server.ts` 增加按 host 缓存的文件连接，HTTP 下载与 RPC 使用相同后端。连接在工作台关闭时清理，只关闭本任务的客户端。`protocol.ts` 为 worker response 增补可选 method；连接模块、SSH 发现、依赖和 TypeScript 配置沿用合入的 main。

删除目录树中的文本文件后再打开，原版 `text-file-editor-tab-content.electron-acce0f7941f1.js` 会在元数据失败后检查 Git 中的旧内容。其直接依赖 `review-file-tree-side-pane-63b296001e8b.js` 查询 `git/stable-metadata`；原宿主的两个 worker bridge 函数为空，预览一直等待。

已按原版 `app-initial-a68277f60b93.js` 的定点调用核对契约：`sendWorkerMessageFromView(workerId,message)` 发送完整 worker 消息，`subscribeToWorkerMessages(workerId,callback)` 向回调交付完整响应并返回取消订阅函数。`browser-host.ts` 将其接入现有 WebSocket/window 消息通道，隔离 worker 与普通 RPC 的请求编号，处理取消和断连。`server.ts` 对所有未实现的 worker 请求返回官方 `worker-response` 错误形状，保留 workerId、request id、method 和 `result:{type:'error',error:{message}}`，使 `git/stable-metadata` 等请求明确结束，原版失败 UI 可以继续。Git 历史内容恢复仍未实现，后续真实 Git worker 应接管对应方法。

## 协议依据与必要适配

协议来自协调工作树 `.local/official-protocol/v2/Fs*`，由正在运行的官方二进制导出；实际连接另逐台核验。关键契约为：

- `fs/readFile({path}) -> {dataBase64}`，没有 offset、length 或 maxBytes。
- `fs/getMetadata({path})` 返回 `isDirectory/isFile/isSymlink/createdAtMs/modifiedAtMs`，没有 size/canonicalPath；未知创建时间为 0。
- `fs/readDirectory({path}) -> {entries:[{fileName,isDirectory,isFile}]}`，没有 isSymlink。
- `fs/createDirectory({path,recursive?})`，默认递归；`recursive:false` 用于独占创建附件目录。
- `fs/writeFile({path,dataBase64})`，没有 createNew、mode 或写入上限。

普通工作区文件会在读取期间变化。先 stat 后无界 `fs/readFile` 无法维持原有的内存上限，因此普通预览、下载及公开 `fs/readFile` 都保留有界读取：本机读取固定长度，SSH 使用受限 `head -c`；至多读取已知大小或入口上限再加一个字节，并检查增长。目录和元数据不再使用 Node readdir/SSH find 的重复实现。

本机以非阻塞方式打开后再校验普通文件，SSH 读取另加短超时，避免目标被替换成 FIFO 后挂起。规范路径通过本机 realpath/SSH realpath 补充，工作区遍历拒绝 `..` 及越界目录链接。读失败不会回退到本机同名路径。

## 主机核验与集成依赖

| 主机 | 运行 daemon | 协议检查 |
| --- | --- | --- |
| 本机 | `codex-tui/0.163.0` | getMetadata、readDirectory、readFile、writeFile、createDirectory 全部通过 |
| fayu-dev-tsk | `Codex Desktop/0.156.0` | 同上 |
| hhu-lab-3090-tsk | `Codex Desktop/0.147.0` | 同上；使用 main 的已有安装发现和 SSH proxy |

三台均实写、实读中文文本与 PNG，并确认 `recursive:false` 拒绝已有目录。数据位于各主机本次创建的临时目录，结束时删除。

`hhu` 的 daemon 已存在，非交互 PATH 未包含 CLI。早期协议探测使用用户提供的已安装 binary；最终验收已移除显式 binary 和自造 SSH stream，使用 main 的 `createSshProxyStream` 发现唯一已有安装，以及 TypeScript `CodexConnection` 的 `perMessageDeflate:false`。这两个共享模块均没有文件任务的额外修改。

## 验证入口与证据

门禁和真实浏览器验证均须全程持有 `/tmp/agents-workbench-heavy.lock`。依赖、构建目录、dataDir 和动态端口使用本工作树或短临时目录；配置快照只读复制。

```bash
flock /tmp/agents-workbench-heavy.lock npm run typecheck
flock /tmp/agents-workbench-heavy.lock npm run build
flock /tmp/agents-workbench-heavy.lock node --test --test-concurrency=1 test/files.test.ts test/native-host.test.ts
flock /tmp/agents-workbench-heavy.lock env \
  AGENTS_TEST_CHROMIUM=/home/Shaokun.Tang/.cache/ms-playwright/chromium-1228/chrome-linux64/chrome \
  AGENTS_TEST_CONFIGURATION_SNAPSHOT=/home/Shaokun.Tang/Projects/LifeKernel/projects/agents-workbench/.local/configuration-snapshot \
  AGENTS_FILES_EVIDENCE=/home/Shaokun.Tang/Projects/LifeKernel/projects/agents-workbench/.local/official-files-evidence-20261027 \
  node scripts/verify-files.ts --errors-and-uploads
```

自动检查覆盖原始 RPC、renderer fetch、HTTP 上传下载、跨 host 同路径、超限与增长文件、权限/连接错误、重复写入和浏览器保存失败。真实协议与网页结果由 `scripts/verify-files.ts` 写入上述保留归档，临时远端目录、浏览器和服务在 finally 中回收。

首次门禁：`npm run typecheck`、`npm run build` 通过，文件与宿主专项 39/39。完整 `npm test` 为 93/94，唯一失败是已有终端退出检查读取 `/proc/<pid>/stat` 时遇到 ESRCH；文件用例全部通过。用户已确认 TypeScript 前置修复该竞态且全套 103/103，不为此重复运行旧完整套件。

本任务实现提交 `1b846839` 后，通过普通 merge 同步 `cf29f96f` 和 `e8513b73`，该阶段合并提交为 `0a715bb1`。保留 main 的 `fileAttachments`、公开 `BrowserFiles.importFiles`、原版临时侧聊及终端 daemon 接线。合并后严格 `allowJs:false` 的 `npm run typecheck`、39/39 文件与宿主测试、`npm run build` 均通过，记录见归档 `merged-validation.log`。浏览器 bridge 与剪贴板四项回归另通过，见 `merged-ui-validation.log`；补充所有未实现 worker 的统一失败返回后，仅运行新增回归（1/1）及 typecheck/build，均通过，见 `worker-final-validation.log`。

文件交付提交 `413f01fd` 后，再普通同步 Chrome 的 `main=905e7f26`。保留 `BrowserChrome`、`browserHost` 服务和全部 worker 映射；唯一代码冲突在服务关闭段，按浏览器清理、终端释放、文件连接关闭、页面 daemon 连接关闭的顺序合并。此阶段 typecheck、构建通过，浏览器/Chrome 七项及文件/worker/终端生命周期六项测试通过，见 `chrome-merge-validation.log`；三台真实文件专项未重复运行。

网页证据分两段保留：前期正常文本/图片预览使用 `0-text.png`、`0-image.png`，同时完成本机下载字节及失败保存响应检查；合并后的 `--errors-and-uploads` 专项覆盖 worker 往返、删除后失败界面和三台附件字节，不重复正常预览。

最终专项 `result.json` 为 `passed:true`，三台全部通过。先断言 `stable-metadata` 的 WebSocket 出站帧、匹配错误响应和订阅回调，再删除测试文件并确认原版“无法打开文件”。三台均通过真实浏览器文件选择器上传 PNG 并逐字节比较；两个 SSH host 另外通过公开 `fs/createDirectory`、本地 `fs/readFile`、目标 host `fs/writeFile` 完成附件传输，再由目标 daemon 读回核对。脚本通过原版按钮展开面板、处理已出现的模型介绍弹窗，不调用 React 私有状态。

| 保留证据 | 内容 |
| --- | --- |
| [result.json](/home/Shaokun.Tang/Projects/LifeKernel/projects/agents-workbench/.local/official-files-evidence-20261027/result.json) | 三台版本、协议与公开入口结果，worker 请求和响应 |
| [0-error.png](/home/Shaokun.Tang/Projects/LifeKernel/projects/agents-workbench/.local/official-files-evidence-20261027/0-error.png) | 本机删除文件后的原版预览错误 |
| [1-error.png](/home/Shaokun.Tang/Projects/LifeKernel/projects/agents-workbench/.local/official-files-evidence-20261027/1-error.png) | fayu 删除文件后的原版预览错误 |
| [2-error.png](/home/Shaokun.Tang/Projects/LifeKernel/projects/agents-workbench/.local/official-files-evidence-20261027/2-error.png) | hhu 删除文件后的原版预览错误 |

验收的私有 dataDir、本机和 SSH 临时文件、远端附件目录已清理，浏览器、服务、proxy 与本对话 Node 工具进程均退出。共享 daemon/App、正式 8765 和 main 的部署由协调对话管理，本任务未操作其生命周期。组合全量测试由协调统一执行。
