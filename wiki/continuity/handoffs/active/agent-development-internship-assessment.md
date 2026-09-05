---
type: Continuity Handoff
title: Agent 开发能力与大厂实习匹配评估
description: 恢复2026年9月Agent实习求职调研、能力证据边界、候选岗位和毕业到岗信息缺口
tags: [continuity, career, internship, agent, education]
status: stable
sources:
  - id: assessment-request
    resource: conversation://lifekernel/2026-09-05-agent-career-assessment
    author: human:tang-shaokun
  - id: identity
    resource: ../../../identity/tang-shaokun.md
  - id: runtime-record
    resource: datgs-writing-agent-prompts.md
---

# Agent 开发能力与大厂实习匹配评估

## 当前任务与边界

2026年9月5日，汤少坤请求客观评估自身Agent开发能力，并结合学校背景调研BAT等大厂招聘要求、适合岗位及实习薪资；随后明确补充“可以去大厂官网看看”。尚未决定投递、离开现有实习或调整学业安排。

教育与实习事实以[身份页](../../../identity/tang-shaokun.md)为准；对学校和导师的披露遵守[Fayu实习披露边界](../../../decisions/fayu-internship-disclosure-boundary.md)。预计毕业年月、所在校区、可接受城市、最早到岗日期、每周可线下出勤天数和持续月数仍需本人确认，不能从“研一”倒推毕业届。

## 本轮评估：Jarvis的暂定判断，不是本人确认的能力标签

- 现有材料更支持主投Agent应用工程、运行时/平台与研发提效岗位，而不是把大模型训练或研究算法岗作为当前主攻方向。
- [DATGS记录](datgs-writing-agent-prompts.md)包含阶段中间件、确认恢复、权限、正文checkpoint、迁移及回归，也明确记录真实长会话、迁移与前端联调的验收缺口。本轮没有重新连接远端核验运行时源码，不能将历史测试数字视为当前通过结果。
- 本轮直接抽读`projects/okf-retrieval/src/okf_retrieval/core.py`及对应测试，确认索引更新锁、临时库替换、失败保护、访问边界及具体故障断言存在。未运行测试；Git署名与AI辅助产物不能直接证明个人独立设计、编码和调试能力。
- 现场编码、计算机基础、个人贡献边界、规模性能和端到端效果评测仍缺直接证据。建议以设计解释、现场修改和故障定位补证，而不是凭框架数量给出百分位或offer概率。
- 发现检索候选SQL在相关性评分前无排序截取500条；匹配文档超过500时存在漏掉更相关文档的风险，未确认当前数据已触发，未在求职调研中修改代码。

## 2026年9月5日的岗位线索

以下仅为调研快照；公开页面存在不等于仍有招聘名额，后续投递前重新核验。

官网复核结果：本轮能从官方检索正文确认百度具体岗位；阿里单岗只返回页面框架，匿名详情请求403，腾讯校招抓取超时，未取得两家目标实习的官方JD正文。浏览器工具未提供可读操作结果，Kimi WebBridge报告无扩展连接，未登录、投递或尝试绕过权限。因此阿里腾讯的下列内容只保留为第三方候选，不形成“官方已确认在招”的结论。字节、小米和美团也未闭合官方单岗核验。

- [百度官方日常实习列表](https://talent.baidu.com/jobs/list?recommendCode=IX3PB1&recruitType=INTERN)：ACG北京Agent应用开发实习J105397，页面标2026-09-03，涉及提效Agent、知识库、效果评测与状态追踪；未取得明确日薪。
- [阿里广州大模型应用开发实习转载](https://jobs.ultraai.site/jobs/alibaba_campus/internship%3A199905420006)：附[官方岗位199905420006](https://campus-talent.alibaba.com/campus/position/199905420006)，Java/Python、数据结构算法、Agent/RAG；本轮官方单岗正文未闭合，日薪未核实。
- [腾讯微信支付全栈实习转载](https://www.shushuqiuzhi.com/article/181525)：深圳现场、至少3个月、内部AI工具和Agent。汇总页标2026-05-24更新，实时名额及可靠日薪未核实，不能混用同页全职岗位字段。
- [美团北京AI工程师实习](https://www.shixiseng.com/intern/inn_g1ej58orqybc?pcm=pc_SearchList)：子智能体报告平台2026-09-02刷新、300—400元/天，Agentic RAG与业务智能化混合；主智能体复核该页超时，保留为待复核线索，不提升为已独立核验的薪资结论。
- [小米南京Miclaw岗位A13394](https://www.shixiseng.com/intern/inn_iko69x8u2zgn?pcm=pc_SearchList&utm_source=openai)：平台2026-08-12刷新，250—400元/天，硕士、每周5天、3个月；研发提效任务匹配，但深度学习要求不能忽略。
- [字节北京抖音Agent开发实习](https://www.shixiseng.com/intern/inn_pceqm0fghwlg?pcm=pc_SearchList)：平台2026-08-14刷新，500元/天，明确偏TypeScript/React/Vue等前端工程，不应仅按Agent标题判断匹配。
- [淘天杭州AI应用研发实习](https://www.nowcoder.com/jobs/detail/437560?urlSource=sitemap)：400—500元/天、限定2027届暑期，页面明确已结束；只能作职责和历史薪资样本。

平台标价不是公司统一标准或个人offer；按日薪乘20个出勤日只能得到比较用折算额，不是保证月薪或税后收入。

## 下一步

先向本人确认毕业年月、城市与到岗安排，再收窄实时可投清单。若继续评估能力，以一次针对现有项目的设计追问、现场编码及故障分析作为独立能力证据；用户尚未批准启动模拟面试、对外投递或联系招聘方。
