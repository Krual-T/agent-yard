---
type: Performance Experiment
title: DARPA PDF 加载对照：原生、现有适配与线性化
description: 三份真实 PDF 的 72 轮对照与开发记录；使用 qpdf 按版本生成线性化预览，保留原件并修复任务取消问题
status: stable
generated:
  by: agent:jarvis
  at: "2026-12-15T20:23:56+08:00"
sources:
  - id: owner-request
    resource: conversation://codex/01a16619-3780-70d0-970f-b15e2b68e1a9
    author: human:tang-shaokun
  - id: experiment
    resource: ssh://fayu-dev-tsk/home/tsk/projects/darpa_fullstack/darpa_backend/.test-impact/pdf-comparison-20261023/
    author: agent:jarvis
  - id: frontend
    resource: git://darpa_fullstack/0b8ff178e60321caf9574a131b11043413b89831
  - id: backend
    resource: git://darpa_backend/4228b0c8ec51d6e1481bdf208bd05e3c2b9222a3
  - id: pdfjs-api
    resource: https://mozilla.github.io/pdf.js/api/draft/module-pdfjsLib.html
  - id: qpdf
    resource: https://qpdf.readthedocs.io/en/stable/cli.html#option-linearize
  - id: pikepdf
    resource: https://pikepdf.readthedocs.io/en/stable/api/main.html
  - id: implementation-validation
    resource: ssh://fayu-dev-tsk/home/tsk/projects/darpa_fullstack/darpa_backend/.test-impact/pdf-linearization-20261023/
    author: agent:jarvis
  - id: frontend-implementation
    resource: git://darpa_fullstack/7c2ad8c51cae133eb15a5622afbc87dbe40bd404
  - id: backend-implementation
    resource: git://darpa_backend/de38db3236b62977202a69c3d2fa560249eaca50
  - id: frontend-pr
    resource: https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/33
  - id: backend-pr
    resource: https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/55
---

# PDF 加载对照实验

2026-10-23，汤少坤要求实际比较现有适配与 PDF.js 原生 URL 加载，并加入线性化。实验完成三份真实 PDF、四种组合、两种网络条件、每组三轮，共 72 轮稳定版本读取，另测阅读途中替换文件。对照实验使用沙箱副本；同日用户授权开发后的实现与交付状态见文末。

建议保留现有适配的版本保护和直接 Range 请求，修复更新异常后的任务销毁问题；为预算书这类已有收益证据的文档生成并按版本复用线性化预览副本。小公告没有获得收益，已线性化的幻灯片重新处理后首页更慢。两种加载方式都复用 PDF.js，原生加载在本次对照中没有性能优势。

## 实验边界

- 主机：`fayu-dev-tsk`；工作树：`/home/tsk/projects/worktrees/darpa/data-loading-performance-isolated/darpa_fullstack`；分支：`user/tangshaokun/data-loading-performance`。前后端源码分别固定为 `0b8ff178`、`4228b0c8`。
- 使用真实 `WorkspaceService.preview_file`、Starlette `FileResponse` 和本地 HTTP 服务，文件放在实验专用沙箱。没有访问业务数据库、替换正式路由或重启开发服务。此处没有经过正式 JWT 鉴权和前端代理。
- 使用项目已有 `pdfjs-dist@6.3.289`，现有组直接编译并运行工作树中的 `loadPdfRangeSource`；原生组使用 `getDocument({url, disableAutoFetch:true, disableStream:true, rangeChunkSize:65536})`。
- 浏览器为 Chromium `153.0.8010.0`，Playwright `1.64.1`；浏览器容器限制为 2 个 CPU、1,800 MiB 内存。每轮新建浏览器 context，禁用 HTTP 缓存，提前加载相同 PDF.js 代码和 worker。
- 网络由 Chrome DevTools 模拟：较快网络为 50 Mbps、20 ms 延迟；受限网络为 5 Mbps、100 ms 延迟。它们是受控实验条件，不代表用户设备的真实网络。
- 每轮依次绘制首页、第 `ceil(页数/2)` 页、末页，并读取对应文字。首页耗时从发起文档加载到画面及文字准备完成，包含 PDF 请求和解析绘制；不含登录、工作区目录、React 页面启动及 PDF.js bundle/worker 首次下载。没有执行截图。
- 四种组合按轮次轮换顺序。报告使用三轮中位数，不报告 p95；页数、首页画面非空，以及每份文件三页的文字和页面尺寸均经过检查。72 轮的文字和尺寸逐项一致，不能据此声称已经逐页验证整份文档。

