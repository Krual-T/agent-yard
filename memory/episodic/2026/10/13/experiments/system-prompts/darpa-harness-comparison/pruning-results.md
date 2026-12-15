---
type: Research Record
title: 主 Prompt 首轮删减记录
description: 少坤要求逐模块删减 DARPA 主 Prompt，最终从 19,648 字符减到 1,142 字符，并将文件交付改为工作区相对路径。交付机制通过了实际容器和权限测试，模型对沟通规则的遵循仍有波动。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/13/experiments/system-prompts/darpa-harness-comparison/pruning-results.md
  title: 主 Prompt 首轮删减记录（重写前全文）
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/system-prompts/darpa-harness-comparison/pruning-results.md"
  title: "主 Prompt 首轮删减记录 · original-research-record"
---

# 主 Prompt 首轮删减记录

少坤希望先看删掉流程约束后模型怎样工作，要求直接删除，暂不把这些规则搬到专家 Prompt 或 Skill。我先把默认中文主 Prompt 从 318 行、19,648 字符压到 159 行、5,120 字符，去掉文种细则、固定调研与绘图流程、查询次数门槛和角色组合。已有调研 Skill 仍保留自己的工作流。

随后逐模块讨论。少坤把角色定位为与用户持续协作的助手，将澄清、进展说明和最终回复归到“与用户协作”。当时采用同步问答，也没有文中描述的风险操作，因此删掉等待期间并行推进和风险确认。强时效任务、专家路由、执行循环、写作审验、子代理交接及引用规范也陆续删除。

### 文件交付改由运行环境支持

少坤确认模型在工作区运行，正式文件写入 `../交付区/`。容器内的 `/任务资料/交付区` 映射到原有 `outputs`。聊天图片从工作区解析相对路径，Markdown 图片从文档所在目录解析。带本地资源的回答和文档打包为 ZIP，Word、PDF 导出时嵌入图片。发布工具及上传图片规则随之移除，历史 artifact 数据保留。最终主 Prompt 剩 51 行、1,142 字符。

### 实际验证到哪一步

用 `deepseek/deepseek-flash` 逐轮抽查时，一句话限制、中文进展说明和 `ask_user_question` 调用时有遗漏。最终交付样本选对了目录，也区分了报告与回复的图片路径。抽查只看首轮，未执行模型返回的工具，多轮表现仍待验证。

最终版本通过真实容器映射、七个角色两种搜索分支、四个 Skill、前端 11 项回归及后端非 external 测试，后者 1,280 项通过、2 项跳过、30 项未选。权限实测匿名 401、跨用户 403、所有者 200。PDF 用开发机已有的 `Noto Serif CJK SC` 验证，生产字体配置未改。HTML 尚不支持 `srcset` 和 CSS 资源依赖。

前端提交 `a947f42`。后端主 Prompt 和 CHANGELOG 原有未提交修改，成果留在工作区。少坤提醒还有解析任务运行，这次没有重启、部署或推送，也未做浏览器视觉验收。

[《主 Prompt 首轮删减记录》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/13/experiments/system-prompts/darpa-harness-comparison/pruning-results.md)
