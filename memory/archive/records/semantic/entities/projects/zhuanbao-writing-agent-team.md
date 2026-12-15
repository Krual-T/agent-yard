---
type: Project
title: 专报系列撰写智能体 Team
description: 六体裁已确认；本人要求逐字保留论文结构及写作表述，关联原文索引与旧四体裁实现历史
tags: [work, 专报, writing-agent, dify, prompt]
status: stable
generated:
  by: agent:jarvis
  at: "2026-12-15T20:34:07+08:00"
sources:
  - id: owner-verbatim-paper-20261113
    resource: conversation://codex/01a1d2dd-873e-7402-9c00-87edceb524a2
    author: human:tang-shaokun
    title: 本人要求论文原文原封不动，保留作者表述，不改一个字
  - id: owner-all-structures-selection-20261113
    resource: conversation://codex/01a1d2dd-873e-7402-9c00-87edceb524a2
    author: human:tang-shaokun
    title: 本人要求纳入论文全部结构模式，并明确如何选到具体模式的决策流程
  - id: owner-six-genres-and-routing-20261113
    resource: conversation://codex/01a1d2dd-873e-7402-9c00-87edceb524a2
    author: human:tang-shaokun
    title: 本人决定采用六种体裁，并要求基于论文梳理七个写作维度及体裁与维度的正交路由
  - id: owner-reclassification-request-20261113
    resource: conversation://codex/01a1d2dd-873e-7402-9c00-87edceb524a2
    author: human:tang-shaokun
    title: 本人认为四个专报类别划分可能有问题，要求参照周湘智论文重新划分
  - id: owner-genre-descriptions-20261112
    resource: conversation://codex/01a1cea3-cab1-7d33-a91a-0ec1e87dc55b
    author: human:tang-shaokun
    title: 本人逐项更正四体裁描述，并要求更新Write对应描述及调研专报分类规范
  - id: genre-description-pr-20261112
    resource: https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/1073
    author: agent:jarvis
    title: 四条产品描述更新，来源提交4a14f93d，目标develop，已提PR待合并
  - id: owner-request-20261110
    resource: conversation://codex/01a1c499-93cd-7290-973a-29e385dff364
    author: human:tang-shaokun
  - id: prompt-extraction-20261110
    resource: conversation://codex/01a1c499-93cd-7290-973a-29e385dff364
    author: process:codex
  - id: owner-mapping-request-20261110
    resource: conversation://codex/01a1c4aa-c569-7930-b295-4388a1668aed
    author: human:tang-shaokun
    title: 四个主题各建立与皮书同层级的完整Team，先整理旧prompt到当前智能体的对应关系
  - id: owner-development-plan-20261110
    resource: conversation://codex/01a1c4aa-c569-7930-b295-4388a1668aed
    author: human:tang-shaokun
    title: 开始四主题开发，先理解write并提供计划，将开发规则写入模块AGENTS.md
  - id: owner-genre-refinement-20261110
    resource: conversation://codex/01a1c4aa-c569-7930-b295-4388a1668aed
    author: human:tang-shaokun
    title: 统一称体裁，专报系列为逻辑划分，当前无示例先不引入Skill，模块规则须逐角色说明Prompt文件与缺失回退
  - id: owner-implementation-request-20261110
    resource: conversation://codex/01a1c4aa-c569-7930-b295-4388a1668aed
    author: human:tang-shaokun
    title: 开始开发四个体裁
  - id: owner-pr-target-20261110
    resource: conversation://codex/01a1c4aa-c569-7930-b295-4388a1668aed
    author: human:tang-shaokun
    title: 本次PR应合并到develop
  - id: owner-merge-request-20261111
    resource: conversation://codex/01a1c4aa-c569-7930-b295-4388a1668aed
    author: human:tang-shaokun
    title: 已获知已实现范围与待修问题后，明确授权合并两份PR
  - id: owner-local-redeploy-20261111
    resource: conversation://codex/01a1c4aa-c569-7930-b295-4388a1668aed
    author: human:tang-shaokun
    title: 重新部署本地，并排查、关闭Celery
  - id: local-redeploy-20261111
    resource: ssh://fayu-dev-tsk/home/tsk/projects/datgs/.dev/zhuanbao-redeploy-20261111/verified-result.json
    author: process:codex
    title: 开发机部署版本、正式构建、页面和API代理检查，Celery关闭状态
  - id: frontend-implementation-20261110
    resource: git://datgs-frontend/bc3f43f08e2a1a635cefefd91d137e71a21aa752
    author: process:codex
    title: 四体裁类型、默认值及创建和恢复的组件行为回归
  - id: frontend-pr-20261110
    resource: https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1411
    author: process:codex
    title: 智能撰写支持四个专报体裁，已合入develop
  - id: frontend-merge-20261111
    resource: git://datgs-frontend/60a8d1b746fed49a331e7550ae90628c2d6fc710
    author: process:codex
    title: 前端PR1411的普通合并提交，已核实远端develop包含来源
  - id: writing-development-plan-20261110
    resource: git://datgs-backend/537b623c1e887a231bd15702c3fb80a8f4de0a3a
    author: agent:jarvis
    title: 实施前的四体裁无专业Skill接入方案与完整角色Prompt路径、回退规则
  - id: backend-implementation-20261110
    resource: git://datgs-backend/dc8ae4605dfcc7d80f62dd09a51b758eb0e6d685
    author: process:codex
    title: 四体裁注册、十二份专业Prompt、现有Team装配与确定性回归
  - id: backend-final-20261111
    resource: git://datgs-backend/4f8b3c8be7373c6f0c40b188a737bcd09472f8e4
    author: process:codex
    title: 同步develop后的最终来源与验收记录，比较分析语义仍未通过
  - id: backend-pr-20261110
    resource: https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/1045
    author: process:codex
    title: 新增四个专报体裁的完整撰写Team，已合入develop
  - id: backend-merge-20261111
    resource: git://datgs-backend/e4cc02370f929b875b21ecde308b3576c8b381fa
    author: process:codex
    title: 后端PR1045的普通合并提交，已核实远端develop包含来源
  - id: current-write-source-20261110
    resource: git://datgs-backend/0bfbadee97df108ae7307ad0cda6f0177d188328
    author: project:datgs-backend
    title: 开发机当前写作角色定义、皮书专属prompt及阶段策略的只读核查
  - id: mapping-analysis-20261110
    resource: conversation://codex/01a1c4aa-c569-7930-b295-4388a1668aed
    author: agent:jarvis
    title: 原始YAML与12份旧prompt复核，区分四类专属模板适配和通用节点复用，迁移建议待本人审阅
