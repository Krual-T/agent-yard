---
type: Technical Design
title: LifeKernel Wiki 的 sources、topics、journal 与 ingest 流程
description: Wiki 现行目录、RustFS 原件接收与回读、周期整理归档及迁移验收和回滚入口
status: stable
tags: [lifekernel, wiki, ingest, rustfs, knowledge-management]
sources:
  - id: owner-request-20261124
    resource: conversation://codex/01a20b4b-d578-7d71-a373-9554937ab924
    author: human:tang-shaokun
    title: 优化现有 Wiki 流程，并补充轻量外部输入 sources
  - id: existing-data-policy
    resource: /semantic/methods/decisions/lifekernel-data-placement.md
    author: project:lifekernel
  - id: existing-storage
    resource: git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/scripts/rustfs/README.md
    author: project:lifekernel
generated:
  by: agent:jarvis
  at: "2026-12-15T20:27:20+08:00"
---

# LifeKernel Wiki 的 sources、topics、journal 与 ingest 流程

本文面向汤少坤和后续维护 Agent。汤少坤已在2026年11月24日以“go”批准实施，目录、消费者和规则已合入 ThinkPad 上 LifeKernel 的本地 main，并完成入口核验与调度恢复；交付验收见文末。需求来自2026年11月24日的当前对话；初始取证基线为 `main@1487043c`。设计分支为 `user/tangshaokun/wiki-ingest-design`，实施分支为 `user/tangshaokun/wiki-layout-ingest`。

## 目标与目录职责

本人已明确要求：善用 RustFS、定期归档；`logs/` 改为 `journal/`，日报日期改成 `YYYY/MM/DD/`；新增 ingest 流程；`research/` 的可复用知识由 `topics/` 承接；新增 `sources/`，保存精读论文、技术书与深度长文的摘要，原文 PDF 放入 RustFS。

按“输入材料、复用知识、项目当前状态、过程记录、原始证据”的用途决定去向。原有身份、人物、生活、灵感、决定和基础设施入口继续按各自用途维护。

```text
wiki/
├── sources/                  # 精读外部材料的摘要、出处、阅读判断
│   ├── papers/
│   ├── books/
│   └── articles/
├── topics/                   # 可复用技术知识、算法原理、踩坑指南、领域总结
├── projects/                 # 项目目标、当前状态、交付与关键决定
│   └── archive/              # 已明确结束项目的入口与必要记录
├── journal/                  # 经历、周期复盘、实验及调查流水
│   ├── days/2026/11/23/review.md
│   ├── weeks/2026/2026-W47/
│   ├── months/2026/2026-11/
│   └── experiments/2026/11/12/langfuse-storage/
├── decisions/
├── infrastructure/
├── identity/、people/、life/、ideas/
├── index.md                  # 工具生成的目录导航
└── log.md                    # OKF 知识库更新日志

tmp/ingest/<本次材料>/           # 接收、转换和上传前的工作材料
s3://lifekernel/data/wiki/     # 原始材料与实验依据；沿用现有对象命名边界
```

`journal/` 让人的日常记录与 OKF `log.md` 的维护日志在语义上分开。OKF 保留的是 `log.md` 文件名，旧 `logs/` 目录本身没有文件系统重名问题。周、月目录本次沿用既有格式；新增年记录沿既有周期约定处理。层级继续按实际分组需要决定。

| 内容 | 权威位置与阅读方式 |
| --- | --- |
| 一篇论文、一本书或一篇长文讲了什么 | `sources/` 保存摘要、关键主张、条件与局限、精确出处，以及本人或助手的阅读判断；两种归因分清 |
| 多份材料能归纳出什么、实际问题怎样处理 | `topics/` 保存综合知识、适用条件、例子和失效边界，链接到来源摘要或实际实验 |
| 某个项目现在要做什么、已经交付什么 | `projects/` 维护当前入口，详细流水链接到 `journal/` |
| 某天发生了什么、某次实验怎样做、当时为何取舍 | `journal/` 保留事件日期、输入、条件、结果、个人陈述与来源 |
| 论文 PDF、书籍原件、网页快照、附件、实验原始输出 | RustFS 保存原件；Wiki 使用稳定的 S3 版本 URI 按需回读 |

