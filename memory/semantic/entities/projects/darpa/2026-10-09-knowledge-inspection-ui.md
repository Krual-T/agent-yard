---
type: Research Record
title: "DARPA 知识库材料检查界面"
description: "研究记录：DARPA 知识库材料检查界面；适用日期与验证范围见正文"
status: draft
sources:
  - id: original-research-record
    resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/2026-10-09-knowledge-inspection-ui.md"
    author: project:lifekernel
generated:
  by: agent:jarvis
  at: "2026-12-15T20:30:43+08:00"
---

# DARPA 知识库材料检查界面

2026-10-09，用户授权在开发机实现文档详情、项目／公告范围检索、处理记录与只读配置整理。工作延续现有前后端工作树，使用已导入的16份真实demo材料。知识库UUID为 `8cc68ae0-616a-4808-9ac8-fa985462b250`。

## 页面行为

- `/knowledge-bases` 是独立一级页面，以卡片展示知识库；`/knowledge-bases/[id]` 展示单个知识库，并提供返回列表。两层均使用独立布局，没有平台侧栏；详情不显示其他知识库列表。登录与管理员权限校验继续使用原有组件。
- 材料提供“全部材料／按项目／按公告”三个直接切换的视图，使用全宽可展开列表。按项目浏览时，项目下保留“项目资料”与关联公告；按公告浏览时，公告下保留正文、附件与“关联项目”，关联项目可在原处展开自身资料。项目资料只包含直接归属项目且未绑定公告的文件，不继续展开项目的其他公告。只有在存在其他类型的公告材料时才增加“其他关联材料”。文件点击打开原有详情。项目视图中的公告保留跨项目跳转标签。长标题自然换行；分组内隐藏重复归属，平铺保留归属。顶层每页30项，分组内每次展开30项。同一文件可以通过多个关联入口找到，各分组按文档ID去重计数。
- 分组搜索支持项目、公告及材料名称；按公告浏览时也可以搜索关联项目名称。搜索自动展开匹配层级，数量按实际匹配文件去重统计。
- 目录只展示当前知识库收录的材料。无项目关系的公告和普通上传的未关联材料都有明确入口；公告视图底部“暂无已收录公告的项目”仅展示当前库中没有关联公告材料的项目及自身文件。空正文／附件／项目资料分组显示“未收录”。项目—公告关系读取业务数据库的明确配对，名称优先使用数据库、再取同库正文或ID。加载失败显示错误与重试，不把失败当成无关联。
- 材料列表按材料与归属、状态两列展示，处理日志在材料详情内查看。材料类型标签跟随标题：项目介绍浅蓝、公告正文浅紫、公告附件浅橙；列表不展示文件格式和大小，文件大小保留在详情“下载原件”旁；与材料标题相同的归属不重复展示。支持名称筛选。
- 状态列只显示一枚处理状态标签：待处理、处理中、处理完成、部分失败、处理失败、已取消或删除中。正文完成但摘要排队／生成时显示处理中，摘要失败显示部分失败并提供悬停说明；摘要成功不另占一行。是否参与检索在材料信息中查看。待处理文档保留取消按钮，更新时间在材料详情。
- 点击材料名称默认打开“内容”，详情包含内容、分段、材料信息、处理日志四个页签。标题、操作栏和页签固定，标题最多两行、悬停可读完整名称，标题区域不单独滚动；下方内容区域滚动。内容默认左侧原件／右侧解析正文，可切换为只看原件或只看解析正文；AI生成摘要折叠显示在正文上方，默认中文，可切换原摘要。顶部保留标题、材料类别和状态，右侧显示原件大小、“下载原件”和刷新按钮。检索命中仍直接进入对应分段。
- 下载按用途放置：顶部“下载原件”、解析正文右上角“下载解析文本”、图片旁“下载图片”，不展示“已保存资源”清单。PDF、图片和文本支持查看，Word等格式提供原件下载及解析正文。解析正文提供Markdown原文和阅读视图，支持表格、公式及文档内部图片。
- 材料信息保留所属项目、关联公告、原始文件名和上传／更新／处理完成时间；来源以安全的HTTP(S)链接展示，文档原始metadata及UUID折叠显示。
- 分段按parent_chunk_id递归嵌套，每层按chunk_index升序。左侧为紧凑目录：父段优先显示章节名，检索片段显示跳过开头标题的单行正文预览，图片显示图标与“图片文字／图片描述”，编号弱化；Markdown使用已有remark解析为纯文本。筛选显示当前节点及后代的真实匹配数，保留祖先但不重复标注“上层语境”。选中行使用蓝色浅底和左侧强调线。支持逐层展开和分页，初次选中的上下文默认展开，命中节点自动展开路径并定位。桌面下目录与正文各自滚动，移动端允许上下阅读。右侧显示内容及关联上下文／下层，完整上下文标为补充上下文；原摘要参与检索，中文摘要用于阅读。字符位置明确区别于原件页码；不展示chunk原始metadata JSON。
- 摘要和图片描述标识为生成内容；父段、正文、图片文字、摘要计入分段总数，分段总数不表示向量数量。
- 处理日志统一在详情页签查看，以14px标题的紧凑时间线展示各阶段。顶部为历史attempt选择和正文状态／耗时，正文起止时间折叠，说明通过信息按钮查看。各阶段显示状态图标、名称、耗时和关键结果；参数、完整计数、起止时间和JSON诊断折叠。警告、错误、未定位图片、缺失引用及摘要输入截断直接展示；旧记录缺少统计时显示未记录。
- 原摘要与中文摘要分别记录执行状态和耗时，正文耗时不包含后续摘要。底部“当前版本”以一行展示双语摘要状态，失败原因保持可见；当前产物数量默认折叠，明确不会随历史批次切换。中文尚未生成、正在生成或失败时保留提示，原摘要仍可切换阅读。
- 待处理、失败和取消文档仍可查看原件与处理历史，分段仅在正文处理完成后读取。切换知识库或关闭详情后，旧请求结果不会写入新选择。
- 内容检索默认混合模式，可选择关键词／语义／混合并使用项目／公告范围。范围控件放在内容检索页，按文件metadata中的直接归属过滤，同时选择取交集；关联目录选择只影响材料浏览。结果区分片段类型及上下文补全；详情使用 `matched_chunk_ids` 展示实际命中片段及其上下文。
- 配置首先展示生效规则，完整参数折叠只读。名称和说明沿用现有编辑入口；普通上传读取所属知识库配置。

