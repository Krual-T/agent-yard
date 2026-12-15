---
type: Note
title: 箴研智能体评测培训
description: 箴研与智谋分角色评测第二版Markdown和HTML已于11月10日按授权仅以压缩包发送陈泽，含12组教学样题
tags: [箴研, 评测, 培训, fayu]
status: stable
sources:
  - id: group-request
    resource: https://applink.feishu.cn/client/chat/open?openChatId=oc_41807918f466da9fb1969f0f54bd2019&position=12184
    author: 陈泽
    title: 2026-11-10 11:34 箴研与知识库开发小组的任务安排
  - id: private-metrics
    resource: https://applink.feishu.cn/client/chat/open?openChatId=oc_3743f6aa8c6fe6bc563fec5dc2a5a850&position=7801
    author: 陈泽
    title: 2026-11-10 13:48 私聊补充的评测维度
  - id: screenshot
    resource: https://applink.feishu.cn/client/chat/open?openChatId=oc_3743f6aa8c6fe6bc563fec5dc2a5a850&position=7802
    author: 陈泽
    title: 智谋与部分外部产品报告质量对比截图
  - id: methodology
    resource: https://www.anthropic.com/research/demystifying-evals-for-ai-agents
    author: Anthropic
    title: Demystifying evals for AI agents
---

# 箴研智能体评测培训

## 已确认的任务范围

