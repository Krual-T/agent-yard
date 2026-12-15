---
type: Investigation
title: DARPA 文件搜索失败与 Skill 状态文案重复
description: '揭熔阳反馈的 DARPA 异常涉及三个独立问题，包括助手虚构可沿用的历史项目、新会话首次搜索时目录缺失，以及前后端重复添加 Skill 动作词。当天会话提示和文案修复已合入 main，目录初始化修复已在开发机生效，后端 PR #36 当时待审。'
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/20/investigations/darpa/2026-10-20-ry-bug-diagnosis.md
  title: DARPA 文件搜索失败与 Skill 状态文案重复（重写前全文）
- resource: "conversation://codex/01a15718-aced-79b0-81d9-c80adb134e2d"
  title: "DARPA 文件搜索失败与 Skill 状态文案重复 · owner-diagnosis-request"
- resource: "https://applink.feishu.cn/client/chat/open?openChatId=oc_fbf23f9b996b51de8b8b4b2e40ae9267&position=2856"
  title: "DARPA 文件搜索失败与 Skill 状态文案重复 · file-search-screenshot"
- resource: "https://applink.feishu.cn/client/chat/open?openChatId=oc_fbf23f9b996b51de8b8b4b2e40ae9267&position=2857"
  title: "DARPA 文件搜索失败与 Skill 状态文案重复 · skill-label-screenshot"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/34"
  title: "DARPA 文件搜索失败与 Skill 状态文案重复 · session-context-prompt-pr"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/13"
  title: "DARPA 文件搜索失败与 Skill 状态文案重复 · frontend-skill-label-pr"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/35"
  title: "DARPA 文件搜索失败与 Skill 状态文案重复 · backend-skill-label-pr"
- resource: "https://applink.feishu.cn/client/chat/open?openChatId=oc_cfc2eaa4ae94b2ed3dc243c025d12cdd&position=49"
  title: "DARPA 文件搜索失败与 Skill 状态文案重复 · feishu-pr-delivery"
- resource: "conversation://codex/01a15822-2efe-7820-9e11-e56bccff6c67"
  title: "DARPA 文件搜索失败与 Skill 状态文案重复 · owner-pr-merge-request"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/36"
  title: "DARPA 文件搜索失败与 Skill 状态文案重复 · workspace-search-init-pr"
- resource: "https://applink.feishu.cn/client/chat/open?openChatId=oc_cfc2eaa4ae94b2ed3dc243c025d12cdd&position=50"
  title: "DARPA 文件搜索失败与 Skill 状态文案重复 · workspace-search-init-delivery"
---

# DARPA 文件搜索失败与 Skill 状态文案重复

揭熔阳在「ARPA & TW & US」群里反馈文件搜索失败和 Skill 阅读文案重复。少坤请我查明原因，还指出助手似乎不知道独立会话之间的文件和历史互相隔离。

### “上一轮讨论的项目”从哪里来

测试会话的第一句话是“比较几个项目的研究目标、技术路线和验证方式”。上下文里没有项目名称，助手却给出“就上一轮讨论的项目”，用户还选了这一项。相关 Skill 没有这样的选项模板，澄清工具接收的是模型自己生成的选项。原提示要求结合历史理解需求，却没讲清历史范围。

我把共享环境说明改为可使用当前会话提供的消息、文件和工具结果，其他独立会话的历史和工作区无法直接访问。对标助手要按实际出现的项目名列选项，缺信息就问名称或技术方向。五次真实模型试验中，缺少项目时助手会追问，给出候选时能列出 FRANC、OPTIMA、IP2。试验观察到首次澄清或工具选择为止。

### 搜索失败和搜不到文件是两种结果

三次 `glob` 都用了合法的 `**/*`。默认路径、`/任务资料/工作区` 和 `/任务资料` 最终指向同一个 `workspace`。新会话没有附件，也没启动容器或写文件，目录还没创建，搜索在遍历前就失败了。助手随后说工作区没有相关文件，漏掉了这层区别。

我在 `build_runtime_sandbox_paths()` 中调用已有的 `ensure_layout()`，先建好 `uploads`、`workspace` 和 `outputs`。Glob/Grep 搜索空目录能成功返回零项，重复初始化保留文件，缺失子目录和权限错误仍会报错。17 项真实文件系统回归全部通过。

### “已阅读 浏览”是怎么拼出来的

Skill 实际读取成功。后端把“浏览”写进文件名摘要，前端又加了“已阅读”。少坤说当时无人使用，无需兼容旧格式。改后后端只给技能名称，前端按阅读或浏览操作加动词。

当天后端 #34、#35 和前端 #13 已合入各自 `main`，文案改动需前后端配套发布。目录修复进入开发机 `develop@2a5611f9`，独立后端 #36 当时待审。开发服务检查通过，这轮没有发布测试机。

延伸阅读　[DARPA 测试机发布记录](/semantic/entities/projects/darpa/test-deployment-preflight.md)

[《DARPA 文件搜索失败与 Skill 状态文案重复》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/20/investigations/darpa/2026-10-20-ry-bug-diagnosis.md)