## 文件与线性化成本

使用 pikepdf `10.17.0` 的官方 `Job` 接口执行 qpdf `12.4.2` 的 `--linearize`，没有编写 PDF 格式处理器。每份文件处理三次，记录处理函数执行耗时；该耗时不包括 Python 启动和依赖导入。生成结果通过 qpdf 的线性化检查，页数保持一致。[qpdf 用法](https://qpdf.readthedocs.io/en/stable/cli.html#option-linearize)、[pikepdf API](https://pikepdf.readthedocs.io/en/stable/api/main.html)。

| 样本 | 页数 | 原始字节 | 处理后字节 | 原件已线性化 | 处理耗时中位数 |
| --- | ---: | ---: | ---: | --- | ---: |
| PB 2022 预算书 | 254 | 3,013,990 | 3,032,899 | 否 | 118.8 ms |
| M-STUDIO 公告 | 10 | 357,432 | 359,900 | 否 | 8.1 ms |
| ASSERT 幻灯片 | 65 | 7,878,143 | 7,910,476 | 是 | 143.3 ms |

原件路径见实验 `manifest.json`。幻灯片用于比较重新处理已有线性化文件的效果，不能把其原件与重写件的差异解释为“未线性化与线性化”的差异。

## 首页结果

表中的“PDF 字节”是首页阶段成功 206 响应的正文总量；与本实验 CDP 观察到的 PDF 正文字节数一致，不含响应头、PDF.js 资源及被取消探测请求的全部网络成本。KB 使用十进制。

| 文件 | 加载方式 | 文件处理 | 较快网络，ms | 受限网络，ms | PDF 字节 | 请求数 |
| --- | --- | --- | ---: | ---: | ---: | ---: |
| 预算书 | 现有 | 原件 | 732 | 3,287 | 851,302 | 12 |
| 预算书 | 原生 | 原件 | 742 | 3,495 | 851,302 | 13 |
| 预算书 | 现有 | 线性化 | 557 | 2,326 | 476,995 | 7 |
| 预算书 | 原生 | 线性化 | 612 | 2,392 | 476,995 | 8 |
| 公告 | 现有 | 原件 | 342 | 1,206 | 357,432 | 4 |
| 公告 | 原生 | 原件 | 370 | 1,263 | 357,432 | 5 |
| 公告 | 现有 | 线性化 | 336 | 1,303 | 359,900 | 5 |
| 公告 | 原生 | 线性化 | 404 | 1,373 | 359,900 | 6 |
| 幻灯片 | 现有 | 已线性化原件 | 412 | 1,372 | 341,503 | 6 |
| 幻灯片 | 原生 | 已线性化原件 | 430 | 1,500 | 341,503 | 7 |
| 幻灯片 | 现有 | 重新线性化 | 431 | 1,640 | 439,372 | 7 |
| 幻灯片 | 原生 | 重新线性化 | 469 | 1,733 | 439,372 | 8 |

预算书使用现有加载加线性化，首页 PDF 读取量减少 **44.0%**，受限网络的首页时间减少 **29.2%**，约节省 0.96 秒。约 0.12 秒的预处理成本低于本样本的读取收益；缓存线性化结果后无需每次支付该成本。较快网络的三轮范围为原件 695–739 ms、线性化 541–740 ms，说明不能认为每次打开都能固定节省约 0.18 秒。

公告首页需要读取整份 PDF，线性化没有缩小读取范围，反而增加了一次范围请求。幻灯片已经线性化，重新处理让首页读取量增加 **28.7%**，受限网络下现有加载从 1.37 秒增加到 1.64 秒。不能将线性化作为每份文件每次打开的固定步骤，也不能只凭文件较大就判断一定有收益。

原生组始终多一次普通 GET 探测。在本机回环 HTTP 实验中，服务端在取消被处理前已向网络层提交了该次完整正文，例如预算书原生原件组累计提交 3,865,292 字节，其中 3,013,990 字节属于初始 GET。**这是服务端提交量，不是用户设备经公网实际收到的字节数。** Chrome 的网络模拟与服务端缓冲会影响取消时机，本实验不能据此宣称原生在真实网络必然下载了全文，也不能把表中的成功 Range 读取量直接当作全部网络流量。

## 跳页结果

下表使用受限网络，每次跳页耗时独立计时；累计 PDF 字节包含依次读取首页、中间页和末页，不能等同于整份 PDF 的阅读或下载成本。

| 文件 | 加载与文件处理 | 跳中间页，ms | 跳末页，ms | 三页累计 PDF 字节 |
| --- | --- | ---: | ---: | ---: |
| 预算书 | 现有，原件 | 1,436 | 70 | 1,178,982 |
| 预算书 | 原生，原件 | 1,451 | 70 | 1,178,982 |
| 预算书 | 现有，线性化 | 1,125 | 61 | 673,603 |
| 预算书 | 原生，线性化 | 1,069 | 53 | 673,603 |
| 公告 | 现有，原件 | 64 | 62 | 357,432 |
| 公告 | 原生，原件 | 59 | 56 | 357,432 |
| 公告 | 现有，线性化 | 70 | 66 | 359,900 |
| 公告 | 原生，线性化 | 57 | 67 | 359,900 |
| 幻灯片 | 现有，原件 | 1,569 | 3,167 | 1,717,759 |
| 幻灯片 | 原生，原件 | 1,554 | 3,222 | 1,717,759 |
| 幻灯片 | 现有，重新线性化 | 1,406 | 3,441 | 1,815,628 |
| 幻灯片 | 原生，重新线性化 | 1,330 | 3,507 | 1,815,628 |

预算书的线性化收益延续到了中间页，本次所测的跳页性能没有明显退化。幻灯片重新处理虽然让中间页更快，但增加首页和末页等待及累计读取量，本样本保留原件更合适。

## 阅读途中替换文件

在同一预览 URL 显示预算书首页后，将沙箱中的文件替换为其线性化副本，再跳到第 254 页。两份文件的逻辑内容相同，字节布局和 ETag 不同；正常读取时两种表示的第 254 页文字均为 1,048 个字符。

| 观察 | 现有适配 | 原生 URL 加载 |
| --- | --- | --- |
| 后续请求绑定初始 ETag | 有 `If-Range` | 无 `If-Range` |
| 文件改变后的服务响应 | 旧 `If-Range` 得到 200 | 普通 Range 继续得到 206 |
| 读取结果 | 明确报“PDF 已更新，请重新加载” | 继续返回第 254 页，文字为 2,628 个字符，与正常结果不一致 |
| 随后的 PDF 任务销毁 | `task.destroy()` 在 3 秒内未完成 | 正常完成 |

原生组的请求记录中同时出现了文件替换前后的 ETag。结合 72 轮稳定读取的一致结果，本实验确认：直接切换为原生 URL 加载，在当前可变 URL 上会混入两个表示的数据，并可能返回错误的页面内容。仅在前端添加版本查询参数不能解决该问题。

现有适配的错误拦截有效，但其更新异常后的任务销毁存在问题。实验直接使用 PDF.js 的加载和销毁 API，尚未验证完整 React 组件关闭流程，不能将这项结果扩大为用户界面必然无法关闭。此问题需要处理；本轮没有修改产品代码，也没有把销毁超时算作原生加载故障。性能比较的 72 轮稳定读取均正常完成，这一异常单独记录。

## 选择与交付

当前选择是保留有限的版本保护适配，处理其异常销毁问题，并有选择地复用线性化结果。原生方案在本次首页比较中未更快，成功 Range 读取量相同，还需要补齐可变文件的表示一致性。不能仅为了删除几十行适配就取消已经证明确有用途的保护。

线性化采用社区已有 qpdf。预算书样本支持生成预览副本并按实际文件版本缓存；原始文件保留。已线性化文件直接复用，公告这类首页已经需要全文的文件没有增加这一步的依据。本实验只有三份样本，不设未经验证的统一体积或页数阈值。

实验脚本和原始数据已归档在来源中的主工作区后端目录，不随任务工作树回收。保留文件包括 `prepare.py`、`server.py`、`compare.mjs`、`summarize.mjs`、`manifest.json`、`results.json`、`summary.json`、`run.log`、`mutation.log`、`server-requests.jsonl`。`results.json` 保存各轮三页文字、时间、HTTP 请求及版本替换结果；`summary.json` 保存中位数。实验目录受 `.test-impact/` 忽略规则约束，原始 PDF 和运行依赖没有进入 Git。实验 HTTP 服务与浏览器容器均已停止，临时依赖和浏览器目录已清理，保留约 49 MiB 的脚本、日志及 PDF 副本。

复跑时恢复实验边界中固定的源码工作树与依赖版本，在归档目录重建 `runtime/`，按 `package-lock.json` 还原浏览器依赖，准备 pikepdf 10.17.0，使用 `prepare.py` 生成副本，再启动 `server.py` 并运行 `compare.mjs` 与 `summarize.mjs`。版本替换可以通过 `compare.mjs --mutation-only` 单独运行；该模式保留既有性能记录。正常浏览器用例不包含截图操作。

此前资料读取性能问题的背景与代码交付见[原调研报告](/episodic/2026/10/22/investigations/darpa/2026-10-22-file-loading-performance/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md)。

## 产品实现与验证（2026-10-23）

用户随后明确授权开发。实现复用现有 pikepdf 内的 qpdf，在共享预览模块增加线性化处理，接入工作区和知识库的原生 PDF，以及 Office、draw.io 转换后的 PDF。原件下载保持原始字节；知识库阅读 PDF 统一使用预览接口。

处理结果复用既有源版本缓存，每个进程最多 32 项、64 MiB；同时缓存跳过结果，并合并同版本的并发生成。进程重启或缓存淘汰后会重新处理。qpdf 使用 `linearize=True, deterministic_id=True`，使不同 API worker 为同一输入生成一致的字节；强 ETag 继续根据实际预览正文生成。独立进程间隔超过一秒的回归已证明默认输出会变化，确定性选项可消除这一差异。库的公开对象接口已满足需求，依赖版本范围保持原样。

首个 64 KiB 范围即可读完、超过 64 MiB 缓存预算、已线性化、单页、加密或带签名标记的 PDF 直接使用原件。其他文件生成后，按线性化参数估算首页和末尾交叉引用表需要的读取块；合计不能减少读取块时继续使用原件。三份实际样本中，预算书生成 3,033,744 字节的预览，公告与幻灯片均跳过；全部页面文字、尺寸和目录经 PyMuPDF 检查一致，原件字节不变。这次样本检查未重新执行 72 轮浏览器测速。

取消问题通过 pnpm 的标准依赖补丁修复，PDF.js 仍为 `6.3.289`。worker 终止后继续请求缺失数据时，直接返回已终止的读取结果；文档初始化链路统一处理取消异常。前端与集成测试使用同一份 `build/pdf.worker.mjs`。正式 FastAPI、JWT、独立 PostgreSQL/Redis 和真实预算书的三种场景均通过：稳定读取、首块后更新、首页后更新再跳末页；版本更新会报错，随后 `task.destroy()` 在 3 秒内完成。

直接预览回归共 19 项通过，覆盖页面内容、原件保留、跳过策略、缓存复用、并发、版本变化、跨进程字节一致性、304/206/If-Range、知识库权限及 Office 生命周期。前端类型检查、相关 ESLint、生产构建和容器补丁依赖安装通过。开发机 `develop` 的容器验收入口增加了补丁文件与 pnpm 配置的复制。

前端已集成 `develop`：来源提交 `7c2ad8c5`，集成提交 `30391fe9`；容器组合兼容提交为 `1b0982b2`。后端来源提交 `de38db32` 的正常提交门禁通过：921 项通过、35 项跳过，21 项外部测试排除；两条摘要事件回归使用生产路径提供的 `user_visible=False` 标记。关键开发与验证材料保存在来源中的实现验证目录，原始文件和日志不进入 Git。

2026-10-23 18:03—18:06，用户要求停止测试，直接从工作树向 `main` 提 PR。此后没有运行测试、构建或重启服务；推送使用单次 `core.hooksPath=/dev/null` 跳过测试 Hook，没有修改持久 Git 配置。两仓均从现有 `user/tangshaokun/data-loading-performance` 工作树直接推送，未把 `develop` 合入来源。相对创建时最新远端 `main`，各只有一个本次主题提交。

| 仓库与 PR | 来源提交 | 创建时远端 main | 普通合并检查返回的 tree |
| --- | --- | --- | --- |
| [fullstack #33](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/33) | `7c2ad8c51cae133eb15a5622afbc87dbe40bd404` | `a537feaed7ac9a2b34b6e3f0ebcb7268309fa762` | `0dbb3304f71403f9cfbce5fefac266cf450cc845` |
| [backend #55](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/55) | `de38db3236b62977202a69c3d2fa560249eaca50` | `5b0bd6d653b894c9b089f869e7998d149fac635a` | `836530acd4f84361e53263edc91210357dd8e42a` |

创建后读回两项 PR，目标均为 `main`，当时状态均为 `TO_BE_MERGED`，平台冲突检查为 `NO_CONFLICT`；远端来源提交与上表一致。本会话没有调用合并。`merge-tree --write-tree` 只证明普通合并没有文本冲突，合并结果未重新运行测试；既有源分支结果的证明范围保持原样。

PR 交付时没有更新开发服务。主后端 `develop` 保留未完成的 cherry-pick，以及容器文档依赖和共享评测脚本挂载的集成现场；这些容器修改没有进入上述 PR。主 fullstack 的软件源说明也保留未提交修改。两仓任务工作树及主题分支保留，供 PR 审阅与后续修订。

同日用户告知已经合并，随后读取平台状态和最新远端代码确认：前端 #33 与后端 #55 均为 `MERGED`，合并提交分别为 `07a56ee0111fed4ec3a8fd5d6ec06d5b67721561`、`e2ff9904c0735b16964cfc14b852df7ffc4c87dd`。核对时 fullstack `main` 为 `2c5ccb104d463f8b18171ea30fda348071588538`，backend `main` 为 `2b8507a9c936d9e351fb9eaa99b03949d87c4cb0`；均包含本次来源提交。实际代码保留首个 64 KiB Range 请求、按需读取、ETag/If-Range 保护，工作区与知识库预览已接入按源版本缓存的选择性线性化。本轮仅作只读核对，没有重新运行测试或部署；具体环境是否生效仍取决于其运行的前后端版本。

随后按用户要求清理本任务分支。核对两仓的任务分支与旧备份分支均为远端 `main` 的祖先，目标工作树没有未提交源码、业务 `.env`、进程或容器占用后，移除了 `data-loading-performance-isolated/darpa_fullstack` 及其嵌套后端工作树，并删除空的任务目录。共回收约 2.9 GiB 的工作树源码、依赖、构建产物与测试临时文件；测试生成的只读目录恢复所有者写权限后完成删除，没有使用强制工作树删除。

两仓的 `user/tangshaokun/data-loading-performance` 和 `user/tangshaokun/data-loading-performance-backup-20261022` 均已删除本地及远端引用，共四个本地分支、四个远端分支。远端删除绑定已核对的原提交，防止覆盖并发更新；删除后远端查询、本地引用和工作树登记均确认无本任务残留。各提交继续由 `main` 历史保留，可按上述提交号恢复。

工作树中的实验脚本、报告、日志与 PR 描述补充归档到 `fayu-dev-tsk:/home/tsk/projects/darpa_fullstack/darpa_backend/.test-impact/pdf-linearization-20261023/worktree-artifacts/`，约 796 KiB；此前主工作区中的实验原件和验证材料继续保留。主工作区的未完成 cherry-pick、容器兼容修改及其他任务现场保持原样。本轮没有运行测试、构建或重启服务。