---

# 专报系列撰写智能体 Team

## 六体裁决定（2026年11月13日）

汤少坤先要求参照周湘智《论内参型智库报告的撰写策略》重新划分专报，随后明确“那就决定是这6个”：**政策建议、调查研究、形势研判、经验借鉴、事件回应、会议综述**。该决定确认为新的专报体裁方向。[^owner-reclassification-request-20261113][^owner-six-genres-and-routing-20261113]

本人同时要求分析论文中的基本结构、话题确定、文本风格、标题、引言导语、对策及篇幅，提出按体裁、再按维度进行正交路由的组织思路。随后要求纳入论文全部结构模式，并明确具体模式的选择流程。[^owner-six-genres-and-routing-20261113][^owner-all-structures-selection-20261113]

本人进一步纠正：“我要原文原封不动的表述”“这篇论文原文表述的非常好，不需要你 改一个字”。[写作资料](/semantic/concepts/writing/%E5%85%AD%E7%B1%BB%E4%B8%93%E6%8A%A5%E5%86%99%E4%BD%9C%E4%B8%8E%E7%BB%B4%E5%BA%A6%E8%B7%AF%E7%94%B1.md)据此保存论文第2—4节原文，含全部结构模式的适用说明、解释及案例，六体裁与七维度只作查阅索引。此前助手自拟的简化选用条件和模式裁决表述已撤下，未确认为产品规则。原分类讨论及原文入口见[资料调研](/semantic/concepts/writing/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md)。[^owner-verbatim-paper-20261113]

业务实现仍保留旧四体裁，本轮未修改代码。下文的四项描述、Prompt映射和交付记录作为已有实现历史保留。此前无示例时先不接入新体裁Skill的约定，未被本轮知识梳理自动替换。

## 旧四体裁目标与开发阶段

2026-11-10，汤少坤明确：对策建议、比较分析、形势研判、产业研究四个主题各建设一套与皮书同层级的完整撰写 Team，每套覆盖深度调研、写作蓝图等现有写作职责。以此前整理的旧 prompt 为专业内容来源，适配当前架构。调研能力可能直接共用；先整理旧 prompt 到当前具体智能体的对应关系。[^owner-mapping-request-20261110]

随后本人要求理解现有 Write 的开发方式、交付开发计划，并将开发规则写入该模块的 `AGENTS.md`。在澄清体裁及 Skill 边界后，本人明确“开始开发四个体裁”，四项现已完成后端注册、角色 Prompt 与前端接入；最终验证和 PR 状态见下文。[^owner-development-plan-20261110][^owner-implementation-request-20261110]

## 四体裁的产品描述

2026-11-12，汤少坤逐项更正以下描述，并明确要更新 Write 中体裁对应的描述。下表原样保存本人当时表述，供回看旧四体裁定位及已有实现。新的体裁方向见前文六体裁决定。[^owner-genre-descriptions-20261112]