## 接口与存储

复用文档metadata、resources/resource_bindings、chunks和knowledge_processing_spans，没有新增数据库表或配置覆盖机制。

中文摘要保存在已有summary chunk的 `metadata.summary_zh`，包含status、content和error_message；chunk.content仍为原摘要。两个版本分别依据同一解析正文生成；新增中文不创建chunk或向量，原摘要继续参与检索。普通postprocess自动生成中文；中文失败重试复用已索引的原摘要，仅补生成中文。写入核对库、文档、summary类型及content_revision；原摘要内容改变时清除旧中文。中文状态processing／failed反映到文档summary_status，整体完成仍由finish_document_postprocessing设置。已有demo通过同一generate_chinese_summary服务补齐，保留原摘要和分段。

文档正文状态统一使用 `DocumentStatus`：PENDING成员的值为现有数据库和API使用的 `unprocessed`，其他值为 `processing/finalizing/completed/failed/cancelled/deleting`。`SummaryStatus` 使用 `none/pending/processing/completed/failed`。ORM默认值、创建／重处理／脚本导入及正文和摘要写入复用枚举，`DocumentView` 的两个状态字段由枚举校验；前端接口也声明对应联合类型。状态规则允许正文处理直接完成或进入后续处理。持久化值保持现有含义，无需迁移现有数据。阶段状态和文档状态为各自字段，不混用。