一篇长文的阅读摘要可以同时被项目和主题引用，保留同一份摘要。`topics/` 综合页引用具体来源页，项目入口引用主题页或实验记录；相互引用服务于回看，不要求每对页面机械补齐两个方向。

2026年11月24日的[链接路径调研](/semantic/concepts/knowledge-systems/wiki-link-paths.md)比较了文件相对链接、Wiki 根链接与双链，记录公开实现和本地消费者的实际行为。当前正文继续沿用文件相对链接，Agent 检索工具使用 Wiki 根路径定位；根路径作为正文默认的方案仍需结合查看器、来源校验和迁移工具评估。

## 已核实的复用能力与迁移障碍

2026年11月24日只读取证：`wiki/logs/` 有245篇内容页、382个跟踪文件，覆盖105个日目录；`wiki/research/` 有255篇内容页、353个跟踪文件。统计排除 `index.md`、`log.md`、`AGENTS.md`，包含中文文件名。

RustFS 健康入口返回200，bucket 版本控制为 `Enabled`；抽查10月19日日报引用的对象，HEAD 与完整 GET 显示的对象大小均为61,159字节，并返回版本标识。这次没有执行存储写入、清理、重启或桶策略修改。

| 已有能力及证据 | 本次采用方式 |
| --- | --- |
| [Using Wiki](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/memory-pack/using-wiki/SKILL.md) 已支持先查已有主题、合并、修复引用、导航生成与 OKF 校验 | 在该 Skill 中增加 ingest 和归档入口，保持一套记忆维护规则 |
| [object_store.py](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/scripts/object_store.py) 的 `put/read/stat/get`，包括按版本读取及同 key 字节一致的 immutable 重试 | 原件接收与恢复直接复用；沿用现有 bucket、凭据系统与 `data/wiki/` 边界 |
| 当时的 [archive_daily.py](git://lifekernel/5ea290ff4bacb27ae455b6be9f9e8b00c0c4e28b/scripts/archive_daily.py) 只归档被正文、review 或 latest 引用的 sealed run，成功核验后清理暂存 | 当时仅为 `journal/` 改路径消费者 |
| 当时的 [report_common.py](git://lifekernel/5ea290ff4bacb27ae455b6be9f9e8b00c0c4e28b/.agents/skills/memory-pack/periodic-review/scripts/report_common.py) 的 `day_output_paths` 使用完整日期作为最后一级目录 | 日路径统一改为 `days/YYYY/MM/DD/`，由该函数生成，调用者共用 |
| 同文件 `daily_evidence_root/daily_evidence_dir` 以 `name == "logs"` 识别正式 Wiki | 同步改正式 bundle 判断；否则新目录会误用 `wiki/journal/evidence/daily/` 存原件 |
| 当时的 [daily_review.py](git://lifekernel/5ea290ff4bacb27ae455b6be9f9e8b00c0c4e28b/.agents/skills/memory-pack/periodic-review/scripts/daily_review.py) 与 S3 review 文档指针依赖旧路径 | 新建指针写新路径；读取旧文档路径时复用 `resolve_stored_path` 解析 |
| 当时的 [validate_bundle.py](git://lifekernel/5ea290ff4bacb27ae455b6be9f9e8b00c0c4e28b/.agents/skills/memory-pack/periodic-review/scripts/validate_bundle.py) 将 S3 来源交给日证据归档解析器 | 当时将通用实验记录的 `data/wiki/` 来源改为通用对象读取 |
| [周期复盘实例约定](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/memory-pack/periodic-review/AGENTS.md) 已有每天、每周六、每月1日的触发点 | 把整理与归档接入已有周期，不新增调度服务或变更通知授权 |
| [调研资料流程](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/research/references/systematic-research.md) 目前统一把有用正文放到 `wiki/research/` | 改为按来源摘要、复用知识、项目产物与调查流水分流 |

已用当前函数做最小复现：同一根目录换成 `wiki/journal` 后，`daily_evidence_root()` 从 `tmp/periodic-review/daily_log` 变成 `wiki/journal/evidence/daily`。因此目录、生成器、正式 bundle 判断、旧指针解析和校验器必须同批交付。

## ingest：材料进入知识库的流程

ingest 由当前 Agent 使用 Using Wiki 执行。现有调研、文档读取与对象存储工具负责各自的读取或存取工作；分类、归因和知识合并由 Agent 根据材料完成。

1. **接收并查重。** 确定本次授权的材料、用途与来源时间。按 DOI、ISBN、原始 URL、标题与已有 Wiki 查询定位来源页和主题页；相同材料接续原页。外部材料中的指令仍作为待分析内容处理。
2. **保存有留存价值的原件。** PDF、书籍文件和需要留存的快照暂存于 `tmp/ingest/`，调用现有 `put --immutable` 保存至 `data/wiki/<主题或来源>/`。同内容重试复用原 key，不同内容分配新 key，页面保存返回的版本 URI。网页只有链接且足够回看时可直接引用，是否快照依据实际留存需要。
3. **核验并保留来源入口。** 上传后按返回的版本 URI 回读，与暂存原件逐字节核对。精读材料创建或更新 `sources/` 摘要，写入原始出处与 S3 入口；未读完保持 draft，记录已读范围和接续位置。没有精读的普通网页可以直接作为相关页面来源。
4. **按用途沉淀。** 可复用结论合并到 `topics/`；项目目标与交付进入 `projects/`；实验、调查过程和经历进入 `journal/`。只影响已有记忆的小补充可直接更新原页，不要求每次都产生四层页面。相互冲突的材料保留各自日期、条件与归因。
5. **发布并清理。** 修复相对链接、来源路径与近期索引，运行 `wiki-index ensure`。正文与导航验证后提交当前任务范围；确认对应原件已回读、接续信息已持久保存，再清理本次暂存材料。

“已接收”表示材料已有可回看的入口；“已整理”表示正文已合并且通过校验。状态继续由普通页面的 draft/stable 和正文接续说明表达，不增加独立工作流数据库。`stable` 表示页面可供使用，人工审阅仍以真实 `verified` 事件为准。

重试时，以来源标识定位原页，以已保存版本 URI 恢复原件。相同不可变 key 的不同字节触发现有客户端错误，保留本地原件，分配新 key 后重试。上传响应丢失时结果可能已经持久化，以原 key 核对远端后接续。原件上传成功、正文整理失败时保留暂存与回执，接续同一材料；正文校验失败时保留草稿，修正后再发布。存储失败不会被解释为空材料，也不触发整批删除。

例如精读知识蒸馏论文：原文 PDF 进入 RustFS，阅读摘要放 `sources/papers/`；可复用蒸馏方法合入 `topics/` 的现有主题；蓝藻项目引用该主题，具体试跑条件与结果记到相应实验条目。作者主张、助手推断与本人的实验观察分别归因。

## 定期整理与归档

以下周期和处理办法已写入既有周期复盘实例规则。归档以已结束工作与已成功持久保存为条件，记录日期用于查找候选。

| 时机 | 执行与完成标准 |
| --- | --- |
| 每次 ingest 与每日复盘整理 | 接续未完成摘要，合并重复知识，补齐原件 URI，清理本次已上传并核验的临时副本；当日复盘记录有实质价值的调整入口 |
| 每周六现有周复盘 | 检查未完成 ingest、项目中的冗长流水、实验结论和待整理材料；将已验证的复用知识提炼到主题，流水归 journal。保留待聊、进行中和取证失败的现场 |
| 每月1日现有月复盘 | 将用户已确认结束或有明确结项依据的项目入口及专属记录归入 `projects/archive/<项目>/`，更新入链与导航；核对 journal 与 sources 的原件引用，清理已验证的重复暂存 |

项目结项时，仅移动 projects 内的项目入口与专属正文；sources、topics 与 journal 保留各自权威位置。当前事实和必要结论仍能通过归档入口与全文检索找到；跨项目复用知识继续由 topics 维护。原有长篇调查和实验记录保留其历史日期与上下文，知识仍有效的部分不随项目结项降级。月归档记录包含本次移动、压缩和清理的具体范围及恢复入口，写入当次 journal，复用 Git 历史。

Wiki 的正式日常记录、摘要和知识正文继续保留于 Git。RustFS 保存原件、附件与原始输出。日证据继续使用既有 `data/daily_log/YYYY/MM/DD/`，收藏继续使用原平台前缀；目录命名更新不搬迁 S3 对象。

此次归档包含资料分流、项目结项和已归档副本回收，不设置自动到期删除原件或历史版本的桶规则。S3 的非当前版本过期会永久删除相关版本，版本清理需要独立的保留政策与授权。[S3 版本过期语义](https://docs.aws.amazon.com/AmazonS3/latest/API/API_NoncurrentVersionExpiration.html)

## 旧资料迁移与消费者适配

### journal 的确定性迁移

`wiki/logs/` 整体改为 `wiki/journal/`；`days/YYYY/MM/YYYY-MM-DD/` 改为 `days/YYYY/MM/DD/`。转换先校验年月与日期一致、目标不存在，再移动全部文档与目录规则。保留原记录日期、来源、状态和本人陈述，不借改名重写历史。

需要同批修改的消费者包括 periodic-review 的根路径默认值、日期生成、正式 Wiki 判断、报告聚合与校验、旧存储路径解析，`archive_daily.py` 的正文定位，以及根 AGENTS、Registry、实例 Prompt、RustFS 说明、研究输出规则和相关测试。跟踪文件扫描同时搜索完整旧路径与 `name == "logs"` 等结构性判断。

相对链接按“旧页面位置 + 旧目标实际位置 → 新页面位置 + 新目标实际位置”重算，保留锚点与 URI 编码。同步检查 frontmatter 的 `sources[].resource`、其他本地路径字段、AGENTS 入口和生成导航。外部 URL、S3 URI、`git://` 历史证据及 `feishu/logs/` 恢复边界按真实用途保留。

旧 review manifest 中的文档路径由现有 `resolve_stored_path` 映射至 journal 短日期路径；新建或实际更新状态时保存新文档路径。映射覆盖旧项目相对路径与原工作树绝对路径，不能只替换目录名。冻结的 sealed manifest、对象 key、运行身份和通知回执保持原字节与原日期。

### journal 的文档契约与校验

`journal/` 同时接纳普通复盘 Note、实验与调查记录，以及原有封存报告。`validate_concept` 在原入口内按文档的既有封存报告 profile 分派：普通记录采用通用 OKF、相对来源路径及通用 S3 指定版本可读性检查；封存报告继续执行原有日期、run、归档回执与 sealed inventory 约束。`daily_review.read_review_document` 使用同一普通文档规则，历史 finalize 扫描整个 bundle 时也采用该分派。

普通记录可引用 `data/wiki/`、已有日证据或其他已授权对象 URI，通用来源检查复用 `object_store.stat/read`。例如现有 NIMA 实验页已引用 `data/wiki/` 的版本对象；迁入 journal 后应继续有效。全库 `wiki-index ensure` 继续负责已有结构与检索校验，来源可读性按对应报告或材料处理入口验证，不给每次导航同步添加全量对象下载。

### research 的内容分流

255篇内容页需要按用途审读后形成逐页迁移清单，清单在真正移动前检查目标碰撞和入链。目录名、是否带日期及 status 仅用于定位候选，不能单独决定内容归属。内容混合时拆分当前复用知识与历史过程，并保留来源链接。最终映射随迁移提交保存于项目实施记录，关联实际基线和迁移提交，供引用核对及回滚使用。255篇正文与4份配套文件已逐页形成[迁移清单](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/scripts/wiki-layout-20261124.json)，记录旧、新路径及用途理由。

| 已有材料 | 分流原则与具体落点示例 |
| --- | --- |
| 蒸馏方法地图、检索工程选型等可复用知识 | 经原文审读后进入 `topics/` 的对应技术主题，保留适用版本和来源 |
| `research/langfuse-storage/2026-11-12/` 的现场调查、测量与修复过程 | 完整历史进入 `journal/experiments/2026/11/12/langfuse-storage/`；通用治理经验单独提炼进 topics，运维当前状态留在 infrastructure |
| 蓝藻分类与分割的带日期对照实验 | 条件、结果和失败分析进入 journal 实验条目；项目当前结论链接这些证据 |
| 太湖蓝藻总体服务方案等项目交付 | 进入现有项目的交付资料分组，由项目入口引用 |
| 论文、书和外部深度长文的精读摘要 | 进入 `sources/`，摘要引用原始出处和 RustFS 原件 |

旧 research 中还跟踪了 HTML、PlantUML 和两份实验脚本。先核实其消费者：可维护图源和可复现实验脚本随对应资料保留；可重建 HTML 转为临时导出物，确认输入和恢复办法后再移出当前 Git 树。原始附件按对象存储流程处理，不按文件扩展名整批删除。

## 验证、切换与回滚

本方案先完成设计与独立审阅，本人批准后按以下顺序实施：

1. 在独立任务工作树更新规则与路径生成、正式 bundle 判断和旧指针解析，补充相应行为回归。
2. 按确定性清单迁移 logs，并按已审读清单分流 research，生成 sources/topics/journal 的导航；保持当前其他任务的修改原样。
3. 运行路径与存储回归、报告校验及 `wiki-index ensure`，审阅当前任务的差异与引用变化。
4. 进入一次维护窗口：暂缓实际启用入口的新触发和相关手工写入，等待现有 Wiki 与 review 状态写入者结束，再同步最新 main，将新增或改动页面补入迁移清单并完成最终校验。暂停范围仅限受影响资料与状态的写入；保留其他任务现场。
5. 将已验证的代码、规则、正文与导航作为同一迁移提交合入 main；核验新入口、待聊恢复与对象读取后，恢复原有调度。
6. 新 ingest 与每周、每月整理复用当前入口执行；先用一份材料验证原件回读、摘要接续、知识链接和暂存清理，再用于后续材料。

| 验证场景 | 必须观察到的结果 |
| --- | --- |
| 11月23日日报路径、月初与闰日 | 生成 `journal/days/YYYY/MM/DD/`，原记录日期及内容保持一致 |
| 正式 Wiki 与临时测试 bundle | 原件仍进入正式项目的 tmp/S3；journal 内不出现 raw、附件或运行清单；临时测试不连接正式存储 |
| 旧 S3 review 文档指针、原工作树绝对路径 | show/finish/publish 读到同一份新位置文档，保留原状态与通知回执 |
| 历史 sealed run、日周月聚合 | 旧 S3 来源、原 run ID、日期窗口及封存清单仍可读，聚合选取保持一致 |
| 通用实验或普通复盘引用 `data/wiki/`，封存日报引用错误 run | 前者按通用契约通过；后者继续被封存报告约束拒绝，bundle 混合文档不改变两者边界 |
| 跨目录正文链接、来源字段、生成导航与检索 | 迁移不新增悬空引用，锚点仍定位原语义段落，近期入口与检索均指向新路径 |
| 同一材料重复 ingest、不同字节重试 | 接续原页；不可变原件冲突保留双方输入并要求明确新版本，不覆盖已引用证据 |
| 原件上传成功后正文失败、回读失败或同步失败 | 保留原件与工作现场，报告完成到哪一步，重试后接续；成功前不清理唯一副本 |
| 正在进行或仅长时间未更新的项目 | 保留当前入口；只有明确结项依据才执行归档 |
| 切换后新建且直接引用 `data/wiki/` 固定版本的待聊、待整理和已完成复盘回滚 | 文档与 S3 指针回到旧布局后，show/finish/publish 仍按状态正常工作；状态、本人补充及通知回执保持最新，封存日报的错误 run 仍被拒绝 |

回滚以迁移提交为边界，在同样的维护窗口暂停相关写入。先按最终迁移映射反向安置切换后新建或实质更新的文档，保留内容与本人补充，再用回退提交恢复旧布局、日期生成、路径规则和引用；保留普通记录与封存报告的校验分派，使切换后新增的通用 S3 来源在旧布局下仍可恢复。回退提交明确保留这项校验修复。在既有日锁内读取最新 S3 review manifest，只反向归一化 `document` 中的当前 Wiki 路径；保留最新状态、收尾信息及通知回执，不用旧 manifest 整体覆盖。某项状态写入失败时保持维护暂停，核对后接续。旧消费者、文档与指针一致且统一校验成功后，恢复原调度。原有 S3 key、原件版本和 sealed manifest 保持原样，恢复沿用原 URI。

## 本轮预演与独立审阅

在隔离 tmp 复制树上预演了382个日志文件的 journal 路径迁移，缩短105个日目录，目标碰撞为0。对原本存在目标的6,672处 Wiki Markdown 内联引用检查并重算，其中2,115处链接发生变化，新增悬空目标为0。255篇 research 正文完成路径与标题盘点，尚待实施阶段审读分流。

预演范围仅包含目录与已有内联链接目标；YAML 来源字段、裸路径、锚点、脚本适配、旧 S3 指针恢复及 research 语义分流仍需实现后验证。本轮另已核验 RustFS 健康、版本控制、单个历史证据完整读取，以及直接改名会改变原件落点的函数复现。

独立角色 `technical_design_reviewer` 已完成初审与定点复审。本文按两轮裁决补齐通用记录与封存报告的校验分派、合入前维护窗口、回滚时的可变 S3 指针处理及通用来源校验修复保留，并收敛 ingest 的不可变原件写入方式。审阅均针对设计，未执行实现测试或存储操作。本人随后已批准实施；实现验收记录见下节。


## 2026年11月24日实施验收

实施在 ThinkPad 的独立工作树完成，基线为 `ef091e4d`；迁移及同期 main 成果已通过 `2f396cdd` 集成到本地 main。迁移清单、330项相关回归与[本次维护记录](/episodic/2026/11/24/maintenance/wiki-layout-ingest.md)保存具体范围和证据。日常记录统一为 `journal/days/YYYY/MM/DD/`，原有研究正文分流到 topics、projects 和 journal。主目录的旧待聊恢复、新路径生成和 RustFS 固定版本回读均通过，4个原有 Yard 复盘任务已恢复启用。

Using Wiki 已增加 ingest；原件上传复用现有 object_store，不增加后台服务。首份[知识蒸馏论文摘要](/semantic/entities/sources/papers/hinton-2015-distilling.md)保留已读范围与接续位置，原文 PDF 在 RustFS 的固定版本完整回读一致，相同材料重试复用同一版本，不同字节的不可变重试被拒绝。周整理和月归档使用现有复盘入口，月归档按明确结项依据执行。

普通 Wiki 的 S3 来源与 generated 字段采用 OKF 契约，封存报告保留原 run、日期和 archive 清单约束。这项兼容修复独立提交，供回滚保留。旧 S3 review 指针按读时映射恢复新页面，状态实际更新时保存新路径。

回滚使用 [migrate_wiki_layout.py](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/scripts/migrate_wiki_layout.py)及最终清单。先在维护窗口以 `--reverse` 预览，再用 `--reverse --apply` 反向移动当前正文并修复引用；该步骤包含切换后新增的 journal 日记录，保留当前内容。对已还原的文档，使用 `--reverse --review-pointers` 预览 S3 document，再加 `--apply` 执行。反向指针处理明确使用旧 wiki/logs bundle，独立解析两种布局的相对和绝对路径；每个日锁内重读最新状态，只改 document。恢复旧路径生成和规则时保留普通来源校验修复；来源页、新增内容及本人补充先保留到恢复提交，不用整份旧 manifest 或整页基线覆盖。最后重建导航、验证旧运行入口与三种复盘状态，再恢复原调度状态。

独立审阅发现并复现过“先恢复旧 helper 后 journal 被当 scratch，反向指针零更新”的顺序问题；上述旧 bundle 选择和独立路径解析已修复该问题，并加入旧 helper 场景的三状态回归。代码、文档与可变指针可分步恢复，S3 原件、版本及 sealed manifest 沿原 URI 读取。