| 体裁 | 本人确认的描述 |
| --- | --- |
| 比较分析 | 紧扣研究目标，系统构建严谨学术路径，科学设计方法论架构，精准辅助项目申报，提升科研产出质量。 |
| 产业研究 | 聚焦特定产业领域，系统分析其运行状况、产业格局与未来走向，辅助相关支持与监管政策的精准制定。 |
| 形势研判 | 聚焦特定产业领域，系统分析其运行状况、产业格局与未来走向，辅助相关支持与监管政策的精准制定。 |
| 对策建议 | 针对特定议题，系统生成兼具可行性与操作性的对策建议，为公共政策的制定与优化提供决策支持。 |

产业研究与形势研判的描述由本人提供为同一段文字，按原文保留。比较分析的新描述聚焦科研设计及项目申报；下文旧 Prompt 的比较对象、差异解释和经验迁移记录保留为历史实施依据。专业 Prompt 仍沿用既有实现，其行为与新描述的对应关系需要另行核对。

本次代码修改位于后端 `app/modules/agent/applications/write/genre_policy.py`，仅更新四条 `description`。来源提交 `4a14f93d`，基线 `develop@dbd6719b`；体裁注册单元测试7项及仓库提交门禁通过。[PR1073](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/1073)已创建并核实目标为 `develop`，2026-11-12核查状态为 `UNDER_REVIEW`，尚未合并或部署。[^genre-description-pr-20261112]

公开分类及指导文档的调查见[专报四体裁与皮书调研](/semantic/concepts/writing/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md)。

## 实现与模块规则

本人本次补充明确：统一称“体裁”；“专报系列”是对四个体裁的逻辑归类。当前四体裁没有示例文本，先不引入体裁 Skill，未来有示例材料后再按需接入。模块 `AGENTS.md` 要列清开发体裁覆盖的子智能体、每个 Prompt 的目录、文件名及缺失回退。[^owner-genre-refinement-20261110]

实现沿用已定方案：对策建议 `counter_measure`、比较分析 `comparative_analysis`、形势研判 `situation_analysis`、产业研究 `industry_research` 分别注册 `genre`，复用 `write` 主控、十个子角色、九阶段及两处用户确认。主控固定使用 `assistants/main/prompts/zh/main.md`，在意图阶段注入所选体裁，四项复用现有专报意图模型。总规划、写作蓝图、主笔三个角色各新增四份完整专业 Prompt，共十二份；其他七个子角色各自沿用本角色的 `general_long_form.md`。蓝图在现有论证架构、全文结构、写作控制中传递专业要求，供下游审验与修订读取。四体裁在 `genre_skills.py` 中映射空元组，数据分析继续按原职责使用 `data-viz`。没有新增系列层或复制四套运行框架。[^writing-development-plan-20261110]

模块文件表覆盖全部十个子角色，专属路径均为 `assistants/subagent/<角色>/prompts/zh/<genre_id>.md`，以精确文件名选择。文件缺失或只有空白时回退到同角色目录的 `general_long_form.md`；主控不参与这一选择，共享层仍单独拼接。皮书除数据分析外九个角色均有 `pishu_report.md`，数据分析使用通用文件。这些是源码核实的当前规则。

前端体裁类型和默认值白名单同步增加四项，容器继续读取后端列表；创建、线程配置、历史筛选、恢复和 fork 保留同一个体裁 ID。旧三个体裁与广州品牌皮书默认、锁定沿用原合同。[^frontend-implementation-20261110]

实际开发位置均在 `fayu-dev-tsk`：后端工作树 `/home/tsk/projects/datgs/worktrees/datgs-backend/zhuanbao-writing-teams`，分支 `user/tangshaokun/zhuanbao-writing-teams`；前端工作树 `/home/tsk/projects/datgs/worktrees/datgs-frontend/zhuanbao-writing-genres`，分支 `user/tangshaokun/zhuanbao-writing-genres`。后端权威文件为：

- `docs/architecture/WRITE_SYSTEM.md`：当前统一写作架构与七体裁接入。
- `docs/follow/ZHUANBAO_WRITING_TEAMS.md`：已实现范围、测试用例、实际验证结果和未验边界。
- `app/modules/agent/applications/write/AGENTS.md`：主控与十个子角色的职责、专属和回退路径、装配与状态合同。

原方案提交 `537b623c` 与独立技术复审保留于 Git 历史；实施后已将架构和验收内容迁入上述正式目录，原设计文档退役。本机旧计划副本只反映实施前方案。

## 验证与交付状态