- `GET /knowledge-bases/{kb}/documents/{doc}/resources`：返回资源handle、relation、kind、名称、mime、大小及状态，不暴露存储物理路径；内容沿用鉴权的 `/resources/{handle}/content`。
- `GET /knowledge-bases/{kb}/material-relations`：按库内未删除材料的项目／公告ID，批量读取现有业务关系与名称，返回 `noticePrograms/programs/notices`。保留材料原始notice key并区分SAM／SBIR命名空间，不从文档的多个ID推断配对，不新增表或修改解析、索引、归属。
- `GET /knowledge-bases/{kb}/documents/{doc}/stages?all_attempts=true`：返回历史阶段的attempt、span关系、duration、错误和diagnostics；默认仍只取最新处理。
- 分段列表／详情补充已有metadata、image_info及字符位置；现有分页继续使用。
- 检索响应补充真实 `matched_chunk_ids`，父段补全及合并继续保留实际命中身份。

前端页面位于 `app/knowledge-bases/`，列表和详情复用 `components/knowledge/knowledge-bases-manager.tsx`；多视图组件为 `knowledge-materials.tsx`，关联目录构造为 `lib/knowledge-directory.ts`。材料详情位于 `components/knowledge/document-detail.tsx`，标签／状态与处理日志分别由 `document-indicators.tsx`、`processing-log.tsx` 复用。接口及展示逻辑位于 `lib/api.ts`、`lib/knowledge-display.ts`。后端沿现有knowledge模块补充读接口、处理诊断及检索命中身份。

## 多视图验收（2026-10-10）

公告内项目资料嵌套已在原目录提交 `574fe3e`，未push。TypeScript／ESLint及真实数据验证通过：demo四个公告各含正文1份、附件2份、项目介绍1份，全部16份完整覆盖；只保留项目材料或公告材料的真实子集也能完整展示。正式清单14,433材料验证包含多项目公告、嵌套项目文件的直接归属与无递归公告层级。证据为 `.test-impact/verify-nested-notice-projects.mjs` 和 `.test-impact/nested-notice-projects-verification.log`。production build通过，7000已重启，用户入口HTTP 200，日志为 `service/.run/knowledge-notice-projects-build.log`；浏览器实际交互与视觉效果仍未验收。

全宽三视图已在开发机原目录提交 `c3f7b18`，未push。生产构建通过，前端7000已重启，用户访问入口登录页HTTP 200；构建日志为 `service/.run/knowledge-fullwidth-build.log`。本轮仅修改前端材料列表与目录数据构造。

全宽三视图的TypeScript／ESLint检查通过；真实16份demo的React服务端渲染验证覆盖正文与附件分组、折叠公告的反向项目标签、状态显示和搜索计数。正式交付清单只读验证14,433材料的目录完整性、反向关联目标覆盖，含2个多项目公告和2,156次非首页项目定位目标；未导入正式包。验证脚本与输出位于前端根 `.test-impact/verify-fullwidth-materials.mjs`、`.test-impact/fullwidth-materials-verification.log`。实际点击、滚动定位和视觉效果仍未通过浏览器验收。

前端原目录提交 `9b98375`、`c0c5a2a`，后端 `c558651`，均未push。项目介绍／公告正文按类型隐藏自身归属，附件仍显示关联信息。TypeScript通过，修改文件ESLint无错误，`api.ts`保留5条既有未使用import警告；56页production build完成，7000已重启。最终构建日志为 `service/.run/knowledge-directory-build-final.log`。后端7006 API与Celery也已重启，用户访问入口HTTP 200。

使用test知识库的真实16份材料及新关系接口结果验证：4项目各4份，4公告各有正文1份、附件2份；完整覆盖、明确配对、去重、正文／附件分组、文件嵌套路径及React服务端渲染均通过。另只读六张交付CSV验证14,433材料、825项目及有材料的4,893公告，两种目录构造合计约575ms；没有导入正式包或触发解析。证据为前端根目录 `.test-impact/verify-material-directory.mjs`、`.test-impact/material-directory-package.json` 及后端 `.test-impact/material-directory-demo.json`。

