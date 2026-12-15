---
type: Research Record
title: DARPA 应用／助手二级选择与 general 改名
description: DARPA 把 `/agent` 改成内部调试台，按后端目录选择应用和顶层助手，历史筛选与新会话配置彼此独立。通用应用由 `test` 迁至 `general`，随后两个主助手统一叫“专业版”，输入框再用应用名区分。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/17/investigations/darpa/2026-10-17-application-model-selector-audit.md
  title: DARPA 应用／助手二级选择与 general 改名（重写前全文）
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/2026-10-17-application-model-selector-audit.md"
  title: "DARPA 应用／助手二级选择与 general 改名 · original-research-record"
- resource: "git://darpa_fullstack/cad89a2c"
  title: "DARPA 应用／助手二级选择与 general 改名 · agent-hover-feedback-20261020"
- resource: "git://darpa_fullstack/78195e76"
  title: "DARPA 应用／助手二级选择与 general 改名 · agent-collapse-focus-20261020"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/15"
  title: "DARPA 应用／助手二级选择与 general 改名 · agent-interaction-pr-20261020"
- resource: "https://github.com/vercel/next.js/issues/99114"
  title: "Next.js 上游问题 #99114"
---

# DARPA 应用／助手二级选择与 general 改名

## 切换助手为什么像换了页面

少坤想在 `/agent` 先选应用，再选他所说的 model。这里第二层对应顶层 Assistant，底层 LLM 另由 `model_id` 指定。旧版路径一直是 `/agent`，但 React 用助手 ID 作整页组件的 `key`，每次切换都会重建会话界面，侧栏、联网和知识库设置随之重置。

少坤看过交互预览后，我接入需登录的 `GET /api/agent/applications`。后端从注册表返回开放通用入口的应用、顶层助手、本地化名称和能力，拒绝未知 ID 和子助手。通用默认联网，对标镜鉴默认关闭联网且隐藏知识库选择，人物仍从平行对话进入。切换时保留草稿、附件和适用设置，已有会话锁定实际助手。

## 改名和历史恢复

旧 ID 同时存在于会话、运行配置和 checkpoint 中。可逆迁移 `20261017_0057` 将 `test/default`、`test/researcher` 映射到 `general` 下的对应 ID，保留正文、父子关系和沙箱。17 日晚开发库升级后，8 个主会话、2 个子会话均保留，原有 491 处 checkpoint 元数据中的旧主助手 ID 已清除。

少坤进一步把 `/agent` 定为内部调试台。侧栏独立筛选应用和助手，条目显示归属，筛掉当前会话也能继续聊。新会话选择存于标签页的 `sessionStorage`，地址栏清除 `assistant`、保留 `thread`。业务页继续固定范围，共用组件通过侧栏和查询配置支持差异。开发环境查得通用 8 条、对标 54 条，合计 62 条。

## 后续的同名与交互调整

顶层助手按完整 ID 注册和恢复，可以同名。同一 Bundle 内的子角色仍按名称查找，须保持唯一。18 日凌晨后端更新后，两个主助手都显示“专业版”。20 日少坤发现收起菜单后分不清应用，按钮改成“通用 · 专业版”或“对标镜鉴 · 专业版”。

菜单增加 150ms 过渡，左栏预览、右栏确认。工具标题和图标统一对齐，改用 `:focus-visible` 消除鼠标收起后残留的高亮。前端已重建，交互修复进入 #15，创建时为 `UNDER_REVIEW`。10 个真实后端集成场景通过，浏览器视觉效果和帧率尚未验收。

延伸阅读　[DARPA Agent 角色、资源与平行对话](/semantic/entities/projects/darpa/agent/architecture.md)

[《DARPA 应用／助手二级选择与 general 改名》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/17/investigations/darpa/2026-10-17-application-model-selector-audit.md)
