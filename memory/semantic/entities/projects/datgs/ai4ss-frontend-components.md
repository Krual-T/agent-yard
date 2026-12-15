---
type: Design Draft
title: AI4SS 前端页面与组件约定
description: AI4SS 首页和项目内的空间目录共用数据与操作，项目页签单独承载当前项目文件。少坤要求恢复带示例标记的 Dashboard 卡片、简化侧栏层级，并让页面切换、长对话和图表预览各自保持一致的交互。
tags:
- work
- datgs
- ai4ss
- frontend
- components
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/datgs/ai4ss-frontend-components.md
  title: AI4SS 前端页面与组件约定（重写前全文）
- resource: "/semantic/entities/projects/zhuanbao-writing-agent-team.md"
  title: "专报系列撰写智能体 Team"
- resource: "/semantic/entities/projects/datgs/ai4ss/frontend-component-design.md"
  title: "AI4SS 前端组件设计依据"
- resource: "/semantic/entities/projects/datgs/ai4ss-ui-issues.md"
  title: "AI4SS UI 问题入口"
- resource: "/semantic/entities/projects/datgs/ai4ss/ui/navigation-refinements.md"
  title: "AI4SS 导航与面板细化"
- resource: "/semantic/entities/projects/datgs/ai4ss-mailbox-event-driven-design.md"
  title: "AI4SS 消息盒子按轮次接续设计"
- resource: "/semantic/entities/projects/datgs/2026-11-03-ai4ss-target-structure.md"
  title: "AI4SS 与共享对话能力的目标目录及迁移清单"
- resource: "/episodic/2026/10/31/ai4ss-acceptance-2026-10-31.md"
  title: "AI4SS 10月31日集成与续验记录"
- resource: "git://lifekernel/cabc4621e8e9e089c6c5e082abdcc20068530891/wiki/projects/datgs/ai4ss-frontend-components.md"
  title: "拆分前原文及完整来源"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1323"
  title: "AI4SS 前端页面与组件约定 · PR1323"
- resource: "https://github.com/remarkjs/react-markdown#appendix-a-html-in-markdown"
  title: "官方HTML说明"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1344"
  title: "AI4SS 前端页面与组件约定 · PR1344"
- resource: "http://182.92.185.42:5000/ai4ss"
  title: "AI4SS 前端页面与组件约定 · 5000 AI4SS"
---

# AI4SS 前端页面与组件约定

## 空间目录与项目文件

少坤问过首页和项目里的“空间工作区”有什么区别。两处都用 `SpaceWorkspace`，读取同一研究空间和全部项目，共用创建、打开操作，各自保存目录展开状态。进入项目后，“空间”仍可浏览其他项目，“项目”页签才展示当前项目文件。

PR1323 去掉两处灰色眉题，空间名固定显示，“空间资料”“我的项目”“知识素材”分别折叠。项目面板直接从文件目录开始，收起按钮置于右上角，项目名留在研究页头。两处项目入口统一用红色文档图标，上传区保留各自呈现。当时上传业务尚未接入。

此前清理临时样例时一并移除了首页研究线索。按少坤要求恢复的六张卡片是热点日历、热词趋势、自选命题跟踪、我的待办、推荐选题和领域动态，保留“示例数据”和固定日期。最近项目仍取真实接口，空间和项目的示例文档未恢复。该版通过 67 项回归及专项类型检查，浏览器夹具验证了窄屏布局、面板开合和往返草稿保留。

## 页面切换与长对话

工作区退场先折叠、入场突然出现，源于侧栏和正文切换不同步。PR1322 用同一 Motion 进度驱动 320ms 整页交叉淡化，退场保留尺寸，手动收起独立处理。PR1324 后续交付 500ms 连续推移、文件搜索和两处输入去框。AI4SS 长对话在消息容器内滚动，右栏和输入框固定，普通 DATGS 保留页面滚动。

## HTML 图表要同时处理生成和阅读

早期对话和项目 Markdown 已支持经过清洗的 HTML，空间资料的通用阅读器却把标签显示成文本，助手提示也仍要求 Markdown 图片。后端 PR959 与前端 PR1325 接通生成规范、空间 HTML 预览和写入后的题注反馈。图片用 `figure/img/figcaption`，图题在下。表格的 `caption` 放在 `table` 第一个子元素位置，表题在上。图、表各自连续编号。前端仍接受 Markdown 图片和管道表格，缺失的结构和题注需由生成端补齐。

延伸阅读　[AI4SS 应用级 Sandbox 布局与 HTML 图表导出设计](/semantic/entities/projects/datgs/ai4ss-sandbox-layout-and-html-export.md) · [AI4SS 工作区布局与首轮修订](/semantic/entities/projects/datgs/ai4ss/ui/workspace-layout.md) · [AI4SS 对话、搜索与运行问题](/semantic/entities/projects/datgs/ai4ss/ui/conversation-and-search.md) · [AI4SS 10月前端部署与验收历史](/semantic/entities/projects/datgs/ai4ss/frontend-deployment-2026-10.md)

[《AI4SS 前端页面与组件约定》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/datgs/ai4ss-frontend-components.md)