真实7000转发HTTP验收：关系接口管理员200、未登录401、库不存在404；返回与service只读快照一致，单次约126ms。证据为后端 `.test-impact/material-relations/http-acceptance.json`。后端专项首次8 passed，名称缺失处理补充2 passed，提交门禁769 passed、2 skipped、6 deselected。完整回归1053 passed、1 failed、14 skipped，唯一失败为worker导入子进程30秒超时；保持原代码与阈值单独复跑1 passed、8.85秒、退出码0。资源竞争仅为推断，未把全套首次结果改写为全绿；日志分别为 `.test-impact/material-relations/full-tests.log` 与 `worker-diagnosis/failed-case-rerun.log`。浏览器访问仍受既有策略限制，尚未完成实际点击和视觉验收。

内容检索的项目／公告选项来自当前库材料metadata中的 `program_nids`／`notice_ids`，名称由数据库和库内正文补全，缺失时显示ID。检索将直接归属ID传给后端，在ES召回前过滤；同时选择两类时取交集，未选择的维度不传条件。材料目录使用独立浏览范围，普通上传材料在“全部材料”及“未关联材料”可见。前端在知识库或所涉实体集合变化、手动刷新时读取关系，文档状态轮询不会重复查询同一组关系。

## 日志与图片质量核查（2026-10-10）

按用户“修复一下”的授权，在开发机原目录实现图片完整性、正文位置、简短描述及处理日志改造。AnyDoc 继续解析正文，python-docx 在临时副本中保留图片所在位置，原件不改；DOCM、VML／DrawingML 文本框、表格及重复图片引用有真实文件回归。EMF／WMF／SVG 使用开发机已有 LibreOffice 转为 PNG，裁去导出的整页白边并保留8像素边距，转换程序缺失或输出不完整会明确失败；非图片嵌入对象跳过并记录警告，无法定位的图片单独列出并警告。为供模型使用的透明图片合成白底，前端原图也使用白色背景。

图片 OCR 提取可见文字，图片描述限定为简短的主题、类别和可见关系，保留缩写，不推断事件日期、不复制整张表格。四图真实模型评测及最终入库结果均已阅读检查；进度图描述保留三个 performer、阶段与活动类别，没有事件季度推断或 ATP 展开猜测。模型输出仍需结合原图检查，未宣称对所有材料无损识别。

SPRINT-_HR001123S0031_Final.docx（883fe263-057e-454d-bbfa-fa8fba2c4c43）已通过正式 processing/postprocessing 服务重处理，最新正文 attempt=4。共4个图片资源：DARPA标志、任务剖面参数表、飞行测试表和FY23–FY28进度图；两张来自EMF转换，裁边后分别为734×292和734×424像素，四张均在原正文位置并成功增强。现有213个chunk：35父段、169正文片段、4图片OCR、4图片描述、1双语摘要；正文索引177个向量，原摘要另1个向量，中文不增加向量。图片挂在实际所属正文片段下，进度图属于Program Plan and Risk Management Approach。其他15份demo未重处理。

日志复用现有span表，独立显示文件解析、正文分段、图片增强、向量与索引、原摘要、中文摘要，保存本次实际计数、配置、耗时与异常；摘要输入达到120,000字符上限时提示截断。正文根阶段耗时与后续摘要区分，当前产物统计与历史批次区分；旧日志保留原有信息。前端使用紧凑阶段列表，详细诊断折叠，短耗时显示小于0.1秒。证据目录为后端 `.test-impact/image-quality-20261010/`，包括 `sprint-after.json`、`caption-eval.json` 和最终处理日志；图片专项15项、文本框与DOCM专项3项、数据库／索引专项32项已通过，提交门禁744 passed。完整回归与最终接口检查结果见下方验证记录。前端浏览器实际展示仍未验收。

## 验证与运行

2026-10-10，处理日志时间线、分段目录与固定标题栏调整已在原目录提交 `0995ca4`，未push。三个组件TypeScript／ESLint通过，最终生产构建56页通过并重启7000，私有访问入口登录页HTTP 200。使用已有remark／unified读取Markdown的AST生成目录文字，没有新增依赖；SPRINT真实213分段的组件服务端渲染验证通过，覆盖8个图片节点的祖先／选中／命中关系、纯文本目录、筛选计数以及6个执行阶段输出。记录为根目录 `.test-impact/compact-ui-render.log`，构建记录为 `service/.run/knowledge-compact-ui-build-final.log`。本轮仅调整三个前端组件，未改变后端或重处理材料；浏览器交互与最终像素效果受既有URL策略限制，未完成实际页面验收。

