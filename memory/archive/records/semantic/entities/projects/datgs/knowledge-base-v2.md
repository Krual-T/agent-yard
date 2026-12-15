---
type: Project Note
title: DATGS 知识库 v2
description: 11月24日与陈泽明确分工：少坤优先推进社科知识构建并核查抽取、摘要与格式流程；陈泽负责检索、推理及索引进度显示
tags: [work, datgs, knowledge-base, wiki, ontology]
status: draft
generated:
  by: agent:jarvis
  at: "2026-12-15T20:19:17+08:00"
sources:
  - id: implementation-20261106
    resource: /archive/records/semantic/entities/projects/datgs/knowledge-base-v2/implementation-2026-11-06.md
    author: agent:jarvis
  - id: design-and-owner-feedback
    resource: /semantic/entities/projects/datgs/knowledge-base-v2/design-discussions-2026-11.md
    author: agent:jarvis
  - id: earlier-proposals
    resource: /semantic/entities/projects/datgs/knowledge-base-v2/early-proposals-and-references.md
    author: agent:jarvis
  - id: parity-review-20261109
    resource: /episodic/2026/11/09/reviews/datgs/2026-11-09-knowledge-base-darpa-review.md
    author: agent:jarvis
  - id: owner-acceptance-20261124
    resource: https://applink.feishu.cn/client/chat/open?openChatId=oc_3743f6aa8c6fe6bc563fec5dc2a5a850&position=8065
    title: 11月24日00:17陈泽提出交接AI4SS知识网络，00:20汤少坤回应没问题
  - id: construction-handoff-20261124
    resource: https://lawftech.feishu.cn/minutes/obcne67e27gd7z37s71d49nw
    title: 11月24日10:29—10:45两人会议；读取10:31:30开始的完整13分50秒录制逐字稿
  - id: social-science-proposal-20261124
    resource: https://applink.feishu.cn/client/chat/open?openChatId=oc_3743f6aa8c6fe6bc563fec5dc2a5a850&position=8071
    author: human:tang-shaokun
    title: 11月24日10:24本人发送社科知识组织的六类目录提案
  - id: progress-display-owner-20261124
    resource: https://applink.feishu.cn/client/chat/open?openChatId=oc_3743f6aa8c6fe6bc563fec5dc2a5a850&position=8074
    title: 11月24日10:46陈泽回复上传与Wiki索引状态截图，说明这项由他处理并合PR
  - id: parsing-parity-owner-20261124
    resource: conversation://codex/01a20c6d-60e8-7473-95df-2745b14b5f72
    author: human:tang-shaokun
    title: 本人要求更新最新代码、追查PaddleOCR遗漏，并规划DARPA解析逻辑1:1迁入DATGS
---

# DATGS 知识库 v2

