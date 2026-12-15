---
type: Note
title: AI4SS 工作区布局与首轮修订
description: AI4SS 首轮工作区设计把常驻空间栏和工作画布分开，Dashboard 与项目共享任务入口并连续切换。空间和项目管理接入真实接口，三处输入区统一了聚焦、主按钮与暂停反馈。
tags:
- wiki-curation
status: draft
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/semantic/entities/projects/datgs/ai4ss/ui/workspace-layout.md
  title: AI4SS 工作区布局与首轮修订（重写前全文）
- resource: "/semantic/entities/projects/datgs/ai4ss/ui/conversation-and-search.md"
  title: "AI4SS 对话、搜索与运行问题"
---

# AI4SS 工作区布局与首轮修订

### 两列布局和双向切换

少坤最初说点击项目后AI4SS像换了一个组件。结合他画的两列和文件夹箭头，我理解了他要保留的空间关系。左侧空间栏顶部始终是同一个AI4SS入口，在Dashboard展开，进入项目收窄。右侧画布承接项目目录、文件页签、预览、对话和任务。首页隐藏“研究／撰写”，项目页保留。

PR1307首版桌面空间栏采用280／88px，窄屏200／72px，画布顶留12px。去掉项目内容740px最小高度及预览、画布外框，让导航、阅读和主内容各自滚动。旧版内容320ms淡出，背景留到500ms，造成约180ms空画布。修复把背景和内容整层交接，往返都让目标页接上后再退场。四档宽度的模拟浏览器验收无整页溢出，69项测试通过。少坤后来对项目文件入口位置仍有疑问，我演示过标题旁入口和右栏页签两种方案，预览与引用材料分开操作，当时尚未选定。

### 从研究方向进入具体任务

项目未选对话时与Dashboard共用 `ResearchLauncher`，依次展示问题发现、文献综述、研究设计、知识加工、模拟仿真、快速写作。每组标题旁的笔形按钮直接打开对应草稿并聚焦，分组展开由标题控制，节点展开红、收起灰。接入真实研究创建后，快速写作仍后置。

空间和项目选择改用卡片网格，展示描述、更新时间及项目状态，选择与编辑、删除分开。双窗口实测中，旧 `revision` 或 `version` 保存冲突会保留草稿并禁用保存，显式载入最新版本后可核对再提交。项目删除进入 `deleted`，归档保留历史。删除当前项目返回空间首页，兄弟项目保留，删除空间则涵盖所属项目和会话。

### 输入反馈要覆盖三个入口

首页、项目初始页和已有对话统一使用白色透明度0.53的容器与中性聚焦阴影，避开文本框描边被裁成红线的问题。主按钮用 `#e7505d` 配白色图形，用量圆环同色。真实知识加工任务在Bash等待时暂停，空输入继续后完成，全程只有一条公开输入，耗时53秒。两处项目图标统一为18px透明底文档线框，空间上传区改为紧凑浅色样式，当时上传功能仍未开放。

延伸阅读　[AI4SS UI 问题入口](/semantic/entities/projects/datgs/ai4ss-ui-issues.md) · [AI4SS 10月前端部署与验收历史](/semantic/entities/projects/datgs/ai4ss/frontend-deployment-2026-10.md) · [AI4SS 前端页面与组件约定](/semantic/entities/projects/datgs/ai4ss-frontend-components.md) · [AI4SS 10月31日集成与续验记录](/semantic/entities/projects/datgs/ai4ss/acceptance-2026-10-31.md)

[《AI4SS 工作区布局与首轮修订》的完整记录和引用](/archive/records/semantic/entities/projects/datgs/ai4ss/ui/workspace-layout.md)