本次最终提交门禁为744 passed、2 skipped、6 deselected；完整回归接续覆盖1035项：已完成前缀256 passed／3 skipped，剩余765 passed／11 skipped（1140.20秒，退出码0），去重合计1021 passed／14 skipped。接续从知识库配置模块第一项开始，覆盖更新后的阶段列表断言；最终裁边实现另有6项解析专项和SPRINT真实重处理验证。跳过项包括未启用的可选解析依赖、专用live配置和Wiki模型配置。记录分别为后端 `.test-impact/image-quality-commit-final.log`、`image-quality-full.log`、`image-quality-full-resumed.log`、`image-quality-resume-selection.json` 和 `image-quality-parser-final.log`。最终前后端工作区干净。

2026-10-10，图片与处理日志修复的前端提交为 `d582e78`、后端为 `69c690c`，均未push。TypeScript、ESLint及56页生产构建通过，7000前端已重启，7006 API和Celery已重启就绪。构建日志为 `service/.run/knowledge-image-quality-build-final.log`。经7000代理的真实HTTP验收确认SPRINT四图均可下载和解码、八个图片chunk引用与正文parent一致、最新七个阶段全部completed且有耗时、双语摘要完成；关键词“Mid Mission Hover”可召回新图片内容。证据为后端 `.test-impact/image-quality-20261010/http.json` 和 `http.log`。前端树函数通过同一真实数据验证8个图片节点，其中6个处于第三层，并检查筛选与定位，记录为根目录 `.test-impact/image-tree-20261010.log`。浏览器仍受既有URL策略限制，没有完成实际页面交互验收。

2026-10-09，文档状态统一在原目录提交：前端 `3f079aa`，后端 `13984ca`，均未push。正文待处理值统一为 `unprocessed`；列表使用单个综合处理状态，标签跟随标题，大小保留在详情。真实导入测试在修复前复现枚举无法读取持久化值，修复后通过；新增11组正文／摘要状态的正式API与PostgreSQL回归。提交门禁738 passed、2 skipped、6 deselected；完整后端回归990 passed、14 skipped、17 warnings，耗时817.75秒，退出码0，日志为 `.test-impact/document-status-full.log`。开发业务库只读核对16份有效材料均为 completed/completed，状态值全部受支持，无需迁移或重新解析。前端TypeScript、ESLint零错误（保留5项既有Patent警告）、production build通过，7000已重启；构建日志为 `service/.run/knowledge-status-build.log`。

后端已使用原目录 `./service/backend-start.sh` 重启，7006 API与Celery就绪；运行中 `/openapi.json` 返回完整 `DocumentStatus` 与 `SummaryStatus` 枚举，前端7000登录页HTTP 200。浏览器实际交互仍未验收。

2026-10-09，中文摘要、父子嵌套和日志入口精简已在原目录提交：前端 `caf56bb`、后端 `57b65a1`，均未push。前端TypeScript／ESLint零错误（保留5项既有警告），production build通过56/56页面并重启7000；构建日志 `service/.run/knowledge-bilingual-tree-build.log`。后端最终提交门禁738 passed、2 skipped、6 deselected；完整回归1012 passed、14 skipped、17 warnings，耗时1042.75秒，退出码0，日志 `.test-impact/bilingual-full.log`。跳过项为两个可选解析器依赖、未提供专用环境的live检查和缺模型配置的Wiki测试；本轮普通postprocess的真实模型双语生成、中文失败重试及原摘要ES版本保持验证实际通过。

