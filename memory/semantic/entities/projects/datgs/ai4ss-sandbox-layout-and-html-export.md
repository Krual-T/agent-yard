---
type: Design Draft
title: AI4SS 应用级 Sandbox 布局与 HTML 图表导出设计
description: AI4SS 对话和项目文件预览可直读 sandbox 图片，publish 为可选；中文布局与 HTML 图表导出已交付
tags: [work, datgs, ai4ss, sandbox, export, technical-design]
status: draft
generated:
  by: agent:jarvis
sources:
  - resource: git://datgs-backend/87833f0697e7e0bfa4c5ea8b9d461a3fc2f93095
    title: 2026-11-19源码核对；Workspace预览读取sandbox宿主文件，AI4SS图表Prompt允许中文绝对路径
  - resource: git://datgs-frontend/a0a634c3f4612278fa8f1a44f9b23d724e0798c4
    title: 2026-11-19源码核对；对话与项目文件共用WorkspaceMarkdown，图片按file_id鉴权读取为blob
  - resource: git://darpa_fullstack/f7f211ef8a2db8fb0342e98b4724b9a7d1286e23
    title: 2026-11-19对照；DARPA同样通过WorkspaceMarkdown将任务文件路径转为鉴权预览请求
  - resource: command://ssh/fayu-dev-tsk/2026-11-01T12:17:25+08:00
    title: 按本人要求重新部署5000和5006；页面、18个静态资源、API代理与公网验证通过，运行来源见组件部署记录
  - resource: https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/959
    title: 2026-11-01经本人授权普通合并至develop@eb309254；F1来源22e66960，目标16070afa，功能a86478d7
  - resource: https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1325
    title: 2026-11-01经本人授权普通合并至develop@c664d94d；来源9c6f45d1，目标34345545，141项回归、类型检查及正式构建通过
  - resource: https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/933
    title: F1文件服务已于2026-11-01合入develop@16070afa；本次继续沿workspace-file-delivery来源分支交付后续增量
  - resource: conversation://codex/01a194e5-9fcf-7b91-9555-41be045fa748
    author: human:tang-shaokun
    title: 2026-11-01要求按应用初始化sandbox、AI4SS中文目录、DARPA式HTML图表和导出兼容；补充指定项目资料下工作区、交付区、上传文件
  - resource: git://datgs-backend/6d8479b5f77656fa49c4dd125ffb5e2b7b9dd62e
    title: develop源码基线；与联调分支f6326c45文件内容一致
  - resource: git://datgs-backend/18a66fe8d7e2de04b43eb45cc9b40c0ce9cdcdb1
    title: 设计时在途workspace-file-delivery的F1实现，含preview、md-bundle与隔离资源导出；后续已由PR933合入develop
  - resource: git://datgs-frontend/40a54d23d26843982a2974587086acd2842594a3
    title: 前端develop，项目与对话复用HTML阅读器，空间资料使用另一条阅读链
  - resource: git://darpa_backend/2c2317f8de51fdaba4fa0a47a47a90ed885dd4d6
    title: 中文挂载、HTML图表规范、题注检查与HTML块归一化的参考实现
---

# AI4SS 应用级 Sandbox 布局与 HTML 图表导出设计

