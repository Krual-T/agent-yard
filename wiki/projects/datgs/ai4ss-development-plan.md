---
type: Work Plan
title: AI4SS 开发 Checklist
description: Conflict提示PR1319与示例清理PR1320已部署5000@569d6905；5006与6007数据环境仍需隔离
tags: [work, datgs, ai4ss, darpa, planning]
status: draft
generated:
  by: agent:jarvis
sources:
  - resource: conversation://codex/01a19030-af9b-71c3-b7c2-1d6bd8447983
    author: human:tang-shaokun
    title: 2026-10-31完成侧栏与Dashboard部署后，追加工作区配色、品牌红Logo与流光、可拖细线、通透问题卡、待回答标签及站点图标
  - resource: conversation://codex/01a18c26-4a34-7150-9f6e-99f3ed3ab2dc
    author: human:tang-shaokun
    title: 2026-10-30 确认按版本兼容旧客户端，要求原目录原.env部署普通DATGS，AI4SS/v2和真实SSE录制回放延期
  - resource: conversation://codex/01a18cd8-071e-7262-b81b-4521322d3f89
    author: human:tang-shaokun
    title: 2026-10-30要求接口复用与mock并行；10月31日授权前后端子智能体及PR后集中验收，反馈集中记录后授权管理与视觉统一实施
  - resource: https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1310
    title: 空间项目卡片选择与管理、输入区及导航上传区视觉统一
  - resource: https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/952
    title: 真实项目删除与所属会话软删除，无新迁移
  - resource: https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/953
    title: 空闲冻结任务只切搜索开关，保留材料配置和运行屏障
  - resource: conversation://codex/01a18aa1-0605-7e70-acb0-a38898bcd961
    author: human:tang-shaokun
    title: 2026-10-30 要求恢复数据库版本管理并开始实施；独立工作树补正式迁移及隔离验证
  - resource: git://datgs-frontend/bf661fd05d28ea1c94e2a314fb0679ab197ac667
    title: 2026-10-30 身份问题上下文核对，确认PR1297已合入；5000主检出仍为a1ace36e
  - resource: conversation://codex/01a18671-f472-7523-a1b1-2778a70642cd
    author: human:tang-shaokun
    title: 2026-10-29 接管全栈管理；功能和前端UI优先、文件增强后置，清理部署5000/5006；随后给出UI稿与验收反馈并要求接续解除阻塞的计划
  - resource: conversation://codex/01a186ad-5d2a-7680-acfc-7d0ee9f775cd
    title: B双版本展示与公开事件独立实施，复用已通过设计的agent-conversation-protocol工作树
  - resource: conversation://codex/01a186ae-6511-7d01-b392-a48ecdfeffcd
    title: 按10月29日UI稿修订首页、空间工作区和文件栏的独立实施
  - resource: conversation://codex/01a186d5-a4d1-78e3-bacf-0c8d695feb37
    title: UI固定提交f7e33186独立审阅，按本人要求先部署已构建组合供验收
  - resource: conversation://codex/01a186cc-6e03-7272-a3d5-b57fb6cf3344
    title: B公开协议阶段5176d401独立审阅，运行归属和上下文用量仍由作者接续
  - resource: conversation://codex/01a186e6-36ec-7361-890b-c3f150f584b8
    title: B运行归属与用量独立审阅；3fe99280前轮三项通过，另复现完成与取消竞争阻塞新消息
  - resource: conversation://codex/01a1867c-b424-7e83-9e42-6d83a63b059c
    title: 正式AI4SS入口独立实施，提交5984ef20并交付前端PR1296
  - resource: conversation://codex/01a18684-00d9-7ea1-acdc-cc10f10104f6
    title: 入口接线独立源码审阅通过，确认现有开始研究和新建对话仍禁用
  - resource: conversation://codex/01a182ca-8654-78b1-962f-33b630e1a27b
    author: human:tang-shaokun
    title: 2026-10-28 接管前后端开发；10 月 29 日要求 AI4SS 暂不携带 Skill/子智能体、不修改其他应用，公共 Prompt 放 harness
  - resource: git://datgs-backend/b09bb3833e0221894d72e47e2030334bfd60bf74
    title: 2026-10-29 G2 最终单助手范围与共享 Prompt 归位，已同步 develop@f91df5c6
  - resource: git://datgs-backend/bff1f1d8775345dde0f2f8f2e8eb53bcab8f1ba7
    title: 2026-10-29 F1 同步 develop@5217ca6f，保留双方架构 CHANGELOG 并消除 PR 冲突
  - resource: conversation://codex/01a1825d-1282-7e11-8b5e-873b3d974211
    author: human:tang-shaokun
    title: 2026-10-28 启动独立全栈 manager；确认 LifeKernel 对话通过 SSH 在开发机实施，前端使用正式 ai4ss.ts 构建并保留 mock 配置
  - resource: conversation://codex/01a18048-6c27-7bf3-b916-114a3fc66fdb
    author: human:tang-shaokun
    title: 2026-10-28 确定后端接入与白色前端；补充空间工作区、Skill 应用私有目录，并纠正开发组织须用独立 Codex 对话
  - resource: conversation://codex/01a17d26-829d-7963-ad5a-447ffb75889e
    author: human:tang-shaokun
    title: 2026-10-27 确认复制 DARPA、会话与 UI 解耦及逐项决策；授权测试简化与 ISTQB 复用，要求独立对话实施、主控监督，并把需求改为 Checklist
  - resource: conversation://codex/01a17ded-f9e4-7991-bccf-64745a97c175
    title: 独立实施对话：DATGS 测试治理、按影响选测与 ISTQB 复用
  - resource: https://lawftech.feishu.cn/minutes/obcnu9xb2p4c3j37ye365xak?from_source=finish_recording
    title: 本人与陈泽 2026-10-27 20:42 的产品对齐会议；已读取完整 15 分 50 秒逐字稿
  - resource: conversation://codex/01a17873-0f4c-7972-a740-f805e902871a
    author: human:tang-shaokun
    title: 2026-10-26 开发方向及 10-27 调研、10-28 开工安排
  - resource: conversation://codex/01a17b42-b401-7250-91d5-d4c46cc775ec
    author: human:tang-shaokun
    title: 2026-10-27 调度要求、配置和异步边界；随后明确新页面、中文目录、无 OSS 交付、首批三个只读工具及暂缓架构讨论，并纠正目录命名引用的产品范围
  - resource: conversation://codex/01a17b47-d51c-70e2-b6f0-ef0daaf86e16
    title: AI4SS 现状、共享 Sandbox 与新页面 API 盘点
  - resource: conversation://codex/01a17b49-1365-78d3-9383-759e251a1c35
    title: DARPA 增量、无 OSS 交付与异步模型核查
  - resource: conversation://codex/01a17b49-3156-71c0-806e-452460e5b35b
    title: Codex 工具全景及首批三个工具的调用契约
  - resource: conversation://codex/01a17b49-fed4-7d30-8cb6-70f1285845fa
    title: 架构基线与配置准备；按最新要求暂缓架构讨论
  - resource: frontend-architecture-and-variants.md
    title: DATGS 前端架构与历史复用建议
  - resource: ../../research/codex/2026-10-27-cross-conversation-tools/调研报告.md
    title: Codex 跨对话与子智能体工具全景及调用契约
  - resource: https://applink.feishu.cn/client/chat/open?openChatId=oc_41807918f466da9fb1969f0f54bd2019&position=10918
    title: DATGS 通用 Sandbox 历史讨论；2026-10-27 本人指出其不属于 AI4SS 命名资料
  - resource: https://applink.feishu.cn/client/chat/open?openChatId=oc_91923e00833d3a2f3a0f57605898e6ed&position=1373
    title: 杨泊宁 2026-10-22 红白色 AI4SS 页面参考
  - resource: https://lawftech.feishu.cn/docx/QswJdzZxdoGiwyxd3OYcCjbPnJb
    title: AI4SS 任务交互与字段设计；2026-10-27 读取 revision 1745
---

# AI4SS 开发 Checklist

