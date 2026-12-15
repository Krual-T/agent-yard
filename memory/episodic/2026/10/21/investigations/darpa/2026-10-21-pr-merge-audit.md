---
type: Research Record
title: DARPA 前后端 PR 冲突、依赖与提交流程核查
description: DARPA 的任务分支在 develop 共同运行过，重新从 main 拆出的 PR 却丢了整合历史，单项均无冲突时整批仍可能无法合并。少坤确认了发布目标，我将保留整合历史、按依赖累计合并、核对固定验收版本的规则写入开发流程。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/21/investigations/darpa/2026-10-21-pr-merge-audit.md
  title: DARPA 前后端 PR 冲突、依赖与提交流程核查（重写前全文）
- resource: "conversation://codex/01a15d58-4d5d-77c0-b8f8-5a9d04c92539"
  title: "DARPA 前后端 PR 冲突、依赖与提交流程核查"
- resource: "conversation://codex/01a15d6e-1c0f-73c2-83fc-146806fdaa73"
  title: "DARPA 前后端 PR 冲突、依赖与提交流程核查"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/19"
  title: "DARPA 前后端 PR 冲突、依赖与提交流程核查"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/40"
  title: "DARPA 前后端 PR 冲突、依赖与提交流程核查"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/20"
  title: "前端 #20"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/21"
  title: "前端 #21"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/42"
  title: "后端 #42"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/16"
  title: "前端 #16"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/17"
  title: "前端 #17"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/18"
  title: "前端 #18"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/39"
  title: "后端 #39"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/41"
  title: "后端 #41"
---

# DARPA 前后端 PR 冲突、依赖与提交流程核查

少坤平时用多个任务分支开发，先合入 `develop` 测试，再由我提 PR。他想知道这批 PR 能否找出一个顺序，依次合入 `main`，最终得到测试过的代码。

### 为什么换顺序也合不进去

15:30，Codeup 对前端 4 个、后端 3 个 PR 全部给出 `NO_CONFLICT`。平台逐项比较的是当时的 `main`。我用 `git merge-tree` 和临时合并提交模拟普通三方合并，前端 24 种、后端 6 种顺序全部遇到冲突，共涉及三组改动、五个文件。

这些 PR 各自从 `main` 分出，彼此没有包含对方的提交。前端 #19 的十个提交都能找到从开发版挑选补丁的记录，但原先在 `develop` 解决冲突的历史没有随之进入 PR。工作树共享 Git 提交对象，分支之间的依赖仍须通过提交历史建立。

### 开发版已经解决了什么

17:21，我独立检查了另一智能体的整合结果。后端 `spawn_agent` 同时保留了 `AgentControlError` 错误反馈和按原轮次、修订、工具调用生成的 `uuid5`，恢复任务时可以沿用子任务身份。前端也同时保留了蓝队入口顺序、问答禁用状态、对标图标、资料阅读和 Agent 引用。已有联测日志显示 13 个场景全部通过。

远端前端 #17–#21 的 120 种顺序仍全部冲突。后端 #41、#42 两种顺序均可合并，但前端 #16、后端 #39、#40 因分支命名问题关闭后尚未补提。前端 #16、#18、#20 分别依赖后端 #40、#41、#42，#21 所需的结构化工具对象协议还缺后端 PR。我用交互分支图分别展示了开发版和远端的合并过程。

### 发布时怎样确认代码一致

少坤希望 `main` 得到本批验收过的全部代码。我将规则写入 `AGENTS.md` 和 `generate-pr` Skill。后续任务分支先吸收前置成果、解决冲突，同一分支进入 `develop` 验证后再按依赖提 PR。每仓固定验收提交，即使 `develop` 继续开发也沿用该提交比较。合并前模拟整批结果，合并后重新获取远端 `main`，确认受跟踪文件差异为空，允许提交历史不同。跨仓接口先部署后端。

流程修改 `d4974953` 已在开发机合入 `develop` 并通过静态检查，当时尚未推送中央远端，也没有改动既有 PR。

延伸阅读　[DARPA 测试机发布记录](/semantic/entities/projects/darpa/test-deployment-preflight.md)

[《DARPA 前后端 PR 冲突、依赖与提交流程核查》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/21/investigations/darpa/2026-10-21-pr-merge-audit.md)
