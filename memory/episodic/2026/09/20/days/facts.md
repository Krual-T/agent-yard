---
type: Daily Fact Record
title: 2026-09-20 当日事实记录
description: 2026-09-20 固定窗口内飞书可见活动的可追溯事实
tags: [report, daily, personal]
status: stable
generated:
  by: agent:jarvis
  at: "2026-12-15T20:19:16+08:00"
sources:
  - id: manifest
    resource: s3://lifekernel/data/daily_log/2026/09/20/runs/20260921T080650%2B0800/manifest.json?versionId=8f405fec-6316-486c-bb66-d210a12efcc7
  - id: doc-v2-case-1
    resource: s3://lifekernel/data/daily_log/2026/09/20/runs/20260921T080650%2B0800/drafts/doc_%E7%9A%AE%E4%B9%A6_v2_case_1.md
  - id: doc-v2-prompt
    resource: s3://lifekernel/data/daily_log/2026/09/20/runs/20260921T080650%2B0800/drafts/doc_%E7%9A%AE%E4%B9%A6_v2_%E5%86%99%E4%BD%9C%E9%97%AE%E9%A2%98%E8%AF%8A%E6%96%AD%E4%B8%8E_Prompt_%E4%BC%98%E5%8C%96%E5%BB%BA%E8%AE%AE.md
  - id: doc-ai-07
    resource: s3://lifekernel/data/daily_log/2026/09/20/runs/20260921T080650%2B0800/drafts/doc_%E7%9A%AE%E4%B9%A6%E6%A1%88%E4%BE%8B_%E5%85%A8%E7%90%83AI%E6%B2%BB%E7%90%86%E4%B8%8E%E5%A4%A7%E5%9B%BD%E5%8D%9A%E5%BC%88_07_%E6%AD%A3%E6%96%87%E5%88%9D%E7%A8%BF.md
  - id: doc-ai-08
    resource: s3://lifekernel/data/daily_log/2026/09/20/runs/20260921T080650%2B0800/drafts/doc_%E7%9A%AE%E4%B9%A6%E6%A1%88%E4%BE%8B_%E5%85%A8%E7%90%83AI%E6%B2%BB%E7%90%86%E4%B8%8E%E5%A4%A7%E5%9B%BD%E5%8D%9A%E5%BC%88_08_%E6%AD%A3%E6%96%87%E8%BF%94%E4%BF%AE%E7%A8%BF.md
  - id: group-datgs
    resource: s3://lifekernel/data/daily_log/2026/09/20/runs/20260921T080650%2B0800/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md
  - id: p2p-liuyang
    resource: s3://lifekernel/data/daily_log/2026/09/20/runs/20260921T080650%2B0800/drafts/p2p_%E5%88%98%E6%B4%8B.md
  - id: p2p-panquan
    resource: s3://lifekernel/data/daily_log/2026/09/20/runs/20260921T080650%2B0800/drafts/p2p_%E6%BD%98%E5%AD%9D%E6%9D%83.md
  - id: p2p-chenze
    resource: s3://lifekernel/data/daily_log/2026/09/20/runs/20260921T080650%2B0800/drafts/p2p_%E9%99%88%E6%B3%BD.md
  - id: calendar
    resource: s3://lifekernel/data/daily_log/2026/09/20/runs/20260921T080650%2B0800/drafts/calendar.md
  - id: tasks
    resource: s3://lifekernel/data/daily_log/2026/09/20/runs/20260921T080650%2B0800/drafts/tasks.md
  - id: vc
    resource: s3://lifekernel/data/daily_log/2026/09/20/runs/20260921T080650%2B0800/drafts/vc.md
  - id: minutes
    resource: s3://lifekernel/data/daily_log/2026/09/20/runs/20260921T080650%2B0800/drafts/minutes.md
x-lifekernel:
  period: day
  period_id: 2026-09-20
  start: "2026-09-20T08:05:00+08:00"
  end: "2026-09-21T08:05:00+08:00"
  coverage: complete
  profile: periodic-review/v2
  evidence_run: "20260921T080650+0800"
