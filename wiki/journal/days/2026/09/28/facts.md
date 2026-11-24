---
type: Daily Fact Record
title: 2026-09-28 当日事实记录
description: 2026-09-28 固定窗口内飞书可见活动的可追溯事实
tags: [report, daily, personal]
status: stable
generated:
  by: lifekernel-report/2
  at: 2026-09-29T08:09:55+08:00
sources:
  - id: manifest
    resource: s3://lifekernel/data/daily_log/2026/09/28/runs/20260929T080731%2B0800/manifest.json?versionId=92b3dca5-9faa-4f15-b7bf-24c257c3bb3e
  - id: calendar
    resource: s3://lifekernel/data/daily_log/2026/09/28/runs/20260929T080731%2B0800/drafts/calendar.md
  - id: vc
    resource: s3://lifekernel/data/daily_log/2026/09/28/runs/20260929T080731%2B0800/drafts/vc.md
  - id: group-datgs
    resource: s3://lifekernel/data/daily_log/2026/09/28/runs/20260929T080731%2B0800/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md
  - id: group
    resource: s3://lifekernel/data/daily_log/2026/09/28/runs/20260929T080731%2B0800/drafts/group_%E5%BC%80%E5%8F%91%E7%BE%A4.md
  - id: p2p-chen
    resource: s3://lifekernel/data/daily_log/2026/09/28/runs/20260929T080731%2B0800/drafts/p2p_%E9%99%88%E6%B3%BD.md
  - id: p2p-pan
    resource: s3://lifekernel/data/daily_log/2026/09/28/runs/20260929T080731%2B0800/drafts/p2p_%E6%BD%98%E5%AD%9D%E6%9D%83.md
  - id: p2p-jie
    resource: s3://lifekernel/data/daily_log/2026/09/28/runs/20260929T080731%2B0800/drafts/p2p_%E6%8F%AD%E7%86%94%E9%98%B3.md
  - id: doc-darpa
    resource: s3://lifekernel/data/daily_log/2026/09/28/runs/20260929T080731%2B0800/drafts/doc_DARPA_%E9%A1%B9%E7%9B%AE%E6%95%B0%E6%8D%AE%E5%85%A8%E6%99%AF_%E6%A0%B8%E5%BF%83%E5%AE%9E%E4%BD%93_%E5%8E%9F%E5%A7%8B%E6%95%B0%E6%8D%AE%E4%B8%8E%E5%85%B3%E8%81%94%E5%85%B3%E7%B3%BB.md
  - id: doc-darpa-flow
    resource: s3://lifekernel/data/daily_log/2026/09/28/runs/20260929T080731%2B0800/drafts/doc_Untitled_document.md
  - id: doc-release
    resource: s3://lifekernel/data/daily_log/2026/09/28/runs/20260929T080731%2B0800/drafts/doc__Release_0930_.md
  - id: doc-south-grid
    resource: s3://lifekernel/data/daily_log/2026/09/28/runs/20260929T080731%2B0800/drafts/doc_%E5%8D%97%E7%BD%91%E6%B5%8B%E8%AF%950928.md
  - id: tasks
    resource: s3://lifekernel/data/daily_log/2026/09/28/runs/20260929T080731%2B0800/drafts/tasks.md
  - id: minutes
    resource: s3://lifekernel/data/daily_log/2026/09/28/runs/20260929T080731%2B0800/drafts/minutes.md
x-lifekernel:
  period: day
  period_id: 2026-09-28
  start: "2026-09-28T08:05:00+08:00"
  end: "2026-09-29T08:05:00+08:00"
  coverage: complete
  profile: periodic-review/v2
  evidence_run: "20260929T080731+0800"
---

# 2026-09-28 当日事实记录

> 时间范围: 2026-09-28 08:05 ~ 2026-09-29 08:05（不含结束时刻，Asia/Shanghai）
> 生成时间: 2026-09-29 08:09

## 主题: 模型路由调整遇到中断与容量约束

### 时间线

