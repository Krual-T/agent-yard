---
type: Note
title: "DARPA 图表与文件输出规范及实现"
description: "工作区五种下载组合、OSS 图片复用、题注与三线表格式、字体依赖及 main 发布记录"
status: stable
generated:
  by: agent:jarvis
  at: "2026-12-15T20:27:20+08:00"
sources:
  - id: workspace-download-backend-post-review-20261022
    resource: https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/53
  - id: workspace-download-frontend-post-review-20261022
    resource: https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/31
  - id: workspace-download-backend-release-20261022
    resource: git://darpa_backend/63ffe396393b0585579815b0fa1a7ff85ca097f7
    author: agent:jarvis
  - id: workspace-download-frontend-release-20261022
    resource: git://darpa_fullstack/092546cbab464f10866ed8eed4573c47ee8883fd
    author: agent:jarvis
  - id: workspace-download-implementation-20261022
    resource: git://darpa_backend/07b71c5cede364dbbd93a41e6aeb714b98c45a2b
    author: agent:jarvis
  - id: owner-workspace-download-20261022
    resource: conversation://codex/01a16204-3d21-7ab2-a7ca-897a35459f3e
    author: human:tang-shaokun
  - id: frontend-figure-table-pr-20261021
    resource: https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/20
  - id: backend-figure-table-pr-20261021
    resource: https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/42
  - id: implemented-output-format-20261021
    resource: git://darpa_backend/558f6c78/app/modules/agent/harness/prompts/shared/zh/output_format.md
    author: agent:jarvis
  - id: implemented-inline-markdown-20261021
    resource: git://darpa_fullstack/de4168c6/frontend/components/ui/markdown.tsx
    author: agent:jarvis
  - id: owner-absolute-paths-and-examples-20261021
    resource: conversation://codex/01a15cc6-7af1-7953-a3a5-081ee00838c5
    author: human:tang-shaokun
  - id: prompt-consumers-inspection-20261021
    resource: git://darpa_backend/7429a68c/app/modules/agent/harness/prompts/shared/zh/working_with_user.md
    author: agent:jarvis
---

# DARPA 图表与文件输出规范

## 工作区下载与写入检查要求（2026-10-22）