后端 206 个不同单元场景、71 个不同集成场景通过，覆盖七体裁注册、四体裁与十角色资源装配、空体裁 Skill、意图合同及确认、创建与历史、恢复、fork、旧体裁及阶段权限。普通合并 develop 后，同范围 206 unit 与 71 integration 各一次完整通过。最终十二份资源的选择、回退和渲染 79 项复跑通过；最后同步 `4f4a88ae` 后，正式 Write 能力、语言与 Bundle 装配 15 项复跑通过。79 项和 15 项均属于原 206 项，其他未受影响结果复用此前执行记录。集成环境使用可丢弃 PostgreSQL/Redis；首轮环境超时及三类测试准备问题修复后，对应失败项已复跑通过。[^backend-implementation-20261110][^backend-final-20261111]

前端在 `51759d668`（已同步 `develop@777aa757`）运行九组测试，原六组 101 条加共享事件直接消费者三组 18 条，119/119 通过；`typecheck:write` 在修改前后及该次同步后均有逐项相同的 42 条既有错误，无新增诊断。最终再同步 `47ac377d`，增量仅为审读 queued 状态，无 Write 消费者，复用上述结果。11月10日两次正式构建在编译阶段被系统以 137 终止；11月11日部署时完整构建通过，详见下文。此前浏览器运行时无可用实例，完整页面视觉与交互验收待补。

真实模型回归使用生产角色装配与已配置模型、冻结研究材料，分别运行规划→蓝图→正文。修订后，对策、形势、产业三个同输入样例的关键事实、反证和硬约束人工核对通过：形势保留未知监测状态，产业保留“暂缓采购”。比较分析曾将可比差距直接转成可实现潜力，研究方案已预置这一错误前提；修订总规划后重跑三角色链，再调整蓝图正式确定中心判断的原专业步骤，最后沿用该研究方案重跑蓝图→正文。最终正文 904 可见字符、5 处引用，已消除主要事实越界，生产引用账本核验成功。[^backend-final-20261111]

**比较样例语义验收仍未通过。** 研究方案及蓝图局部仍把候选成因写成已确定共同起作用的因素；蓝图仍由停运推导减排效果，且两处证据索引指错；正文一处远郊通勤事实缺本句引用。追加专业审验草稿后的两次回归均未修复目标问题，草稿已撤回，最终保持十二份专业资源。各轮失败、修法与最终实读结论保存在后端经验及验收文档；线上检索与完整九阶段浏览器联调未执行。[^backend-final-20261111]