2026-11-10，汤少坤要求查看陈泽在飞书开发群和私聊中对这项任务的具体说明。陈泽于11:34在“箴研 & 知识库 开发小组”提出高优事项：请汤少坤设计箴研智能体的评测角度，“培训使用，不需要做出来”，并附上 Anthropic 的智能体评测文章。汤少坤于12:40回复“好的”。[群聊原文](https://applink.feishu.cn/client/chat/open?openChatId=oc_41807918f466da9fb1969f0f54bd2019&position=12184)

13:48私聊中，陈泽举例“执行的成功率、工具调用成功率，或者撰写的效果等等”，随后补充“好像是一个过程的一个结果的”。这些是他给出的方向，具体指标定义和评分规则尚未确定。[私聊原文](https://applink.feishu.cn/client/chat/open?openChatId=oc_3743f6aa8c6fe6bc563fec5dc2a5a850&position=7801)

## 参考材料

- [Anthropic 文章](https://www.anthropic.com/research/demystifying-evals-for-ai-agents)：说明如何定义评测任务、检查执行轨迹与最终成果，并组合代码规则、模型评分和人工评审；研究型智能体部分讨论证据支持、覆盖度和信源质量。
- [陈泽发送的截图](https://applink.feishu.cn/client/chat/open?openChatId=oc_3743f6aa8c6fe6bc563fec5dc2a5a850&position=7802)：标题为“智谋与部分外部产品报告质量对比”，列出研究深度、研究广度、证据质量、过程溯源、成果可用程度、文风与表达六项指标。截图注明三个主题、三次独立评阅平均，以及AI匿名文本评阅；过程溯源仅指文内依据定位，未逐条联网核验事实，未评价原文件排版与平台操作。此处仅记录他发送的参考材料，不将图中得分作为独立核验结论。

## 交付格式与待明确事项

汤少坤于13:53追问“培训使用是指什么”和“产出是用ppt展示吗”。陈泽于14:41明确回复“markdown 吧”；本页此前将交付格式记为待明确，已在本次回看原消息后纠正。HTML交互演示来自汤少坤随后提出的补充要求。培训对象、时长和具体截止时间仍未在已读取消息中明确。[追问入口](https://applink.feishu.cn/client/chat/open?openChatId=oc_3743f6aa8c6fe6bc563fec5dc2a5a850&position=7805) · [陈泽确认Markdown](https://applink.feishu.cn/client/chat/open?openChatId=oc_3743f6aa8c6fe6bc563fec5dc2a5a850&position=7807)

## 设计稿

2026-11-10，汤少坤要求协助设计评测培训内容。已形成[箴研智能体评测设计与培训讲稿](/semantic/entities/projects/datgs/training/zhenyan-agent-evaluation.md)，供本人和陈泽讨论：以任务达成为主结果，分别评价执行过程与成果质量，单列时间和成本；复用团队专报v2.4七维量表、评分卡及真实用户选题，以8月7日陈泽报告的人才数据口径问题作为讲解案例，并提供20分钟、八页的讲解安排。

设计稿中的新增统计口径与专报验收组合属于Jarvis建议，尚未由本人或陈泽确认。本轮未执行评测、未得到产品性能结果。培训受众与具体范围仍待明确；现有选题集引用旧版评分规范，稿内已注明统一采用v2.4。

## HTML演示

2026-11-10，汤少坤明确提出“做些可视化”“用html来演示ppt”。已按八页讲解顺序制作[单文件HTML交互演示](/home/Shaokun.Tang/.codex/visualizations/2026/11/10/01a1c40f-0960-7eb1-8bdc-de56c8b1bb88/zhenyan-evaluation-deck.html)，保存在当前Codex会话的本机可视化目录；可离线打开，含情景切换、执行证据与七维检查点、数据口径错误传播、版本比较示例，以及达成率和费用联动演示，并提供翻页、全屏入口、页面总览和讲者备注。

数值与假设情景均标注为教学示例。JavaScript语法、离线DOM中的导航与交互、264组模拟参数及零达成边界已验证；当时Codex没有可连接的浏览器，实际视觉、窄屏和原生全屏尚未验证。此HTML是本轮展示草稿，受众与最终交付要求仍以陈泽后续答复为准。

## 交付记录

2026-11-10，汤少坤明确要求将Markdown和HTML整理为压缩包并发送给陈泽。已从设计稿整理出独立可读的Markdown讲稿，补齐同包HTML使用方式和参考资料，与八页HTML演示组成[箴研智能体评测培训材料_20261110.zip](/home/Shaokun.Tang/.codex/visualizations/2026/11/10/01a1c40f-0960-7eb1-8bdc-de56c8b1bb88/箴研智能体评测培训材料_20261110.zip)。压缩包约32.7KB，含两个文件；归档完整性、文件内容和包内相对链接已检查。

15:03:30，以汤少坤的工作飞书用户身份将压缩包发送至[与陈泽的私聊](https://applink.feishu.cn/client/chat/open?openChatId=oc_3743f6aa8c6fe6bc563fec5dc2a5a850)，消息ID为`om_x100b601852ef20bcb058208a9792317`。15:04:16补发打开方式、翻页与讲者备注快捷键，并说明次数和费用属于教学示例，消息ID为`om_x100b601851c5dc8ccfc8736721a2648`。两次发送均返回成功；未查询对方已读状态。

## 第二版：按产品和角色回答怎么评测

2026-11-10 15:05，陈泽追问如何评测审验或搜索智能体；15:15进一步要求针对箴研和智谋的不同智能体分别回答。汤少坤此前回复的路线是准备问题、答案和规则，先做二元判定，再扩展到模型评分。[审验和搜索追问](https://applink.feishu.cn/client/chat/open?openChatId=oc_3743f6aa8c6fe6bc563fec5dc2a5a850&position=7811) · [分产品分角色要求](https://applink.feishu.cn/client/chat/open?openChatId=oc_3743f6aa8c6fe6bc563fec5dc2a5a850&position=7813)

汤少坤在制作第二版时要求先交本人审核、暂不发给陈泽，随后明确授权“把材料发给他，不需要发消息”。第二版制作期间遵守暂不外发要求，后续按授权仅发送文件；第一版记录保留在上节。

已将[权威设计稿](/semantic/entities/projects/datgs/training/zhenyan-agent-evaluation.md)更新为第二版：以开发机 DATGS 后端 `c09d1861e902d3f0273943641aabed8d2da2e660` 的角色注册与提示词为核对依据，覆盖箴研检索问答、11个写作角色、5个独立审验入口，以及智谋7个综合政研角色和9个调查研究角色，共35个入口或流程角色评测对象；独立审验的35个专业子角色另按职责归类。代码存在范围与线上启用状态分别表述，本次未运行产品。

第二版包含12组教学样题与审验对照/植错变体，逐项写明输入、预期、规则；搜索重点解释P@k、有限库召回和已知证据覆盖，审验重点解释TP/FP/FN、严重漏报、无错稿误报及修法。样题由Jarvis构造，业务金标和阈值仍待审核。

审核交付物：

- [Markdown审核稿](/home/Shaokun.Tang/.codex/visualizations/2026/11/10/01a1c40f-0960-7eb1-8bdc-de56c8b1bb88/review-v2/箴研与智谋智能体评测方案_审核稿.md)
- [8页HTML交互演示](/home/Shaokun.Tang/.codex/visualizations/2026/11/10/01a1c40f-0960-7eb1-8bdc-de56c8b1bb88/review-v2/箴研与智谋智能体评测演示_审核稿.html)
- [第二版待审核压缩包](/home/Shaokun.Tang/.codex/visualizations/2026/11/10/01a1c40f-0960-7eb1-8bdc-de56c8b1bb88/箴研与智谋智能体评测材料_第二版待审核_20261110.zip)

已检查35个角色选择、93种搜索组合、32种审验组合及翻页/弹窗/相对链接，共733项断言通过。两产品角色映射另经定点只读复核，并修正审验变体缺正文、职责边界、金标推断原因和抽样/编码规则。压缩包包含MD与HTML两个文件，归档完整性及内容一致性通过。当时浏览器连接列表为空，实际视觉、窄屏布局和原生全屏未验证。

### 第二版发送记录

2026-11-10 16:28:57，按汤少坤本轮明确授权，以其工作飞书用户身份向与陈泽的私聊发送了上述第二版压缩包。发送成功，消息ID为`om_x100b60191256b0a8b0966190e88ebcf`，目标会话为`oc_3743f6aa8c6fe6bc563fec5dc2a5a850`。本轮只发送文件，没有附加文字消息；文件沿用已交用户审核的版本及名称，未查询对方已读状态。发送授权不等于陈泽已确认样题、量表或质量阈值。
