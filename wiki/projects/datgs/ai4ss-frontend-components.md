---
type: Design Draft
title: AI4SS 前端页面与组件约定
description: 5000已更新develop@565bb7b5，含已合入PR1344；生产构建及19个资源、API代理核验通过，5006保持72e42226
tags: [work, datgs, ai4ss, frontend, components]
status: draft
generated:
  by: agent:jarvis
sources:
  - resource: command://ssh/fayu-dev-tsk/2026-11-04-frontend-5000-redeploy
    title: 本人要求重新部署5000；14:16更新develop@565bb7b5，AI4SS构建213.85秒通过，19个资源逐文件一致，配置及5006进程保持
  - resource: command://ssh/fayu-dev-tsk/2026-11-04-mailbox-5006
    title: 本人要求重新部署5006；12:51更新develop@72e42226，四个API worker、后端及5000代理检查通过，环境文件逐字不变
  - resource: conversation://codex/01a1a174-f0e5-74e1-8759-f68800590412
    author: human:tang-shaokun
    title: 2026-11-03授权合并圆角露白修复；随后确认紧贴页签与hover叠层预览，要求提PR、回收工作树并以最新develop重新构建部署5000
  - resource: https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1344
    title: 页签hover改造来源65144f58；11月3日交付时评审门禁未通过，11月4日回查已MERGED，并随565bb7b5部署5000
  - resource: command://ssh/fayu-dev-tsk/2026-11-03-develop-04082468-5000
    title: 最新develop隔离构建206.40秒通过，buildId为NM-9TATt7GBEnk9yGmLt6；5000进程328173，19个资源逐文件一致，环境与5006进程保持；未含PR1344
  - resource: git://datgs-frontend/8ddf9208fe1b3d6f2523cf83d377ee386e1c544a
    title: 此前基于origin/develop@542ba124的页签样式预览，仅改一份CSS；后续来源已同步为65144f58并交付PR1344
  - resource: command://ssh/fayu-dev-tsk/2026-11-03-tab-hover-preview-5000
    title: AI4SS构建200.63秒通过，buildId为gIwM_fIA46jIc8n-FpkFH；5000进程240364，19个线上资源逐文件一致，配置与5006进程保持
  - resource: git://datgs-frontend/81cdb475571eece0c0ca4b20d0ade416bef05a30
    title: PR1342来源d4f7e39c经普通merge合入develop，合并树与来源一致，云效回查MERGED
  - resource: command://ssh/fayu-dev-tsk/2026-11-03-pr1342-5000
    title: AI4SS构建206.42秒通过，buildId为fmKCyB_SrY05XTTKUJhtm；5000进程146287，19个线上资源逐文件一致，前后端环境与5006进程保持
  - resource: conversation://codex/01a19c40-083d-78b3-a1d2-2e9eaf1f76fe
    author: human:tang-shaokun
    title: 2026-11-03授权合并AI4SS架构重构、用yx清理历史分支、从最新develop构建并重启5000及回收闲置worktree
  - resource: git://datgs-frontend/0c27bc41dad92995091eea283ccf68f1a4326837
    title: PR1339经普通merge合入develop，合并树与已验证来源2eb56827一致，云效确认MERGED
  - resource: command://ssh/fayu-dev-tsk/2026-11-03-pr1339-5000
    title: AI4SS构建215.91秒通过，buildId为PShkYvs6aJxl_aBqd3xQN；5000进程3766221，19个静态资源逐文件一致，环境与5006进程保持
  - resource: conversation://codex/01a19acb-5414-7962-954e-012ad3882505
    author: human:tang-shaokun
    title: 2026-11-02授权检查两个前端PR的隐性冲突、合并并重启开发机5000
  - resource: git://datgs-frontend/9b9caa41e20ea133c1d43d2d5eed540e8384160c
    title: PR1327先以3f316b6d合入develop；PR1328来源普通merge同步至2b58bd21后合入9b9caa41，云效均确认MERGED
  - resource: command://ssh/fayu-dev-tsk/2026-11-02-pr1327-pr1328-5000
    title: 组合141项回归、类型检查和218.17秒AI4SS构建通过；5000新进程3787861，18个静态资源与产物一致，公网和API代理200
  - resource: https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1326
    title: 编辑气泡与回车提交，03f52471经普通merge合入develop@fae46fef；89项回归、类型检查、浏览器夹具及正式AI4SS构建通过
  - resource: conversation://codex/01a19544-a79f-73a1-b65d-f0cdaabd23bf
    author: human:tang-shaokun
    title: 2026-11-01要求AI4SS编辑气泡无框展开、红色重新执行与回车发送，随后明确修复完合入并重新部署5000
  - resource: command://ssh/fayu-dev-tsk/2026-11-01T12:54:23+08:00
    title: 5000更新fae46fef；隔离构建200.78秒通过，18个静态资源与产物逐文件一致，新编辑样式已服务，环境文件逐一cmp保持原样
  - resource: command://ssh/fayu-dev-tsk/2026-11-01T12:17:25+08:00
    title: 5000更新c664d94d，5006更新eb309254；隔离构建208.40秒通过，18个静态资源与产物逐文件一致，环境配置逐一cmp保持原样
  - resource: conversation://codex/01a194e5-9fcf-7b91-9555-41be045fa748
    author: human:tang-shaokun
    title: 应用中文Sandbox与HTML图表实现验收后，明确要求重新提PR、合入并重新部署5000和5006
  - resource: https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1325
    title: 中文路径解析、空间HTML预览及项目文件下载格式，已合入develop@c664d94d
  - resource: https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/959
    title: 应用自建中文工作区及HTML图表原生导出，沿F1来源合入develop@eb309254
  - resource: command://ssh/fayu-dev-tsk/2026-11-01T11:46:11+08:00
    title: 按本人授权将5006从f6326c45更新到develop@16070afa，四个API worker正常启动，原图片预览200，后端.env逐字比对保持原样
  - resource: conversation://codex/01a1952e-355a-7bb2-99a1-b224fa8ff15a
    author: human:tang-shaokun
    title: 2026-11-01要求排查图片预览及会话发布失败并更新5006；11月2日明确将开发机Redis配置对齐test
  - resource: command://ssh/fayu-dev-tsk/2026-11-02T13:10:00+08:00
    title: 5006保持eb309254，以api-only重启并使用Redis31/32/33；后端、前端代理和页面200，跨机锁互斥通过
  - resource: https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1324
    title: 文件搜索、500ms连续推移与输入去框，来源6f89cb59；71项回归及类型检查通过，按本人授权普通merge合入develop@34345545并部署5000
  - resource: command://ssh/fayu-dev-tsk/2026-11-01T11:09:08+08:00
    title: develop@34345545正式AI4SS构建214.56秒通过；页面与18个静态资源逐文件匹配、API代理和公网200，四份前端环境文件与后端.env逐一cmp保持原样
  - resource: conversation://codex/01a194b8-ccc7-78a2-9229-7792d7134042
    author: human:tang-shaokun
    title: 2026-11-01要求恢复Dashboard mock并简化侧栏；随后授权实现文件搜索、恢复连续推移并去掉输入焦点框，最后明确合入部署
  - resource: https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1323
    title: 恢复Dashboard六张卡片并精简工作区侧栏，来源c0aceb4d含c5aa49f3；67项回归、类型检查及浏览器夹具通过，本人合入40a54d23后授权部署5000
  - resource: command://ssh/fayu-dev-tsk/2026-11-01T10:09:06+08:00
    title: develop@40a54d23正式AI4SS构建197.76秒通过；页面与18个静态资源逐文件匹配、API代理和公网200，四份前端环境文件逐一cmp保持原样
  - resource: conversation://codex/01a1929d-34a3-7583-9e63-901d4491f5b8
    author: human:tang-shaokun
    title: 2026-11-01要求核查AI4SS图片和表格是否像DARPA一样使用HTML标记；只读比较前后端源码
  - resource: git://datgs-frontend/e85c6a6740f9691f08c58c32aef8be15cb91dcbe
    title: 对话与项目Markdown复用WorkspaceMarkdown并启用HTML，空间资料DocumentReader仅启用remark-gfm
  - resource: git://datgs-backend/f6326c4561b21e0377e162a47bd40f0379d91ec9
    title: AI4SS通用研究仍要求Markdown图片语法，公共输出规则未要求HTML图表，write/edit未接入caption_check
  - resource: git://darpa_backend/2c2317f8de51fdaba4fa0a47a47a90ed885dd4d6
    title: DARPA公共输出规则要求figure/figcaption与table/caption，write/edit返回图表结构和题注检查
  - resource: https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1322
    title: 整页Motion过渡与导航显示修复，来源a0334109；72项回归与四档宽度逐帧验证通过，按本人授权合入e85c6a67并部署5000
  - resource: command://ssh/fayu-dev-tsk/2026-11-01T04:38:28+08:00
    title: develop@e85c6a67正式AI4SS构建197.71秒通过；页面与18个静态资源逐文件匹配、API代理和公网200，四份环境文件保持原样，5006进程未变
  - resource: conversation://codex/01a19299-8e3f-7d73-8ce7-f38d91ac4642
    author: human:tang-shaokun
    title: 2026-11-01要求解释未推送改动，并清理前端闲置工作树
  - resource: command://ssh/fayu-dev-tsk/2026-11-01-frontend-worktree-cleanup
    title: 回收4个前端工作树，保留本地分支并归档PR草稿和日志；现场同时进行PR1321交付
  - resource: https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1321
    title: 统一工作区Motion布局并补齐生成问题提示，来源cbd78cbb；81项回归与类型检查通过，按本人授权合入3b6ee413并部署5000
  - resource: command://ssh/fayu-dev-tsk/2026-11-01T00:19:57+08:00
    title: develop@3b6ee413正式AI4SS构建199.92秒通过；页面与18个资源逐文件匹配，API代理和公网200，四份环境文件保持原样
  - resource: https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1320
    title: 移除空间项目示例与首页演示卡片，最终来源08a146e3；99项组合选测、类型检查和正式构建通过，已合入569d6905并部署5000
  - resource: command://ssh/fayu-dev-tsk/2026-10-31T23:30:50+08:00
    title: 按本人授权将569d6905部署5000，构建192.06秒通过；页面、18个静态资源、API代理和公网验证通过，四份前端环境文件保持原样
  - resource: https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1318
    title: 工作区与问答视觉、Logo连续过渡和站点图标，来源1b7bdfd7；118项选测、类型检查、构建与浏览器验证通过，按本人确认合入2ebb1641并部署5000
  - resource: git://datgs-frontend/2ebb1641e0f9c4d598e2b0436756763c0423e60b
    title: 2026-10-31普通merge合入PR1318，云效确认MERGED；21:49完成正式构建并更新5000，18个静态资源与代理验证通过
  - resource: https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1317
    title: Dashboard恢复与透明边界拖宽，来源ee4037c5；72项选测与浏览器验证通过，按本人确认合入15ae5114并于17:30部署5000
  - resource: https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1316
    title: 连体页签与通高内容工作区，最终来源97dfe9b5；185项定向测试、类型检查、正式构建及四档宽度夹具UI通过，已合入并部署5000
  - resource: conversation://codex/01a19030-af9b-71c3-b7c2-1d6bd8447983
    author: human:tang-shaokun
    title: 2026-10-31确认连体侧栏并完成PR1317部署；晚间要求纯白工作区、品牌红Logo与流光、浅灰阅读区和可拖细线，以及通透问题卡、待回答标签和真实站点图标
  - resource: conversation://codex/01a18cd8-071e-7262-b81b-4521322d3f89
    author: human:tang-shaokun
    title: 2026-10-31授权前后端子智能体并行开发、PR后临时集成部署及先UI后定向测试；要求Dashboard创建未命名项目并考虑过渡
  - resource: https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1309
    title: FE4真实会话接线与Dashboard创建流程，含迟到失败与创建保护修订；续验版本见部署表
  - resource: https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/950
    title: E/D历史恢复、双队列及暂停继续，含计时、上下文与v1恢复兼容修订；续验版本见部署表
  - resource: https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1310
    title: 空间项目管理、输入用量视觉、搜索及独立滚动；最新来源见部署表
  - resource: https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/952
    title: 带版本检查的真实项目删除与会话软删除，来源5721aca6
  - resource: https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/953
    title: 空闲冻结任务的搜索开关，保留材料与运行身份，来源16725bb5
  - resource: conversation://codex/01a18b9c-f05b-7b82-816d-f2ae824eacd3
    author: human:tang-shaokun
    title: 2026-10-30 要求将侧栏、Logo及画布联动改用Motion；随后授权合并PR1308、关闭5000并重新打包启动
  - resource: git://datgs-frontend/77b7b821da76056868cdbef167a09d88576f1b14
    title: 授权后以普通merge合入PR1308，合并结果与已验证来源无文件差异；22:41原目录按ai4ss构建启动5000
  - resource: git://datgs-frontend/8a9d12f25d4d293c2ba7d1d583d39f2bf32ee55f
    title: Motion接管布局与内容交接，保留常驻节点和状态，TypeScript更新至4.9.5
  - resource: https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1308
    title: Motion迁移PR1308；69项AI4SS测试、专项类型检查、正式构建及隔离浏览器验证通过，随后授权合并并部署5000
  - resource: conversation://codex/01a18c26-4a34-7150-9f6e-99f3ed3ab2dc
    author: human:tang-shaokun
    title: 2026-10-30 要求优先运行普通DATGS，使用原开发目录集成分支和原.env，AI4SS及v2以后验证
  - resource: conversation://codex/01a18bd3-7ae4-7b72-9e30-1811ae8e6b10
    author: human:tang-shaokun
    title: 2026-10-30 要求关闭AI4SS前后端以释放南网前端生产构建资源
  - resource: conversation://codex/01a18ba1-80b8-7383-aff4-c84d47255d63
    author: human:tang-shaokun
    title: 2026-10-30 要求画布切换移除减少动态效果的跳过逻辑，随后明确授权合并PR1302
  - resource: git://datgs-frontend/b4b2a5d452d19c39a6d8f8255578bc811a3eeeee
    title: 2026-10-30 以普通merge将PR1302来源合入develop，远端引用及祖先关系核验通过
  - resource: git://datgs-frontend/1a87b1d705f2ea8582f087aa3fc04aadc595be6b
    title: 2026-10-30 PR1302移除画布动画的系统偏好判断、变化监听及CSS禁用规则，67项AI4SS测试和类型检查通过
  - resource: git://datgs-frontend/42b479b27801216849026a70fbd68bb850dfaaf1
    title: 2026-10-29 空间层新增useAuthSession，按最终token变化判断身份与重建页面
  - resource: git://datgs-frontend/3d604eb54a829ba52609f6aeb5128abfc778c1d6
    title: 2026-10-29 通用对话新增共享身份版本和动作隔离，storage事件可使原身份失效
  - resource: git://datgs-frontend/a1ace36e5c60a8603dfe821bbae3a194bbfbba56
    title: 2026-10-30 只读对照旧模块的_app、useStorage、请求与退出链路，以及AI4SS原测试的对话替身
  - resource: git://datgs-frontend/bf661fd05d28ea1c94e2a314fb0679ab197ac667
    title: 2026-10-30 只读核对远端develop，确认PR1297及25ee757f身份修复已合入；5000主检出仍为a1ace36e
  - resource: conversation://codex/01a18671-f472-7523-a1b1-2778a70642cd
    author: human:tang-shaokun
    title: 2026-10-29 UI验收与10月30日前端架构要求；空间工作区和项目画布关系、复用DARPA工具展示、遵循React技能
  - resource: /home/Shaokun.Tang/.codex/attachments/daa450ab-4568-4b28-a9e0-6320aa0ececc/codex-clipboard-11d7c362-3c24-4bbb-9054-968469206620.jpg
    title: 2026-10-29 本人提供的首页视觉基准；浅灰画布、热点日历和趋势等卡片、研究输入区与最新项目层次
  - resource: conversation://codex/01a18048-6c27-7bf3-b916-114a3fc66fdb
    author: human:tang-shaokun
    title: 2026-10-28 提供导出稿及 Logo 与竖向 Tab 方向，随后纠正对话不可收起、右侧导航与知识素材保留，仅微调左侧项目工作区
  - resource: ../../research/ai4ss/2026-10-27-product-logic/调研报告.md
    title: 白色 UI、10 月 27 日晚间会议及两种页面布局的来源核查
  - resource: frontend-architecture-and-variants.md
    title: DATGS 共用 Agent 会话与 AI4SS 应用界面的已确认边界
  - resource: https://www.figma.com/design/uIJn7NrVkd3WoHdadQ8bHW/2026%E5%8E%9F%E5%9E%8B%E5%9B%BE?node-id=24-109
    title: 2026-10-28 本人指定的原型基准，要求复制到自己的账号后调整配色并展示
  - resource: https://www.figma.com/design/Z1eJ6gUvgpMthyzPnCQ8FZ/2026%E5%8E%9F%E5%9E%8B%E5%9B%BE--Copy-?node-id=24-109
    title: 2026-10-28 本人已复制完成并提供的账号内副本；后续改用本人导出文件作为视觉依据
  - resource: https://react.dev/learn/thinking-in-react
    title: React 官方建议先拆组件层级、构建静态版本，再接入交互状态
