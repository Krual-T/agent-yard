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

`server.ts` 增加按 host 缓存的文件连接，HTTP 下载与 RPC 使用相同后端。连接在工作台关闭时清理，只关闭本任务的客户端。`protocol.ts`、`lib/*.mjs`、包配置及其他功能模块保持本任务基线。

删除目录树中的文本文件后再打开，原版 `text-file-editor-tab-content.electron-acce0f7941f1.js` 会在元数据失败后检查 Git 中的旧内容。其直接依赖 `review-file-tree-side-pane-63b296001e8b.js` 查询 `git/stable-metadata`；原宿主忽略该 worker 请求，导致预览一直等待。本任务在 `server.ts` 仅给这个尚未接入的方法返回官方 `worker-response` 的错误形状，保留 request id、method 和 `result:{type:'error',error:{message}}`，使原版失败 UI 可以继续。没有伪造目录、文件或 Git 数据。后续 Git worker 接入时应由真实 handler 接管该方法。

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
| hhu-lab-3090-tsk | `Codex Desktop/0.147.0` | 同上；临时连接使用已安装 binary，关闭 WebSocket 压缩协商 |

三台均实写、实读中文文本与 PNG，并确认 `recursive:false` 拒绝已有目录。数据位于各主机本次创建的临时目录，结束时删除。

`hhu` 的 daemon 已存在，非交互 PATH 未包含 CLI。给定 binary 位于 `/home/tsk/.nodejs/node-v24.11.1-linux-x64/lib/node_modules/@openai/codex/node_modules/@openai/codex-linux-x64/vendor/x86_64-unknown-linux-musl/bin/codex`。默认客户端携带 `Sec-WebSocket-Extensions: permessage-deflate` 时握手停滞；设置 `perMessageDeflate:false` 后实际初始化及文件请求成功。CLI 发现由终端任务负责，WebSocket 选项需在连接模块集成。此工作树不修改这两个模块；验收 runner 的显式临时传输适配会记录在结果中。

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
  AGENTS_FILES_HHU_BINARY=/home/tsk/.nodejs/node-v24.11.1-linux-x64/lib/node_modules/@openai/codex/node_modules/@openai/codex-linux-x64/vendor/x86_64-unknown-linux-musl/bin/codex \
  node scripts/verify-files.ts
```

自动检查覆盖原始 RPC、renderer fetch、HTTP 上传下载、跨 host 同路径、超限与增长文件、权限/连接错误、重复写入和浏览器保存失败。真实协议与网页结果由 `scripts/verify-files.ts` 写入上述保留归档，临时远端目录、浏览器和服务在 finally 中回收。

首次门禁：`npm run typecheck`、`npm run build` 通过，文件与宿主专项 39/39。完整 `npm test` 为 93/94，唯一失败是已有终端退出检查读取 `/proc/<pid>/stat` 时遇到 ESRCH；文件用例全部通过。用户已确认 TypeScript 前置修复该竞态且全套 103/103，不为此重复运行旧完整套件。

网页及合并 main 后的受影响检查结果将在交付提交中补齐。