- **09-28 15:40** | DATGS 开发组 | 在被请托跟进用户问答中断问题后，汤少坤根据当时现象判断，可能是模型自行输出了 stop 标签；该判断来自排查中的个人判断，群聊没有独立验证结果。[DATGS 开发组](s3://lifekernel/data/daily_log/2026/09/28/runs/20260929T080731%2B0800/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **09-28 15:43-15:44** | 私聊 | 陈泽提出主 Agent 使用 Pro、子 Agent 使用 Flash，汤少坤回复“ok”。[与陈泽私聊](s3://lifekernel/data/daily_log/2026/09/28/runs/20260929T080731%2B0800/drafts/p2p_%E9%99%88%E6%B3%BD.md)
- **09-28 17:17** | DATGS 开发组 | 汤少坤分享 [统一主子智能体为百炼 DeepSeek Pro 与 Flash](s3://lifekernel/data/daily_log/2026/09/28/runs/20260929T080731%2B0800/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)（PR #824），说明 15 个主 Assistant（含 VIP）切换为百炼 DeepSeek V4 Pro，85 个可达静态及嵌套子角色切换为百炼 DeepSeek V4.1 Flash；当前来源只记录了这项提交说明，未独立读取代码变更。
- **09-28 19:37-19:57** | 私聊 | 汤少坤说明模型切换仍在评估，主 Agent 的一次任务尚未跑完；他同时认为后续换模型需要增加评估，因为反复调整影响较大。[与陈泽私聊](s3://lifekernel/data/daily_log/2026/09/28/runs/20260929T080731%2B0800/drafts/p2p_%E9%99%88%E6%B3%BD.md)
- **09-28 20:10-20:21** | 私聊 | 汤少坤表示已经定位白天中断问题，并提出服务端排队与 429 指数退避方案；陈泽随后表示已切回 DeepSeek。截图中的具体根因未被当前文本证据还原。[与陈泽私聊](s3://lifekernel/data/daily_log/2026/09/28/runs/20260929T080731%2B0800/drafts/p2p_%E9%99%88%E6%B3%BD.md)

### 当前状态

- 状态: 主子 Agent 的百炼路由方案已经由汤少坤分享为 PR，但晚间暴露了中断和并发容量问题，团队随后切回 DeepSeek。[DATGS 开发组](s3://lifekernel/data/daily_log/2026/09/28/runs/20260929T080731%2B0800/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md) [与陈泽私聊](s3://lifekernel/data/daily_log/2026/09/28/runs/20260929T080731%2B0800/drafts/p2p_%E9%99%88%E6%B3%BD.md)
- 结果或产出: 汤少坤保留了主 Agent、子 Agent 与写作角色的分层路由思路，并明确提出后续模型变更需要先做更充分评估；当天没有形成可独立验证的最终效果结论。[与陈泽私聊](s3://lifekernel/data/daily_log/2026/09/28/runs/20260929T080731%2B0800/drafts/p2p_%E9%99%88%E6%B3%BD.md)
- 待跟进: 核实中断的具体根因、服务端排队和退避策略是否实施，并在下一次切换前完成主 Agent 与写作质量评估。[与陈泽私聊](s3://lifekernel/data/daily_log/2026/09/28/runs/20260929T080731%2B0800/drafts/p2p_%E9%99%88%E6%B3%BD.md)

## 主题: 执行器部署和 DOC 解析在晚间补救

### 时间线

- **09-28 18:00-18:12** | 私聊与群聊 | 汤少坤确认 DATGS 的解析仍经由 RAG，并区分 RAG server、executor 与 Paddle 所在服务器；他判断问题在于 executor 未部署，随后承诺自行部署。[与潘孝权私聊](s3://lifekernel/data/daily_log/2026/09/28/runs/20260929T080731%2B0800/drafts/p2p_%E6%BD%98%E5%AD%9D%E6%9D%83.md) [DATGS 开发组](s3://lifekernel/data/daily_log/2026/09/28/runs/20260929T080731%2B0800/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **09-28 18:47-19:21** | 私聊与群聊 | 面对 DOC 文件处理问题，汤少坤表示已增加“DOC 优先转 DOCX、失败后转 PDF 解析并保留原文件下载”的回退路径，并分享对应 PR #826；当前飞书材料记录的是他的说明和 PR 摘要，未独立验证代码及线上行为。[与潘孝权私聊](s3://lifekernel/data/daily_log/2026/09/28/runs/20260929T080731%2B0800/drafts/p2p_%E6%BD%98%E5%AD%9D%E6%9D%83.md) [DATGS 开发组](s3://lifekernel/data/daily_log/2026/09/28/runs/20260929T080731%2B0800/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **09-28 19:30-19:37** | DATGS 开发组 | 汤少坤表示 executor 未更新代码且缺少配置，AutoDL 环境又无法接入流水线；他随后说明 RAG 与 DATGS 两个问题均已处理。[DATGS 开发组](s3://lifekernel/data/daily_log/2026/09/28/runs/20260929T080731%2B0800/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- **09-29 00:56** | DATGS 开发组 | 陈泽又指出审验仍不支持 DOC；同一窗口的 Release 文档也把“审验支持 doc”保留为待办，说明晚间完成声明至少没有覆盖全部产品路径。[DATGS 开发组](s3://lifekernel/data/daily_log/2026/09/28/runs/20260929T080731%2B0800/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md) [Release/0930](s3://lifekernel/data/daily_log/2026/09/28/runs/20260929T080731%2B0800/drafts/doc__Release_0930_.md)

### 当前状态

- 状态: RAG executor 的部署配置问题由汤少坤声明已修复；DOC 解析回退已形成 PR，但审验产品路径的 DOC 支持仍被明确指出缺失。[DATGS 开发组](s3://lifekernel/data/daily_log/2026/09/28/runs/20260929T080731%2B0800/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md) [Release/0930](s3://lifekernel/data/daily_log/2026/09/28/runs/20260929T080731%2B0800/drafts/doc__Release_0930_.md)
- 结果或产出: 当天把“服务器职责不清”和“文件格式兼容”拆成了两个独立问题，并为 DOC 附件提出了有失败回退的处理路径。[与潘孝权私聊](s3://lifekernel/data/daily_log/2026/09/28/runs/20260929T080731%2B0800/drafts/p2p_%E6%BD%98%E5%AD%9D%E6%9D%83.md) [DATGS 开发组](s3://lifekernel/data/daily_log/2026/09/28/runs/20260929T080731%2B0800/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md)
- 待跟进: 区分箴研、RAG 与审验各自的 DOC 支持范围，并补齐 executor 的可重复部署方式，避免手工配置再次遗漏。[DATGS 开发组](s3://lifekernel/data/daily_log/2026/09/28/runs/20260929T080731%2B0800/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md) [Release/0930](s3://lifekernel/data/daily_log/2026/09/28/runs/20260929T080731%2B0800/drafts/doc__Release_0930_.md)

## 主题: DARPA 数据关系得到一张入口图

### 时间线

- **09-28 10:00-10:30** | 日历与视频会议 | 日历安排了 DATGS & RAG 同步会，视频会议列表显示 10:16 有对应会议记录；当前没有妙记，无法恢复讨论内容。[日历](s3://lifekernel/data/daily_log/2026/09/28/runs/20260929T080731%2B0800/drafts/calendar.md) [视频会议](s3://lifekernel/data/daily_log/2026/09/28/runs/20260929T080731%2B0800/drafts/vc.md)
- **09-28 10:26** | 私聊 | 汤少坤询问当天是否召开 DARPA 会议，陈泽因刘洋请假回复“不开展”。[与陈泽私聊](s3://lifekernel/data/daily_log/2026/09/28/runs/20260929T080731%2B0800/drafts/p2p_%E9%99%88%E6%B3%BD.md)
- **09-28 15:48-15:49** | 云文档 | 汤少坤创建并编辑一份未命名文档，用流程图把 DARPA 项目目录、Smart-RBC 项目页、正式征集、特别通知、FAQ、Program Overview 及其后续 chunk 关系串联起来。[DARPA 入口图](s3://lifekernel/data/daily_log/2026/09/28/runs/20260929T080731%2B0800/drafts/doc_Untitled_document.md)

### 当前状态

- 状态: DARPA 会议取消，但汤少坤仍打开了项目数据全景文档，并把公告、项目页、附件与 chunk 的关系收敛成一张入口图。[DARPA 数据全景](s3://lifekernel/data/daily_log/2026/09/28/runs/20260929T080731%2B0800/drafts/doc_DARPA_%E9%A1%B9%E7%9B%AE%E6%95%B0%E6%8D%AE%E5%85%A8%E6%99%AF_%E6%A0%B8%E5%BF%83%E5%AE%9E%E4%BD%93_%E5%8E%9F%E5%A7%8B%E6%95%B0%E6%8D%AE%E4%B8%8E%E5%85%B3%E8%81%94%E5%85%B3%E7%B3%BB.md) [DARPA 入口图](s3://lifekernel/data/daily_log/2026/09/28/runs/20260929T080731%2B0800/drafts/doc_Untitled_document.md)
- 结果或产出: 新建的流程图明确了不同公告材料通向章节、问答、图表与指标表 chunk 的路径。[DARPA 入口图](s3://lifekernel/data/daily_log/2026/09/28/runs/20260929T080731%2B0800/drafts/doc_Untitled_document.md)
- 待跟进: 当前快照只能证明文档创建后的样子，尚不能证明这张图已经成为正式的数据或 Agent 设计方案。[DARPA 入口图](s3://lifekernel/data/daily_log/2026/09/28/runs/20260929T080731%2B0800/drafts/doc_Untitled_document.md)

## 主题: 南网工作在深夜完成初步交接

### 时间线

- **09-28 22:35-22:43** | 私聊 | 揭熔阳邀请汤少坤在接下来两天共同处理南网事项；汤少坤先指出信息不足，随后同意语音沟通。[与揭熔阳私聊](s3://lifekernel/data/daily_log/2026/09/28/runs/20260929T080731%2B0800/drafts/p2p_%E6%8F%AD%E7%86%94%E9%98%B3.md)
- **09-28 22:48-22:54** | 私聊与云文档 | 揭熔阳分享“南网测试0928”，汤少坤随后整理了系统入口、目标分支、两个主 Agent 及意图澄清的核查方向；正式记录不保留聊天中出现的访问凭据。[与揭熔阳私聊](s3://lifekernel/data/daily_log/2026/09/28/runs/20260929T080731%2B0800/drafts/p2p_%E6%8F%AD%E7%86%94%E9%98%B3.md) [南网测试0928](s3://lifekernel/data/daily_log/2026/09/28/runs/20260929T080731%2B0800/drafts/doc_%E5%8D%97%E7%BD%91%E6%B5%8B%E8%AF%950928.md)

### 当前状态

- 状态: 汤少坤接受了未来两天共同处理南网的请求，并拿到首批系统与分支信息；当前仍是初步交接。[与揭熔阳私聊](s3://lifekernel/data/daily_log/2026/09/28/runs/20260929T080731%2B0800/drafts/p2p_%E6%8F%AD%E7%86%94%E9%98%B3.md)
- 结果或产出: 已识别需要关注通用政研、专题调研、意图澄清和形势研判等路径；测试文档还标记了一项涉及香港归属表述的严重问题。[南网测试0928](s3://lifekernel/data/daily_log/2026/09/28/runs/20260929T080731%2B0800/drafts/doc_%E5%8D%97%E7%BD%91%E6%B5%8B%E8%AF%950928.md)
- 待跟进: 继续核对两个主 Agent 的行为、专题调研模块的入口，以及测试文档所列政治表述问题。[与揭熔阳私聊](s3://lifekernel/data/daily_log/2026/09/28/runs/20260929T080731%2B0800/drafts/p2p_%E6%8F%AD%E7%86%94%E9%98%B3.md) [南网测试0928](s3://lifekernel/data/daily_log/2026/09/28/runs/20260929T080731%2B0800/drafts/doc_%E5%8D%97%E7%BD%91%E6%B5%8B%E8%AF%950928.md)

## 片段: 对小模型定位形成朴素判断

- **09-28 16:32-17:01** | 开发群 | 围绕 Jev 与小模型的区别，汤少坤认为对使用方而言，其表现近似特定 JSON Schema 输出，内部结构变化主要用于加速推理；陈泽补充，小参数量和单一任务有利于速度、成本与 QPS。[开发群](s3://lifekernel/data/daily_log/2026/09/28/runs/20260929T080731%2B0800/drafts/group_%E5%BC%80%E5%8F%91%E7%BE%A4.md)

## 当天的个人状态

- **09-28 20:12-20:19** | 私聊 | 模型中断和上线处理持续到晚间，汤少坤两次表示需要吃饭并说“饿死了”；陈泽让他先去吃饭。材料没有记录随后是否真正用餐。[与陈泽私聊](s3://lifekernel/data/daily_log/2026/09/28/runs/20260929T080731%2B0800/drafts/p2p_%E9%99%88%E6%B3%BD.md)

## 数据覆盖与缺口

- 当前采集合同下的飞书来源成功封存；项目对话与 DATGS Git 未进入本次正式来源。这里的 `complete` 只表示当前启用来源采集完成，不代表代码活动或全天生活得到完整观察。[manifest](s3://lifekernel/data/daily_log/2026/09/28/runs/20260929T080731%2B0800/manifest.json?versionId=92b3dca5-9faa-4f15-b7bf-24c257c3bb3e)
- 本窗口没有任务和妙记记录；会议列表中的三条记录缺少精确时间或会议内容，无法据此还原实际参会和讨论结论。[任务](s3://lifekernel/data/daily_log/2026/09/28/runs/20260929T080731%2B0800/drafts/tasks.md) [妙记](s3://lifekernel/data/daily_log/2026/09/28/runs/20260929T080731%2B0800/drafts/minutes.md) [视频会议](s3://lifekernel/data/daily_log/2026/09/28/runs/20260929T080731%2B0800/drafts/vc.md)
- 云文档筛选存在小时级精度限制；除 DARPA 入口图有明确创建时间外，其他文档没有上一份可比快照，当前正文不能直接视为当日新增。[manifest](s3://lifekernel/data/daily_log/2026/09/28/runs/20260929T080731%2B0800/manifest.json?versionId=92b3dca5-9faa-4f15-b7bf-24c257c3bb3e)
- 飞书文本中有图片占位、无效 JSON 和未转写语音，导致模型中断根因、部分排查细节及南网交接内容不能完整恢复。[DATGS 开发组](s3://lifekernel/data/daily_log/2026/09/28/runs/20260929T080731%2B0800/drafts/group_DATGS%E5%BC%80%E5%8F%91%E7%BB%84.md) [与揭熔阳私聊](s3://lifekernel/data/daily_log/2026/09/28/runs/20260929T080731%2B0800/drafts/p2p_%E6%8F%AD%E7%86%94%E9%98%B3.md)
