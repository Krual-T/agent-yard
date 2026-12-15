---
type: Note
title: AI4SS 文件清理与预览问题
description: UI问题18、19、24：临时示例清理、成果Not Found与预览工具栏
tags:
- wiki-curation
status: draft
generated:
  by: agent:jarvis
  at: "2026-12-15T20:22:15+08:00"
sources:
- id: original-record-1
  resource: git://lifekernel/cabc4621e8e9e089c6c5e082abdcc20068530891/wiki/projects/datgs/ai4ss-ui-issues.md
  author: project:lifekernel
---

# AI4SS 文件清理与预览问题

相关入口：[AI4SS UI 问题记录](/semantic/entities/projects/datgs/ai4ss-ui-issues.md)。

## 18. 清理临时示例文档与首页演示数据（2026-10-31）

本人指出项目目录中的研究方案、阶段分析、成果草稿已可移除，要求查找其余示例一并清理。此要求更新10月29日为验收预览临时加入示例的安排。

[PR1320](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1320)从`origin/develop@15ae5114885699f8fe5c81cbc80084286b7aab02`独立交付，来源`fa8e5b360637efebe7c1a409e05ee31ac6fdadb9`，开发机工作树为`fayu-dev-tsk:/home/tsk/projects/datgs/worktrees/datgs-frontend/ai4ss-remove-examples`，分支`user/tangshaokun/ai4ss-remove-examples`。空间3份示例、项目3份示例和首页日历热点、趋势图、综述、待办、推荐选题、领域动态6张硬编码卡片均移除，删除示例正文、注入及预览分支、专用字段和无用样式。研究线索保留“暂未开放”提示；知识库、项目工作区、阅读及下载继续使用现有真实接口，无数据、未选择对话及读取失败各保留对应状态。没有删除业务文件；被移除的前端示例仍可从Git历史恢复。

80个不同回归场景通过：AI4SS应用27项、页面组件4项、知识库9项、空间原件阅读2项，项目目录状态和交互29项，真实Reader9项。原来依赖示例的场景已改为知识库文档及真实Reader，覆盖分页、跨空间清理、目录失败重试、真实文件切换、无对话及空目录。初次空间原件场景失败于jsdom的Blob缺少text方法，改用支持该接口的测试Blob后两项通过，产品阅读代码未为此改动。最后专项类型检查10.42秒通过；正式`NEXT_PUBLIC_SERVER_URL=/api yarn build:customer ai4ss`构建202.58秒通过，日志位于开发机`.dev/ai4ss-remove-examples-{tests,reader,workspace,real-reader,typecheck,build}.log`。本轮浏览器没有可用连接，未做视觉复验，自动测试使用接口夹具。

本人随后要求合并两份PR。PR1320在原任务树普通merge同步已含视觉PR1318和中文提示PR1319的`develop@28935eba`，最终来源`08a146e33906afedd8636533399d8ba537f14dc3`；自动合并的应用、文件目录和样式差异经实读，无新增兼容修补。最终99项不同选测通过：应用／组件／知识库／真实空间阅读及研究发起61项、项目工作区29项、真实Reader9项；类型检查10.31秒、正式AI4SS构建136.83秒通过。日志位于开发机`.dev/ai4ss-pr1320-merge-{tests,workspace,reader,typecheck,build}.log`，未新增浏览器复验。

