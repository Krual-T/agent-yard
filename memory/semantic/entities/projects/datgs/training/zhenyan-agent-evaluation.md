---
type: Design
title: 箴研与智谋智能体评测设计与培训讲稿
description: 陈泽希望讲清箴研和智谋的不同智能体分别怎样出题、验收和统计。第二版培训稿设计了 35 个评测对象、12 组样题和离线互动演示，待少坤审核，尚未运行真实产品评测。
tags:
- 箴研
- 智谋
- 智能体
- 评测
- 培训
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/datgs/training/zhenyan-agent-evaluation.md
  title: 箴研与智谋智能体评测设计与培训讲稿（重写前全文）
- resource: "https://applink.feishu.cn/client/chat/open?openChatId=oc_41807918f466da9fb1969f0f54bd2019&position=12184"
  title: "陈泽关于评测角度设计与培训用途的要求"
- resource: "https://applink.feishu.cn/client/chat/open?openChatId=oc_3743f6aa8c6fe6bc563fec5dc2a5a850&position=7801"
  title: "执行成功率、工具调用成功率与撰写效果"
- resource: "https://lawftech.feishu.cn/docx/UB1KdinDuoneaLxGVmmcexCWnNb"
  title: "专报评测体系v2.4，读取修订号63"
- resource: "https://lawftech.feishu.cn/docx/BmPHdJ4Vfobb9Axkw3pcKYAZnBf"
  title: "专报评分卡v2.4，读取修订号18"
- resource: "https://lawftech.feishu.cn/docx/EAWLdjtoIontsdx45pCcFeUNnad"
  title: "专报撰写能力升级效果测试选题集v1.3，读取修订号242"
- resource: "https://applink.feishu.cn/client/chat/open?openChatId=oc_41807918f466da9fb1969f0f54bd2019&position=10623"
  title: "2026年8月7日陈泽指出人才数据统计口径混用及错误传递"
- resource: "https://www.anthropic.com/research/demystifying-evals-for-ai-agents"
  title: "箴研与智谋智能体评测设计与培训讲稿 · Demystifying evals for AI agents"
- resource: "https://langfuse.com/academy/evaluate/choosing-what-to-evaluate"
  title: "箴研与智谋智能体评测设计与培训讲稿 · Choosing what to evaluate"
- resource: "https://langfuse.com/academy/datasets"
  title: "箴研与智谋智能体评测设计与培训讲稿 · Datasets"
- resource: "https://applink.feishu.cn/client/chat/open?openChatId=oc_3743f6aa8c6fe6bc563fec5dc2a5a850&position=7813"
  title: "陈泽要求按箴研和智谋的不同智能体回答如何评测"
- resource: "https://ir-measur.es/en/latest/measures.html"
  title: "箴研与智谋智能体评测设计与培训讲稿 · Information retrieval evaluation measures"
- resource: "https://www150.statcan.gc.ca/n1/edu/power-pouvoir/ch13/prob/5214899-eng.htm"
  title: "抽样方法依据"
- resource: "https://langfuse.com/docs/evaluation/evaluation-methods/llm-as-a-judge"
  title: "模型裁判方法"
- resource: "https://applink.feishu.cn/client/chat/open?openChatId=oc_3743f6aa8c6fe6bc563fec5dc2a5a850&position=7811"
  title: "陈泽点名审验与搜索"
- resource: "https://lawftech.feishu.cn/docx/Nr6NdL5GRo8on7xtSSQcPYm9nHg"
  title: "箴研研究平台需求"
- resource: "https://lawftech.feishu.cn/docx/N0LddGVlHoLyFQxvL35cVGORnbb"
  title: "智谋双周会汇报"
---

# 箴研与智谋智能体评测设计与培训讲稿

## 把错误第一次出现的位置找出来

陈泽曾指出，人才统计混用了不同口径，错误还沿调研、写作传到了下游。我在第二版培训稿里把评测分成两层。单测角色时，给它人工核定的上游材料，观察它能否做好自己的工作。完整任务从用户问题开始，沿检索结果、证据包、正文和审验意见追踪错误在哪里出现、后面有没有人拦住。主控单独验收最终成果。

按后端 `c09d1861` 的注册和职责，箴研覆盖检索问答 3 类、智能撰写 11 个角色、独立审验 5 个入口，智谋覆盖综合政研 7 个、调查研究 9 个角色。独立审验内部另有 35 个预设子角色，按体裁换材料和标准答案。正式试测前需确认部署权限，尤其是调查主控的委派与量化能力、专报事实核验的搜索权限。

## 两道课堂演示题

- **搜索**用虚构海川市的 8 份材料，4 份分别支持年底在岗 6,000 人、电气类与数字类 4,000／2,000 人、统计时点与 120 家企业范围、仅计全职且排除外包与实习生。次年预测新增 1,200 个岗位不能加进实绩。去重后前三条全相关，P@3 可达 100%，固定库 Recall@3 仍只有 75%。开放网络改看已知证据点覆盖率。
- **审验**把总量写成 7,200、数字类占比写成 40%、人员范围写反，保留正确的电气类 4,000 人，再配无错稿。按位置和理由匹配独立问题，去重后汇总 TP、FP、FN。若找对两处、误报一处、漏掉人员范围，精确率和召回率均为 66.7%，另计严重漏报 1 个。修法和无错稿误报单独评。

## 怎样判断交付成功

12 组样题还覆盖规划、证据综合、加权计算、写作修订、调查设计、编码、绘图和异常恢复。先核对事实、必答项与文件，再用人工标注校准模型评分。内参专报建议沿用 v2.4 七维量表，各维达到 0—4 档中的 3 档，且无未处理的 `revision_required` 或 `blocking` 项。阈值待核定。

执行完成、工具成功和任务达成分别统计。产品超时、失败留在有效运行分母，重试计入调用与成本。每次成功成本用全部有效运行费用除以达成次数，零成功记 N/A。25 分钟讲稿及离线 HTML 中的数字均为教学演算。

[《箴研与智谋智能体评测设计与培训讲稿》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/datgs/training/zhenyan-agent-evaluation.md)
