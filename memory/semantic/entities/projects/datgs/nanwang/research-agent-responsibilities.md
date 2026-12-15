---
type: Note
title: 南网研究智能体专业职责重构
description: 南网研究智能体重构后，主控和审验仍会把预设论点、证据缺口转成规划限制。台风电网韧性报告的几轮对照中，我仍倾向用原1稿作规划底稿，吸收新版的案例与实施细节。
tags:
- work
- datgs
- nanwang
- prompts
- research
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/datgs/nanwang/research-agent-responsibilities.md
  title: 南网研究智能体专业职责重构（重写前全文）
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/958"
  title: "南网研究智能体专业职责重构"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/954"
  title: "南网研究智能体专业职责重构"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/951"
  title: "南网研究智能体专业职责重构"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/949"
  title: "南网研究智能体专业职责重构"
- resource: "conversation://codex/01a18cb1-551c-71e3-b2f3-72e8c5bd972b"
  title: "南网研究智能体专业职责重构"
- resource: "http://39.107.193.134:4536/nwdec/chat/policy_research?id=e6059cf1-ff6e-4327-b438-685d581df02b"
  title: "南网研究智能体专业职责重构 · `e6059cf1-ff6e-4327-b438-685d581df02b`"
- resource: "http://39.107.193.134:4536/nwdec/chat/policy_research?id=309c5f5e-51d9-4960-ba8c-41075b375589"
  title: "南网研究智能体专业职责重构 · `309c5f5e-51d9-4960-ba8c-41075b375589`"
- resource: "http://39.107.193.134:4536/nwdec/chat/policy_research?id=42bc3ae9-b60a-49fc-9d18-4a15d35630c5"
  title: "南网研究智能体专业职责重构 · `42bc3ae9-b60a-49fc-9d18-4a15d35630c5`"
- resource: "http://39.107.193.134:4536/nwdec/chat/policy_research?id=6c3a5836-731f-4731-868f-ebb46b851664"
  title: "南网研究智能体专业职责重构 · `6c3a5836-731f-4731-868f-ebb46b851664`"
---

# 南网研究智能体专业职责重构

## 研究判断怎样交给专业角色

少坤指出，主控对研究结果影响很大，设计每个智能体时要想清楚对应领域的专家怎样工作。台风报告暴露的问题是，主控提前确定中心论点、排序和缺证处理办法，综合与主笔沿用，审验还会增加统一框架。于是找不到公开黑启动记录，竟成了规划只能采用过程指标的理由。

PR #949、#951、#954 分别重写专业职责、交接要求和委派方法，均已合入 `nanwang/develop` 并部署到 4536。主控从用户目标拆出互补问题，安排并行与依赖，交代用途、材料和交付要求，把已有判断交给下游检验。调研回答完整方向问题，综合解释跨案例差异，数据分析判断指标可比性，主笔负责全文立论和建议，审验独立核查关键事实与推理。新事实要有来源，推断要讲清理由，建议要说明机制、实施条件与代价。

## 台风报告的实际表现

对照题要求分析国内外重大台风的风险传导，服务电网防灾规划，覆盖设备、网架与运行、连锁影响、抢修恢复。各轮复用原请求，运行中未追加引导。PR #951 未触发澄清，#954 中断后收到续写要求，完整对话有差异。

PR #958（`7f984e34`）只将政研和调查主笔切到 `deepseek-v4-pro`，输出上限 65536，主控和调研仍用 Flash、32768。`e6059cf1` 的 Pro 稿比上一轮 Flash 稿集中，返修拆清了受淹、外电中断和油料时限。但波多黎各实际有两条南北走廊和三个环网，文中仍以单走廊立论，约37小时写成24小时，还把长期重建程序用于解释初期复电耗时。32页原生 DOCX、1张表、110条脚注已核对，连同比较结果发给少坤。

排除脚注和引用标签，八组限制词每万正文汉字命中数，原1稿为38.00，#949、#951、#954 分别为7.57、15.16、12.12，Pro 从初稿11.55升至终稿15.43。技术条件也会命中。选底稿时我更看重事实、因果和措施排序，原稿的跨事件趋势、供水归因及加固收益判断也需重审。检验职责改动，先固定材料观察真实委派和返修，看反例能否改变结论，再跑完整报告。

延伸阅读　[DATGS 南网独立开发环境](/semantic/entities/projects/datgs/nanwang/worktree.md)

[《南网研究智能体专业职责重构》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/datgs/nanwang/research-agent-responsibilities.md)
