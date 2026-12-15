---
type: Note
title: AI4SS 导航与面板细化
description: UI问题15、20—22、25—26：Dashboard切换、目录、面板滚动与页签
tags:
- wiki-curation
status: draft
generated:
  by: agent:jarvis
  at: "2026-12-15T20:29:01+08:00"
sources:
- id: original-record-1
  resource: git://lifekernel/cabc4621e8e9e089c6c5e082abdcc20068530891/wiki/projects/datgs/ai4ss-ui-issues.md
  author: project:lifekernel
---

# AI4SS 导航与面板细化

相关入口：[AI4SS UI 问题记录](/semantic/entities/projects/datgs/ai4ss-ui-issues.md)。

## 15. Dashboard恢复、切换闪回与内容区拖宽（2026-10-31）

本人在连体侧栏部署后指出Dashboard应保留原来的完整空间导航，并反馈切换闪动；随后用截图标出白色预览区与灰色研究画布交界，要求保持外观、加入左右拖动调宽，不增加分割线。已交付PR1317，按本人确认合入并于17:30部署5000。项目页连体页签保留，Dashboard恢复原导航；闪回逐帧复现并修复，透明边界支持拖动、取消、键盘及宽度限制。验证与当前版本统一见[左侧栏实施记录](/semantic/entities/projects/datgs/ai4ss/frontend-deployment-2026-10.md#10月31日左侧栏设计迭代)。

## 20. Dashboard切换错位与问题生成状态空档（2026-10-31反馈，11月1日交付）

本人反馈从Dashboard进入项目时动画卡顿、返回首页闪动，提出排查CSS与Motion是否冲突并统一使用Motion；同时反馈生成问题时缺少“正在思考”，页面像卡住。

核对5000对应的`develop@569d6905`及真实页面计算样式，画布和面板CSS过渡时长为0秒。左侧工作区是普通`aside`，CSS立即在280px与416px间切换；右侧画布通过Motion布局动画逐步移动，造成两边边界不同步。既有浏览器夹具逐帧采样中，进入项目时最大重叠134.49px，返回首页时最大空隙136px。修复后外侧工作区、内容面板和右侧画布统一使用Motion布局投影，内容子节点使用位置投影，Logo用平移与缩放代替逐帧变更字号、宽度与定位；拖动时关闭左侧布局缓动。修改后桌面往返采样的边界误差均低于0.001px。

生成问题有两处可复现的提示空档：正文仍标记为`is_streaming`时，“正在思考”会被隐藏，而模型可能正在继续生成工具参数；`ask_user_question`处于`running`时又被计入活动工具，但专用视图没有运行提示，输入未齐时可返回空内容。修复使运行中的线程持续保留思考提示，问题工具运行时显示“正在整理问题”，完成生成后交给既有等待回答卡片。

实施位置为`fayu-dev-tsk:/home/tsk/projects/datgs/worktrees/datgs-frontend/ai4ss-motion-thinking`，分支`user/tangshaokun/ai4ss-motion-thinking`，来源`cbd78cbbaf27a05cf1bc84f77ebe2f36cdfb3abe`。81个不同的定向回归通过：应用组合28项、工作区视图与控制器25项、会话滚动／问答／进度28项；其中新增7项进度测试，3项在基线失败、修改后通过。AI4SS专项类型检查通过，正式`NEXT_PUBLIC_SERVER_URL=/api yarn build:customer ai4ss`构建199.35秒通过，保留既有policy-simulation的Arco图标导出警告。

11月1日交付[PR1321](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1321)后，本人明确授权合并、部署develop并清理工作树。云效合并API返回405，随后在独立合并工作树以普通`--no-ff`合并并正常推送至`develop@3b6ee4138f2a930c8c8f5a96ac899ae96f2cb9e7`，云效确认`MERGED`。合并结果与已测来源无文件差异；00:20前已完成5000正式构建及部署，页面、18个静态资源、API代理与公网入口验证通过。运行版本、备份与日志见[当前部署记录](/semantic/entities/projects/datgs/ai4ss-frontend-components.md#空间项目管理与视觉统一当前)。

桌面浏览器使用模拟业务接口验证边界同步，未据此给出帧率结论。浏览器随后连接持续超时，窄屏视觉复验与真实后端生成问题的完整旅程未完成；本次部署未重复浏览器旅程。浏览器夹具保留`measure-motion`和`progress`参数，方便后续复验。临时Vite服务与SSH隧道已停止，5006保持原运行进程。

部署验证后，确认两个任务工作树没有未交付修改、进程占用或容器挂载；修复树的忽略内容仅为依赖和构建产物。已用`git worktree remove`回收`ai4ss-motion-thinking`与`ai4ss-pr1321-merge`，保留对应分支、提交及远端成果，可重新创建工作树。

### 11月1日续验：整体过渡建议与隐藏回归

本人进一步明确不舒服的时序：项目返回首页时工作区先折叠，首页进入项目时工作区突然出现。随后补充说明截图中的“空间 / 项目”入口消失，并确认动画结束后仍然缺失。部署版本的`showHome`立即将左侧切为`space`并隐藏项目页签，右侧项目画面继续执行0.5秒淡出；进入项目时左侧内容同样立即切换。Jarvis提出把首页与项目各作为完整画面交接，侧栏与主内容同步淡入淡出，退场期间保持布局尺寸；手动收起保留独立操作。制作约320ms、12px轻移的交互示意后，本人明确“就这样，开始改”。

显示回归另已准备修复。独立Chromium对当前5000构建使用模拟API，并以开发机既有Vite夹具对照，均复现返回首页后目录持续为零尺寸；实际残留样式为`translate3d(-140px, -450px, 0px) scale(0, 0)`，即使元素已解除`hidden`也未恢复。截图中的导航使用相同的`hidden`与无条件`layout="position"`组合。本次在`ProjectWorkspaceView.tsx`六处按可见性启停Motion布局测量，覆盖导航、内容面板、空间目录与预览、项目目录与预览。

显示修复`9a447255`先交[PR1322](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1322)，初版53项回归与四档宽度各三轮往返通过。本人确认方案后，继续在开发机同一分支`user/tangshaokun/ai4ss-workspace-visibility`实现整体过渡，基线为`origin/develop@3b6ee413`，最终来源`a03341096ffcc0a5f0fee1c9766731fee48eb0fc`，PR标题更新为“统一AI4SS整页切换并修复工作区导航消失”。

两个常驻页面容器各自包含侧栏与正文，单个Motion进度驱动320ms透明度与12px轻移。过渡期间停用内部布局动画，项目退场时保留页签、面板宽度和当前预览。项目文件控制器与研究会话保持单实例，首页／项目分别保留目录与空间文档选择；目录快照按项目、对话和版本识别，切换页签时保留已经加载的内容。隐藏节点继续按可见状态退出布局测量，当前页之外的完整页面设为`inert`。

最终72项不同的回归通过：应用29、空间工作区与文档原件5、项目状态／视图／控制器29、真实文件阅读器组合9；AI4SS类型检查通过。`NEXT_PUBLIC_SERVER_URL=/api yarn build:customer ai4ss`正式构建212.02秒通过，buildId为`mmAbHOVBEZzSrLYc30Edo`，保留既有policy-simulation Arco图标导入警告。独立Chromium使用模拟接口，在1440、1024、780、390px各完成两轮往返逐帧采样：面板宽度稳定、入场透明度连续、退场后无闪回，实际点击页签、收起展开、键盘调宽和项目预览均通过。1440与390px另外验证空间文档每个已打开页面仅加载一次、预览与研究草稿在收起后往返保留、“正在整理问题”可见；真实后端问答验收范围保持原状。

本人随后明确“合入并部署”。云效合并API返回405后，在独立合并工作树以普通`--no-ff`合并并正常推送至`develop@e85c6a6740f9691f08c58c32aef8be15cb91dcbe`，云效确认`MERGED`；合并结果与上述已验证来源无文件差异。11月1日04:38完成原5000实例部署，正式构建197.71秒通过，页面、18个静态资源、API代理和公网入口验证通过。具体运行版本、配置备份和恢复位置见[当前部署记录](/semantic/entities/projects/datgs/ai4ss-frontend-components.md#空间项目管理与视觉统一当前)，5006进程保持原样。

本轮Vite与SSH隧道已停止，修复工作树`ai4ss-workspace-visibility`及合入工作树`ai4ss-pr1322-merge`均已回收；回收前确认没有未交付文件、进程或容器挂载占用，分支和远端成果保留，可恢复。交互示意保存在当前会话的可视化目录，作为讨论材料。

## 21. 项目目录搜索与首页／项目推移感（2026-11-01）

PR1323部署后，本人提供“上传文件／工作区／成果”目录截图，觉得顶部空，询问是否缺少文件搜索栏；同时反馈首页与项目切换很快，缺少“推过去推回来”的感觉。Jarvis建议加入文件搜索并恢复约450–500ms的连续布局变化，本人随后明确“开始改吧”。

只读核对开发机`datgs-frontend@40a54d23`：`ProjectWorkspaceView.tsx`的项目目录直接显示`DirectoryBranch`，右上角为独立收起按钮，没有搜索输入或文件名筛选。文件树节点已有文件名、路径和子目录，可以基于当前目录数据实现文件名筛选，继续复用已有打开文件回调。

问题来源为PR1322的`a0334109`：整页切换时长为0.32秒，用同一个Motion进度驱动透明度和12px横移，切换期间停用画布内部布局动画。此前版本的Motion默认时长为0.5秒，画布位置和尺寸由布局动画连续变化；PR1323未调整这段动效。对照依据为[Motion布局动画](https://motion.dev/docs/react-layout-animations)。

已在开发机独立分支`user/tangshaokun/ai4ss-file-search-push`实现并交付[PR1324](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1324)，基线`origin/develop@40a54d23`，来源`6f89cb59`。目录顶部的“搜索项目文件”与收起按钮同排；按文件名递归匹配，不区分大小写并忽略首尾空格，未展开目录内的文件也可命中，结果显示路径并复用现有预览。清空或按Esc恢复原目录展开状态；面板收起、首页往返保留搜索，切换项目或对话清空搜索词。

首页和项目改为共用持续挂载的画布外框及Logo，用500ms原生Motion布局变化连续移动侧栏和画布边界；两边内容保留挂载并同步交接，文件控制器和研究会话保持单实例。隐藏侧栏与正文均设为`inert`，手动收起和调宽保留原有入口。

本人在过程中指出输入出现红框，进一步澄清要去掉框，并追加问题卡片“告诉Agent其他意见”的同类问题。最终搜索栏没有边框或焦点描边，聚焦时只加深搜索图标；问题输入区去掉描边，保留已有整行淡粉色底色和输入光标。Jarvis建议采用这种轻量提示，按钮和页签继续保留键盘焦点反馈。[W3C焦点可见性说明](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible)将文本区输入光标列为一种可见的焦点提示。

71项不同的定向回归通过：应用30、组件4、空间工作区3、首页6、项目视图10、文件控制器18；`yarn typecheck:ai4ss`通过，`NEXT_PUBLIC_SERVER_URL=/api yarn build:customer ai4ss`正式构建211.98秒通过，保留既有policy-simulation的Arco图标导入警告。浏览器使用模拟接口验证搜索、预览、Esc清空、面板收起及键盘调宽、首页往返保留搜索和宽度；逐帧样本确认画布左边界280px到416px及反向单调移动，调宽至约436px后也连续回到280px。691px和291px窄屏无横向溢出；两处文本输入的outline均为none，问题切换保留其他意见草稿，控制台无error。本轮未运行真实后端研究任务。

本人随后授权“合入并部署”。PR1324已通过云效官方流程普通merge进入`develop@34345545f0f11b31d82a161ac5aac47152d544ae`，状态为`MERGED`，合并结果与已验证来源`6f89cb59`无文件差异。11月1日11:09完成原5000实例部署，正式构建214.56秒通过；页面与18个静态资源逐文件匹配，API代理及公网入口验证通过。实际运行版本、环境核验、日志和回退位置见[部署记录](/semantic/entities/projects/datgs/ai4ss-frontend-components.md#空间项目管理与视觉统一当前)。

## 22. 研究空间与项目的视觉层级混淆（2026-11-01）

本人提供空间首页与项目页截图，明确空间对应研究方向，并反馈两者视觉上有些分辨不出区别。本轮请求为界面分析。依据为[空间首页截图](/home/Shaokun.Tang/Projects/LifeKernel/projects/agents-workbench/.local/uploads/pick-AmarBV/clipboard-e9e77cfb-043a-49a7-918c-ae8e6b356963.png)和[项目页截图](/home/Shaokun.Tang/Projects/LifeKernel/projects/agents-workbench/.local/uploads/pick-O5Fnlr/clipboard-87c11d2a-1fcb-484f-9ccb-3caaef07cd82.png)，原图仍位于当前附件路径。

Jarvis根据截图判断：空间名“蓝藻分割”和项目名“未命名”在主内容顶部采用近似字重、同样的双向切换箭头，标题没有类型说明；进入项目后，页头缺少所属空间名称。左侧“空间／项目”页签呈现为同级入口，容易掩盖空间包含项目的关系。“未命名”进一步削弱项目识别。

建议把身份和归属集中到主内容页头：空间首页用小字“研究空间”配空间名；项目页用可返回的所属空间路径配“项目”类型和项目名。项目图标复用已确认的红色文档图标，空间采用有区别的容器图标；双向箭头继续表达同类对象切换，并明确各自切换范围。左侧页签可用“空间导航／项目文件”表达面板用途，空间导航仍包含资料、项目和知识素材。未命名项目至少显示“未命名项目”。[Carbon面包屑规范](https://www.carbondesignsystem.com/building-blocks/core/components/breadcrumb/guidelines)提供了显示当前位置、父级关系与向上返回的通用依据。

以上为初轮建议，沿用第9节已确认的切换控件习惯，并遵循PR1323将项目名集中到主内容页头的安排；未修改产品代码或进行线上交互复验。

本人随后要求进一步思考高水平UI设计方案并可视化。Jarvis制作了[首轮交互稿](/home/Shaokun.Tang/.codex/visualizations/2026/11/01/01a194f7-91e9-7741-aea3-3566a2e45754/ai4ss-space-project.html)，提供“常驻空间”和“专注项目”两版，把Dashboard重组为项目列表概览，并把项目文件区改为弹出入口。本人指出“和我们现在布局差太多了吧，我们不是dashboard＋项目的吗”。首轮两版因偏离当前布局而不再作为推荐方案；交互选择某个预览不表示本人批准该方案。

**当前约束：保留Dashboard＋项目工作区。** 本轮视觉优化集中于空间与项目的身份和归属，保留Dashboard的六张研究线索卡片、右侧最新项目和研究发起区；项目页保留左侧“空间／项目”资料范围入口及文件目录、中间研究对话、右侧任务和知识素材。侧栏的范围切换仍只改变左侧内容，不切换右侧项目。

[修订交互稿](/home/Shaokun.Tang/.codex/visualizations/2026/11/01/01a194f7-91e9-7741-aea3-3566a2e45754/ai4ss-dashboard-project-refinement.html)已按原截图恢复上述布局。页头最初采用所属空间小字、项目类型和项目标题两行，并保留返回和切换按钮；本人先指出左侧返回箭头奇怪，移除后又提出右侧切换按钮不如直接使用“研究方向名字 > 当前项目名字”。

**当前页头建议：研究方向名 › 当前项目名。** 交互稿将项目页头合为一行，研究方向用浅色、当前项目用深色；移除独立返回箭头、双向切换按钮、类型副标题和头部文档图标。点击研究方向名返回其Dashboard；Jarvis将项目名本身设为同方向项目列表入口，用悬停底色和文字提示说明切换动作。Dashboard保留研究空间标题，其他区域沿用现有布局。单行路径来自本人的明确建议，名称点击的具体交互仍待本人验收。

前一版已对照原图查看两种场景，验证Dashboard六张卡片、项目进入与归属返回、项目页左侧资料范围切换；约1024px容器保留三列卡片，约306px窄屏往返均无横向溢出。本轮查看单行页头及较长项目名，验证了通过项目名称菜单切换项目、返回所属方向Dashboard的操作。修订稿为当前待验收建议，本轮未修改产品代码。

## 25. 项目右侧任务列表独立滚动与知识素材固定（2026-11-02）

本人提供项目右侧栏截图，明确上方任务对话列表应与下方知识素材分离：滚动时只移动任务列表，知识素材固定在侧栏底部。原图为[本人附件](/home/Shaokun.Tang/.codex/attachments/6499caf1-fea8-46e9-b548-4e50f4c531c9/codex-clipboard-8a83dd57-7650-4350-b38b-3bb8e8d45f53.png)。

`ConversationNavigator`已将任务列表和知识素材渲染为相邻区域，但`.navigator`最外层使用`overflow: auto`，长列表会带动整栏滚动。修复将滚动放到占据剩余高度的`.categoryList`，外层约束溢出，并为任务标题和知识素材保留空间。窄屏原有26%高度会使任务列表压缩到0px；本次将底部任务栏调整为至少180px、占用36%高度，并缩小留白，恢复可操作的列表区域。

实施位于`fayu-dev-tsk:/home/tsk/projects/datgs/worktrees/datgs-frontend/ai4ss-navigator-scroll`，分支`user/tangshaokun/ai4ss-navigator-scroll`，基线`origin/develop@fae46fef`。仅修改`ai4ss.module.css`，来源`659692ea`交付[PR1327](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1327)。本人随后授权检查隐性冲突、合并并重启5000，已普通merge合入`develop@3f316b6d`，并随PR1328组合版本`9b9caa41`部署；云效确认`MERGED`。

首次交付时，`yarn typecheck:ai4ss`与现有4项页面组件测试通过。复用真实AI4SS组件与隔离接口夹具，临时提供32条模拟对话；1844×891、1366×600、760×600和390×844窗口下完成布局核对。桌面滚动到底时列表移动2082px，760px宽窗口键盘滚动2996px，390px宽窗口键盘滚动1951px；知识素材位置均保持固定，侧栏外层与整页未随列表滚动。窄屏列表修复后保留约107px可用高度。模拟输入已从提交中移除，本轮未发起真实模型任务。当时保存截图连接超时；后续与PR1328的组合验证补齐了长列表末项菜单、弹窗和窄屏操作，141项回归、正式构建及5000部署均已完成，见[当前部署](/semantic/entities/projects/datgs/ai4ss-frontend-components.md#空间项目管理与视觉统一当前)。

## 26. 圆角与页签过渡、对话管理及创建描述（2026-11-02）

本人要求左侧项目文件栏的上下圆角与右侧画布对齐；空间／项目页签切换时选中背景连续移动。右侧每条对话需要三点菜单，可编辑标题或删除。随后指出创建按钮文字应为白色、沿用Agent提问按钮样式，创建时缺少描述，并询问项目创建是否采用弹窗。

已交付[PR1328](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1328)，目标`develop@fae46fef`，来源`64dd6997`。实施位置为`fayu-dev-tsk:/home/tsk/projects/datgs/worktrees/datgs-frontend/ai4ss-sidebar-conversation-menu`，分支`user/tangshaokun/ai4ss-sidebar-conversation-menu`。

- 文件栏左上、左下采用8px圆角，与右侧画布顶底边对齐；页签选中背景及连接反弧复用Motion共享元素，以320ms连续移动。
- 每条对话增加「⋯」菜单。编辑标题弹窗在保存失败时保留输入；删除需确认，成功后更新所属项目的对话列表，删除当前对话时选择剩余对话，删空后显示研究发起区。删除沿用研究接口的空间运行锁，忙碌时提示暂停或稍后重试。
- 新建项目由侧栏内联表单改为弹窗，填写名称及选填研究目标；空间创建表单增加选填描述。分别保存至后端已有`objective`和`description`字段。创建按钮直接复用Agent提问按钮的品牌红底白字样式，失败保留表单内容。

127项不同的定向回归、AI4SS专项类型检查及正式构建通过，构建耗时233.05秒，保留既有policy-simulation的Arco图标导出警告。真实组件的隔离浏览器场景使用合成数据，验证圆角边界、页签逐帧位置连续变化、标题保存成功及失败、删除取消与确认、删除最后一条后的界面，以及空间描述和项目研究目标创建后在卡片中显示。两个创建按钮的计算样式均为`#e7505d`背景与`#fff`文字。

[项目创建弹窗](/home/Shaokun.Tang/.codex/visualizations/2026/11/02/01a19aa2-27cd-77b0-881a-4625d01e488b/ai4ss-create-project.png)、[空间创建表单](/home/Shaokun.Tang/.codex/visualizations/2026/11/02/01a19aa2-27cd-77b0-881a-4625d01e488b/ai4ss-create-space.png)、[逐条对话菜单](/home/Shaokun.Tang/.codex/visualizations/2026/11/02/01a19aa2-27cd-77b0-881a-4625d01e488b/ai4ss-conversation-menu.png)。本人随后授权合并两个前端PR并重启5000；来源通过普通merge同步已含PR1327的develop至`2b58bd21`，再合入`develop@9b9caa41`，云效确认`MERGED`。正式结果与已验证组合无文件差异，5000已更新；组合验证和运行依据见[当前部署](/semantic/entities/projects/datgs/ai4ss-frontend-components.md#空间项目管理与视觉统一当前)。

### 页签滑动背景遮挡的后续修复

本人在部署后补充空间／项目页签显示异常的截图。在5000快速往返切换复现：选中按钮的`z-index: 1`建立层叠上下文，移动背景经过相邻页签时会盖住其图标和文字。后续修复仅调整`project-workspace.module.css`的三处层级设置：页签列表使用`isolation: isolate`，选中按钮不再独占上层，共享移动背景为`z-index: 0`，沿用已有图标与文字的`z-index: 1`。

已交付[PR1329](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1329)，目标`develop@9b9caa41`，来源`da3a6a65`，分支`user/tangshaokun/ai4ss-tab-highlight-alignment`。AI4SS类型检查、既有项目工作区视图与状态14项测试通过；真实组件的隔离浏览器场景验证快速来回切换时图标与文字可见，背景位置连续变化，最终选中项与背景上下边界重合。[修复后截图](/home/Shaokun.Tang/.codex/visualizations/2026/11/02/01a19aa2-27cd-77b0-881a-4625d01e488b/ai4ss-tab-fixed.png)。本次未执行合并或部署，5000仍为`9b9caa41`。

11月3日补记：云效已确认PR1329为`MERGED`，来源已包含在最新develop，并随本轮5000部署上线；实际版本及核验见[当前部署](/semantic/entities/projects/datgs/ai4ss-frontend-components.md#空间项目管理与视觉统一当前)。上段为原交付时点状态。

### 滑动期间右侧圆角露白（2026-11-03）

本人补充红框截图，并确认白块只在空间／项目页签的滑动动画中出现。真实组件配合同版生产全局样式复现：静止时右上、右下为直角，Motion布局动画将`borderRadius: '12px 0 0 12px'`转换为四角共用的百分比半径，采样值约为`21.43% / 20.34%`，使右侧两角露出白底。项目安装版本的圆角校正实现用`parseFloat`读取该简写的首个半径，与运行时结果一致。

在`fayu-dev-tsk:/home/tsk/projects/datgs/worktrees/datgs-frontend/ai4ss-tab-corners`、分支`user/tangshaokun/ai4ss-tab-corners`仅修改`ProjectWorkspaceView.tsx`一行，改为分别声明左上、左下12px圆角。来源`d4f7e39c`、基线`origin/develop@0c27bc41`，已推送并交付[PR1342](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1342)，目标为`develop`。AI4SS类型检查与现有页签视图、状态14项测试通过；浏览器临时放慢动画，确认正向、反向及中途再次切换时右上、右下均为`0px`，灰色接缝连续。临时复现服务和隧道已回收。

本人随后明确要求“合并并重新部署5000”。PR经普通Git merge合入`develop@81cdb475`，云效回查为`MERGED`，合并树与已验证来源一致。11月3日21:46前后已完成5000更新，实际AI4SS脚本含分别声明的左侧圆角；19个线上JS/CSS与新构建逐文件一致，页面及API代理核验通过。运行版本、配置保持及部署备份见[当前部署](/semantic/entities/projects/datgs/ai4ss-frontend-components.md#空间项目管理与视觉统一当前)。

### 紧贴页签与hover叠层预览（2026-11-03）

本人指出hover与选中态的形状差异、标签间距过大，并提供浏览器三标签截图：最右边为选中项，中间为hover。随后强调三个标签紧贴，希望借鉴共用反圆角轮廓、通过选中项较高层级遮挡相邻hover圆角的效果；选中页签与内容区的连续连接沿用。本人明确要求先改造并部署5000看效果，确认后再提PR。

在`fayu-dev-tsk:/home/tsk/projects/datgs/worktrees/datgs-frontend/ai4ss-tab-hover`、分支`user/tangshaokun/ai4ss-tab-hover`实施，基线`origin/develop@542ba124`、来源`8ddf9208`。仅修改`project-workspace.module.css`：标签gap由16px改为0，保留12px左圆角与14px反弧；hover和选中背景共用反弧绘制规则。hover反弧为层级1，选中背景为2，图标、文字和关闭按钮为3，按钮本身继续不建立独立层叠上下文，移动背景因此始终位于前景内容下方。

真实组件配合同版生产全局样式验证正向和反向hover、键盘切换、文件页签及关闭后的焦点回退；两主标签分别为59px高，前一个bottom与后一个top均为145px，零间距成立。5000实际页面复核同样的边界及遮挡效果。[线上预览截图](/home/Shaokun.Tang/.codex/visualizations/2026/11/03/01a1a174-f0e5-74e1-8759-f68800590412/ai4ss-tab-hover-preview.jpg)。预览版AI4SS构建200.63秒通过，19个线上JS/CSS与产物逐文件一致。

本人随后确认“可以了”，要求提PR、清理工作树，并用最新develop重新构建部署。主题分支通过普通merge同步`origin/develop@04082468`至`65144f58`，相对目标仅有上述CSS的11行新增、9行删除；AI4SS类型检查及既有页签视图、状态14项测试通过，已推送并交付[PR1344](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1344)。云效状态为`UNDER_REVIEW`，`REVIEWER_APPROVED_CHECK`未通过，合并接口返回405“该状态下的评审不允许合并”。本轮保留PR待评审，5000已按最新develop重新构建部署；实际运行来源、回收结果与预览恢复备份见[当前部署](/semantic/entities/projects/datgs/ai4ss-frontend-components.md#空间项目管理与视觉统一当前)。

11月4日后续本人要求重新部署5000。回查PR1344已为MERGED，本次从最新develop重新构建并更新，已包含上述hover改造；页面、静态资源及API代理核验通过，后端进程和配置保持原样。当前版本、构建及回退资料统一见[部署记录](/semantic/entities/projects/datgs/ai4ss-frontend-components.md#空间项目管理与视觉统一当前)，前段保留首次交付时的评审状态。