数据库修复的最新核对与交付状态见[数据库版本管理修复](#数据库版本管理修复2026-10-30)，下方上午盘点保留当时状态。

运行结束协议及版本兼容已沿用 [B PR #935](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/935) 交付，最终来源 `d5710e95`。按持久化展示版本保留v1原有接续合同，v2使用强收尾准入；收尾回查确认PR已由外部合入`develop@e6a93f72`，本会话未执行该远端合并。此前普通客户端验证及既有完整分支回归限制见[会话兼容记录](ai4ss-harness-lifecycle-review.md)。10月31日FE4与E/D已并行交付独立PR，并完成临时集成的真实UI验收；当前运行版本与健康验证统一见[组件及部署约定](ai4ss-frontend-components.md#10月31日fe4与ed临时集成)。F1/F2与独立SSE录制回放产物继续后置。

## 当前待办（2026-10-31续验）

基础会话集成完成后，AI4SS仍有下列工作。本人追问“没有任务了？”后，主控接续既有验收，并让子智能体独立审查两份产品PR；子智能体继续禁止运行测试、构建、迁移和部署。

| 推进顺序 | 剩余任务 | 已核实状态与范围 |
| --- | --- | --- |
| 本轮已完成 | 修复八项续验问题I05至I12并补齐增量验证 | 前端`e04b0ec7`修复迟到失败丢稿、创建期间输入丢失及跨重启不再收事件；后端产品`ee8011f4`修复Inbox计时、压缩继续/重发、v1冷恢复和通用JSON查询500。创建保护、真实计时/暂停继续/普通重发及原页面跨重启M通过；前端40项通过，后端保留15项与`d7937cff`补测12项，共27个不同场景通过。后者仅修测试装配，不重启服务 |
| 统一改版已部署 | 空间项目选择管理、会话输入及左栏上传区视觉 | 本人授权“开始改”后交付PR1310/952，并与原FE4/E/D临时集成部署；真实UI创建编辑、双窗口冲突保稿、删除回退及暂停空输入继续通过。主控随后完成前端类型检查、75项及后端10项选测；[实施与视觉反馈](ai4ss-ui-issues.md#12-空间项目管理与视觉统一验收2026-10-31) |
| 已部署验收 | 联网搜索入口及持久开关 | 空间授权和任务选择共同控制，已有冻结空闲任务可切换。PR953/1310/1309组合真实UI已验证跨重载持久化、运行锁、8网页搜索及官方页面读取；相关前端与后端选测通过，详见[第14条](ai4ss-ui-issues.md#14-联网搜索入口与持久开关) |
| 已部署验收 | 长对话独立滚动 | 同40项长回复复验通过，消息区独立滚动，右栏固定在81.39–899px、输入框留在视口；跟随、手动阅读、回最新、目录定位和分页锚点UI及33项滚动选测通过，证据见[第13条](ai4ss-ui-issues.md#13-长对话带动右栏一起滚动已修复) |
| 当前验收 | 补齐真实材料与成果旅程 | 真实模型已完成“任务G生成并交付文件→同项目新任务H通过工具读取成果”，读出未在H输入中提供的校验词“青桐842”、60/50/83.33%。附件上传和附件重发仍待Chrome文件访问权限，文件预览另见下一行 |
| F1候选已更新，待合入部署；F2后置 | 文件读取、预览、下载与交付增强 | 本人晚间再次反馈文件打开`Not Found`，已接续PR933至`18a66fe8`并普通merge最新develop，59项定向验证通过。通用preview仍需更新5006后复验原会话；[根因、来源与验证](ai4ss-ui-issues.md#19-打开成果文件显示not-found2026-10-31) |
| 待补证据 | 真实失败运行的UI retry、完整SSE录制回放 | 当前会话配置没有局部故障触发入口；普通请求拒绝或工具失败不能证明真实failed后的retry。SSE独立录制回放仍按既有安排后置 |
| 已合入并部署 | 连体页签、Dashboard恢复、闪回修复及内容区拖宽 | 前端PR1309、1310、1316合入后，按本人新增确认合并修复PR1317并于17:30更新5000；修复72项选测、类型检查、正式构建及五档宽度夹具UI通过。原三PR组合此前185项通过，范围不相加；实际SHA与部署证据见[左侧栏实施记录](ai4ss-frontend-components.md#10月31日左侧栏设计迭代) |
| 已合入并部署 | 工作区配色、Logo过渡、问答视觉与站点图标 | [PR1318](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1318)来源1b7bdfd7，118项不同选测、类型检查、正式构建及浏览器验证通过；按本人确认合入2ebb1641并于21:49更新5000，重新构建及页面、18个资源和API代理核验通过。最新方向与验证见[晚间视觉与问答补充](ai4ss-frontend-components.md#10月31日晚间视觉与问答补充pr1318已部署) |
| 已部署；环境待修正 | 研究发起Conflict与运行失败 | 前端[PR1319](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1319)最终4245e060按本人确认合入28935eba，中文占用提示及保稿重试的18项合入回归、类型检查通过，23:30随PR1320部署5000；运行失败定位为5006与6007共用PG却分用Redis锁，需隔离数据环境，详见[故障记录](ai4ss-ui-issues.md#17-研究发起显示conflict随后运行失败2026-10-31) |
| 已合入并部署 | 移除临时示例文档及首页演示数据 | [PR1320](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1320)最终08a146e3按本人确认合入569d6905；移除6份内存文档、6张演示卡片及示例专用代码，真实资料与项目接口保留。同步视觉及中文提示后的99项组合选测、类型检查和正式构建通过，23:30部署5000并完成页面、资源及API代理核验；范围及限制见[清理记录](ai4ss-ui-issues.md#18-清理临时示例文档与首页演示数据2026-10-31) |
| 已核对 | 后端独立PR合入与运行版本 | 前端1309、1310、1316、1317、1318、1319、1320已按本人授权合入；后端950、952、953已由其他会话合入develop@6d8479b5。本会话未操作后端合入或重启5006，运行仍为f6326c45 |
| 后续产品开发 | 五类任务专属界面、撰写与知识素材等 | 目前五类研究沿用共享对话；独立撰写、知识素材和Dashboard真实研究线索仍需后续开发。三个跨对话只读工具的契约尚待确认，AI4SS产品当前不启用Skill或子智能体 |

追加验收的问题、证据和修订结果统一见[UI问题记录](ai4ss-ui-issues.md#10月31日集成验收)。

### 空间项目管理与视觉统一的集中验证

前后端独立来源及实际运行SHA统一见[当前部署](ai4ss-frontend-components.md#空间项目管理与视觉统一当前)。以下是管理首轮`a45a99de/d8d2c636`的历史验证，后续搜索与滚动见下一节。主控先完成真实Chrome UI，再执行选测；子智能体只编写场景和静态审查，未运行测试、类型检查、构建、迁移或部署。没有运行全量测试，也没有把早前FE4/E/D的40/27项直接计为本轮结果。

| 验证 | 命令与范围 | 结果 |
| --- | --- | --- |
| 前端AI4SS专项类型 | `yarn typecheck:ai4ss` | 通过，10.64秒 |
| 前端管理与应用组合 | `yarn vitest run --config src/components/ai4ss/vitest.config.ts src/components/ai4ss/research.test.ts src/components/ai4ss/useResearchSpace.test.tsx src/components/ai4ss/selectors.test.tsx src/components/ai4ss/AI4SSApp.test.tsx` | 四文件75项通过：11/32/7/25，运行26.38秒。包含新增管理场景、在途创建期间管理禁用，以及原FE4组合行为；保留既有Motion的CSS变量测试DOM警告 |
| 后端删除与相关既有行为 | 在`tests/apps/ai4ss/integration/api/test_research.py`下以`uv run --no-sync pytest -q`选择下面六函数 | 10项通过，37.33秒；真实PG/Redis测试设施，未改业务数据或新增迁移 |

后端准确节点为：

```text
test_project_delete_hides_history_and_soft_deletes_all_owned_threads
test_project_delete_rejects_conflicts_without_cascade
test_project_delete_status_cannot_bypass_versioned_delete
test_archive_preserves_history_but_rejects_new_task
test_domain_delete_hides_projects_and_tasks
test_archived_project_cannot_start_run_and_releases_lock
```

这些后端用例覆盖所属根/子/孙会话删除、删除后项目/任务/运行不可访问、兄弟项目保留、版本/权限/运行中冲突不产生级联副作用、禁止PATCH绕过版本化DELETE，以及原归档与空间删除行为。真实UI另验证了空间和项目两类409保留草稿、取消删除、当前对象删除后的页面回退；具体观察与视觉计算样式只在[本轮UI验收](ai4ss-ui-issues.md#12-空间项目管理与视觉统一验收2026-10-31)维护。

### 联网搜索与独立滚动的增量验证

正式前端来源为PR1310 `13c9def8`及PR1309 `e45f28d0`，后端为PR953 `16725bb5`；与前轮管理/E/D普通merge的组合分别为`02998b8d`、`f6326c45`。独立静态审查覆盖固定来源和前端组合，结论PASS，无需本人裁决项。正式构建117.67秒通过并部署5000/5006；主控完成[搜索](ai4ss-ui-issues.md#14-联网搜索入口与持久开关)和[长对话](ai4ss-ui-issues.md#13-长对话带动右栏一起滚动已修复)真实UI后，再执行下表。来源未变化，完成后未重复构建或测试。

| 验证 | 范围与结果 |
| --- | --- |
| AI4SS专项类型 | `yarn typecheck:ai4ss`通过，11.44秒 |
| 研究应用与搜索 | 六文件105项通过，27.88秒；research 17、useResearchSpace 42、selectors 9、AI4SSApp 25、SpaceHome 6、ResearchSearchControl 6 |
| 滚动内核与接线 | 三文件33项通过，6.40秒；新container 4、viewport 3、原page滚动26 |
| 搜索资源与运行屏障 | 六函数18项通过，57.20秒；真实PG/Redis验证空闲冻结切换、同值重试、材料对象保留、权限/空间上限及未完成交接拒绝，另含原资源冻结/更新/收窄行为 |

前端准确命令：

```bash
yarn vitest run --config src/components/ai4ss/vitest.config.ts \
  src/components/ai4ss/research.test.ts \
  src/components/ai4ss/useResearchSpace.test.tsx \
  src/components/ai4ss/selectors.test.tsx \
  src/components/ai4ss/AI4SSApp.test.tsx \
  src/components/ai4ss/SpaceHome.test.tsx \
  src/components/ai4ss/ResearchSearchControl.test.tsx
yarn vitest run --config src/agent-conversation/vitest.config.ts \
  src/agent-conversation/__tests__/conversation-container-scroll.test.tsx \
  src/agent-conversation/__tests__/conversation-viewport.test.tsx \
  src/agent-conversation/__tests__/conversation-scroll.test.tsx
```

后端以`uv run --no-sync pytest -q`选择以下准确节点：

```text
tests/apps/ai4ss/integration/api/test_search_control.py::test_frozen_idle_task_toggles_search_without_rewriting_materials
tests/apps/ai4ss/integration/api/test_search_control.py::test_frozen_task_rejects_material_changes_while_toggling_search
tests/apps/ai4ss/integration/api/test_search_control.py::test_search_toggle_rejects_unauthorized_scope_or_unsettled_run_without_writes
tests/apps/ai4ss/integration/api/test_research.py::test_runtime_preparation_freezes_resources_and_releases_lease
tests/apps/ai4ss/integration/api/test_research.py::test_resource_updates_use_config_without_snapshot
tests/apps/ai4ss/integration/api/test_research.py::test_domain_resource_removal_limits_task_config
```

本轮前端105与33属于不同文件，共138项；早前75与本轮105重叠，不叠加。后端删除首轮10项没有因无关搜索修改而重复运行。日志统一见[部署记录](ai4ss-frontend-components.md#空间项目管理与视觉统一当前)；测试通过不代表既有测试DOM动画警告已消除。主子会话隔离和默认page兼容由定向组件/Hook场景验证，实际AI4SS UI只使用当前产品允许的单智能体任务。

### 续验的用例Checklist

本表在追加自动化执行前整理；表示待执行场景，不代替本人勾选或执行结果。来源为I05—I10的独立审查与已确认的消息、暂停继续、定点重发合同。前端使用真实组件和延迟请求替身；后端使用会话所有者、隔离PostgreSQL/Redis和真实服务/协调器，模型流使用可控替身。完整真实模型与文件旅程另按UI记录判断。

| 场景及实际条件 | 公开操作、预期结果与禁止副作用 | 验证入口和证明边界 |
| --- | --- | --- |
| A发送→切B→回A→原请求失败；失败前A又有新正文/附件；账号已切换或组件卸载 | 失败正文与附件回到原会话，保留新稿且附件去重；B与新账号不接收旧数据，卸载实例不写React状态 | 前端`chat-input.test.tsx`，组件/控制器层；不宣称真实网络故障注入 |
| Dashboard/项目首条创建在途、创建失败、创建成功 | 创建期间文本和类别禁用；失败恢复编辑并保留原稿；成功进入已有创建结果，不丢失途中输入 | 前端`SpaceHome.test.tsx`与实际5000UI；原创建幂等及ID复用结果仍引用前轮证据 |
| 快照后依次EOF、fetch断网、502、普通503、reader断流；410游标失效；408与429（Retry-After 45秒）；401/403/404/422；非法JSON、非法快照、缺失body；等待时切线程、账号或卸载 | 超过4次临时失败仍沿成功游标恢复、旧/新Cell各一份；410清游标重快照；遵守长退避；永久HTTP与协议错误停止；身份变化取消旧请求和重试计时器 | `event-resume.test.ts`真实fetch/ReadableStream与控制器、可控时钟；原4条解析/游标用例一并作为受影响消费者。真实UI已先证明旧页跨重启不恢复、切换会话后持久历史正常 |
| reader不结束也不报错且45秒无字节；每15秒收到注释心跳并持续超过45秒；取消或换身份时仍在等待read | 无字节到期主动取消该次请求并沿原游标重连；注释重置传输活跃计时且不推进事件游标；status成功不重置SSE时钟；清理旧timer、listener与reader | I12首轮修复真实UI未通过后补充的同一模块场景；心跳依据为当前FastAPI0.135.4实现，不新增业务heartbeat协议 |
| 已收到403响应头但错误body持续挂起 | 45秒保护仍结束等待，保留已知403并停止重连；不把永久拒绝访问降为可恢复网络故障 | I12半开修订独立复核发现，追加同一`event-resume.test.ts`回归源码，仍在主控运行之前列出 |
| Inbox新运行固定两秒；运行两秒后cancelled或waiting_for_input，等待一分钟再运行三秒 | 原轮公开耗时分别为两秒、五秒；等待不计入，不重复生成用户Cell | `test_agent_message_inbox.py`三个计时节点中的正常/累计场景，真实PG与固定时钟 |
| 新修订已由新run领取，旧owner或旧revision激活 | 拒绝旧身份，pending状态、当前owner、开始时间和累计耗时不变 | 同文件旧身份节点，真实PG；不扩大为Redis租约证明 |
| 初始delivered后被压缩；queued且Checkpoint仍有原ID；queued且无原ID也无摘要 | 无新消息继续；前两者续跑原上下文，最后一种按原ID首次采用，不重复投递正文 | `test_public_event_owner_fence.py`继续窗口节点，真实PG/Redis/DeltaChannel与协调器 |
| 初始queued、原ID缺失且Checkpoint含摘要 | 继续返回结构化409；不清paused、不认领新run，不改Turn、Inbox或Checkpoint | 同文件新增拒绝场景；摘要不能证明本次输入是否已采用 |
| 重发目标被压缩移除或摘要已覆盖后文；queued目标缺失且有摘要 | 重发在停止运行、升revision、写Inbox前明确409，原历史和运行均不变 | `test_agent_session_service.py`真实前缀节点，真实PG/Redis/DeltaChannel，运行投递为替身 |
| queued目标确未采用且无摘要；目标在旧摘要之后新增、真实前缀可确定 | 原定点重发被接受，保持既有新消息ID及新revision语义 | 同一真实前缀节点的允许参数，不证明历史Checkpoint重建 |
| v1历史completed/failed/cancelled保留active_run_id、旧owner消失、冷session | 新建后继轮实际完成，并在Redis发布completed；旧终态与旧run身份不被伪造清理 | `test_public_event_owner_fence.py`冷会话节点，真实PG/Redis与协调器 |
| v1 running/paused；v2 completed/cancelled仍有active_run_id | 恢复owner集合继续保留这些身份，兼容过滤不放松原屏障 | 同文件owner集合节点，真实PG；不证明运维恢复过程 |
| 真实模型的通用JSON配置列、缺省v1与显式v2 | 恢复owner查询可以构造并在PostgreSQL执行，保留各版本过滤语义，发送消息不因JSON表达式抛500 | 上述两个owner集合节点与修复部署后的实际UI重试；I11已先由真实UI发现 |
| 既有owner过期后重发/删除、多个等待周期计时、完成/提问后重发且Redis段存在或缺失 | 复用原规则，等待旧worker停止，剔除等待时间，合法重发可用 | 按新fixture/guard实际影响选既有两个节点及完成/提问后的四个resend参数；不整文件重跑 |

## 前后端并行实施与集中验收（2026-10-31）

本人确认本轮接口讨论已经清晰，要求用子智能体同时开发前后端。实施沿用[接口约定](ai4ss-frontend-contract.md)：一个Inbox按 `next_step/next_turn` 形成双逻辑队列，对外保留 `immediate/after_current`；正常暂停后无需新消息即可继续；resend按目标用户Cell保留编辑前输入，并以新revision重跑。

- 后端由子智能体接续 `fayu-dev-tsk:/home/tsk/projects/datgs/worktrees/datgs-backend/session-history-recovery`，基于 `origin/develop@e6a93f72` 实现E与D，交付一个后端PR。
- 前端由子智能体在 `fayu-dev-tsk:/home/tsk/projects/datgs/worktrees/datgs-frontend/ai4ss-live-conversation`、分支 `user/tangshaokun/ai4ss-live-conversation` 实现FE4，基线 `origin/develop@77b7b821`，交付独立前端PR。
- 子智能体禁止运行测试。两边提交PR后，主控将来源拉入各仓库的临时集成分支，重新部署5000/5006；先检查UI基础操作及真实端到端流程，记录错误、复现步骤、对应请求和实际结果，再按受影响模块选择必要测试。
- PR交付、临时集成部署、验收和远端合并分别记录；本轮授权包含临时集成部署，正式PR合并继续由本人决定。F1/F2保持后置。

首批交付前端[PR #1309](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1309)来源`1ff54662`，当时已测运行代码为`9309f491`；后端[PR #950](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/950)来源`6330404b`，首次选测为`e4ab5fad`、补测为`28870ac2`，最后仅更新验收文档。后续独立审查与修订继续保留在这两份PR，当前版本见[部署记录](ai4ss-frontend-components.md#10月31日fe4与ed临时集成)。Dashboard按本人补充要求，由前端串联既有接口：先建“未命名”项目，再建任务、发送首条消息；创建期间显示加载状态，消息被接收后用现有Motion进入项目，失败保留草稿与已取得的资源ID。创建响应未知时刷新列表，避免盲目重建。项目内新建对话沿用当前项目，后端负责持久化与授权。

实施前已核对两个远端基线及当前5000/5006进程，共享库位于单一迁移head `20261030_0002`。本人随后要求直接启动Chrome，现已启动并连通浏览器控制；UI交互结果以后续部署版本的实际操作为准。

本轮验收场景如下，事前已展示完整Checklist，未要求等待逐项批准。UI使用获准开发实例上的实际账号与专用空间“AI4SS集成验收1031”，消息内容使用合成研究材料。基础UI现已执行，自动化由主控在其后运行，使用隔离PostgreSQL/Redis与现有fixture；测试状态另记在表后。

| 场景与规则来源 | 操作和依赖 | 预期公开结果与状态 | 验证入口 |
| --- | --- | --- | --- |
| 创建与首条输入：Research显式v2 | 登录账号从Dashboard发起研究；项目内再建对话 | Dashboard先建“未命名”项目，创建状态及过渡可见；任务ID对应v2会话，首条只创建一次；失败重试保留草稿、原消息ID及已创建资源 | 5000实际UI、Research API、messages与status |
| 追问与结束：PR935收尾准入 | 真实模型完成首轮后发送追问；完成后再次发送 | 历史归属正确、下一条正常启动，终态与status一致 | UI、会话events与历史回读 |
| 双队列：Inbox消费时机 | 运行中发送两条排队消息，将后一条引导为immediate | 引导保留消息ID并在下一次模型调用前采用，前面的after_current仍等待后续轮次 | UI队列、PATCH inputs、messages/status与Checkpoint定向用例 |
| 撤回：用户明确撤回保持生效 | 运行中撤回尚未采用的排队消息，再暂停并继续 | 被撤回消息保持cancelled，不进入上下文，也不因继续而恢复 | UI撤回、DELETE inputs、消息与历史回读 |
| 暂停与继续：无需新消息 | 分别在初始输入采用前和运行后暂停，等待收尾后直接继续 | 同turn/revision恢复原任务与原输入ID；暂停期间保留队列且不自行运行；停止收尾期间409不启动新运行 | UI暂停/继续、status、运行协调与持久化定向用例 |
| 编辑重发：目标用户Cell | 对含多条用户输入的最新轮编辑后面一条，并检查过期revision、跨会话目标及重复msg_id拒绝 | 保留目标之前的真实输入，revision加一；拒绝请求不修改历史或投递输入 | UI编辑、resend API与Repository定向用例 |
| 提问与恢复：有效resume | 在waiting_for_input中回答提问，刷新再读取；覆盖v2表单4道/5道边界 | 有效回答接续原轮；超限或无效输入拒绝，原等待状态保持；v1既有行为保留 | UI问题表单、resume API与校验用例 |
| 历史与事件恢复：E | 运行中和完成后刷新、切换会话；隔离场景覆盖503退避、410重快照 | 已有文本与Cell无重复，保存已处理游标，恢复中的订阅可取消，迟到结果不更新新会话 | UI刷新切换、会话events、前端订阅与后端恢复用例 |
| 授权与原应用兼容 | 隔离测试使用第二账号访问他人线程，并选择受影响v1客户端场景 | 越权请求无读写副作用；原DATGS接续与附件处理保留 | 会话API授权与受影响v1回归用例 |

实际问题在[UI问题记录](ai4ss-ui-issues.md)中记录操作、预期、实际响应、前后端来源和修复状态；通过、失败及未执行分别标注。

本轮真实UI通过Dashboard自动创建项目、项目内新对话、澄清表单恢复、完成后追问、双队列引导、撤回持久生效、初始输入采用前后暂停、空输入继续、运行中刷新/切换与第二条用户Cell定点重发。UI共发现并修复三项问题：首次API启动缺失模块、运行中入队的短暂根锁竞争、错误反馈仅有短时toast。每项复现、修复版本和回读证据见[集成验收问题记录](ai4ss-ui-issues.md#10月31日集成验收)。

10月31日04:15起，主控在两份PR来源工作树运行首批定向自动化；子智能体没有运行测试、构建或部署。以下结果对应上述首批来源，后续新增修订另记增量验证，不能将这些数量直接外推至新SHA。测试输出保存在对应工作树`.dev/ai4ss-validation-20261031/`：

| 验证范围 | 实际结果与证明边界 |
| --- | --- |
| 前端专项类型检查 | `yarn typecheck:ai4ss`通过，11.45秒 |
| Research API客户端、空间状态、Dashboard及身份组合 | 4个指定文件57项通过，Vitest 30.70秒；包含创建响应未知、首条失败重试、已有项目新对话与切换身份隔离，使用模拟API |
| 共享会话客户端与组件 | 5个指定文件57项通过，Vitest 9.16秒；包含503退避与取消、游标处理、v1状态与暂停、草稿、附件通知、持续错误反馈、迟到结果隔离及队列滚动，使用模拟传输 |
| 后端首轮选测 | `e4ab5fad`上`uv run pytest`选19个文件或node入口，展开51项：42通过、3失败、6装配错误，72.64秒。通过项包括迁移2项、Inbox8项、事件恢复6项、发布8项及已选v1接续；其结果继续适用 |
| 后端定向补测 | `28870ac2`仅修订测试替身和恢复断言，12项通过，41.89秒：原9项失败/错误场景转绿，另加显式revision继续、成员本人资料读取、真实Redis配置更新三个条件。与保留的42项不重叠，最终54项通过；没有全量或重复运行已通过场景 |

前端实际命令如下；两组不重叠，共114项，并非全量测试：

```bash
yarn typecheck:ai4ss
yarn test:run --threads=false --config src/components/ai4ss/vitest.config.ts src/components/ai4ss/research.test.ts src/components/ai4ss/useResearchSpace.test.tsx src/components/ai4ss/AI4SSApp.test.tsx src/components/ai4ss/auth-ownership.integration.test.tsx
yarn test:run --threads=false --config src/agent-conversation/vitest.config.ts src/agent-conversation/__tests__/event-resume.test.ts src/agent-conversation/__tests__/thread-status.test.ts src/agent-conversation/__tests__/chat-input.test.tsx src/agent-conversation/__tests__/upload-notification.test.tsx src/agent-conversation/__tests__/conversation-panel-scroll.test.tsx
```

后端选测范围为Inbox与事件恢复、发布器，owner-fence中四/五题恢复及六组旧版接续/停止确认，resume传输19/20题边界，正式pause/continue路由、历史归属拒绝，两条迁移，Research显式版本/非法版本/跨用户拒绝及批书resume消费者。完整首次命令保存在后端PR最终验证说明中。四题服务测试验证真实PG/Redis下的恢复准入和结果；19题只证明通用传输schema上限，不扩写成完整旧版十九题模型执行已通过。模型输出质量、完整SSE录制回放和F1/F2未纳入本轮自动化。

补测修订仅涉及测试装配与证明方式：共享身份fixture和RecordingCoordinator补齐真实Dispatcher，pause/continue替身准确接收`expected_revision`；四题恢复通过实际Runtime请求核对原thread/turn/revision和新run身份，并确认完成时active/stopped均已合法清空。产品代码没有为测试失败改变收尾规则。补测另选择共享fixture的默认只读认证消费者与显式Redis会话配置消费者，二者均通过。日志文件为`backend-selected.log`与`backend-retest.log`；没有将首次失败隐藏成一次全绿。

### 独立审查及真实续验后的增量验证

I05至I12在原PR接续修订，通过独立静态复核后由主控重新部署。真实UI先完成I任务创建保护、J计时、K暂停与空输入继续、K2普通定点重发；最终前端`e04b0ec7`保持同一页面跨完整后端重启，M输入与实际答复各出现一次，access确认带游标events连接200。G/H实际成果交付与跨任务读取、附件上传阻塞、F1预览缺口及首轮I12复验失败均保留在[问题记录](ai4ss-ui-issues.md#10月31日集成验收)。压缩后继续或定点重发遇到不可确定上下文时明确409，不等于已实现历史Checkpoint重建，合同见[压缩后的上下文边界](ai4ss-frontend-contract.md#压缩后的继续与定点重发)。

以下选测均由主控在真实UI之后首次执行，子智能体未运行测试。来源工作树与日志目录沿用上文，不将首批114/54项与本次重叠场景相加。

| 来源及范围 | 实际结果 |
| --- | --- |
| 前端`e04b0ec7`专项类型检查 | `yarn typecheck:ai4ss`通过，Yarn报告10.52秒 |
| 同来源草稿与事件恢复 | `chat-input.test.tsx`12项、`event-resume.test.ts`24项，共36通过，Vitest4.14秒；覆盖超4次断流、45秒无字节、15秒注释心跳及已知403错误body挂起 |
| 同来源创建保护 | `SpaceHome.test.tsx`4项通过，Vitest3.12秒；与上组不重叠，本次前端40项 |
| 后端`ee8011f4`初次增量 | 27项中23通过、4失败，Pytest57.65秒。三个v1冷恢复参数在回查旧轮时得到None；queued且有摘要的继续场景未抛预期409。作者与独立审阅分别确认：旧轮误用仅查最新轮的接口；DeltaChannel不支持fixture使用的`REMOVE_ALL_MESSAGES`，原输入实际上未被压缩移除。修订限定测试，补验受同类fixture影响的继续4项、冷恢复3项与重发5项，其余15项复用 |
| 后端`d7937cff`装配修订与补测 | 两份测试改用生产压缩同款`Overwrite`并断言真实Checkpoint前提，旧轮按主键查PG；独立静态复核通过，产品相对`ee8011f4`无diff。上述12项补测全部通过，Pytest39.74秒；与保留15项合计27个不同场景通过，不将两次执行写成单次27全绿 |

```bash
yarn typecheck:ai4ss
yarn test:run --threads=false --config src/agent-conversation/vitest.config.ts src/agent-conversation/__tests__/chat-input.test.tsx src/agent-conversation/__tests__/event-resume.test.ts
yarn test:run --threads=false --config src/components/ai4ss/vitest.config.ts src/components/ai4ss/SpaceHome.test.tsx
```

后端补测只运行三个受影响函数，展开12项：

```bash
uv run pytest -q \
tests/shared/sessions/integration/test_public_event_owner_fence.py::test_mailbox_continue_uses_durable_adoption_and_queued_checkpoint_window \
tests/shared/sessions/integration/test_public_event_owner_fence.py::test_v1_cold_session_ignores_historical_terminal_run_and_publishes_next_completion \
tests/shared/sessions/integration/test_agent_session_service.py::test_v2_resend_requires_real_prefix_and_rejects_compacted_target_without_side_effects
```

前端日志为`frontend-review-typecheck.log`、`frontend-review-conversation.log`和`frontend-review-launcher.log`；后端为`backend-review-selected.log`和`backend-review-retest.log`。后端初次选择Inbox三个计时/owner节点，owner-fence中的继续采用窗口、v1冷恢复与v1/v2 owner边界三个节点，service真实前缀重发节点；另选旧worker停止确认、多等待周期计时，以及Redis段存在/缺失下completed/waiting后的四个resend参数。全部使用隔离PostgreSQL/Redis与可控Runtime，不通过修改共享业务数据制造状态。

## 前端按接口与 mock 并行开发（2026-10-30）

本人要求提前盘点、设计接口，能够复用 DARPA 的部分直接复用；后端未就绪时，参考 DARPA 的真实数据结构和样例设计 mock，持续推进前端。FE4 的接口接线和交互开发与后端并行，真实联调按端点就绪逐项完成。

2026-10-31 本人补充停止与继续的行为要求：允许不发送任何新消息，直接继续原任务。D 与 FE4 接续时，将该要求纳入停止、继续的设计与验收。

本轮已只读比较开发机上的 DARPA 与 AI4SS 客户端，核对 E/D 已审设计，形成[前端接口复用与 mock 开发约定](ai4ss-frontend-contract.md)和[JSON 样例](ai4ss-api-examples.json)。通用会话请求、类型、解析器和控制器直接使用已迁入的 `src/agent-conversation/`；待补差异包括 Research 创建显式 v2、两处订阅对恢复中 503 的可取消退避、DATGS 的暂停状态及继续被拒绝时的提示。具体端点、响应、连续场景和固定源码依据统一维护在该约定中。

接续 FE4 时，使用符合实际 HTTP/SSE 协议的样例驱动原客户端、状态和组件，完成研究发起、会话创建、历史恢复、输入队列和停止继续的前端接线。后端 B → E → D 的实现依赖保留；B 提供 v2 创建与公开投影、E 提供历史和事件恢复、D 提供基础收发与运行控制，各自就绪后接真实服务验收。

该接口准备阶段最初只完成接口盘点与mock数据设计。10月31日FE4已完成应用接线并与E/D真实联调，UI结果和定向测试见上方集中验收记录；F1/F2仍后置。

## 10月30日上午状态快照

**现在（10月30日上午）：[前端5000](http://182.92.185.42:5000/ai4ss)固定组合a1ace36e，来源0b17d03e；本人暂时接受UI，要求前端架构清晰并遵循React技能。#1297新增25ee757f统一空间与会话身份源，作者回归及独立4/20项复核通过，10月30日只读核实已合入远端develop@bf661fd0；5000对应主检出仍为a1ace36e，尚未更新此身份修复。B#935最新来源3fe99280的独立增量复核已结束：前轮三项原场景通过，另复现完成已落库后接受取消、segment丢失时下一条消息被阻塞，默认可能持续至两小时标记过期，结论仍为暂不建议合入。独立选测111项及旧依赖4项通过，新增复现1项失败；尚未看到后续修复提交。迁移未改；共享库最终迁移链隔离验证和实际目标执行准备均已完成，尚未执行。旧会话公开操作的停止确认影响需纳入上线安排。E/D与FE4只读准备完成，E等待B进入develop、D等待B/E；FE4的UI#1297前置已满足，对应后端依赖仍待就绪。F1/F2后置。[后端5006](http://182.92.185.42:5006/docs)此前核实为develop@d4578879，未重启；页面及OpenAPI此前正常返回。本次身份问题核对刷新了前端远端及主检出，后端沿用此前develop@8f959444记录，未重新核实其远端或服务状态。**

B/E/D 的设计已全部通过，B开始实施，E/D保留原设计并等待运行依赖，依赖为 A → B → E → D、C → D。本人要求 AI4SS 暂不携带 Skill/子智能体、不影响其他应用，并明确公共 Prompt 应放 harness。G2 [PR #932](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/932) 据此修订为 `b09bb3833e0221894d72e47e2030334bfd60bf74`，已合入 `d4578879`。general/academic 的 Skill 和子智能体均为空，没有创建/派发工具；八类学术任务只保留任务要求。公共沟通、输出规则放在 `harness/prompts/shared/zh/` 并由两个助手显式引用，业务规则留在各自主提示。Chat 产品目录及全局 bootstrap 相对目标的净差异为零。manager此前只拉取已合入的develop并部署，没有执行远端PR合并。

G2 定向回归249项通过，其后针对当前实现补测46项、会话准备容器10项、同步最新目标后补测35项，各组有重叠，不相加。容器用例覆盖八类学术任务、自由对话及运行锁释放；模型入口使用替身，真实模型行为尚未验收。普通入口保留授权量化表查询；学术入口当前没有直接查询绑定量化表的工具，需以可读数据文件或结果完成分析。

旧后端临时集成 `9480c632` 包含旧 G2 多助手方案，已回收其工作树，分支和提交保留；本轮部署采用新的单助手范围。

F1 [PR #933](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/933) 来源为 `bff1f1d8775345dde0f2f8f2e8eb53bcab8f1ba7`，曾解决develop@5217ca6f的架构CHANGELOG冲突；5项预览路由及正常提交静态门禁通过。G2合入后再次 `UNDER_DEV / HAS_CONFLICT`，本轮按本人要求保持WIP并后置，保留原树，未修冲突或部署。B/E/D的实施前置均不含F1；F2工具文件引用、无OSS增强预览下载和文档转换仍依赖F1。

本阶段Dashboard中间区域继续只做静态样式，空间、项目及创建切换为UI验收重点。当前应用中的“开始研究”和“新建对话”固定禁用，没有已有任务时对话输入也不可用；完整业务联调尚未完成。旧演示预览的桌面/手机和文件交互验证保留在下方历史记录，当前5000不再连接6851演示数据。manager实际配置为 `gpt-6.1-sol / max`，本轮入口实施及审阅各用新独立 `gpt-6.1-terra / max` 对话，旧执行者保持停止。

2026-10-28：按本人决定，commit 仅静态检查，删除 pre-push，开发时显式按影响验证，CI 后置。[PR #925](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/925) 的测试治理与目录迁移已进入 `origin/develop@d229f33e`；本轮刷新远端引用并核对合入状态，未重复运行业务测试。证据与执行入口统一见[测试治理交付状态](test-governance.md#10-月-28-日交付状态)。

勾选表示该条动作已经完成。“决定”由本人确认；“开发”和“验收”分别记录实现与验证。已决定范围不代表产品已经实现。编号表达讨论顺序，实际复制保留 DARPA 原有依赖。

| 时机 | 要做什么 | 当前状态 |
| --- | --- | --- |
| 已暂定 | 本人确认前端先这样，5000保留当前UI | 5000为a1ace36e，源0b17d03e；0.5秒画布覆盖/收缩已部署；12个闲置树已回收 |
| 现在 | B双版本投影 → E历史与恢复 → D运行中输入、队列、停止继续 | 三份设计已通过；B3fe99280前轮三项通过，新增完成与取消竞争阻塞新消息，独立复核仍不建议合入；旧会话兼容及数据库执行待上线安排，E/D尚未开始运行实现 |
| 现在，与后端并行 | 按DARPA接口和mock样例开发FE4，对应后端就绪后逐项真实联调 | 接口盘点与数据样例已准备；应用接线、真实账号和完整业务流程尚未验收 |
| 后置 | F1/F2文件增强、专属任务界面、撰写、更多跨对话动作、完整Docker编排 | F1继续WIP；AI4SS当前不携带Skill或子智能体 |

## 合并后的依赖盘点与本轮派发（2026-10-29 16:09）

已再次fetch核对：后端 `origin/develop@d4578879`，前端 `origin/develop@568d7fa8`；A/C/G1/G2和四个前端原PR均在目标中。各任务的当前准入条件如下：

| 工作 | 当前前置与状态 | 本轮行动 |
| --- | --- | --- |
| B：双版本投影、工具摘要详情、上下文用量展示 | A/C均已合入，实施条件满足 | [新独立执行者](conversation://codex/01a186ad-5d2a-7680-acfc-7d0ee9f775cd)复用后端 `agent-conversation-protocol` 树与分支，普通merge最新develop后按已通过设计22f45760实施并提独立PR |
| E：历史、快照、断线恢复 | A已满足，等待B运行代码合入 | 原设计执行者已接续只读核对目标与B的新投影、停止事实及迁移差异；保留 `session-history-recovery` 树和已通过设计97a4bb9a，B进入develop后普通merge再实施 |
| D：输入队列、引导、停止与继续 | C/A已满足，等待B/E运行代码合入 | 保留 `agent-input-control` 树和已通过设计9afacc8d，按依赖接续 |
| 前端首页与空间工作区修订 | FE0/FE2/FE3/FE1及正式入口#1296均已合入 | [UI执行者](conversation://codex/01a186ae-6511-7d01-b392-a48ecdfeffcd)在#1297追加25ee757f身份状态修复，66项AI4SS、125项会话及类型检查通过，独立4项空间/组合及20项会话身份复核通过；10月30日核实已随#1297合入develop@bf661fd0，5000仍为来源0b17d03e的组合a1ace36e，待部署 |
| FE4：研究发起、会话接线与联合验收 | 客户端按已确认接口与mock立即开发；真实v2创建依赖B、会话级events依赖E、agents和messages依赖D | 接续实施时使用上方接口盘点及样例，在原共享客户端和组件中接线；对应后端就绪后逐项真实联调。FE2#1294已迁入DARPA控制与渲染，F1不列为基础研究流程前置 |
| F1/F2：文件引用、无OSS增强预览下载与转换 | F1仍WIP有冲突，F2依赖A/B/F1 | 按本人要求后置，本轮不修冲突或合入 |

两个新执行者均须核实实际 `gpt-6.1-terra / max`，各自独占任务文件，保留并适配其他开发者的改动；测试与依赖在任务树隔离。5000/5006供本人继续验收，执行者不得操作在线主检出、服务、共享数据库或迁移标记。独立PR、独立审阅、远端合并和部署分别记录，manager保留集成与验证职责。

本人继续验收5000后，输入区和连续画布先固定01eb14fc、组合部署5478f5ee；随后完整工作区按[最新包含关系](ai4ss-frontend-components.md#当前组件包含关系)固定4b4ca3bc、组合部署9f707f2c。空间资料已接现有授权知识库接口，导航、文档和Dashboard同时保留；真实账号资源仍待本人验收。manager核对实际OpenAPI与前端调用：当前5006缺少会话级events、agents、messages、cancel；前端refreshSession会读取agents，正常发送使用messages，因此完整基础会话也等待D，不能将其仅视作运行控制增强。

B已推送并交付[PR#935](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/935)，最新固定来源 `3fe99280bd2a7cbf34c4ac37e66e757255710112` 已包含普通merge目标8f959444的93806d77，消除迁移冲突并继续修复取消时序。作者已更新PR正文，manager核对远端来源与干净工作树；原审阅者独立增量复核已确认前轮三项原场景通过，但完成与取消竞争仍会阻塞新消息，暂不建议合入，未远端合并或部署，E/D的准入状态不变。公开协议、运行归属、用量与压缩三个阶段已实现。公开协议五项真实输出问题及两项URL细节已修复，f4ef73a2最终增量独立7项通过，此前14项投影和真实工具合成重放通过，各组不相加。全失败工具只返回总错误及空results，详情按现有持久事实提取。

运行归属采用执行及lifecycle清理退出后的stopped-v2确认，并核对原owner身份；旧值1保守拒绝。突发退出缺证据时，管理员先确认旧执行及脱离工具停止/隔离，再通过按thread/turn/revision/run定位的受限CLI恢复，声明写既有日志，不冒充自动验证。终态快路径跳过确认及压缩状态误报以0d875e9d修复，独立19项通过；等待输入的重发、恢复、取消和新消息八组以d02ac5cc修复，独立8组及删除/过期/冲突通过；工具完成后接压缩却无回答的组合以b995f0eb修复，独立14项及正向边界通过。作者各阶段16、42、58、16项相关回归分别通过，有重叠不相加。真实子进程崩溃后的CLI恢复及旧标记拒绝此前已独立通过，后续只验证受影响增量。

停止标记默认两小时过期后会阻塞正常重发/删除及等待恢复，PAUSED新消息和继续也有同源提前切换；作者真实过期红测6组、暂停四组确认。修复已固定8d89772c：新增nullable VARCHAR(36) stopped_run_id，真实执行及清理退出、原owner确认后按精确身份条件持久化，claim新run清空；线性迁移唯一head20261029_0002，不回填历史。隔离PG实际upgrade及alembic check无漂移，作者TTL/暂停14项、扩展身份/失败清理/CLI14项、迁移/终态CLI与单元40项、lifecycle14项通过，各组重叠不相加。原审阅者定向25项通过，但另在真实运行worker的_cleanup_run复现关停故障：Redis已确认停止后，PG首次写入及_attempt_orphan_recovery立即重试均短暂失败，随后退出；DB恢复且Redis标记过期后，两次正常重发仍返回dependency_unavailable。该实际问题已交作者修复，独立总复核尚未通过。复现的Redis重试锁竞争为基线已有行为，未列成本次新增回归。

关停修复505e6ff4已推送：实测Gunicorn默认宽限30秒、宿主管理器60秒，aclose开始后所有run共用10秒恢复预算，每run最多5次，按现有cancel_poll_seconds倍增并封顶2秒；超限记录原身份，沿用受限恢复。覆盖后台重试已运行、刚创建未首次调度的交接。作者44项PG/Redis与相关单元、1项双run预算、最后4项受影响复跑通过，各组不相加；独立复核正检查原红测、阻塞数据库写入和共同截止时间。

505e6ff4独立复核确认原红测转绿、后台交接、新owner隔离和耗尽日志身份正确，但预算仍有两个P2：首次停止事实PG写入及等待后台完成未受10秒约束，一个run阻塞会阻止另一个健康run重试；超时取消后的Redis锁释放同样可能超时。证据保留在fayu-dev-tsk:/tmp/ai4ss-review-505e6ff-c2pbosWs/tests/shared/sessions/integration/test_review_shutdown_budget.py，已交作者在WAITING增量后修复。

### 旧对话兼容范围（2026-10-30）

本人明确说明：AI4SS 没有需要保留的旧对话，若有则属于应清理的测试数据。AI4SS 本身不安排业务旧对话迁移；清理须定位到明确属于 AI4SS 的测试数据，本轮未执行删除。旧会话兼容风险涉及共用同一后端的其他客户端与应用，真实历史数据继续保留。停止确认位于公共 AgentSessionService/RunCoordinator，公共会话入口与写作入口均会调用；旧客户端即使不更新前端，升级其所连接的共享后端后仍可能受到影响。前述跨应用聚合不作为 AI4SS 旧对话数量。来源：[本人纠正与范围讨论](conversation://codex/01a18aa0-7d70-7ff1-8b0f-8307fb29ae02)。

旧会话升级是实际共享消费者：独立只读核实develop@d4578879的POST /agent-sessions/turns及write/api.py:411共用服务，正常完成保留非空active_run_id；旧值1标记在lifecycle清理前写入，TTL7200，故不自动作为新停止证明。等待兼容增量ffeae1d7已推送：受限CLI确认停止后只补同一run事实，正常等待保留状态/checkpoint，取消或放弃意图沿原流程处理；两种意图同时存在时保留放弃意图。作者相关隔离回归24项通过，独立增量复核中。

ffeae1d7独立复核另确认取消意图的问题：公开回合已cancelled，但真实LangGraph checkpoint仍有待决工具，随后新消息跳过清理，留下没有对应结果的工具调用，Segment存在/缺失均复现。修复2170326b已独立提交并推送：确认旧run停止、原身份且持有线程锁后复用discard_pending，在共有孤儿收尾及受限运维中先补取消工具结果并清除continuation，再终结公开回合；无取消及abandon的等待语义继续保留。作者相关57项、真实CLI子进程与PG checkpoint两项通过，CLI测试仅替换模型provider，提交钩子通过；已交原审阅者增量复核。

作者已完成真实旧版升级实验：用d4578879的Service+Coordinator生成两条completed及一条带PG LangGraph checkpoint的waiting会话，旧Redis标记为1；隔离库datgs_legacy_upgrade实际Alembic从20261019_0001升至20261029_0002，三条stopped_run_id均保持NULL。受限确认前三项操作均拒绝；逐条运行真实recover_agent_session_run.py，保留原状态并写同run停止事实后，重发到revision 2、删除、恢复并回答原checkpoint均成功。模型运行使用确定性替身，未验证真实模型质量；独立PG/Redis及脚本保留在fayu-dev-tsk:/tmp/datgs-legacy-upgrade.dx8CHZ/。共享库未读用户行、未写入。

共享库的未知迁移版本另行处理：manager扩展到DATGS及DARPA全部Git引用、全部路径查找20261026_0001，并补查两个项目及datgs-backend原路径的未提交/ignored Python源码，均无来源，已向本人询问来源。B作者将完整schema-only快照恢复至隔离PG16，与从空库升级至20261019_0001的参考库对照：除已知五处额外对象，还确认共享库public.user主键为(id, username)、未见独立id唯一索引，user_order及user_quota的create_time/update_time为timestamp(0)。没有读取用户行，不推断存在重复ID，不能称为与基线完全一致。完整三schema快照含1524条结构目录、0数据；事务内模拟版本协调并执行原B的upgrade callable后注入SQL失败，未知版本恢复、新列撤销、合成线程保留，结构导出一致。正向真实Alembic CLI及最终方案尚未验证，试验停在安全点以优先修产品；隔离现场为fayu-dev-tsk:/tmp/datgs-schema-verify.nz6C7cdI/及容器datgs-schema-verify-nz6c7cdi。共享库未写入，常规stamp到基线的结构等价前提不成立，试验不构成共享库协调授权。

本人随后答复不知道版本来源，要求对比并考虑手补。[独立数据库任务](conversation://codex/01a186cc-6e03-7272-a3d5-b57fb6cf3344)针对旧B@505e6ff4完成真实Alembic CLI正向、注入故障事务回滚、正式空库链及正式旧库升级，四个隔离库验证通过；合成记录与其他结构保持。临时版本图调用固定源码原upgrade，不补造正式未知revision。证据位于 `fayu-dev-tsk:/tmp/datgs-recovery-verify.Sbn0qhrV/README.md`；该结果对应旧编号，未对共享库执行DDL或版本变更。

最新目标develop@8f959444新增审验迁移20261029_0001。B以普通merge93806d77保留目标0001，context_usage与stopped_run_id依次重排0002、0003。独立只读系统目录确认：共享库已有审验0001的三个字段、注释及已验证约束，版本表仍是20261026_0001，B两字段尚不存在；目标spec记载审验迁移已单事务执行并回填，旧快照早于该变更。最终固定来源的隔离恢复已通过：新的一致纯结构快照上按20261026_0001→0002→0003调用B原迁移，保留额外结构、owner/ACL及合成记录，不重跑审验DDL或历史回填，不stamp；故障注入整笔回滚、两项前置条件负例、正式空库和旧基线升级、alembic check及3项相关集成测试均通过。证据为 `fayu-dev-tsk:/tmp/datgs-final-recovery.SzdIMLTG/README.md`。历史回填沿用目标执行文档证据，此阶段未读业务行。唯一真实目标的一次性入口已准备并经manager实读：固定既有配置、datgs_test/public及角色，同一事务先取得版本表NOWAIT独占锁，再校验原版本和结构并调用B原迁移；锁等待3秒、单语句30秒。隔离验证覆盖成功、版本表冲突及第二张目标表等锁超时后的整笔回滚，另有只读状态检查和断连处理。证据及唯一命令为 `fayu-dev-tsk:/tmp/datgs-live-prepare.1gg3kyUf/README.md`。真实共享库尚未执行DDL或版本变更，执行须另获明确授权并协调其他迁移。

2026-10-30 00:36另做短超时、只读一致快照聚合，以核实旧会话影响：全库13974轮，5191轮保留active_run_id；未删除线程的最新终态中4195轮保留身份，WAITING中40轮保留身份。这些数字包含多个既有应用，保留身份不表示当前仍运行，未连接Redis、未读取消息或用户明细，也不等于实际需恢复数量。B对缺可信停止确认的执行者切换操作保守拒绝，不能批量伪造历史停止事实；具体公开操作和安全上线范围由独立审阅进一步核对后裁定。暂不据此重启5006或运行恢复CLI。

2026-10-30接续：93806d77独立复核在真实等待输入阶段发现两个取消竞态：后台守卫先收尾时checkpoint仍留待决工具；worker先完成时已接受取消却又落回waiting。原复现保留在 `fayu-dev-tsk:/tmp/ai4ss-review-93806d77-3kdKAioR/tests/shared/sessions/integration/test_review_cancel_during_waiting_projection.py`。作者将原红测纳入仓库，覆盖WAITING Cell先于Turn、首次checkpoint清理失败后重试，并修复取消收尾前resume抢先接管旧checkpoint；固定101ad6e1相关集成49项、恢复抢跑与生命周期32项通过，组间不相加。原审阅者24项通过，另用真实部署运行流确认一处P1：工具中断已写入PG checkpoint、WAITING Cell尚未投影时，取消终结Turn后仍有待决工具且无取消ToolMessage；owner已退出并写停止事实。证据在 `fayu-dev-tsk:/tmp/ai4ss-review-101ad6e1-0XPObqWz/tests/shared/sessions/integration/test_review_cancel_before_waiting_cell_real_stream.py`。

作者已以2142b5dc提交修复：取消及孤儿收尾直接按checkpoint清理，不再依赖公开WAITING Cell；读取或清理失败时保留重试，恢复后才终结取消。审阅原测与仓库真实PG场景4项、协调器单测31项、WAITING/恢复集成53项通过，钩子通过，各组不相加。独立增量20项通过原红测及相关路径，但仍有四项阻塞：非终态孤儿在已有等待投影、无取消意图时终结后遗留待决checkpoint；显式关闭checkpointer的新线程取消由旧版成功变为持续RUNNING；终态后追加新消息绕过旧run停止确认，且新回合出现后旧停止事实无法持久化；恢复CLI仅WAITING+cancel才初始化checkpointer，与新增RUNNING清理调用不匹配。前三项在隔离PG/Redis完成真实路径或前后SHA对照，脚本问题为源码调用链核对；无checkpointer正常完成在两版都失败为已有独立问题。证据位于 `fayu-dev-tsk:/tmp/ai4ss-review-2142b5dc-mTfV4unB/`，作者已原样运行三份复现并继续修复。None也可能来自初始化失败，不能直接当作没有旧checkpoint；manager未接受该限制为可交付状态。迁移与配置对101ad净差异为零，共享库和服务未动。

固定0e5a3029已修复上述四项，正由原审阅者独立复核：将终结的非终态孤儿先清checkpoint，正常WAITING/abandon保留；终态后新消息等待旧owner静止，旧停止事实按原身份落库并允许新回合已出现；CLI和协调器复用清理判定。新线程免持久化事实来自真实create_turn，只限原协调器、原完整运行身份、原owner及实际未绑定saver的执行，换身份、认领失败、owner丢失或跨进程恢复失效。当前根Settings通过同一派生实现向正式create_app和CLI提供配置，涵盖model_copy；历史checkpoint库独立于session库，初始化失败时可独立清理，不全局重建主图saver。最终75项及另行51项会话、12项CLI、4项独立库CLI、67项配置/生命周期通过，组间重叠不相加，正常提交钩子通过。原孤儿红测转绿；无URL直接组装请求缺真实新建事实，原取消断言仍失败并保守拒绝；不取消的无saver正常执行失败为基线已有问题。旧追加原测先等返回才释放owner而超时，缩短等待的诊断返回dependency_unavailable，新正向回归验证释放前拒绝、后接受。未将这些旧断言失败报作通过。manager实读增量及Settings派生，确认迁移净差异为零；本次不重跑无关迁移和全量套件。

E设计执行者只读准备完成，接续负责E；B作者完成D只读准备，接续负责D；原FE2作者完成FE4准备，负责后续应用接线及E/D协议适配。D已明确新树级停止保留checkpoint、旧会话取消继续清理，需覆盖WAITING及投影交错；根锁、fence、发布事务与孤儿收尾接点已交给E作者。FE4的UI#1297前置已于10月30日核实进入develop，实际编码继续等待对应后端能力；创建任务显式v2，保留既有v1线程版本与数据。三个任务均保留依赖准入，不提前写运行实现。

10月30日上午核对，0e5a3029独立复核已结束，暂不建议合入：关闭持久化且无专用URL时，明确配置的POSTGRES_*历史checkpoint地址被丢弃，真实待决清理失败；旧run已取消并确认停止后，segment丢失使取消标记遗留，新消息可能被阻塞至默认两小时TTL；独立库清理测试在受支持的langgraph 1.2.14/checkpoint 4.2.0组合中使用旧图读新checkpoint格式失败，换用项目状态读取器后通过。前两项有隔离PG/Redis定向复现；作者环境相关46项通过，原孤儿红测已转绿，WAITING/abandon、新线程无URL取消、身份失效及停止事实边界选测通过，各组不相加。本轮CLI仅静态调用链审阅，未执行。证据保留于 `fayu-dev-tsk:/tmp/ai4ss-review-0e5a3029-X6S2CSYF`。manager已将三项原样交回原作者，后者已在原工作树开始读取证据与复现；只修受影响增量，不动共享数据库或服务。当前完整联调仍以B合入后约2—3天为粗估，E/D和FE4尚未进入产品实现，不能按设计完成状态推算成即将接通。

随后作者推送3fe99280处理上述三项：根Settings按显式字段保留POSTGRES_*历史地址，默认字段不冒充已配置地址；旧运行保留取消标记时，仅在完整运行身份对应取消终态、持久停止事实存在且owner已退出后允许接续；独立历史库测试改用项目状态读取器。作者报告当前依赖定向165项（含原两条复现）及旧langgraph 1.2.14/checkpoint 4.2.0组合4项通过，各组不相加，Ruff F和正常提交钩子通过但有测试可读性警告。manager实读两处产品改动、确认仅六文件增量且迁移未变，远端来源与干净树已核对，并交原独立审阅者按0e5a3029..3fe99280复核。尚未将作者测试结果视为独立验收通过，未合并、未部署、未执行共享库变更。

10月30日09:33，原独立审阅者完成3fe99280增量复核，仍不建议合入：前轮三项原场景通过，作者依赖环境选测111项、旧langgraph 1.2.14/checkpoint 4.2.0组合4项通过；另有一项真实完成与取消竞争复现失败。旧run已向PG提交COMPLETED，实时终态发布前接受公开取消，随后Redis segment丢失；owner退出、同一run停止事实已持久化，下一条消息仍因遗留取消标记返回dependency_unavailable，默认可能阻塞至两小时TTL过期。源码wait_for_previous_run仅对CANCELLED放行，遗漏了已完成且确认静止的同run；应按原身份收敛完成态并保留活跃与身份不匹配时的拒绝。复现使用真实会话服务、隔离PG/Redis，运行流与提交后屏障为替身，未调用恢复CLI。证据为 `fayu-dev-tsk:/tmp/ai4ss-review-3fe99280-HmgTg1bb/tests/shared/sessions/integration/test_review_completed_race_3fe99280.py`。本次盘点另核对固定源码、复现文件和远端分支，来源仍为3fe99280，尚未看到后续修复提交；前端开始研究仍为canStart=false，在线OpenAPI仍缺FE4所需会话级events、agents和messages。共享库、服务及其他对话均未改动。

本人另要求前端架构清晰、遵循React技能。工具Presenter基类、注册表和View已按DARPA迁入，React组件采用组合；manager已启动固定来源的独立架构审阅，具体规则与已知v1协议渲染缺口见[前端架构约束](ai4ss-frontend-components.md#前端架构约束2026-10-30)。UI暂时固定，接线与协议修复按职责归属推进。

接续排期为管理粗估：从B合入、隔离环境可用且开始连续实施算起，E完整实现/验证/独立复核约8–18小时，首个可审阅里程碑约2–4小时；D完整约16–32小时，首个消息事务里程碑约4–8小时。FE4按Terra/max连续执行估计9–22小时，包含接线1–3、协议与v1适配4–9、定向验证2–4及真实联调2–6小时，部分工作可随后端交付接续，最早2–4小时给出可审阅但未真实联调的成果。当前按B合入后约2–3天安排首轮完整对话联调；此前约1个工作日的估计撤回。以上不是完成承诺，不含等待授权/合并和新增缺陷返工，将按首个实现里程碑实际耗时更新。E先前54–82小时及FE4传统人日估计不直接用作智能体墙钟排期。

## 数据库版本管理修复（2026-10-30）

本人在[数据库修复对话](conversation://codex/01a18aa1-0605-7e70-acb0-a38898bcd961)要求恢复正式版本管理并开始修改。实施期间重新只读核对发现，共享库登记已由外部变为 `20261029_0001`，本次任务未写入该登记；12:09 再查 `datgs_test.public.alembic_version` 仍为29。用户ID重复分组为0，未发现外键依赖历史用户复合主键。此前关于登记为26的记录保留为历史，当前版本以后续实时核对为准。

任务已交付[后端PR #939](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/939)，来源 `34dba4f00f2850a71051cf7ebf379d80277a6f0f`，目标 `develop@248f40af624e0f2f47946c6af0dd84795a5d0ca4`。工作树为 `fayu-dev-tsk:/home/tsk/projects/datgs/worktrees/datgs-backend/database-schema-reconcile`，分支 `user/tangshaokun/database-schema-reconcile`。新增正式迁移 `20261030_0001` 承接29，纳管已有wiki、目录归属、报告快照和导出元数据，恢复用户主键、约束名与时间精度；保留历史内容，不重跑审验回填。模型与迁移同步，预检按真实迁移图及配置schema判断升级资格，取消按日期跳过迁移的行为。

60项定向测试通过，包含15项真实PG修复/回滚/降级/跨schema、3项既有迁移、16项版本预检、6项部署流程、9项相关API和11项产物路径/报告发布回归。干净29参考库和共享库完整结构副本均已真实升级至30，`alembic check` 无漂移；独立审阅与正常提交门禁通过。完整纯结构快照、隔离验证现场保存在开发机 `/tmp/datgs-schema-reconcile.nVuJbfb6/`，不含业务数据。

本人先答复保留PR、暂不执行，随后确认已自行合并并明确要求支持迁移。刷新远端确认 #939 已合入 `develop@9aa56f1a2e6cb8ebb588ebe412cead5604741919`，其文件树与已验证来源一致。14:10只读检查发现共享库已经是 `20261030_0001`，主键、约束名、四列时间精度已对齐且废弃函数已不存在，完成时间早于本轮读取；本任务不认领此前的实际DDL执行。14:11从合并后的代码真实运行 `alembic upgrade head`，没有待执行迁移；`current --check-heads` 与 `alembic check` 通过，相关八表记录数前后一致。原生dotenv配置加载下的部署预检返回0，数据库与代码均为30；5006的OpenAPI返回200，本轮未重启服务。执行与核对入口见开发机同目录 `run-live-migration.py` 与 `LIVE_RESULT.md`。完成后核对无进程或容器使用，正常回收数据库修复工作树；源码已保存在远端develop，分支和隔离证据保留，需要复用脚本时先恢复对应源码路径及环境。B的并行0002/0003后续合入仍需收敛唯一head。

## PR 用途、命名与合入顺序（2026-10-29）

本轮已刷新两个仓库的远端develop。后端C/G1/A/G2和前端四个原PR均已合入，#933保持WIP；正式页面入口#1296随后已由外部合入前端develop@015d760b，manager未执行该远端合并。

命名依据为开发机仓库的 `.agents/skills/fayu-team/generate-pr/SKILL.md`：中文标题以 `【Feat】`、`【Opt】`、`【BugFix】`、`【Refactor】` 或 `【Chore】` 开头。首次盘点建议修正 #931、#933、#1294；#933 当前保留 WIP 标记，其中文标题使用 `【Feat】`。#932 已按最终单助手范围重写标题与说明；前端 #1294 的命名建议仍保留。

| 仓库 / PR | 规范标题（需改处为建议） | 做什么 | 合入位置与前置 |
| --- | --- | --- | --- |
| 后端 [#931](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/931) · A | 【BugFix】修复工具身份解析与公开投影恢复 | 区分不同 Agent 实际授权的工具，修复历史展示回填及恢复时的身份解析和并发保护 | 已合入 develop@5217ca6f，B 的前置已解除 |
| 后端 [#932](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/932) · G2 | 【Refactor】调整 AI4SS 单助手与公共 Prompt 装配 | 通用 Prompt 归入 harness，业务规则留在 AI4SS；清空两类主助手的 Skill/子智能体，Chat 产品代码净差异为零 | b09bb383 已合入，云效 MERGED，合并提交 d4578879 |
| 后端 [#933](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/933) · F1 | WIP:【Feat】支持工作区本地文件预览、下载与文档转换 | 无 OSS 时读取和交付文件，打包含图 Markdown，导出 Word/PDF 及生成 Office 预览 | bff1f1d8 保持WIP且有冲突；按本人要求后置，未部署 |
| 后端 [#935](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/935) · B | 双版本公开展示、工具详情与运行归属 | v1/v2投影、上下文用量与压缩、工具公开引用详情、运行归属及孤儿处理 | 已推3fe99280并包含目标8f959444；前轮三项原场景通过，独立新增完成与取消竞争复现失败，暂不建议合入；未合并部署，E的实施前置 |
| 前端 [#1291](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1291) · FE0 | 【Feat】建立 AI4SS 前端客户基础与独立构建 | 客户配置、主题、依赖及构建入口，保持 TS4.4.4 | 已合入，合并提交06eb4f69 |
| 前端 [#1294](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1294) · FE2 | 【Feat】迁入通用 Agent 会话与自然页面滚动 | 复用 DARPA 会话面板、流式消息、历史导航、身份隔离和文件 Reader | 已合入，合并提交2fc54ff7 |
| 前端 [#1292](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1292) · FE3 | 【Feat】建立 AI4SS 项目文件工作区 | 文件目录、标签切换、预览下载及对话链接定位 | 已合入，合并提交bde407ce |
| 前端 [#1293](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1293) · FE1 | 【Feat】建立 AI4SS 研究空间与项目页面 | 白色首页、空间与项目创建切换，把会话和文件区组合为应用 | 已合入，合并提交568d7fa8 |
| 前端 [#1296](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1296) · 入口 | 【Feat】接入 AI4SS 正式页面入口 | 将正式/ai4ss占位页接到AI4SSApp，保留Toaster | 来源5984ef20，已由外部合入develop@015d760b；已部署 |
| 前端 [#1297](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1297) · UI修订 | 首页、空间工作区与项目文件栏验收修订 | 对齐UI稿，修正输入区和连续画布、空间/项目切换与完整工作区及文档展开，统一空间和会话身份 | 最新25ee757f身份修复已通过作者和独立定向验证，10月30日核实随#1297合入develop@bf661fd0；5000仍为旧来源0b17d03e的组合a1ace36e，待部署 |

后端后续主链为 B → E → D，B已接续实施，E/D仍只有通过审阅的设计。F1文件增强按本人要求后置，F2的工具文件引用与交付事实持久化仍依赖A/B/F1。

前端已按 #1291 → #1294 → #1292 → #1293进入develop；正式 `/ai4ss` 接入 `AI4SSApp` 的独立交付为#1296。两个仓库可分别推进，真实会话验收随B/E/D运行能力完成。

## 当前UI部署（2026-10-29）

- [5000](http://182.92.185.42:5000/ai4ss)当前组合 `a1ace36e5c60a8603dfe821bbae3a194bbfbba56`，UI来源 `0b17d03efab8c39319a7b4795864a0ac04319a87`、目标develop `13fed6bf268e05bdb302c36f597818d924afa63d`，含目标已合入的审验前端#1298。主检出detached且保留他人`.env.local`修改。
- 组合树专项类型检查10.28秒及正式 `NEXT_PUBLIC_SERVER_URL=/api yarn build:customer ai4ss`构建99.73秒均通过。产物`.next-customers/ai4ss-ui-a1ace36e`，BUILD_ID为`RR4DYLp7Dg-yfKs_Kt8CH`；统一dev.sh在23:49重启，前端PID3252525、管理进程3252475，日志`.dev/ai4ss-frontend-5000-ui-a1ace36e.log`。页面、18个静态资源、API代理均200，后端原PID未变；53dd7932及旧产物保留可回退。
- 该版含空间/项目各3份内存示例文档及融合右栏。作者最新63项AI4SS与类型检查通过；先前25项项目文件区和9项真实Reader通过，各组不相加。独立功能复核已覆盖示例与真实文件共存及空间/项目状态隔离，最终收尾问题单独保留。
- 白色空间导航与文档保持原位，实心灰色前景画布向左扩张遮挡、上边下移至54px留AI4SS入口，右/下外边距及小圆角保留；反向收缩露出空间。几何动画500ms、内容交接320ms、完成兜底600ms。本人查看后确认“前端暂时先这样”，后续重点接通后端，停止新增视觉调整。

## 前次UI部署（2026-10-29 19:34）

本人在独立审阅进行中明确要求“先更新5000”。manager检查同项目活跃任务、前端连接、测试/构建进程、锁与主检出后，仅用统一入口重启前端；B实施和两项审阅使用隔离环境，后端5006未重启。

- 最新UI来源 `de287aae46a36103c2e22e1e79a815d1a99be96f`，已推送#1297；在4b4ca3bc完整空间层和b3006a4a实际知识文档下载响应修复上，修复折叠项目/资料分支后的回焦。正式入口develop@015d760b已普通merge在来源中。manager组合提交 `4cbc98942ca710cbc85eb93264144f3ce58b85b5`，主检出切至该detached提交，他人 `.env.local` 修改保留。
- 独立审阅确认旧版把HTTP200的业务JSON当成文件；实际接口返回data.url或code500错误。本次先解析业务结果，再从原件URL读取，无跨域凭证或Authorization透传；失败显示后端消息。复用隔离组合树 `worktrees/datgs-frontend/ai4ss-ui-acceptance`，专项TS（9.40秒）和正式 `NEXT_PUBLIC_SERVER_URL=/api yarn build:customer ai4ss`通过；既有policy-simulation的Arco图标导出警告保留。作者最新AI4SS59项及模拟实际JSON成功/失败的浏览器验证通过；此前对话125项、真实项目文件读取集成8项分别通过，各组不相加。真实账号对象存储CORS仍待验收。
- 焦点修复仅产品一文件及对应测试；作者20项组合测试、专项TS及隔离Chromium复现通过。manager固定组合专项TS（9.43秒）、正式ai4ss构建（109.60秒）通过；独立审阅重放折叠项目返回、折叠资料关闭、可见原入口回焦及低高度滚动边界，未发现剩余焦点问题，异步回焦尊重用户后来选中的其他控件。
- 正式产物复制到主检出 `.next-customers/ai4ss-ui-4cbc9894`；环境为 `NODE_ENV=production`、`NEXT_PUBLIC_CUSTOM=ai4ss`，统一 `scripts/dev.sh restart frontend --frontend-port 5000 --backend-port 5006` 启动。前端PID2529804，日志 `.dev/ai4ss-frontend-5000-ui-4cbc9894.log`。前版181c047a、9f707f2c、5478f5ee及对应产物保留，可回退。
- 公网与开发机 `/ai4ss`、前端 `/api/openapi.json`及后端 `/docs`均200。响应buildId `7UK1VpbCk9fUpnGu4HYwk` 与固定产物一致，18个JS/CSS资源均200；后端5006进程未变化。
- manager检查了导航/空间文档/Dashboard并列截图、项目文档手机图及两版连续动画，要求将过早淡出、仅60px位移改为可见工作面整体上移；新版主要阶段保持不透明，桌面移动约854px，采样scrollY保持0。作者还覆盖已有/新建项目、反向展开、长页和减少动态效果。截图和采样由隔离fixture生成，文档及对话为测试数据；授权知识库代码已接线，真实账号数据与正式研究发起仍待业务验收。
- [独立UI审阅](conversation://codex/01a186d5-a4d1-78e3-bacf-0c8d695feb37)对完整空间层、下载解析与焦点三轮增量已收尾，报告的P1及两项P3均已修复；b300下载成功/失败模拟复核2项通过，4b跨空间与异步相关22项通过，320/390宽两类文档无页面横溢。真实对象存储访问与完整业务仍待本人账号验收。审阅自建快照/进程/51987和51988已清理；作者原件保存在开发机 `/tmp/ai4ss-ui-polish.Hr1YKp/`，manager副本在本对话visualizations目录，未进入Git。

## 首次部署与工作树回收（2026-10-29 15:24）

- 开发机：`fayu-dev-tsk`，公网 `182.92.185.42`。后端主检出 `datgs-backend` 为 `develop@d457887994809c4fa156f296d82622a5fe1aaaee`；`uv sync --frozen`通过，使用统一入口 `./scripts/dev.sh start backend --backend-port 5006` 启动API、Celery和既有workers。
- 前端主检出 `datgs-frontend` 部署固定提交 `5984ef20c6d024557a5f3e68b73cc46fd49ce44c`，即 `origin/develop@568d7fa86b24fed70e84e83ddc9a84ea2286ddd4` 加#1296的一文件入口修复，当前detached HEAD。原有他人 `.env.local` 修改保留。
- `yarn install --frozen-lockfile`、TS4.4.4专项 `yarn typecheck:ai4ss`（10.13秒）、`NEXT_PUBLIC_SERVER_URL=/api yarn build:customer ai4ss`（210.03秒）通过，产物为 `.next-customers/ai4ss`。构建仍提示既有policy-simulation页面的三个Arco图标导出警告，本轮没有修改该模块。
- 前端以正式 `NEXT_PUBLIC_CUSTOM=ai4ss`、`DATGS_DIST_DIR=.next-customers/ai4ss` 环境通过统一 `scripts/dev.sh start frontend --frontend-port 5000 --backend-port 5006` 启动。API走 `/api` 代理到5006；日志 `.dev/ai4ss-frontend-5000.log`，生命周期由统一入口的PID与锁管理。
- 本机及开发机访问前端 `/ai4ss`、后端 `/openapi.json`均HTTP200；前端 `/api/openapi.json` 代理及后端 `/docs` HTTP200。真实浏览器先渲染AI4SS空间页面，再按未登录状态进入AI4SS登录页；截图调用超时，未留存本轮截图，未登录或创建业务数据。
- [独立实施](conversation://codex/01a1867c-b424-7e83-9e42-6d83a63b059c)与[独立源码审阅](conversation://codex/01a18684-00d9-7ea1-acdc-cc10f10104f6)均已结束，实际Terra/max。入口范围审阅无阻断；现有“开始研究”“新建对话”禁用，完整会话链仍待实现与联调。
- 数据库遗留状态：`datgs_test.public.alembic_version` 为源码未知的 `20261026_0001`，当前develop源码head为 `20261019_0001`；完整fetch后全部远端引用仍无该迁移。只读schema对照还发现共享库额外的research_project_wiki、agent_session_folder.assistant_id及相关索引、review_report_version.report_snapshot、write_task.export_metadata，不能直接stamp或删除。B作者已获知并使用隔离PG验证新迁移；共享库迁移来源或安全部署办法仍待解决，构成后续后端更新的阻塞。本轮未修改共享库标记、表结构或执行业务库迁移。

已定向停止6841、6842预览及6851演示数据服务，并停止已无人使用的旧FE1 Vitest进程。清理前分别核对工作树提交、未跟踪和忽略内容、进程与挂载占用；回收11个树，保留原Git分支与提交：

- 后端已交付树：`ai4ss-prompt-skills`、`application-runtime-assembly`、`general-research-skills`、`tool-entry-identity`。
- 前端已交付树：`agent-conversation`、`ai4ss-foundation`、`ai4ss-project-workspace`、`ai4ss-pages`。
- 旧组合树：后端 `ai4ss-integration`、前端 `ai4ss-integration` 和 `ai4ss-ts44-validation`。

需保留的忽略文件、预览脚本/日志和G1只读测试缓存清理残留已移入 `/home/tsk/projects/datgs/.dev/worktree-archive/cleanup-20261029-NVl4J5`。后端B/E/D设计树、F1 WIP、其他未交付或含未知数据的树保持原样；前端 `agent-conversation-page-flow` 有独立未交付成果与运行占用，保留。#1296合入后，19:41另核实 `ai4ss-ui-entry@5984ef20` 已进入develop、没有未提交或忽略内容、进程cwd或容器挂载，正常git worktree remove回收162MB；原分支与提交保留，可恢复。本任务共回收12个树，当前UI作者及验收树仍需使用而保留。

## 上一manager交接快照（2026-10-29 15:08，历史）

[新 manager](conversation://codex/01a18671-f472-7523-a1b1-2778a70642cd) 通知接管闲置工作树清理、关闭 AI4SS 6841/6842 演示预览，并拉取前后端 develop 部署到 5000/5006，准备前端 UI 验收。本对话只完成 Wiki 保存，停止派发和全部产品写入、集成、构建及服务操作；G2 执行者已完成停编，没有再唤醒其他执行者，也不跨对话回信。

下面为只读快照，开发机路径统一相对 `fayu-dev-tsk:/home/tsk/projects/datgs/`：

| 工作树 / 现场 | 版本与占用 | 未交付或保留内容 |
| --- | --- | --- |
| `worktrees/datgs-backend/ai4ss-prompt-skills` | b09bb383，跟踪文件干净，G2 执行者已结束 | #932 已合入 d4578879，无未提交产品代码；真实模型表现未验证 |
| `worktrees/datgs-backend/workspace-file-delivery` | bff1f1d8，跟踪文件干净 | #933 WIP 且 HAS_CONFLICT；新增冲突尚未处理，F1/F2 和完整业务验收仍按既有边界 |
| `worktrees/datgs-backend/ai4ss-integration` | 9480c632，跟踪文件干净 | 仍含旧 G2 多助手方案，未同步新单助手实现，不作为当前部署来源 |
| `worktrees/datgs-frontend/ai4ss-integration` | 6fe5d943f8489659878f0bffbbe163e2a50ddc93，跟踪文件干净 | 6841、6851 进程的 cwd；保留演示构建和数据服务，等待新 manager 关闭并核查回收 |
| `worktrees/datgs-frontend/ai4ss-ts44-validation` | 6842 进程的 cwd | 本轮只确认占用，未另查 Git 现场，交新 manager 核对 |

15:06—15:08 开发机监听：6841 PID `132067`、6842 PID `1146801`、演示数据6851 PID `3548204`，进程名均为 MainThread；本次 ss 未见开发机5000/5006监听。当前本机仍有 SSH 回环转发：6841 PID `3233969`、6842 PID `3429320`。本轮没有停止这些进程，也未重启共享服务或 MCP daemon。

LifeKernel 记录树为 `/home/Shaokun.Tang/Projects/LifeKernel/worktrees/lifekernel/ai4ss-fullstack-manager`；仅保存本页、架构约定及生成索引，提交并合入本地 main 后停止。main 中其他主题的三份未提交修改保持原样。开发机临时 `/tmp/ai4ss-pr-update.N9qvFl/body-933.md` 仅为已写入 PR 的正文副本，尚未清理。

13:41 同次盘点另有 4 个其他或历史 PR：#930、#906、#825、#739，当时全仓未合并共11个。随后 #930 专报 V2 已合入。剩余 #906 南网模型流与子智能体超时（目标 `nanwang/develop-pgsql`）、#825 旧 AI4SS Wiki、#739 旧 AI4SS 前序成果与跳步骤仍不混入本轮合入链；本次未改名或排序。

## 10 月 28 日：先确定范围与前端约定

### 独立全栈 manager 接手（2026-10-28 晚间）

当前主控为[新 AI4SS manager](conversation://codex/01a182ca-8654-78b1-962f-33b630e1a27b)，本次运行记录已核实 `gpt-6.1-sol / max`。上一位 [manager](conversation://codex/01a1825d-1282-7e11-8b5e-873b3d974211) 已最终确认停止编辑、派发、集成和 MCP 修复，保存交接提交 `bb8aae9c`；遗留的本地 main 合并由新 manager 接续。产品开发位置和既有工作树不变。

本人在新对话明确决定“旧的就不再用了，工作完成后就换掉，换成新的”。FE0—FE3 只完成当前已开始的阶段并提交、明确停止编辑；后续修订和审阅换成新独立对话，接手前核对旧任务停止、工作树状态和准确提交。已完成阶段工作的 A/G1/F1 不再唤醒旧执行者。新对话统一建在 LifeKernel、显式指定 `gpt-6.1-terra / max`，通过 SSH 在 `fayu-dev-tsk` 实施；不使用 collaboration 子智能体替代。

2026-10-28 22:10 前后，A/G1/F1 来源分别核实为 `b115cd80`、`2302e735`、`71d57ace`，接手时均干净。[G1 独立复审](conversation://codex/01a182d3-68c6-7f00-9a15-e37bba909c9b) 已通过，独立注册/引用验证 3 项通过；[新 G 执行者](conversation://codex/01a182e2-0446-7582-8755-292e42c0dd40) 已推送 `2302e735` 并更新原 PR #928，随后修订 G2 设计。

[A 独立复审](conversation://codex/01a182d2-fbd9-7632-81d2-71d811ca61e8) 以真实学术审验工具和内存 checkpoint 复现：实际中断被历史投影为 failed，追加后缀后影响恢复。[新 A 执行者](conversation://codex/01a182e9-bf8d-7e72-a7b4-81204caba3ce) 首次修复提交 `b670c518a3bd4bd630380bac4cecafad22729b7f`；真实 checkpoint/回填集成32项、并发9项、相关单元和中断生命周期42项通过，临时容器/数据卷/网络已清理。增量复审仍发现已回答后失败/取消的旧中断误回填及 LangGraph 声明最低版本缺少所用私有接口，已交同一新执行者继续修复。身份为实际 Terra/max。[F1 代码审阅](conversation://codex/01a182d3-c789-7141-8abb-57a89c012912) 独立复现路径替换泄露、Write 隐藏图片导出、旧下载响应变化和 Range/If-Range 失效，并指出跨域响应头、HTML 资源和无 OSS 发布结果问题；[新 F1 执行者](conversation://codex/01a182f0-9f94-7900-8c73-676e1a91f0f3) 在原树修复。前端路径映射由新 FE2 负责，F2 的运行时文件引用仍等待 A/B/F1。

前端 [FE1/FE3 新独立审阅](conversation://codex/01a182e2-8b6d-7bb1-8f7c-395a20820f15) 对固定 `fba44490` 和 `82c70ba6` 完成审阅，五项 React/jsdom 模拟复现涉及账号切换数据隔离、旧目录快照误判、异步链接夺回预览、重开弹层重复创建和新草稿被清空；[新修复者](conversation://codex/01a18307-e439-7771-91e3-f72fdf0853c4) 在两个原来源树分别修复。[新 FE2 接续](conversation://codex/01a182e4-0e4b-78b0-8b69-aeccba647180) 已提交 `1e1ff8c03ebf991a24af7c9a2a55159bfe25ff7a`、工作树干净并停编，修订自然整页滚动、401、路径与 React18 适配；24项模块测试及 TS5.7.3 通过。getWorkspaceTree 第三参数 force 绕过缓存但不取消旧请求，调用方仍须校验请求归属。交[新 FE2 整体独立审阅](conversation://codex/01a18338-3a56-7440-aa09-fa8c2d78587d)；作者浏览器检查使用过仍在变更的 FE1/FE3，固定组合正式构建及真实后端联调待完成。

FE0 最终 `c6e779163357be2d035c4673fa14facaaa1b69dc` 已通过[新独立审阅](conversation://codex/01a18310-1557-7311-9833-c70f5b02ca78)，推送并创建 [PR #1291](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1291)，目标 `develop@77aec745`，来源2提交/20文件、无冲突，工作树干净；10月29日本人明确答复“先保持待审”，不合并、不重复请求本次合并。本阶段保留独立可构建的占位入口和 Toaster，只交配置、依赖、主题和构建适配；AI4SSApp 已在临时组合树接线，待 FE2 → FE3 → FE1 进入 develop 后再落正式来源，避免前端来源之间形成合入循环。临时样式数据服务只监听开发机回环6851，不访问业务数据库、模型或外部 API；空间、项目、对话和文档均明确标注演示。预览前端只监听开发机回环6841，经 DT-Home 再转发到本人 Windows 回环6841；SSH 转发及两端 HTTP200 已验证，正式组合构建 `92dd79fa9e4e4c3151a1bde2df6d7994501ebdab` 已启动。

manager 用隔离 Chromium 检查了正式 Next 产物的1440×900空间/项目页，页面无异常，API 请求均到演示服务；检查期间阻止了既有阿里图标公共脚本请求，没有读取真实浏览器登录态。390×844无横向溢出，但旧 FE2 内部滚动布局压缩消息区；目录按钮触发的悬停文件栏还会挡住目录节点真实点击。已将截图和元素遮挡证据交新 FE1/FE3、FE2，修后再验收文件预览、自然滚动与窄屏，不把首版可访问等同于业务验收。

10月29日新候选 `cedd3d829a5f46a0c91ac7bc1a2b822a29a971e3` 组合 FE0 `c6e77916`、FE2 `1e1ff8c0`、FE3 `35a65f08`、FE1 `42b479b2`，专项 TS5.7.3 和正式 `NEXT_PUBLIC_SERVER_URL=/api yarn build:customer ai4ss` 通过。候选回环6842的独立 Chrome 检查通过桌面/手机目录自然点击、真实 raw_path 文件定位、Markdown 相对链接和 assistant 路径链接，无页面错误和本地HTTP错误。390宽未开文件时消息区恢复自然整页滚动；打开文件后预览121px、主区195px，需响应式重排，已交修复者只读分析、待固定来源复审结束后串行修。候选未替换6841。现有预览从保留产物 `.cache/ai4ss-preview/build-92dd79fa` 运行，避免新构建覆盖在线产物；演示服务数据和共享服务未重启。

2026-10-28 本人先决定 G1 保持待审；10月29日明确告知“G1我合入了”。已 fetch 核实 [PR #928](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/928) 合并提交为 `e2dc996c2913b94f9058d2868edd024a9414685c`，来源 `2302e735` 已进入 develop。本地后端临时集成普通 merge 同步后为 `d3511ba5ab920adcf645bffbad360b1e6e92689e`、干净；未启动共享服务。G2 的 G1 前置已解除。

A 最终复核通过后，manager 按既有临时集成授权普通 merge `6ea6549e`，后端集成为 `b95778001ecc0bacc8b6c8fe0134536ded58bcf3`、干净；与已复核来源源码完全一致，沿用该轮受影响消费者验证，未重复测试或启停共享服务。远端 [PR #931](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/931) 来源与该固定提交一致，目标为 `e2dc996c`；本人本次合入决定待回应，临时集成不替代依赖进入 develop。

随后临时组合 G2 `096d09e1`，后端集成为 `19bb34fb`。按项目测试技能事前展示真实用例后，执行两类 AI4SS 能力选择、Skill收窄、动态角色、长结果归档及既有 Chat 中英文回归，实际31项通过、2项失败：两项新子图测试手工构造的配置缺 `tool_entries_by_thread`，正式编排入口已提供该字段。作者只适配这两项测试配置，修后仅复跑失败用例；模型/会话仓储使用替身，不记作真实模型质量或完整业务验收。

G2 测试适配最终 `0d6a609715304b3807b032ba17b1d0e8b50d4224` 仅一文件两行配置；manager核对差异并普通merge到 `5750f7ca`，两项失败用例复跑实际2项通过，用时2.78秒，连同此前有效31项构成33个通过场景。G2独立复审对原实现096d通过30项，另行检查了实际系统消息装配，真实模型自主读取归档及交接质量待后续验证。已安排作者交付面向develop的独立PR，不自动合并。

旧 G2 多助手方案曾完成真实模型验证入口的只读盘点：仓库没有现成 AI4SS 双任务 Eval CLI，可复用项目/任务创建、附件解析、会话启动、事件流和执行树 API。当时规划用合成收入文档检查100万元到120万元的文件归因与20%增长，并检查超过500字的调研归档读取和角色交接；这些真实模型旅程尚未执行，也没有新增评测框架。当前单助手方案的真实任务与引用表现后续按新范围验收。

F1 Linux候选 `87d650be6f32e6fd0d19bfff2c2050a0b15ba5e2` 已普通merge到后端临时集成 `6156160f3bd6773faef00ca741efe37f85529799`；两份CHANGELOG冲突按日期保留A/G2/F1各自记录，运行代码无手工冲突修改。按事前用例清单选测正式ASGI应用、测试应用工厂注入的账号、独占PostgreSQL及真实隔离LibreOffice：正常PDF、转换/复制/响应发送中的断连或取消、共享预览6项全部通过，用时37.83秒。F1独立复核已通过取消传播17项、图片预处理11项及演示路由静态增量；最后清理修复原样8次OSError测试通过，延后测试观察者100毫秒会因PDF已正确清理而误报。作者以测试专用 `08e969c7a912488f0af54d7b44d0388c5b19fe24` 增加事件握手：先确认PDF存在，再释放发送错误或取消；新版两项用例在旧生产快照0f68因残留失败、在87通过。独立静态复审确认观察竞态已消除，清理断言仍位于测试自身兜底清理之前。manager普通merge该测试提交后为 `9480c6323002f1fe0d9f519a4a290c71ff9d4a70`，仅测试文件4行差异、运行代码未变，沿用有效组合结果。来源08已推送并交付[候选PR #933](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/933)，目标develop@e2dc996c，17个提交、33个文件、+4289/-423、无冲突。平台范围及完整安全验证仍待完成；来源树干净停编，未合并或部署。

前端正式组合 `db36b1ff` 的专项 TS5.7.3 用时9.98秒、实际 ai4ss 构建121.05秒通过。Next仍跳过全仓类型验证，既有 Arco 图标导出警告保留；两者分开记录。FE2 `89a84035` 独立快照62项定向测试、5项身份/路径复现及公开接口类型检查通过。后续滚动修复单独提交 `9059d517`，待固定组合和增量审阅，不提前替换在线预览。

随后固定组合 `fc4bd714` 纳入FE2 `9059d517` 与FE3 `825d4183`，专项TS5.7.3用时9.60秒、实际ai4ss构建124.03秒通过。FE3热缓存修复独立8项Reader/缓存组合和3项无上下文验证通过；带documentPath链接每次强刷一次目录，避免旧根别名覆盖新相对目标。manager在候选6842及部署后6841分别用隔离Chromium实测1440/390宽，目录自然点击、相对/assistant文件链接、预览与对话可读且无横向溢出；向真实SSE解析链注入合成内容后，对话高度增长而文件阅读scrollY保持0，点击回到最新可恢复。浏览器不读取真实登录态，外部图标脚本被阻止；这轮为真实Next前端与演示数据的交互验证。

在线预览现从保留产物 `.cache/ai4ss-preview/build-fc4bd714` 运行，旧92dd产物可回退；演示数据服务、既有SSH转发与共享服务未重启。DT-Home和本人Windows回环6841均HTTP200，独立冷浏览器无bearer令牌可加载演示项目。FE2滚动复审另发现主子视窗发送切换、从页面下方向上返回底部及短页面触摸恢复跟随三处P2，作者在独立后续提交修订，不影响当前样式预览的使用边界。

后续滚动修复收敛到FE2运行代码 `0e529c87ad8cc8864e977a0366af9a4758ab166e`。manager正式组合 `a9d9059714d0b34f4764be97c76c3063858f11fe` 的专项TS用时9.56秒、实际构建98.36秒；部署前后真实Chromium的1440/390宽目录、链接、文件阅读保护与导航返回场景均通过。手机从下方导航滚轮返回时windowY7009→6709，下一段内容增长后正确跟随到8449；文件阅读场景仍保持scrollY0。独立复核用固定FE3组件重放头部下载按钮焦点问题，父abf的位置16→216，修复后6项针对性用例通过；其几何和事件为jsdom模拟，未混称浏览器结果。在线6841已切换保留产物 `.cache/ai4ss-preview/build-a9d90597`，前版fc产物可回退，候选6842服务已关闭。FE2随后仅更正README并提交 `bcabb0b8`，运行代码和上述产物一致。

B/E/D 的[原设计审阅](conversation://codex/01a18272-0d94-7330-b72b-4fd2f381fc37) 已完成，结论为需修订；[新设计修订对话](conversation://codex/01a182d7-6cbb-7530-a93c-3a7a57e67711) 接续三个原来源的设计文件，当前不修改运行代码。重点为快照与发布交接、租约失效、空流及运行中前缀恢复、固定和动态子角色重建、队列/继续的进程恢复、领域租约收尾及前后端状态合同；Research 显式创建 v2 的合同一起明确。实现继续遵循 A → B → E → D、C → D，真实功能依赖进入最终分支后再同步。

[新 B/E/D 独立复审](conversation://codex/01a182f9-04b1-7432-9606-c130a9c88310) 对固定 B1173c41f、Ec7d71c0e、Dee65fd43 暂不通过，指出恢复屏障主动唤醒、run_id写入约束、暂停轮次阻止队列抢占、研究lease取得前owner持久化、503可取消退避、turn_state事件和持久化attempts实时回填七处合同。已交上述新修订者仅修改三份设计及各自现有 CHANGELOG；无需新增产品决策，不启动运行代码。最终503合同由manager继续协调FE2。

第二次修订 B `604a02ad`、E `48420e31`、D `a7843d5e` 的增量复审仍需四处修改：首次启动前停止的 PENDING 收敛及继续入口、PG run_id 未变化时的实际运行 owner 校验、PENDING/pausing 的 turn_state 只入会话流、暂停工具 Cell 与 stream_end 的前端合同。已交同一新修订者继续仅改设计，最终跨端合同由 manager 在审阅通过后交 FE2；没有新的待本人决定事项。

第三版分别为 B `f75241ef7bc02f7db4326d20bce274060e4ae2ac`、E `99c5eeb081512c825266fdfc59ab0199b04effe8`、D `0bf554be99be874d593f767b48fb0c2213b6dea1`，均普通同步最新 develop。独立复审仍需三处修订：B/E 心跳失联后授权收尾与持久化/Segment结束顺序；D 首个Cell、checkpoint采用确认与停止的对账/取消顺序；D/E 继续尚未创建新Segment时不能把同revision旧Segment当成新流。已交同一作者做第四版设计修订，未启动运行代码。FE2 当前缺少的线程级 events/agents/messages/cancel 正是 E/D 已排程的新增接口，真实业务加载/发送依赖其实现；本阶段不为临时兼容旧 revision 协议另写前端适配层。

创建工具间歇拒绝模型与思考级别组合。此前 FE1、接管后新 A 均在省略级别创建时实际为 medium，执行者按启动条件停在只读；随后通过发送入口显式指定 Terra/max 续接，核实实际配置后才实施。其余新任务创建时显式指定 Terra/max，并要求工程开始前核实运行记录。

产品开发机为 `fayu-dev-tsk`，实时核实 hostname 为 `iZ2ze51uio4oupbxi7ln58Z`。后端主检出位于 `user/tangshaokun/preview-fastapi-routes@f5b51b46`，前端主检出位于 `codex/dev-proxy-5006@1b082a95` 且保留他人的 `.env.local` 修改。既有来源工作树和提交保留；A 曾未提交的修正已进入 `b115cd80`，后续修复分别由新 A/F1 在各自原树负责。

本轮最初刷新后端远端引用为 `origin/develop@9ca33f4631cb7a9d8ef401b2d133581e8cd4f34b`，相对交接基线新增专报 V2 的 PR #929；最新已包含 G1，后端集成状态见上方。前端目标为 `origin/develop@77aec74536bd3a6bf8bc8d2bdea6d3ebe9120618`。后端临时集成仍由 manager 独占维护。

manager 已从前端 `origin/develop@77aec745` 建立 `worktrees/datgs-frontend/ai4ss-integration`，分支 `user/tangshaokun/ai4ss-integration`；首版组合及正式构建、部署状态见上方。

前端配置由 FE0 单独负责：原 `src/custom-config/aiforss.ts` 改名 `ai4ss-mock.ts` 并保留原配置，新增正式 `ai4ss.ts`，同步核对注册键、路由、账号平台及构建入口。前端临时集成和验收执行 `yarn build:customer ai4ss`，注册键与 `NEXT_PUBLIC_CUSTOM` 为 `ai4ss`，产物为工作树内 `.next-customers/ai4ss`；命令通过子进程参数选择配置，不修改 `.env`。基础占位和首版组合的正式构建已通过，修订后的固定组合待重建。

已读取最新白色示例源码和现存截图。旧 manager 的 Browser 返回无可用实例，产品浏览器交互验收及新截图仍待可用连接。产品实施、PR、临时集成和联合验收分别记录；前端预览部署现已获授权，远端 develop 合并、后端共享服务更新继续等待另行授权。

所有执行者只回报任务条目，由本 manager 串行维护本页；不另建进度看板。A/G1/F1 与 FE0—FE3 已按目录边界并行。FE0 独占 `src/pages/ai4ss/` 入口、配置、认证、依赖与全局样式；FE1 提供 `src/components/ai4ss/AI4SSApp.tsx` 的无必需参数命名导出 `AI4SSApp`；FE2 拥有 `src/agent-conversation/`；FE3 拥有 `src/components/ai4ss/project-workspace/`。主题挂在 `html[data-custom="ai4ss"]`，使 Portal 继承，维持 Next 13、React 18、Tailwind 3。共享依赖需求由 FE0 统一落地。B、E、D、F2 的实现遵循下方真实前置关系，设计审阅和接口核查先行。

B/E/D 已另派[独立设计审阅](conversation://codex/01a18272-0d94-7330-b72b-4fd2f381fc37)，按各设计固定提交只读核对仓库和需求，不把实现者的自评作为裁决。

20:20 后，跨对话创建、列表和发送调用持续未返回，随后返回 `127.0.0.1:60994/mcp` HTTP 传输失败。20:39 确认该端口无监听。本人说明实验室 Windows 的 Codex App 刚重启，授权检查 SSH 重连。已核实 Windows 别名 `XiaoXin`，其新 App 为 DT-Home 提供 `57828`，旧会话仍访问 `60994`；建立临时回环 SSH 转发后，原生动态的项目列表、读取和等待恢复，MCP 创建与发送仍为 HTTP 401。暂停再发消息后旧会话仍为 401，鉴权刷新尚未完成。

本人询问新开对话及同步中途回报，manager 已整理[完整接续 Prompt](/home/Shaokun.Tang/.codex/visualizations/2026/10/28/01a1825d-1282-7e11-8b5e-873b3d974211/ai4ss-manager-resume-prompt.md)，包含执行对话 ID、阶段提交、接口/依赖、自然滚动冲突和预览优先级。新 manager 先验证当前 App 的 MCP 初始化与真实发送回执，读取既有执行对话最新进展并复用执行者；旧 manager 不再新增产品操作或派发。部分执行者通过 Codex 正式队列反馈，以下已汇总收到的增量。

本人随后报告开发中的 5 个对话也无法使用 MCP，并要求抓紧恢复。旧 manager 只读核对 F1、FE1、FE2、FE3 及自身均沿用 `127.0.0.1:60994`；调用 `config/mcpServer/reload` 后真实发送仍为 401。共享 daemon 尚有其他主题运行，未执行全局重启。仅对已完成且 notLoaded 的 FE0 做过临时归档再取消归档，原 ID、来源提交与工作树保留；另尝试打开原对话并通过正式 queue 发验证消息。

后续[新 manager](conversation://codex/01a182ca-8654-78b1-962f-33b630e1a27b) 已接管，并实测发送成功、通知 FE0/FE1。FE0 随后通过当前 MCP 向旧 manager 发送验证，旧 manager 实际收到；作者补报 `isError=false` 且目标 threadId 正确。只读状态确认 FE0 和新 manager 当前均使用 `127.0.0.1:57828`、connected / bearerToken。旧 manager 再次发送仍为 401，其他旧会话尚未逐项验证。FE0 复位、queue 及新 manager 接续指令的组合恢复已成立，各步骤的独立作用未分离；不将单独 reload 记作有效修复。新增成果与恢复证据已补进接续 Prompt，并通过正式 queue 向新 manager 排队交接。

旧 manager 的 G2 审阅创建未成功；[新 G2 独立复审](conversation://codex/01a1830c-54fc-7b33-9e83-f9a5fd761923) 对设计 `5bfb24eb` 给出需修改：调研到综合/写作的输入合同、F1 显式资源包依赖、引用验证、子角色文件能力与正式稿图片路径。已交新 G 执行者同步包含 G1 的最新 develop，仅修设计后再复审；同步协作 Skill 无需等 D，异步说明仍等实际工具。F 设计与代码两轮裁决已作为原始依据交给新 F1，不将旧发送失败视为送达。FE0 的 MCP 验证消息确已到达旧 manager；只读连接状态为当前 57828，但旧 manager 的发送仍 401，其他旧会话未逐一验证；临时归档/打开/queue 等组合的作用未分离，不将 reload 单独记作有效修复。共享 daemon 保持现场。

23:00 前后，当前动态 list/read/wait 入口返回已移除、应使用 codex_app MCP 的提示，而本轮可调用 MCP 未提供对应三个操作。MCP create/send 仍实际成功，新的独立对话已正常执行；manager 暂从本机只读 rollout 消息跟进状态，不借用底层协议伪装缺失工具，也未重启共享 daemon。

本人指出后端已有通用会话底座，本轮主要接入 DARPA 的改动；前端希望同步建立初步页面和配色，并逐个约定组件的交流名称及包含关系。讨论时区分：前端共享会话组件、AI4SS 应用页面、后端既有会话服务。具体前端目录、依赖与构建方式仍待确定。

本人已确认工具注册与投影模块的约定：注册表按原函数身份保存工具，单个 Agent 最终工具名唯一；协议参数采用会话配置中的 `presentation_version`，默认 `v1`、AI4SS 显式 `v2`；投影覆盖全部工具，目录对齐 `presentation`。具体行为、装配测试场景与源码依据统一见[工具注册与投影选择](frontend-architecture-and-variants.md#工具注册与投影选择2026-10-28)。其他后端功能继续逐项讨论。

本人随后确认[应用上下文与中间件装配方向](frontend-architecture-and-variants.md#消息盒子与中间件接入2026-10-28)：同一 `RuntimeApplication` 提供上下文策略和中间件，harness 负责组装、执行；消息盒子随异步能力一起迁入。又确认[运行中输入与待发送队列](frontend-architecture-and-variants.md#运行中输入与待发送队列2026-10-28)及[停止与继续](frontend-architecture-and-variants.md#停止与继续2026-10-28)沿用 DARPA，均已增量派发后端接入。

本人随后指出，讨论任务视窗、子 Agent 详情和输入区已提前进入前端，要求回到原定七项后端改动。当前按下表继续逐项讨论，前端布局和组件约定留待前端阶段；未确认的子 Agent 直接输入权限保持未决定。已派发的后端任务继续推进。

2026-10-28 14:25，本人明确把三个跨对话工具后置，要求详细调研工具参数、返回字段及是否包含工具调用，并指定 `gpt-6.1-sol / max`。主控此前改用子智能体 `/root/cross_thread_tool_research` 完成了[读取合同调研](../../research/codex/2026-10-28-cross-conversation-read-contract/调研报告.md)，报告已集成；该协作方式随后被本人纠正为独立 Codex 对话，不能将二者混称。跨空间范围、分页及输出建议未获确认，工具开发仍后置。模型预算、上传配置和旧协议继续沿用，子 Agent 直接输入权限留到对应产品交互决定。

本人同时要求开始敲定前端，继续“先建初步页面、沿用配色、逐个约定组件术语和包含关系”的方向。[页面与组件约定](ai4ss-frontend-components.md)维护导出稿、空间工作区与左侧统一预览方向；具体展开样式、强调色和组件细名继续按示例讨论。

本轮收尾时，本人已认可最终白色示例的大致样式，决定交给新的独立 Codex manager 统一管理前后端。当前设计对话准备结束，前端反馈由新 manager 直接对接。对话始终可见；对话导航与知识素材保留右侧；左侧项目工作区包含悬停展开的竖向文件 Tab、目录与预览；项目内从左上 Logo 打开空间工作区。目录顶部浮出作为当前实现建议，其他精确尺寸、颜色与动画细节随开发调试，不能重新改变已确认的大区关系。此安排更新此前“前端由另一主对话负责”的分工。

回到后端议程后，本人确认[历史与恢复](frontend-architecture-and-variants.md#历史与恢复2026-10-28)整体沿用 DARPA；随后明确[无需 OSS 的交付](frontend-architecture-and-variants.md#文件与无需-oss-的交付2026-10-28)直接复用 DARPA，并要求迁入[公共 Prompt、调研与协同 Skill](frontend-architecture-and-variants.md#公共-prompt-与通用-skill2026-10-28)。均已增量派发 manager。

本人要求的协作方式：Jarvis 担任 leader，前端直接与本人交流；后端 manager 使用 `gpt-6.1-sol / max`，执行会话使用 `gpt-6.1-terra / max`，**manager 与执行者均为独立 Codex 对话**，独立任务并行、有功能依赖的任务串行。本人先要求暂缓 manager，随后调整为“每讨论好了一个点就可以布置下去”。主控此前误用 collaboration 子智能体，本人本轮明确指出后已纠正分工记录；原 manager 已确认停止新增派发，并要求现有执行者保留现场。切换完成后继续按已确认事项增量派发。

同轮已通知原 manager 将调研、协同两个 Skill 调整到[AI4SS 应用自己的 skills 目录](frontend-architecture-and-variants.md#公共-prompt-与通用-skill2026-10-28)。Manager 已核对目标目录与装配修改点；本轮只收束交接，迁移留待独立对话在原 PR 来源修正。

本人进一步要求先建立本地临时集成分支，由 manager 负责合并；manager 启动的开发 Agent 自行向云效最终目标 `develop` 提 PR，开发 Agent 无需了解集成分支。按既有开发位置约定，临时集成位于开发机 `fayu-dev-tsk`；manager 独占维护和组合验证，开发 Agent 继续围绕各自主题分支交付，不承担集成职责。

此前 `/root/backend_manager` 曾恢复并按依赖安排 Terra max 子智能体实施及审阅。下表保留独立全栈manager接手后、10月29日部署前的来源与验证快照；当前PR、部署与工作树状态以上方记录为准。彼时仅授权临时集成，随后本轮明确授权5000/5006部署，远端PR合并仍未授权。

| 工作 | 执行者与工作树 | 依赖和当前状态 |
| --- | --- | --- |
| 工具注册与 Agent 工具解析 | [新 A 修复](conversation://codex/01a182e9-bf8d-7e72-a7b4-81204caba3ce)、[增量复审](conversation://codex/01a182d2-fbd9-7632-81d2-71d811ca61e8)；远端 `worktrees/datgs-backend/tool-entry-identity`，分支 `user/tangshaokun/tool-entry-identity` | 来源 `6ea6549e0c8e4f4d383353a06e623f5e83550e45` 已最终复核通过，独立13项消费者装配通过。[PR #931](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/931) 已合入 develop@5217ca6f，B 的实施前置解除；manager 本轮仅核实状态，未执行该合并或部署。歧义维护回填整线程拒绝、最低 LangGraph1.2.13 边界已入 PR |
| 应用上下文与中间件装配 | 远端 `worktrees/datgs-backend/application-runtime-assembly`，分支 `user/tangshaokun/application-runtime-assembly` | C：`9b88a1b1` 已通过独立复审；[PR #927](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/927) 已由其他人合入 develop；工作树干净 |
| 双版本投影 | [设计修订](conversation://codex/01a182d7-6cbb-7530-a93c-3a7a57e67711)、[新独立复审](conversation://codex/01a182f9-04b1-7432-9606-c130a9c88310)；远端 `worktrees/datgs-backend/agent-conversation-protocol` | B：第四版设计 `22f45760c7aa5b8360fb7c4f71aabfe9e008bfc9` 独立复审通过，干净停编；未写运行代码，A 已进入 develop，实施前置解除 |
| 消息队列、运行中输入与停止继续 | [设计修订](conversation://codex/01a182d7-6cbb-7530-a93c-3a7a57e67711)、[新独立复审](conversation://codex/01a182f9-04b1-7432-9606-c130a9c88310)；远端 `worktrees/datgs-backend/agent-input-control` | D：最终设计 `9afacc8d51720b5d8744ac0b64697325c0bc1ed9` 独立复审通过，干净停编；自动孤儿终结和既有stop_scope同事务持久登记，扫描器可接力消息对账。未写运行代码，实施依赖C/A/B/E |
| 历史、快照与断线恢复 | [设计修订](conversation://codex/01a182d7-6cbb-7530-a93c-3a7a57e67711)、[新独立复审](conversation://codex/01a182f9-04b1-7432-9606-c130a9c88310)；远端 `worktrees/datgs-backend/session-history-recovery` | E：第四版设计 `97a4bb9ad08dc484e26113b2a493c48734b204c6` 独立复审通过，干净停编；503/410与暂停合同保留，未写运行代码，实施依赖A/B |
| 文件读取与无需 OSS 的交付 | [新 F1 修复](conversation://codex/01a182f0-9f94-7900-8c73-676e1a91f0f3)、[原独立复审](conversation://codex/01a182d3-c789-7141-8abb-57a89c012912)、[受限专项复审](conversation://codex/01a182d3-68c6-7f00-9a15-e37bba909c9b)；远端 `worktrees/datgs-backend/workspace-file-delivery` | 来源 `bff1f1d8775345dde0f2f8f2e8eb53bcab8f1ba7` 已推送。此前解决5217ca6f的架构 CHANGELOG 冲突，F1运行代码未变，5项预览路由和正常提交门禁通过；影响计划346项、未知项0，仅为计划。15:06最新云效为 `UNDER_DEV / HAS_CONFLICT`、ahead18/behind15，来源干净，已停止继续编辑并交新 manager。按 Linux 候选范围继续验收；完整安全验证及F2仍保留原边界，未合并/部署 |
| 调研与协同 Skill | [新 G 执行者](conversation://codex/01a182e2-0446-7582-8755-292e42c0dd40)、[通过的独立复审](conversation://codex/01a182d3-68c6-7f00-9a15-e37bba909c9b)；远端 `worktrees/datgs-backend/general-research-skills` | G1：本人已合入 [PR #928](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/928)，实际 develop 合并提交 `e2dc996c` 包含来源 `2302e735`；独立3项、作者65+38项通过；本地集成已同步 |
| AI4SS Prompt 装配与公共资源归位 | [新 G 执行者](conversation://codex/01a182e2-0446-7582-8755-292e42c0dd40)；远端 `worktrees/datgs-backend/ai4ss-prompt-skills`，分支 `user/tangshaokun/ai4ss-prompt-skills` | 来源 `b09bb3833e0221894d72e47e2030334bfd60bf74` 已进入[PR #932](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/932)，25文件+409/-471；最终云效 MERGED，合并提交 d4578879。两类入口 Skill/子智能体均为空，无创建/派发工具，公共 Prompt 归 harness，八类任务不传专家 ID；Chat 产品目录和全局 bootstrap 净差异为零。249/46/10/35项各组通过且有重叠，10项为独立容器会话准备测试。真实模型未验证，学术入口无直接量化表查询工具。已删除失效多助手设计、应用共享副本及专用 runtime，Git历史可恢复；本 manager 未合并或部署 |
| 上下文用量与整理状态 | 已增量派发 manager，优先纳入 B/E 既有职责 | 复用已同步的压缩机制，补公开事件、持久化及历史/快照恢复；前端随后复用显示组件 |

上述远端路径相对 `fayu-dev-tsk:/home/tsk/projects/datgs/`。新 manager 及执行者均按独立 Codex 对话接续。C 的最终报告为 85 个不同的定向测试通过，正常静态 Hook 通过；独立审阅发现的子 Agent 上下文构造失败/取消遗留 RUNNING 轮次问题已修复并复审。验证使用真实运行图与装配、替代模型及持久化等外部依赖；未覆盖真实数据库、真实模型和 A/C 联合验证。

### 前端交付来源与验证（10月29日部署前历史快照）

前端开发机同为 `fayu-dev-tsk`，主仓库为 `/home/tsk/projects/datgs/datgs-frontend`，DARPA只读来源为 `/home/tsk/projects/darpa_fullstack/frontend`。下表保留原来源提交和验证范围；四个PR随后均已合入，原树已回收，当前入口与部署见上方。

| 工作 | 依赖与当前状态 |
| --- | --- |
| FE0 构建与共享边界 | [原 FE0](conversation://codex/01a18264-0897-7ea3-8977-cb935e6046a4) 已停止编辑；原树 `worktrees/datgs-frontend/ai4ss-foundation`，分支 `user/tangshaokun/ai4ss-foundation`。[新接续者](conversation://codex/01a18310-1557-7311-9833-c70f5b02ca78) 已推送 `ed6b9e1f4e6847fcb867b14f54c4ded354217e8a` 至原[PR #1291](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1291)，末笔仅文档，产品源码与锁固定4380d40e、含原17a7bfa3迟到401修复；按本人决定继续待审未合并。保留TS4.4.4，新Radix选兼容版本，四个精确类型入口限AI4SS使用；完整旧依赖实装对照及[最终独立复审](conversation://codex/01a182e2-8b6d-7bb1-8f7c-395a20820f15)通过，Yarn两处记录差异经核实属于既有安装行为，保留各包管理器实测基线。固定组合完整专项类型检查、10项FE0回归及ai4ss/aiforss正式构建通过；正式来源保留占位+Toaster，临时组合由manager接线 |
| FE1 白色页面与应用布局 | [原执行者](conversation://codex/01a1826d-997d-7ce2-a34f-692614a597bc) 已停止编辑；原树 `worktrees/datgs-frontend/ai4ss-pages`，分支 `user/tangshaokun/ai4ss-pages`。[新修复者](conversation://codex/01a18307-e439-7771-91e3-f72fdf0853c4) 已推送 `e44c3378869b77489ed590f1fdb09dfca1a74505` 至原[PR #1293](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1293)，目标develop、无冲突、待审未合并。改用项目已有react-query 3及独立QueryClientProvider，保留账号隔离、请求取消、竞态保护和错误重试；40项hook/表单/应用组合回归在正式TS4.4依赖下通过，源增量及最终依赖组合已通过[独立复审](conversation://codex/01a182e2-8b6d-7bb1-8f7c-395a20820f15)。来源入口依赖FE0/FE2/FE3，真实账号和后端联调待完成，干净停编 |
| FE2 共享会话迁入 | [原执行者](conversation://codex/01a18271-a2b2-7bc0-8568-912489261cff) 已停止编辑；[新接续对话](conversation://codex/01a182e4-0e4b-78b0-8b69-aeccba647180) 在原树 `worktrees/datgs-frontend/agent-conversation`、分支 `user/tangshaokun/agent-conversation` 已推送原[PR #1294](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1294)，来源 `07ee156709c3b9ddda1c91303414362f5fe425e8` 末笔仅README，产品源码固定 `609c7c0ccd725a1e47dec34e3ea4ac3ccb483ff1`；目标develop@77aec745、无冲突、继续待审未合并。混合type导入拆为独立import type，DOM/PDF等类型采用TS4.4支持的等价表达，保留取消原因和实际运行分支。固定完整组合的11文件125项会话回归及专项类型检查通过；[独立复审](conversation://codex/01a182e2-8b6d-7bb1-8f7c-395a20820f15)的源行为、共享读取取消、PDF分段实验及最终依赖组合通过。自然整页滚动、身份/路径修复延续原交付，干净停编；真实PDF Range及B/E/D/F1后端待联调 |
| FE3 项目文件与预览 | [原执行者](conversation://codex/01a18271-d25c-7da3-878d-b3501b75fe05) 已停止编辑；原树 `worktrees/datgs-frontend/ai4ss-project-workspace`，分支 `user/tangshaokun/ai4ss-project-workspace`。[新修复者](conversation://codex/01a18307-e439-7771-91e3-f72fdf0853c4) 已推送 `825d41837966e3406f392182832aac74f01a2410`，交付[PR #1292](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1292)，目标develop、无冲突、待审未合并。24项本地及8项真实Reader组合通过；热缓存相对路径修复经[独立复审](conversation://codex/01a182e2-8b6d-7bb1-8f7c-395a20820f15)8项Reader/缓存及3项无上下文场景通过。点击取得导航归属，刷新处理缺失/无扩展名/歧义；固定正式组合和桌面/手机演示页面通过，真实F1联调待完成，干净停编 |
| FE4 业务接入与联合验收 | 创建 Research 任务取得 thread_id、对话分类、共享 Sandbox、权限及真实交付。跟随对应后端能力逐项联调，尚未完成 |

Manager 继续独占后端临时集成分支；前端需要组合验收时在其独立仓库内建立对应临时集成工作树并记录前后端来源组合。执行者仍向各自仓库 develop 提独立 PR，前端分支不得与后端分支混合处理。远端合并与共享服务更新仍按授权边界执行。

10月29日跨模块修订分工：新 FE2 独占模块内身份、预览/分段读取/下载、SSE和上传刷新；文档有 onOpenFile 时点击即同步归一真实路径并交 FE3，由 FE3 从点击开始管导航归属及新目录裁决，无 callback 的图片/下载回退仍由 FE2 解析。缺失和无扩展名回退先刷新再判定，保留歧义提示。新 FE1/FE3 作者继续各原树，并本轮接管 FE0 来源中 `src/services/apiRequest.ts` 与相关最小测试的迟到401修复，分树提交；其他 FE0 配置依赖不动。FE1区分创建成功与是否自动导航；窄屏用页内自然重排保留可读对话，不将其隐藏或以整页预览覆盖。修后固定提交再交同一独立审阅者。

前端执行者接口交接（待组合验证）：FE2 从 `src/agent-conversation/index.ts` 导出 `ConversationPanel({threadId: string | null, onOpenFile, onWorkspaceChange?})`；文件请求为真实 fileId 或 path，`onWorkspaceChange(threadId, version)` 将文件变更版本交给 FE1，再传给 FE3 的 `ProjectWorkspace({projectId, threadId, fileRequest, workspaceVersion})`。fileRequest 带递增 requestId、来源 threadId 和 fileId 或 path，与 FE2 WorkspaceFileRequest 对齐。FE3 已按当前源码直接复用 getWorkspaceTree、findWorkspaceFiles、findWorkspaceFileById、WorkspaceFileReader、downloadWithAuth；共享 WorkspaceNode、getFileContent/tree 缓存维持单一实现。DATGS tree.path 为展示路径，raw_path 为真实公共路径，FE2 需保留并用于精确文件身份匹配。

10月29日固定接口增量：FE2根入口另导出 `WorkspaceFileLinkContext={href:string;documentPath?:string}`。Reader回调在既有path后增加可选context；ConversationPanel仍传一个WorkspaceFileRequest对象，path分支可带linkContext，FE1原样保留。FE3携带context时调用既有findWorkspaceLinkFiles，按文档相对路径优先、根raw/display路径回退及歧义处理；旧单参数调用兼容。路径查找函数仍从模块内workspace-links导入，不虚报根入口导出。

FE1 此前发现 FE2 内部滚动布局与自然整页滚动冲突，现已由 FE2 `1e1ff8c0` 修订，manager 仍需在固定正式组合中验收长消息、展开过程、输入区及窄屏。后端仍缺少模拟仿真任务类型，UI 保留未开放提示；Research 显式 v2 创建合同已列入 B 设计，真实实施和联合验证待完成。

共享依赖由 FE0 统一处理：FE2 已回报 Radix 基础件、Lucide、SWR、Sonner、解析/文档等实际导入闭包，建议 React 18 使用 react-pdf 7.7.3，并评估新版 Markdown 依赖的并行 alias，保留旧消费者；详细清单与 Tailwind 语义色已收入接续 Prompt。FE3 仅需既有 Tabler 和 CSS Modules，无新增运行依赖；FE1 使用锁内间接依赖 jsdom 20.0.3，FE3 使用锁内 jsdom 20，均要求显式声明开发依赖。FE3 为测试临时移动的可选 canvas 已恢复。

上一阶段FE2冻结安装确认 TS4.4.4 无法解析既有 d3、tailwind-merge、parse5 及新增 Radix/micromark 声明，曾采用TS5.7.3候选；本轮按本人决定改为保留TS4.4.4，当前来源见上表。历史5.7组合保持React18、Next13.2.4和Tailwind3，明确声明jsdom并固定新依赖，专项类型检查及构建通过；全仓仍有589项诊断、写作模块43项，间接use-sync-external-store曾从1.2.2变为1.7.0。Next既有ignoreBuildErrors=true继续单列，实际构建与类型检查分别记录。FE0南网重定向单项失败曾在origin/develop复现。首次离线安装因sonner缓存缺失停止，确认registry直连后在线冻结安装，未改锁或共享依赖目录。

2026-10-29 09:03（Asia/Shanghai）按本人追问核查四个前端PR的冲突与旧客户端影响：云效#1291—1294均为UNDER_REVIEW/NO_CONFLICT，目标develop仍为77aec745，远端来源SHA与上述记录一致。FE1/FE2/FE3均新增独立目录及对应测试；共享改动集中于FE0，包括全仓TS与依赖锁、Tailwind扩展、全局样式引入、登录platform选择及共用requestJson的迟到401处理。AI4SS主题选择器限定于html[data-custom="ai4ss"]，既有Tailwind颜色映射未覆盖；旧aiforss配置及注册键保留。manager在正式组合a9d90597运行既有check-customer-parity.js，对照目标77aec745，20个旧客户的运行配置、默认路由、账号平台、权限及3种前缀/3种内存构建参数场景全部通过。该检查比较配置与参数，未执行20个客户的实际构建或完整浏览器业务流程；旧客户端完整业务回归仍待完成，FE0按本人决定继续待审。

2026-10-29 09:29（Asia/Shanghai）本人追问能否改用兼容的类型声明、担心破坏式更新。manager修正此前对全仓TS升级过于确定的建议：兼容声明及较小版本升级应纳入方案比较。仅在远端组合树a9d90597做内存解析对照，未安装依赖、修改源码或锁文件、生成构建文件。TS4.4.4解析当前@types/d3-dispatch 3.0.7有10项语法诊断，改读3.0.3发布声明后为0；npm官方ts4.4标签也指向3.0.3。目标develop锁内原已是3.0.7。当前AI4SS导入闭包在TS4.4.4下还有Radix、React Query、micromark、parse5、tailwind-merge声明和5个会话模块源码文件的语法诊断；TS4.9.5对同一未改依赖树的语法诊断仅余d3声明。上述为语法解析实验，兼容组合的完整类型检查、构建及旧客户端业务回归尚待完成。自有源码可采用旧版支持的等价类型语法；第三方声明优先比较兼容发布版本，自带声明的库还需核对运行版本和API。全仓TS5.7.3仍是已验证AI4SS构建的候选，尚未裁定其与更小调整方案的取舍；FE0继续待审未合并。

2026-10-29 09:41（Asia/Shanghai）本人明确决定保留原TypeScript 4.4.4。此前5.7.3组合仅作为历史验证记录；正式交付改为旧TS兼容方案。manager已向现有FE0、FE2独立对话发送增量，两次当前codex_app回执均isError=false：FE0负责原PR #1291的包清单、锁及检查配置，先选择兼容依赖组合；FE2负责原PR #1294模块内等价类型导入/导出语法修订。旧_app及知识、写作等模块已用React Query 5，旧cn工具和Markdown消费者也共享现有依赖；兼容修改须优先保留这些运行版本。若需要降级共享运行库、维护第三方声明补丁或引入独立类型入口，先给出具体消费者和最小方案再裁定。实际TS4.4检查、构建及受影响回归通过前不报完成，原PR继续待审；共享服务与当前预览未更新。本轮动态read/wait工具返回已迁移不可用，未重启daemon；原生MCP发送可用，关键成果由执行者回报并由manager核对Git与文件。

2026-10-29 10:28（Asia/Shanghai）兼容候选固定为远端新工作树 `worktrees/datgs-frontend/ai4ss-ts44-validation`、分支 `user/tangshaokun/ai4ss-ts44-validation`、提交 `45e1a086e742400b71a3f62b82e6e622f015979d`，组合FE0 4380d40e、FE1 e44c3378、FE2 609c7c0c及FE3 825d4183。npm旧运行依赖闭包核对1184个同版本包、2427条依赖边，解析版本变化和缺失均为0；Yarn/npm完整及生产安装均确认旧React Redux/Zustand加载use-sync-external-store 1.2.2，SWR 2.3.7加载其嵌套1.7.0，旧Scroll Area/Progress的实际依赖链保持原样。manager独立标准冻结安装后，实际TS4.4.4完整AI4SS及客户配置专项检查通过；FE1 40、FE3 24、真实Reader组合8项通过，FE0在同固定组合完成自身10项及FE2 11文件125项回归。标准Yarn安装允许脚本，可选canvas因Node24无可用预编译及本机构建条件不足，由Yarn自然移除，jsdom随后正常加载；跳过脚本留下未编译canvas时的失败不计为有效测试。20个旧客户配置/参数对照通过；旧6841预览仍为a9d90597，依赖目录保持原样。

2026-10-29 10:32（Asia/Shanghai）独立复审区分两份锁：npm闭包2427条依赖边无版本变化；Yarn锁中旧`@antv/g6 → @antv/component@^2.1.3`由2.1.5变2.1.12，`mathjax-full → speech-rule-engine@^4.0.6`由4.0.7变4.1.5。develop旧Yarn两项记录缺resolved/integrity，真实冻结安装行为仍在独立核实；FE0负责最小修锁并纠正原PR，manager已向本人纠正“两锁均无变化”的过宽表述。45e候选ai4ss正式构建退出0，原aiforss入口构建仍进行中，最终交付须按修订后的固定来源验收。构建同时提示旧`policy-simulation/Step5PolicyEval.tsx`的IconBarChart/IconShare/IconPieChart未导出；该文件与develop无差异，Arco实际及目标锁版本同为2.65.0，作为既有问题单列。临时6842候选服务已启动；浏览器连接返回实例1不可用，页面交互验收尚未完成。

2026-10-29 10:50（Asia/Shanghai）最终独立复审裁定FE0 4380d40e、FE1 e44c3378、FE2 609c7c0c本次兼容修订无阻断：四个准确类型入口与锁内实际声明一致，未增加any或全仓忽略；npm旧运行闭包2427边无版本变化。Yarn以完整develop原清单、原锁和resolutions，在同机当前缓存frozen/offline/production/ignore-scripts实装，与45e标准实装比较83个旧运行根依赖、1119对包、2363条运行边，唯一差异为pdfjs-dist可选canvas及jsdom对应peer的安装脚本结果，已由标准安装日志解释；其余解析版本相同。旧Yarn缺元数据的两项在完整基线实装也得到2.1.12/4.1.5，npm两锁仍为2.1.5/4.0.7，因此保留既有包管理器差异，未再回钉降级。范围限定当前Linux x64及缓存条件，未外推其他平台或任意历史安装。FE0提供的旧production临时树并非最终同锁，未用其作为最终同锁证据。

固定45e组合验证已完成：真实TS4.4.4的AI4SS/客户配置检查通过；FE0 10、FE1 40、FE2 125、FE3 24及真实Reader组合8项，共207项定向回归通过；20旧客户配置/参数对照通过；正式`build:customer ai4ss`与`build:customer aiforss`分别207.75秒、206.89秒，退出0。Next既有类型忽略不变，专项类型检查单独通过。浏览器恢复后，在6842实际检查空间、项目、会话、会话文件链接、Reader相对链接、Tab切换、Radix tooltip及消息进入编辑，未记录到console warn/error；截图在当前manager可视化目录`ai4ss-ts44-reader-tooltip.png`。随后浏览器再次断线，未扩大验收；真实账号、真实后端和完整旧客户端业务流程仍待联调。10:55验证分支HEAD `1b451037aedfc953a3b9eabfe756b343d4a45d7b`相对45e仅合入FE2 README及FE0依赖说明，未重复执行不受影响的产品检查；临时6842运行45e构建，原6841及其node_modules保持原样。所有原PR继续待审，未合并到develop、未更新共享业务服务。PR仍需修订或后续联调，相关工作树保留。

主控创建 C 的 PR #927 时，目标为 `develop@d229f33e`、来源 `9b88a1b1`，共 2 个提交/12 个文件，工作树干净；后续合入状态见本轮交接。

Manager 随后按本人新要求建立临时分支 `user/tangshaokun/ai4ss-integration`，工作树为 `fayu-dev-tsk:/home/tsk/projects/datgs/worktrees/datgs-backend/ai4ss-integration`。最初从 `origin/develop@d229f33e` 以 `--no-ff` 合入 C，集成提交 `8541381ce4ac8803b41c286412d826563ce15492`；当时工作树干净并复用 C 的 85 项有效结果。

### 上一轮收束交接状态（2026-10-28）

以下为 manager 的回报，尚未替代独立 Codex 对话接手后的实际验收：

- C 的 PR #927 后由其他人合入 `origin/develop@1f6f9d54`；本会话与 manager 未执行远端合并或部署。
- G1 已交付 [PR #928](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/928)，来源 `cbbf58e4`；已有 25 项定向验证、27 项 C/G1 组合验证及独立审阅。当前待按本人的新要求修正 Skill 目录和对应消费者；上述结果不能代替修正后的验证。该 PR 未合并。
- 临时集成分支随后合入 G1，集成提交 `9a7264ea`；未推送、未部署。
- A 工作树 HEAD 为 `d73cc133`。回填与恢复并发问题的修正保留 5 个已跟踪未提交修改及 1 个新增并发测试文件，尚未完成提交和验证，不得清理或覆盖。
- F 工作树 HEAD 为 `da01ac83`，工作树干净；独立设计审阅尚未形成最终结论。
- A/F 执行者已收到停止通知并被 interrupt；未恢复或重新派发。列表仍显示 `pending_init`，未收到执行者最终回报，因此不将其标为完成。Manager 只读检查确认两棵工作树没有残留运行进程。

原 manager 已交付完整交接，停止新增实现、验证扩展、提交推送、PR 创建和集成操作，保留全部现场。独立对话切换因当前 App 会话工具缺失而未完成。

接手入口：最新核实的最终基线为 `origin/develop@1f6f9d54c357de4b411ef19198e7127e7a52b0c1`；DARPA 只读来源为 `/home/tsk/projects/darpa_fullstack/darpa_backend@2c2317f8`。目标使用 Python 3.11，保持目标版本。开发机主检出 `/home/tsk/projects/datgs/datgs-backend` 由其他任务占用，只读取得适用 AGENTS；在上表来源工作树接续，先读取 LifeKernel、开发机与目标项目规则。

A 接续时先保留并检查 `scripts/backfill_public_projection.py`、`scripts/public_projection_backfill.py` 及 `tests/shared/sessions/integration/test_public_projection_backfill.py`；新增未跟踪测试为 `tests/shared/sessions/integration/test_public_projection_rebuild_concurrency.py`，另有两份架构文档修改。已确认修法是锁定并保留原有 Turn/Cell，仅追加完整缺失后缀；缺 Cell、历史不一致或末轮可恢复却需要追加时，拒绝该线程并保留事实。此前 119 项通过不覆盖当前未提交修正；后续完成真实 PostgreSQL/Redis 并发验证和独立 delta 审阅后，才由作者提交、推送及提 PR。

F 的审阅还需裁定依赖适配：来源 `workspace/resources.py` 使用 `markdown_it`、`tinycss2`，目标前者仅为传递依赖、后者尚无，不能直接复制后声称复用既有直接依赖。验收需覆盖关闭 OSS 后项目图片 Markdown 的实际预览、ZIP 下载及 DOCX/PDF 图片；ZIP 的 MIME 和后缀匹配。G2 编辑前读取目标 `design-agent-prompts` Skill 及完整目标、直接引用方。

### 当前七项后端讨论范围

| 功能 | 已确定范围 | 仍需讨论 |
| --- | --- | --- |
| 工具与事件展示 | 工具身份与单 Agent 名称唯一；保存版本、全工具双投影、结构化引用与摘要/详情按 DARPA 迁入 | 已交 manager 实施；新增行为差异再反馈 |
| 历史与恢复 | 完整轮次分页、最近 3 轮初始快照、游标续接与过期后重新取快照；统一保存的投影版本 | 已交 manager 实施；迁入差异再反馈 |
| 运行交互 | 默认排队、立即引导、撤回后再次编辑；停止与继续 | 已执行历史的编辑重发、澄清回答、失败恢复及运行约束 |
| 异步子智能体 | 采用异步后台执行与消息盒子；应用上下文/中间件装配；取消传播和同次恢复；保留同步调用 | 并发额度、失败恢复和未确认的权限边界 |
| 文件与交付 | 保留项目共享与授权，无需 OSS 的文件引用、读取、预览下载复用 DARPA；补含图 Markdown 本地资源下载 | 已交 manager 实施；上传配置本轮不改，目录显示名称留待前端 |
| 上下文管理 | 已有压缩继续复用；DARPA 用量、整理状态及后端持久化/恢复链接入 B/E | 已增量派发；本轮不新增手动整理或重新制定模型预算 |
| 跨对话工具 | 三个只读工具方向保留，当前开发后置 | 6.1 sol max 调研参数、返回是否含工具调用/结果、分页预算和权限；尚未确认合同 |

本表保留后端已定范围及未决边界；当前前后端已由独立全栈 manager 接手，实时进度见上方接手记录和任务表。

## 当前开工方向（2026-10-27）

- [x] **确定复用方式**：复制 DARPA 现有 Agent 对话实现，保留原实现及依赖，必要适配单独标明。
- [x] **确定共享范围**：DATGS 内各应用共用会话基础设施；DARPA 独立维护。
- [x] **确定产品边界**：通用会话使用独立名称；AI4SS 自己组织首页、项目、任务、资源和整体 UI。
- [x] **确定工作方式**：底层能力优先；每个功能的行为、参数和架构经本人决定后开发。
- [x] **确定交付方式**：各 worktree 定向验证并直接向最终目标分支提 PR；按需用本地临时集成分支组合验收。
- [x] **确认会议方向**：项目共享 Sandbox；首页可用默认项目启动；五类研究任务前期共用交互，撰写后置。
- [x] **确定环境范围**：使用已有开发入口和按需 Testcontainers；完整 worktree Docker、部署 Docker 后置。

会议依据见[晚间会议执行口径](../../research/ai4ss/2026-10-27-product-logic/调研报告.md#10-月-27-日晚间会议本轮执行口径)；源码与兼容依据见[会话复用边界](frontend-architecture-and-variants.md#统一底层业务与界面边界2026-10-27)。

### 第 0 项：测试分工与本地组合验收

执行：[🛠️ DATGS｜测试治理｜按影响选测并复用 ISTQB](conversation://codex/01a17ded-f9e4-7991-bccf-64745a97c175)。主控审查改动、实际选测结果及交付，详细状态由[测试治理记录](test-governance.md)维护。

- [x] **派发**：已建立独立实施对话并启动任务。
- [x] **复用方法**：迁入 DARPA 的 ISTQB 参考文档，接入 DATGS 测试 Skill 的场景设计与覆盖判断。
- [x] **先列用例**：Skill 要求测试前展示完整真实用例 Checklist；本次历史部分标为补记，新增治理和迁移场景在运行前列出，141 个用户核对框均留空。
- [x] **简化记录**：业务用例写在需求、方案或任务中；退役独立 behavior 登记及其校验消费者，保留业务测试。
- [x] **修改执行范围**：显式入口按暂存、工作树或累计改动执行相关测试；commit 仅静态检查，删除 pre-push Hook 及旧 push 入口，保留完整回归入口。
- [x] **消除固定重复**：取消 Hook 中重复执行测试，复用仍适用的通过结果；开发时补必要验证，远端 CI 后置。
- [x] **整理存量目录**：325 个文件迁入 harness、apps、shared，模块内按 unit、integration/api 组织；同步资源、导入、分组和文档。旧目录与空组退役，共用设施保留；业务实例完整保留，代表入口与治理定向验证通过。
- [x] **验证并交付**：验证选测、Hook 和受影响测试，提交至 PR #925；独立审阅与主控核对完成，10 月 28 日确认已合入 `develop@d229f33e`。

目录已按本人 10 月 28 日提出的模块优先方向整理：通用运行归 harness，各应用归 apps，共享会话、Sandbox、认证等归 shared；support、resources、governance 保留。模块内部再按 unit、integration 和 integration/api 组织；当前没有完整用户旅程用例，未建空 e2e。根 fixture 与应用注册保留原语义，后续底座开发再处理真实依赖边界，详见[模块核查与整理结果](test-governance.md#10-月-28-日按通用底座和应用查看测试)。

同日决定：复用仍适用的通过结果，避免重复完整门禁；本轮仅保留静态 pre-commit，删除 pre-push，远端 CI 后置。依据为[成熟项目的实际配置](test-governance.md#10-月-28-日成熟项目的-hookci-与目录参考)；过渡期在 PR 中记录对应代码版本与测试范围，合入前完成必要回归和组合验收。

### 底层功能的决策顺序

每项“决定”时给出现有实现与建议，写清参数类型、必填性、默认值、范围，以及状态、失败处理和模块/API/数据归属。沿用 DARPA 默认值时列出来源，新增取舍由本人决定。

#### 1. 通用会话模块：叫什么、放哪里、怎样接入

- [x] **决定工具注册与投影模块**：采用已确认的[工具身份、协议版本、全工具覆盖与命名约定](frontend-architecture-and-variants.md#工具注册与投影选择2026-10-28)；A实现及独立复审已交PR #931，合入和联合业务验收待执行。
- [ ] **决定其余接入边界**：独立名称（当前建议 `Agent Conversation` / `agent-conversation`）；前端目录、构建与依赖版本；应用提供哪些配置和组件；HTTP 路由与其余接口适配。
- [ ] **开发**：确认源版本和源文件→目标文件清单，复制运行逻辑及所需组件；接入 DATGS 登录、Research、权限和现有持久化。
- [ ] **验收**：AI4SS 能创建并运行研究会话；原 DATGS 的重发、历史、研究归属和文件访问继续可用。

#### 2. 会话与消息：普通对话和子智能体怎样统一

- [ ] **决定**：会话/轮次/消息 ID 与项目归属；父子关系；列表是否显示子会话；用户能否直接输入及其权限。
- [ ] **开发**：复用 DARPA 现有 Thread/Turn/消息关系，保留 DATGS 研究字段；事件按根线程组织，文件按项目共享。
- [ ] **验收**：普通与子会话的查询和输入符合决定；同项目共享文件时，各会话仍收到自己的事件与历史。

#### 3. 助手配置：每个应用能使用什么能力

- [x] **决定应用装配方向**：同一应用入口提供上下文策略和中间件，采用已确认的[装配约定](frontend-architecture-and-variants.md#消息盒子与中间件接入2026-10-28)；实现PR #927已合入develop，联合业务验收待执行。
- [x] **决定公共指令与 Skill**：迁入 DARPA 共享规则及调研、协同 Skill，按实际文件路径、工具与角色能力装配；已作为 G 增量派发。
- [ ] **决定**：模型、工具/Skill 白名单、知识库与量化库范围；默认配置由谁提供、允许哪些覆盖。
- [ ] **开发**：复用 DARPA 装配机制，接入 DATGS 任务类型和权限；保留写作、审验及研究业务扩展。
- [ ] **验收**：各任务获得正确助手与资源；越权资源和未启用工具不可使用。

#### 4. 发送与运行：输入以后能做哪些操作

- [x] **决定运行中输入**：沿用[默认排队、主动引导、撤回与再次编辑](frontend-architecture-and-variants.md#运行中输入与待发送队列2026-10-28)，已增量派发后端接入。
- [x] **决定停止与继续**：沿用[任务树停止、同次恢复和队列处理](frontend-architecture-and-variants.md#停止与继续2026-10-28)，已增量派发后端接入。
- [ ] **决定其余运行行为**：历史编辑重发、澄清回答和失败恢复；并发额度、租约与重复请求处理。
- [ ] **开发**：迁入运行控制和消息队列，保留 DATGS 已有暂停、继续及业务收尾语义。
- [ ] **验收**：正常完成、等待输入、取消和恢复可走通；重发与重复请求不会产生非预期执行。

#### 5. 流式输出、历史和工具展示

- [x] **决定工具与事件投影方向**：采用已确认的版本化全工具投影；工具摘要、结构化引用与详情按 DARPA 迁入。
- [x] **决定历史与恢复**：沿用[完整轮次分页、快照及断线续接](frontend-architecture-and-variants.md#历史与恢复2026-10-28)，已增量派发后端接入。
- [ ] **开发**：一并复制事件投影、历史分页、详情接口与前端消费者；Skill 使用后端结构化分类，沿用已有 Presenter/View。
- [ ] **验收**：流式结果与刷新后的历史一致；断线可以恢复；通过已有工具访问新增 Skill 时无需新增 Skill 名称匹配。

#### 6. 文件与交付：同项目怎样共享和取回成果

- [x] **决定无需 OSS 交付**：直接复用 DARPA 文件引用、读取与预览下载，按[已确认方向](frontend-architecture-and-variants.md#文件与无需-oss-的交付2026-10-28)处理目标兼容及源实现缺口；上传配置本轮不改。
- [ ] **决定目录展示**：三个文件目录的中文名称及是否改变实际路径，留到前端讨论。
- [ ] **开发**：复用项目共享 Sandbox，接入 DARPA 文件身份、按需读取、预览和交付卡片；交付支持无需 OSS。
- [ ] **验收**：任务 A 上传并生成文件，任务 B 能读取；刷新后可预览和下载交付；跨项目及无关用户访问被拒绝。

#### 7. 异步子智能体：后台执行、通知与恢复

以下保留已讨论的底座能力边界；10月29日当前AI4SS应用不装配Skill或子智能体，本轮不恢复这部分应用功能。

- [x] **决定消息装配与停止恢复**：消息盒子和应用装配、取消传播、同次恢复及停止后通知处理均已确认，见上方已决定记录。
- [ ] **决定其余异步行为**：并发额度、失败后恢复及未确认的权限边界。
- [ ] **开发**：消息盒子与异步子智能体一起迁入，复制 DARPA 持久化队列、运行控制、消息中间件与配套工具，接回 DATGS 协调器的唤醒及收尾；复用已有应用中间件扩展，具体装配建议见[消息盒子与中间件接入](frontend-architecture-and-variants.md#消息盒子与中间件接入2026-10-28)。
- [ ] **验收**：子任务完成/失败后父任务收到通知；取消和恢复符合决定；已有同步调用继续有效。

#### 8. 上下文容量：何时提醒、何时整理

- [x] **决定复用范围**：按[上下文用量与整理状态](frontend-architecture-and-variants.md#上下文用量与整理状态2026-10-28)接入 DARPA 展示链，保留此前已同步的压缩机制及现行模型配置。
- [ ] **开发**：补用量发布、版本化投影、持久化和历史/快照恢复，前端复用 DARPA 组件；已作为 B/E 增量派发。
- [ ] **验收**：用量和整理状态可以查看；整理完成或失败后，会话按约定继续或提示处理。

#### 9. 三个只读跨对话工具

- [x] **决定后置调研**：先由 `gpt-6.1-sol / max` 核对 Codex 实际合同，涵盖参数、返回、工具调用/结果、分页和输出预算；实施不阻塞当前前端推进。
- [ ] **决定**：`list_projects` 的发现范围和返回字段；`list_threads` 的项目筛选、可见性和排序；`read_thread` 的分页、输出预算与授权。
- [ ] **开发（后置）**：合同确认后，基于项目、会话、历史和权限实现三个工具。
- [ ] **验收**：能找到有权访问的项目与对话并读取历史；结果可分页补读，越权读取被拒绝。

#### 10. AI4SS 页面：把底座接到研究流程

- [x] **确定前端整体样式基准**：以10月29日本人新白色UI稿校准，空间工作区向上收起、左侧悬停文件Tab与同容器预览、常驻对话、右侧导航和知识素材；沿[前端组件约定](ai4ss-frontend-components.md)修订。
- [x] **初建产品页面**：真实前端仓库的空间、项目、会话与文件页面已在独立PR交付，正式组合a9d90597构建和桌面/手机演示检查通过，预览已部署；业务验收待后端联调。
- [x] **决定空间切换入口**：顶部增加偏红的“我的空间”，本人授权manager选择交互，采用空间选择弹窗；删除侧栏“当前空间”下拉。
- [x] **决定首页项目创建**：Dashboard提交首条研究输入时先创建“未命名”项目，再建任务并发送消息；失败复用已取得资源，FE4已实现并真实UI验收。
- [ ] **决定自动命名**：自动命名触发时机，以及手动改名后停止自动命名的具体处理。
- [ ] **决定**：任务未选择时的提交行为；普通对话的入口/归属；新建对话按钮和旁侧任务视窗的打开入口。
- [ ] **调试细节与剩余决定**：目录入口暂按竖栏顶部浮出建议实现；精确尺寸、动画和配色细调，中文目录名与实际路径变更仍待决定。五类任务共用首期交互。
- [x] **开发正式配置与页面**：旧演示配置已保留为 `ai4ss-mock.ts`，正式 `ai4ss.ts`、主题、空间与项目页面、任务导航及文件工作区已交付FE0—FE3独立PR，状态见上方任务表。
- [x] **组合前端组件**：共享会话、整页滚动、子智能体任务视窗与白色主题已在正式临时组合接线；类型检查、实际构建和演示页面交互验证通过。
- [x] **接入基础研究业务**：FE4已随B/E/D合同接入创建、输入、流式重连和登录失效处理，临时集成真实UI与定向验证已执行；新增审查问题在原PR继续修订。
- [ ] **接入材料与成果完整旅程**：附件、文件引用与增强预览下载随后随F1/F2联调；同项目跨任务实际读取已通过，通用预览因未部署F1返回404。
- [ ] **验收**：从首页进入默认项目并开展任一研究任务；切换项目可恢复对话和文件；用户无需按固定顺序完成五类任务。

### 实施与并行关系

| 可以并行的工作 | 开始条件 |
| --- | --- |
| 测试治理实施 + 产品需求讨论 + 源码复制清单 | 当前即可推进 |
| 通用会话前端 + 后端 + 相应用例适配 | 对应功能的行为、接口和数据归属已决定 |
| AI4SS 布局/配色 + 通用会话迁入 | 共用组件边界和应用提供的配置已决定；文件所有权分开 |
| 跨对话工具 + 文件或上下文等独立功能 | 各自依赖的项目、会话、历史及权限语义已确定 |

共享文件由明确负责人修改；联合验收按选定 PR 批次执行，发现问题回来源分支修复。

### 首批联合验收

- [x] 在临时集成分支记录前后端来源和组合，使用允许的验收实例：前端a9d90597为演示数据预览；后端9480c632保留A/G2/F1组合与独占PostgreSQL/真实转换验证记录。真实模型旅程另行验收。
- [ ] 使用真实模型走通：创建空间/项目 → 任务 A 上传材料、分析并交付 → 同项目任务 B 读取成果继续处理。10月31日G/H已通过实际生成、交付和另一任务读取；上传、预览下载尚未通过，完整旅程保持未完成。
- [ ] 刷新恢复历史、运行状态、文件与交付记录；验证跨项目和无关用户的访问边界。
- [ ] 确认迁入影响到的原 DATGS 功能和旧数据仍可使用，修复回来源 PR。

### 后置或另行决定

- [ ] **已后置**：三个只读跨对话工具的开发；先完成 Codex 参数与返回合同专项调研。
- [ ] **已后置**：五类研究任务的专属交互界面。
- [ ] **已后置**：独立撰写及其编辑、审验、润色；后续考虑接入现有白皮书能力。
- [ ] **首批之外**：跨对话发送、等待、接力等写操作；后续另定优先级和参数。
- [ ] **待定范围**：知识网络、候选采纳、结构化检索方案、批量处理、Todo/里程碑；先明确各项业务状态和所需 API。
- [ ] **已后置**：完整 worktree Docker 编排与部署 Docker。

## 已确认范围与此前讨论顺序

以下保留范围与资料依据；当前进度按上方 Checklist 更新。[飞书开发准备文档](https://lawftech.feishu.cn/docx/Bp1bdfvDjolwYXxC8sFcsRrlnwd)用于转发，详细接口见[新页面 API 清单](ai4ss-page-api-inventory.md)。本次 Checklist 更新在本地进行。

| 事项 | 本人已明确的要求 |
| --- | --- |
| 新页面 | 建设全新 AI4SS 页面。先定义页面需要的模块和 API，盘点现有接口与开发缺口；旧前端用法、旧页面和旧链接适配退出当前任务 |
| 页面参考 | 查群里期望的大致样式，保留原始资料；具体样式稍后讨论 |
| 文件目录 | uploads、workspace、outputs 改成具体中文描述，先查群里是否已有名称 |
| DARPA 迁移 | 加入交付工具逻辑同步；DATGS 已有该工具，交付主要无需 OSS |
| 跨对话 | 首批接入 list_projects、list_threads、read_thread；其他工具统一标为待接入，首批工具的具体参数后续确定 |
| 异步子智能体 | 采用 DARPA 已设计的方案；在 DATGS 新增 message box、消息中间件与配套工具，兼容现有同步行为 |
| 子智能体与对话 | 本人直觉两者可以统一，并考虑用参数表达可见性；统一方式、可见性及控制语义仍需讨论确认 |
| 应用架构 | 已恢复讨论；复制 DARPA 的通用 Agent 会话实现供 DATGS 各应用复用，使用独立名称；AI4SS 自己组织整体 UI、业务流程和配色。DARPA 独立维护，具体运行承载与代码适配尚未实施 |

此前提出的跨对话“串行接力首版”保留为历史候选，发送、等待、接力及成果采纳均不在本次确定的三个首批工具范围内。异步子智能体迁移按自己的任务范围推进，与同级跨对话工具的接入优先级分别管理。

## 新页面资料与目录中文名

最新页面资料见[产品逻辑与白色 UI 使用导览](../../research/ai4ss/2026-10-27-product-logic/调研报告.md)：10 月 27 日群内已确认白色视觉方向，并有 10 月 26 日分享的 V2 原型。主控创建飞书汇总文档时重新读取了这两条群消息。以下 10 月 22 日的红白色三张图保留为历史参考。

| 资料 | 具体内容与用途 |
| --- | --- |
| [研究线索首页](https://applink.feishu.cn/client/chat/open?openChatId=oc_91923e00833d3a2f3a0f57605898e6ed&position=1373) | 左侧资料树，中间热点、待办、推荐选题与领域动态，右侧最新项目和撰写成果，底部任务入口及输入框 |
| [项目任务页](https://applink.feishu.cn/client/chat/open?openChatId=oc_91923e00833d3a2f3a0f57605898e6ed&position=1375) | 顶部任务/撰写切换，右侧任务分组与知识素材，中间交互区及底部输入框 |
| [知识网络首页](https://applink.feishu.cn/client/chat/open?openChatId=oc_91923e00833d3a2f3a0f57605898e6ed&position=1377) | 项目、文件、数据、政策、人物/机构、概念的统计与关系图，选中对象详情 |
| [任务交互与字段设计](https://lawftech.feishu.cn/docx/QswJdzZxdoGiwyxd3OYcCjbPnJb) | 研究决策型、执行型、成果型三类交互；候选判断、结构化检索、批量处理、文稿编辑与审验问题清单。用于逐项映射 API，文档中的字段不自动代表后端已有实现 |

群消息说明三张历史图曾用于 PPT 介绍思路，任务页业务内容当时仍在补充。后续以白色 UI 方向和 V2 原型继续讨论各模块本期取舍及具体交互。更早的资料关系见[接手调研](../../research/ai4ss/2026-10-22-handover/调研报告.md)。

**AI4SS 的三个目录中文名称仍待确认。** 2026-10-27 本人纠正了来源适用范围：[2026-08-23 群消息](https://applink.feishu.cn/client/chat/open?openChatId=oc_41807918f466da9fb1969f0f54bd2019&position=10918)讨论的是 DATGS 通用 Sandbox。此前将其用于 AI4SS 命名的结论已撤回，该消息中的“按语言版本使用实际目录”意见也不纳入 AI4SS 已确认要求。

重新核对 AI4SS 专属[任务交互与字段设计](https://lawftech.feishu.cn/docx/QswJdzZxdoGiwyxd3OYcCjbPnJb)，revision 1745 中的用语与含义如下：

| 文档用语 | 在 AI4SS 文档中的含义 |
| --- | --- |
| 项目共享材料 | 架构总览中研究项目下的材料；知识加工和实证分析可从中选择输入 |
| 项目成果 | 架构总览中研究项目下的成果 |
| 文件区 | 用户选择前置成果、已有文稿等文件的界面区域 |
| 工作区 | 持续展示执行状态、当前结果和需人工处理异常项的界面区域 |

上述段落尚未给出这些产品用语与 `uploads/workspace/outputs` 的逐一对应。本轮本人已确定改用具体中文描述；具体名称、页面展示与实际路径的改动范围仍待确认，尚未执行改名。

当前通用 Sandbox 的展示名称和英文路径协议另记于 [API 清单](ai4ss-page-api-inventory.md)，作为现有实现事实保留。

## 新页面 API 与真实能力

当前从新页面需求出发，按研究领域、项目、任务/会话、资源、运行与历史、文件、成果整理后端。清单需要给出 method/path、关键参数与返回、授权、分页和事件，并区分已有接口、已有基础需扩展、尚需开发。结构化任务交互、Todo、知识网络和编辑器能力逐项核查，不以助手能回答自然语言替代页面状态接口。

详细盘点见[新页面模块与 API 清单](ai4ss-page-api-inventory.md)。源码存在与个人运行环境验收分别记录。

共享 Sandbox 的实现已确认：研究任务和子智能体按 research_project_id 共享文件及可复用容器；checkpoint 按 thread_id 独立。跨进程通过 Redis 协调，释放容器后保留宿主文件。研究领域按 domain_id 串行顶层运行，暂停、等待输入及正常结束释放租约，续接时重新申请。异步迁移需要对齐这些现有业务约束。

实际验收采用上方“首批联合验收”的任务 A/B 流程，记录来源提交、构建和数据库 revision。

## DARPA 迁移与异步约束

此前已盘点历史按需加载、文件条件请求与 PDF Range、工具详情、引用原文件、工具异常反馈、上下文容量与整理展示、运行中消息和停止续接。新增交付工具迁移要求：同步 DARPA 的文件交付逻辑，使 DATGS 交付流程无需依赖 OSS。具体工具、文件身份、交付记录、预览与下载消费者由迁移对话核对；该决定不扩大为整个 DATGS 移除 OSS。

迁移对话已在固定源码版本确认：

| 对象 | 当前行为与迁移点 |
| --- | --- |
| DATGS publish_artifact(paths, display_name="", artifact_type="") | 从 workspace 或 outputs 发布，源文件保留原位置。成功计数和 registry_data 生成依赖 URL，artifact.url 要求非空；关闭 OSS 后可能 success=True 而 success_count=0、failed_count=1，需要同时调整成功条件、文件身份与记录 |
| DARPA 文件交付 | 公开引用带 content.type=file、file_id，outputs 文件带 delivery=True；工具摘要生成 files_preview，前端显示交付卡片 |
| DATGS 已有消费者 | SandboxExportToolCard、chatStreamArtifacts、conversationHydration 会跳过无 URL 结果，需支持本地文件身份、预览、下载和历史恢复；这属于交付链兼容范围 |
| DATGS finalize_academic_deliverable | 复制文件到 outputs 并写 manifest，返回 output_path/file_path/manifest_path，已有本地 Workspace 下载可复用。迁移保留现有学术交付和 publish_artifact 可发布 workspace 文件的语义 |

源码依据：DATGS backend 的 harness/tools/registrants/publish_artifact.py:300、378，sessions/models/artifact_model.py:21，applications/chat/tools/academic_deliverable.py:140；DARPA backend 的 sessions/workspace/service.py:145、harness/presentation/tool_details.py:305。路径均位于 app/modules/agent/，前端消费者及完整定位见迁移对话。

异步采用 DARPA 已有执行、消息仓库和中间件设计。保持以下已确认边界：

- DATGS 新增异步 message box、中间件与工具；现有同步工具的名称、参数、等待及返回行为保持兼容。
- 沿现有运行装配入口接入，保留写作、审验业务中间件及其顺序。
- 新工具按明确启用的助手装配。调查研究助手复用 AI4SS 公共白名单，需要核对关联消费者。
- 运行额度覆盖异步任务完整生命周期，消息进入 checkpoint 后的确认与恢复沿用 DARPA 设计核对。
- 子智能体和普通对话的统一模型尚未确认。会话存储、父子关系、列表展示、直接输入资格、权限和取消传播分别查明。

DARPA 的基础存储已经统一：普通与子 Thread 共用 agent_sessions_thread、Turn、公开 Cell、Redis Segment 和 Coordinator。子 Thread 有独立 thread_id，以 parent_thread_id 关联父级，另存 tool_call_id、subagent_type、subtask_description、runtime_config，并继承 sandbox_id。当前没有独立 visibility/allow_user_input 字段；普通列表按 parent_thread_id IS NULL 过滤，子树由 /threads/{thread_id}/agents 读取。

有 runtime_config 的现有子 Thread 可经 POST /threads/{thread_id}/messages 接收 sender_kind=user 的输入并启动队列，仍需通过访问与助手运行权限检查。完成/失败向父级发 system 消息，取消包含后代。状态查询仍有主子分支，前端是否支持直接给子 Thread 输入本轮未确认。依据 DARPA backend 的 sessions/models/agent_sessions_thread_model.py:34、repositories/agent_message_repository.py:120、repositories/agent_session_thread_repository.py:420、service.py:227、1339、agent_control.py:132、251、336。

Jarvis 的暂定建议是沿用同一 Thread 模型，把父子关系、列表展示和操作权限分别表达；已有存储统一可直接复用，具体参数和默认行为仍由后续讨论确定。

## 首批跨对话工具

完整调查已完成，覆盖 App、collaboration 和匹配本机版本的 App Server 协议，详见[工具与调用契约报告](../../research/codex/2026-10-27-cross-conversation-tools/调研报告.md)。本次选定三个首批工具：

| 工具 | Codex 现有入参 | 后续 AI4SS 需要确定 |
| --- | --- | --- |
| list_projects | 无参数 | 研究域和研究项目如何表达，发现范围及返回字段 |
| list_threads | 可选 limit；只限制非置顶项 | 项目范围、普通对话/子智能体过滤、可见性、分页和排序 |
| read_thread | 必填 threadId；可选 hostId、cursor、turnLimit、includeOutputs、maxOutputCharsPerItem | 授权、历史分页、公开内容粒度、截断和补读；宿主字段是否需要暴露 |

2026-10-27 主控实测 read_thread 的 maxOutputCharsPerItem=25000 被参数校验拒绝，20000 成功；上界已补入调研报告。该上界属于 Codex 当前入口，AI4SS 的输出预算另行确定。

Codex 的成果和界面工具具体处理任务附件、PR 关联以及文件/浏览器/终端/审查面板。attach_artifact/remove_artifact 当前接受 pull_request 和 URL，list_artifacts 读取当前任务保存的 PR/工作树等关联；open_in_codex 打开面板，read_thread_terminal 读取当前对话终端。AI4SS 研究报告等交付文件另按 DATGS/DARPA 的文件交付链实现。

## 已确定配置与架构讨论

本人已确定将 src/custom-config/aiforss.ts 更名为 ai4ss-mock.ts，保留原配置，从零新建 ai4ss.ts。当前没有实施。

此前调查已记录注册键、账号平台、Provider、框架和共享运行 Hook 等依赖，详见[前端架构记录](frontend-architecture-and-variants.md)。新的配置注册需有效构建字段，旧账号平台兼容需核对。本轮已按本人要求恢复统一底层和 UI 边界讨论，以 DARPA 原实现为迁入基础；源码复制、运行依赖、现有业务接入和主题范围按上方当前方向继续细化。

## 对话调度

测试实施已独立派发；本对话负责需求决定和监督。前期四个调研对话的来源继续保留，原配置为 GPT-6.1 Sol、Max、Full Access；本次新建测试对话沿用当前用户默认配置。

| 对话 | 当前任务 |
| --- | --- |
| [测试治理实施](conversation://codex/01a17ded-f9e4-7991-bccf-64745a97c175) | 按影响选测、退役 behavior 登记、消除固定重复预跑、复用 ISTQB；交付验证和独立 PR |
| 当前主控 | 维护 Checklist，逐项与本人决定参数和架构；跟进实施，审查 diff、选测与真实执行证据 |
| 前期现状、迁移和跨对话调研 | 已有结果分别进入 API 清单、迁移边界与工具报告；产品代码尚未迁入 |
| 前期架构准备 | 保留调查材料；实施以本 Checklist 中后续确定的功能为准 |

测试实施位于 Fayu 的 DATGS 后端独立工作树；DARPA 保持只读。需求与调度记录在 DT-Home 的 LifeKernel，由主控维护。进入产品开发后，按已确认功能指定文件所有权。

## 证据基线与运行状态

DATGS 前端 origin/develop@a48ac77e21aa3d2aeb9e7d394f443ec15f6c063e、后端 origin/develop@17ecc5e66716cd468dabeeea8f411d7410626dd5；DARPA 前端 origin/main@ddc38db5adb785e8b4d42171e45855124cad599c、后端 origin/main@2c2317f8de51fdaba4fa0a47a47a90ed885dd4d6。实际开工重新刷新目标引用。

10 月 27 日上午采样时个人预览未运行，看到的共享实例属于其他开发者。尚未完成个人实例的真实模型执行与跨任务成果复用验收。仓库 Alembic head 为 20261019_0001，研究重构迁移包含旧实验数据删除；数据库升级需核对目标 revision、数据与备份，本轮未执行迁移。