---

# AI4SS 前端页面与组件约定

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

本人询问AI4SS是否遵循DARPA的HTML图表格式。设计前在开发机只读核对AI4SS前端`e85c6a67`、5006对应后端`f6326c45`，对照DARPA前端`f7f211ef`与后端`2c2317f8`。当时对话与项目Markdown预览已经具备同样的HTML渲染能力，生成规范和空间资料预览存在缺口。后续PR959与PR1325已接通生成规范、空间HTML预览和题注反馈，并已部署；当前机制见[中文布局及HTML图表实施记录](ai4ss-sandbox-layout-and-html-export.md)。下表保留设计前的核查依据。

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

## 10月31日晚间移除临时示例（PR1320已部署）

本人要求去掉项目示例并一并清理其他示例，更新此前为验收侧栏和预览而加入mock内容的安排。正式AI4SS入口已在独立PR1320中移除空间／项目各3份内存文档及首页6张演示卡片，文档与项目继续读取真实接口；研究线索尚无真实业务接入，显示“暂未开放”。初版80项定向回归、类型检查及正式构建通过，示例清理阶段没有可用浏览器连接，未做视觉复验。本人随后要求合并PR1319和1320，现已依次合入`develop@28935eba`、`569d6905`；同步最新视觉与中文提示后，99项组合选测、类型检查及正式构建通过。本人再要求“重新部署5000”，两项修改已于23:30更新到原前端实例。实施与验证依据统一见[示例清理记录](ai4ss-ui-issues.md#18-清理临时示例文档与首页演示数据2026-10-31)，运行证据见[当前部署](#空间项目管理与视觉统一当前)。

## 10月31日晚间视觉与问答补充（PR1318已部署）

本人在PR1317部署后继续明确以下方向，细分割线要求以本轮最新反馈为准：

- Dashboard左侧工作区纯白；项目竖向导航也使用白底，目录及文档阅读区沿用研究对话的浅灰色。选中页签与反向圆角连接同色内容面。
- 内容区和对话区之间增加一条通高细线，并沿用该边界拖动调宽。保留8px操作区域和键盘调整，细线与画布边缘对齐。
- 首页与项目Logo统一品牌红，切换时保留连续缩放和移动；正在搜索、阅读等处理状态的流光也使用品牌红。
- AI4SS等待用户回答时，问题卡片隐藏暂停按钮，右侧对应对话增加“待回答”小标签。卡片使用输入框的半透明白底、细边框及软阴影；提交按钮红底白字，禁用时中性灰，选中标记使用品牌红。
- 网页来源显示站点favicon，覆盖摘要图标组与展开来源列表，避免全部显示相同地球图标。

本轮在开发机独立工作树`worktrees/datgs-frontend/ai4ss-workspace-surfaces`实施，分支`user/tangshaokun/ai4ss-workspace-surfaces`，基线`origin/develop@15ae5114`。两笔提交`c16e7d36`、`1b7bdfd7e0e10d4ab8f08543ea71d3ef40fdf144`已推送并交付[PR1318](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1318)，随后按本人“合并并更新5000”的确认完成交付。Logo改为同一Motion节点连续动画；待回答标签复用现有线程运行状态回调，忽略已切走线程和旧身份的回调，提交恢复运行后清除标签。默认DATGS等待状态的暂停入口保留。

favicon问题已核实为前端调用的后端图标路由在当前5006不存在。现改为浏览器直接加载来源站点的`/favicon.ico`，限定HTTP/S、使用`no-referrer`并按站点去重；图标缺失或加载失败时回退为地球。Python与GitHub图标在浏览器实际加载，图片错误后的回退通过；仅在自定义路径提供图标的站点仍会使用回退图标。

118项不同的定向测试通过：应用与空间组件35、项目工作区29、真实Reader组合9、共享问答／图标／滚动／通知45。专项类型检查8.91秒，正式AI4SS构建112.34秒，主题buildId为`TcFuRrduSKGovx0_wxp4l`。模拟业务接口的浏览器夹具覆盖1600／1024／820／760／320px的工作区配色、Logo往返、对齐细线、拖动与键盘、草稿保留；问题卡片覆盖提交、其他意见、运行后标签清除及窄屏内部滚动。逐帧切换无闪回、空白帧或反向位移，无pageerror。构建保留既有policy-simulation的Arco图标导入警告，真实登录后端全旅程未扩展。

截图：[工作区与阅读区](/home/Shaokun.Tang/.codex/visualizations/2026/10/31/01a19030-af9b-71c3-b7c2-1d6bd8447983/workspace-surfaces-preview.png)、[通透问题卡与红色提交按钮](/home/Shaokun.Tang/.codex/visualizations/2026/10/31/01a19030-af9b-71c3-b7c2-1d6bd8447983/interaction-question-ready.png)。测试服务与隧道已收尾。云效合并接口返回405后，在隔离工作树执行普通merge并推送develop，云效确认PR为`MERGED`；合并结果与已验证来源无文件差异。实施与合入工作树在确认无进程或容器占用后已回收，分支及提交保留。最新运行版本、构建与健康检查见[当前部署](#空间项目管理与视觉统一当前)，5006保持原版本。

## 10月31日左侧栏设计迭代

本人比较三版可交互草图后选择第二版“轻量文件栏”，查看连体页签稿后明确“对，就是这样，开始改”。本轮按以下方向实施并独立交付PR1316；本人随后要求合并三个前端PR、重新部署5000，现已完成。

- 空间入口放上方，项目入口放下方；点击入口在右侧推开对应文件树。
- 固定入口与打开文件之间保留短分割线，从项目或空间打开的内容可作为文件页签保留。
- 空间、项目表达互斥选择；选中页签通过右上、右下两段反向圆角连接右侧内容区，形成连续底面。
- 内容区占满高度；灰色空间／项目名称与研究标题放到研究对话一侧，不横跨内容区顶部。
- 模块分割线能去掉就去掉；确需保留时对齐，避免多层横线和错层线头。此项为本人本轮明确补充。

已确认交互：固定空间／项目页签显示目录页，打开文件后选中分割线下的文件页签，在同一个通高内容区显示阅读页；目录与阅读状态通过页签往返，内容面板收起与展开时推动右侧布局。关闭当前文件回到所属目录，关闭后台文件保留当前页面，切换侧栏内容保留研究对话与草稿。“内容区／内容面板”作为交流用名；整体曾暂称“资料工作区”，尚未正式定名。

部署后本人进一步明确：首页Dashboard保留原来的完整空间导航，包括大号AI4SS、空间／对话入口、资料上传区与空间项目树；连体竖向页签用于项目工作区及打开文件的阅读状态。本人同时反馈切换会闪一下，最初要求白色内容区与灰色研究画布之间的边界可以左右拖动、保持外观且不增加可见分割线。此项为PR1317的历史要求，晚间已改为上节的浅灰阅读区与可见细线。

修复在开发机独立工作树`worktrees/datgs-frontend/ai4ss-dashboard-transition`、分支`user/tangshaokun/ai4ss-dashboard-transition`实施，基线为`origin/develop@bea97de2`，交付[PR1317](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1317)、来源`ee4037c5c52850805661ceeaef7a022272366b85`。浏览器逐帧复现返回首页时项目画布已淡出又短暂恢复不透明；在Motion原生透明度动画结束回调中同步完成React隐藏状态后，闪回消失。面板宽度移除CSS重复过渡，由Motion负责展开／收起动画，拖动时立即跟随指针。内容区默认352px、较窄桌面312px，拖动下限260px、上限820px并按窗口收紧，为研究画布预留约480px；宽度在页签往返和收起重开后保留，800px及以下继续上下排列。边界为透明8px命中区域，支持指针捕获、取消及键盘调整。

修复通过72项定向测试（应用／空间组件34、项目工作区29、真实Reader组合9）、专项类型检查10.14秒和正式构建201.46秒，主题构建buildId为`BmHzE7CDx0152GGLVbTUD`。模拟接口浏览器夹具覆盖1600／1024／820／760／320px、项目和空间文件拖宽、收起重开、键盘与草稿保留；边界背景透明、边框0px，逐帧采样无淡出后闪回、无空白帧或反向位移，无pageerror。截图：[恢复的Dashboard](/home/Shaokun.Tang/.codex/visualizations/2026/10/31/01a19030-af9b-71c3-b7c2-1d6bd8447983/dashboard-restored.png)、[拖宽后的内容区](/home/Shaokun.Tang/.codex/visualizations/2026/10/31/01a19030-af9b-71c3-b7c2-1d6bd8447983/preview-resized.png)。未新增真实登录后端旅程。

本人选择“合并并更新5000”后，PR通过官方入口以普通merge合入`develop@15ae5114885699f8fe5c81cbc80084286b7aab02`，合并结果与已测来源没有文件差异。开发机原目录快进到此提交，原frontend锁下正式AI4SS构建193.87秒通过；17:30原脚本启动5000，页面、18个静态资源、API代理和公网页面均200，页面与产物buildId同为`IQm9R-rHsAw8noQ7zxXQU`。前端四份既有环境文件与后端`.env`逐文件cmp保持原样，5006主PID及`f6326c45`运行版本保持。任务工作树与测试服务已回收，远端主题分支和提交保留；部署日志与回退产物见下表。

新稿：[连体页签与通高内容区](/home/Shaokun.Tang/.codex/visualizations/2026/10/31/01a19030-af9b-71c3-b7c2-1d6bd8447983/ai4ss-connected-tabs.html)。[原三版对比](/home/Shaokun.Tang/.codex/visualizations/2026/10/31/01a19030-af9b-71c3-b7c2-1d6bd8447983/ai4ss-sidebar-studies.html)保留历史；两者均为示例内容。

正式实现交付[PR1316](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1316)，来源分支`user/tangshaokun/ai4ss-connected-sidebar`。初版为`11ef5c62`；PR1309、1310依次合入后，在原主题工作树普通merge同步`develop@a76eb6a9`，最终来源为`97dfe9b54697f44da57834d6a464c42239ff57ef`。兼容修复保留真实研究发起、空间项目管理、联网搜索和消息容器独立滚动，并补验首页首条消息接收后选中项目目录、删除当前项目后清空保留的文件状态。实际空间资源、项目文件树与Reader继续复用；迟到文件请求、下载失败和关闭后台文件保留用户最新页面。

三份前端PR均通过云效官方入口以普通merge合入`develop`：PR1309合并提交`d0f06ebc7edcdd95eb08ac088e130145952e370d`，PR1310为`a76eb6a98711a46ee96da4641936388837de6746`，PR1316为`bea97de2ee6ac3f9dc899ef9e05747455871c9bf`。开发机原前端目录已切到这一`develop`提交，按AI4SS重新构建并由原脚本启动5000；部署与日志见下表。侧栏任务工作树已回收，远端主题分支与提交保留。

最终组合185项不同的定向测试通过：应用及研究／空间组件116、项目状态／页签视图／控制器27、真实Reader组合9、滚动33。专项类型检查10.31秒通过，主题工作树正式AI4SS构建194.36秒、原部署目录构建199.80秒通过。此前初版69项对应`11ef5c62`，不与最终组合叠加。既有浏览器夹具使用真实App、目录和Reader及模拟网络响应，在1600/1024/760/320px通过页签往返、文件去重与关闭、收起重开和键盘操作，无横向溢出或pageerror；桌面面板推开352px，1024px时312px，窄屏上下排列。本轮没有新增真实登录后端旅程。[最终组合截图（测试数据）](/home/Shaokun.Tang/.codex/visualizations/2026/10/31/01a19030-af9b-71c3-b7c2-1d6bd8447983/sidebar-product-verified.png)。构建保留既有policy-simulation模块的Arco图标导入警告。

## 10月31日FE4与E/D临时集成

### 空间项目管理与视觉统一（当前）

10月31日晚间只读核对确认，后端PR950、952、953已由其他会话合入`develop@6d8479b5`；5006仍运行下表的`f6326c45`，本会话没有合并或重启后端。前端PR1318、1319、1320部署后，Motion布局同步与问题生成提示PR1321也已按本人授权合入，并于11月1日00:20前部署5000；修复依据与验证范围见[问题记录第20节](ai4ss-ui-issues.md#20-dashboard切换错位与问题生成状态空档2026-10-31反馈11月1日交付)。运行失败已定位为5006与另一台6007共用PG、Redis锁域分离，环境修正仍待处理，见[故障记录与环境修正建议](ai4ss-ui-issues.md#17-研究发起显示conflict随后运行失败2026-10-31)。

11月1日后续反馈中，本人指出工作区退场先折叠、入场突然出现，以及空间／项目入口持续消失。本人确认整体页面交叉淡化方案后，PR1322已实现单个Motion进度驱动的320ms整页过渡，侧栏与正文同步进出，退场保留工作区尺寸，手动收起保持独立；同时保留隐藏节点的显示修复。来源`a0334109`通过72项回归、类型检查、正式构建及四档宽度逐帧验证。本人随后明确授权合入并部署，已普通merge进入`develop@e85c6a67`并于04:38部署原5000实例，云效确认`MERGED`。依据与验证范围见[续验记录](ai4ss-ui-issues.md#11月1日续验整体过渡建议与隐藏回归)。

11月1日上午，本人要求恢复Dashboard mock并简化侧栏，随后自行完成PR1323合并并要求直接部署。原目录已快进到`develop@40a54d23`，10:09按原入口重新打包并启动5000；该版本包含此前PR1322和本轮卡片、标题层级及图标调整。67项回归、类型检查和浏览器夹具验证见[本轮记录](#2026-11-01-dashboard-mock恢复与工作区侧栏简化)。

11月1日后续，文件搜索、500ms连续推移和两处输入去框已交付PR1324，来源`6f89cb59`通过71项定向回归、专项类型检查、正式构建及模拟接口浏览器验证。本人明确授权“合入并部署”后，经云效官方流程普通merge进入`develop@34345545`，合并结果与已验证来源无文件差异；11:09已更新原5000实例。实现和验证范围见[问题记录第21节](ai4ss-ui-issues.md#21-项目目录搜索与首页项目推移感2026-11-01)。

本人在反馈集中记录后明确授权“开始改”，并补充项目图标、左侧导航、上传区、输入用量视觉、联网搜索及长对话高度问题。前后端各自在独立工作树提交PR，子智能体未运行测试、类型检查、构建、迁移或部署。主控此前在开发机原目录普通merge至两个仓库同名临时分支`user/tangshaokun/ai4ss-ui-management-integration-20261031`，保留FE4与E/D修订；旧前端组合为`02998b8d`。侧栏会话随后按本人授权合入前端1309、1310、1316并更新5000，当时5006保留原组合。11月1日本人再次明确要求重新部署5000和5006，最新运行来源如下表。

| 运行对象 | 来源及组合提交 | 部署与验证 |
| --- | --- | --- |
| 前端5000 | 共享源码与构建均为`develop@565bb7b5d26d5e5995a3ba1b5a9290b83fd34674`，切换前重新抓取确认等于`origin/develop`；已包含PR1344的hover改造 | 11月4日14:16完成更新，AI4SS隔离构建213.85秒通过，继续使用TypeScript4.4.4；页面与产物buildId同为`1fmJ5oerWsChJiOdmX6i3`。19个JS/CSS均200且内容与产物逐文件一致；`/ai4ss`与代理`/api/openapi.json`均200，未登录`/api/users/me`为401，部署检查返回true |
| 后端5006 | 原目录`develop@72e42226aa0d0756cd4ec7b6ee3821c382611ac0`，已含PR973的消息及轮次事件接续 | 11月4日12:51通过原脚本以`--api-only`重启，继续使用Redis31/32/33；App为2352530，Gunicorn为2352793，四个API worker为2352804/2352806/2352813/2352815。后端及5000代理OpenAPI均200，业务部署检查返回true；`.env`逐字不变，实施验证见[消息盒子设计](ai4ss-mailbox-event-driven-design.md#11-2026-11-04部署5006) |
| 共享数据库 | 继续使用唯一head `20261031_0002` | 项目删除复用内部`status='deleted'`，无新模型和迁移 |

11月4日本人要求重新部署前端5000。核查同项目活跃任务、构建进程、原目录修改及部署接口后，从最新`origin/develop@565bb7b5`创建隔离工作树`worktrees/datgs-frontend/frontend-5000-redeploy-20261104`，复制既有环境与独立依赖，通过`NEXT_PUBLIC_SERVER_URL=/api BACKEND_PROXY_TARGET=http://localhost:5006 yarn build:customer ai4ss`构建，旧5000持续服务。包清单、锁文件、启动脚本与Next配置均未变化；沿用TypeScript4.4.4，保留既有policy-simulation图标导出警告。

构建成功后，在既有集成锁和frontend锁下核验旧supervisor的PID及启动token，停止原实例，将共享目录从`04082468`快进到`565bb7b5`并移入新构建，再通过原`dev.sh start frontend --frontend-port 5000 --backend-port 5006`启动。新supervisor为`2561425`，启动token为`1796480446`，5000进程为`2561495`。四份前端环境文件与后端`.env`逐一cmp保持原样，原目录保留既有`.env.local`和`.env.production`本地差异；5006的App、Gunicorn及四个worker的PID与启动时间均未改变。本轮验证部署和资源一致性，未新增真实模型任务或重复浏览器交互验收。

本轮日志、核验JSON、环境副本及旧`04082468`构建保存在开发机权限受限目录`.dev/frontend-5000-redeploy-20261104.x68xrZ/`；配置仅作运行备份，不进入Git。云效回查PR1344已为MERGED，本次没有执行PR合并。交付后确认隔离工作树没有进程或容器占用、环境副本已备份，再正常回收；主题分支与提交保留。

11月4日本人要求重新部署5006。部署前云效已确认PR973为MERGED，`origin/develop@72e42226`与已通过434项回归的来源`8d211597`文件树一致。核对同项目任务、原目录及业务占用后，在既有集成锁内优雅停止旧API，原目录从`eb309254`快进，使用`./scripts/dev.sh start backend --api-only --backend-port 5006`启动。重启前Redis运行owner、线程mutation及项目协调租约均为0；未执行数据库迁移或新的模型任务，前端5000进程保持。原后端`.env`与备份逐字cmp一致，启动脚本完成原有uv sync检查。日志、原环境、旧uv.lock与重启前api.log保存在开发机权限受限目录`.dev/backend-mailbox-20261104.4vd7hP/`，这些运行资料不进入Git；旧提交`eb309254`保留。

11月3日晚本人确认紧贴页签与hover叠层预览，要求提PR、清理工作树，并用最新develop重新构建部署。来源通过普通merge同步`origin/develop@04082468`至`65144f58`，仅保留一份CSS差异，类型检查与14项既有页签测试通过，交付[PR1344](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1344)。当时云效`REVIEWER_APPROVED_CHECK`未通过，合并接口返回405，PR为`UNDER_REVIEW`，该次部署未包含hover改造；11月4日已确认合入并更新，当前版本见上表。交互意图及轮廓验证见[页签记录](ai4ss-ui-issues.md#紧贴页签与hover叠层预览2026-11-03)。

隔离构建期间旧5000继续提供预览。切换前确认同项目其他任务已结束、业务部署接口返回true，在既有集成锁及frontend锁下核验旧supervisor的PID和启动token，快进共享目录至`04082468`并移入预构建产物，再通过原`dev.sh start frontend --frontend-port 5000 --backend-port 5006`启动。新supervisor为`328150`，启动token为`1790969966`，5000进程为`328173`。启动脚本、Next配置、包清单及锁文件未改变，沿用原配套依赖；四份前端环境文件和后端`.env`逐字比较保持原样，5006六个进程的PID与启动时间保持，共享目录保留既有`.env.local`及`.env.production`本地修改。

本轮日志、核验JSON、配置副本位于开发机权限受限目录`.dev/ai4ss-tab-hover-release-20261103.JAPuji/`，其中`build-before/`保留本人已验收的`8ddf9208`预览构建。主题工作树的配置副本已归档，确认无未交付内容或进程占用后通过普通`git worktree remove`回收，远端PR来源分支及提交保留；回收后5000仍返回200。另一个`agent-conversation-page-flow`工作树仍由4178预览进程`3633450`使用，予以保留。

此前预览版基于`origin/develop@542ba124`、来源`8ddf9208`，构建200.63秒通过，buildId为`gIwM_fIA46jIc8n-FpkFH`，19个线上JS/CSS逐文件一致，浏览器验证双向hover、键盘导航及关闭焦点。该轮日志、核验JSON、配置副本和前版`81cdb475`构建仍保存在`.dev/ai4ss-tab-hover-preview-20261103.wgIVGr/`；这段为预览时点记录。

此前11月3日晚本人授权合并页签滑动露白修复并重新部署5000。PR1342来源`d4f7e39c`，目标基线`0c27bc41`；云效合并接口返回405后，沿用普通Git merge合入`81cdb475`，合并树与已验证来源无文件差异，yx回查为`MERGED`。圆角机制、14项既有回归、专项类型检查及浏览器动画采样见[修复记录](ai4ss-ui-issues.md#滑动期间右侧圆角露白2026-11-03)。

PR1342部署时在独立工作树复制原环境和依赖，使用`NEXT_PUBLIC_SERVER_URL=/api yarn build:customer ai4ss`构建，旧5000持续提供服务。切换前同项目其他活跃任务已结束、业务部署检查返回true；在既有集成锁及frontend锁下核验旧supervisor的PID与启动token，快进原目录并移入预构建产物及配套依赖，再经原`dev.sh start frontend --frontend-port 5000 --backend-port 5006`启动。当时supervisor为`146239`，启动token为`1790542655`，5000进程为`146287`。四份前端环境文件及后端`.env`逐字cmp保持原样，原目录保留既有`.env.local`和`.env.production`本地差异；5006六个进程的PID及启动时间保持。该轮部署日志、核验JSON、配置副本及前版`0c27bc41`的构建和依赖保存在开发机权限受限目录`.dev/ai4ss-tab-corners-release-20261103.cibtiV/`，配置不进入Git。

此前11月3日本人授权合并架构重构并从最新develop重新部署。PR1339来源为`2eb56827`，目标为`a7eb2884`；云效合并接口返回405，沿用普通Git merge进入`0c27bc41`，合并树与已验证来源无文件差异，yx回查状态为`MERGED`。组件及协议验证见[最终结构与验证](../../research/datgs/2026-11-03-ai4ss-target-structure.md#最终验证与交付边界)。

PR1339部署时先在独立工作树、原环境副本和独立依赖下安装锁定依赖并构建，旧5000继续运行。切换前核对同项目活跃任务仅做只读分析、部署接口200及既有服务锁，并等待会话mutation锁释放；实时运行owner、mutation和研究租约均为0后才停止旧实例。在`.dev/ai4ss-integration.lock`及`frontend.lock`下验证原supervisor的PID和启动token，快进原目录，移入已验证的构建及其依赖，再以原`dev.sh start frontend --frontend-port 5000 --backend-port 5006`启动。当时supervisor为`3766124`，启动token为`1789162154`，5000进程为`3766221`。四份前端环境文件和后端`.env`逐字cmp保持原样；原目录的`.env.local`及沿用原注释/格式的`.env.production`保留本地配置差异。5006的六个主进程和worker的PID及启动时间均保持。

该轮日志、脚本、环境副本及核验JSON位于开发机`.dev/ai4ss-pr1339-release-20261103.1EugS5/`；`build-before/`与`node_modules-before/`保留原`9b9caa41`的构建和依赖，配置备份仅保存在权限受限的运行目录，不进入Git。原Page和共享组件的外观回归沿用已验证来源，当时没有发起真实模型任务。历史分支及worktree清理结果见[合入与清理记录](../../research/datgs/2026-11-03-ai4ss-target-structure.md#11月3日合入与环境清理)。

此前11月2日本人要求合并当时两个前端PR并重启5000。两份改动在`worktrees/datgs-frontend/ai4ss-pr1327-pr1328-merge`组合后无文本冲突；长列表滚动2690px时知识素材位置不变，列表末项菜单通过Portal展示，编辑弹窗关闭后焦点返回原按钮，窄屏末项仍可操作。组合通过113项应用／状态／创建／接口测试及28项工作区测试，专项类型检查和正式构建通过。云效合并接口对该评审返回405，按已有普通Git merge流程依次合入；PR1328来源同步PR1327后的develop，正式合入树与已验证组合无文件差异，云效回查两PR均为`MERGED`。浏览器使用合成数据，未新增真实模型任务。[组合效果图](/home/Shaokun.Tang/.codex/visualizations/2026/11/02/01a19acb-5414-7962-954e-012ad3882505/pr1327-pr1328-combined.png)。

部署前实时运行owner和研究租约为0，一把会话mutation锁释放后才执行切换。通用部署检查仍因数据库1890条running、8条pending状态返回409，本次结合Redis实时锁及同项目任务状态确认前端占用。在既有集成锁和frontend锁下核验旧supervisor的PID与启动token，停止旧5000、快进主工作区并移入隔离构建，经原`dev.sh start frontend --frontend-port 5000 --backend-port 5006`启动。新supervisor为`3787757`，启动token为`1779142871`，5000进程为`3787861`。日志、脚本、环境副本及前版`fae46fef`产物位于`.dev/ai4ss-pr1327-pr1328-release-20261102.EFcRCo/`；四份前端环境文件与后端`.env`逐文件cmp保持原样，主目录保留原有`.env.local`修改，5006主进程及启动时间保持。

11月2日本人选择将开发机Redis配置对齐test。部署前核实两端同一Redis实例和6379端口，将开发机`.env`中的broker/result/cache从40/41/42改为31/32/33，逐行比较确认仅这三项变化；源码与数据库/schema保持原样。在既有`.dev/ai4ss-integration.lock`下重启5006，前端5000进程`155152`保持。原配置、新配置及启停日志位于开发机`.dev/redis-test-align-20261102.FUnzzK/`；配置含凭据，仅作为权限受限的运行备份，不进入Git。共享锁验证及业务复验边界见[Redis对齐记录](ai4ss-ui-issues.md#11月2日对齐test的redis)。

此前编辑气泡与回车修复按本人“修复完就合入重新部署5000”的授权交付。PR1326经云效普通merge进入`develop@fae46fef`，合并内容与已验证来源`03f52471`无文件差异。部署前核对同项目活跃任务、业务部署检查、进程与既有服务锁；在`worktrees/datgs-frontend/ai4ss-message-editor`使用原环境的副本隔离打包，旧5000继续运行。随后在`.dev/ai4ss-integration.lock`下核验旧supervisor的PID、启动token和frontend锁，停止旧实例、快进主工作区并移入新产物，经原`dev.sh start frontend --frontend-port 5000 --backend-port 5006`启动。当时supervisor为`155132`，启动token为`1770058125`，5000进程为`155152`。日志、环境副本及前版`c664d94d`产物保存在`.dev/ai4ss-message-editor-release-20261101.WCq37F/`；四份前端环境文件与后端`.env`逐一cmp保持原样，主目录保留原有`.env.local`修改，5006进程保持不变。

此前中文布局与HTML图表版本`c664d94d`于11月1日12:17部署，隔离构建208.40秒通过，buildId为`rjTLDHCptYiGDonsnp3K4`。当时日志、环境副本及前版产物保存在`.dev/ai4ss-cn-release-20261101.stRYWn/`，supervisor为67079，5000进程为67125；运行owner与mutation锁检查均为0，前后端环境文件逐一cmp保持原样。已知跨环境锁冲突继续按[问题17](ai4ss-ui-issues.md#11月1日发送503复查)处理。

此前11月1日11:45后端更新前核对了同项目活跃对话、独立测试进程与服务锁，5006的Redis运行owner和mutation锁均为0。原目录干净，旧`f6326c45`没有未进入远端develop的非合并提交；优雅停止旧API后切换develop并快进，使用`dev.sh start backend --api-only --backend-port 5006`启动。`uv sync`补齐tinycss2及其依赖，后端`.env`与部署前副本逐字比对保持原样；当时前端5000进程`4059422`继续运行。该次App PID为`4180022`，Gunicorn为`4180135`，四个worker为`4180162/4180164/4180168/4180171`。启停日志、环境与旧uv.lock副本位于开发机`.dev/backend-develop-20261101.07mWe2/`，旧集成分支与提交保留。该次没有运行新的模型任务或执行数据库迁移；会话发布503的环境冲突仍按[问题17](ai4ss-ui-issues.md#11月1日发送503复查)处理。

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

本轮输入与导航视觉仅由AI4SS作用域样式覆盖通用组件：三处输入区共用半透明材质、中性聚焦、红色主按钮及白色图标；用量圆环与百分比红色，hover浮层为浅色细边框和柔和阴影。左右项目统一文档线框且移除粉红底块，侧栏及上传区调整层级与留白。联网搜索已接入空间授权与任务持久开关；AI4SS显式使用消息容器滚动，右栏与输入框固定，默认DATGS页滚动保留。资料上传业务仍未接入。逐项UI结果见[本轮验收](ai4ss-ui-issues.md#12-空间项目管理与视觉统一验收2026-10-31)、[长滚动](ai4ss-ui-issues.md#13-长对话带动右栏一起滚动已修复)及[搜索](ai4ss-ui-issues.md#14-联网搜索入口与持久开关)；命令与验证范围见[集中验证](ai4ss-development-plan.md#联网搜索与独立滚动的增量验证)。页面仍为[5000 AI4SS](http://182.92.185.42:5000/ai4ss)，有本地转发时使用`http://localhost:5000/ai4ss`。

### FE4与E/D续验（本轮之前）

此前按本人授权，在开发机原目录、原环境文件上，以两个仓库各自的`user/tangshaokun/ai4ss-integration-20261031`普通merge组合验收。以下表格和日志是本轮管理改版前的历史快照，当前部署以上节为准。

| 运行对象 | 来源与集成 | 部署及核验 |
| --- | --- | --- |
| 前端5000 | PR1309 `e04b0ec7f2d5c37197e2e84ec27cf624be618789`，基线develop `77b7b821`，集成 `174a784c03cc1da1e5331490cabf1a56bdf98413` | 正式ai4ss构建189.97秒通过。`scripts/dev.sh start frontend`启动，`/ai4ss`返回200；真实UI创建保护与同页跨后端重启M通过；类型检查及40项选测通过 |
| 后端5006 | PR950 `d7937cff54d879665a70d136857c5297389cf984`，基线develop `e6a93f72`，集成 `8ce94fb29276a21ef219ccad2f71eb999af50b78` | 完整后端由原脚本重新启动，运行产品代码为`ee8011f4`；末次仅合入测试装配修订，产品无diff，不重复重启。`/openapi.json`返回200；`/internal/deployment=true`仅表示当时可部署、无活动业务。真实UI计时、暂停继续、普通重发及最终前端跨重启M通过，后端增量27个不同场景通过 |
| 共享数据库 | 从`20261030_0002`沿正式Alembic链升级 | `upgrade head`及`current --check-heads`通过，唯一head为`20261031_0002`；不批量修改旧运行状态 |

构建只使用 `NEXT_PUBLIC_SERVER_URL=/api yarn build:customer ai4ss`，未使用会覆盖环境文件的`yarn build`。前端`.env.local`和后端`.env`校验值前后相同。服务仍由既有`scripts/dev.sh`与各自锁管理。前端当前构建日志为原目录`.dev/ai4ss-review-build-20261031-03.log`，启动日志为`.dev/ai4ss-review-frontend-20261031-03.log`；后端本次重启日志为`.dev/ai4ss-review-backend-20261031-04.log`，应用日志为`logs/2026-10-31/datgs_2026-10-31.log`。

前端原`77b7b821`构建备份在`.dev/ai4ss-build-before-20261031`，首次FE4构建备份在`.dev/ai4ss-build-before-I03-20261031`，审查前构建另存`.dev/ai4ss-build-before-review-20261031`，I12前的`02f01b03`构建位于`.dev/ai4ss-build-before-I12-20261031`，首轮I12修订`e11bbfb1`构建位于`.dev/ai4ss-build-before-I12-idle-20261031`；这些是前端构建回退位置，数据库当前版本单独记录在上表。后端源码仍可从原分支与提交恢复。一次临时部署命令的锁随后台进程继承，主控已用原脚本停止该轮服务并释放；后续部署使用`flock --close`，已确认服务启动后部署锁可重新取得。

Dashboard入口由前端串联现有Research接口：先创建标题为“未命名”的项目，再创建任务并发送首条消息。后端继续负责资源持久化、授权及会话创建，不增加组合端点。创建中显示“正在创建研究...”并阻止重复提交；首条消息被接收后，沿现有Motion进入项目。失败保留草稿及已取得的项目、任务和消息ID；创建响应未知时刷新列表，避免盲目重复POST。项目内新建对话沿用当前项目。

Chrome实际使用已有登录及专用空间完成了Dashboard创建、澄清回答、双队列、撤回、采用前后暂停、空输入继续、刷新恢复及第二条用户Cell定点重发；随后补验真实成果跨任务读取、活动计时及同页跨后端重启恢复。详细操作与I01至I12修复证据见[UI问题记录](ai4ss-ui-issues.md#10月31日集成验收)。首批114/54项及后续增量选测分别按来源记录，首次失败、补测范围、最终命令与证明边界统一见[开发Checklist](ai4ss-development-plan.md#独立审查及真实续验后的增量验证)。本人仍可从[5000页面](http://182.92.185.42:5000/ai4ss)检查视觉与过渡体验。

## 10月30日服务暂停与普通 DATGS 恢复

本人先要求关闭 AI4SS 前后端，为南网前端重新生产构建释放资源。5000、5006 及后端所属后台任务进程当时已优雅退出，代码、构建产物和数据保留；详情见[当时的开发机部署记录](nanwang/worktree.md#2026-10-30-研究写作独立测试实例)。

随后本人要求验证后端 PR935 对现有客户端的影响，并指定原开发目录、原 `.env` 和集成分支部署。当时5000恢复普通 `datgs` customer，前端来源 `aeca20ba`；5006后端集成 `ccb9a299` 包含 PR935 最终修复，已与实际合入后的 develop 核对无文件差异。普通构建及相关前端39项测试通过，验证边界见[会话兼容与部署记录](ai4ss-harness-lifecycle-review.md)。此后本人在本UI会话要求合并Motion改动，并关闭5000重新按AI4SS打包启动；当前5000已切为正式`ai4ss`，详情见下方Motion部署记录。下文早期的5000版本描述按各自记录时点读取。

## 10月30日UI反馈与实施

本人新增反馈已单独收录在[UI问题记录](ai4ss-ui-issues.md)，附十张本人截图。左右分区布局已确认，后续以该记录第3条为准；“新建对话”已纠正为每个任务标题行的图标入口，时间线节点标红表示展开，移除展开箭头，项目初始页复用Dashboard六个任务选项。本人授权后已交付[PR#1307](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1307)，来源`72082ef2`，同时处理双向空帧、整页滚动、边界细线和Dashboard模式切换。专项类型检查、69项AI4SS测试及四档宽度的模拟数据浏览器场景通过。任务图标可打开对应类型草稿，实际发起仍等待FE4后端接入。21:13收尾回查PR已合入`develop@aeca20ba`，合并结果与已测来源无文件差异；该UI会话未执行合并，当时尚未部署，5000、5006仍暂停。此后普通 DATGS 恢复见上节，AI4SS专门验收仍延期。详细验证边界以问题记录第7节为准。

## 10月30日画布动画迁移至Motion

本人讨论动画库选择后，要求按建议直接修改空间侧栏、AI4SS入口及Dashboard与项目画布的联动。此次复用仓库已有Framer Motion 12.5.0，简单悬停继续使用CSS；该选择适用于本轮AI4SS联动动画。

已交付[PR#1308](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1308)，来源`8a9d12f2`，基于`develop@aeca20ba`。本人随后授权合并与部署，已通过普通merge合入`develop@77b7b821`，云效回查为`MERGED`，合并结果与已验证来源无文件差异。左右尺寸由Motion的`layout`处理，同一右侧画布内交接Dashboard与项目内容，删除手工边界坐标测量及四段CSS关键帧。同一Logo、空间文档预览与项目内容保留挂载，任务草稿往返后保留。继续使用500ms过渡、重复点击保护、inert与焦点交接及600ms完成兜底；按本人先前要求，系统开启减少动态效果时仍播放这段切换。

现有Motion声明使用TypeScript 4.4.4无法解析的类型导出语法，开发依赖锁定更新为4.9.5，未新增运行时动画依赖。AI4SS与custom-config专项类型检查、11个文件69项AI4SS测试通过。写作专项仍有旧组件属性、VFile依赖类型和请求选项错误；同一4.9.5编译器检查未修改的目标基线，错误集合相同。

PR准备阶段的AI4SS正式生产构建通过（209.36秒），隔离生产实例`/ai4ss`返回HTTP 200。模拟数据浏览器场景往返及减少动态效果两种设置共四次采样，约521–533ms正常完成，未采到两层同时不可见；1920、1366、760、390四档宽度无整页溢出，无运行错误或Motion动画警告。通用对话使用既有测试替身，真实后端发送及本人视觉验收仍待完成。构建保留图标导出和大SVG警告，Next构建跳过类型检查的既有设置未变，专项检查另行执行。

### 合入与5000部署（10月30日22:41）

实际操作位于`fayu-dev-tsk:/home/tsk/projects/datgs/datgs-frontend`，保留`user/tangshaokun/pr935-client-integration`部署分支，快进至`77b7b821`。先核对活跃任务、5000连接、原目录修改与既有服务锁，通过PID和启动时间确认`dev.sh`管理的旧前端，再关闭该实例；在同一前端锁下安装锁定依赖，重新执行专项类型检查（10.76秒）与`NEXT_PUBLIC_SERVER_URL=/api yarn build:customer ai4ss`（200.67秒），均通过。原`.env`、`.env.local`、`.env.production`和`.env.development`逐文件内容比对保持原样。

随后通过既有`./scripts/dev.sh start frontend --frontend-port 5000 --backend-port 5006`启动，进程环境明确选用`NEXT_PUBLIC_CUSTOM=ai4ss`、`DATGS_DIST_DIR=.next-customers/ai4ss`。5000前端PID为`2656949`，22:41:14启动，监督进程`2656889`，日志`/home/tsk/projects/datgs/.dev/ai4ss-motion-5000.log`。本机与公网`/ai4ss`均返回200，页面buildId与本次产物一致，18个脚本和样式资源返回200且内容与产物相同；`/api/openapi.json`为200，未登录`/api/users/me`为401。独立Chromium未登录访问后正常跳至`/login?redirect=%2Fai4ss`，标题AI4SS、账号密码输入与Go!按钮正常呈现，无JS运行异常。后端5006未重启，仍为此前`ccb9a299`集成实例。合并用隔离工作树已回收，分支与提交保留。

入口为[AI4SS页面](http://182.92.185.42:5000/ai4ss)，已有本地转发时使用`http://localhost:5000/ai4ss`。本轮完成UI部署，真实v2业务与SSE录制回放仍按原计划后续验收。

## 10月30日画布动画修复

本人在Windows Chrome / Edge的 `localhost:5000/ai4ss` 反馈点击项目后左侧与顶部边界动画消失，随后确认已关闭系统动态效果，并明确要求这段画布切换始终播放，无需判断系统是否要求减少动态效果。只读核对5000实际JS与CSS，动画仍在，`prefers-reduced-motion: reduce` 会同时触发JS跳过与CSS禁用。

已从远端 `develop@c8bcaaff` 独立交付[PR#1302](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1302)，来源 `1a87b1d7`。删除进入过渡时的系统偏好判断、偏好变化时提前结束的监听，以及对应CSS禁用规则；进入项目与返回空间均保留500ms主动画、重复点击保护、完成后的状态与焦点交接及600ms完成兜底。AI4SS共11个文件、67项测试与专项类型检查通过，覆盖减少动态效果开关两种状态。尚未实机浏览器复验。本次要求限于空间与项目画布过渡。

10月30日本人明确授权合并后，在隔离工作树以普通 `--no-ff` merge将来源合入远端 `develop@b4b2a5d4`，原目标为 `c8bcaaff`。合并结果与已测来源没有文件差异，远端引用及来源祖先关系核验通过。本次未部署5000，主检出仍为 `a1ace36e`。

## 10月29日验收反馈与当前实施

本人已打开5000正式AI4SS页面，指出实际质感与设计稿差距明显，并补充白色UI稿。当时视觉以本次附件为准，10月28日可点击示例继续提供布局与项目交互参考。以下记录10月29日明确要求与实施过程，10月30日新增布局要求见上方UI问题记录：

- 顶部空间名称旁增加偏红色的“我的空间”切换按钮；本人倾向对话框，并授权manager选择交互。删除侧栏“当前空间”下拉框。
- 空间/对话切换下方做成稿中的矩形文档拖拽或点击输入区域。研究发起区、任务类型和页面整体质感对齐新稿，研究线索至少对齐结构，允许先加mock内容。
- 文件栏删除底部“展开文件名称”按钮和悬停抓手；文件名仍随悬停展开，保留键盘与触屏入口。
- 首页输入区去掉点击后的红框和右下角拉伸手柄，正文固定高度，超出后内部滚动。项目页目录去掉内层卡片边框，文件区与对话合成连续画布，接缝不出现两组圆角；右侧任务与对话同底色。
- 首页标题旁是“我的空间”；项目名称前放返回当前空间Dashboard的左箭头，名称后用双向箭头切换当前空间的项目。
- 本人进一步纠正：空间工作区包含Dashboard。空间与项目工作区各包含导航、文档预览和主画布；点击文档均从左向右推开预览，主画布或对话保留在右侧。
- 当时确认并实施的切换机制：白色空间层、空间导航与已开空间文档常驻原位；灰色工作画布从Dashboard矩形向左扩张遮挡空间侧，上边下移为AI4SS按钮留白，右/下外边距和小圆角延续。点击按钮时画布反向收缩，重新露出原空间。主动画0.5秒，Dashboard与项目内容在连续画布内轻交接，两个项目入口一致，标题随内容出现。此项取代此前21:44确认、随后实机仍感瞬切的侧栏上收方案；后续布局方向已由10月30日UI问题记录第3条更新。
- 空间展开态不显示顶部“空间工作区”按钮，也不保留其占位条；左侧导航与父容器白底一体，Dashboard自己保留小圆角。项目态再显示紧凑入口，点击反向展开完整空间工作区。
- 本人再次对照项目UI稿要求右侧任务与知识素材融入主画布：同一浅灰背景，去掉整栏竖边框与独立面板感，以标题、留白、细时间线、状态点和轻选中态组织内容；真实任务与材料仍沿已有数据与状态。
- 本人直接承担UI视觉验收，通知其查看已更新5000即可，不再以截图和逐帧产物卡住交付；工程侧继续必要类型检查、构建及功能复核。本人另要求空间与项目都加入mock文档，以便直接验收推开、切换和关闭；示例条目明确标注“示例”。

Manager选用浅红底、红字与图标的“我的空间”按钮，打开带当前选择标记的空间选择弹窗；空间工作区顶部展开入口承担浏览资料与项目的职责。视觉实施采用浅灰研究画布、轻白卡片、红色线性任务图标，按稿恢复热点日历、趋势图、综述、待办、推荐选题和领域动态的层次。研究线索及本轮新增的空间/项目文档样例均标明示例；真实空间、项目和文件继续读后端，示例文档使用前端内存内容与既有Reader。知识网络与撰写仍后置。

空间资料的源码核实：空间为 `research_domain`，`resource_scope.kb_ids/qt_ids` 保存绑定知识库和量化库；知识库文档通过现有 `GET /algorag/kbs/{kb_id}/docs` 与ALGORAG同步。4b4ca3bc已将空间资料接为“空间资料 → 授权知识库 → 文档”，按支持格式进入原件预览，Office在线预览明确暂不支持。项目Sandbox文件保留项目归属，资料接入沿用资源权限，真实账号数据仍待验收。

10月30日业务补查：10月26日会议提出新空间直接积累资料、构建项目间共享的知识网络，构建逻辑独立于旧箴研；当前授权知识库接线仍需按这一方向收口。页面字段文档另有星标收藏文件成果的后置设计，当前空间导航和项目右侧的“知识素材”均为待接入占位。会议依据、收藏与知识卡片的范围统一见[产品逻辑补查](../../research/ai4ss/2026-10-27-product-logic/调研报告.md#星标收藏研究资产与知识素材10月30日补查)。

[UI独立实施](conversation://codex/01a186ae-6511-7d01-b392-a48ecdfeffcd)已在开发机 `worktrees/datgs-frontend/ai4ss-ui-polish`、分支 `user/tangshaokun/ai4ss-ui-polish` 交付[PR#1297](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1297)，固定来源f7e33186，目标develop@568d7fa8。空间选择、首页卡片与输入区、上收动画和文件栏两处删除均已实现；矩形上传区和知识库文档列表保留待接入状态。研究线索显示“示例数据”，空间与项目继续读后端。

本人要求先更新5000查看后，输入区、连续画布、完整工作区、实际下载响应解析和折叠目录后的焦点依次修订部署，19:34组合为4cbc9894；入口#1296由外部合入develop@015d760b。[独立UI审阅](conversation://codex/01a186d5-a4d1-78e3-bacf-0c8d695feb37)已完成这三轮增量，覆盖下载成功/失败、跨空间异步隔离、320/390文档布局及焦点落点。浏览器复核使用模拟接口与对话替身，真实账号对象存储CORS和完整业务联调仍待完成。当前来源、验证与回退位置见[开发Checklist](ai4ss-development-plan.md#当前ui部署2026-10-29)。

当前5000为组合a1ace36e，来源0b17d03e、目标develop@13fed6bf；正式ai4ss构建99.73秒与类型检查10.28秒通过，18个静态资源和API代理200，后端5006未重启。已含空间/项目各3份内存示例文档、融合右栏及展开态无顶栏占位，最新63项AI4SS与类型检查通过；先前25项项目工作区和9项真实Reader通过，各组不相加。新机制保持空间导航和文档原位，通过实心前景画布改变左/上边界完成遮挡与露出：主动画500ms、内容320ms、完成兜底600ms；项目上边移至54px并保留白底入口、右/下外边距及小圆角。本人查看后确认前端暂时这样，停止新增视觉调整，接续后端与真实对话。旧版录屏、侧栏上收方案及此前独立复核作为历史证据保留。

独立审阅已收束，示例与真实文件分路读取、跨空间预览清理及跨项目标签隔离/恢复通过。另保留两项后续问题：隔离IAB中点击折叠文件图标会命中悬停后立即出现的关闭按钮，相关样式早于示例改动，普通桌面浏览器未复现；受控帧回调测试中，用户在过渡完成后主动移焦，待执行回焦可能覆盖用户选择，普通浏览器尚未观察到。两项均未据此修改已固定UI，证据及两条定点测试保存在 `/tmp/ai4ss-contract-review.e94p6Lur/review-evidence.md`。自建测试服务、转发与隔离快照已清理，5000未受影响。

## 前端架构约束（2026-10-30）

本人明确要求前端架构清晰、遵循React技能。manager已读取并应用 `vercel-react-best-practices` 与 `vercel-composition-patterns`，实施者与独立审阅者按同一要求接续；架构核对时为React 18.2、Next 13.2.4和TypeScript 4.4.4，采用适用于React 18的规则。随后Motion迁移PR1308将TypeScript更新为4.9.5，原因与验证见上方迁移记录。

源码已核实：DARPA的工具展示代码已迁入 `src/agent-conversation/`。纯TypeScript的 `ToolPresenter` 是工具展示基类，`FilePresenter`、`SourcePresenter` 及具体工具Presenter沿用继承；注册表按工具选择Presenter与View，未知工具使用通用展示。React界面采用组件组合，Presenter负责摘要、详情、动作等展示数据，请求、流恢复和会话状态由既有控制层或Hook持有。新工具沿注册表接入，避免向消息组件堆叠工具分支；不为形式统一增加Provider、包装层或布尔模式。

固定验收组合a1ace36e的独立架构审阅已收束，保留现有Presenter与单会话控制器边界；确认一处身份归属问题：`useAuthSession.ts:13` 外层按当前token是否变化更新generation，`agent-conversation/lib/auth.ts:44` 内层另按storage事件oldValue/newValue更新revision。另一标签快速写B再写回A、事件处理时当前token已回到A，外层不变而内层失效，`ConversationPanel:27` 会停在“选择研究对话”。初步结论来自源码链路，随后实施者在真实空间页与ConversationPanel的组合测试中复现。

#1297的身份修复 `25ee757f36cf92f086ffe01e7c18d2564f410893` 已于10月30日随PR合入远端 `develop@bf661fd05d28ea1c94e2a314fb0679ab197ac667`，本次通过远端引用、实际提交及祖先关系核实。修复复用现有 `useAuthIdentity` / `isAuthIdentityCurrent` 统一来源，删除空间层独立身份ref/state、监听与轮询；generation/isCurrent接口保留，pageshow检查并入共享观察逻辑。原组合红测转绿，覆盖重新载入原对话、旧请求中止及迟到结果隔离；pageshow、共享订阅及最后卸载清理通过，AI4SS66项、会话125项及现有版本专项类型检查通过，各组不相加。manager已实读两处产品改动，独立四文件增量复核通过：4项空间/组合及20项会话身份响应/迟到结果用例通过，未发现新身份归属问题。测试使用模拟接口，未进行真实后端联调；隔离快照和测试配置已清理。UI外观未改，5000对应主检出仍为a1ace36e，尚未更新该身份修复。共享观察对同标签变化仍依赖250ms轮询，极快同标签A→B→A为已有覆盖边界，本轮未据此重写全站鉴权。

FE4准备时确认旧v1兼容缺口：旧status不含 `pending_inputs`，消息投递组件直接调用其filter会渲染失败；旧历史字段与v2轮次状态也有差异。10月31日PR1309已在协议入口补齐旧字段默认值，按持久化版本选择v1创建、revision暂停及v2消息/继续操作，保留旧线程版本和数据，新建任务显式v2。客户端定向验证已执行，当前部署及真实联调见本文10月31日记录。

### 身份隔离的来源与旧模块对照（2026-10-30）

只读核对开发机主检出a1ace36e与修复25ee757f：旧模块通过 `_app.tsx` 首次加载时的 `checkLogin()` 读取 `/users/me`，将用户资料与权限写入全局Redux；公共请求从 `LOGIN_TOKEN_KEY` 读取token。Navbar、顶部导航、侧栏及审验入口退出时均清除token，再用 `window.location.href` 整页跳转登录页，当前页面状态随之重建。旧 `utils/useStorage.ts` 只在挂载时读取值，修改时更新当前Hook实例，没有订阅跨标签storage变化；现有旧链路对跨标签实时切换仍有覆盖缺口。

AI4SS的两套身份隔离分别进入两个提交：42b479b2于10月29日00:13给空间层新增 `useAuthSession`；3d604eb5于01:02给通用对话新增 `AuthIdentity`、共享订阅及revision。空间层比较最终token，对话层也记录已发生的storage切换，组合时保留两套独立判定。快速写入B又恢复原A凭证后，空间保留原选择，对话却使原选择失效，由此停在“选择研究对话”。该现象体现了两层对登录生命周期的判断差异。

原 `AI4SSApp.test.tsx` 直接将 `ConversationPanel` 替换为只回显threadId的组件；`research-auth.integration.test.tsx` 验证的是空间Hook及请求归属。两者均未覆盖真实空间页与真实对话身份判断的组合。25ee757f新增的 `auth-ownership.integration.test.tsx` 保留真实两层身份逻辑、替换API与无关展示，覆盖跨标签A→B→A、旧请求中止、新历史加载及迟到旧结果隔离。

本次讨论的工程建议是复用现有共享身份快照与revision，使空间、对话及异步回写使用相同判定；登录、退出主动通知共享订阅，可进一步处理同标签250ms轮询的间隙。即时通知尚未实施，旧模块也尚未整体接入该身份订阅。

## 10月28日布局形成过程

2026-10-28，本人明确开始敲定前端：先把页面初步建立，配色沿用，每个组件都要有方便交流的名称，并明确组件之间的包含关系。主控直接与本人讨论。本文区分本人已确认的方向与 Jarvis 提出的展开样式；交互示例使用演示数据，尚未接入产品后端。

同日看过修正后的白色示例，本人表示“差不多是这个意思”，准备结束当前设计对话，由新的独立 Codex manager 统筹前后端开发。整体页面样式与主要包含关系作为开发基准，具体视觉和展开细节在开发中调试；目录顶部浮出仍是当前建议。后续由新 manager 直接与本人对接前端反馈。

10月28日可点击示例为 `/home/Shaokun.Tang/.codex/visualizations/2026/10/28/01a18048-6c27-7bf3-b916-114a3fc66fdb/ai4ss-space-workspace.html`。该文件提供布局与局部交互参照；视觉细节按10月29日新稿与反馈修订，示例数据和简化动作需按产品合同接入。

## 首版反馈与本轮依据

2026-10-28，本人查看可点击组件示例后表示“不太像我想要的”，提供上述 Figma，要求复制到自己的账号，在副本调整配色并展示。后续布局应对照源稿校准；下文首版组件树和共享内容面板均保留为待修订建议，不能当作已确认设计。

本人再次指定重点阅读[设计师参与的 9 月 15 日会议](https://lawftech.feishu.cn/minutes/obcn2i69bl8i5x7ob1q2em4a)及[与陈泽的 10 月 27 日会议](https://lawftech.feishu.cn/minutes/obcnu9xb2p4c3j37ye365xak)。本轮重新取得两场逐字稿。前者在 00:15:06—00:18:26、01:12:20—01:15:27 明确区分空间资源底座与上层项目交互：空间资料打开时，上层面板收拢，露出资料预览；点击项目则切换项目。项目成果是项目交互中的临时查看层。首版将空间资料和项目成果都放进同一内容面板切换，遗漏了这一层级关系。后者在 00:11:12—00:13:16 确认滚动对话、旁侧子 Agent 任务视窗和两种文件视图，具体入口及像素位置仍须核对 Figma。

本人已复制完成并提供了[账号内副本](https://www.figma.com/design/Z1eJ6gUvgpMthyzPnCQ8FZ/2026%E5%8E%9F%E5%9E%8B%E5%9B%BE--Copy-?node-id=24-109)。浏览器访问过程中，代理与临时软件 WebGL 曾使文件工具栏加载，但尚未完成画布内容核对或修改配色；随后桌面退出，内置浏览器连接不可用，无界面 Chrome 请求又被站点拒绝。

2026-10-28，本人明确决定“别用这个 figma 了，我导出给你”。已停止浏览器排查并关闭本轮临时软件 WebGL 进程，未改动持久启动配置。本人随后提供首页、项目运行态及成果展开态的三份 SVG 和截图；以导出原型和两场会议记录校准页面。黑色原稿用于对齐布局和交互，本人再次强调实际界面使用白色。

## 已确认依据

- **白色界面。** 10月29日白色稿提供当前视觉基准：浅灰画布、轻白卡片、红色强调；较早黑色导出稿保留布局参考价值。
- **名称统一为“空间工作区”。** 它包含空间资源导航、Dashboard与文档预览；项目入口也从这里进入。
- **空间常驻，画布覆盖与露出。** 空间工作区包含导航、Dashboard与空间文档预览；空间导航侧保持原位，进入项目时灰色画布向左扩张覆盖它，上边下移留出白底AI4SS入口，返回时画布反向收缩。主动画0.5秒，两个入口一致，标题随内容；空间展开时隐藏入口及占位。项目文件Tab竖向排列，悬停抓手和底部展开按钮删除。
- **文件 Tab 竖向排列，悬停展开。** 本人借鉴 Codex 的 Tab 与浏览器竖向页签机制，同时要求避免做成 Codex 的外观。最新纠正明确：项目工作区保留类似原空间工作区的竖向窄栏，每个文件 Tab 显示一个小图标，悬停侧栏自动展开名称。对话保留在主区。
- **导航、预览与主画布同属工作区。** Sandbox属于项目，成果在项目内预览；空间资料归空间。两边预览均从左侧导航向右展开，主画布继续可见，不另套独立卡片。
- **知识网络本期先不做。** 首页保留研究线索。
- **撰写本期先不做，保留不可点击的占位。** 项目顶部“撰写”和首页“快速写作”在示例中禁用。
- 空间首页进入项目工作页；项目内按五类研究任务切换具体对话，首期共用交互。
- **Sandbox 由项目内所有对话共享。** 当前需要设计其真实目录的查看入口；空间资料与项目工作目录保留各自归属，目录名称以实际文件系统为准。
- **对话随内容自然延展并整体滚动。** 本人本轮再次强调按 10 月 27 日与陈泽的较晚约定执行；消息区与过程区均不设置固定高度框再在框内滚动。
- **对话始终可见。** 本人明确对话不可收起；打开文件、切换 Tab 或目录均保持对话可见。
- **对话导航与知识素材保留在右侧。** 本人纠正左侧没有“全部对话”按钮，并强调上一版只需微调左侧栏。右侧继续按五类研究任务组织对话，知识素材保留原位，子 Agent 任务视窗能力保留。
- 会话运行和可组合的会话 UI 复用 DARPA，AI4SS 负责空间、项目、研究类别与整体页面布局。

来源及早晚方案差异见[白色 UI 使用导览](../../research/ai4ss/2026-10-27-product-logic/调研报告.md#页面切换后左右两侧分别是什么)；后端交互约定见[会话复用边界](frontend-architecture-and-variants.md#统一底层业务与界面边界2026-10-27)。

## 讨论与初建顺序

1. 先定两张页面的大区：应用框架、空间首页、项目工作页，以及主要区域的展开关系。
2. 用相同配色搭静态页面，接入代表性演示数据，让双方能指着具体区域讨论。
3. 顺着组件树逐层定名称、职责和交互；每项确认后在页面中落实，空态、运行中、停止和失败态随对应组件补齐。
4. 按后端已完成的接口逐项接入真实数据与运行行为。构建、登录、路由和依赖承载在产品代码落地前核对。

这种先拆组件层级、再做静态版本和交互的顺序与 [React 官方方法](https://react.dev/learn/thinking-in-react)一致。页面骨架提供共同参照，组件词汇随讨论维护在本页。

## 当前组件包含关系

以下按本人最新纠正组织：空间工作区和项目工作区各是一张完整工作面，包含导航、预览和主画布。左侧文件Tab与预览同属对应工作区，打开文档向右推开；对话始终可见，右侧沿用任务导航与知识素材。代码名用于交流，不要求每个名称新增包装组件；打开对象和状态按空间或项目归属保存。

```text
应用框架 AI4SSAppShell
├─ 顶部空间入口 SpaceEntry（仅项目态显示；点击让画布收缩露出空间）
├─ 空间工作区 SpaceWorkspace（完整空间页面；导航侧常驻，由画布遮挡）
│  ├─ 空间资源树 SpaceResourceTree
│  │  ├─ 空间资料
│  │  └─ 项目入口
│  ├─ 空间资料预览 FilePreview（点击文档后向右推开）
│  └─ Dashboard SpaceHome
│     ├─ 页面页头（空间名、我的空间切换）
│     ├─ 研究线索 ResearchClues
│     ├─ 研究发起区 ResearchLauncher
│     ├─ 最新项目 RecentProjectList
│     └─ 撰写成果占位
└─ 项目工作区 ProjectPage（完整项目页面）
   ├─ 项目文件导航
   │  ├─ 竖向文件页签栏 FileTabRail（默认图标，悬停展开名称）
   │  └─ 项目目录 ProjectFileTree
   ├─ 文件预览 FilePreview（点击文档后向右推开）
   └─ 研究页面 ResearchSurface
      ├─ 项目页头（返回Dashboard、项目名、切换项目、任务/撰写）
      ├─ 会话面板 ConversationPanel（始终可见，与左侧文件预览并列）
      │  ├─ 消息流 MessageTimeline
      │  │  └─ 成果卡片 ResultCard → 打开或激活左侧对应文件 Tab
      │  ├─ 待发送队列 PendingInputQueue
      │  ├─ 会话输入区 MessageComposer
      │  └─ 上下文用量 ContextUsageIndicator
      ├─ 对话导航栏 ConversationNavigator（右侧）
      │  ├─ 研究类别分组 ResearchCategoryGroup
      │  ├─ 对话条目 ConversationItem
      │  └─ 知识素材 KnowledgeShelf
      └─ 子智能体任务视窗 AgentTaskPanel（按需打开）
```

空间工作区包含Dashboard；切项目时空间导航侧保持原位，灰色画布扩张覆盖，反向收缩重新露出，内容在连续画布内交接。项目工作区承载文件、对话与任务，两类工作区的文档预览均从左向右推开主画布。空间资料保持空间归属，知识网络后置不影响右侧知识素材。对话持续显示在主区，右侧导航保留。

## 交流名称与职责

| 交流名称 | 代码名（建议） | 父组件 | 包含什么、负责什么 |
| --- | --- | --- | --- |
| 应用框架 | `AI4SSAppShell` | 应用入口 | 空间工作区与项目工作区，以及整体切换过渡 |
| 顶部空间工作区入口 | `SpaceEntry` | 应用框架 | 仅项目态显示，点击让灰色画布收缩、重新露出空间；空间展开态不占位 |
| 空间工作区 | `SpaceWorkspace` | 应用框架 | 空间资源导航、Dashboard与空间文档预览的完整工作面 |
| 文件预览控制 | 沿用已有预览控制 | 对应层级的工作区 | 按文件视图需要开合预览；悬停文件栏不显示抓手，对话始终可见 |
| 空间资源树 | `SpaceResourceTree` | 空间工作区 | 查找空间资料并进入项目；如提供项目文件快捷入口，定位到相应项目的文件 Tab |
| 文件预览 | `FilePreview` | 空间工作区或项目工作区 | 按文件归属复用渲染能力；项目预览与左侧文件栏同容器 |
| 空间首页 / Dashboard | `SpaceHome` | 空间工作区 | 研究线索、研究发起区、最新项目与撰写占位 |
| 研究发起区 | `ResearchLauncher` | 空间首页 | 任务类型、需求输入、附件和引用；发起默认项目 |
| 项目工作区 / 项目工作页 | `ProjectPage` | 应用框架 | 项目导航、文件预览、页头、常驻对话、右侧任务与知识素材的完整工作面 |
| 竖向文件页签栏 | `FileTabRail` | 项目工作区 | 每个已打开文件一个小图标；悬停展开文件名，保留键盘和触屏入口 |
| 项目目录 | `ProjectFileTree` | 项目工作区 | 真实 Sandbox 目录；切换对话沿用，切换项目更换根目录；顶部入口与浮层形式待确认 |
| 会话面板 | `ConversationPanel` | 项目工作页 | 始终显示消息流、待发送队列、输入区和用量；组合通用会话能力 |
| 消息流 | `MessageTimeline` | 会话面板 | 用户消息、Agent 回复、工具摘要、引用、交付及运行过程 |
| 成果卡片 | `ResultCard` | 消息流 | 展示成果类型和标题；打开或激活对应项目文件 Tab |
| 会话输入区 | `MessageComposer` | 会话面板 | 编辑正文、附件、引用和发送；运行中沿用已确认排队与引导行为 |
| 对话导航栏 | `ConversationNavigator` | 项目工作页右侧 | 按五类研究任务组织当前项目对话，承载知识素材区域 |
| 知识素材 | `KnowledgeShelf` | 对话导航栏 | 保留右侧已有位置，承载从研究中沉淀的知识条目 |
| 子智能体任务视窗 | `AgentTaskPanel` | 项目工作页 | 查看当前对话启动的子 Agent 状态、过程和结果；直接输入权限仍待决定 |

“对话导航栏”负责找到一段研究对话；“子智能体任务视窗”负责查看这段对话启动的子 Agent。它们与开发团队使用独立 Codex 对话的协作方式分属产品功能和开发组织两个议题。交流时优先使用完整名称。

表中代码名用于建立一一对应的词汇。接入已有共享组件时优先保留已有实现，在应用组合处对应本表；无需为每个交流名称额外新建包装组件。

## 当前展开样式与开发调试细节

以下沿当前认可的示例开发；目录顶部入口、浮层形式以及精确尺寸仍可随调试微调：

- 从首页进入项目时，空间导航侧保持原位，灰色画布向左扩张覆盖，上边下移留出入口；入口点击时反向收缩并露出空间。主动画0.5秒，内容轻交接，两个入口一致，保持连续几何并支持减少动态效果，不循环。
- 首页“我的空间”打开空间选择弹窗；项目页左箭头返回当前空间Dashboard，双向箭头切换当前空间项目；顶部“空间工作区”展开完整空间工作面。沿用当前选择并保留对应工作区状态。
- 目录入口固定在竖栏顶部，与下面的已打开文件 Tab 分开。点击后在左侧工作区内按需浮出目录，选中文件后收起目录并激活文件 Tab；节省常驻目录列占用的宽度。**目录位置与浮层形式仍为 Jarvis 建议，本人尚未确认。**
- 文件Tab默认显示小图标，悬停竖栏展开名称；展开覆盖在左侧工作区上，不让整页跟随悬停跳动。键盘聚焦和触屏点击也可展开；按本人10月29日反馈移除底部“展开文件名称”按钮及悬停抓手。
- 空间和项目点击文档均向右推开预览列，Dashboard或对话保留在右侧。点成果卡片或目录文件打开对应Tab，已打开则激活；关闭Tab仅关闭文件视图，文件保留在目录中。
- 对话始终显示在主区，保留右侧对话导航与知识素材。左侧预览可收起，已打开文件 Tab 保留；切换文件和对话保留各自草稿。
- 同一项目内切换对话沿用同一个 Sandbox；打开的 Tab 不是新的目录或会话归属。后续切换项目时更换根目录，按项目分别保存已打开状态。

调研参考：[JupyterLab](https://jupyterlab.readthedocs.io/en/stable/user/interface.html)将文档与活动作为可分组页签，并支持专注单项后恢复原布局；[Obsidian](https://obsidian.md/help/tabs)提供页签分组与固定；[Zotero](https://www.zotero.org/support/pdf_reader)把阅读笔记与原始文献位置连接。这些机制用于启发“保留当前工作、按需对照”，不照搬产品外观。Logo 收拢与竖向布局来自本人的本轮提案，具体视觉仍待体验。

10月28日示例回到较早获认可的完整白色布局，保留Logo空间入口、竖向文件Tab、对话和右侧导航，使用演示数据。10月29日的工作区包含关系、文档推开和视觉细节以上方最新反馈为准。
