---
type: Project
title: 专报系列撰写智能体 Team
description: 少坤选定六种专报体裁，要求按七个写作维度组织周湘智论文原文。Write 已交付的是此前四体裁的完整撰写 Team，其中比较分析仍有推断和引用问题。
tags:
- work
- 专报
- writing-agent
- dify
- prompt
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/zhuanbao-writing-agent-team.md
  title: 专报系列撰写智能体 Team（重写前全文）
- resource: "conversation://codex/01a1d2dd-873e-7402-9c00-87edceb524a2"
  title: "本人认为四个专报类别划分可能有问题，要求参照周湘智论文重新划分"
- resource: "conversation://codex/01a1cea3-cab1-7d33-a91a-0ec1e87dc55b"
  title: "本人逐项更正四体裁描述，并要求更新Write对应描述及调研专报分类规范"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/1073"
  title: "四条产品描述更新，来源提交4a14f93d，目标develop，已提PR待合并"
- resource: "conversation://codex/01a1c499-93cd-7290-973a-29e385dff364"
  title: "专报系列撰写智能体 Team · prompt-extraction-20261110"
- resource: "conversation://codex/01a1c4aa-c569-7930-b295-4388a1668aed"
  title: "原始YAML与12份旧prompt复核，区分四类专属模板适配和通用节点复用，迁移建议待本人审阅"
- resource: "ssh://fayu-dev-tsk/home/tsk/projects/datgs/.dev/zhuanbao-redeploy-20261111/verified-result.json"
  title: "开发机部署版本、正式构建、页面和API代理检查，Celery关闭状态"
- resource: "git://datgs-frontend/bc3f43f08e2a1a635cefefd91d137e71a21aa752"
  title: "四体裁类型、默认值及创建和恢复的组件行为回归"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1411"
  title: "智能撰写支持四个专报体裁，已合入develop"
- resource: "git://datgs-frontend/60a8d1b746fed49a331e7550ae90628c2d6fc710"
  title: "前端PR1411的普通合并提交，已核实远端develop包含来源"
- resource: "git://datgs-backend/537b623c1e887a231bd15702c3fb80a8f4de0a3a"
  title: "实施前的四体裁无专业Skill接入方案与完整角色Prompt路径、回退规则"
- resource: "git://datgs-backend/dc8ae4605dfcc7d80f62dd09a51b758eb0e6d685"
  title: "四体裁注册、十二份专业Prompt、现有Team装配与确定性回归"
- resource: "git://datgs-backend/4f8b3c8be7373c6f0c40b188a737bcd09472f8e4"
  title: "同步develop后的最终来源与验收记录，比较分析语义仍未通过"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/1045"
  title: "新增四个专报体裁的完整撰写Team，已合入develop"
- resource: "git://datgs-backend/e4cc02370f929b875b21ecde308b3576c8b381fa"
  title: "后端PR1045的普通合并提交，已核实远端develop包含来源"
- resource: "git://datgs-backend/0bfbadee97df108ae7307ad0cda6f0177d188328"
  title: "开发机当前写作角色定义、皮书专属prompt及阶段策略的只读核查"
---

# 专报系列撰写智能体 Team

## 六体裁与写作依据

少坤参照周湘智《论内参型智库报告的撰写策略》，将专报分为**政策建议、调查研究、形势研判、经验借鉴、事件回应、会议综述**。选定体裁后，再分别查找基本结构、话题确定、文本风格、标题、引言导语、对策及篇幅七个维度的写法。结构要覆盖论文全部模式，并讲清怎样选到具体模式。

少坤很看重作者的表述，要求一个字也不改。我保留了论文第2—4节原文，包括结构模式的适用说明、解释和案例。六体裁与七维度用作查阅索引，我拟过的简化选用条件已撤下。具体选模流程尚未形成产品规则，这轮梳理也未改动 Write 代码。

## 已交付的四体裁 Team

旧版将对策建议、比较分析、形势研判、产业研究分别注册为与皮书同层级的体裁。“专报系列”只作逻辑归类。四类共用主控、十个子角色和九个阶段，在写作意图、研究方案两处请用户确认。

我比对了三份 Dify 导出，每类涉及13个模型节点，八种通用模板相同。专业差异集中在标题思路、大纲和正文，分别由总规划、写作蓝图和主笔承接，共增加12份专业 Prompt。总规划提出待研究的问题，证据综合形成研究判断，蓝图再确定成文结论、章节与引用。迁移时去掉了范文选题、固定篇幅和“差距即潜力”等预设。

子角色按 `prompts/zh/<genre_id>.md` 选文件，缺失或空白时回退到同目录的 `general_long_form.md`。当时没有体裁范文，暂未接入专属 Skill。后来比较分析的产品描述改为科研设计与项目申报，原 Prompt 仍围绕对象比较和经验迁移。描述修改 PR #1073 当时尚在审阅。

## 验收留下的问题

后端 #1045、前端 #1411 已合入 `develop` 并部署到开发机。后端206个单元场景、71个集成场景及前端119条测试通过。真实模型用固定材料跑总规划、蓝图和正文，对策、形势、产业样例通过人工核对。

比较分析仍把候选成因写成共同起作用的确定因素，蓝图从停运推导减排效果，两处证据索引指错，正文一处远郊通勤事实缺本句引用。追加专业审验两次均未解决，草稿已撤回。线上检索和完整九阶段浏览器联调尚未验证。

[对话《少坤要求纳入论文全部结构模式，并明确如何选到具体模式的决策流程》](conversation://codex/01a1d2dd-873e-7402-9c00-87edceb524a2) · [对话《四个主题各建立与皮书同层级的完整Team，先整理旧prompt到当前智能体的对应关系》](conversation://codex/01a1c4aa-c569-7930-b295-4388a1668aed)

延伸阅读　[专报分类、皮书差异与写作资料调研](/semantic/concepts/writing/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md) · [六类专报的写作要求与维度路由](/semantic/concepts/writing/%E5%85%AD%E7%B1%BB%E4%B8%93%E6%8A%A5%E5%86%99%E4%BD%9C%E4%B8%8E%E7%BB%B4%E5%BA%A6%E8%B7%AF%E7%94%B1.md) · [DATGS 开发分支与交付约定](/semantic/entities/projects/datgs/development-workflow.md)

[《专报系列撰写智能体 Team》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/zhuanbao-writing-agent-team.md)