状态：2026-11-01 实施与定向验收完成，后端 [PR #959](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/959) 已合入 `develop@eb309254`，前端 [PR #1325](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1325) 已合入 `develop@c664d94d`，随后按本人要求重新部署 5000 与 5006；运行来源与部署验证统一见[组件及部署记录](/semantic/entities/projects/datgs/ai4ss/frontend-deployment-2026-10.md#10月31日fe4与ed临时集成)。本人明确说“开始改”，随后同意直接合到 F1，并在交付后要求“重新提pr了吗 提一下然后合入”；本轮按该授权完成平台审批及 `no-fast-forward` 合并。F1 #933 在实施期间由本人合入 develop，后端增量使用其原来源分支 `user/tangshaokun/workspace-file-delivery@22e66960`，合并前目标为 `16070afa`；前端来源为 `user/tangshaokun/ai4ss-sandbox-layout@9c6f45d1`，合并前目标为 `34345545`。

## Sandbox 图片展示（2026-11-19 源码核对）

AI4SS 的对话和项目 Markdown 预览支持直接引用 sandbox 图片，展示图片无需调用 `publish_artifact`。图表规范允许 `img.src` 使用文件工具已确认的 `/项目资料/工作区/…`、`/项目资料/交付区/…`、`/项目资料/上传文件/…` 绝对路径。通用研究和学术研究助手都装配了该规范；两者也仍保留 `publish_artifact` 工具，通用研究 Prompt 将它列为获取资源 URL 的可选方式，因此 agent 仍可能选择发布。

前端在 `src/components/agent-chat/Conversation/WorkspaceMarkdown.tsx:34` 用 `WorkspaceImage` 解析本地图片路径，通过文件树确定唯一 `file_id`，调用 `getWorkspaceFileContent` 获取图片 Blob，再用 `URL.createObjectURL` 显示。`src/services/agentWorkspaceService.ts:63` 对应的请求为 `/api/agent-sessions/threads/{thread_id}/workspace/files/{file_id}/preview`，请求携带鉴权信息。对话的 `MessageList` 和项目的 `WorkspaceFileReader` 都使用该阅读组件。

后端 `app/modules/agent/sessions/workspace/api.py:36` 校验会话归属并确定实际 `sandbox_id`；`workspace/service.py:188` 的 `_public_file` 打开对应 sandbox 宿主文件，`:356` 的 `preview_file` 对图片返回原文件内容。图片展示链路直接读取 sandbox 文件，不依赖上传 OSS。DARPA 的 `frontend/components/agent-chat/workspace-markdown.tsx:27` 同样把 `/任务资料/…` 本地路径解析为文件 ID，再通过鉴权 `/preview` 请求读取图片。

核对位置为 `fayu-dev-tsk:/home/tsk/projects/datgs/`，后端主工作区 `develop@87833f06`、前端 `develop@a0a634c3f`。与本机已抓取的 `origin/develop`（后端 `4bca9277`、前端 `a15db1b2c`）比较，上述图片解析、预览服务和图表 Prompt 没有差异。本次结论来自源码阅读，未执行运行实例的页面展示验证。

## 目标与设计时依据

每个应用拥有自己的 Sandbox 布局和初始化行为。AI4SS 的模型、工具和 Bash 默认使用 `/项目资料/工作区`、`/项目资料/交付区`、`/项目资料/上传文件`；业务目录与新产物使用中文语义名称。AI4SS 新生成的图片和表格采用 DARPA 的 HTML 结构，在预览、Markdown 打包、Word、PDF 和整包导出中保留图片、表格、题注与引用。

宿主存储、文件身份和权限仍沿用现有机制。Chat、Write、Review 使用原有默认布局、Prompt 和导出行为。历史 AI4SS 文件原名可读写，既有链接继续有效。本设计中的“全面中文”覆盖应用使用的主目录、默认业务目录及新产物；`/mnt/skills`、附件内部 `originals`、搜索账本等机器路径保留当前协议。

开发机为 `fayu-dev-tsk`，仓库为 `/home/tsk/projects/datgs/datgs-backend` 与同级 `datgs-frontend`。设计时后端主工作区 HEAD 为联调分支 `f6326c45`，其文件内容与 `origin/develop@6d8479b5` 一致；前端基线为 `develop@40a54d23`。下表保存设计前的源码依据，当前行为以本页交付状态与仓库架构文档为准。

| 已核实事实 | 源码位置，后端默认相对 datgs-backend |
| --- | --- |
| 公共宿主目录是 uploads/workspace/outputs，容器默认路径是 /assistant 下同名目录；路径对象已有容器到宿主的转换与越界检查 | `app/modules/agent/sandbox/sandbox_paths.py`：`SandboxPaths`、`split_sandbox_path` |
| 现有 `RuntimeApplication` 已按助手装配；bootstrap 目前显式注册 Write、Review，AI4SS 使用默认实例 | `harness/application.py`、`bootstrap.py`，均位于 `app/modules/agent/` |
| AI4SS 项目 ID 是共享 Sandbox 身份；同一项目的研究任务共享该 Sandbox | `applications/ai4ss/models/research_project_model.py`、线程的 `resolve_sandbox_id()` |
| AI4SS Prompt 已使用报告、草稿、数据、图片、脚本等中文业务目录，但仍写死英文根路径，通用研究还要求 Markdown 图片 | `applications/ai4ss/assistants/main/{general,academic}/prompts/zh/main.md`；general 第230—257行 |
| DARPA 使用中文容器挂载，但当前也没有按应用初始化业务目录的接口 | DARPA `harness/constants.py`、`applications/contracts.py`、`sandbox/sandbox_paths.py` |
| DARPA 已有 HTML 图表规范、Markdown 题注检查与 HTML 块归一化 | DARPA `harness/prompts/shared/zh/output_format.md`、`harness/tools/markdown_captions.py`、`app/core/document/converters/pandoc_converter.py:normalize_html_blocks` |
| 前端项目与对话已启用 HTML；空间资料的 DocumentReader 尚未启用 | 前端 `src/agent-conversation/components/ui/workspace-markdown.tsx`、`components/document-reader/document-reader.tsx`、`src/components/ai4ss/SpaceDocumentPreview.tsx` |

表内省略 `app/modules/agent/` 的路径均相对此目录。源码事实与下文新增接口分别表述，新增名称表示实现方向。

## 应用拥有布局，共享代码负责执行

在现有 `sandbox_paths.py` 增加不可变的 `SandboxLayout`，只表达容器各区域的主路径和布局标识。保留现有英文常量作为默认布局。`RuntimeApplication` 增加 `sandbox_layout` 和 `initialize_workspace(paths)`；默认实现只保持现有公共根目录，AI4SS 的实现放在 `applications/ai4ss/runtime.py`，由现有 bootstrap 给两个 AI4SS 主助手注册同一应用实例。

AI4SS 初始化现有 Prompt 已约定的 `工作区/报告`、`草稿`、`数据`、`图片`、`脚本`。这五类目录分别承接说明稿、候选稿、分析数据、配图和分析程序。明确的最终成果进入交付区。初始化仅创建缺失目录，不生成示例文档，不移动已有文件；路径已被普通文件占用或指向区域外部时返回初始化失败。

| 区域身份 | AI4SS 容器主路径 | 宿主相对路径 | 其他应用容器路径 |
| --- | --- | --- | --- |
| workspace | `/项目资料/工作区` | `<sandbox_id>/workspace` | `/assistant/workspace` |
| outputs | `/项目资料/交付区` | `<sandbox_id>/outputs` | `/assistant/outputs` |
| uploads | `/项目资料/上传文件` | `<sandbox_id>/uploads` | `/assistant/uploads` |
| sql_data | `/项目资料/量化数据`，按现有授权挂载 | 现有 QT staging | `/assistant/sql_data` |
| skills | `/mnt/skills` | 现有运行期 Skill 副本 | `/mnt/skills` |

量化数据和 Skill 继续只读。上传、解析、绑定由 Attachment Runtime 管理，应用初始化只建目录，不改变其数据库或写权限。

`SandboxPaths` 接收当前应用布局，负责容器路径生成、反向解析、工具返回路径及挂载说明。共享 Harness 从已验证的顶层助手 ID 取应用配置；不按语言、用户平台、项目名称或前端传入的任意字符串选择布局。布局实例不进入全局请求缓存。子智能体沿用父运行已有的 `assistant_id` 和 `sandbox_id` 传播机制。

```mermaid
flowchart LR
    A[已鉴权的项目或会话] --> B[现有应用注册与 RuntimeApplication]
    B --> C[应用布局和目录初始化]
    C --> D[SandboxPaths：区域身份与容器路径转换]
    D --> E[工具、上下文、预览和导出]
    D --> F[原有宿主目录及文件]
```

### 初始化时机与失败行为

1. 首次打开 AI4SS 项目时，在实际被前端调用的 `ResearchService.list_tasks` 中，现有 Repository 查询成功后按项目 ID 调用 AI4SS 初始化。该查询已校验领域和项目；任务列表为空时也初始化。当前前端打开项目不调用 `get_project`，因此不依赖项目详情请求。项目记录的创建仍使用现有事务，不与磁盘操作捆绑。
2. 有对话的文件入口在 `provide_workspace_service` 取得真实根线程、确认归属并计算 `sandbox_id` 后，扫描文件树前调用同一个初始化方法。根线程读取失败时按既有读取错误处理，不根据回退的线程字符串创建业务目录。
3. 运行入口在 `RuntimeOrchestrator._prepare_agent` 首次读取文件或构造模型上下文前调用同一方法，覆盖新运行、中断恢复、继续和历史项目。初始化宿主目录不启动 Docker 容器。
4. Bash 获取容器时，SandboxPool 按该布局提供工作目录和挂载。初始化可重复执行；多个任务调用时使用 `mkdir(exist_ok=True)` 及现有区域边界检查。部分目录创建成功后失败，已创建目录保留，下次访问补齐；本次不继续模型执行或文件列表扫描。

纯空项目的文件树 UI 仍受现有“先选择对话”入口约束；本项保证其目录已经初始化，不增加另一套项目文件 API。该 UI 的扩展已有独立的 `RESEARCH_PROJECT_FILES.md` 设计。

## 中文主路径与公共路径兼容

AI4SS 容器保留现有 `/assistant/*` 挂载，并把同一宿主区域额外挂载到上述中文主路径；中文父目录下的旧英文 sibling 同时提供同源别名，使旧 Bash `../outputs`、`../uploads`、`../sql_data` 可继续使用。各组路径操作同一份文件，量化数据全部只读。使用 Docker 的 bind mount 列表表达同一 source 的多个 destination，避免现有按宿主路径作为键的 volumes 字典覆盖其中一个挂载。其他应用保持现有挂载集合。

路径解析先把中文路径、旧英文绝对路径、相对路径解析为 `(area, relative_path)`，再进行现有访问校验和宿主路径解析。AI4SS 的工具结果统一按当前布局返回路径，例如 `../交付区/行业分析.md`；普通工作区文件返回 `报告/行业分析.md`。历史 `../outputs/...`、`../uploads/...`、`/assistant/workspace/...` 继续指向同一文件。非 AI4SS 的默认解析和返回格式保持原样。

文件树及下载继续使用当前区域身份与相对路径计算 `file_id`。新增中文主路径不进入文件身份计算，`public_path/raw_path` 中已有的 `workspace/outputs/uploads` 机器标识保留。AI4SS 文件树和工具显示路径从当前 layout 的区域名称生成，显示“工作区、交付区、上传文件”；其他应用继续使用全局 `PROTOCOL_AREAS` 的当前显示规则。API 路由、线程归属、附件 ID、manifest 和 citation index 都保持现有含义。前端将新路径转为同一文件条目后使用 `file_id`，不把显示名称当成磁盘路径。

需要在同一改动中接通的已有消费者：

- `sandbox_pool.py` 的建容器与 `execute_code` 工作目录、获取/重建容器时的布局比较。
- `sandbox_runtime.py`、`sandbox_file_ops.py`、`sandbox_search.py`、`sandbox_images.py` 的路径解析与允许区域判断；尤其替换图片加载中只认 `/assistant/` 的前缀判断。
- 主/子智能体的 `ModelRuntimeContextMiddleware`、`context_factory.py` 中的工作目录、附件路径和 QT 挂载说明；静态工具说明改为引用本轮上下文中的工作目录。
- Attachment Runtime 继续返回其当前规范路径，由 Harness 在构造附件上下文时按区域转换 `source_path/text_path`；不向附件模块加入应用或项目身份。
- `academic_deliverable`、`publish_artifact` 和文件工具统一通过本轮 `SandboxPaths` 生成返回路径；前端 `workspace-links.ts` 及图片解析同时识别中文主路径与历史英文路径。
- `business_naming.py`、`presentation/file_references.py` 和 `EventProjector` 接收当前应用布局，生成相应显示路径。AI4SS 消息正文停用旧的通用路径文本替换，完整保留 Markdown 目标与 HTML 的 `href/src`，交给前端文件解析；现有替换只保护 Markdown 链接，会改写旧英文 HTML 属性。其他应用继续沿用当前投影。
- Workspace 目录扫描、公开文件引用、资源收集与前端链接定位按区域身份处理中文路径；保留 `artifacts/web_reader`、搜索账本和附件内部目录的已有读取规则。

容器布局标识复用现有 `mount_layout_version` 及容器标签：默认继续为 `v2`，AI4SS 使用明确的 `v2-ai4ss-cn`。版本比较、状态写入与恢复均以请求的应用布局为准，不新增数据库字段。已有 AI4SS 容器在下次空闲获取时按现有代际和操作租约机制重建，宿主文件保持原位；运行中或存在操作租约时返回可重试的忙碌结果，不能销毁正在执行的容器。此次变更无需批量重启其他应用容器。

## AI4SS 的 HTML 图表规则

新建 `applications/ai4ss/prompts/zh/output_format.md`，只保存 AI4SS 的图表格式规则。两个主助手在现有 `OUTPUT_FORMAT_PROMPT` 后显式挂载该片段，继续使用当前 `supported_runtime_languages=("zh",)`。通用输出 Prompt 保持原样；后续新增 AI4SS 写作子角色时，沿用该应用片段。

从 DARPA 复用下列规范：正文采用 Markdown；图片用 `figure/img/figcaption`，图题在下；表格用 `table/caption/thead/tbody`，表题是第一个子元素；图和表分别连续编号。图表块前后留空行，内容采用 HTML；`src` 使用当前文件工具确认的绝对路径或现有发布工具返回的 URL。可在 UI 与打包时解析历史相对地址。题注根据实际图片和数据生成。

```html
<figure>
  <img src="/项目资料/工作区/图片/行业趋势.png" alt="行业指标变化趋势">
  <figcaption>图 1：行业指标变化趋势</figcaption>
</figure>

<table>
  <caption>表 1：年度指标对比</caption>
  <thead><tr><th>年份</th><th>指标</th></tr></thead>
  <tbody><tr><td>2025</td><td>123</td></tr></tbody>
</table>
```

同步重写 AI4SS 两个主 Prompt 中的根路径与交付示例。删除 general 中要求 `![Figure X](OSS_URL)` 的旧写法，将“占位符替换”示例改成完整 figure。表格单元格使用 HTML 内联标签，保留 `|` 等原始数据。保留图片发布、正式成果链接和引用核验已有职责，业务规则各保留一处定义。

迁入 DARPA 的纯检查函数 `check_markdown_captions`，保留其 MarkdownIt、BeautifulSoup 解析方式。在现有 `RuntimeApplication` 增加文件写入后反馈方法，默认返回空反馈；AI4SS 实现在 `.md/.markdown` 的 `write/edit` 保存成功后返回 `caption_check`，包含状态、问题总数、行号和有限的附近原文。文件保存成功与格式检查成功分别表示；格式问题不撤销已保存内容，由模型继续编辑。

检查真实展示的 HTML 图表结构、题注与表头，保护代码示例、注释及 YAML metadata。该检查不承诺核验编号连续性、题注事实、图片内容或资源可访问性。其他应用的 `write/edit` 返回结构保持原样。Bash 生成文件继续由 AI4SS 交付前按相同图表规范检查，已有写入方式保持可用。

## 预览与文件导出

### 先复用在途文件交付能力

设计时 `workspace-file-delivery@18a66fe8` 已有 `/preview`、`md-bundle`、公开资源收集、临时副本与隔离导出。实施先普通 merge 该 F1 来源，再同步其 `c238ccd0`；随后 #933 已合入 `develop@16070afa`。本项继续沿 F1 来源分支扩展，共用已有文件服务。

HTML 图表仍需本项处理。已在开发机用真实 Pandoc 3.8.2 经 stdin 验证：当前 Markdown reader 将示例图表读为 RawBlock/RawInline，没有生成原生 Image 或 Table；转 LaTeX 后只剩题注与散开的单元格。HTML reader 可生成原生图表结构。Pandoc 对 raw HTML 的目标格式处理见[官方说明](https://pandoc.org/MANUAL.html#extension-raw_html)。

### Word/PDF 使用已有转换器，转换前归一化图表

复用 DARPA `PandocConverter.normalize_html_blocks` 的算法，扩展 DATGS 现有转换器：MarkdownIt 定位真实 HTML 块，BeautifulSoup 读取图表，把图题、表题转换为现有题注样式可识别的段落，再用 Pandoc HTML reader 转成可导出的 Markdown。显式 figure 的唯一图题来自 `figcaption`；只在导出中间表示中清空其图片 alt，使之转换为 `![](src)`，随后交给 DATGS 现有题注样式处理。这样，详细图片描述与简短图题不同时，也只生成一条正式图题。源稿、预览和 Markdown 包保留原始 alt 与 HTML，其他应用的 alt 推导题注规则保持原样。周围正文、脚注、数学公式和代码块保持原顺序；表头、单元格与特殊字符按结构转换，不按字符串替换 HTML。

调用放在 Workspace 的 AI4SS 导出准备步骤，位于 `prepare_workspace_markdown` 和 `DocumentExportService.render` 之前；共享转换器只提供可复用方法，不全局改变 Markdown reader。单文件 Word/PDF 与整包中的 Word 都使用这条准备链。公共 `DocumentExportService` 的其他调用者继续走原有入口。

具体顺序为：读取源稿 → AI4SS 图表归一化并保留唯一显式题注 → 正式导出准备（引用、脚注、标题和题注样式）→ F1 公开资源收集、授权检查、地址重写与临时副本 → 原生 Image AST 及受限发布图片读取 → 隔离转换 Word/PDF。图片转换成原生节点后，既有图片解析才能覆盖新格式。归一化和 Pandoc 子进程放在现有阻塞任务执行边界，遵守超时；失败时返回转换错误，源稿保持原样。

现有图片完整性和私有发布图片读取主要用于 DOCX，PDF 按以下明确改动接入：Workspace 的 AI4SS PDF 请求也设置已有 `require_complete_images`、发布图片前缀和已验证线程范围；`DocumentExportService._options` 允许这些已有字段传给 PDF；`PandocConverter.convert` 按该请求标志为 DOCX/PDF 建立 Image AST，调用受限的 `load_published_images`，再由 `write_image_resources` 写入转换临时目录。两种格式都使用现有隔离转换路径，资源获取警告导致本次导出失败。`validate_docx_images` 继续只检查 DOCX 中的实际嵌图，其他应用 PDF 请求维持默认行为。

Markdown 原件下载保留源格式。F1 的最新 `md-bundle` 合同是将本地图片上传 OSS，把 Markdown 图片与 HTML `img.src` 改写为上传后的 URL，返回 `.md`，保留 figure、table、caption 原文语义。本项复用 `document_references` 和 `rewrite_markdown_image_urls`，补充中文路径解析。整包下载仍返回 ZIP，其中 Markdown 根据文档和资源的最终归档成员路径计算相对地址；ZIP 内 Word 走上述转换链。HTML 源码示例保留原文，不被当成配图抓取。

接口继续复用：

| 入口 | 本项处理 |
| --- | --- |
| `GET /api/agent-sessions/threads/{thread_id}/workspace/files/{file_id}/download` | 兼容现有 `output_format/format`、`word/docx/pdf/md` 与 F1 的 `md-bundle`；AI4SS Word/PDF 增加图表归一化 |
| 同一 workspace 的 `/download` | 保留归档参数和旧格式；包内图表资源完整，Word 转换与单文件一致 |
| 同一文件的 `/preview` | 依赖 F1，读取实际文件并复用现有鉴权；中文路径只参与区域定位 |

新 HTML 结构本身不扩大可访问文件范围。中文绝对路径、旧英文路径、相对路径及 URL 编码地址均交给同一公开资源解析和区域校验，继续处理缺图、不可访问资源与非当前项目文件。URL 不通过拼接宿主路径读取。

### 前端接通 AI4SS 的阅读和格式选择

项目与对话继续复用 `WorkspaceMarkdown`；扩展其路径解析以支持中文根目录，保留已有 sanitize schema 中 figure、figcaption、caption 及表格样式。空间资料预览只在 AI4SS 的 Markdown 分支接入同样的 HTML 解析、清理和图表样式；普通 `DocumentReader` 的默认行为保持原样，已有 OSS 图片继续通过现有地址读取。

项目文件的下载入口补充 Markdown 原件、含图片的 Markdown、Word、PDF 选择，调用现有下载 URL 参数。含图片的 Markdown 为上传图片后的 `.md`；整包仍使用独立 ZIP 接口。默认取原件，已有其他应用的下载入口保持当前行为。前端格式可见性以文件类型和后端支持为依据。

本项不扩展聊天消息下载和旧 Conversation 导出；这些使用另一条入口，未包含在“Sandbox 文件导出”范围。源文件与文件归档的全部支持格式都纳入此次验收。

## 实施范围与验证出口

实现包含应用布局及路径传播，以及 AI4SS 图表规则、反馈、预览和文件导出。后端增量沿 F1 来源分支提交，前端配套 PR 单独交付；两者分别同步最新 develop 并验证，已按本人 2026-11-01 的明确授权合入各自 develop，并按后续授权更新 5000 与 5006。

合入前两个 PR 的来源与目标提交均与此前验收一致，平台无冲突、无未解决评论，审批通过后正常合并。合入后重新抓取远端 develop，确认两个合并提交已进入目标历史，文件树与各自已验证的来源提交完全一致。

发布时先确认中文与英文路径读取、预览及所有文件导出格式均已可用，再启用 AI4SS 新的生成规则。需要撤销生成规则时，保留中文地址读取、双路径挂载与 HTML 导出能力，已有新格式文件继续可读；直接切回缺少这些读取能力的旧后端会使已生成的中文图片地址和 HTML 图表失效。宿主目录与历史源稿无需改名或批量改写。此处约定撤销边界，不新增运行开关或迁移任务。

| 验证场景 | 要解决的不确定性与通过表现 |
| --- | --- |
| 新建项目首次打开、无对话项目、首次运行及恢复 | 真实任务列表请求在空列表时也完成初始化；同一项目 ID 下目录完整；重复调用不改已有内容；初始化失败停止本次处理 |
| AI4SS 与 Chat/Write/Review 交替运行 | AI4SS Bash pwd 和上下文使用中文；其他应用工作目录、挂载权限、工具返回与导出保持原行为；子任务继承项目布局 |
| 中文与历史英文路径读写同一文件 | 双挂载均见到同一修改；文件 ID 和旧链接稳定；显示路径使用指定中文区域名；相对地址、中文编码及旧英文 HTML href/src 配图可定位 |
| 运行中的旧 AI4SS 容器 | 有租约时不重建；空闲后重建并补挂中文目录，既有宿主文件可用 |
| write/edit 的图题、表题与代码示例 | AI4SS 得到准确 caption_check；已保存内容可修正；其他应用无新增字段 |
| HTML 图片、表格及混合 Markdown 的真实 Word/PDF | 图片存在于导出文件、表格仍是表格、图题在下表题在上；alt 与 figcaption 不同仍只有一条正式图题；私有已发布图片可导出 PDF；引用脚注和开关、竖线字符、中文及公式保留 |
| Markdown、md-bundle 和整包导出 | 原件保留 HTML；包内地址有效且资源齐全；不改写代码示例；Word 归档与单文件语义一致 |
| 缺图、项目外路径和不可访问资源 | 沿用已有明确失败结果，不返回缺失关键内容的成功文件；源文件与外部存储保持原状 |
| 项目、对话、空间资料预览 | 相同图表正确呈现，HTML经过现有清理；其他应用阅读链保持当前行为 |

优先扩展现有测试：`tests/shared/document/unit/test_pandoc_converter.py`、`tests/shared/document/integration/test_document_image_export.py`、`tests/shared/sessions/integration/api/test_workspace_image_export.py`，以及 F1 的 `test_workspace_file_delivery.py`。路径与代际验证沿用现有 Sandbox 测试。前端扩展真实 Reader、workspace-links 与 AI4SS 项目集成用例。模型行为使用 AI4SS 通用研究和学术研究各一条真实任务，核对实际路径、图表结构、工具反馈与最终下载。

实现和隔离验收已完成：新 HTTP 下载组合 18 项通过，覆盖真实 Word/PDF/Word ZIP 图表、原件、含图 Markdown、Markdown ZIP、稳定文件身份、同项目跨任务图片和跨项目拒绝；真实 Docker/Redis 布局 11 项通过，初始化 API 6 项与文件/文档工具 11 项通过；共享消费者 151 项与新增消息投影 2 项通过。最终 HTML/转换器回归 24 项通过，覆盖空格与 Tab 缩进的列表、引用块，以及真实隔离 Word/PDF。前端同步最新基线后的 141 项相关测试、专项类型检查和正式构建通过。各范围有重叠，数量不累计。稳定事实已进入 DATGS 的 `SANDBOX_WORKSPACE_AND_PUBLIC_NAMING.md`、`RESEARCH_MODULE.md` 与文档导出架构说明。

真实模型各一条覆盖 AI4SS 通用研究与学术研究的正式 Prompt 装配、中文路径及 HTML 输出；工具保存和下载由独立集成测试验证。对象存储使用隔离内存适配器。5000 与 5006 已完成部署及页面、资源和 API 代理验证；生产 OSS 与目标实例原会话的浏览器业务验收尚未执行。

## 设计审阅

2026-11-01，`technical_design_reviewer` 只读核查本文及上述仓库来源，初审结论为需修改。按裁决修正任务列表初始化、唯一显式图题、PDF 图片准备、公开路径投影与 F1 归档地址复用后，原审阅者定向复审通过，无剩余实质设计问题，无用户必须决定的事项。复审同时确认发布与撤销生成规则时的历史读取边界。设计通过独立技术审阅，实施验收仍按上表执行。

用户明确指定的三条主路径和应用拥有初始化职责已按本人授权实施。独立实现审阅逐项修正并复核路径相对优先级、循环导入、消息最终投影、历史图片链接、跨任务图片归属、旧 Bash 相对挂载及 HTML 容器缩进。2026-11-01 最终定向复核通过：真实 Pandoc 保持 Tab 列表中图片、题注和续文的列表归属，局部 HTML 解析回调保留原规则和 silent 语义；授权边界、挂载及 TeX 隔离无剩余阻断问题。
