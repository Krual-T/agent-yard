---
type: Technical Design
title: DARPA 解析流程迁入 DATGS 的技术设计
description: 11月25日前后端解析PR及Wiki输出恢复修复已快进合入develop；后端227、前端331个用例通过，开发服务尚未更新到合入版
tags: [datgs, ai4ss, darpa, parsing, ocr, technical-design]
status: draft
generated:
  by: agent:jarvis
  at: 2026-11-25T21:19:08+08:00
sources:
  - id: parsing-merge-20261125
    resource: command://ssh/fayu-dev-tsk/home/tsk/projects/datgs/.dev/wiki-output-fix-20261125/merge-receipt.json
    author: agent:jarvis
    title: 本人授权后两端PR快进合入develop，平台门禁与远端来源提交核验
  - id: parsing-rebase-20261125
    resource: ssh://fayu-dev-tsk/home/tsk/projects/datgs/.dev/darpa-parsing-rebase-20261125/rebase-state.json
    author: agent:jarvis
    title: 本人要求rebase前后端并处理显性与隐性冲突后的提交、验证及PR状态
  - id: owner-request
    resource: conversation://codex/01a20c6d-60e8-7473-95df-2745b14b5f72
    author: human:tang-shaokun
    title: 2026年11月24日本人要求更新最新代码、追查PaddleOCR遗漏，并规划DARPA解析逻辑1:1迁入DATGS
  - id: darpa-source
    resource: command://ssh/fayu-dev-tsk/darpa_backend/2dee7cfd0fedb431bbe06623b038cac61873791b
    author: project:darpa-backend
    title: 最新origin/main，解析、分块、多模态、URL、配置与对应测试
  - id: datgs-source
    resource: command://ssh/fayu-dev-tsk/datgs-backend/d33a52f7c81d5cec0704c2fb085872f4b7368800
    author: project:datgs-backend
    title: 设计初查origin/develop，包含11月24日服务类和依赖注入重构
  - id: datgs-frontend
    resource: command://ssh/fayu-dev-tsk/datgs-frontend/5c6b87b451a25818415bafd39ac136101e8cd073
    author: project:datgs-frontend
  - id: earlier-investigation
    resource: /semantic/entities/projects/datgs/knowledge-base-v2/wiki-generation-and-concurrency.md
    author: agent:jarvis
  - id: trace-guidance
    resource: https://langfuse.com/docs/observability/best-practices
    title: 11月24日读取的现行追踪文档，用于规划复用现有观测入口
  - id: implementation-validation
    resource: conversation://codex/01a20c6d-60e8-7473-95df-2745b14b5f72
    author: agent:jarvis
    title: 本人确认开始实施后，开发机隔离工作树的源码、真实服务、数据库、worker与前端验证
  - id: side-chat-handoff
    resource: conversation://codex/01a20cde-ae46-7512-9301-7646bd63b257
    author: agent:jarvis
    title: 分支会话已停止写入；主任务核对交接与实际文件后完成差异整合
  - id: development-deployment-20261124
    resource: ssh://fayu-dev-tsk/home/tsk/projects/datgs/.dev/darpa-parsing-20261124/deployment-result.json
    author: agent:jarvis
    title: 开发机运行版本、迁移、独立消息库、HTTP与PR状态核验
  - id: backend-parsing-pr
    resource: https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/1127
    title: DARPA解析与恢复流程后端develop PR
  - id: frontend-parsing-pr
    resource: https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1463
    title: DARPA解析配置与通用原文预览前端develop PR
---

# DARPA 解析流程迁入 DATGS 的技术设计

## 目标与交付边界

汤少坤要求：“我要1:1对齐到datgs”。本设计把 DARPA 知识库的**输入处理、解析器选择、解析结果、图片增强、分块及失败行为**完整接入 AI4SS。界面中的“资料”与“知识素材”使用同一个解析服务；DATGS 现有空间权限、资源存储、Celery、版本、检索及 Wiki 发布继续管理业务状态。

两个入口按当前界面和操作区分，两类记录均属于当前研究空间：

| 界面入口 | 用户操作示例 | 对应代码 |
| --- | --- | --- |
| 资料 | 在空间中上传一篇论文PDF，保留原件并构建导读、知识卡片 | `OriginalLibrary / originals` |
| 知识素材 | 将对话选段、手写笔记或Agent生成的文件保存为可复用材料 | `SpaceKnowledge / materials` |

知识素材仍在使用。本文此前“新原文、旧素材”的叫法混入了实现历史，现统一采用界面名称。名称依据前端固定提交中的`SpaceKnowledgeManager.tsx`与`KnowledgeSaveDialog.tsx`核实；此次称呼修正不改变解析设计。

完成后，上传扫描 PDF 会按默认规则提交 PaddleOCR-VL，Office 走 AnyDoc，文字文件走 Builtin；图片、URL、手动文本和启用后的音频也能进入同一流程。用户能读到完整 Markdown、原位图片、可检索分块和真实来源位置。指定解析器失败时显示失败，保留诊断供重试。

“1:1”的验收单位是同一份输入、同一有效配置和同一份上游实际产物：选用引擎、请求参数、Markdown、资产字节、分块正文及边界、父子关系、警告和错误类别应一致。两套产品的业务 ID、资源位置、任务标识和索引后端通过适配处理。模型的独立请求存在输出波动，精确比较使用已保存的真实响应，同时保留两端真实服务验收。

本人确认“开始改，改之前同步最新代码”后，已完成前后端实现及定向验证。普通聊天附件、审验助手以及 Wiki 抽取算法是相邻消费者，本次处理它们因知识库解析结果变化而必须适配的契约。随后按本人要求提交推送、创建develop PR并启动开发机前后端。11月25日晚两端PR已按本人授权合入develop，开发服务尚未更新到本次合入版，状态与证据见下节。

## 当前 PR 与 rebase（2026-11-25）

### 晚间修复与合入

