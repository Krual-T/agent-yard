---
type: Note
title: AI4SS 导航与面板细化
description: 少坤希望保留 Dashboard 与项目工作区的布局，用连续推移表达页面切换，用目录、页签和独立滚动区维持阅读位置。研究方向与项目的单行归属路径停留在交互稿，其余多项导航改造已部署。
tags:
- wiki-curation
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/datgs/ai4ss/ui/navigation-refinements.md
  title: AI4SS 导航与面板细化（重写前全文）
- resource: "git://lifekernel/cabc4621e8e9e089c6c5e082abdcc20068530891/wiki/projects/datgs/ai4ss-ui-issues.md"
  title: "AI4SS 导航与面板细化 · original-record-1"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1321"
  title: "AI4SS 导航与面板细化 · PR1321"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1322"
  title: "AI4SS 导航与面板细化 · PR1322"
- resource: "https://motion.dev/docs/react-layout-animations"
  title: "Motion布局动画"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1324"
  title: "AI4SS 导航与面板细化 · PR1324"
- resource: "https://www.w3.org/WAI/WCAG22/Understanding/focus-visible"
  title: "W3C焦点可见性说明"
- resource: "https://www.carbondesignsystem.com/building-blocks/core/components/breadcrumb/guidelines"
  title: "Carbon面包屑规范"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1327"
  title: "AI4SS 导航与面板细化 · PR1327"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1328"
  title: "AI4SS 导航与面板细化 · PR1328"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1329"
  title: "AI4SS 导航与面板细化 · PR1329"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1342"
  title: "AI4SS 导航与面板细化 · PR1342"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1344"
  title: "AI4SS 导航与面板细化 · PR1344"
---

# AI4SS 导航与面板细化

### 让人看懂自己在哪儿

空间对应研究方向，项目属于空间。少坤指出两页标题和切换箭头太像，进入“未命名”项目后尤其难辨归属。我曾把Dashboard改成项目概览、文件改成弹出入口，偏离了他要保留的双页面结构。修订稿保留首页的研究发起区、研究线索和最新项目，项目页保留左侧资料、中间对话、右侧任务和知识素材。左侧“空间／项目”只切换资料范围。少坤提出页头直接写“研究方向名 › 当前项目名”，我在稿中让方向名返回Dashboard、项目名打开同方向项目列表，点击方式尚待验收。

### 往返时保持画面连续

旧版左栏瞬间从280px变到416px，右侧画布仍在运动，逐帧测得最大重叠134.49px、反向空隙136px。隐藏节点参与Motion测量还会残留 `scale(0, 0)`，导致导航消失。PR1321、1322统一布局动画并按可见性测量。少坤觉得320ms淡入淡出加12px移动缺少推移感，PR1324改用常驻画布外框和Logo，500ms连续调整布局，两页同步交接，隐藏内容设为 `inert`。预览与草稿保留，白灰交界可透明拖宽，拖动时关闭缓动。

项目文件搜索递归匹配文件名，忽略大小写和首尾空格，显示路径。Esc恢复目录展开状态，收起或返回首页保留搜索，换项目或对话清空。问题工具运行时显示“正在整理问题”，生成完交给待回答卡片。

### 面板内部各自操作

右栏只滚动任务列表，知识素材固定在底部。窄屏任务栏占36%、至少180px，32条模拟对话下仍有约107px列表可用。对话三点菜单支持改名和确认删除，删空后回研究发起区。新建项目弹窗可填研究目标 `objective`，空间可填描述 `description`，失败保留输入。

文件栏外角8px。紧贴页签间距为0，左侧两角分别声明12px，避免Motion把简写扩成四角圆角。悬停反弧、选中背景、文字图标依次置于1、2、3层，滑动时不遮字。少坤在5000看过预览后确认，PR1344随后合入并随 `develop` 部署。

延伸阅读　[AI4SS UI 问题入口](/semantic/entities/projects/datgs/ai4ss-ui-issues.md) · [AI4SS 10月前端部署与验收历史](/semantic/entities/projects/datgs/ai4ss/frontend-deployment-2026-10.md) · [AI4SS 前端页面与组件约定](/semantic/entities/projects/datgs/ai4ss-frontend-components.md)

[《AI4SS 导航与面板细化》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/datgs/ai4ss/ui/navigation-refinements.md)
