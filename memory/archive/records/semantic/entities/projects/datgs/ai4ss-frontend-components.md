---
type: Design Draft
title: AI4SS 前端页面与组件约定
description: 前端页面与组件约定及历史；5000／5006的当前部署来源统一见对话与搜索页
tags:
- work
- datgs
- ai4ss
- frontend
- components
status: draft
generated:
  by: agent:jarvis
  at: '2026-11-11T16:40:33+08:00'
sources:
- id: before-organization-20261106
  resource: git://lifekernel/cabc4621e8e9e089c6c5e082abdcc20068530891/wiki/projects/datgs/ai4ss-frontend-components.md
  author: project:lifekernel
  title: 拆分前原文及完整来源
---

# AI4SS 前端页面与组件约定

## 记录导航

5000当前AI4SS构建及访问验证见[11月11日重新部署](/semantic/entities/projects/datgs/ai4ss/ui/conversation-and-search.md#11月11日5000恢复ai4ss客户构建)，5006当前来源及Celery关闭状态见[同日后端部署](/semantic/entities/projects/zhuanbao-writing-agent-team.md#11月11日开发机部署与celery排查)；此前main撤回及恢复部署保留在[历史记录](/semantic/entities/projects/datgs/ai4ss/ui/conversation-and-search.md#main撤回恢复部署与develop重提)。下方页面调整、展示核查及部署内容保留历史；10月的交付与验收见[部署历史](/semantic/entities/projects/datgs/ai4ss/frontend-deployment-2026-10.md)，组件合同与命名见[组件设计依据](/semantic/entities/projects/datgs/ai4ss/frontend-component-design.md)。UI反馈按[问题入口](/semantic/entities/projects/datgs/ai4ss-ui-issues.md)查找，各历史部署只对应其记录时间。

## 2026-11-01 Dashboard mock恢复与工作区侧栏简化

本人要求恢复Dashboard的mock。此前PR1320清理临时示例时，提交`fa8e5b36`同时移除了首页六张研究线索卡片及样式，页面因此只显示“研究线索暂未开放”。本轮按当前要求恢复原来的热点日历、热词趋势、自选命题跟踪、我的待办、推荐选题和领域动态，保留“示例数据”标记与固定示例日期；最新项目继续使用真实接口。空间／项目的示例文档清理安排保持原状。

本人同时询问首页与项目里的“空间工作区”有何区别。源码`AI4SSApp.tsx`的两处目录都复用`SpaceWorkspace`，传入同一个`research.domain`、`research.projects`和创建／打开回调；项目页的“空间”仍展示当前空间下的所有项目，旁边“项目”页签展示当前项目的文件。两处目录的展开状态各自保存在组件实例中。

本人随后明确要求开始修改，已在同一PR落实以下约定：

- 去掉可见的“空间工作区／项目工作区”灰色眉题。空间名保留为普通固定标题，取消它作为外层可收起节点的设计；“空间资料／我的项目／知识素材”三组直接展示，各自折叠。
- 项目面板不再重复显示项目名，直接从文件目录开始；收起按钮放在右上角，不保留整行标题占位。项目名继续由右侧研究页头展示，文件预览仍保留文件名和路径。
- 首页与项目内空间目录中的项目入口统一使用红色文档图标。上传区沿用各自既有呈现，尚未要求统一。

| 调整后的呈现（PR1323已部署） | 首页 | 项目里的空间页签 |
| --- | --- | --- |
| 导航与布局 | 大Logo、空间／对话切换，固定空间名下直接展示三组目录 | 窄竖栏与可收起、拖宽的内容面板，固定空间名下直接展示三组目录 |
| 上传区 | 图标配“添加空间资料／上传功能即将开放” | 浅色大块上传区，显示“文档上传待接入” |
| 项目图标 | 红色文档图标 | 相同红色文档图标 |
| 数据与业务操作 | 当前空间的资料、项目及创建／打开入口 | 与首页使用相同数据和操作 |

开发位置为`fayu-dev-tsk:/home/tsk/projects/datgs/worktrees/datgs-frontend/ai4ss-dashboard-mock`，来源分支`user/tangshaokun/ai4ss-dashboard-mock`，基线`origin/develop@e85c6a67`。mock恢复提交为`c5aa49f3`，侧栏修订提交为`c0aceb4d9c8f11b62d64641a01131851daee2e6c`；已推送并更新[PR1323](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1323)。本人完成合并后明确要求“直接部署”，云效已确认为`MERGED`，合入`develop@40a54d23d26843982a2974587086acd2842594a3`，合并结果与已验证来源无文件差异；11月1日10:09已更新原5000实例。

最终版本的六个既有测试文件共67项回归和`yarn typecheck:ai4ss`通过。浏览器使用原有模拟接口夹具确认六张卡片、三组直接目录、两处相同的SVG文档图标与红色，面板收起重开、项目文件打开关闭及首页往返草稿保留正常；CSS视口1455／691／291px下目录首行与收起按钮无重叠、页面无横向溢出，控制台无error。mock卡片窄屏两列／单列布局在恢复阶段已验证。正式AI4SS构建197.76秒通过，页面与18个JS／CSS资源逐文件匹配，API代理和公网入口验证通过；部署详情见[当前部署](#空间项目管理与视觉统一当前)。本轮没有运行真实后端研究任务。临时测试服务、隧道及前端任务工作树已回收，远端分支与提交保留。

截图均来自模拟接口夹具：[首页](/home/Shaokun.Tang/.codex/visualizations/2026/11/01/01a194b8-ccc7-78a2-9229-7792d7134042/workspace-home.png)、[项目内空间目录](/home/Shaokun.Tang/.codex/visualizations/2026/11/01/01a194b8-ccc7-78a2-9229-7792d7134042/workspace-space.png)、[无重复标题的项目目录](/home/Shaokun.Tang/.codex/visualizations/2026/11/01/01a194b8-ccc7-78a2-9229-7792d7134042/workspace-project.png)。

## 2026-11-01 图片、表格与HTML展示核查

本人询问AI4SS是否遵循DARPA的HTML图表格式。设计前在开发机只读核对AI4SS前端`e85c6a67`、5006对应后端`f6326c45`，对照DARPA前端`f7f211ef`与后端`2c2317f8`。当时对话与项目Markdown预览已经具备同样的HTML渲染能力，生成规范和空间资料预览存在缺口。后续PR959与PR1325已接通生成规范、空间HTML预览和题注反馈，并已部署；当前机制见[中文布局及HTML图表实施记录](/semantic/entities/projects/datgs/ai4ss-sandbox-layout-and-html-export.md)。下表保留设计前的核查依据。

| 环节 | 当时机制与依据 |
| --- | --- |
| 对话正文 | `src/agent-conversation/components/agent-chat/message-list.tsx:215`进入`WorkspaceMarkdown`，后者在`:225`传入`allowHtml`与`enableMath`。`components/ui/markdown.tsx:76`启用`rehype-raw`与`rehype-sanitize`，schema保留`figure`、`figcaption`、`caption`，`:132`至`:134`统一图片与题注样式，表题在上。该核心文件与DARPA的差异仅为导入路径和类型适配 |
| 项目Markdown预览 | `components/agent-chat/workspace-file-reader.tsx:51`同样使用`WorkspaceMarkdown`；HTML图片走`WorkspaceImage`，工作区图片通过当前会话鉴权读取，公网图片使用HTTP(S)地址，再交由`ZoomableImage`展示 |
| 空间资料Markdown预览 | `src/components/ai4ss/SpaceDocumentPreview.tsx:59`使用通用`DocumentReader`；`src/agent-conversation/components/document-reader/document-reader.tsx:47`仅配置`remark-gfm`，没有HTML解析插件，因此内嵌HTML显示为标签文本。DARPA通用`DocumentReader`也保留相同限制，DARPA项目Markdown通过专用阅读分支启用HTML |
| AI4SS生成规范 | 两个主助手均挂载公共`OUTPUT_FORMAT_PROMPT`，但其`harness/prompts/shared/zh/output_format.md`仅有表达与引用规则。通用研究`applications/ai4ss/assistants/main/general/prompts/zh/main.md:248`仍要求Markdown图片链接，`:257`明确示例为`![Figure X](OSS_URL)`；没有DARPA的HTML结构、非空题注和图表连续编号要求 |
| 文件写入反馈 | AI4SS使用`harness/tools/registrants/sandbox_file_ops.py`，`write/edit`成功返回路径，尚未进行图表题注检查。DARPA的`tools/write.py:143`与`tools/edit.py:175`调用`check_markdown_captions`，保存后通过`caption_check`返回问题位置，交由模型修正 |

DARPA对应规范位于`app/modules/agent/harness/prompts/shared/zh/output_format.md:13`：图片使用`figure/img/figcaption`且图题在下，表格使用`table/caption/thead/tbody`且`caption`为首个子元素；两类分别连续编号。AI4SS前端仍接受Markdown图片和管道表格，不会自动为其补齐这些HTML结构与题注。

该次为源码和调用链核查，没有运行真实模型任务或修改产品。HTML默认转义行为同时核对了已安装react-markdown的README及[官方HTML说明](https://github.com/remarkjs/react-markdown#appendix-a-html-in-markdown)。

## 2026-11-01 前端工作树回收

本人要求清理前端闲置工作树。开发仓库为 `fayu-dev-tsk:/home/tsk/projects/datgs/datgs-frontend`，开始时共8个工作树。已正常通过 `git worktree remove` 回收以下4个目录，本地分支和提交保留：

| 已回收目录（相对 `/home/tsk/projects/datgs/worktrees/datgs-frontend/`） | 分支及回收提交 |
| --- | --- |
| `ai4ss-live-conversation` | `user/tangshaokun/ai4ss-live-conversation@e45f28d0` |
| `ai4ss-project-management` | `user/tangshaokun/ai4ss-project-management@50be4408` |
| `ai4ss-ui-acceptance` | `user/tangshaokun/ai4ss-ui-acceptance@a1ace36e` |
| `ai4ss-ui-polish` | `user/tangshaokun/sse-version-replay@2b938c20` |

三棵主题树的提交已进入远端develop；旧验收树只有9个本地自动合并提交，所有非合并来源均在远端可达，`--remerge-diff` 未发现独有冲突解决。四树均无未提交源码、进程、容器挂载、启动配置或保留树依赖引用。未跟踪的PR正文与忽略的草稿、回执、验证日志已归档到 `/home/tsk/projects/datgs/.worktree-archives/frontend-20261101.OydwtU/`，各树对应 `<目录名>.tar`；归档逐个通过 `tar --compare`，目录权限700、归档权限600。依赖与构建缓存按可重建产物回收。`ai4ss-live-conversation` 的未跟踪正文同时以 `ai4ss-live-conversation-frontend-pr-body.md` 保留在归档目录。

保留主工作区及其已有 `.env.local` 修改；`agent-conversation-page-flow@6631a014` 仍有本地独有功能提交及运行中的Node/esbuild，保留源码与依赖。该提交涉及12个文件（469行新增、40行删除），为共享会话增加 `contained/page` 两种布局，支持整页滚动、消息跟随、历史导航定位及子任务面板适配，包含相应测试和README。`nanwang-direct-writing` 继续被3个已停止的前端/构建容器挂载，并被南网用户服务固定引用，本次保留。

检查开始时 `ai4ss-motion-thinking@cbd78cbb` 的PR1321处于 `UNDER_REVIEW`，因此保留。清理期间另一轮交付新增了 `ai4ss-pr1321-merge@3b6ee413`，主树同步到同一提交，00:21查询PR已为 `MERGED`，当时共5个工作树。随后PR1321交付任务自行回收了这两个交付目录；本轮收尾实时核对剩3个工作树：主工作区、`agent-conversation-page-flow` 和 `nanwang-direct-writing`，5000的 `/ai4ss` 返回HTTP200。本轮没有启停服务，实际部署版本由对应部署记录维护。

## 历史部署（2026-11-01至11月4日）

### 空间项目管理与视觉统一（当前）

10月31日晚间只读核对确认，后端PR950、952、953已由其他会话合入`develop@6d8479b5`；当时5006仍运行`f6326c45`，本会话没有合并或重启后端。前端PR1318、1319、1320部署后，Motion布局同步与问题生成提示PR1321也已按本人授权合入，并于11月1日00:20前部署5000；修复依据与验证范围见[问题记录第20节](/semantic/entities/projects/datgs/ai4ss/ui/navigation-refinements.md#20-dashboard切换错位与问题生成状态空档2026-10-31反馈11月1日交付)。当时运行失败定位为5006与另一台6007共用PG、Redis锁域分离，后续配置修正见[故障记录](/semantic/entities/projects/datgs/ai4ss/ui/conversation-and-search.md#17-研究发起显示conflict随后运行失败2026-10-31)。

11月1日后续反馈中，本人指出工作区退场先折叠、入场突然出现，以及空间／项目入口持续消失。本人确认整体页面交叉淡化方案后，PR1322已实现单个Motion进度驱动的320ms整页过渡，侧栏与正文同步进出，退场保留工作区尺寸，手动收起保持独立；同时保留隐藏节点的显示修复。来源`a0334109`通过72项回归、类型检查、正式构建及四档宽度逐帧验证。本人随后明确授权合入并部署，已普通merge进入`develop@e85c6a67`并于04:38部署原5000实例，云效确认`MERGED`。依据与验证范围见[续验记录](/semantic/entities/projects/datgs/ai4ss/ui/navigation-refinements.md#11月1日续验整体过渡建议与隐藏回归)。

11月1日上午，本人要求恢复Dashboard mock并简化侧栏，随后自行完成PR1323合并并要求直接部署。原目录已快进到`develop@40a54d23`，10:09按原入口重新打包并启动5000；该版本包含此前PR1322和本轮卡片、标题层级及图标调整。67项回归、类型检查和浏览器夹具验证见[本轮记录](#2026-11-01-dashboard-mock恢复与工作区侧栏简化)。

11月1日后续，文件搜索、500ms连续推移和两处输入去框已交付PR1324，来源`6f89cb59`通过71项定向回归、专项类型检查、正式构建及模拟接口浏览器验证。本人明确授权“合入并部署”后，经云效官方流程普通merge进入`develop@34345545`，合并结果与已验证来源无文件差异；11:09已更新原5000实例。实现和验证范围见[问题记录第21节](/semantic/entities/projects/datgs/ai4ss/ui/navigation-refinements.md#21-项目目录搜索与首页项目推移感2026-11-01)。

本人在反馈集中记录后明确授权“开始改”，并补充项目图标、左侧导航、上传区、输入用量视觉、联网搜索及长对话高度问题。前后端各自在独立工作树提交PR，子智能体未运行测试、类型检查、构建、迁移或部署。主控此前在开发机原目录普通merge至两个仓库同名临时分支`user/tangshaokun/ai4ss-ui-management-integration-20261031`，保留FE4与E/D修订；旧前端组合为`02998b8d`。侧栏会话随后按本人授权合入前端1309、1310、1316并更新5000，当时5006保留原组合。11月1日本人再次明确要求重新部署5000和5006，下表保留后续更新至11月4日时的运行记录。

| 运行对象 | 来源及组合提交 | 部署与验证 |
| --- | --- | --- |
| 前端5000 | 共享源码与构建均为`develop@565bb7b5d26d5e5995a3ba1b5a9290b83fd34674`，切换前重新抓取确认等于`origin/develop`；已包含PR1344的hover改造 | 11月4日14:16完成更新，AI4SS隔离构建213.85秒通过，继续使用TypeScript4.4.4；页面与产物buildId同为`1fmJ5oerWsChJiOdmX6i3`。19个JS/CSS均200且内容与产物逐文件一致；`/ai4ss`与代理`/api/openapi.json`均200，未登录`/api/users/me`为401，部署检查返回true |
| 后端5006 | 原目录`develop@72e42226aa0d0756cd4ec7b6ee3821c382611ac0`，已含PR973的消息及轮次事件接续 | 11月4日12:51通过原脚本以`--api-only`重启，继续使用Redis31/32/33；App为2352530，Gunicorn为2352793，四个API worker为2352804/2352806/2352813/2352815。后端及5000代理OpenAPI均200，业务部署检查返回true；`.env`逐字不变，实施验证见[消息盒子设计](/semantic/entities/projects/datgs/ai4ss-mailbox-event-driven-design.md#11-2026-11-04部署5006) |
| 共享数据库 | 继续使用唯一head `20261031_0002` | 项目删除复用内部`status='deleted'`，无新模型和迁移 |

11月4日本人要求重新部署前端5000。核查同项目活跃任务、构建进程、原目录修改及部署接口后，从最新`origin/develop@565bb7b5`创建隔离工作树`worktrees/datgs-frontend/frontend-5000-redeploy-20261104`，复制既有环境与独立依赖，通过`NEXT_PUBLIC_SERVER_URL=/api BACKEND_PROXY_TARGET=http://localhost:5006 yarn build:customer ai4ss`构建，旧5000持续服务。包清单、锁文件、启动脚本与Next配置均未变化；沿用TypeScript4.4.4，保留既有policy-simulation图标导出警告。

构建成功后，在既有集成锁和frontend锁下核验旧supervisor的PID及启动token，停止原实例，将共享目录从`04082468`快进到`565bb7b5`并移入新构建，再通过原`dev.sh start frontend --frontend-port 5000 --backend-port 5006`启动。新supervisor为`2561425`，启动token为`1796480446`，5000进程为`2561495`。四份前端环境文件与后端`.env`逐一cmp保持原样，原目录保留既有`.env.local`和`.env.production`本地差异；5006的App、Gunicorn及四个worker的PID与启动时间均未改变。本轮验证部署和资源一致性，未新增真实模型任务或重复浏览器交互验收。

本轮日志、核验JSON、环境副本及旧`04082468`构建保存在开发机权限受限目录`.dev/frontend-5000-redeploy-20261104.x68xrZ/`；配置仅作运行备份，不进入Git。云效回查PR1344已为MERGED，本次没有执行PR合并。交付后确认隔离工作树没有进程或容器占用、环境副本已备份，再正常回收；主题分支与提交保留。

11月4日本人要求重新部署5006。部署前云效已确认PR973为MERGED，`origin/develop@72e42226`与已通过434项回归的来源`8d211597`文件树一致。核对同项目任务、原目录及业务占用后，在既有集成锁内优雅停止旧API，原目录从`eb309254`快进，使用`./scripts/dev.sh start backend --api-only --backend-port 5006`启动。重启前Redis运行owner、线程mutation及项目协调租约均为0；未执行数据库迁移或新的模型任务，前端5000进程保持。原后端`.env`与备份逐字cmp一致，启动脚本完成原有uv sync检查。日志、原环境、旧uv.lock与重启前api.log保存在开发机权限受限目录`.dev/backend-mailbox-20261104.4vd7hP/`，这些运行资料不进入Git；旧提交`eb309254`保留。

11月3日晚本人确认紧贴页签与hover叠层预览，要求提PR、清理工作树，并用最新develop重新构建部署。来源通过普通merge同步`origin/develop@04082468`至`65144f58`，仅保留一份CSS差异，类型检查与14项既有页签测试通过，交付[PR1344](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1344)。当时云效`REVIEWER_APPROVED_CHECK`未通过，合并接口返回405，PR为`UNDER_REVIEW`，该次部署未包含hover改造；11月4日已确认合入并更新，当前版本见上表。交互意图及轮廓验证见[页签记录](/semantic/entities/projects/datgs/ai4ss/ui/navigation-refinements.md#紧贴页签与hover叠层预览2026-11-03)。

隔离构建期间旧5000继续提供预览。切换前确认同项目其他任务已结束、业务部署接口返回true，在既有集成锁及frontend锁下核验旧supervisor的PID和启动token，快进共享目录至`04082468`并移入预构建产物，再通过原`dev.sh start frontend --frontend-port 5000 --backend-port 5006`启动。新supervisor为`328150`，启动token为`1790969966`，5000进程为`328173`。启动脚本、Next配置、包清单及锁文件未改变，沿用原配套依赖；四份前端环境文件和后端`.env`逐字比较保持原样，5006六个进程的PID与启动时间保持，共享目录保留既有`.env.local`及`.env.production`本地修改。

本轮日志、核验JSON、配置副本位于开发机权限受限目录`.dev/ai4ss-tab-hover-release-20261103.JAPuji/`，其中`build-before/`保留本人已验收的`8ddf9208`预览构建。主题工作树的配置副本已归档，确认无未交付内容或进程占用后通过普通`git worktree remove`回收，远端PR来源分支及提交保留；回收后5000仍返回200。另一个`agent-conversation-page-flow`工作树仍由4178预览进程`3633450`使用，予以保留。

此前预览版基于`origin/develop@542ba124`、来源`8ddf9208`，构建200.63秒通过，buildId为`gIwM_fIA46jIc8n-FpkFH`，19个线上JS/CSS逐文件一致，浏览器验证双向hover、键盘导航及关闭焦点。该轮日志、核验JSON、配置副本和前版`81cdb475`构建仍保存在`.dev/ai4ss-tab-hover-preview-20261103.wgIVGr/`；这段为预览时点记录。

此前11月3日晚本人授权合并页签滑动露白修复并重新部署5000。PR1342来源`d4f7e39c`，目标基线`0c27bc41`；云效合并接口返回405后，沿用普通Git merge合入`81cdb475`，合并树与已验证来源无文件差异，yx回查为`MERGED`。圆角机制、14项既有回归、专项类型检查及浏览器动画采样见[修复记录](/semantic/entities/projects/datgs/ai4ss/ui/navigation-refinements.md#滑动期间右侧圆角露白2026-11-03)。

PR1342部署时在独立工作树复制原环境和依赖，使用`NEXT_PUBLIC_SERVER_URL=/api yarn build:customer ai4ss`构建，旧5000持续提供服务。切换前同项目其他活跃任务已结束、业务部署检查返回true；在既有集成锁及frontend锁下核验旧supervisor的PID与启动token，快进原目录并移入预构建产物及配套依赖，再经原`dev.sh start frontend --frontend-port 5000 --backend-port 5006`启动。当时supervisor为`146239`，启动token为`1790542655`，5000进程为`146287`。四份前端环境文件及后端`.env`逐字cmp保持原样，原目录保留既有`.env.local`和`.env.production`本地差异；5006六个进程的PID及启动时间保持。该轮部署日志、核验JSON、配置副本及前版`0c27bc41`的构建和依赖保存在开发机权限受限目录`.dev/ai4ss-tab-corners-release-20261103.cibtiV/`，配置不进入Git。

此前11月3日本人授权合并架构重构并从最新develop重新部署。PR1339来源为`2eb56827`，目标为`a7eb2884`；云效合并接口返回405，沿用普通Git merge进入`0c27bc41`，合并树与已验证来源无文件差异，yx回查状态为`MERGED`。组件及协议验证见[最终结构与验证](/semantic/entities/projects/datgs/2026-11-03-ai4ss-target-structure.md#最终验证与交付边界)。

PR1339部署时先在独立工作树、原环境副本和独立依赖下安装锁定依赖并构建，旧5000继续运行。切换前核对同项目活跃任务仅做只读分析、部署接口200及既有服务锁，并等待会话mutation锁释放；实时运行owner、mutation和研究租约均为0后才停止旧实例。在`.dev/ai4ss-integration.lock`及`frontend.lock`下验证原supervisor的PID和启动token，快进原目录，移入已验证的构建及其依赖，再以原`dev.sh start frontend --frontend-port 5000 --backend-port 5006`启动。当时supervisor为`3766124`，启动token为`1789162154`，5000进程为`3766221`。四份前端环境文件和后端`.env`逐字cmp保持原样；原目录的`.env.local`及沿用原注释/格式的`.env.production`保留本地配置差异。5006的六个主进程和worker的PID及启动时间均保持。

该轮日志、脚本、环境副本及核验JSON位于开发机`.dev/ai4ss-pr1339-release-20261103.1EugS5/`；`build-before/`与`node_modules-before/`保留原`9b9caa41`的构建和依赖，配置备份仅保存在权限受限的运行目录，不进入Git。原Page和共享组件的外观回归沿用已验证来源，当时没有发起真实模型任务。历史分支及worktree清理结果见[合入与清理记录](/semantic/entities/projects/datgs/2026-11-03-ai4ss-target-structure.md#11月3日合入与环境清理)。

此前11月2日本人要求合并当时两个前端PR并重启5000。两份改动在`worktrees/datgs-frontend/ai4ss-pr1327-pr1328-merge`组合后无文本冲突；长列表滚动2690px时知识素材位置不变，列表末项菜单通过Portal展示，编辑弹窗关闭后焦点返回原按钮，窄屏末项仍可操作。组合通过113项应用／状态／创建／接口测试及28项工作区测试，专项类型检查和正式构建通过。云效合并接口对该评审返回405，按已有普通Git merge流程依次合入；PR1328来源同步PR1327后的develop，正式合入树与已验证组合无文件差异，云效回查两PR均为`MERGED`。浏览器使用合成数据，未新增真实模型任务。[组合效果图](/home/Shaokun.Tang/.codex/visualizations/2026/11/02/01a19acb-5414-7962-954e-012ad3882505/pr1327-pr1328-combined.png)。

部署前实时运行owner和研究租约为0，一把会话mutation锁释放后才执行切换。通用部署检查仍因数据库1890条running、8条pending状态返回409，本次结合Redis实时锁及同项目任务状态确认前端占用。在既有集成锁和frontend锁下核验旧supervisor的PID与启动token，停止旧5000、快进主工作区并移入隔离构建，经原`dev.sh start frontend --frontend-port 5000 --backend-port 5006`启动。新supervisor为`3787757`，启动token为`1779142871`，5000进程为`3787861`。日志、脚本、环境副本及前版`fae46fef`产物位于`.dev/ai4ss-pr1327-pr1328-release-20261102.EFcRCo/`；四份前端环境文件与后端`.env`逐文件cmp保持原样，主目录保留原有`.env.local`修改，5006主进程及启动时间保持。

11月2日本人选择将开发机Redis配置对齐test。部署前核实两端同一Redis实例和6379端口，将开发机`.env`中的broker/result/cache从40/41/42改为31/32/33，逐行比较确认仅这三项变化；源码与数据库/schema保持原样。在既有`.dev/ai4ss-integration.lock`下重启5006，前端5000进程`155152`保持。原配置、新配置及启停日志位于开发机`.dev/redis-test-align-20261102.FUnzzK/`；配置含凭据，仅作为权限受限的运行备份，不进入Git。共享锁验证及业务复验边界见[Redis对齐记录](/semantic/entities/projects/datgs/ai4ss/ui/conversation-and-search.md#11月2日对齐test的redis)。

此前编辑气泡与回车修复按本人“修复完就合入重新部署5000”的授权交付。PR1326经云效普通merge进入`develop@fae46fef`，合并内容与已验证来源`03f52471`无文件差异。部署前核对同项目活跃任务、业务部署检查、进程与既有服务锁；在`worktrees/datgs-frontend/ai4ss-message-editor`使用原环境的副本隔离打包，旧5000继续运行。随后在`.dev/ai4ss-integration.lock`下核验旧supervisor的PID、启动token和frontend锁，停止旧实例、快进主工作区并移入新产物，经原`dev.sh start frontend --frontend-port 5000 --backend-port 5006`启动。当时supervisor为`155132`，启动token为`1770058125`，5000进程为`155152`。日志、环境副本及前版`c664d94d`产物保存在`.dev/ai4ss-message-editor-release-20261101.WCq37F/`；四份前端环境文件与后端`.env`逐一cmp保持原样，主目录保留原有`.env.local`修改，5006进程保持不变。

此前中文布局与HTML图表版本`c664d94d`于11月1日12:17部署，隔离构建208.40秒通过，buildId为`rjTLDHCptYiGDonsnp3K4`。当时日志、环境副本及前版产物保存在`.dev/ai4ss-cn-release-20261101.stRYWn/`，supervisor为67079，5000进程为67125；运行owner与mutation锁检查均为0，前后端环境文件逐一cmp保持原样。已知跨环境锁冲突继续按[问题17](/semantic/entities/projects/datgs/ai4ss/ui/conversation-and-search.md#11月1日发送503复查)处理。

此前11月1日11:45后端更新前核对了同项目活跃对话、独立测试进程与服务锁，5006的Redis运行owner和mutation锁均为0。原目录干净，旧`f6326c45`没有未进入远端develop的非合并提交；优雅停止旧API后切换develop并快进，使用`dev.sh start backend --api-only --backend-port 5006`启动。`uv sync`补齐tinycss2及其依赖，后端`.env`与部署前副本逐字比对保持原样；当时前端5000进程`4059422`继续运行。该次App PID为`4180022`，Gunicorn为`4180135`，四个worker为`4180162/4180164/4180168/4180171`。启停日志、环境与旧uv.lock副本位于开发机`.dev/backend-develop-20261101.07mWe2/`，旧集成分支与提交保留。该次没有运行新的模型任务或执行数据库迁移；会话发布503的环境冲突仍按[问题17](/semantic/entities/projects/datgs/ai4ss/ui/conversation-and-search.md#11月1日发送503复查)处理。

此前空间项目管理首轮部署时，重启前核对同项目活跃任务、进程与锁，并检查Redis实时run owner及项目协调租约均为0；未将历史数据库`active_run_id`当作在线活动证据。停止前端后，在既有frontend锁下执行`NEXT_PUBLIC_CUSTOM=ai4ss DATGS_DIST_DIR=.next-customers/ai4ss NEXT_PUBLIC_SERVER_URL=/api BACKEND_PROXY_TARGET=http://localhost:5006 yarn build:custom`；随后用`dev.sh start frontend --frontend-port 5000 --backend-port 5006`启动。前端`.env.local`与后端`.env`逐文件cmp保持原样，没有使用会覆盖配置的`yarn build`。

本次PR1324部署沿用`.dev/ai4ss-integration.lock`和`frontend.lock`，停止前核对同项目任务及独立工作树、原目录修改、部署检查true，以及旧supervisor的PID、启动token和锁描述符。以`NEXT_PUBLIC_SERVER_URL=/api BACKEND_PROXY_TARGET=http://localhost:5006 yarn build:customer ai4ss`构建，再以`NEXT_PUBLIC_CUSTOM=ai4ss DATGS_DIST_DIR=.next-customers/ai4ss`调用既有`dev.sh start frontend --frontend-port 5000 --backend-port 5006`。日志为`/home/tsk/projects/datgs/.dev/ai4ss-pr1324-20261101.ow7dPC/{build,start}.log`；supervisor为`4059362`，启动token为`1769438131`，5000进程为`4059422`。前版`40a54d23`构建保存在该目录的`build-before/`，四份前端环境文件与后端`.env`副本位于`config/`，构建后逐文件cmp保持原样。5006主PID `498767`启动token保持原样；原前端目录仅保留既有`.env.local`修改。构建保留既有policy-simulation的Arco图标导入警告，部署完成后集成锁可重新取得。

此前PR1323部署日志为`.dev/ai4ss-pr1323-20261101.Xe4Ldd/{build,start}.log`，构建197.76秒通过，buildId为`BCXO7CmEJCcaNOJRbvMll`，旧supervisor为`3880898`；前版`e85c6a67`构建和当时配置仍保存在该目录。

此前PR1322部署日志为`/home/tsk/projects/datgs/.dev/ai4ss-pr1322-20261101.hSbgZp/{build,start}.log`，构建197.71秒通过，buildId为`ijF0wcYtSRkLUVrVCV8mK`，旧supervisor为`3076032`。前版`3b6ee413`构建与当时配置仍保存在该目录。

此前PR1321部署日志为`.dev/ai4ss-pr1321-20261101.ZaeHYG/{build,start}.log`，构建199.92秒通过，buildId为`PsmPpdcce0vr8FPRhcORP`，旧supervisor为`2439708`。前版`569d6905`构建与当时配置仍保存在该目录。

此前PR1319／1320部署日志为`.dev/ai4ss-pr1320-20261031.Yjjcgx/{build,start}.log`，buildId为`_ywwxjLOOhzGmeSIN5YaF`，旧supervisor为`2269622`；前版`2ebb1641`构建和当时配置仍保存在该目录。

此前PR1318部署日志为`.dev/ai4ss-pr1318-20261031.sfC2vl/{build,start}.log`，buildId为`DgUtX6cPXnD-jG9n2uWV_`，旧supervisor为`2009549`。前版`15ae5114`构建与当时的配置备份仍保存在该目录。

此前PR1317部署日志为`/home/tsk/projects/datgs/.dev/ai4ss-dashboard-build-20261031.log`和`ai4ss-dashboard-frontend-20261031.log`，buildId为`IQm9R-rHsAw8noQ7zxXQU`，旧supervisor为`1359879`。更早`bea97de2`产物和配置备份保存在`.dev/ai4ss-dashboard-20261031.LOnafe/`。

此前连体侧栏部署日志为`ai4ss-sidebar-{build,frontend}-20261031.log`，buildId为`LIPpNX1HNh9x1kwbXuA0_`，旧supervisor为`1254720`。更早产物保存在`.dev/ai4ss-sidebar-20261031.EhPDSt/build-before`，原集成分支`02998b8d`仍可恢复。

此前管理首轮日志为`ai4ss-ui-management-{build,frontend,backend,typecheck,front-tests,back-tests}.log`，buildId为`wqx6BMMwFO3fm_JIOrnys`；视觉补改为`ai4ss-ui-management-build-02.log`、`ai4ss-ui-management-frontend-02.log`，旧搜索与滚动为`ai4ss-search-scroll-{build,frontend,backend,typecheck,front-tests,kernel-tests,back-tests}.log`，buildId为`NZrd8qwj4-Wh5_FK7hj2a`。该组合曾通过类型检查及105+33项选测，与最终185项有重叠，不相加。选择管理继续复用`ManagedSelector`；空间编辑携带revision、项目编辑/删除携带version，冲突保留草稿并要求显式载入新版本。删除当前项目回空间首页，删除当前空间选择剩余空间或展示空状态，迟到请求按身份和空间归属处理。

本轮输入与导航视觉仅由AI4SS作用域样式覆盖通用组件：三处输入区共用半透明材质、中性聚焦、红色主按钮及白色图标；用量圆环与百分比红色，hover浮层为浅色细边框和柔和阴影。左右项目统一文档线框且移除粉红底块，侧栏及上传区调整层级与留白。联网搜索已接入空间授权与任务持久开关；AI4SS显式使用消息容器滚动，右栏与输入框固定，默认DATGS页滚动保留。资料上传业务仍未接入。逐项UI结果见[本轮验收](/semantic/entities/projects/datgs/ai4ss/ui/workspace-layout.md#12-空间项目管理与视觉统一验收2026-10-31)、[长滚动](/semantic/entities/projects/datgs/ai4ss/ui/conversation-and-search.md#13-长对话带动右栏一起滚动已修复)及[搜索](/semantic/entities/projects/datgs/ai4ss/ui/conversation-and-search.md#14-联网搜索入口与持久开关)；命令与验证范围见[集中验证](/archive/records/semantic/entities/projects/datgs/ai4ss/acceptance-2026-10-31.md#联网搜索与独立滚动的增量验证)。页面仍为[5000 AI4SS](http://182.92.185.42:5000/ai4ss)，有本地转发时使用`http://localhost:5000/ai4ss`。
