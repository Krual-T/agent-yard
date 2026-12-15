---
type: Performance Experiment
title: DARPA PDF 加载对照：原生、现有适配与线性化
description: '72 轮 PDF 对照显示，现有 Range 适配能防止阅读中混入不同文件版本，选择性线性化可让预算书在受限网络下的首页等待缩短约 0.96 秒。预览缓存与取消修复已通过前端 #33、后端 #55 合入 main，本次未部署。'
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/22/investigations/darpa/2026-10-22-file-loading-performance/PDF%E5%8A%A0%E8%BD%BD%E5%AF%B9%E7%85%A7%E5%AE%9E%E9%AA%8C.md
  title: DARPA PDF 加载对照：原生、现有适配与线性化（重写前全文）
- resource: "conversation://codex/01a16619-3780-70d0-970f-b15e2b68e1a9"
  title: "DARPA PDF 加载对照：原生、现有适配与线性化 · owner-request"
- resource: "ssh://fayu-dev-tsk/home/tsk/projects/darpa_fullstack/darpa_backend/.test-impact/pdf-comparison-20261023/"
  title: "DARPA PDF 加载对照：原生、现有适配与线性化 · experiment"
- resource: "git://darpa_fullstack/0b8ff178e60321caf9574a131b11043413b89831"
  title: "DARPA PDF 加载对照：原生、现有适配与线性化 · frontend"
- resource: "git://darpa_backend/4228b0c8ec51d6e1481bdf208bd05e3c2b9222a3"
  title: "DARPA PDF 加载对照：原生、现有适配与线性化 · backend"
- resource: "https://mozilla.github.io/pdf.js/api/draft/module-pdfjsLib.html"
  title: "DARPA PDF 加载对照：原生、现有适配与线性化 · pdfjs-api"
- resource: "https://qpdf.readthedocs.io/en/stable/cli.html#option-linearize"
  title: "DARPA PDF 加载对照：原生、现有适配与线性化 · qpdf"
- resource: "https://pikepdf.readthedocs.io/en/stable/api/main.html"
  title: "DARPA PDF 加载对照：原生、现有适配与线性化 · pikepdf"
- resource: "ssh://fayu-dev-tsk/home/tsk/projects/darpa_fullstack/darpa_backend/.test-impact/pdf-linearization-20261023/"
  title: "DARPA PDF 加载对照：原生、现有适配与线性化 · implementation-validation"
- resource: "git://darpa_fullstack/7c2ad8c51cae133eb15a5622afbc87dbe40bd404"
  title: "DARPA PDF 加载对照：原生、现有适配与线性化 · frontend-implementation"
- resource: "git://darpa_backend/de38db3236b62977202a69c3d2fa560249eaca50"
  title: "DARPA PDF 加载对照：原生、现有适配与线性化 · backend-implementation"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/33"
  title: "DARPA PDF 加载对照：原生、现有适配与线性化 · frontend-pr"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/55"
  title: "DARPA PDF 加载对照：原生、现有适配与线性化 · backend-pr"
---

# DARPA PDF 加载对照：原生、现有适配与线性化

10 月 23 日，少坤要求实测 DARPA 现有 PDF 加载适配、PDF.js 原生 URL 加载和线性化的差别。我在沙箱用三份真实 PDF，对两种加载方式、两种文件表示和两档网络各跑三轮，共 72 轮。首页计时从发起加载到画面和文字就绪，取三轮中位数，不含登录、页面启动和 PDF.js 首次下载。

### 哪些文件值得线性化

两种加载方式都用 `pdfjs-dist@6.3.289`，读取相同文件时成功的 Range 响应正文总量相同，原生方式多一次普通 GET 探测，首页没有更快。

在 5 Mbps、100 ms 延迟下，254 页的 PB 2022 预算书经 qpdf 线性化后，现有适配读取首页从 12 次请求降到 7 次，正文从 851,302 降到 476,995 字节，耗时从 3,287 降到 2,326 ms。预处理约需 119 ms，跳到中间页也更快。10 页的 M-STUDIO 公告仍须读取全文。65 页的 ASSERT 幻灯片原本已线性化，重写后首页读取量反增 28.7%。

### 为什么保留版本保护

预算书首页打开后，我在同一 URL 换入内容相同、字节布局不同的副本。原生加载混用了两个 ETag，第 254 页正常应有 1,048 个字符，却读出 2,628 个。现有适配通过 `If-Range` 检出更新并提示重新加载，但 `task.destroy()` 等了三秒仍未结束。

少坤授权开发后，我保留首个 64 KiB Range 和版本检查，用 pnpm 补丁修复 PDF.js 终止后仍请求数据的问题。正式鉴权环境下，稳定读取和两种途中更新场景均通过，更新后任务可在三秒内销毁。

工作区、知识库及 Office、draw.io 转换预览共用 pikepdf 内的 qpdf，下载保留原件。已线性化、单页、加密、带签名、首块可读完或超过 64 MiB 的文件直接跳过，其他文件仅在预计减少读取块时采用副本。按源版本缓存，每进程最多 32 项、64 MiB，确定性输出让不同 worker 生成一致字节。

19 项预览回归通过。随后少坤要求停止测试，直接从工作树提 PR。少坤告知已合并后，我确认前端 #33、后端 #55 均进入 `main`，合并提交为 `07a56ee0`、`e2ff9904`。合并后未复测或部署。任务及备份分支、两仓工作树已清理，回收约 2.9 GiB。

延伸阅读　[DARPA 资料与文件读取性能：盘点、修复与验证](/episodic/2026/10/22/investigations/darpa/2026-10-22-file-loading-performance/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md)

[《DARPA PDF 加载对照：原生、现有适配与线性化》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/22/investigations/darpa/2026-10-22-file-loading-performance/PDF%E5%8A%A0%E8%BD%BD%E5%AF%B9%E7%85%A7%E5%AE%9E%E9%AA%8C.md)