知识库 v2 服务 AI4SS 研究空间：多个项目共享资料与 Wiki，项目中的研究产出可经显式收藏或委托 Agent 维护回到空间。原文件保留格式和来源，Agent 在 Sandbox 中进行 Python/R 分析；空间资料、知识素材与 Wiki 提供相应操作入口。产品定义的演变及本人说明见[设计讨论](/semantic/entities/projects/datgs/knowledge-base-v2/design-discussions-2026-11.md#本人已明确的意向)。

## 当前分工与优先级（2026-11-24）

陈泽在11月24日00:17提出将AI4SS知识网络交给汤少坤完善，本人00:20回应“没问题”。当天10:29—10:45两人继续对齐；录制从10:31:30开始，时长13分50秒。以下时间均相对[录制](https://lawftech.feishu.cn/minutes/obcne67e27gd7z37s71d49nw)。分工依据会议及会前后私聊；随后按本人要求核对了当前源码，实际构建链及HTML入口见[11月24日流程说明](/semantic/entities/projects/datgs/knowledge-base-v2/wiki-generation-and-concurrency.md#当前原文构建链2026-11-24)。

**汤少坤接手知识构建，优先做社科方向的 skill。** 00:06:37陈泽先建议优先优化；00:06:46本人明确偏好先做社科，陈泽随即同意。00:06:57—00:09:16陈泽进一步交接构建环节，本人答应。

| 范围 | 具体问题与工作 | 录制定位 |
| --- | --- | --- |
| 社科知识构建 | 先推进社科方向的skill，具体抽取规则与组织方式继续设计 | 00:05:10—00:06:51 |
| 抽取质量 | 陈泽演示关键实体漏抽、中英文名称混用、知识卡片抽取混乱，交由后续优化处理 | 00:01:54—00:03:43、00:05:10 |
| 摘要职责 | 梳理profile、Wiki摘要及知识卡片摘要的重复与使用场景；陈泽认为存在冲突，具体合并方式尚未确定 | 00:01:54—00:02:58、00:06:57 |
| 文件格式 | 核查实际支持的格式及处理方式，重点看CSV、Excel等数据文件；陈泽对当前支持范围有疑问，要求补齐这一环 | 00:06:57—00:09:16 |
| 整体构建流程 | 通读现有流程，检查资料处理、知识抽取和构建的安排是否合理 | 00:08:57—00:09:16 |

11月24日下午，本人进一步明确要求将DARPA解析逻辑1:1迁入DATGS，并确认开始实施、开工前同步最新代码。资料与知识素材已在开发机独立工作树共用DARPA解析，接入默认Paddle OCR、Office、URL、手动文本、音频配置、图片增强及源分块；真实OCR/模型、长任务恢复、资源权限及前端定向验证通过。既有测试规范问题修复后，正式提交门禁通过；按本人后续要求，前后端已提交推送、创建指向develop的配套PR，并启动开发机环境。11月25日晚，两端PR连同Wiki输出与有限续跑修复已按本人授权快进合入develop，开发机尚未更新到本次合入版。完整实现、PR与验收记录见[解析迁入实施状态](/semantic/entities/projects/datgs/knowledge-base-v2/darpa-parsing-migration-design.md#当前-pr-与-rebase2026-11-25)，实际运行位置见[开发机记录](/semantic/entities/projects/datgs/development-workflow.md#11月24日darpa解析开发环境启动)。资料承接原始文件，知识素材承接收藏的对话选段、笔记与Agent产物，两个入口均保留。此前OCR迁入遗漏及来源提交见[核查记录](/semantic/entities/projects/datgs/knowledge-base-v2/wiki-generation-and-concurrency.md#pdf-ocr的迁入历史2026-11-24核查)。

会前10:24，本人已发出六类组织提案：`sources/`文献与原始资料、`concepts/`构念与概念、`theories/`理论框架、`methods/`研究方法与数据、`claims/`带语境的论断、`debates/`学术争鸣与Gap。提案强调概念多重定义与操作化、论断的样本／地区／年份／证据条件，以及相互矛盾论断对应的研究缺口。该消息作为社科方案输入保存，录制中没有逐项确认六个目录或字段。[本人提案](https://applink.feishu.cn/client/chat/open?openChatId=oc_3743f6aa8c6fe6bc563fec5dc2a5a850&position=8071)

**陈泽负责知识推理与检索设计。** 00:09:42—00:13:43，他说明将补Wiki索引，设计文本分块、文档profile和Wiki卡片三路同时召回，各自可有独立工具，并提供混合检索及quota分配。三路并行的关系已在会上澄清。会后10:46，他回复10:36的上传／Wiki索引状态截图，表示“这个我来弄了”“我早晨合一个PR”；该项指截图中的处理进度与索引状态显示。[会后认领](https://applink.feishu.cn/client/chat/open?openChatId=oc_3743f6aa8c6fe6bc563fec5dc2a5a850&position=8074)

MapReduce在会上作为当前选用方式保留，陈泽给出的理由是长文覆盖和稳定性。数据库接入由本人回顾为后续可扩展方向，当前仍可保留原件、由对话Agent加工；本次没有确定完整数据库兼容的交付范围。会议没有约定汤少坤的明确截止时间。[录制00:04:27—00:04:44、00:07:46—00:09:16](https://lawftech.feishu.cn/minutes/obcne67e27gd7z37s71d49nw)

11月29日继续比较Agent与MapReduce样例，本人指出两种结果都没把三个文件关联起来，提出让Agent读取全局Wiki的设想。当晚确认的下周计划先用同组社科长文比较质量与成本，再定抽取规则及摘要分工，随后回归测试环境和数据格式；尚未确定是否替换构建方式。本人原话、陈泽的解释及计划入口见[29日构建样例讨论](/semantic/entities/projects/datgs/knowledge-base-v2/design-discussions-2026-11.md#构建样例与跨资料关联2026-11-29)。

## 最近已保存的实施记录（截至2026-11-10）

11月9日按本人要求，对照DATGS后端`02cdac4b`、前端`e078949f`与DARPA后端`2c2317f8`完成源码审阅。分层Wiki生成的主要算法已迁入；审阅确认的搜索遗漏、生成引用上限和跨分页链接三项P2，随后按本人要求全部修复，并通过后端PR1017与前端PR1393普通合入`develop`。后端71个独立回归用例、前端25项定向回归与AI4SS类型检查通过，来源、合入提交及验证范围统一见[三项修复交付](/archive/records/semantic/entities/projects/datgs/knowledge-base-v2/implementation-2026-11-06.md#11月9日三项p2修复与合入)。URL、OCR/VLM、部分格式、取消、分块管理和检索配置仍有通用能力差异，完整证据与范围见[能力审阅](/episodic/2026/11/09/reviews/datgs/2026-11-09-knowledge-base-darpa-review.md)。

开发机5006在11月9日21时更新到包含PR1001的版本，API与后台worker检查通过，详见[开发机更新](/archive/records/semantic/entities/projects/datgs/knowledge-base-v2/implementation-2026-11-06.md#11月9日开发机5006更新)。11月10日本人要求合并收藏与连接验活PR并重新部署，5000/5006已更新到各自合并后的`main`，包含上述三项P2的前后端来源提交；实际版本、构建与进程及接口检查统一见[11月10日本机部署](/semantic/entities/projects/datgs/ai4ss/ui/conversation-and-search.md#11月10日合入与本机部署)。本轮未重新调用模型生成Wiki，测试机运行版本没有复验。

截至11月6日23:01已保存的记录，主体前后端 PR 已合入 `develop`，共享5000/5006完成更新，独立5010/5016示例已关闭；任务工作树已回收，旧业务资料尚未迁入。最新部署、来源与合入提交、实际验收及恢复位置统一保存在[11月6日交付记录](/archive/records/semantic/entities/projects/datgs/knowledge-base-v2/implementation-2026-11-06.md#当前实施状态2026-11-06)。本页引用该记录，后续远端状态仍需实时核验。

11月6日，本人上传的太湖蓝藻总体服务方案在索引写入阶段失败；开发机切换到云端 `algorag-22m` 后，该资料已恢复，得到33个可检索分块和10个 Wiki 页面。测试机同步配置后一度被出口 IP 白名单阻断，11月7日23时的只读请求已返回200。原件完整性、故障原因和两机配置见[故障及ES切换](/archive/records/semantic/entities/projects/datgs/knowledge-base-v2/implementation-2026-11-06.md#蓝藻文档故障与es切换2026-11-06)。

11月7日按本人授权，PR998、PR1001已分别普通合并至 `develop`；1001同步目标分支后处理文档与测试冲突，103项组合回归通过。PR998修复了用户名、密码字段被旧settings拒绝的问题，测试机真实配置加载成功，ES使用用户名密码认证、API Key为空。两次合入触发的流水线239、240，当晚因共享数据库已执行、仓库缺少的 `20261107_0001` 审验迁移而在停止服务前阻断。[当晚排查与合入](/archive/records/semantic/entities/projects/datgs/knowledge-base-v2/implementation-2026-11-06.md#env-部署失败排查2026-11-07)

11月8日下午准备公司周报时，只读复核发现后续流水线241、242分别于当日00:52:40、02:03:24结束，均为SUCCESS；242中的测试后端主机部署作业也成功，触发者为陈泽。最新可见状态已更新为部署流水线恢复成功。本轮没有复查实际运行进程、迁移恢复方式或知识库端到端流程，后续业务状态按具体核验确认。[11月8日核验](/archive/records/semantic/entities/projects/datgs/knowledge-base-v2/implementation-2026-11-06.md#11月8日部署流水线恢复)

## 用户怎样完成一次研究

1. 在[共享 AI4SS](http://localhost:5000/login?redirect=%2Fai4ss)进入空间，上传原格式文件并补说明，系统保存原件与资料身份。
2. Celery 解析、分块、建立检索索引并生成 Wiki；资料详情显示处理状态，失败任务可按持久记录重试。
3. 在 Wiki 阅读与追溯来源，或请项目 Agent 按空间和会话授权读取原件，在 Sandbox 中分析；输入、脚本和结果随执行保存。
4. 将有价值的成果、文件或对话选段收藏成知识素材，或明确委托 Agent 整理 Wiki。后台更新保护人工正文，编辑通过版本检查并保留历史。

真实样例已验证原件分析、成果收藏、计算来源与历史下载；连接部署后端的浏览器点击验收仍受工具异常阻断，正式 Artifact 发布也有未通过项。样例范围与具体结果见[交付验收](/archive/records/semantic/entities/projects/datgs/knowledge-base-v2/implementation-2026-11-06.md#当前实施状态2026-11-06)和[入口说明](/archive/records/semantic/entities/projects/datgs/knowledge-base-v2/implementation-2026-11-06.md#共享入口与使用流程)。

## 当前范围与限制

- **兼容真实使用者。** 本人11月6日明确 AI4SS 当前没有使用者，本次发布的兼容性对象是旧 DATGS 客户端。相关旧登录、知识库、量化库、写作、审验、会话和工具按其真实消费者核查；旧 AI4SS 数据迁移沿用其当前优先级。[本人说明与核验](/archive/records/semantic/entities/projects/datgs/knowledge-base-v2/implementation-2026-11-06.md#旧客户端兼容性核查2026-11-06)
- **当前原文构建按11月24日源码理解。** 新链对单份资料分两轮Map，生成共享来源摘要与profile、归组主题，再与全库旧卡规划新建或补证；具备可选的跨来源综述与有证据的关系生成。社科抽取质量及六类组织规则继续设计。当前入口、索引与发布边界见[构建链说明](/semantic/entities/projects/datgs/knowledge-base-v2/wiki-generation-and-concurrency.md#当前原文构建链2026-11-24)。
- **数据文件处理按最新分工推进。** 11月24日交接增加了文件格式支持及CSV／Excel处理方式的核查，见[当前分工](#当前分工与优先级2026-11-24)。保留原件、由Agent按问题加工的历史依据见[取舍与适用条件](/semantic/entities/projects/datgs/knowledge-base-v2/design-discussions-2026-11.md#当前数据库设计与对照2026-11-04)；完整数据库兼容范围仍待确定。

## 设计、复盘方法与历史

| 需要回看什么 | 权威入口 |
| --- | --- |
| 与DARPA的完整能力比较、三项P2问题及审阅时运行快照 | [11月9日能力审阅](/episodic/2026/11/09/reviews/datgs/2026-11-09-knowledge-base-darpa-review.md) |
| 11月24日新原文构建链、动态HTML及早期Wiki生成历史 | [Wiki生成与并发](/semantic/entities/projects/datgs/knowledge-base-v2/wiki-generation-and-concurrency.md) |
| 11月6日主体交付、验收、发布、主题修复、ES恢复及现场位置 | [交付与故障恢复](/archive/records/semantic/entities/projects/datgs/knowledge-base-v2/implementation-2026-11-06.md) |
| 本人定义、原格式分析取舍、设计阅读反馈与6日认可的交付方法 | [11月设计讨论与判断依据](/semantic/entities/projects/datgs/knowledge-base-v2/design-discussions-2026-11.md) |
| 完整数据库与字段、接口、事务和失败恢复设计 | [总设计](/semantic/entities/projects/datgs/ai4ss/2026-11-04-knowledge-schema/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md)、[实现设计](/semantic/entities/projects/datgs/ai4ss/2026-11-04-knowledge-schema/%E5%AE%9E%E7%8E%B0%E8%AE%BE%E8%AE%A1.md) |
| 早期分类、用途模板、本体与目录建议，WeKnora当时源码事实 | [早期提案与外部参考](/semantic/entities/projects/datgs/knowledge-base-v2/early-proposals-and-references.md) |

此前认可的交付改进效果仍待验证：由 Jarvis 先讲通一个实际任务的输入、处理与结果，再将字段和接口关联到各环节；下一次相关复盘观察本人是否仍需反复追问流程如何衔接。[本人认可及验证约定](/semantic/entities/projects/datgs/knowledge-base-v2/design-discussions-2026-11.md#当前数据库设计与对照2026-11-04)
