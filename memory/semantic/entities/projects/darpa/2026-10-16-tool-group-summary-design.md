---
type: Research Record
title: DARPA 工具组摘要与新增工具适配
description: DARPA 工具组用动作、一个代表名称和可信总量概括成果，混合操作最多展开两项语义。精确数量取决于成功对象的身份和完整性，新增工具通过展示器声明这些事实后即可复用分组逻辑。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/2026-10-16-tool-group-summary-design.md
  title: DARPA 工具组摘要与新增工具适配（重写前全文）
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/2026-10-16-tool-group-summary-design.md"
  title: "DARPA 工具组摘要与新增工具适配 · original-research-record"
- resource: "conversation://codex/01a13fd1-8351-7761-86e9-0bea7ccb5603"
  title: "需求来源"
---

# DARPA 工具组摘要与新增工具适配

少坤指出，“已阅读资料”看不出读了多少，也难以辨认读了什么。他认可“已阅读《项目申请指南…》等 4 份资料”这样的表达，数量不确定时允许说“一些资料”。

### 摘要怎样形成

连续工具超过 3 项才成组。执行中显示当前动作和已知对象，例如“正在等待〈资料调研专家 A〉完成工作”。并行时按开始顺序每 2 秒轮换，右侧标出进行中数量，悬停、聚焦或展开时暂停。组内工具全部结束即可显示成果。

按调用顺序选取第一个已成功且有公开名称的对象。搜索与阅读合句，数量只算读过的对象。写入和修改合称更新，同一文件反复修改只算一个。合并后按最早调用位置显示前两项，其他成功操作概括为“等多项操作”。技能准备单独出现时写“已查阅工作方法”，有业务成果时让出摘要位置。

部分成功只统计已确认成果，未完成数量和异常工具行保留在组外。全部搜索都明确零命中才写“未找到结果”。等待超时保留当次回执，`cancelling` 写“已请求停止”，`cancelled` 才写“已停止”。

### 什么时候可以报数

这版按公开规范路径、资料规范 URL、网页 URL 或真实智能体 ID 去重。单次批量阅读有可靠总量时，即使只预览 4 项，也可以显示实际成功的 5 项。多次调用中只要有一批成功对象身份不全，就无法排除重复，改用“《指南》等资料”。明确为零、数量未知和未确认阅读成功分别表达。消息按成功发送次数计，搜索命中数、引用数和阅读文件数各自独立。

### 新工具怎样接入

`ToolPresenter.getGroupContribution` 提供动作、对象类别、成功对象、集合完整性和可信总量，`summarizeToolGroup` 负责组合。相同业务语义可继承已有展示器，返回字段不同则补转换。未知工具使用公开中文名和通用操作计数。摘要直接从 Cell 派生，无需请求完整详情。

组摘要 `2a09e92f` 和具体对象展示前端 `49c415db`、后端 `8fff9d50` 均已合入开发机 `develop`。真实历史会话验证了文件和网页引用可独立打开，点击名称不会同时切换折叠状态。并发轮播、异常和执行中文案另由组件及集成测试覆盖。

[《DARPA 工具组摘要与新增工具适配》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/2026-10-16-tool-group-summary-design.md)
