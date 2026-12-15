---
type: Research Note
title: LLM Wiki 评测基准与知识库导入资料
description: 最新develop核对：开发机后端和前端分别落后15/33个提交，漏了批次归类确认流程；Wiki编译核心无变化。
tags: [llm-wiki, benchmark, knowledge-base, evaluation, ai4ss]
status: draft
generated:
  by: agent:jarvis
  at: "2026-12-15T20:23:57+08:00"
sources:
  - id: owner-goal-20261118
    resource: conversation://codex/01a1eec8-98c1-7cf1-a2bc-99f9802cd30e
    author: human:tang-shaokun
    title: 查找 LLM Wiki benchmark，下载资料后上传空间知识库生成 Wiki
  - id: llm-wiki-code
    resource: https://github.com/WeAgentAI/LLM-Wiki
  - id: llm-wiki-paper
    resource: https://arxiv.org/abs/2605.25480
  - id: wicer
    resource: https://arxiv.org/abs/2605.07068
  - id: ai4ss-develop-sync-check-20261119
    resource: /home/Shaokun.Tang/Downloads/LLM-Wiki-Benchmarks-2026-11-18/ai4ss-develop-sync-check-2026-11-19.json
    author: process:jarvis
    title: 刷新远端develop后的提交差异与陈泽批次归类流程核对
  - id: authtrace
    resource: https://github.com/WeAgentAI/AuthTrace/tree/70c7c92039df16cba48fcfbe83c024a9dde0b40e
  - id: repliqa
    resource: https://huggingface.co/datasets/ServiceNow/repliqa/tree/bc880adc948fd3a70d5f8b2b3a1d1ee90d820dbd
  - id: local-preparation
    resource: /home/Shaokun.Tang/Downloads/LLM-Wiki-Benchmarks-2026-11-18/provenance-and-validation.json
    author: process:jarvis
  - id: ai4ss-import
    resource: http://182.92.185.42:5000/api/research-domains/3fad37d8-7f41-4025-97b1-c3fc414a75f8/knowledge
    author: process:jarvis
  - id: ai4ss-structure-audit-20261119
    resource: /home/Shaokun.Tang/Downloads/LLM-Wiki-Benchmarks-2026-11-18/ai4ss-wiki-structure-audit-2026-11-19.json
    author: process:jarvis
    title: 通过既有Repository只读导出的AuthTrace空间目录与页面元数据
  - id: skos-primer
    resource: https://www.w3.org/TR/skos-primer/
    title: W3C SKOS对名称、别名、层级和关联关系的区分
  - id: agent-use-clarification-20261119
    resource: conversation://codex/01a1eec8-98c1-7cf1-a2bc-99f9802cd30e
    author: human:tang-shaokun
    title: Wiki供Agent使用，要求从整个生产流程分析问题与成因
  - id: ai4ss-agent-causal-evidence-20261119
    resource: /home/Shaokun.Tang/Downloads/LLM-Wiki-Benchmarks-2026-11-18/ai4ss-wiki-agent-cause-evidence-2026-11-19.json
    author: process:jarvis
    title: 09时35分只读页面与历史核验、真实补链函数重放及索引入参检查
---

# LLM Wiki 评测基准与知识库导入资料

2026-11-18，汤少坤希望寻找 LLM Wiki 的 benchmark，下载对应原始资料后导入空间知识库生成 Wiki。本人随后指定在 AI4SS 新建空间，已授权创建空间、导入资料与生成 Wiki。本轮已准备本地资料包，先用 30 篇中文原文验证流程。

## 可复用的公开基准

