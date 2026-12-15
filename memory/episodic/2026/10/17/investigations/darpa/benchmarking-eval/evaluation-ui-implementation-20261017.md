---
type: Research Record
title: DARPA 评测管理界面实施记录
description: DARPA 评测管理页改为从结果进入，支持按问题逐题查看回答、证据与过程，追加人工复核并比较版本。17 日 23:52 开发环境完成前端更新，6 次评测共 55 条执行记录的分类统计与后端一致。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/17/investigations/darpa/benchmarking-eval/evaluation-ui-implementation-20261017.md
  title: DARPA 评测管理界面实施记录（重写前全文）
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/benchmarking-eval/evaluation-ui-implementation-20261017.md"
  title: "DARPA 评测管理界面实施记录 · original-research-record"
- resource: "http://100.92.227.64:15016/agent/evaluation"
  title: "评测管理"
---

# DARPA 评测管理界面实施记录

少坤看过交互原型后批准实施。`/agent/evaluation` 默认打开“评测结果”，用试卷名和时间标识记录，先选最近一次执行完成的评测。另两个入口是“评测记录”和“题目与试卷”。

## 从成绩找到具体问题

页面分别呈现任务完成程度、事实准确性和来源标注，主场景与专项检查分开统计。执行完成、取消或异常单列，重复执行按“次”计，计算方法可以展开。按问题筛选后能直接进入具体题目，分开看回答、参考资料和查找过程，包括主助手与协作助手的消息及工具记录。

正式成绩优先采用人工裁决，其次是受委托独立 Agent 的复核，同类按时间和 ID 取最新一条。模型自评留在历史中。点击“追加人工复核”才进入编辑，主场景完成程度由逐项检查推导。保存后刷新结果、列表和比较数据，保留原评分。比较逐题展示改善、退步、双向变化或不变，题目、规则或执行设置不一致时说明不可比的原因。

## 准备和维护评测

选试卷、核对配置后，点击“准备评测并查看指令”创建记录，再交给独立 Agent 执行。可以沿用最近或指定运行的配置，每次都要确认使用未接触参考答案的新对话。题目编辑直接提供需求、参考回答、完成要求、证据和原文位置等字段，保留其余原始信息，默认显示最新版。

## 开发环境验证

实现 `b8c87acb` 改动 16 个前端文件，整合至 `develop@a2065d01`，沿用正式后端接口。类型检查、ESLint、7 项定向测试及构建通过。开发库 55 条执行记录中，35 条完成、18 条取消、2 条无效，分类与后端 `summarize()` 一致。最近主场景 2 次完成、4 次部分完成，专项 9 次通过、9 次未通过。

17 日 23:52 前端重启成功，匿名访问按权限跳转登录页，新页面资源正常。验证没有向正式评测写入新运行、人工复核或题目修改，登录后的完整浏览器操作与视觉效果尚未验收。

延伸阅读　[DARPA 评测管理界面原型](/episodic/2026/10/17/investigations/darpa/benchmarking-eval/evaluation-ui-prototype-20261017.md)

[《DARPA 评测管理界面实施记录》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/17/investigations/darpa/benchmarking-eval/evaluation-ui-implementation-20261017.md)