16份真实demo中文补生成及7000前端API代理读取通过，1013个chunk内容、原摘要、序号和父子关系逐项相同；记录为后端 `.test-impact/chinese-summary-demo.json`、`.test-impact/bilingual-http-chunks.json`。新增22项PostgreSQL/API测试通过，涵盖中文状态、失败保存、版本冲突、归属、原文变更和数量不变。前端树函数以真实16份材料验收，含6份多父段文档及692个第50项后的选中路径；SPRINT为1父含2子、摘要独立。证据位于原目录 `.test-impact/darpa-frontend-tree-20261009/verify-live-data.mts` 和同名log；真实图片只有第二层，第三层没有真实样本，浏览器交互仍受既有URL策略限制，未宣称已验收。

原目录 `./service/backend-start.sh` 已重启7006 API与Celery并确认就绪；7000前端已重启。重启后的真实HTTP检查再次读到16份双语摘要和1013个分段，所有父关联均可回查，记录为后端 `.test-impact/bilingual-after-restart.log`。前后端工作区干净，使用原目录 `./service/run.sh` 启动。

2026-10-09，材料详情阅读布局在原目录提交 `d7caf6c`，未push。两个修改文件ESLint与TypeScript检查通过，production build通过并使用 `./service/frontend-start.sh` 重启7000前端，服务就绪。构建日志为 `service/.run/knowledge-content-ui-build.log`。本轮调整默认页签、并排／单侧阅读、摘要、图片增强位置与下载入口，复用原有鉴权下载和分段关系；既有浏览器访问策略限制仍在，未完成登录后的实际交互验收。

2026-10-09，材料标签与处理日志调整在原目录提交 `2b6c02e`，未push。修改文件ESLint零错误／零警告，TypeScript检查及最终production build通过，使用 `./service/frontend-start.sh` 启动7000前端并通过服务就绪检查。构建日志为 `service/.run/knowledge-log-ui-build.log`。复用原有文档／阶段／分段接口，此轮只修改前端，16份材料沿用已有产物。内置浏览器既有URL策略限制未解除，未宣称已完成悬停、点击和触屏的实际交互验收。

用户要求将本次全部改动接回原目录。前端已快进合并到 `fayu-dev-tsk:/home/tsk/projects/darpa_fullstack/frontend`，后端已快进合并到 `fayu-dev-tsk:/home/tsk/projects/darpa_fullstack/darpa_backend`；原分支名称保留，提交历史未改写。

16份demo的原件及解析产物已复制到原后端 `data/knowledge/objects/8cc68ae0-616a-4808-9ac8-fa985462b250/`，与开发副本逐文件一致；原目录已有文件保留。材料交付包和运行证据也复制到原后端 `.test-impact/`。数据库和ES仍使用同一开发环境，无需重新导入或生成向量。

前端提交 `31e0475`，后端材料检查提交 `0e99c37`、存储目录修复 `3927cf2`，均未push。前端TypeScript通过、ESLint零错误（保留5项既有Patent import警告），最终production build通过、56/56页面。独立审阅发现的未完成文档详情404、旧轮询结果写入新选择、图片命中缺祖父上下文三项均已修复并复核。

独立一级页面调整已在原目录提交 `0dafde8`，未push。修改文件ESLint零错误／零警告；生产build及TypeScript通过，路由产物包括 `/knowledge-bases` 和 `/knowledge-bases/[id]`。独立布局提供单独滚动区域，兼容全局body禁止滚动的规则。已使用 `./service/frontend-start.sh` 重启7000前端；后端和数据保持原有运行状态。构建记录为 `service/.run/knowledge-layout-build.log`。

后端提交门禁735 passed、3 skipped、6 deselected。PostgreSQL／ES专项去重后21 passed、2 skipped：资源与权限、分段分页、历史记录、诊断持久化及真实命中关联；跳过项缺真实rerank／embedding凭据。

重载后真实HTTP验收暴露已有装配错误：`AppResources.from_settings` 用通用 `paths.data` 构造下载存储，而CLI、处理运行时和worker使用 `paths.knowledge`。已统一到知识库目录；真实文件回归先复现缺失 `data/objects`，修复后连同应用生命周期和文档inspection共11 passed，补充提交门禁735 passed、3 skipped、6 deselected。没有搬移或重处理16份材料。