PR1320以普通merge合入`569d6905831a02c9ed4d66d5f533798c33f9acd7`，云效确认`MERGED`，合并结果与已测最终来源无文件差异。两个原任务树与合入工作树在核对无未提交内容、进程或容器占用后已回收，分支及提交保留。本人随后要求重新部署5000，两份修改已于23:30更新原实例，页面、18个静态资源、API代理及公网入口核验通过；版本、构建与恢复位置统一见[当前部署](/semantic/entities/projects/datgs/ai4ss-frontend-components.md#空间项目管理与视觉统一当前)。

## 19. 打开成果文件显示Not Found（2026-10-31）

本人提供“蓝藻水华遥感语义分割选题规划.md”的截图：点击交付链接后左侧文件页签已经打开，正文区域显示`Not Found`。10月31日实读前端`WorkspaceFileReader`与`api.ts`，其正文请求为通用`/preview`；5006对应路由实测404，既有`/download`路由对未认证请求返回401。当时后端尚未包含F1，错误由预览接口未部署触发；11月1日部署与图片复验见本节末尾。

复用开发机`fayu-dev-tsk:/home/tsk/projects/datgs/worktrees/datgs-backend/workspace-file-delivery`、分支`user/tangshaokun/workspace-file-delivery`及[PR933](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/933)。来源`18a66fe8d7e2de04b43eb45cc9b40c0ce9cdcdb1`普通merge同步`origin/develop@6d8479b5f77656fa49c4dd125ffb5e2b7b9dd62e`，解决应用装配与两份CHANGELOG冲突；CORS保留文件范围、ETag、报告版本和Retry-After。主机未登记Markdown MIME导致原件下载合同测试失败，现对Markdown明确返回`text/markdown`。下载名测试改为解析Content-Disposition后验证attachment和文件名，兼容标准的filename/filename*两种表示。

本轮59个不同场景通过：文件目录、原件、预览、Range和路径边界39项，转换、写作消费者与发布失败20项。首轮39项中38通过、1失败；修复MIME后补测17项全部通过，与保留结果合并为39项，未重复累计。补测47.89秒，转换补验94.96秒。新增中文Markdown/TXT × preview/download场景使用正式应用、隔离PostgreSQL/Redis和临时文件，验证完整UTF-8正文、前端version参数、同项目跨任务共享、跨项目和无关用户拒绝。转换使用真实Pandoc、PDF引擎、LibreOffice或draw.io Docker。独立静态复核无阻塞；正常提交静态门禁通过，保留既有可读性warning。准确测试入口和既有取消清理证据在PR正文维护。

本轮没有修改前端或环境，没有合入PR或启停5000/5006。PR继续保留候选状态，原工作树供后续修订和部署验收使用；共享服务更新按开发协作规则等待本人确认。部署后仍需在原会话点击该文件验证实际显示；F2工具引用与交付持久化继续独立后置。

### PR933旧客户端兼容审查（2026-11-01）

本人要求审查PR933的改动及其对旧客户端的影响。核查固定在开发机原工作树的`18a66fe8d7e2de04b43eb45cc9b40c0ce9cdcdb1`，目标为`develop@6d8479b5f77656fa49c4dd125ffb5e2b7b9dd62e`；云效状态为`UNDER_DEV`，无冲突。共33个文件，主要新增通用预览、显式`partial`读取、`md-bundle`图片包、本地图片导出、Office/draw.io预览和文件描述符访问；转换与取消清理也有共享代码改动。此次审查发现两项P2兼容回归，建议修订后再合入，前一轮59项结果继续保留其原验证范围。

| 发现 | 触发与影响 | 依据与建议 |
| --- | --- | --- |
| 旧Markdown导出受资源包校验影响 | 文档含CSS `url()`、外链stylesheet或`srcset`时，原PDF导出成功，新版返回422。DOCX沿用同一资源收集入口，也受该校验约束 | `workspace/resources.py:50`在`images_only`过滤前拒绝这些HTML，旧下载经`service.py:748`进入收集器。将显式资源包限制与普通导出对无关HTML的处理分别落实，保留本地资源授权及隔离 |
| macOS本地后端原件传输失败 | 原件下载及不转换的预览固定打开`/proc/self/fd/N`；macOS默认无该路径，GET响应可能在发出200/206后中断正文传输。README仍支持macOS本地开发 | `service.py:1259`及Starlette实际文件打开链路；旧版使用真实文件路径。需要可跨平台读取已校验文件描述符的响应实现。此次为静态确认，未做macOS实机测试；Office转换在macOS明确失败也已记入候选文档 |

旧前端读取合同核查于`datgs-frontend@569d6905`，并对照9月23日旧版：聊天`chatApiService.ts:289`不传`partial/offset/limit`，消费原有JSON及base64；写作`writeService.ts:776`使用`offset/limit`与固定阶段ID，`WriteContainer.tsx:1055`继续使用`format=docx`和中文文件名。后端保留旧路由、文件ID算法、写作映射、默认读取及格式别名，常规旧聊天和写作调用匹配。Markdown MIME改为`text/markdown`，无格式或`format=md`仍下载原件。审验报告、消息导出等其他共享消费者默认未开启新增转换隔离。

本轮在临时合成Sandbox中，以目标分支的`WorkspaceService`实现与候选公开服务方法对照，使用真实Pandoc/XeLaTeX：Markdown、TXT、JSON、PNG、PDF五类默认读取除Markdown MIME外响应字段值一致；普通Markdown两版PDF均200且包含正文；CSS `url()`、stylesheet、`srcset`三个样例目标均200并包含正文、候选均422。对照使用候选工作树的共享依赖，没有启动HTTP或浏览器，也没有验证真实旧客户端全旅程。复现脚本留在本机会话临时目录`/tmp/datgs-pr933-review.Y8zIXJ/review_legacy.py`，不作为长期运行入口。既有59项未重复运行；本轮结果按上述对照分别记录。

旧Workspace的DOCX/PDF导出和演示文稿预览新增`bwrap`及用户命名空间要求；开发、测试、生产宿主均能定位`bwrap`，本轮真实转换只在开发机运行。`publish_artifact`未取得URL时改为失败并跳过旧registry，有效OSS发布合同保留。当前审查未修改后端或前端源码、合入PR、发布评审评论或启停服务。

#### 11月1日修订结果

本人确认保留`preview`和`presentation-preview`两个接口，并授权按[Markdown与样式要求](/semantic/entities/projects/datgs/frontend-architecture-and-variants.md#文件与无需-oss-的交付2026-10-28)修订。开发机原工作树提交`c238ccd0b1eb7faf5ce89414dee216612d31f649`已推送PR933；推送前重新抓取，目标仍为`origin/develop@6d8479b5`。修复图片采集器在`images_only`过滤之前拒绝CSS、stylesheet和srcset的错误；这些装饰继续交由原转换流程处理，实际本地图片仍校验公开范围、路径和授权。

`md-bundle`已改为上传本地图片并返回改写URL的`.md`，复用现有发布能力、根会话图片key及完整性合同；不修改原稿。旧客户端默认读取、原件/`md`和`docx/word/pdf`调用保留。PNG、SVG及使用非标准扩展名的PNG下载后再次导出Word均通过；SVG回读允许既有图片key，并将已安装的`rsvg-convert`纳入转换隔离的只读挂载。表格和题注的相关Word属性与DARPA公开服务产物对照一致，脚注后处理不再重复覆盖这些样式。

本次分组验证：Workspace交付、预处理和发布合同54项；旧HTTP文件接口、图片导出及API合同29项；旧装饰文档DOCX/PDF及非法图片12项；Word样式、引用、配置、Pandoc及审验报告38项，分别通过。旧消息导出和图片回读另27项通过；三种图片的Markdown→Word场景全部通过，SVG首轮失败修复后单独补测。分组存在交集，不累计总数。OSS使用内存存储；转换使用真实Pandoc、XeLaTeX和bwrap。正常提交静态门禁通过，具体入口与既有59项证据范围在PR正文维护。

Linux部署下，Mac浏览器沿用同一HTTP合同；转换仍要求服务端具备`bwrap`及可用用户命名空间。前述macOS本地后端的原件响应问题尚未修复。真实OSS和目标实例原会话点击仍待验收；后续环境准备与合入状态见下节。

#### 11月1日test环境与合入

本人明确要求准备DATGS test环境后合入PR933。目标为`datgs-backend-test:/root/datgs-backend`，实机系统为Alibaba Cloud Linux 3。原有`bwrap 0.4.0`及用户命名空间可用，未修改内核配置；`uv sync`负责Python依赖，外部转换工具另行安装。本轮保留运行中的Python环境和应用源码，系统环境准备如下：

- `/usr/local/bin/pandoc`安装与开发机相同的3.8.2静态程序；通过DNF事务16新增XeLaTeX、xeCJK、LaTeX所需包、librsvg2-tools和poppler-utils，共205个新包。
- 从测试机仓库现有字体安装宋体到`/usr/local/share/fonts/datgs/simsun.ttc`并更新字体缓存。
- 发行版缺少`ctexhook.sty`，安装开发机已使用的CTEX 2.5.10文件到`/usr/share/texlive/texmf-local/tex/latex/ctex/`。Pandoc图片alt参数触发旧graphicx的keyval错误，从LaTeX官方release-2021-11-15源码生成标准graphicx 1.2d，安装到同一TEXMFLOCAL的`tex/latex/graphics/`，保留发行版原文件；更新TeX索引并生成xelatex格式。

以来源`c238ccd0`的候选代码及临时本地资源，通过公开转换器方法在真实bwrap隔离中验证：Word含中文、PNG、SVG、三线表和9pt题注；PDF含中文、两类图片、表格和脚注；原有LibreOffice完成DOCX隔离预览，全部通过。脚本、候选副本、安装日志和文档产物在`/tmp/datgs-pr933-runtime.NJE4g9/`，最终结果见`verify-runtime.log`。这轮没有向真实OSS写入，也没有验证目标业务会话的HTTP下载全旅程。6007主进程PID保持`1529243`，`/openapi.json`返回200；部署目录仍为`6d8479b5`，应用代码未部署或重启。

PR没有Git合并冲突。原标题带WIP，移除后云效转为`UNDER_REVIEW`，合并API仍返回405；随后在独立合并树普通`--no-ff`合并并正常推送，最终`develop@16070afa4becfefdd7ec681241d309331d730127`，云效确认`MERGED`。结果与已测来源无文件差异，保留此前回归范围；后端新版本部署独立执行。

核对两个任务工作树没有未交付内容、运行进程或容器挂载后，已回收开发机`workspace-file-delivery`和`pr933-merge`；原主题分支与提交保留，可从已合入来源恢复。忽略目录中仅有虚拟环境、工具缓存和旧路径残留的字节码。

#### 11月1日5006部署与图片复验

本人提供线程`6b548747-8b84-4b78-ab4c-c0100f77611d`中的图片预览URL，再次确认运行中的5006仍为旧集成版本，OpenAPI仅有原件下载和PPT预览，通用`/preview`返回`404 {"detail":"Not Found"}`。本人随后明确要求“切最新代码并重新部署然后清理后端没用的worktree”。后端现已更新并完成启动，准确来源、进程、日志和配置保持情况统一见[当前部署](/semantic/entities/projects/datgs/ai4ss-frontend-components.md#空间项目管理与视觉统一当前)。

11:46:11在本人原有Chrome页面点击文件预览“重试”，相同文件`wf_71659b396c978289d5afd4d9bbe97a4dd899b981e4e63cead6a794b7280ab32a`、原version参数的请求返回200，`image.png`实际解码为1116×570并显示。匿名请求现返回401，鉴权仍生效；本轮验证使用已有登录，没有重发研究消息。截图：[恢复后的图片预览](/home/Shaokun.Tang/.codex/visualizations/2026/11/01/01a1952e-355a-7bb2-99a1-b224fa8ff15a/ai4ss-image-preview-restored.png)。

后端工作树清理共回收1棵：`worktrees/datgs-backend/nanwang-develop`干净、HEAD等于远端`origin/nanwang/develop@7f984e34`，没有未跟踪数据、进程、容器或服务引用，已通过`git worktree remove`正常回收，分支与提交保留。其余4棵保留：`agent-input-control`有12个未推送文档提交；`agent-runtime-todos`有1个未推送提交；`ai4ss-sandbox-layout`仍有另一任务的开发改动和测试；`nanwang-direct-writing`含环境与运行数据，并被容器、用户服务引用。本轮没有丢弃这些成果或运行配置。

## 24. 文件预览工具栏图标与样式（2026-11-02）

本人用红框标出文件预览右上角的下载、下拉、关闭及收起操作，反馈“不太好看”，要求探索其他图标和UI样式。

Jarvis制作了[四种局部对照稿](/home/Shaokun.Tang/.codex/visualizations/2026/11/02/01a19aa9-8627-7e51-af53-c31ec5bb86b7/ai4ss-toolbar-directions.html)：轻量文字式、紧凑胶囊式、纯图标分组式、文件页签式。延续白色界面、浅灰阅读区与少量品牌红；下载入口合并下拉提示，收起与关闭分开表达。候选图标包括`Download`、`ArrowDownToLine`、`FileDown`、`PanelLeftClose`、`ChevronsLeft`和`X`。

本人随后明确倾向轻量文字式，并要求去掉标题下方常驻的“交付区 / 选题规划”；文件位置改为悬停左侧文件页签或顶部文件标题时展示，两处可以同时保留。本人不喜欢`PanelLeftClose`收起图标，要求更换。

[轻量文字式细化稿](/home/Shaokun.Tang/.codex/visualizations/2026/11/02/01a19aa9-8627-7e51-af53-c31ec5bb86b7/ai4ss-toolbar-refined.html)去掉常驻路径，两处悬停均展示完整文件位置；提供双折线`ChevronsLeft`、箭头靠左边界`ArrowLeftToLine`、单折线配“收起”文字三种候选，收起后保留左侧文件页签。本人随后以“就是这样，开始改”确认当前细化稿，实施采用默认的双折线收起。

本人继续提供下载菜单参考图，明确要求沿其布局并使用AI4SS品牌色：菜单依次为Markdown（`.md`）、“Word / PDF 引用”开关、Word（`.docx`）和PDF（`.pdf`）。细化稿据此采用白底浮层、左侧文档图标与右侧格式后缀，开关开启态、悬停及键盘聚焦高亮使用品牌红`#e7505d`；引用开关的交互状态只影响Word／PDF的示意选择。本人随后指出圆角应与整体界面协调、当前菜单过圆；细化稿将菜单外框由17px收紧到8px，内部选项及工具栏按钮统一4px，预览外框同步8px。

已在开发机独立主题分支`user/tangshaokun/ai4ss-file-toolbar`实现并提交[PR1330](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1330)，来源`7866ab88eff50398ba565e206e3c270008cc6117`，基线与目标为`develop@9b9caa41`。标题下方常驻路径移除，标题与文件页签通过原生悬停提示展示完整位置；下载合并为文字按钮，右侧依次为双折线收起与关闭。菜单采用上述品牌色及8px／4px圆角，引用开关贯通现有`include_footnotes`接口，仅作用于Word和PDF，并在菜单底部分组保留Markdown（含图片）。一并修复菜单内Esc经React Portal事件冒泡连带收起预览的问题，关闭菜单后恢复下载按钮焦点。

76项相关回归、`yarn typecheck:ai4ss`及正式AI4SS构建通过，最终构建109.79秒，保留既有policy-simulation的Arco图标导出警告。真实AI4SSApp浏览器夹具使用合成数据，验证8px外框、4px选项、`#e7505d`开关及高亮、Word关闭引用与PDF开启引用的实际请求参数、820px面板与355px视口布局、Esc仅关闭菜单、收起保留页签及关闭返回项目目录。尚未合入或部署。

11月3日补记：云效已确认PR1330为`MERGED`，来源已包含在最新develop，并随本轮5000部署上线；实际版本及核验见[当前部署](/semantic/entities/projects/datgs/ai4ss-frontend-components.md#空间项目管理与视觉统一当前)。上段保留原交付时点的验证记录。