Wiki字段诊断反馈与有限续跑修复完成后，再次rebase两端最新develop，保留上游沙箱交付、深度研究及默认联网行为。后端既有`assistant_mode`修复已被上游吸收。后端227个、前端331个不同用例最终通过；后端完整151个PR文件通过正式commit门禁，前端AI4SS类型检查通过。原故障第3批真实回放、Langfuse诊断回读及达梦验证边界见[Wiki修复记录](/archive/records/semantic/entities/projects/datgs/knowledge-base-v2/wiki-map-retry-20261125.md#修复与验证)。

随后本人明确要求“帮我合并了”。来源与上一轮验证提交一致，目标分支没有继续前移；完成平台要求的评审批准后，前后端均以`ff-only`合入develop，服务端返回`MERGED`，全部门禁通过。重新抓取远端确认如下：

| 仓库 | 合入前develop | 合入后develop（与来源一致） |
| --- | --- | --- |
| 后端PR1127 | `ffbbf8d36b7b5fd3806193eb805f976dc30cd856` | `5c9851037e4db47b5e56a3f711236a58ceb757fd` |
| 前端PR1463 | `1962025a4dc7e4ec6c16e71ba1350eebd7e1de73` | `4ff75d173f245b5c188b20c8e76481a9e237ac79` |

合入回执及两端平台详情位于开发机`/home/tsk/projects/datgs/.dev/wiki-output-fix-20261125/`，分别为`merge-receipt.json`、`backend-pr-merged.json`和`frontend-pr-merged.json`。本次没有重启服务或执行数据库迁移，开发机仍运行下方记录的已验证版本。

合入后已回收不再使用的后端`darpa-parsing-rebase-20261125`任务工作树。原`.test-impact`中的77份证据归档至上述回执目录的`backend-worktree-test-impact.tar.gz`，已逐份比对内容；当前展开的验证汇总仍在同目录`backend/`中。前端工作树仍承载开发服务，继续保留，两端主题分支均保留。回收结果见同目录`cleanup-receipt.json`。

### 下午首次rebase记录

按本人本次要求使用 rebase 同步两端 `develop`。保留原主题分支 `user/tangshaokun/darpa-parsing-parity` 和两单 PR，以带明确旧提交校验的 `force-with-lease` 更新来源。执行期间前端又合入字体和知识抽屉更新，后端又合入 DOCX 大纲更新，均继续同步并定向验证。

| 仓库 | 最终 develop 基线 | 已推送来源 | 云效核验 |
| --- | --- | --- | --- |
| 后端 PR1127 | `d981e09ed298d392c3e85f43ab36aa17dba5deb3` | `cd140604a6be56d31416f50d01b75ecfcd79d711` | 领先3、落后0，`NO_CONFLICT` |
| 前端 PR1463 | `9ef4d0281f8d27111c3d8134b27224d97c9f4b0d` | `e41b9a4296446d59e962ef0c6ee8dcfe5fb0d121` | 领先4、落后0，`NO_CONFLICT` |

两单目标仍为 `develop`，状态均为 `UNDER_REVIEW`，评审要求尚未满足，未合并。新来源已保留后端此前的检索投影说明提交。

处理的兼容问题：

- develop 已接入同一份解析 revision；保留后续写作迁移组成的唯一链，PG head 为 `20261124_0010`，DM head 为 `20261124_dm_0003`。迁移测试跟随全链 head，DM 解析增量离线检查范围明确截止解析 revision。
- develop 的研究任务创建漏传 `assistant_mode`，实际触发 `NameError`；补齐创建入口传参及默认值。默认、极速、专业模式正确保存，临时对话沿用默认助手，学术项目拒绝不适用的通用模式且不落库。
- 前端保留临时对话、历史记录、共享 `ProjectDialog`、项目概览及写作入口，同时恢复知识素材列表。素材管理页及设置入口继续移除，分组标题保持灰色，条目保持黑色，单个箭头紧邻文字；补回首页当前项目选中标记，更新受影响的组件测试和浏览器合同样例。
- 最新 DOCX 大纲测试的异常文案断言被正式门禁拒绝。改为验证有效 DOCX 无标题样式时拒绝、同一段落补标题后可成功重试，并按规则整理该文件导入。

本次后端共149个不同测试节点通过：模式创建、PG新旧库迁移、生产生命周期与运行上下文32项，配置恢复/原文解析/素材/权限/API消费者115项，新增DOCX大纲2项。前端236个不同用例最终通过：`tests/ai4ss` 139项、组件组合/状态/弹窗96项、知识抽屉1项；首次失败及定向复跑保留，重复节点不累计。AI4SS类型检查通过，受影响组件ESLint为0 error、7条warning，完整PR diff检查通过。后端正式commit profile检查全部145个PR文件通过，测试规则0 error。DM本次仅验证解析增量离线SQL，未验证DM真实在线全链升级。

完整回执位于开发机 `/home/tsk/projects/datgs/.dev/darpa-parsing-rebase-20261125/`，包含 `rebase-state.json`、两端PR状态、测试和推送日志。后端定向用例与完整node IDs在新隔离树 `.test-impact/rebase-20261125/`；前序外部OCR/VLM/ASR、DARPA固定对照及长任务证据继续按下节记录复用，本次未重跑这些外部实验。

此次仅更新PR来源，开发服务继续运行此前验证版本。后端PR源码移至 `/home/tsk/projects/datgs/worktrees/datgs-backend/darpa-parsing-rebase-20261125`；原运行树保持文件内容并脱离分支，避免rebase改动在线加载路径。前端源码已rebase，运行产物仍为原 `490d336` 构建。API、两个worker、Beat和前端PID及启动令牌与原回执相同，原Build ID未变；5000页面、5006 OpenAPI及前端API代理均200。当前运行位置和后续更新入口见[开发机记录](/semantic/entities/projects/datgs/development-workflow.md#11月25日rebase后的源码与运行版本)。

## 实施状态与验证（2026-11-24）

开发位置为 `fayu-dev-tsk`。后端任务工作树是 `/home/tsk/projects/datgs/worktrees/datgs-backend/darpa-parsing-parity`，前端是同级 `datgs-frontend/darpa-parsing-parity`，分支均为 `user/tangshaokun/darpa-parsing-parity`。开工前重新抓取最新 `develop`，后端基线为 `4da97c4e`，前端为 `7adcce71`；收尾再次抓取，两端远端均未变化。后端后续修正在 `darpa-parsing-review-fixes` 隔离验证，再将28份差异整合回任务工作树，125份任务文件逐字节一致。

资料与知识素材已共用 `KnowledgeParsingService`。默认PDF和图片选择PaddleOCR-VL，Office选择AnyDoc，整篇Markdown沿用源父子分块及图片OCR/描述；URL、手动文本、ASR配置、通用下载、无页码引用、源块关系、两库迁移及专用Celery worker已接入。素材原件、文字说明与每份附件独立保存处理标识和首次开始时间。有效配置变化重置在途任务身份与失败次数；同配置恢复保留身份，并续期有效暂存资源，移除已过期或删除项。

消费端使用祖先有效且正文非空的叶子证据。原始父块和空白块保留；素材、Wiki及历史图片读取支持UUID和handle，并校验实际来源及版本绑定。重解析后的回收保留历史仍引用的图片。原文写入与VFS统一按知识库到原文的顺序加锁；重复上传相同文件按文件指纹、主张和引文去重，分块ID继续用于定位。独立源码收尾复核通过。

各验证组有重叠，按组记录：

- 固定DARPA `2dee7cfd` 独立对照：480组整篇分块配置、12个真实格式输入、21类失败边界均无差异；比较Markdown、sections、警告、资产字节、块边界及关系，仅规范化随机ID和等长handle。
- 真实外部服务3项通过：混合两页PDF的Paddle OCR与同任务恢复、图片OCR/VLM、公开音频ASR。3条Langfuse trace已核对模型、用量和父子关系，未额外保存原文或凭据。
- 真实prefork/Redis长任务运行850.754秒后落库，续租有效，期间默认队列资源回收约0.08秒完成；该长任务的Paddle边界使用本地协议模拟器。四输入的真实进程接管与最终回收另有1项通过。
- 整合后的素材38项、配置与恢复7项通过；新增图片权限40个业务组合及14个旧消费者有有效通过记录；原文审查92个不同用例、VFS并发及回归30项、重复来源23项通过。
- 前端17个文件123项测试与AI4SS类型检查通过，ESLint无错误；按后续授权完成AI4SS客户构建和开发机启动。页面、静态资源与API代理验证通过，浏览器交互尚待人工验收。
- PostgreSQL实际执行迁移、历史数据和模式核对；达梦完成离线SQL检查，真实达梦连接与运行未验证。

后端首轮完整提交门禁被既有测试规范阻断：干净 `origin/develop` 有110项错误，初始任务树剩81项，新增错误为0。随后按正式门禁要求修复23个测试及支持文件，使用公开入口、结构化断言和真实隔离数据库保留业务覆盖，规则、hook及baseline保持原样。83个不同选定场景均有最终通过记录，0跳过，首次失败和定向复跑日志保留；正式 `commit --staged` 门禁通过，测试规则扫描0 error。额外范围为原暂存任务之外的21个既有测试文件与1个共享测试工厂。初始对照为 `.test-impact/parsing-final-gate-comparison.json`，修复汇总为同目录 `commit-gate-policy-result.md`，正式门禁及提交日志为 `deployment-final-commit.log`。

### 提交与开发机运行

2026年11月24日已推送同名主题分支，创建[后端PR1127](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/1127)和[前端PR1463](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1463)，两单目标均由服务端核实为 `develop`；11月24日推送时后端领先1个提交，前端完成侧栏及主题修正后领先3个提交，两端落后0个提交，没有合并冲突。当时前端评审人列表为空，CLI人员维护接口返回404，后端待汤少坤评审。此后11月25日的来源提交与已合入状态见本页当前PR记录。

本轮代码已从任务工作树启动。[开发机运行记录](/semantic/entities/projects/datgs/development-workflow.md#11月24日darpa解析开发环境启动)保存实际提交、5000/5006入口、专用worker、消息库隔离、历史迁移登记修正、数据数量及维护位置。

同日按本人提供的新凭据，在后端解析工作树的 `.env` 配置Paddle地址、API key和可信源；配置文件权限为0600，并由Git忽略。完整 `load_settings` 加载通过，使用保存后的配置实际识别合成图片成功，耗时约2.3秒。工作树配置副本停用了已废弃的 `KNOWLEDGE_SUMMARY_MODEL_ID`；密钥与地址不写入本文或Git。验证回执位于任务树 `.test-impact/paddle-key-validation.json`。

原主目录的旧代码与环境文件保留；当前API及worker读取任务工作树中已验证的Paddle配置。启动后确认默认VLM与ASR模型可从现有目录解析且凭据已配置。真实服务测试使用显式加载的已授权配置及合成/公开样本。LibreOffice、Java和解析Python依赖已在开发机验证，运行环境需保持这些依赖。

### 后续侧栏与知识素材管理页调整

同日晚间，本人根据截图要求删除“知识素材”的设置按钮及独立管理页，并将“我的项目”“知识素材”分组标题和条目以空间名称的左边界对齐，取消额外层级缩进。本人随后明确：两个分组标题用灰色，内部项目和素材条目用黑色。首页和对话空间面板均按此调整，保留分组折叠、项目创建、选中状态及素材预览。

旧素材管理页面、对话侧栏的管理跳转及对应URL映射已删除。收藏成功后关闭收藏弹窗，继续留在当前对话，素材列表按既有缓存刷新；空间资料页继续提供解析配置。旧页专有的编辑、Wiki设置及片段启停界面和对应页面测试随之退役。

首轮75项定向回归通过：8个测试文件65项，组件配置下选中10项，另36项因筛选未执行。本人随后截图指出左箭头重复、标题仍为黑色、右箭头距文字过远。定位到 `src/theme/ai4ss.css` 对首页侧栏 `summary` 另加左侧伪元素并覆盖模块颜色，首轮漏改了这一层。现已删除该伪元素，将客户主题标题改为灰色与常规字重；组件中的唯一折叠箭头紧跟标题，间隔6px，首页条目图标与空间名称左边界一致。

这次修正重新运行侧栏及知识位置两份测试，共11项通过；类型检查、ESLint、diff检查通过，3份CSS对照无新增Stylelint诊断。Chromium读取已部署的公网正式页面，以只读合成空间、项目和素材拦截API：两种侧栏标题实际为 `#6b7380`，条目为 `#242830`，均无左侧伪元素或原生marker，每组只有一个箭头且距文字6px；项目折叠展开、新建弹窗打开取消、切换项目均通过。测量结果和两张截图保存在运行目录的 `frontend-caret-browser.json` 与 `frontend-caret-*.png`；此验证覆盖本次侧栏样式和交互。前端提交为 `490d33630ed7dfa2f1abef3cc41c7c4c4bcda074`，已推送同一PR并更新开发机；实际构建和运行版本见[开发机记录](/semantic/entities/projects/datgs/development-workflow.md#11月24日darpa解析开发环境启动)。

## 固定版本与当前缺口

2026年11月24日设计初次核查的DATGS后端/前端分别为 `d33a52f7`、`5c6b87b4`；实施前再次抓取，使用下表基线。源码通过固定提交读取。

| 对象 | 主机与仓库 | 基线 |
| --- | --- | --- |
| DARPA 后端 | `fayu-dev-tsk:/home/tsk/projects/darpa_fullstack/darpa_backend` | `main@2dee7cfd0fedb431bbe06623b038cac61873791b` |
| DATGS 后端 | `fayu-dev-tsk:/home/tsk/projects/datgs/datgs-backend` | `develop@4da97c4ee93b01193b24c03fd1659ff86c275a55` |
| DATGS 前端 | `fayu-dev-tsk:/home/tsk/projects/datgs/datgs-frontend` | `develop@7adcce71d645f90df5162fa61ddb0c76e4a14647` |

DARPA 路径下文以 `app/modules/knowledge/` 为根；DATGS 后端以 `app/modules/agent/applications/ai4ss/knowledge/` 为根。以下缺口表记录实施前的差异，处理结果以本页实施状态为准。

| 当前事实 | 代码依据 | 本次处理 |
| --- | --- | --- |
| DARPA 已有统一解析、整篇 Markdown 分块和图片增强 | `documents/processing_service.py:184、349`；`documents/parsing/`；`documents/chunks/chunking.py`；`documents/multimodal.py` | 迁入源算法和行为，保留来源提交，调整宿主依赖 |
| 资料入口固定本地 PDF 解析，再按物理页切成1600字符块 | `originals_parser.py:55`；`originals_service.py:348` | 替换为共享解析服务，移除这条链上的二次切块 |
| 资料入口另开 PDF 截图，资产失败会降级为空 | `originals_assets.py:24`；`originals_service.py:303` | 直接使用解析器资产及图片增强结果，按源行为处理失败 |
| 知识素材走 `parse_attachment`，写入强制 `chunk_type="text"`，VLM配置被拒绝 | `processing_service.py:79、313`；`repositories/knowledge_repository.py:930` | 改用共享结果，贯通现有多模态字段 |
| 最新代码已经采用服务类、Protocol与显式装配 | `dependencies.py`；`contracts.py` | 按最新结构注入，事务保留在 repository |
| 原文导读、抽取和前端均假设有PDF页码 | `originals_profile.py:49、105`；`ingest_agent.py:199`；原文前端 | 同步接收通用定位，已知页码继续展示 |

开发历史及扫描 PDF 最小实验保存在[OCR迁入历史](/semantic/entities/projects/datgs/knowledge-base-v2/wiki-generation-and-concurrency.md#pdf-ocr的迁入历史2026-11-24核查)。

## 一份文件怎样处理完成

以扫描 PDF 为例：

1. 上传接口校验空间写权限，保留文件名和 MIME，将原件写入 DATGS 资源服务；事务创建原文、绑定原件并排入现有解析队列。返回表示“已保存并等待处理”。
2. Worker 领取原文任务，保存本次有效配置、稳定的 `processing_id` 和开始时间，启动续租。文件头识别确认 PDF 后，默认规则选中 `paddleocr_vl`。
3. 迁入的 Paddle provider 提交 `/layout-parsing`，按源实现轮询状态及获取结果。同一逻辑任务恢复时使用相同的幂等标识和总期限。
4. 解码器保留 Markdown、表格和资产；资产经 DATGS 资源服务暂存，图片引用按 DARPA 的 `resource://` 协议替换。整篇 Markdown 按源父子分块算法处理。
5. VLM 开启时，对已被正文块引用的图片执行源 OCR 与描述流程，新增 `image_ocr / image_caption` 块。这里保留源提示词、参数、清理和失败处理。
6. 原文仓储核验领取令牌、输入和版本，在一个事务内写入不可变版本、完整资产清单并绑定全部资源。成功后唤醒现有导读和知识构建流程；后续确认、索引及发布沿用 DATGS 现有状态。

知识素材执行相同解析步骤，最后由 `commit_parse` 提交到既有 `KnowledgeModel / ChunkModel`。两个入口分别拥有自己的业务事务。

知识素材保留现有多输入结构：原件、description.md和每份data_description附件分别调用共享解析服务，每份输入独立执行“解析→资产改写→整篇分块→图片增强”，完成后由素材服务合并提交。任务payload保存`input_states`，以来源relation和资源身份区分输入；description.md使用固定输入键，并随来源快照失效。每项保存独立processing_id、首次started_at及暂存资源记录，在首次外部请求前checkpoint；同一输入恢复沿用，输入或有效配置改变后更新。合并保留relation、resource_id和源内字符区间，合并Markdown的展示偏移和全局块序号单独映射；源块边界、父子关系与输入内部前后块链接保持原值。

```mermaid
flowchart LR
  A[原文服务：上传或重解析] --> C[共享解析服务]
  B[知识素材处理服务] --> C
  C --> D[DARPA：识别、选引擎、解析]
  D --> E[DATGS：暂存资产并映射引用]
  E --> F[DARPA：整篇分块、图片OCR与描述]
  F --> G[原文版本或素材提交事务]
  G --> H[现有导读、检索、Wiki构建]
```

## 必须保留的源行为

### 格式、引擎与选择

公开引擎固定为 `builtin / anydoc / markitdown / opendataloader / paddleocr_vl`。工厂中其他云端 provider 属于内部实现，本次沿用源公开配置的五项选择。

| 输入 | 新知识库默认选择 | 关键产物或约束 |
| --- | --- | --- |
| MD、Markdown、TXT、HTML、HTM | Builtin | 编码处理、标题、净化后的正文；CSV/JSON按源默认检测走Builtin |
| PDF、PNG、JPG、JPEG、BMP、TIF、TIFF | PaddleOCR-VL | 扫描与文字PDF采用同一默认规则；表格、公式、原位图片、独立输入图片原件 |
| DOC、DOCX、PPT、PPTX、XLS、XLSX | AnyDoc | 转换路径、表格、公式、图片位置、诊断警告；PPT保留转PDF行为 |
| DOCM、ODT、RTF、PPTM、ODP、XLSM、ODS、EPUB等 | 按源检测及选择规则 | AnyDoc支持这些格式；格式识别成功还须有provider支持 |
| MP3、WAV、M4A、FLAC、OGG | ASR专用分支 | 库内启用后转写；默认关闭，关闭时明确失败 |
| URL、手动文本 | 抓取或固化后，按实际文件类型进入上述流程 | URL逐跳检查并固定连接DNS；手动文本保存为UTF-8 Markdown |

从 `resolve_parser_engine` 原样保留规则顺序、首条命中、无规则时的选择逻辑及 Excel 选项。不能用一张简单后缀表替代文件头识别和源选择函数。明确选中的引擎未注册、依赖缺少、鉴权失败或解析失败，均按源实现失败；分块策略内部的 heading/heuristic/legacy 回退也按源算法保留。

Builtin、MarkItDown 和 OpenDataLoader 的实际能力亦迁入，包括 Builtin 扫描页资产、PDF阅读顺序、Excel工作表与行列信息。保留 `knowledge_base_type` 的语义：普通 AI4SS 空间为 `document`，DARPA专用电子表格模板过滤只在源规定的 `darpa` 类型启用。

### 配置与运行依赖

复用 `KnowledgeBaseModel` 已有 JSON 配置列及空间唯一知识库。原文上传已调用 `KnowledgeMaterialService.get_knowledge_base → get_or_create_space_base`；领取任务时按 `Original.domain_id → KnowledgeBase.domain_id` 取有效配置并冻结。

新知识库默认值直接取源 `management/knowledgebase_config.py` 与对应 schema：`strategy=auto`、父子块开启、父块4096字符、子块1024字符、overlap=200、`token_limit=0`、`languages=[en]`；VLM开启、描述语言`en-US`；ASR关闭。字段单位、校验和缺省值随源模型迁入；模型标识校验按下文明确的DATGS目录规则适配，既有token配置不当成字符配置使用。

贯通 schema、序列化、配置更新、前端表单与任务快照中的 `chunking_config / image_processing_config / vlm_config / asr_config`。ASR已有数据库列，补齐缺少的API与快照传递即可。模型配置使用DATGS已有模型与凭据入口解析；VLM/ASR请求构造、提示词和响应处理保留源语义。

解析设置沿用源 `paddleocr_vl_endpoint / paddleocr_api_key / trusted_parser_origins`，支持源环境变量别名。地址与密钥留在部署配置，不写进版本JSON、日志、设计或Git。源Paddle限额、请求参数和网络传输约束一起迁入：输入及响应96MiB、Markdown32MiB、单资产16MiB、总资产64MiB、最多1000资产；单次HTTP900秒、轮询2秒、总期限102600秒，以及源规定的重试。

新增依赖按源锁定 `firecrawl-anydoc==0.1.9`、`markitdown[docx,pdf,pptx,xls,xlsx]==0.1.3`、`opendataloader-pdf==2.4.7`。Pillow、PyMuPDF系列、markdownify、BeautifulSoup、Excel及HTTP库复用目标可兼容的既有版本，冲突通过源回归样本裁决后更新目标lockfile。运行镜像补齐LibreOffice和Java11+。复制AnyDoc子进程时必须改正其模块路径及仓库根定位，保留取消、超时与进程组清理。

## 在 DATGS 中落在哪里

| 对象 | 处理与职责 | 当前消费者与必要性 |
| --- | --- | --- |
| 新 `knowledge/parsing/` 包 | 迁入源parsers、provider、transport、chunking与multimodal核心，记录固定来源；只调整宿主依赖 | 资料与知识素材共享同一套格式及算法；避免两份独立实现继续漂移 |
| 新 `KnowledgeParsingService` | 组织读取源文件、解析、资产暂存与引用映射、整篇分块、VLM，返回结果及暂存资源；不领取或发布业务任务 | `KnowledgeOriginalsService`与`KnowledgeProcessingService`注入调用；当前不存在同职责服务 |
| `dependencies.py / contracts.py` | 装配共享服务及资源、模型依赖 | 继续使用最新DI结构；解析服务不反向依赖原文、素材或任务服务 |
| `originals_service.py / processing_service.py` | 保留权限、任务、续租、错误状态及各自提交入口；改为消费共享结果 | 兼容已有队列与原文/素材身份 |
| `resource_service.py`及既有资源仓储 | 扩展通用原件上传、解析引用解析和暂存资源续期 | 复用实际存储、绑定、授权和垃圾回收，资产不另建存储体系 |
| 原文、素材、任务仓储 | 扩展领取快照、受claim约束的checkpoint与续租；原子保存完整结果 | 现有版本和来源快照是结果能否发布的判断依据 |
| `originals_parser.py / originals_assets.py`旧调用 | 共享服务替代后移除当前原文链的本地重切和PDF重截逻辑 | 防止覆盖DARPA正文、边界或图片；历史版本仍可按旧schema读取 |

共享服务的内存契约包括源 `ParsedDocument(markdown, sections, quality_signals, warnings, assets)`、源chunk rows，以及DATGS暂存资源清单。`sections`保持源语义，不能将标题区间当作物理页面。业务服务将这些结果显式映射到各自ORM字段，禁止将整个结果字典直接`**parsed`解包进版本模型。

### 资产引用与分块顺序

保留源资产身份校验和按内容去重：`parser-asset://{sha256}`必须匹配实际字节。这里沿用源已有哈希的实际用途，不新增配置指纹或第二套内容身份。

DATGS已有22字符`ResourceModel.handle`，`reserve_temporary`已随资源ID生成并保证唯一。资源仓储的view补充返回该字段，共享服务直接用它改写为`resource://handle`，再执行分块；清单以handle作为asset_id关联既有resource_id。读取时仅在已授权版本或素材绑定内解析。沿用已有唯一约束；若分块前换成UUID或HTTP地址，字符串长度变化会改变块边界和字符位置。

顺序固定为：保存资产并改写图片引用 → 整篇Markdown父子分块 → 图片OCR/描述。保留源标题上下文、原子表格/公式/代码保护、parent/child、前后块链接和字符区间。检索投影仅收 `text / image_ocr / image_caption`，父块提供上下文；导读及Wiki的主输入取这些叶子证据，按父子关系补上下文，避免父块重复计入正文。

VLM沿用源“正文引用绑定图片”的条件、OCR与caption两次调用、图片归一化、空回复处理、并发和预算；失败取消同组任务并让解析失败。未绑定到正文块的图片仍保留在资产清单，沿源实现跳过OCR与描述增强。

### 数据存放与最小迁移

| 数据 | 存放位置及读写方 | 变更 |
| --- | --- | --- |
| 原文输入与运行上下文 | `Original.parse_context`：`source`记录upload/manual/url及原始与最终URL；`run`记录processing_id、started_at和配置快照；原文worker读写 | 新增一个`json_document`列；原文目前没有任务JSON，远端恢复需要持久事实 |
| 知识素材任务上下文 | `TaskPendingOp.payload`的源快照、配置和逐输入`input_states`；素材worker读写，每项独立保存远端身份、开始时间和暂存资源 | 扩展现有JSON，无新任务表 |
| URL待抓取原文 | `Original.resource_id`在尚未完成抓取时为空，source.url必须存在；上传和手动文本仍须绑定资源 | 允许空值；仓储校验此条件，所有下载/claim路径同步处理；用于保持异步URL任务和原文身份 |
| 页数 | `OriginalVersion.page_count`，仅已知物理页数写正整数 | 允许null；无页数格式及未知输出需要此表示 |
| Markdown及块 | 原文既有`markdown/chunks`；知识素材既有parsed resource及ChunkModel字段 | 原文`text/chunk_id`映射源`content/id`；扩展现有JSON保存chunk_type、父子关系、字符位置和真实定位；素材不再硬编码text |
| 资产与解析诊断 | 原文既有`assets`清单升schema2，保留artifact_id/inventory_status/assets及每项asset_id/file_name/resource_id，增加parse节点存engine/version/warnings/quality_signals/配置快照；素材用既有metadata_保存等价信息与资产映射 | 无新版本metadata列；纯文本也保存空资产清单及parse诊断 |

迁移使用DATGS已有`json_document / uuid_column_type`及跨数据库写法，兼顾PostgreSQL与达梦。当前三个必要结构变化为：新增原文parse_context、放开URL前的resource_id空值、放开未知page_count空值。现有分块和资产JSON可承接其余结果；不新增逐页表、资产别名表或另一套任务表。

## 输入、预览与引用的接口契约

| 操作 | 接收与完成语义 | 需要贯通的既有位置 |
| --- | --- | --- |
| 上传或替换原件 | 先保存原件资源，再创建/更新原文并排队；保留真实后缀、MIME及文件名，支持源provider实际接受的格式 | `store_pdf_upload`改为通用文件保存，`originals.upload`及`vfs_service.py:130`共同调用；前端移除仅PDF校验与强制MIME |
| 新建URL原文 | 新`POST /originals/url`接收url、title及源支持的文件名/类型提示；校验公开HTTP(S)地址，事务保存pending原文与URL，异步抓取。成功抓取后受claim约束地绑定原件资源，再解析 | 复用原文队列、source快照与资源绑定；抓取前下载返回409并展示等待状态，失败保留同一原文身份 |
| 手动文本 | 新`POST /originals/manual`接收title/content/folder_path；正文固化为`manual.md`后走相同上传建档流程 | 复用资源与原文创建代码；已有MaterialNote仍经知识素材入口使用共享解析服务 |
| 读取原件 | 新`GET /originals/{id}/source`返回真实MIME/文件名，复用现有`pdf_resource`的空间、版本、发布及resource active校验 | 保留`/pdf`供既有PDF调用，实际非PDF返回415；URL未抓取时返回409 |
| 阅读解析正文 | 复用`GET /originals/{id}/document.md?version_id=...`；前端为非PDF或未知页码提供Markdown预览及chunk定位 | `open_markdown`、source/pdf、manifest和asset共用下述当前版本阅读权限；资产URI在已授权版本清单中解析 |
| 配置及重解析 | 有效解析配置进入任务快照；显式重解析新建逻辑processing_id，重用已保存原件。URL已有资源时按源行为重解析保存的内容 | 沿用现有配置和reparse接口；重解析对Wiki引用的撤回、版本失效及重新确认继续按DATGS现有规则执行 |

URL抓取复制源`SafeURLFetcher`的120秒总期限、最多5次重定向、逐跳及连接时DNS校验、响应大小约束、空正文和压缩响应处理。抓取成功的资源绑定与原文resource_id更新必须核验当前claim；旧worker的迟到抓取结果不能更换原件。手动和URL入口均沿用原文空间写权限。

原文仓储内统一当前版本的阅读可见性判断，供source/pdf、document.md、manifest及asset读取复用。管理者按现有scope可读当前未发布版本；普通成员沿现有PDF规则，满足已索引、已发布导读或已发布Wiki证据任一条件即可阅读。所有入口均核验空间、原文未删除、请求版本为当前版本；资产还须属于该版本清单且资源active。跨空间、旧版本和已回收原文继续拒绝。搜索保留现有索引就绪要求。这样导读或Wiki已发布、索引尚未完成时，正文与图片仍有一致的阅读权限。

### 真实位置如何进入导读和 Wiki

源Paddle解码器按`layoutParsingResults`顺序拼接Markdown，当前统一`ParsedDocument`没有逐页位置或bbox；标题section也不代表物理页。迁入时保持源正文和分块算法。已明确的物理页标记、表格位置或其他源定位可以保留，未知位置使用null。

引用身份统一使用已有的`(original_id, version_id, chunk_id)`，逐字摘录继续核验对应正文；`page`只承担已知时的展示。chunk可带`source_locators`，区分正文字符区间与真实页码、工作表等原文件位置。源没有给出的页码、bbox或音频时间不生成猜测值。跨页块保留原分块边界，只有存在可靠页区间时才展示区间。

以下消费者在同一功能中修改，不能只放开存储字段：

- `originals_profile.py`：`_Citation.page`改为可空，输入不再因未知page报`profile.invalid_chunk`；引用查验按chunk身份与正文执行。图片通过资产handle、父文本块关联，按页关联仅在页码已知时辅助使用。
- `ingest_agent.py`与相关提示词、证据类型：保留chunk_id/quote，page可空；未知页码显示来源及正文位置，取消强制“第N页”和仅保留正整数页码的过滤。已有页码引用维持原值。
- `originals_index`、搜索返回、profile/ingest输入：按chunk_type识别父块和叶子证据；旧版本没有chunk_type时按text读取。
- 知识素材列表、索引、命中复核、Wiki输入和引用失效：同时处理chunk_type、parent_chunk_id和context_header。块及其现有祖先均存在、属于同一资料且启用，才可作为有效叶子证据；当前源结构最多检查父块和祖父块。父块不生成独立检索文档，在本轮索引完成时同步维护现有就绪状态。启停父块或带图片子块的文本块时，复用既有索引清理、重建及Wiki失效流程，将影响范围扩到后代；前端素材管理显示块类型与父子关系，继续使用已有启停接口。无需新增effective_enabled或另一套块状态。
- 原文仓储的资产Markdown：直接使用源图片原位和资源映射，移除追加PDF截图及固定“第N页”的处理，防止同一图片重复进入正文。
- 前端资料入口、引用展示和下载：PDF且有可靠页码时使用`iframe#page`；其他情况打开当前版本Markdown并定位chunk。图片OCR或描述引用定位到对应资产及其块正文。阅读入口使用上述统一可见性，搜索另保留索引就绪要求。

旧资料已有的页码与引用不回填或改写。任何未知页码都不能填1、用段落序号代替，或通过重新按页切块改变DARPA分块边界。

## 模型调用的宿主适配

DATGS现有`app.core.llms.llm.get_llm`提供聊天模型，统一配置加载已经在HTTP和Celery启动时初始化。视觉消息可复用现有`image_url`消息格式，但知识库图片读取使用自己的资源权限与版本。

ASR当前没有现成转写客户端。在同一LLM配置模块增加窄的已解析配置读取接口，复用`LlmProviderSettings.substitutions / load_yaml_config`的模型名、地址、凭据和timeout。迁入源模型adapter的视觉与转写分支以及它们实际使用的传输规则，接收该配置；ASR保持独立转写请求，不能走聊天`ainvoke`。应用只配置所用视觉、转写模型引用，不复制DARPA整套模型管理数据库或再维护一份凭据。

VLM与ASR的配置标识统一采用DATGS现有`provider/name`，启用时校验目录引用。ASR的model_id校验明确替换源“空值或application:asr”限制；不增加application别名层。窄配置读取接口返回已完成凭据替换的模型定义，由迁入adapter映射地址与源协议参数。视觉及转写的请求正文、响应提取、失败规则、源支持的具体模型和音频限制保持源行为。

源请求构造、参数、返回正文提取、超时、重试与错误净化是行为一致的范围；配置解析按目标现有目录适配。有效配置快照记录模型引用及非敏感参数，凭据在执行时从现有入口读取。

## 长任务、取消与资源的一致性

### 领取与恢复

现状中，原文Celery上限为810/840秒，租约15分钟；素材应用层3600秒、Celery3660/3720秒、租约5400秒。Paddle源总期限为102600秒。只更换provider会被这些上限提前终止。

采取现有Celery中的专用`ai4ss_parsing`队列承载`drain_originals / drain_operations`，增加对应worker部署配置，隔离可持续数小时的解析与现有default队列。任务注册、TASK_ROUTES、Beat恢复及notify派发一并修改。该worker及这两项task明确关闭通用soft/hard时限，由源parser/model/fetcher各自的有界超时负责；素材`DOCUMENT_TASK`分支移除3600秒外层截断，其他操作及原文index阶段保留原有阶段上限。

当前固定Celery为5.3.4。部署配置必须同时处理worker pool默认时限与task时限；单独传None或0可能继承pool默认值。专用worker使用`--time-limit=0 --soft-time-limit=0`，对应两项task显式为0，其他worker继续原配置。实施时以当前lockfile的真实worker验证生效，证据包括超过原840秒阈值的正常解析和default队列任务仍可执行。有关继承关系可核对[Celery5.3.4源码](https://github.com/celery/celery/blob/v5.3.4/celery/worker/request.py)及[billiard源码](https://github.com/celery/billiard/blob/v4.2.0/billiard/pool.py)。

每次有效领取启动60秒续租；原文沿用15分钟窗口，素材沿用5400秒窗口。续租、checkpoint和最终提交都必须核验当前领取令牌、任务身份及来源快照。每份输入的首次外部请求之前，先保存其独立processing_id、started_at及有效配置；原文单输入写parse_context.run，知识素材多输入写payload.input_states。租约过期重新领取同一输入时保留这些值；原文version_id仍按现有claim规则生成。Paddle的幂等键只依赖processing_id，各输入不得共用标识。

新的上传替换、显式重解析或配置变更引起输入失效，产生新逻辑任务及各输入的processing_id；同一输入的worker恢复保留旧值。素材任务`invalidate`重建payload时必须区分这两种情况。源总期限按每份输入各自首次started_at连续计算，恢复不延长远端处理期限。

复用每60秒的Beat扫描与现有`claim_next`过期领取逻辑恢复任务，继续使用各链既有领取/失败上限。源provider内部HTTP重试与业务任务领取是两层不同机制；终态错误保留源类别和诊断，不因更换worker而重置HTTP总期限。

### 事务、取消与暂存资源

| 触发或不变量 | 处理与最终结果 |
| --- | --- |
| 一份输入只发布当前领取的结果 | 解析、HTTP和模型调用在事务外；发布事务内核验claim、任务、原件/配置快照，写版本或替换分块并绑定全部产物；失去claim的结果不发布 |
| 资产引用必须可解析 | 发布时每个resource引用均有manifest映射和有效资源绑定；正文、块、manifest及绑定一起提交。缺失资产按源语义失败，不保存貌似完整的版本 |
| 暂存资源24小时过期，长任务仍在使用 | checkpoint记录本次暂存资源ID；同一受claim约束的续租顺便延长未绑定产物的过期时间；完成时改为持久绑定 |
| 续租失败、原文删除或输入被替换 | 取消解析协程，设置同步parser的cancel_event，按源`parse_source_async`等待线程/子进程清理完成；迟到结果被claim拒绝 |
| Worker被硬中断 | 现有扫描在租约过期后恢复同一processing_id；未绑定临时资源交既有回收器清理；已提交事务按数据库状态读取 |
| 存储、OCR或VLM失败 | 记录失败阶段及净化错误；不发布半套分块和图片，暂存产物由既有无binding回收机制处理 |
| 原文或素材重解析 | 旧版本及其资源按既有引用生命周期保留；新解析不能直接删除旧物理文件。源代码的“替换后立刻删除retired路径”改接目标绑定与回收机制 |

AnyDoc清理失败的`ParserCleanupError`必须传播并记录；不能只取消`to_thread`等待而让其继续持有可发布状态。远端作业是否继续运行遵循源provider实现，恢复通过稳定幂等键衔接。源没有远端终止接口的部分不新增“已终止远端作业”的成功承诺。

## 现有配置、数据与发布

已有解析版本原样保留，按schema1或缺省text读取；新增结果使用schema2。已有图片和引文按原版本读取，不批量补造位置或覆盖正文。用户明确触发重解析后，才将该资料切到新流程并执行现有撤回与重新确认规则。

配置迁移先导出AI4SS空间现有非敏感配置及变更清单。可被DARPA配置模型合法表达的同名设置保留；旧`chunk_tokens/overlap_tokens`等目标专有字段停止驱动新分块，改用DARPA默认值，并在变更清单记录原值及生效值。模型绑定保留可解析引用；无效VLM/ASR配置阻断启用并在迁移报告列明。新队列中的任务保存迁移后的完整有效配置；待处理旧任务根据其来源重新排入新逻辑任务，禁止运行到一半混用两套配置。

发布顺序：准备解析依赖与Paddle/模型配置 → 执行兼容性数据库迁移及配置预检 → 同步部署前后端、专用worker和队列路由 → 以隔离资料验收 → 开放新上传和显式重解析。迁移及切换前排空或受控终止旧解析任务，再重排未完成资料；保留原件、旧版本和来源快照。

停止条件为真实样本缺字/丢图、块边界差异、权限泄漏、重复远端提交、租约无法恢复或两条链仍有本地旧解析调用。出现这些问题时暂停新派发，保留任务和诊断，由前向修复继续；已发布schema2和非PDF资料要求阅读端保持兼容。

## 实施次序与验收

按依赖顺序形成四个可审查阶段，每阶段只交付同一主题的代码和验证；完整功能在第四阶段完成。

1. **迁入共同核心。** 导入解析、分块、多模态及实际模型适配，装配`KnowledgeParsingService`；打通源配置和运行依赖。复用源测试先固定输出、请求和失败行为。
2. **贯通两条写入链。** 扩展最小模型、checkpoint、续租、队列和资源生命周期；原文与素材共同使用源块及资产，完成真实Paddle/AnyDoc解析。任何入口不能遗漏重解析及VFS替换。
3. **贯通位置与格式消费者。** 同步导读、ingest、索引、搜索、资源权限、通用下载及前端；补齐URL、手动文本、音频配置入口。验证未知页码也能生成并核验引用。
4. **完整比较和发布准备。** 同一批样本在两套固定版本中运行，提交逐项差异及修复证据，完成两个数据库后端、真实worker恢复和前端验收。

### 样本与精确断言

优先复用DARPA现有unit/contract样本及非敏感文件。私有业务原件通过已授权RustFS URI读取，不把原件、密钥或完整业务响应写入LifeKernel Git。真实响应作为测试输入时清楚标明来源，不使用编造响应充当真实服务验收。

| 场景 | 验收结果 |
| --- | --- |
| 文字PDF、扫描PDF、混合PDF，包含双栏、表格、公式及图片 | 默认真实调用Paddle；全篇Markdown、图片字节、合并表格及公式结构与源一致；源有的扫描页不再被本地text_missing路径丢弃 |
| PNG/JPEG及带合并单元格表格的图片 | 保留原图与解析图片；普通表格转Markdown，rowspan/colspan按源保留清理后的HTML；VLM OCR/caption结构及关联一致 |
| DOC/DOCX/PPT/PPTX及含图片、母版的Office文件 | AnyDoc转换路径、正文、图片原位与缺少位置警告一致；转换失败和取消后的进程清理可核查 |
| XLS/XLSX、CSV、JSON、HTML、MD | 工作表/行列、公式及缓存值警告、首行表头选项、编码和隐藏内容处理一致 |
| 公开URL重定向、空正文、超限、私网跳转 | 最终公开URL及文件类型正确；各失败按源规则停止，不留下已发布空版本 |
| 音频关闭/开启/空转写 | 关闭时明确失败；开启时同模型/语言发转写请求，保留源输出与空转写失败 |
| heading/heuristic/auto/legacy与父子块开关 | 同一解析正文及配置下，正文、字符区间、上下文、父子/前后关系逐项相等；只规范化随机ID及等长handle，不能忽略真实边界差异 |
| 引擎缺少、401、429、服务失败、页数不符、图片损坏 | 不混入其他引擎结果；重试次数、错误分类、警告及终态与源实现相符 |
| 超过840秒、租约中断、worker重启、重复通知、输入替换、存储失败 | 正常长解析不被旧上限杀死；恢复使用同一幂等标识；旧claim不能发布；原件不丢失且无持久孤儿资产 |
| 同一素材带两份不同PDF，第二份提交后worker崩溃 | 两份输入使用不同远端处理身份；恢复沿用各自标识，分别取得对应结果，分块与资产保留正确relation/resource_id |
| 无页码OCR/Office来源进入profile、Wiki和检索 | 引用定位到正确版本及chunk，quote经过核验；未知page为空；点击可读对应正文与图片，无错误PDF跳转 |
| 导读或Wiki已发布，原文索引未完成或失败 | 同空间读者可按既有PDF规则读取source、document.md、manifest和对应图片；搜索继续排除索引未就绪资料 |
| 禁用父文本块或带图片证据的文本块 | 对应后代文本、图片OCR和描述退出检索及Wiki输入，已有Wiki证据同步失效；重新启用按当前祖先状态重建 |
| 启用DATGS目录格式的ASR模型引用 | provider/name配置通过宿主校验并进入源转写协议；无效模型和源不支持的模型明确失败 |
| owner、同空间读者、其他空间、未确认及已发布版本 | 继承当前DATGS发布与可见范围；Markdown、原件、图片和检索返回均无越权 |

源测试入口包括`test_knowledge_parsers.py`、`test_knowledge_paddleocr_vl_batches.py`、Paddle真实contract、AnyDoc/Office转换、spreadsheet reader和parser transport。同时保留DATGS现有来源快照、任务争抢、版本引用和资源回收回归。纯核心对同一真实响应做精确比较，端到端验收再检查真实请求、存储、索引及前端行为。

### 观测与当前验证状态

复用目标`app/core/observability.py`的Langfuse客户端及现有LLM追踪，保留目标`langfuse>=4.14.1,<4.16`的lockfile解析版本，本次不改SDK版本。按[现行文档](https://langfuse.com/docs/observability/best-practices)关联一次解析及其引擎、分块、VLM/ASR调用，记录稳定操作名、版本、processing_id、模型、耗时、用量及错误阶段；API Key、原始文件字节和业务正文不额外进入日志。普通运维仍可从数据库任务状态和日志定位错误，追踪关闭不影响解析。

已按固定源码实现迁入，并执行本页记录的精确对照、真实OCR/模型服务、持久化、队列、权限和前端定向验证。上述样本表继续作为验收标准；当前尚未验证的真实达梦、浏览器交互与部署条件见实施状态。

独立技术审阅：v1（274行）初审需修改；v2定向复核多输入身份、阅读权限、父子块启停、ASR标识及既有resource.handle五项修订后通过。实现审查发现并修正handle下载、Wiki历史资产绑定、配置失败预算及VFS锁顺序等问题；收尾复核通过。