本人纠正本次 PR 目标为 `develop`，后于 2026-11-11 明确授权合并。[^owner-pr-target-20261110][^owner-merge-request-20261111] [后端 #1045](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/1045)与[前端 #1411](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1411)已通过正常审阅批准及普通合并入口进入各自 `develop`，平台状态均为 `MERGED`；旧 main PR1044/1408 已关闭。后端来源 `4f8b3c8b`，合并提交 `e4cc0237`；前端来源 `bc3f43f0`，合并提交 `60a8d1b7`，均已核实远端包含来源与合并提交。[^frontend-pr-20261110][^backend-pr-20261110][^frontend-merge-20261111][^backend-merge-20261111]

合并前，后端目标为 `e830f01a`，较此前核验的 `4f4a88ae` 新增连接池 checkout 前健康检查及对应测试；实读增量仅为共享 checkpointer 的连接检查参数，Write 业务及本主题文件没有额外修改。前端目标仍为 `47ac377d`。合并时沿用前述验证结果；比较分析语义及完整流程仍待补验。开发工作树继续保留供后续修订。完整分支约定见[DATGS 开发分支与工作树](/semantic/entities/projects/datgs/development-workflow.md)。[^backend-merge-20261111][^frontend-merge-20261111]

## 11月11日开发机部署与Celery排查

本人随后要求重新部署本地，并排查、关闭 Celery。[^owner-local-redeploy-20261111] 实际更新 `fayu-dev-tsk:/home/tsk/projects/datgs/` 的共享联调环境：后端 `e4cc0237`，API 5006；前端 `60a8d1b7`，页面 5000。停止前核查 Celery 执行中、预取和定时待执行任务均为0，Agent有效运行租约为0，最近15分钟无活跃业务状态；其他活动开发在隔离工作树中进行。[^local-redeploy-20261111]

原后端由 `startup.py --all-api` 拉起全部服务，本机 Celery 相关进程共39个，合计 PSS 约6379.6 MiB。通过原入口优雅关闭后，仅以 API 模式重启；本机 Worker、Beat、Flower 进程数为0，Flower端口5008不再监听。本地统一入口的默认启动方式已同步调整，具体约定见[本机联调启动](/semantic/entities/projects/datgs/development-workflow.md#本机联调启动)。

前端使用现有 `yarn run build` 完成正式构建，本次设置 `NODE_OPTIONS=--max-old-space-size=6144`；仓库构建配置继续跳过类型和lint检查，类型诊断沿用前述记录。保留本地四份环境文件的原始内容，并将原 `.next` 构建保存在开发机 `.dev/zhuanbao-redeploy-20261111/previous-frontend-next` 供回退。新构建 ID 为 `d8GYQmq3XTyxWGYG68yd_`；登录页HTML核对该ID，API `/openapi.json`、登录页与前端API代理均返回200。构建仍有策略模拟页面 `Step5PolicyEval.tsx` 的 `IconBarChart`、`IconShare`、`IconPieChart` 导出警告；核对该组件与部署前一致，保留为既有问题。[^local-redeploy-20261111]

本次完成部署和访问检查，未重新运行模型语义回归或完整九阶段交互验收，比较分析的已知问题继续保留。

下文保留此前旧 Prompt 资产和职责映射；其源码基线是前一轮核查提交。

## 旧 prompt 资产

此前整理范围为对策建议、比较分析、形势研判（旧大纲节点名称为事件影响）、产业研究。本人要求按四个主题建立文件夹，每个文件夹包含标题思路、大纲、撰写三个文件；文件内按“智能体 → 对应 prompt”组织。[^owner-request-20261110]

本人提供的三个来源附件为《【自动撰写】一键生成标题和思路 (1).yml》《【自动撰写】大纲智能体 (1).yml》和《【自动撰写】垂类专家撰写.yml》。原件保留在本次会话附件中。

本轮按本人要求直接保留文件夹和 12 份 Markdown，已删除 ZIP 压缩包。[^owner-request-20261110] 当前本机成果目录为 `/home/Shaokun.Tang/Projects/LifeKernel/tmp/专报系列撰写智能体Prompts-20261110/`。这些是可从原附件重新提取的本地交付文件。[^prompt-extraction-20261110]

提取覆盖每类 13 个 LLM 节点：标题思路 3 个、大纲 4 个、撰写 6 个。按照导出配置的有效 Jinja2 字段保留 prompt 原文、消息装配、变量绑定及输出 Schema。三个阶段中 `situation_analysis` 分别命中“形势研判”“事件影响”“形势研判”；撰写阶段的 `comparative_analysis` 模板原名为“对比分析”。另有宏观信息深度解析和专项调研两类外部工具封装的智能体，本次附件仅含调用配置，内部 prompt 尚缺。[^prompt-extraction-20261110]

本次比对有效 System prompt 原文，发现四类共用 8 种通用节点模板：撰写思路意图识别、信息检索、信息提炼、宏观信息检索、宏观信息甄别、总规划、调研规划、策源。专业差异集中在标题思路、大纲、正文三类模板。每个主题的普通/深度标题节点共用同一专业模板，普通/深度大纲节点也共用同一专业模板；两条分支的输入装配仍有区别。[^mapping-analysis-20261110]

## 迁移前核查的职责基线

映射阶段的核查来源：`fayu-dev-tsk:/home/tsk/projects/datgs/datgs-backend`，提交 `0bfbadee97df108ae7307ad0cda6f0177d188328`。当时只读，以下角色与阶段职责由本次迁移继续复用：[^current-write-source-20261110]

写作意图 → 宏观调研 → 研究方案 → 深度调研 → 证据综合 → 写作蓝图 → 正文撰写 → 正文审验 → 反馈修订。

写作意图与研究方案两处要求用户确认。主控负责意图、委派、阶段提交与交互，子角色负责约定产物。皮书总规划聚焦研究问题、范围、暂定论证和深调方向；证据综合形成研究判断；写作蓝图在调研后确定成文结论、章节论证与具体证据配置。

当前共 1 个主智能体、10 个子角色。下表给出后续适配使用的准确 ID；阶段与角色数量分别统计。

| 当前智能体 ID | 显示名 / 职责 | 当前产出或交接 |
| --- | --- | --- |
| `write` | 智能撰写；主控与写作意图 | `写作意图.json`、用户确认、阶段推进与委派 |
| `write/macro_researcher` | 宏观调研智能体 | `宏观调研报告.md` |
| `write/planner` | 总规划智能体；研究方案 | `研究方案.md` |
| `write/deep_researcher` | 深度调研智能体；协调与派发 | 按方向委派资料调研专家，处理依赖、失败及完成情况 |
| `write/research_specialist` | 资料调研专家 | `深度调研材料/<方向名称>/调研中间材料.md`，按需交接数据索引与 CSV |
| `write/evidence_assessor` | 证据综合智能体 | `调研报告.md` |
| `write/data_analyst` | 数据分析智能体 | `图表/*.png`、发布 URL、来源与口径说明 |
| `write/writing_blueprint` | 写作蓝图智能体 | `写作蓝图.md` |
| `write/writer` | 写作专家 | `草稿/文章.md`，由系统提交为正式正文 |
| `write/reviewer` | 审验专家 | `审读记录.md` |
| `write/revision_reviser` | 正文修订智能体 | 修订 `草稿/文章.md`；用户反馈阶段由系统形成逐项决定的候选 |

主控直接可派发八个子角色；`research_specialist` 由 `deep_researcher` 派发，`data_analyst` 由 `evidence_assessor` 按需派发，实际调用范围还受当前阶段策略限制。

各子角色定义位于 `app/modules/agent/applications/write/assistants/subagent/<角色目录>/definition.py`。九个角色按 `pishu_report` 选择同目录 `prompts/zh/pishu_report.md`；`data_analyst` 当前使用 `prompts/zh/general_long_form.md`。主控使用 `assistants/main/prompts/zh/main.md`。`genre_prompt.py:40` 负责按体裁选择角色 prompt；`stage_service.py:30,99` 维护阶段顺序与两处确认；`workspace_paths.py:7` 维护固定产物路径。皮书总规划的研究方案合同见 `assistants/subagent/planner/prompts/zh/pishu_report.md:135`，蓝图职责与证据配置见 `assistants/subagent/writing_blueprint/prompts/zh/pishu_report.md:24,51`。上述路径均相对当前远程后端仓库。

所核查源码中，既有专报入口为 `neican_brief`，皮书为 `pishu_report`。旧专报入口的角色回退到通用 Prompt，再加载 `special-report-writing`；其问题建议、风险预警、决策比较、经验启示是既有体例。本次四个新体裁的无体裁 Skill 接入遵循上文开发计划。

## 四类专属 prompt 的适配主表

旧版按四主题分别维护的专业内容集中在标题思路、大纲、正文三类模板。本轮的专属 prompt 适配以此表为主；普通与深度分支共用同一专业 System 模板。以下为 Jarvis 基于原文与源码的迁移建议。[^mapping-analysis-20261110]

| 旧版专属专业模板 / 使用节点 | 当前承接角色 | 适配内容 |
| --- | --- | --- |
| 标题思路：直接撰写思路和标题（`17531029624140`）、深度智研（`17668239437460`） | **总规划 `write/planner`** | 四类各自的选题视角、标题构思和研究逻辑，结合宏观调研形成研究方案；用户给定标题和目标由写作意图保留。 |
| 大纲：大纲（`17544802555370`）、深度大纲（`17630381410040`） | **写作蓝图 `write/writing_blueprint`**；分析框架供总规划参考 | 四类篇章结构、章节目标和章节思路。总规划借用分析框架提出待研究问题；蓝图在证据综合之后确定最终章节布局、论证与引用。 |
| 正文：写作（`1765001888785`） | **写作专家 `write/writer`**；质量要求供审验、正文修订使用 | 四类专业文风、论证与篇章要求。旧版按章节任务生成 `task_output_list`，适配为当前整篇成文与文件、引用合同。 |

## 共用旧节点的职责参考

以下 8 种 prompt 在四主题中共用。2026-11-10再次回查原始 YAML，确认信息检索、信息提炼的有效 prompt 直接写在各自 LLM 节点；宏观信息检索、宏观信息甄别通过“【通用】”模板注入。对应原文与四个主题文件中的提取结果一致。它们属于共用资产。[^mapping-analysis-20261110]

本轮对这些节点记录职责去向，默认复用当前架构已有能力；是否借鉴旧规则，以后续任务发现的具体缺口为依据。下表中的对应关系不增加独立角色或四套主题专用 prompt。

| 共用旧节点（LLM 节点 ID） | 当前职责承接 | 复用说明 |
| --- | --- | --- |
| 标题思路 / 撰写思路意图识别（`1753100456574`） | **宏观调研**；输入解析部分供主控参考 | 原文实际产出双语 `query_list`，按篇幅确定检索广度。检索策略归宏观调研；主控整理用户要求时可借鉴主题、范围、篇幅解析。 |
| 大纲 / 信息检索（`1753780499152`） | **宏观调研**；深入取材由资料调研专家承担 | 提取研究思路中的材料需求并设计查询。新宏观阶段以写作意图为输入；已确认方向的专项检索进入深调。 |
| 大纲 / 信息提炼（`1766919379468`） | **宏观调研 / 资料调研专家** | 吸收相关性、权威性、时效性与去重筛选要求。该旧节点仅选择结果索引，其功能属于资料筛选。 |
| 撰写 / 宏观信息检索（`1767768444564`） | **宏观调研** | 全文背景、政策、数据、现状缺口扫描和查询策略，可沿用现有共用角色。 |
| 撰写 / 宏观信息甄别（`1767770546827`） | **宏观调研** | 搜索结果筛选、识别值得阅读全文的来源，归入宏观调研的执行过程。 |
| 撰写 / 总规划（`1754532506747`） | **总规划 + 写作蓝图** | 原文“第一阶段：调研规划”进入研究方案；“第二阶段：撰写规划”的全篇逻辑、章节承接和内容安排进入蓝图。蓝图使用深调后的实际证据重新落实。 |
| 撰写 / 调研规划（`1754567713923`） | **总规划 + 深度调研协调** | 研究方向聚类去重、定义主题、优先级、必答问题、用途与验收要求归总规划；按已确认方向派发、处理执行依赖并汇总完成情况归深调协调。 |
| 撰写 / 策源（`1767064378986`） | **证据综合 + 写作蓝图** | 选取相关、可用素材归证据综合；逐章选择具体证据、安排引用归蓝图。当前证据综合还承担核验、冲突处理与研究判断，迁移时保留现有完整职责。 |

## 缺少内部 prompt 的旧外部工具

| 旧外部工具 / 节点 | 当前功能对应 | 现有材料边界 |
| --- | --- | --- |
| 宏观信息深度解析 `Refine_Information`（`1767773157124`） | 宏观调研；深调阶段的资料调研专家 | 仅有调用参数，缺少内部 prompt；本轮记录阅读全文与材料提取的功能对应。 |
| 专项调研智能体小组 `DeepResearcher`（`1764855165966`） | 深度调研协调 + 资料调研专家 | 仅有调用参数，缺少内部 prompt；本轮记录研究执行的功能对应。 |

旧节点原文入口可从四个主题目录分别回读：[对策建议](../../tmp/专报系列撰写智能体Prompts-20261110/对策建议/)、[比较分析](../../tmp/专报系列撰写智能体Prompts-20261110/比较分析/)、[形势研判（事件影响）](../../tmp/专报系列撰写智能体Prompts-20261110/形势研判（事件影响）/)、[产业研究](../../tmp/专报系列撰写智能体Prompts-20261110/产业研究/)。路径指向此前交付的本机临时目录。`situation_analysis` 在旧大纲中称“事件影响”，标题与正文称“形势研判”；`comparative_analysis` 在旧正文模板中称“对比分析”。

## 当前角色的复用与补充建议

| 当前职责 | 本轮建议 | 依据 |
| --- | --- | --- |
| 主控与写作意图 | 复用阶段编排与用户确认，接入各主题目标 | 旧流程由 Dify 图承担编排，旧“意图识别”节点主要生成查询；现有主控已承担阶段和交互职责。 |
| 宏观调研、深调协调、资料调研专家 | 优先共用当前能力 | 旧四类通用研究模板一致，专业调研要求由研究方案与具体委派传递。后续根据真实任务中观察到的缺口决定是否增加主题规则。 |
| 总规划 | 重点适配四类研究逻辑 | 主要来源为旧标题思路，以及总规划、调研规划中的研究要求。 |
| 证据综合 | 沿用现有综合能力，按四类问题组织发现 | 旧策源提供素材筛选参考，现有角色承担更完整的证据判断。需要观察四类样例，再判断是否补专门规则。 |
| 写作蓝图 | 重点适配四类文章组织与论证方式 | 主要来源为旧大纲与总规划中的撰写规划。 |
| 正文撰写 | 重点适配四类专业写法 | 主要来源为各类旧写作 prompt，并转换为当前整篇成文合同。 |
| 正文审验、正文修订 | 共用当前角色，吸收蓝图传递的专业质量要求 | 本次旧附件中缺少独立审验和修订prompt；比较分析专属审验试验未修复目标问题，已撤回草稿。 |
| 数据分析 | 共用当前按需出图能力 | 旧三份导出未提供独立数据分析角色 prompt，当前可由证据综合按需委派。 |

## 迁入时处理的旧模板预设

四类专业原文保留了部分范文选题、固定篇章和结论倾向。本次已保留研究方法与写作目标，移除这些固定预设，让专业规则按用户当前选题、篇幅和实际证据落实。下表保留迁移依据。[^mapping-analysis-20261110]

| 主题 | 适合迁入的专业逻辑 | 原文中需重新判断的具体预设 |
| --- | --- | --- |
| 对策建议 | 趋势特征 → 突出问题 → 原因机制 → 对策部署，形成问题与建议的对应 | 固定部委分析身份、篇章配比与标题句式；引言仍含“十四五”，正文对图表的限制前后有差异，需按当前任务统一。 |
| 比较分析 | 确定可比对象与口径 → 评估差异 → 分析机制与差距 → 提出启示 | 大纲与正文含“差距即潜力”、国际警戒线和三类国内缺口等预设；标题思路的五模块与实际四块结构也需统一。 |
| 形势研判 | 识别变化或事件 → 分析传导机制 → 判断机遇、风险及影响条件 | 大纲和正文含人口减量化、老龄化选题，且固定引言、积极效应、风险三块；标题思路对模块数量及应对内容的要求存在差异。 |
| 产业研究 | 产业边界、现状、技术、竞争与政策条件 → 机制与路径分析 | 大纲和正文实际围绕新质生产力展开，并写入 8000 字及两个正文部分各约 4000 字等要求；需对齐具体产业与目标篇幅。 |

上述专业逻辑的原文核查位置：对策建议 `标题思路.md:179`、`大纲.md:273`、`撰写.md:812`；比较分析 `标题思路.md:193`、`大纲.md:280`、`撰写.md:809`；形势研判 `标题思路.md:194`、`大纲.md:269`、`撰写.md:788`；产业研究 `标题思路.md:174`、`大纲.md:270`、`撰写.md:791`。文件均位于上列各主题目录。

旧 Prompt 职责映射已落实为上文专业资源与共用角色；代码与质量验证状态以“验证与交付状态”和目标仓库验收记录为准。

[^owner-request-20261110]: 汤少坤在本次会话中的直接要求。
[^prompt-extraction-20261110]: Jarvis 对本次附件的本地解析及交付文件核对结果。
[^owner-mapping-request-20261110]: 汤少坤在当前会话明确提出四套完整 Team，并要求先整理旧 prompt 到现架构的对应关系；调研是否适配保留为待评估判断。
[^current-write-source-20261110]: 2026-11-10只读核查开发机当前写作角色、皮书 prompt、体裁策略与阶段策略；不代表目标环境已完成四类 Team 接入。
[^mapping-analysis-20261110]: Jarvis 对原始 YAML、12份旧文件的有效 System prompt、消息装配与当前源码的职责分析。2026-11-10复核四个检索/筛选节点原文与四主题提取结果一致，并将专属适配主表与共用节点职责参考分别整理。表中的迁移取舍为建议，尚未经汤少坤逐项审阅。

[^owner-development-plan-20261110]: 汤少坤在当前会话直接要求开始四主题开发、先交付开发计划并在模块AGENTS.md沉淀开发规则。
[^writing-development-plan-20261110]: Jarvis基于2026-11-10当时后端main与前端源码核对形成的实施前方案；当前实现与验证状态见本页上文。

[^owner-genre-refinement-20261110]: 汤少坤本次直接纠正术语、系列与体裁关系、当前不需要Skill的范围，并明确模块AGENTS.md需补齐角色开发与Prompt文件、回退规则。
[^owner-implementation-request-20261110]: 汤少坤在当前会话直接要求“开始开发四个体裁”。
[^frontend-implementation-20261110]: 独立前端工作树实现提交及组件行为验证，具体运行记录见后端验收文档。
[^frontend-pr-20261110]: Codeup 前端 PR1411；2026-11-11 已核实状态为 MERGED、目标为 develop；本机部署状态见上文。
[^backend-implementation-20261110]: 开发机独立工作树中的后端功能提交；验收文档记录分轮结果和真实模型行为观察。
[^backend-final-20261111]: 后端最终来源提交中的正式验收文档和经验记录；最终比较样例存在已确认的蓝图语义及正文引用覆盖问题，未标记通过。
[^backend-pr-20261110]: Codeup 后端 PR1045；2026-11-11 已核实状态为 MERGED、目标为 develop；本机部署状态见上文。
[^owner-merge-request-20261111]: 汤少坤在本次会话直接要求“合并进去吧”，承接此前已说明的两份 develop PR 与待修问题。
[^frontend-merge-20261111]: Codeup 合并结果及开发机远端 fetch 核验，来源与合并提交均已包含于 develop。
[^backend-merge-20261111]: Codeup 合并结果、开发机远端 fetch 与合并前目标增量核查；未重跑模型、构建或完整流程验收。
[^owner-local-redeploy-20261111]: 汤少坤在本次会话直接要求重新部署本地，并排查、关闭Celery。
[^local-redeploy-20261111]: 开发机本地部署记录与后续HTTP、HTML构建ID和进程核对；运行日志及环境备份保存在开发机私有的 `.dev/zhuanbao-redeploy-20261111/`，未进入Git。

[^owner-pr-target-20261110]: 汤少坤在本次会话直接指出PR应合并到develop；已核实当前双仓PR实际目标。
[^owner-genre-descriptions-20261112]: 汤少坤在专报与皮书调研会话中直接提供四段描述，并进一步说明更新的是体裁对应描述；本页逐字保留，未将整页标记为人工审阅。
[^genre-description-pr-20261112]: 在开发机独立工作树完成四条描述更新、定向测试、提交及推送；创建结果核实目标develop及来源分支。原共享工作区已有改动保持原样，服务未更新。
