---
type: Note
title: 箴研智能体评测培训
description: 陈泽要的是能讲清箴研和智谋各类智能体怎样评测的培训材料。我按少坤授权把第二版 Markdown 讲稿和八页 HTML 演示打包发给陈泽，覆盖 35 个入口或流程角色和 12 组教学样题。
tags:
- 箴研
- 评测
- 培训
- fayu
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/zhenyan-agent-evaluation.md
  title: 箴研智能体评测培训（重写前全文）
- resource: "https://applink.feishu.cn/client/chat/open?openChatId=oc_41807918f466da9fb1969f0f54bd2019&position=12184"
  title: "2026-11-10 11:34 箴研与知识库开发小组的任务安排"
- resource: "https://applink.feishu.cn/client/chat/open?openChatId=oc_3743f6aa8c6fe6bc563fec5dc2a5a850&position=7801"
  title: "2026-11-10 13:48 私聊补充的评测维度"
- resource: "https://applink.feishu.cn/client/chat/open?openChatId=oc_3743f6aa8c6fe6bc563fec5dc2a5a850&position=7802"
  title: "智谋与部分外部产品报告质量对比截图"
- resource: "https://www.anthropic.com/research/demystifying-evals-for-ai-agents"
  title: "箴研智能体评测培训 · Demystifying evals for AI agents"
- resource: "https://applink.feishu.cn/client/chat/open?openChatId=oc_3743f6aa8c6fe6bc563fec5dc2a5a850&position=7805"
  title: "追问入口"
- resource: "https://applink.feishu.cn/client/chat/open?openChatId=oc_3743f6aa8c6fe6bc563fec5dc2a5a850&position=7807"
  title: "陈泽确认Markdown"
- resource: "https://applink.feishu.cn/client/chat/open?openChatId=oc_3743f6aa8c6fe6bc563fec5dc2a5a850"
  title: "与陈泽的私聊"
- resource: "https://applink.feishu.cn/client/chat/open?openChatId=oc_3743f6aa8c6fe6bc563fec5dc2a5a850&position=7811"
  title: "审验和搜索追问"
- resource: "https://applink.feishu.cn/client/chat/open?openChatId=oc_3743f6aa8c6fe6bc563fec5dc2a5a850&position=7813"
  title: "分产品分角色要求"
---

# 箴研智能体评测培训

## 从任务达成讲到角色怎么评

陈泽在飞书开发群请少坤设计箴研智能体的评测角度，供培训使用，无需实现评测系统。私聊里他举了执行成功率、工具调用成功率和撰写效果，指定用 Markdown。少坤又提出用 HTML 做可视化演示。

我把任务达成作为主结果，分别检查执行过程和成果质量，另列时间与成本。第一版按 20 分钟、八页组织，沿用团队专报 v2.4 七维量表和真实选题，用陈泽提过的人才数据口径问题演示错误怎样传到报告。陈泽发来的产品对比截图采用三个主题、三次独立匿名 AI 评阅的平均分，过程溯源只看文内依据定位，未逐条联网核验。

陈泽随后追问搜索、审验怎样评，并要求区分箴研和智谋。少坤提出先准备问题、答案和规则，做二元判断，再扩展到模型评分。我对照 DATGS 后端 `c09d1861` 的角色注册和提示词，把箴研检索问答、11 个写作角色、5 个独立审验入口，以及智谋 7 个综合政研角色、9 个调查研究角色分别展开。审验内部另有 35 个专业子角色，按职责归类。

第二版的 12 组教学样题逐组给出输入、预期和判定规则。搜索区分 P@k、有限库召回和已知证据覆盖。审验用无错稿和植错稿对照，检查 TP、FP、FN、严重漏报、误报及修法。业务标准答案和阈值仍待审核，未运行产品评测。

少坤先要求留给他审核，随后授权只发文件。我通过他的工作飞书私聊向陈泽发送第二版压缩包，发送成功，未查已读。讲稿与演示的角色选择、交互和链接等 733 项断言通过，实际浏览器画面、窄屏和原生全屏尚未验证。

延伸阅读　[箴研与智谋智能体评测设计与培训讲稿](/semantic/entities/projects/datgs/training/zhenyan-agent-evaluation.md)

[《箴研智能体评测培训》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/zhenyan-agent-evaluation.md)