汤少坤要求调整工作区 Markdown 的下载方式，并要求先提供可交互的下载按钮预览。[本人要求](conversation://codex/01a16204-3d21-7ab2-a7ca-897a35459f3e)

- 下载支持 MD、DOCX、PDF。MD 固定不保留引用，不提供引用选项；DOCX、PDF 均可选择有引用或无引用，共五种组合。本人明确这些引用属于系统引用，保留在导出的 MD 中没有用途。
- DOCX、PDF 的正文引用使用上角标，图片自动嵌入文档。
- MD 下载时将图片上传 OSS，把下载内容里的图片地址替换为 OSS 地址，直接交付一个 `.md` 文件；本人明确不需要把 Markdown 与图片一起打包下载。
- `write`、`edit` 在现有引用检查与自动补全基础上，增加图片和表格题注的存在性检查。
- Prompt 必须要求使用现有图表格式：图片使用 `figure`、`img`、`figcaption`，图题位于图下；表格使用 `table`、`caption`、`thead`、`tbody`，表题位于表上。格式定义继续由现有共享输出 Prompt 维护。

本人指出初版配色不像 DARPA，要求贴近实际工作区；随后认为下载浮层过大，明确图片自动嵌入不需要展示。图片处理继续作为系统默认行为。[本人反馈](conversation://codex/01a16204-3d21-7ab2-a7ca-897a35459f3e)

本人已确认采用实际黑白灰样式和约 216px 宽的紧凑菜单，并要求开始实施：Markdown 单独列在上方，固定按无引用下载；分隔线下放置“Word / PDF 引用”开关及 Word、PDF 两行格式，点击格式即发起下载。引用开关仅影响 Word、PDF，默认开启并记住选择。图片处理说明、引用示例和额外确认按钮不占菜单空间。

MD 不保留系统引用已由本人明确确认。导出时清理系统引用标记及其来源信息，正文、图片、表格、题注和图片地址继续保留。

2026-10-22，功能及排版修正已合入 Fayu 开发机 `develop`，本次验收提交为前端 `106ccc81`、后端 `89b0d2e4`。下载菜单此前已完成生产构建并在开发实例运行；本次通过 `service/backend-start.sh` 更新后端，数据库版本为 `20261022_0060`。实际文件的 PDF、DOCX 下载均返回 200，Word 图题的居中、加粗及 9 磅属性已核对。

原功能提交门禁通过 48 项治理检查、998 项业务测试；35 项跳过、21 项 external 排除，不计入通过数。MinIO/S3/KS3 三项真实存储检查通过。本人随后授权跳过不必要的全量门禁；最终独立发布版本仅复验文档转换的 10 项真实用例，全部通过，并通过开发实例的真实文件下载验收。本轮没有安装 AnyDoc。

实施期间本人进一步询问 OSS 图片是否按 `sandbox_id` 保留、能否使用 SQLite 记录，以及多次下载时如何去重，随后授权完成实施、合入开发分支并创建 PR。

图片复用使用 OSS key `agent/workspace/{sandbox_id}/images/{sha256}`；每个 sandbox 的宿主根目录使用 `image_exports.sqlite3` 记录成功上传的地址、大小和时间，数据库不进入文件列表或容器挂载。内容 SHA-256 基于实际上传字节计算，用于省去重复上传；现有 `file_id` 标识文件路径，无法识别同一路径的内容修改。SQLite 写事务协调并发下载，同内容改名或复制会复用对象，内容变化生成新地址并保留旧图片。上传成功但 SQLite 提交失败时，重试会查找并复用确定地址上的已有对象。

四项真实 OSS/SQLite 检查通过，覆盖六个并发请求、重复下载、改名与复制、内容变化、sandbox 隔离、SQLite 提交失败后的恢复、公开图片读取及 Markdown 下载。Word/PDF 通过真实 Pandoc/XeLaTeX 检查嵌图、题注和有无引用的组合；前端 TypeScript、变更文件 ESLint 和九项聊天组合检查通过。真实模型检查了代表性图表输出和题注修正，尚未验证完整调研 Agent 闭环。下方保留 2026-10-21 的历史实现及验证记录。

## 字体、Word 排版与发布结果（2026-10-22）

本人反馈 PDF 导出失败，并建议用软链接复用 Docker 字体。实际失败原因是宿主导出进程缺少 SimSun 和 SVG 转换工具 `rsvg-convert`。字体原件位于主后端 `docker/sandbox/fonts`；已将 `/home/tsk/.local/share/fonts/darpa-sandbox` 软链接到该目录并刷新 fontconfig，继续使用默认 SimSun。宋体、黑体、楷体、仿宋和 Times New Roman 均能解析，TeX 的 Latin Modern、xeCJK、unicode-math、booktabs 和 footnote 依赖可用。

宿主已有 librsvg 动态库，工具包按同版本 `2.50.7-3.0.1.al8` 解包到 `/home/tsk/.local/share/darpa/export-tools`，通过 `/home/tsk/.local/bin/rsvg-convert` 软链接调用。字体没有复制，`.env` 没有修改。部署说明已写入后端 README；其他环境需要按说明提供相应字体及工具。此前导出失败的实际文件已成功导出为一页 PDF，包含中文、题注和 13 个 SVG 矢量绘图路径。

本人要求 Word 的图题、表题居中、加粗、小五；三线表顶底各 1.5 磅，表头下线 0.75 磅。转换器在 DOCX 正文中直接设置题注段落和文字格式，清除缩进及继承的斜体，使用 9 磅字号；表格和单元格同时设置三条边线并清除其余横线、竖线。真实 Pandoc 转换覆盖多行表格、图题、表题和引用组合；实际用户文件再次下载后确认 Word 图题属性正确。

本人最终要求撤销整批 develop 的误合并，随后从独立任务分支直接合入 main。前后端误合并已通过反向提交撤销，Git 历史保留。本任务从误合并前基线承接下载功能及排版修正，经 develop 验收后合并最新 main，文件内容与已测试的独立发布版本一致。本次独立发布提交为前端 `092546cb`、后端 `63ffe396`，发布分支均为 `user/tangshaokun/20261022_feat_workspace_download_release`；本次有效差异仅包含下载与题注功能、Word 排版、部署说明及分支前缀规则。develop 继续保留其他并行任务成果。

此前创建的[后端 PR #48](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/48)被整批误合并自动标记为 `MERGED`，平台拒绝关闭请求；撤销代码后仍保留这一历史状态。本次独立发布直接推送 main，未新建 PR。

2026-10-22，汤少坤确认补充事后审阅 PR：[前端 #31](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/31)、[后端 #53](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/53)均已创建。来源复用上述发布分支；专用目标分支 `user/tangshaokun/20261022_workspace_download_review_base` 的初始基线分别为前端 `0b32ecdb`、后端 `fe54f7e7`，展示前端 5 个文件、后端 21 个文件的完整差异。

2026-10-23 核查时，两个事后审阅 PR 均已按本人要求快进合并到上述专用目标分支，平台状态均为 `MERGED`，合并版本分别为前端 `092546cb`、后端 `63ffe396`。PR 标题和功能描述按本人提供的示例更新；合并后仍保留原发布差异，main 与运行服务均未修改，已有发布验证继续作为证据。

验证日志和导出文件已保存到开发机主后端 `.test-impact/workspace-download/20261022-implementation/` 与 `20261022-release/`；前者包含 `live-download-after-layout.log`，后者包含 `export-release.log`。原实施及独立发布的两套任务工作树均已回收，Git 分支与提交保留。运行配置和日志不进入 Git。

## 2026-10-21 已实现规范

2026-10-21，汤少坤提出对话和任务 Markdown 统一使用 `/任务资料/…` 绝对路径，公网图片采用完整 HTTP(S) URL，并要求 Prompt 提供 few-shot。这里的绝对路径属于任务资料，宿主机磁盘路径不进入展示内容。[本轮讨论](conversation://codex/01a15cc6-7af1-7953-a3a5-081ee00838c5)

本人说明界面已有下载按钮，用户可将 Markdown 下载为 PDF、DOCX 等格式，图片会自动嵌入。模型负责生成 Markdown、组织正文和图表、填写正确资源地址；用户通过按钮选择格式，系统处理转换、图片嵌入和导出排版。本轮已通过真实 Pandoc、XeLaTeX 验证 Word、PDF 中的图片、表格、题注及来源脚注。[本人说明与实施授权](conversation://codex/01a15cc6-7af1-7953-a3a5-081ee00838c5)

本人随后要求排查规则冲突与冗余，重新组织 Prompt，并明确要求“开始改”。初始审阅基于开发机后端 `develop@7429a68c`；实施使用 Fayu 的 `figure-table-output` 任务工作树。共享 Prompt、前端展示及下载转换已完成验证，前后端实现提交分别为 `de4168c6`、`558f6c78`。示例资源只用于说明输出格式。

本人进一步明确行内反引号的展示方式：完整的 `[名称](HTTP(S) 地址)` 和任务文件链接均可显示为加粗的可点击链接，其余行内内容显示为加粗文字。对话和 Markdown 预览共用规则，源文件不改写，独立代码块保持代码展示。任务文件需要在当前会话目录中唯一存在；无法确认时仅加粗原文。真实会话 `953dbe7d-edd8-4e53-8a22-ed3e0ef3f7f2` 中两个 `.drawio` 链接的原文确实被反引号包裹，已验证新组件可以打开对应文件。

## 实施前审阅与重组位置

直接追加原稿会与现行路径和表格规则冲突。应将图表与文件展示维护为一份共享正文，并在接入时删除各处被替代的条款。工具读写参数、产物保存目录和对用户展示的资源地址各自有明确用途；输出统一绝对路径不要求把脚本保存操作改写成同一种形式。

以下后端路径均相对 `app/modules/agent/`，行号对应上述检查版本。P1 为影响执行方向或表达清晰度的缺口；本轮没有发现需要按 P0 报告的新事实错误。

| 级别与位置 | 已观察到的要求 | 影响与处理 |
| --- | --- | --- |
| P1：`harness/prompts/shared/zh/working_with_user.md:29` | 禁止 sandbox 绝对路径，文件链接示例使用 `草稿/文章.md` | 与 `/任务资料/…` 规范相反；替换原路径条款，保留中文链接名称和普通文件链接用途 |
| P1：`harness/assistants/builtin/writer/prompts/zh.md:32` | 图片路径相对于稿件位置 | 文档与对话会继续采用不同基准；删除这一地址规则，保留真实图表、依据及正文解释要求 |
| P1：`harness/assistants/builtin/data_analyst/prompts/zh.md:48`、`:271`、`:306`、`:373` 及后续示例 | 回复与文件分别用相对路径，表格必须使用 Markdown 表格；同类规定重复出现 | 与绝对地址、HTML 表格两项冲突；移除重复格式指令，改写相关报告示例，保留统计责任、生成流程和中间产物目录 |
| P1：`harness/assistants/builtin/diagram_designer/prompts/zh.md:23`、`:47` 与 `harness/skills/diagram-design/zh/SKILL.md:66` | Prompt 与 Skill 都要求用工作区相对路径组成图片引用 | 同一规则多处维护，且与新规范相反；图片展示归共享正文，角色和 Skill 保留 `.drawio`、PNG 生成及交接要求 |
| P1：`harness/skills/data-viz/zh/SKILL.md:166` | 文档图片相对文档，回复图片相对工作区 | 即使主 Prompt 已改，读取 Skill 后仍会获得相反指令；删除这条平台展示约定，保留绘图方法与成图检查 |
| P1：`harness/tools/write.py:66–68`、`:130` | 工具说明要求原样使用返回的 `file_path` 作为链接，而返回值为工作区相对路径 | 原样复用与绝对地址冲突；工具说明只说明文件参数、保存位置及返回值语义，展示规范负责把已知相对地址按工作目录转换 |
| P1：本页原稿的地址、图表、导出段及示例 | 19 条规则多次重复路径和导出职责；对话与文件分别展开相同 figure；导出段保留多项纠错性禁令 | 合并为系统能力、5 条输出规则和 6 组示例；删除角色重定义及基础 HTML 教程，保留会改变输出选择的条件 |

实现按以下职责组织，复用已有 `prompt_paths` 加载方式。

| 位置 | 保留内容 | 本次组织方式 |
| --- | --- | --- |
| 应用与专业角色 Prompt | 服务对象、研究责任、写作职责、统计边界、交接成果 | 角色定义留在原位置；共享输出段不再声明“你是 DARPA 任务助手” |
| 共享图表与文件展示正文 | 系统显示与下载能力、地址、图表结构、展示选择、few-shot | 从 `working_with_user.md` 的信息输出段提取相应内容，集中到一份 `harness/prompts/shared/zh/output_format.md`；下方保留该正文的实施快照 |
| `working_with_user.md` | 进展、公开沟通、引用规则和内部信息边界 | 保留各自有效要求；文件路径和图表语法由共享展示正文统一维护 |
| 专业 Skill | 研究、写作、图表设计及验证方法 | 移除重复的平台展示格式；保留产物内容和专业质量要求 |
| 工具说明 | 调用参数、保存目录、返回值及能力边界 | 删除“返回路径直接作为链接”这类展示指令；不改变工具实际返回值 |
| 前端与导出实现 | 图片加载、HTML 渲染、题注样式、下载转换 | 在实现中保证支持程度；兼容现状和待完成事项保留在开发记录中 |

独立共享正文有明确消费者依据：主助手、writer 和 data_analyst 当前已引用 `WORKING_WITH_USER_PROMPT`，diagram_designer 的 `prompt_paths` 只有自身 Prompt。统一输出格式需要这些角色复用同一内容；独立正文允许绘图角色直接加载格式规则。已有规则从原位置删除，避免同时加载两份近义要求。其他生成任务 Markdown 的角色应按实际产物范围引用，不能仅凭属于 Agent 就自动注入。

六组示例分别演示本地图片共用地址、网络图片、含竖线表格、仅文件链接、按钮下载，以及缺少图意材料时只引用图片。最后一组来自真实模型验证：只提供图片路径时，写作者会补写图的内容；加入具体示例后，原场景与更换路径、编号的场景均输出中性题注和图片引用。

## 实施时的 Prompt 快照

运行正文唯一维护于后端 `app/modules/agent/harness/prompts/shared/zh/output_format.md`；下文为本次实现的阅读快照。

```text
【适用范围与系统能力】
以下规则适用于对话和任务 Markdown 中的图表与文件引用。文件保存位置及工具读写参数遵循当前任务和工具说明。

用户可通过 Markdown 文件的下载按钮选择 PDF、DOCX 等格式，系统负责转换、图片嵌入和导出排版。你负责 Markdown 内容、图表题注及正确的资源地址；交付文件后，在用户需要时说明按钮用法。

【输出规则】
1. 地址：任务文件统一使用 /任务资料/… 绝对路径；工具返回相对路径时，根据已知工作目录转换。公网图片使用完整 HTTP(S) 图片资源 URL。对话和 Markdown 文件共用这套规则，引用实际存在的资源。img 的 src 仅填写地址本身。
2. 展示：按用户明确的展示要求选择形式。需要看图或图片有助于解释当前结论时，直接在相关文字附近展示；仅交付文件时使用 [名称](地址)，链接直接写入正文，不包在反引号中。正式分析图和需要正文编号引用的图片附题注；无须题注的辅助图片使用 ![说明](地址)。
3. 图表：正文使用 Markdown；带题注图片使用 figure、img、figcaption，图题位于图下；表格使用 table、caption、thead、tbody，caption 是首个子元素。图片的 alt、题注和图意说明依据已读取的图片或已提供的内容；缺少图意依据时仅引用图片。图和表在同一回复或文档中分别从 1 连续编号，题注写作“图 N：标题”“表 N：标题”；编辑现有文档时保持编号与正文引用一致。
4. HTML 内容：单元格中的 | 和 || 原样保留；代码、强调、链接分别使用 code、strong、a 等 HTML 标签。
5. 输出方式：展示图表时直接输出相应结构；用户要求源码或格式示例时使用代码块。图片尺寸、居中、题注字体和间距由系统统一设置，图表标签保留内容与语义属性。

【Few-shot】
以下资源只属于对应示例，实际任务使用已确认的资源。

示例 1：对话和子目录中的 Markdown 共用图片地址
输入：当前工作目录为 /任务资料/工作区，工具确认图片 ../交付区/项目周期对比.png 已生成。用户要求在对话中展示，并作为第一张图放入 /任务资料/交付区/报告/周期分析.md。
输出（对话和文件正文使用相同片段）：
各项目的周期对比如图 1 所示。

<figure>
  <img src="/任务资料/交付区/项目周期对比.png" alt="各项目的周期对比">
  <figcaption>图 1：项目周期对比</figcaption>
</figure>

示例 2：公网图片使用完整 URL
输入：已取得图片直链 https://example.com/assets/project-stages.png，内容为项目阶段示意图。用户要求展示并加题注。
输出：
<figure>
  <img src="https://example.com/assets/project-stages.png" alt="项目阶段及其先后顺序">
  <figcaption>图 1：项目阶段示意</figcaption>
</figure>

示例 3：有表题，单元格包含竖线和代码
输入：用户要求把“条件 A：变量 X | 变量 Y；条件 B：A || B”整理为表格，并保留表达式原样。
输出：
<table>
  <caption>表 1：条件与表达式</caption>
  <thead>
    <tr><th>条件</th><th>表达式</th></tr>
  </thead>
  <tbody>
    <tr><td>条件 A</td><td><code>变量 X | 变量 Y</code></td></tr>
    <tr><td>条件 B</td><td><code>A || B</code></td></tr>
  </tbody>
</table>

示例 4：只交付文件链接
输入：已生成 /任务资料/交付区/项目周期对比.png 和 /任务资料/交付区/报告/周期分析.md。用户要求“只给我文件链接”。
输出：
- [项目周期对比图](/任务资料/交付区/项目周期对比.png)
- [周期分析报告](/任务资料/交付区/报告/周期分析.md)

示例 5：生成含图片的报告，用户通过按钮下载
输入：用户要求“报告带上项目周期图，我最后要下载成 PDF 或 Word”。工具已生成 /任务资料/交付区/报告/周期分析.md，其中使用 /任务资料/交付区/项目周期对比.png 引用已存在的图片。
输出：
报告已生成，已包含项目周期图。

[查看周期分析报告](/任务资料/交付区/报告/周期分析.md)

打开报告后，可通过下载按钮选择 PDF 或 Word（DOCX），系统会自动将图片嵌入下载文件。

示例 6：只有图片路径时引用图片
输入：主助手已确认 /任务资料/交付区/结构图.png 存在，只提供了文件路径，未提供图片内容。请写一段报告正文，把这张图作为第一张图展示并附题注。
输出：
结构图见图 1。

<figure>
  <img src="/任务资料/交付区/结构图.png" alt="结构图">
  <figcaption>图 1：结构图</figcaption>
</figure>
```

## 实现、验证及适用范围

`OUTPUT_FORMAT_PROMPT` 被通用、对标主角色和六个内置专业角色显式加载，应用专属研究与写作角色继承父定义。人物主角色保持独立。数据分析和绘图 Skill 的版本分别为 `4.0.0`、`6.0.0`，各处重复路径要求已删除或改写；工具返回结构保持原样。

项目所需的 Prompt 设计 Skill 已在开发机 `/home/tsk/projects/datgs-backend/.agents/skills/fayu-team/design-agent-prompts/SKILL.md` 找到并读取。代码与 Prompt 均在 Fayu 开发机任务工作树实施。

前端经过 HTML 清理后渲染 figure、figcaption、caption，并同时支持公式和表内来源链接。原始 Markdown、对话消息不改写。导出使用 Markdown 解析器定位 HTML 图表并交给 Pandoc 转换，再通过 Pandoc JSON 语法树与标准 URL 解析定位已授权资源。含中文、含空格和经过 URL 编码的绝对图片路径均通过真实 PDF/DOCX 嵌图验证。

前端最终整合版本通过 50 项相关检查、TypeScript 与 ESLint；另使用真实会话目录和实际组件，验证两个 `.drawio` 链接在对话、Markdown 预览中的点击，以及缺失文件与独立代码块的处理。没有进行浏览器视觉验收。

后端提交门禁通过 governance 48 项、业务 845 项；35 项跳过，12 项外部测试排除，均不计为通过。与工具公开引用主线整合后，导出、Prompt 装配和真实文件身份的 50 项组合检查通过。

2026-10-21，前后端均已合入开发机 `develop` 并生效：前端 `054c31e7`，Build ID 为 `VFoMtctPJ4pD7QulsZiTY`；后端运行 `d992e161`。生产构建及通过既有 service 入口重启完成，前端登录、后端 docs 和 OpenAPI 入口均返回 200。前端包含同日其他任务已合入的工具公开引用改动。模型评测输出保存在开发机主后端 `.test-impact/figure-table-output/`，不进入 Git。

模型验证使用 DeepSeek Flash、Pro、Pro Thinking 及实际角色 Prompt，检查图表格式、文件地址、源码示例、下载按钮说明和缺少图意材料的处理。此验证不代表完整调研任务的事实质量。

该规范中的“通用”指 DARPA 对话与任务 Markdown 共用规则。`/任务资料/…` 依赖 DARPA 的资源解析，PDF/DOCX 下载会嵌入图片；外部 Markdown 阅读器未必认识此任务路径。公网 HTTP(S) 图片由浏览器访问，任务图片通过已有鉴权接口读取。知识库原件与解析正文有自己的展示入口。

开发机补装的 PDF 表格依赖为 CTAN `mdwtools` 中的 `footnote.sty`，安装在 `/home/tsk/texmf/tex/latex/mdwtools/`。其他部署环境需要提供该包或 `footnotehyper.sty`。

对话与工作区图片放大已在八项 UI 优化中实现，交互、验证及保留的工作树见 [Agent 架构记录](/semantic/entities/projects/darpa/agent/architecture.md#图片放大与题注2026-10-21)。

## 2026-10-21 PR 交付

按本人“提个 PR”的要求，前后端分别从 `origin/main` 创建 `user/tangshaokun/20261021_feat_figure_table_output` 审阅分支，目标均为 `main`。前端基线为 `5b1b2e67`，后端基线为 `0a01dadf`；PR 保留 `main` 的文件读取接口和角色模型配置。

- [前端 PR #20：统一图表题注与 Markdown 行内链接展示](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/20)，提交 `8bdb4baa`。
- [后端 PR #42：统一图表输出 Prompt 与 PDF/DOCX 导出](https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/42)，提交 `9fce43a1`。

两个 PR 已互相链接，读取确认状态为 `TO_BE_MERGED`，尚未合并。适配 `main` 时，将消息列表中的引用转换统一交给 `WorkspaceMarkdown`，实际 `MessageList` 组件回归验证了 HTML 表格内的来源链接。

PR 前端通过 113 项检查、TypeScript 和变更文件 ESLint。真实后端会话集成的 10 个内部场景有 9 个通过；问答恢复返回 503。现有 fixture 只加载 DeepSeek 凭据，`main` 的绘图角色使用 `zhipu/glm-5.3-flash`；使用相同配置直接创建该模型也报告缺少凭据。这一未通过项已写入前后端 PR。

PR 后端提交及最终推送门禁均通过 governance 48 项、业务 742 项，10 项外部测试按规则排除。首次推送时，8 核开发机的 I/O 等待达到 81%–84%，FAQ 导入、服务启动和沙箱健康检查出现超时或未就绪；负载降低后，三项定向复验及完整推送门禁均通过，代码和测试阈值未改动。此前开发分支的模型效果验证不计作本 PR 的 `main` 角色模型实测。

PR 信息、推送日志、定向复验及前端集成日志保存在开发机主后端 `.test-impact/figure-table-output-pr/`，不进入 Git。两个 PR 工作树已回收，分支和提交保留。
