---
type: Note
title: DATGS 知识库 v2：11月设计讨论与判断依据
description: DATGS 知识库 v2 面向整个研究空间，承担原 ALGORAG 知识库和 QT 量化库的职责。少坤与陈泽比较构建样例时发现，两种方法都遗漏了三份资料之间的联系，后续选型需要同时考察跨文献理解、证据追溯和成本。
tags:
- datgs
- knowledge-base
- wiki-curation
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/datgs/knowledge-base-v2/design-discussions-2026-11.md
  title: DATGS 知识库 v2：11月设计讨论与判断依据（重写前全文）
- resource: "/episodic/2026/11/23/fayu-weekly.md"
  title: "Fayu 周报：2026-11-23 当周"
- resource: "/semantic/entities/projects/datgs/ai4ss/2026-10-27-product-logic/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md"
  title: "AI4SS 产品逻辑与白色 UI 使用导览"
- resource: "/semantic/methods/independent-judgment.md"
  title: "提问前判断记录"
- resource: "/semantic/concepts/knowledge-systems/weknora-fields.md"
  title: "WeKnora 知识库数据库字段手册"
- resource: "/semantic/entities/projects/datgs/ai4ss/2026-11-04-knowledge-schema/%E7%94%A8%E4%BE%8B%E5%88%86%E6%9E%90.md"
  title: "AI4SS 知识库用例分析与可视化"
- resource: "/semantic/entities/projects/datgs/ai4ss/2026-11-04-knowledge-schema/%E5%AE%9E%E7%8E%B0%E8%AE%BE%E8%AE%A1.md"
  title: "AI4SS知识库用例的API、Service与Repository设计"
- resource: "https://applink.feishu.cn/client/chat/open?openChatId=oc_3743f6aa8c6fe6bc563fec5dc2a5a850"
  title: "11月29日17:42—18:42汤少坤与陈泽的构建样例讨论，正文保留消息ID"
- resource: "git://lifekernel/aaf5d82758f4107231015e9a6c40104963a0b322/wiki/projects/datgs/knowledge-base-v2.md"
  title: "DATGS 知识库 v2：11月设计讨论与判断依据 · original-knowledge-v2-record"
- resource: "conversation://codex/01a1b1d5-c83f-7b62-accd-2cf9977bb5ed"
  title: "2026年11月7日要求连续展示整个流程并用同一示例解释逐步数据结构"
- resource: "conversation://codex/01a19c45-7ec3-7ad0-b9c8-23598e4826ec"
  title: "本人说明"
- resource: "conversation://codex/01a19c54-b967-7403-8e47-6bcd0d781d58"
  title: "本轮说明"
- resource: "conversation://codex/01a1a432-a0c8-7d21-83cb-1cd77ffbccc0"
  title: "本人说明"
- resource: "https://lawftech.feishu.cn/docx/Rtxide0AOoK11SxAfd0crnKhn7f#doxcn5pGotEKCaohkRUhWCNHSUd"
  title: "知识按来源和内容形态组织"
- resource: "https://lawftech.feishu.cn/minutes/obcnxek55yf278zqabe1w198"
  title: "9月9日文献综述"
- resource: "https://lawftech.feishu.cn/minutes/obcncsq3yjpxq7eui5694165"
  title: "9月30日研究报告"
- resource: "https://lawftech.feishu.cn/docx/RBGpdgBPeob8KVxrdd0c9YMKnBe"
  title: "10月26日空间共享"
- resource: "conversation://codex/01a1aad2-8653-7e33-8dfa-4926f70ead4a"
  title: "本人补充"
- resource: "https://lawftech.feishu.cn/docx/Rtxide0AOoK11SxAfd0crnKhn7f"
  title: "DATGS 知识库 v2：数据与 Celery 基础设计"
- resource: "https://lawftech.feishu.cn/docx/Rtxide0AOoK11SxAfd0crnKhn7f#doxcn6w4usNH3ZKLUSBHIXkws4v"
  title: "统一知识库与 Wiki 维护章节"
---

# DATGS 知识库 v2：11月设计讨论与判断依据

### 研究成果怎样回到空间

少坤希望同一研究方向下的项目共享一个知识库。讨论跨多段对话撰写万字报告的场景时，他确认后续研究既需要整篇综述、方案和分析表格，也需要能单独引用的观点、证据和方法。上传文件进入空间资料，选定的 Sandbox 产出可收藏为知识素材。上传和项目对话都能产生 Wiki，Agent 随研究进展维护页面，知识网络展示页面及其联系。收藏后的共享范围、版本关系和自动更新时机在设计阶段尚未定下。

我建议用同一套资料记录管理文本和数据，Wiki 单独维护页面、链接和修订。数据库设计适配 DARPA 的 14 张基础表，任务沿用 DATGS 的 Celery。CSV 和 Excel 保留原件，说明与预览供检索，Agent 按空间授权取用文件，在 Sandbox 选表、清洗和计算，保存实际输入、代码与结果。少坤过去修过不少有问题的 XLSX，考虑让 Agent 按需处理，因而把专项解析留到需求清楚时再做，上传时也省去旧 QT 的强制 Parquet 转换。

### 怎样讲清并核对生成流程

即使交付了六组 29 个用例和 20 组操作契约，少坤仍难看出各环节怎样接起来。我后来用同一份三段 Markdown 贯穿 19 个数据交接点，连续展示模型怎样选页、补出处、合成同 slug 正文和提取双链，标出每步的数据结构与失败停点。示例响应为模拟数据。核对时还发现 DATGS 首版另写了单调用生成器，漏掉 DARPA 已有的长文分层能力。我按少坤要求直接迁入原生成器，完成适配和验证。

### 怎样判断构建方法是否合用

少坤与陈泽看过 Agent 和 MapReduce 样例后，指出两者都没把三个文件联系起来。陈泽认为该次分段独立抽取使内容琐碎，缓存未命中也推高了成本。少坤提出让 Agent 读取全局 Wiki，规模扩大后可试子智能体。陈泽提醒并行写入要处理版本冲突。

少坤确认的对照计划是用同组社科长文比较质量与成本，检查跨文献关联、尾章关键论断和证据定位，再定首版抽取规则与摘要分工，并回归多格式入库和失败续跑，补齐 CSV、Excel 样例。当时尚无对照结果。

[对话《2026年11月7日要求连续展示整个流程并用同一示例解释逐步数据结构》](conversation://codex/01a1b1d5-c83f-7b62-accd-2cf9977bb5ed) · [飞书消息《11月29日17:42—18:42汤少坤与陈泽的构建样例讨论，正文保留消息ID》](https://applink.feishu.cn/client/chat/open?openChatId=oc_3743f6aa8c6fe6bc563fec5dc2a5a850)

延伸阅读　[AI4SS 知识库数据库设计与 DARPA、WeKnora 对照](/semantic/entities/projects/datgs/ai4ss/2026-11-04-knowledge-schema/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md) · [DARPA 知识库数据库字段手册](/semantic/entities/projects/datgs/ai4ss/2026-11-04-knowledge-schema/darpa%E5%AD%97%E6%AE%B5%E6%89%8B%E5%86%8C.md) · [DATGS Wiki 的生成链路、并发与冲突](/semantic/entities/projects/datgs/knowledge-base-v2/wiki-generation-and-concurrency.md) · [DATGS 知识库 v2](/semantic/entities/projects/datgs/knowledge-base-v2.md)

[《DATGS 知识库 v2：11月设计讨论与判断依据》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/datgs/knowledge-base-v2/design-discussions-2026-11.md)