| 基准或工作 | 输入与评测内容 | 对这次任务的用途 |
| --- | --- | --- |
| [LLM-Wiki](https://github.com/WeAgentAI/LLM-Wiki) | 官方实现配有 HotpotQA、MuSiQue、2WikiMultiHopQA 的下载、原文转 Markdown 和问答 EM/F1 评测入口；论文还评测 AuthTrace | 验证跨文档检索和多跳回答；有现成处理入口 |
| [WiCER](https://arxiv.org/abs/2605.07068) | 使用 RepLiQA 等文档研究编译 Wiki 后的信息损失，并用诊断问题驱动修订 | 检查原始事实、条件和细节在 Wiki 中是否保留 |
| [AuthTrace](https://github.com/WeAgentAI/AuthTrace) | 中文单作者文集，含单篇定位、对照推理、主题综合、历时变化任务，以及来源、证据和参考答案 | 同主题文章之间有联系，适合中文空间的首轮测试 |
| [RepLiQA](https://huggingface.co/datasets/ServiceNow/repliqa) | 17 类主题的虚构参考文档，提供原始 PDF、提取全文和每文档 5 道问答 | 适合验证 PDF 入库、文档整理和细节保留 |

另有 [16 文档的 OKF 生成器社区评测](https://adorosario.github.io/llm-wiki/)，关注单文档生成页的质量、格式及成本；作者明确说明裁判尚未完成人工校准。本轮没有下载它的语料，也未下载 HotpotQA、MuSiQue 和 2WikiMultiHopQA。

## 已准备的资料

本地交付目录：[LLM-Wiki-Benchmarks-2026-11-18](/home/Shaokun.Tang/Downloads/LLM-Wiki-Benchmarks-2026-11-18)。[使用说明](/home/Shaokun.Tang/Downloads/LLM-Wiki-Benchmarks-2026-11-18/README.md)包含导入步骤、生成任务说明、许可和评测方法；[版本与核验记录](/home/Shaokun.Tang/Downloads/LLM-Wiki-Benchmarks-2026-11-18/provenance-and-validation.json)保存来源版本及选样范围。交付文件留在下载目录，供本人导入，不进入 Git。

| 下载包 | 原始资料 | 配套题目 | 建议用途 |
| --- | --- | --- | --- |
| `authtrace-starter30-upload-md.zip` | 30 篇中文 Markdown | 67 题，来源完整且全部证据引文可定位 | 首轮生成与浏览验收 |
| `authtrace-full276-upload-md.zip` | 276 篇中文 Markdown | 770 题的引文可定位筛选版，同时保留官方原始 797 题 | 扩大规模后的问答与证据评测 |
| `repliqa4-starter20-upload-pdf.zip` | 20 份上游原始 PDF；另有对应 Markdown 全文包 | 100 题 | PDF 解析和英文事实保留 |

各包同时提供已解压目录。题目、参考答案、来源映射和官方 AuthTrace 评测脚本放在独立 `evaluation/` 目录，并提供 `evaluation-and-provenance.zip`；这些文件留在被评知识库外。RepLiQA 的 PDF 与 Markdown 是同一组内容，选择一种格式导入。

### AI4SS 导入进度

2026-11-18 22:23，已按本人授权登录 [AI4SS 开发入口](http://182.92.185.42:5000/ai4ss)，新建“LLM Wiki 评测 · AuthTrace”空间（ID：`3fad37d8-7f41-4025-97b1-c3fc414a75f8`），其知识库 ID 为 `abaccc6f-8627-4b31-ab62-47cde5fbf895`。`authtrace-starter30-upload-md/` 的 30 篇文章已全部上传到空间资料目录 `AuthTrace/鲁迅`，67 道评测题与参考答案保留在空间外。

Wiki 自动生成已启用，分块为 800 tokens、10% 重叠。前 29 篇使用新空间默认的 `dashscope/deepseek-v4-pro-0813` 生成。批处理期间发生多次 `knowledge.processing_failed`，部分任务进入自动重试；随后将本空间的 `wiki_config.ingest_batch_size` 设为 `1`，逐篇处理。设置请求虽在客户端超时，回读确认已经保存。配置更新时部分在途任务记录 `knowledge.processing_input_changed`，随后使用新配置重试。

截至 23:54，29 篇处理完成，`16_067_后记.md` 仍在生成。这篇原文累计发生 6 次 Wiki 失败，接口返回通用错误码 `knowledge.processing_failed`。23:16 左右将这个测试空间的 Wiki 专用模型切换为现有已配置的 `dashscope/qwen3.8-flash`，摘要模型保持原值；23:21—23:41 的一次生成仍然失败。失败达到上限时，系统将资料状态置为 `completed`，同时保留错误记录，该原文的 Wiki 来源覆盖仍为零；整批完整性需要同时核对处理记录和页面来源。

23:43，用同一篇已解析资料发起新任务 `114`：使用 Qwen3.8-flash、`focused` 抽取、每篇最多 8 页，并要求导读控制在 500—800 字、合并重复段落。截至核验时间该任务仍在运行，失败次数为 0。上传的 Markdown 文件共 15,625 字符，短摘要调用约 7.5 秒正常返回；独立脚本复用 24 个解析片段复现生成过程，整篇及分段的候选抽取均达到脚本自设的 60 秒调用限时，诊断进程已结束。原生失败的具体异常仍待进一步定位。本轮使用了不同模型配置，后续正式比较需固定配置另行运行。

全量分页核验取得 330 个 Wiki 页面：摘要 29、概念 159、实体 141、索引 1。来源记录覆盖已完成的 29 篇原文，329 个正文页均有来源引用；“知识索引”为导航页。没有空正文、未知来源 ID 或找不到目标的页面关联。13 个条目引用多篇原文，其中“鲁迅”引用 8 篇、“国联”和“白话文”各引用 3 篇。关系图包含 330 个节点、2,324 条关系，返回结果未截断。

本地[导入验收记录](/home/Shaokun.Tang/Downloads/LLM-Wiki-Benchmarks-2026-11-18/ai4ss-import-result.json)保存核验时间、生成配置和页面元数据；[原文与 AI4SS 资料 ID 映射](/home/Shaokun.Tang/Downloads/LLM-Wiki-Benchmarks-2026-11-18/evaluation/ai4ss-authtrace-starter30-source-map.json)用于后续将评测证据对应到实际入库资料。

浏览与内容抽查发现两个现象：原文派生页 `knowledge/5243988b-52df-4f47-b8be-e73688d2141c` 的“上上下下，已经提倡多年；此刻不过是竖起旗帜的时候。”在原文出现 1 次、生成页出现 2 次；正文中的 `[[slug|标题]]` 双链标记在当前界面直接显示成文本。页末关联按钮仍可跳转，来源区提供原件下载。本轮记录原生生成结果，尚未运行 67 题正式评测。

### 11月19日目录结构审阅

01:01，通过既有 Repository 方法、强制只读的数据库连接复核该空间：仍有 330 个已发布页面、59 个文件夹和 13 个一级分类，文件夹最深 2 层。29 篇文章导读与知识索引散放在根目录，其余 300 个实体或概念页归入分类。来源仍覆盖 29 篇原文；《后记》的任务 `114` 留存为 `running`、失败次数 1、资料状态 `finalizing`。当时开发服务已停服，参见 [DATGS 开发服务状态](/semantic/entities/projects/datgs/development-workflow.md)，后续生成需待服务恢复。

当时按人的目录浏览作出结构判断：分类口径混杂，人物分散到多个主题目录，艺术理论与艺术观念边界重叠；10 个叶子目录仅含 1 页，其中“文学/文学起源/文学的起源”层级缺少额外分组作用。唯一知识索引仅列文字起源、旧形式与新艺术、文本叙事与翻译三个主题，共 28 个出链，女性与节烈、文学论争等主题缺少总览入口。本人随后明确 Wiki 供 Agent 使用，后续分析与优先级见下节。

正文抽查确认两类身份错误：木刻作品《牺牲》被归入“鲁迅著作/相关人物”，且普通词“牺牲”也误链到作品；“日本帝国主义”的别名含“日本”，“狮虎式教育”的别名含“牛羊式教育”，均扩大了页面实际指代范围。应纠正归类与错误别名，并按具体语境清理链接。文章《“以夷制夷”》与政治修辞概念“以夷制夷”则应分别保留。

已有 13 个实体或概念页包含多篇来源，“白话文”主体综合 3 篇原文，是可复用的跨篇组织样例；当前综合页、对比页均为 0。当时提出了按“导览与专题、文章导读、知识条目”重组的候选，后续按 Agent 的实际消费路径调整了优先级。本轮只交付结构分析，没有修改 AI4SS 页面或目录，也未运行 67 题问答评测。[完整目录与审阅报告](/home/Shaokun.Tang/Downloads/LLM-Wiki-Benchmarks-2026-11-18/ai4ss-wiki-directory-2026-11-19.md)包含全部 59 个文件夹与 330 个页面。

### 11月19日按Agent用途核对因果

本人明确本空间 Wiki 供 Agent 使用，要求分析问题、原因及原因产生问题的机制。09:35 再次通过强制只读连接核对 330 页和四个对象的历史；源码位于开发机 `datgs-backend` 的 `develop@87833f0`。未启动服务、修改 AI4SS 或调用生成模型。

已确认语义关系错误：日本帝国主义第一版就含“日本”别名；现有补链函数按唯一标题或别名做字面匹配，使用全部现有页重放“日本的假名”，得到 `[[entity/japanese-imperialism|日本]]的假名`，仅移除该别名后误链消失。“牺牲抒写的自由”也被补链到木刻作品，触发点是多义标题。狮虎式教育的别名含牛羊式教育；“专化”页还出现两处 `[[entity/cangjie|鲁迅]]`。候选别名缺少同一指代校验，合并时累积保留；正文清理验证目标存在，未验证当前语境和链接标签的指代，使错误进入出入链，Agent 沿链扩展或用别名定位时会取得错误候选。

历史版本确认索引更新丢失旧主题：第1、2版包含伦理与女性批判，第3版变为文字起源，第4版保留三个主题而未恢复女性伦理。finalize 用受限旧导读与最多30项本批变化重写索引，有旧导读时不提供全量文章摘要；旧主题遗漏后，后续输入继续依赖这个有缺口的导读，缺少覆盖检查。当前“鲁迅”页正文综合8篇来源，摘要却只介绍《我要骗人》，同样需要核对增量摘要对整页的覆盖。

Agent 的 Wiki 搜索跨目录匹配标题、别名、slug、摘要与正文，目录未参与排名，目录整理优先级下调。默认列表返回50页全量字段：本次前50页正文约2.5万字符，含重复来源元数据的序列化载荷约27.3万字符；可能增加阅读负担，或触发既有上下文归档后回读。原件的 Chunk 检索、分块阅读与只读文件路径独立存在，回退由 Agent 主动选择。

自动生成流程按每篇抽实体和概念，再按对象身份合并，没有独立生成跨篇对比或历时综合的阶段，这解释了综合页与对比页为0；已有13个多来源条目可供复用。跨篇任务效果待现有评测题验证。处理优先级调整为语义关系纠错、增量覆盖保留、列表按需返回；[完整因果分析与源码位置](/home/Shaokun.Tang/Downloads/LLM-Wiki-Benchmarks-2026-11-18/ai4ss-wiki-agent-causal-analysis-2026-11-19.md)记录了真实坏例子、重放和影响边界。

本人进一步要求从整个 Wiki 生产流程思考原因，避免停留在细节缺陷。基于同一批源码和产物的整体判断：生产单位以单篇资料和单个对象为主，先抽取再按对象合并、分类、写页、补链与更新索引；现有复用步骤未承担持续重审全库知识结构的职责。早期抽取决定后续知识单位，旧名称、目录与生成文本成为新一轮依据，局部错误和压缩遗漏因此可能延续。自动路径的完成条件偏向处理、保存与来源可定位，缺少 Agent 任务结果驱动的语义验收和回源修订闭环。建议在分批生成后持续做全库整合，用任务检查覆盖与关系，并定向回源修订；这一架构判断与已经验证的具体坏例子分别记录，正式问答效果仍待评测。报告已补入全流程分析；[WiCER](https://arxiv.org/abs/2605.07068)提供了知识编译、诊断评测、定向修订的相关方法。

### 11月19日核对最新develop：补入批次归类确认阶段

10:40，本人反馈陈泽已修改相关逻辑，要求核对是否未同步最新 `develop`。在开发机两个主仓库执行 `git fetch origin develop` 后确认：后端本地 `87833f06` 落后远端 `4bca9277` 15 个提交，前端本地 `a0a634c3` 落后远端 `a15db1b2` 33 个提交，均无本地领先提交。后端工作区干净；前端已有 `.env.local`、`.env.production` 修改，保留原样。本轮仅刷新远端引用并读取差异，未合入、启动服务或重跑生成。

后端漏掉了陈泽的 `d7f296cf`（11月18日14:02，`feat(ai4ss): add upload batches and content-based classification approval`），经 `d656bd29` 于14:19合入 `develop`，晚于此前12:16的开发机重部署。前端配套提交为 `10ec2ac45`，另有知识网络可视化相关改动。上一轮源码分析没有刷新远端引用，把旧的 `origin/develop` 作为当前基线，因而漏看了新增流程。

新版上传批次路径为：逐份解析并分段理解全文 → 等待该批解析终态 → 结合研究空间、同批资料及已有资料目录统一提出归类建议 → 用户确认 → 入队 Wiki/索引生成。全文理解保留字面证据，目录建议失败时等待人工处理；确认前不发布该资料的 Wiki 或搜索索引。相关实现见远端版本的 `classification.py`、`processing_service.py`、`repositories/ingest_repository.py` 及 `repositories/knowledge_repository.py`。

据此修正上一轮全流程描述：新版已增加批次级资料理解、统一归类与人工确认，生产流程应包含这些阶段。其后 Wiki 的候选抽取、身份合并、Wiki目录规划、补链、索引更新及 Agent 消费代码在这次新增提交中均无变化；上述语义误链、增量覆盖和任务驱动修订的判断仍对应这些编译与使用环节。资料目录建议与 Wiki 条目目录分别规划，当前330页产物尚未按新增路径重跑；新增流程的质量仍待实际生成与任务验收。[版本与差异证据](/home/Shaokun.Tang/Downloads/LLM-Wiki-Benchmarks-2026-11-18/ai4ss-develop-sync-check-2026-11-19.json)。

13:04继续刷新远端，仍为 `4bca9277`，核对目录创建与增长行为。资料目录在确认归类时写入原件的 `folder_path`，前端按路径拆出文件夹树。Wiki 条目目录由模型根据新条目的名称、简述和已有路径规划，保存时逐层复用同父同名目录，缺失层级自动创建，最多3层；实体、概念自动归类，文章导读与索引不走该自动归类分支。另有人工创建、改名和移动目录及移动页面的接口。

当前没有按同目录页数、主题复杂度或定时触发的 Wiki 目录重整。`wiki_generation.py:611` 在分类时跳过已有目录的页面，`:865` 保留它们的原路径；`repositories/wiki_repository.py:1279` 对已有目录的页面直接跳过自动归类，三处共同使原位置持续保留。`taxonomy` 中的60是模型调用分批大小，未用作目录容量阈值。finalize 负责补链与短索引，并在资料任务处理完成后清理受影响的空目录；它未承担拆分过大目录、合并近义目录或重分配旧页面的职责。这使目录结构主要随新增条目累积，早期归类缺少自动复审。以上为最新源码与现有测试的只读核对，未运行生成或改变目录。

### AuthTrace 的来源核对

官方整体基准列出 860 篇、2,099 题，当前仓库公开鲁迅的 276 篇全文，其余四位作者提供文件列表。本轮选择鲁迅部分的 797 道题，所有题目的来源文档和证据所属文档都已包含。

本轮将证据引文与对应全文做 Unicode NFKC 归一化，仅保留字母及数字，再检查连续子串：共 2,788 条引文，2,761 条能够定位；770 道题的全部引文可定位，另 27 道题各有一条引文待复核。筛选条件只表示引文与来源文本对齐，答案语义和问题合理性仍需另行评估。原始标注保留不改，待复核项单独列出。

30 篇入门语料是本轮选择的自定义子集，配套 67 题包括单篇定位 52 题、对照推理 6 题、主题综合 6 题、历时变化 3 题。它方便首轮调试，题型分布与官方完整基准不同。TXT 首行转成 Markdown 标题并添加来源元数据，正文保留，文档 ID 可通过映射表追溯。

### RepLiQA 的选样范围

从 `repliqa_4` 的前 100 行去重取得 20 份文档，覆盖 13 个主题，每份 5 题；数据接口没有截断单元格。20 份原始 PDF 均下载成功，并保留数据集自带的提取全文。这次 100 题均可回答，尚未覆盖数据集中的无法回答题。

RepLiQA 含虚构人物、机构与事件，建议放入测试空间。该选样使用官方 QA 标注，选样范围与 WiCER 论文的实验设置不同。公开发布时间也意味着不能对当前模型作“从未见过该数据”的保证。

## 建议的首轮验证

先在独立测试空间导入 AuthTrace 30 篇，观察解析结果、生成时间、页面结构、跨页链接和来源入口。随后从空间外读取 67 道题，检查回答是否覆盖参考要点、是否引用完整证据，并抽查原文的时间、数字、限定条件和分歧是否保留。

判断 Wiki 是否带来改善时，固定原始资料、模型和题目，对比直接基于原件问答与基于 Wiki 问答的效果，记录正确性、证据覆盖、耗时和可获得的成本数据。下载、转换、文件完整性与题目来源已核验；AI4SS 导入与生成的实际进展见上文，尚未运行 67 题正式评测。

AuthTrace 的数据和语料按上游 CC BY-SA 4.0 说明保留署名与许可；RepLiQA 为 ServiceNow 的 CC BY 4.0 数据。完整许可和转换范围随交付包提供。

相关背景：[Agent Wiki Memory 研究脉络](/semantic/concepts/agents/wiki-memory.md)。
