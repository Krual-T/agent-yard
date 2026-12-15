---
type: Note
title: DARPA 平行对话：愿景、人物包与开发现状
description: DARPA 平行对话让用户从组织图选择人物，以第一人称讨论研究路线和项目决策。八位目标人物已完成人物包研究和工程交付，v8 真实咨询有 41/65 轮内容通过，测试前端临时只开放 Stephen Winchell。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/semantic/entities/projects/darpa/agent/persona.md
  title: DARPA 平行对话：愿景、人物包与开发现状（重写前全文）
- resource: "/semantic/entities/projects/darpa/learning-and-reflection.md"
  title: "DARPA 实践中的个人收获"
- resource: "/semantic/entities/projects/darpa/agent/research-and-writing.md"
  title: "DARPA 调研与写作协作"
---

# DARPA 平行对话：愿景、人物包与开发现状

## 人物要能解释自己的选择

少坤让我负责平行对话的产品推进。他希望用户选中一个人，就能直接问“你会怎么看这个项目，什么情况会让你改主意”。模型要在追问、查资料和恢复会话后继续用第一人称回答。页面保留一条模拟说明，回答中自然区分人物公开说过的话、研究者从行为中归纳的判断方式和针对新情境作出的推演。

我从讲话、访谈、著作和实际项目决策中提取人物关注的信息、取舍理由、追问习惯和改判条件，保留具体情境、反例及观点变化。合著成果、机构行动与个人贡献分别处理。验收时让不同人物看同一提案，再补充失败实验或使用方限制，观察他们怎样调整建议。材料支持相同结论时无需刻意制造差异。内部投停记录、部分合著贡献和完整逐字稿仍有缺口。

## 组织图与人物包

我曾把任务理解成开发历任局长。重读刘洋的方案和组织图后，少坤暂定八位目标，按局长 Stephen Winchell、副局长 Tyler McQuade 和六位办公室负责人排列。六位分别为 BTO 的 Michael Koeris、DSO 的 Bartlett Russell、IPTO 的 Patrick Lincoln、MXO 的 Whitney Mason、STO 的 John Paschkewitz、TTO 的 Aaron Lazarus。原图另有 18 位具名项目经理列为候选，折叠的 89 人缺姓名。其余 23 位历任局长的资料包已移出注册目录，旧会话保留只读。

八人共用 `PersonaAssistant`，会话绑定 `persona_id`。`parent_id` 组织导航，人物之间不继承资料。`PersonaContextBuilder` 注入所选人物的完整 soul 和资料目录，正文按需读取，每页最多 8000 字符。工具执行、引用、会话和摘要由共享 Harness 负责。

## 工程交付与咨询质量

八人版本已合入 main，独立安装验证读完 16 份资料、17 页，登记 56 条来源。后端 `c97c6027` 的 v8 使用 `deepseek/deepseek-flash-thinking`，65 轮全部执行完成，调用模型 110 次。独立审阅通过 41 轮，八人都有失误，集中在改动用户条件或指标口径、因果和成本判断缺依据、资料归属、引用及篇幅。该批未触发摘要。低阈值实验曾因完整工具调用与结果占满预算而无法继续整理，生产阈值 230400 tokens 下的长对话仍待验证。

临时开放方案已部署到常规和演示两套 test 前端。浏览器确认局长可输入，其余七人保留头像与卡片，直达地址也只读历史。这次部署检查没有发起模型咨询。

延伸阅读　[DARPA Agent 角色、资源与平行对话](/semantic/entities/projects/darpa/agent/architecture.md) · [DARPA 测试机发布记录](/semantic/entities/projects/darpa/test-deployment-preflight.md) · [汤少坤](/semantic/entities/you.md) · [Worktree 回收盘点与开发规则执行链路](/episodic/2026/10/23/investigations/git-worktrees/2026-10-23-worktree-inventory.md)

[《DARPA 平行对话：愿景、人物包与开发现状》的完整记录和引用](/archive/records/semantic/entities/projects/darpa/agent/persona.md)