---

# 2026-09-20 当日事实记录

> 时间范围: 2026-09-20 08:05 ~ 2026-09-21 08:05（不含结束时刻，Asia/Shanghai）
> 生成时间: 2026-09-21 08:08

## 主题: 从皮书案例诊断到写作链改造

### 时间线

- **本窗口内** | 飞书云文档 | 汤少坤打开了[皮书 v2 case 1](s3://lifekernel/data/daily_log/2026/09/20/runs/20260921T080650%2B0800/drafts/doc_%E7%9A%AE%E4%B9%A6_v2_case_1.md)、[正文初稿](s3://lifekernel/data/daily_log/2026/09/20/runs/20260921T080650%2B0800/drafts/doc_%E7%9A%AE%E4%B9%A6%E6%A1%88%E4%BE%8B_%E5%85%A8%E7%90%83AI%E6%B2%BB%E7%90%86%E4%B8%8E%E5%A4%A7%E5%9B%BD%E5%8D%9A%E5%BC%88_07_%E6%AD%A3%E6%96%87%E5%88%9D%E7%A8%BF.md)和[正文返修稿](s3://lifekernel/data/daily_log/2026/09/20/runs/20260921T080650%2B0800/drafts/doc_%E7%9A%AE%E4%B9%A6%E6%A1%88%E4%BE%8B_%E5%85%A8%E7%90%83AI%E6%B2%BB%E7%90%86%E4%B8%8E%E5%A4%A7%E5%9B%BD%E5%8D%9A%E5%BC%88_08_%E6%AD%A3%E6%96%87%E8%BF%94%E4%BF%AE%E7%A8%BF.md)。文档操作时间由按小时聚合的搜索命中提供，无法定位到分钟。
- **09-20 10:10** | 飞书云文档 | 汤少坤创建[《皮书 v2 写作问题诊断与 Prompt 优化建议》](s3://lifekernel/data/daily_log/2026/09/20/runs/20260921T080650%2B0800/drafts/doc_%E7%9A%AE%E4%B9%A6_v2_%E5%86%99%E4%BD%9C%E9%97%AE%E9%A2%98%E8%AF%8A%E6%96%AD%E4%B8%8E_Prompt_%E4%BC%98%E5%8C%96%E5%BB%BA%E8%AE%AE.md)。文档将否定表达过多、标题不凝练和中文表达生硬追溯到研究语言、证据综合、写作蓝图、正文与审读返修之间的传播链，提出优先改造第 5—8 步，并明确第 2—4 步的下游交付责任。
- **09-20 23:06** | DATGS 开发组 | 汤少坤分享[“收敛皮书研究写作链与阶段产物交付”PR](s3://lifekernel/data/daily_log/2026/09/20/runs/20260921T080650%2B0800/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)（PR #784），说明写作主、子智能体改用百炼 DeepSeek V4.1 Flash，研究、蓝图与正文交接被收敛，并补充数据分析、PNG 图表交付和阶段产物校验。日报只读取群内链接与说明，未读取代码平台或 Git，不能独立确认代码内容、合并或运行效果。
- **09-21 00:50–00:51** | 与刘洋私聊 | 汤少坤称仍在修改 Prompt，希望当天提交一份皮书 PR，以便下一阶段腾出精力处理 DARPA。[私聊](s3://lifekernel/data/daily_log/2026/09/20/runs/20260921T080650%2B0800/drafts/p2p_%E5%88%98%E6%B4%8B.md)

### 当前状态

- 状态: 皮书问题已从“正文写得不好”被重新定义为跨阶段传播与漏检问题，并形成诊断文档和一份 PR 分享记录；实现及合并状态未由本次证据独立核验。[诊断文档](s3://lifekernel/data/daily_log/2026/09/20/runs/20260921T080650%2B0800/drafts/doc_%E7%9A%AE%E4%B9%A6_v2_%E5%86%99%E4%BD%9C%E9%97%AE%E9%A2%98%E8%AF%8A%E6%96%AD%E4%B8%8E_Prompt_%E4%BC%98%E5%8C%96%E5%BB%BA%E8%AE%AE.md)[开发组](s3://lifekernel/data/daily_log/2026/09/20/runs/20260921T080650%2B0800/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- 结果或产出: 一份将问题、责任阶段、改写方向和验收标准连起来的诊断文档；一份关于统一模型、交接产物和阶段校验的 PR 说明。[诊断文档](s3://lifekernel/data/daily_log/2026/09/20/runs/20260921T080650%2B0800/drafts/doc_%E7%9A%AE%E4%B9%A6_v2_%E5%86%99%E4%BD%9C%E9%97%AE%E9%A2%98%E8%AF%8A%E6%96%AD%E4%B8%8E_Prompt_%E4%BC%98%E5%8C%96%E5%BB%BA%E8%AE%AE.md)[开发组](s3://lifekernel/data/daily_log/2026/09/20/runs/20260921T080650%2B0800/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- 待跟进: 需要用新链路重新生成案例并按诊断文档中的验收项检查相关问题是否实际改善；本窗口没有可独立验证的运行结果。[诊断文档](s3://lifekernel/data/daily_log/2026/09/20/runs/20260921T080650%2B0800/drafts/doc_%E7%9A%AE%E4%B9%A6_v2_%E5%86%99%E4%BD%9C%E9%97%AE%E9%A2%98%E8%AF%8A%E6%96%AD%E4%B8%8E_Prompt_%E4%BC%98%E5%8C%96%E5%BB%BA%E8%AE%AE.md)

## 主题: Dify 模型插件切换成为插入式高优任务

### 时间线

- **09-20 14:38–14:47** | DATGS 开发组 | 陈泽要求将 Dify 的 DeepSeek Pro 切到阿里云组件，并评估统一替换为 DeepSeek V4.1，以利用已有内容审查白名单规避敏感词过滤。汤少坤说明手头同时在处理写作和 DARPA，要求明确优先级；陈泽将该事项定为高优。[开发组](s3://lifekernel/data/daily_log/2026/09/20/runs/20260921T080650%2B0800/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **09-20 16:24** | DATGS 开发组 | 汤少坤分享[“通义插件支持 DeepSeek V4.1 Flash 和 Qwen 3.8 系列”PR](s3://lifekernel/data/daily_log/2026/09/20/runs/20260921T080650%2B0800/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)（PR #7），说明新增模型配置与价格、适配思考参数和结构化输出，并升级插件版本。该完成范围来自本人发布的 PR 摘要，未由本次日报读取代码或调用结果核验。
- **09-20 16:31–17:29** | 与陈泽私聊、DATGS 开发组 | 汤少坤进一步确认写作 Agent 和 DARPA 应使用百炼 DeepSeek Flash，并询问绕过内容审查所需的特殊配置；陈泽指出需在请求头中设置。其间汤少坤报告 V4.1 Flash 出现异常工具调用，随后称把消息角色改为 `user` 后恢复。[私聊](s3://lifekernel/data/daily_log/2026/09/20/runs/20260921T080650%2B0800/drafts/p2p_%E9%99%88%E6%B3%BD.md)[开发组](s3://lifekernel/data/daily_log/2026/09/20/runs/20260921T080650%2B0800/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **09-20 18:30** | DATGS 开发组 | 汤少坤又报告 DeepSeek V4.1 存在语言漂移，并附图；图片内容未转写，影响范围无法从本次文本证据确认。[开发组](s3://lifekernel/data/daily_log/2026/09/20/runs/20260921T080650%2B0800/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)

### 当前状态

- 状态: 插件扩展已有 PR 分享记录，阿里云调用的内容审查配置也获得团队指引；异常工具调用有本人报告的规避方式，但语言漂移仍有可见反馈。[开发组](s3://lifekernel/data/daily_log/2026/09/20/runs/20260921T080650%2B0800/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- 结果或产出: 一份覆盖 DeepSeek V4.1 Flash 与 Qwen 3.8 系列的插件 PR 说明，以及关于内容审查请求头和消息角色的配置线索。[开发组](s3://lifekernel/data/daily_log/2026/09/20/runs/20260921T080650%2B0800/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- 待跟进: 在真实写作与 DARPA 场景中检查语言漂移、工具调用和结构化输出；群聊中的完成声明不能替代运行验证。[开发组](s3://lifekernel/data/daily_log/2026/09/20/runs/20260921T080650%2B0800/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)

## 主题: DARPA/RAG 从代码完成声明转入待跑通阶段

### 时间线

- **09-20 10:34–11:09** | 与刘洋私聊 | 汤少坤称 DARPA 对话前后端已经连通，计划下午开始调试；随后澄清 RAG 尚未跑通，目前只是代码写完、实际状态未知。其计划是在跑通后选取一个主题 PDF，再开始设计对标报告 Skill。[私聊](s3://lifekernel/data/daily_log/2026/09/20/runs/20260921T080650%2B0800/drafts/p2p_%E5%88%98%E6%B4%8B.md)
- **09-20 16:03–16:12** | 与刘洋私聊 | 双方讨论需要向陈泽同步 RAG 方案。汤少坤提到可能采用腾讯方案中的 PostgreSQL 方案，结合 pgvector 与 BM25，但同时明确表示方案尚未确定，并表达任务堆叠带来的烦躁。[私聊](s3://lifekernel/data/daily_log/2026/09/20/runs/20260921T080650%2B0800/drafts/p2p_%E5%88%98%E6%B4%8B.md)
- **09-20 18:01–19:03** | 与刘洋私聊 | 汤少坤称已将原 Go 实现整体重写为 Python，当前只差测试；当刘洋询问测试不理想时是否方便迁回既有 RAG service，汤少坤答复可以参考 DATGS 迁移。以上均为本人陈述，本次日报没有代码或运行证据。[私聊](s3://lifekernel/data/daily_log/2026/09/20/runs/20260921T080650%2B0800/drafts/p2p_%E5%88%98%E6%B4%8B.md)

### 当前状态

- 状态: 对话链路据本人陈述已连通，RAG 代码也有重写完成声明，但运行、检索效果和对标报告产出尚未得到可观察验证；检索架构仍是候选方案。[私聊](s3://lifekernel/data/daily_log/2026/09/20/runs/20260921T080650%2B0800/drafts/p2p_%E5%88%98%E6%B4%8B.md)
- 结果或产出: 形成了先跑通 RAG、再用主题 PDF 设计对标报告 Skill 的推进顺序，并保留迁回既有 RAG service 的退路。[私聊](s3://lifekernel/data/daily_log/2026/09/20/runs/20260921T080650%2B0800/drafts/p2p_%E5%88%98%E6%B4%8B.md)
- 待跟进: 运行并核查 RAG 链路，明确检索架构，再进入对标报告 Skill 设计；前端主题与品牌需求也仍需和陈泽、泊宁对齐。[私聊](s3://lifekernel/data/daily_log/2026/09/20/runs/20260921T080650%2B0800/drafts/p2p_%E5%88%98%E6%B4%8B.md)

## 主题: 任务切换、进食与作息压力延续到午夜

### 时间线

- **09-20 16:10–16:12** | 与刘洋私聊 | 汤少坤直接表达“事情好多”和烦躁，并把当前投入与回报放在一起评价；这是当时的个人感受，不代表形成了离职、加薪或其他决定。[私聊](s3://lifekernel/data/daily_log/2026/09/20/runs/20260921T080650%2B0800/drafts/p2p_%E5%88%98%E6%B4%8B.md)
- **09-20 18:29–19:03** | 与刘洋私聊 | 汤少坤称下午主要在处理写作 Prompt，同时还要处理 Dify 替换，并在 19:03 表示尚未吃饭、准备晚些再继续测试。[私聊](s3://lifekernel/data/daily_log/2026/09/20/runs/20260921T080650%2B0800/drafts/p2p_%E5%88%98%E6%B4%8B.md)
- **09-21 01:17–01:36** | 与刘洋、潘孝权私聊 | 汤少坤讨论团队的深夜工作与人手情况，把自己熬夜解释为“强迫症+爱好”，并提出也许应补一个产品角色；该说法是想法，不是招聘决定或承诺。[刘洋私聊](s3://lifekernel/data/daily_log/2026/09/20/runs/20260921T080650%2B0800/drafts/p2p_%E5%88%98%E6%B4%8B.md)[潘孝权私聊](s3://lifekernel/data/daily_log/2026/09/20/runs/20260921T080650%2B0800/drafts/p2p_%E6%BD%98%E5%AD%9D%E6%9D%83.md)

### 当前状态

- 状态: 工作在写作、插件和 DARPA 三条线之间频繁切换，并延续到凌晨；材料记录了烦躁、延迟进食和晚睡，但没有医疗信息或可量化的工时证据。[私聊](s3://lifekernel/data/daily_log/2026/09/20/runs/20260921T080650%2B0800/drafts/p2p_%E5%88%98%E6%B4%8B.md)
- 待跟进: 已明确希望先收住皮书改造、再把精力转回 DARPA；招聘产品角色仍只是讨论中的想法。[私聊](s3://lifekernel/data/daily_log/2026/09/20/runs/20260921T080650%2B0800/drafts/p2p_%E5%88%98%E6%B4%8B.md)

## 零散事实

- **09-20 20:41** | DATGS 开发组 | 汤少坤确认自己所做的文档解析已支持 DOC 2003；本次证据只有问答陈述，没有实现或运行材料。[开发组](s3://lifekernel/data/daily_log/2026/09/20/runs/20260921T080650%2B0800/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **09-21 00:58–01:14** | DATGS 开发组 | 刘洋报告箴言登录接口出现 504；汤少坤建议检查 Codeup 部署状态，潘孝权随后将问题指向环境变量路径并在 01:14 称已恢复。故障原因和恢复效果是群内陈述，未由日报独立验证。[开发组](s3://lifekernel/data/daily_log/2026/09/20/runs/20260921T080650%2B0800/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)

## 数据覆盖与缺口

- 采集合同下的飞书来源成功封存；项目对话与 DATGS Git 来源处于未发布状态，本日报的 `complete` 只表示已启用来源采集完成，不代表全天生活、代码改动、PR 状态或系统运行均被完整观察。[manifest](s3://lifekernel/data/daily_log/2026/09/20/runs/20260921T080650%2B0800/manifest.json?versionId=8f405fec-6316-486c-bb66-d210a12efcc7)
- 日历、任务、视频会议和妙记草稿均为空，只能说明这些已采渠道没有相应记录。[日历](s3://lifekernel/data/daily_log/2026/09/20/runs/20260921T080650%2B0800/drafts/calendar.md)[任务](s3://lifekernel/data/daily_log/2026/09/20/runs/20260921T080650%2B0800/drafts/tasks.md)[会议](s3://lifekernel/data/daily_log/2026/09/20/runs/20260921T080650%2B0800/drafts/vc.md)[妙记](s3://lifekernel/data/daily_log/2026/09/20/runs/20260921T080650%2B0800/drafts/minutes.md)
- 云文档筛选按小时聚合，无法将打开文档的时间精确到分钟；聊天图片未转写为可核验内容。群聊中的 PR、调试和部署说明属于参与者陈述，日报未访问代码平台、Git 或运行环境进行复核。[manifest](s3://lifekernel/data/daily_log/2026/09/20/runs/20260921T080650%2B0800/manifest.json?versionId=8f405fec-6316-486c-bb66-d210a12efcc7)