修复后，运行中6016服务的只读HTTP验收1 passed：16份材料、34个资源、32份原件／正文下载的字节数、完整分段分页和父子／图片资源关联、历史记录及5种关键词范围检索均通过，检索命中ID可回查；64条既有处理span的状态和metadata保持原样。证据位于后端 `.test-impact/inspection-live-results.json`、`inspection-live-http.log`。本轮未将HTTP关键词检查冒充三种模式新验收；前轮真实dense/hybrid的测试见demo记录。

完整后端 `uv run python -m pytest -q tests` 退出码0：962 passed、28 skipped、17 warnings，耗时1031.58秒。该进程在 `0e99c37` 时启动；后续单行存储目录修复由上述11项和补充门禁验证。全套未提供外部服务和live验收的专用环境变量，相关用例可跳过；运行中服务的live验收已另行显式提供环境并通过。全套日志为 `.test-impact/inspection-full-regression.log`。

原目录已执行 `./service/frontend-build.sh --webpack`，生产构建56/56页面通过；随后实际执行 `./service/run.sh`，API、Celery和前端启动成功。分别通过后端7006与前端7000的API转发验证16份材料，各1 passed，资源下载、分段、历史记录、范围检索及命中回查均通过。日志位于 `service/.run/frontend-build.log`、`service/.run/main-start-20261009.log` 和后端 `.test-impact/inspection-main-live-http.log`／`inspection-main-frontend-proxy.log`。

日常启动：在 `/home/tsk/projects/darpa_fullstack` 执行 `./service/run.sh`；前端7000、后端7006。前端运行生产构建。独立开发目录的5016／6016及demo worker均已停止，开发副本作为备份保留。材料和运行文件使用原目录，不依赖独立工作树。

访问入口沿用 `http://100.92.227.64:15016/login`，本地tmux转发 `darpa-demo-forward` 已连接开发机7000。进入“知识平台”，选择“DARPA test 知识库”。

内置浏览器访问该私有站点仍受到URL策略限制，未绕过限制；不能把构建或接口验证表述成已完成登录页面交互验收。SPRINT已使用最新实现重处理，其余15份demo没有重新解析，历史记录未保存的质量诊断不会自动补齐。项目状态及公告期限的材料准备细节按用户要求暂缓。

## 建议试用顺序

1. 进入“知识平台”并选中“DARPA test 知识库”，全部材料应有16份。切换“按项目”，展开ASIMOV应有4份，展开公告应有正文1份、附件2份；项目介绍位于“项目资料”。切换“按公告”后每个公告合计4份：正文1份、附件2份、关联项目的介绍1份。展开“关联项目”下的项目即可在原处打开介绍文件，demo底部没有独立项目资料分组。
2. 打开ASIMOV FAQ，在默认“内容”页并排检查PDF和正文，可切换为单侧阅读；展开AI摘要检查生成内容。通过“材料信息”核对来源和公告归属，再看“分段”的父子上下文。长度以字符为单位，位置不是PDF页码。
3. 展开中文摘要并切换原摘要；分段中查看完整上下文与所属检索片段。打开SPRINT Word附件，在“内容”检查四图与正文，在“分段”查看图片OCR／描述所属片段，在“处理日志”选择最新批次查看解析、正文分段、图片增强、索引和双语摘要的计数与耗时。旧demo缺少新诊断时显示“未记录”。
4. 使用混合检索提问“ASIMOV单个团队的预算是多少”，看实际命中FAQ及上下文。原文不公开预算，不应编造金额；点开命中片段应进入对应材料详情。
5. 选择ASIMOV项目与OPTIMA公告的交集进行检索，应无结果。清空范围后再检索，确认范围条件确实生效。
6. 最后看只读配置概要：父4096／子1024，图片增强及摘要开启；名称／说明可以编辑，解析参数不提供修改或单文档覆盖。

普通网页上传没有项目／公告归属填写入口；这轮只把已有归属和处理产物展示出来，不能据此认为网页上传已经等价于协议脚本导入。
