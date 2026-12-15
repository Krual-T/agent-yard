---
type: Note
title: AI4SS 工作区布局与首轮修订
description: AI4SS 首轮工作区设计把常驻空间栏和工作画布分开，Dashboard 与项目共享任务入口并连续切换。空间和项目管理接入真实接口，三处输入区统一了聚焦、主按钮与暂停反馈。
tags:
- wiki-curation
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/datgs/ai4ss/ui/workspace-layout.md
  title: AI4SS 工作区布局与首轮修订（重写前全文）
- resource: "/semantic/entities/projects/datgs/ai4ss/ui/conversation-and-search.md"
  title: "AI4SS 对话、搜索与运行问题"
- resource: "git://lifekernel/cabc4621e8e9e089c6c5e082abdcc20068530891/wiki/projects/datgs/ai4ss-ui-issues.md"
  title: "AI4SS 工作区布局与首轮修订 · original-record-1"
- resource: "https://m1.material.io/motion/choreography.html"
  title: "Material的连续性说明"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1307"
  title: "AI4SS 工作区布局与首轮修订 · PR#1307"
- resource: "s3://lifekernel/data/wiki/ai4ss/ui-feedback/2026-10-30/codex-clipboard-ca4fa35d-fa4c-47ad-b7c4-1998199f6932.png?versionId=15262d71-7209-40ab-93cb-e3d01ff37f33"
  title: "原图归档"
- resource: "s3://lifekernel/data/wiki/ai4ss/ui-feedback/2026-10-30/codex-clipboard-5d00c59d-7dae-407c-91c4-ca72e05d1770.png?versionId=325c9e97-6bca-4a47-9d28-8400cf03336a"
  title: "原图归档"
- resource: "s3://lifekernel/data/wiki/ai4ss/ui-feedback/2026-10-30/codex-clipboard-825b2063-b827-4456-9e7c-34f7eeb73adb.png?versionId=8b58892b-d6e7-49b6-8b2e-40e82f1dd17c"
  title: "原图归档"
- resource: "s3://lifekernel/data/wiki/ai4ss/ui-feedback/2026-10-30/codex-clipboard-a2bb3d36-ef46-455e-81d8-0746c525c710.png?versionId=f15f582d-c112-45b4-8f40-6677a270d4de"
  title: "原图归档"
- resource: "s3://lifekernel/data/wiki/ai4ss/ui-feedback/2026-10-30/codex-clipboard-40ad293a-b3a6-4c65-93ce-96d4177a0afb.png?versionId=db7e0b3e-5e0a-4a4a-8156-04f0e6a2d736"
  title: "原图归档"
- resource: "s3://lifekernel/data/wiki/ai4ss/ui-feedback/2026-10-30/codex-clipboard-451b9a5c-8d67-4d47-bd95-1fd33fb3f237.png?versionId=8da18ac8-484d-43eb-a199-fddde391e8ff"
  title: "原图归档"
- resource: "s3://lifekernel/data/wiki/ai4ss/ui-feedback/2026-10-30/codex-clipboard-ac45f647-0aad-43f2-bc18-506b8b59017b.png?versionId=848ba905-5990-4755-9d1f-979b9ae7d6ba"
  title: "原图归档"
- resource: "s3://lifekernel/data/wiki/ai4ss/ui-feedback/2026-10-30/codex-clipboard-a5c1354d-6e7a-4b79-92fd-e817df1449a1.png?versionId=3429a91c-d5c0-4db0-9d24-f97bb14c30f6"
  title: "原图归档"
- resource: "s3://lifekernel/data/wiki/ai4ss/ui-feedback/2026-10-30/codex-clipboard-9fc55990-b72d-44f2-a259-fad34eb8e267.png?versionId=f154a355-3102-402a-ac91-27156183e4b0"
  title: "原图归档"
- resource: "s3://lifekernel/data/wiki/ai4ss/ui-feedback/2026-10-30/codex-clipboard-13345afe-efd5-4642-b1ea-ed101f8e7560.png?versionId=e6faefd7-bb5b-42d1-b44e-09cf1330d597"
  title: "原图归档"
- resource: "s3://lifekernel/data/wiki/ai4ss/ui-feedback/2026-10-31/clipboard-f5daa1ba-09c7-4772-ac78-05523410382e.png?versionId=15355627-b6a4-46a4-b80b-d8ff86b20ee9"
  title: "原图归档"
- resource: "s3://lifekernel/data/wiki/ai4ss/ui-feedback/2026-10-31/clipboard-627e1ef0-f7a1-4778-8601-077de4491498.png?versionId=33813a9d-890a-4fb3-8b42-12cdb8dde785"
  title: "原图归档"
- resource: "s3://lifekernel/data/wiki/ai4ss/ui-feedback/2026-10-31/clipboard-6b428c74-1dc6-4771-b69d-2ddafbfabf79.png?versionId=85f8677e-74eb-4fa5-a701-260fd276a7e7"
  title: "原图归档"
- resource: "s3://lifekernel/data/wiki/ai4ss/ui-feedback/2026-10-31/clipboard-4485163f-1637-4e78-a563-8d17a19787b7.png?versionId=114a9c95-5d84-411c-9624-9a8f199589aa"
  title: "原图归档"
- resource: "s3://lifekernel/data/wiki/ai4ss/ui-feedback/2026-10-31/clipboard-efd77ae7-ca8c-494b-9824-1df38454b200.png?versionId=73568186-023e-4d03-8fbf-55e7fd3920f3"
  title: "原图归档"
- resource: "s3://lifekernel/data/wiki/ai4ss/ui-feedback/2026-10-31/clipboard-d681ceec-ea89-4399-a07d-2b0982e4eabd.png?versionId=5080378d-3a75-4762-9341-51ffacd3b950"
  title: "原图归档"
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

延伸阅读　[AI4SS UI 问题入口](/semantic/entities/projects/datgs/ai4ss-ui-issues.md) · [AI4SS 10月前端部署与验收历史](/semantic/entities/projects/datgs/ai4ss/frontend-deployment-2026-10.md) · [AI4SS 前端页面与组件约定](/semantic/entities/projects/datgs/ai4ss-frontend-components.md) · [AI4SS 10月31日集成与续验记录](/episodic/2026/10/31/ai4ss-acceptance-2026-10-31.md)

[《AI4SS 工作区布局与首轮修订》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/datgs/ai4ss/ui/workspace-layout.md)

少坤的首轮截图中，图1—7记录边界细线、Logo变化、返回空帧和两列关系，图8—11及14标注任务入口、切换箭头和项目图标，图12—13及15—16用于复验暂停反馈、聚焦样式、首页输入框和长对话滚动。 [AI4SS UI 截图依据（合并前）](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memorygit://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memorygit://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/semantic/entities/projects/datgs/ai4ss/ui/visual-evidence.md)
