---
type: Knowledge Note
title: Modern Web 与 UI 收藏的实现、动效和设计参考
description: 九条UI收藏提供了几类互补参考，Modern Web用于浏览器实现与兼容性，Apple Design用于连续手势，Loading Motion用于等待反馈，Oil用于探索和固化视觉方向。组件验收要覆盖连续操作、键盘焦点、窄屏和减少动态效果等真实状态。
tags:
- frontend
- ui
- interaction
- animation
- accessibility
- skills
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/engineering/frontend-ui-guidance.md
  title: Modern Web 与 UI 收藏的实现、动效和设计参考（重写前全文）
- resource: "s3://lifekernel/data/wiki/frontend-ui/2026-11-25/xhs-caption-excerpts.json?versionId=1a1e8f98-a2db-4be2-b851-e92058611a85"
  title: "Modern Web 与 UI 收藏的实现、动效和设计参考 · xhs-captions"
- resource: "https://developer.chrome.com/docs/modern-web-guidance"
  title: "Modern Web 与 UI 收藏的实现、动效和设计参考 · modern-web"
- resource: "https://github.com/emilkowalski/skills/blob/main/skills/apple-design/SKILL.md"
  title: "Modern Web 与 UI 收藏的实现、动效和设计参考 · apple-design"
- resource: "https://github.com/csdjk/loading-motion-skill"
  title: "Modern Web 与 UI 收藏的实现、动效和设计参考 · loading-motion"
- resource: "https://book.oiloil.org/articles/ai-ui-design"
  title: "Modern Web 与 UI 收藏的实现、动效和设计参考 · oil-article"
- resource: "https://github.com/oil-oil/oil-ui/blob/main/SKILL.md"
  title: "Modern Web 与 UI 收藏的实现、动效和设计参考 · oil-ui"
- resource: "https://www.w3.org/WAI/ARIA/apg/patterns/tabs/"
  title: "Modern Web 与 UI 收藏的实现、动效和设计参考 · tabs-apg"
- resource: "https://www.xiaohongshu.com/explore/6b064c40000000002a00f78e"
  title: "UI 微交互动效第5期"
- resource: "https://www.xiaohongshu.com/explore/6afd8a4c0000000026012fe8"
  title: "Modern Web 与 UI 收藏的实现、动效和设计参考 · Loading Motion"
- resource: "https://www.xiaohongshu.com/explore/6b0404920000000025012227"
  title: "UI 微交互动效第4期"
- resource: "https://github.com/guanmo-ai"
  title: "Modern Web 与 UI 收藏的实现、动效和设计参考 · guanmo-ai"
- resource: "https://www.xiaohongshu.com/explore/6b041568000000001603e14b"
  title: "UI侧栏开关、标签与圆角"
- resource: "https://www.xiaohongshu.com/explore/6b0012e2000000001c031959"
  title: "液态标签页复刻"
- resource: "https://www.xiaohongshu.com/explore/6afbae3b000000002c00daa1"
  title: "横向标签栏的5个细节"
- resource: "https://www.xiaohongshu.com/explore/6af82e7f0000000025012aea"
  title: "Modern Web 与 UI 收藏的实现、动效和设计参考 · Apple Design Skill"
- resource: "https://www.xiaohongshu.com/explore/6af739b9000000002a02e25b"
  title: "Modern Web 与 UI 收藏的实现、动效和设计参考 · Modern Web Guidance"
- resource: "https://www.xiaohongshu.com/explore/6af6f19a000000002b03e355"
  title: "如何使用 AI 做出有高级感的设计"
- resource: "https://github.com/GoogleChrome/modern-web-guidance"
  title: "官方项目"
- resource: "https://github.com/GoogleChrome/modern-web-guidance-src"
  title: "源仓库"
- resource: "https://github.com/GoogleChrome/modern-web-guidance/blob/main/skills/modern-web-guidance/SKILL.md"
  title: "入口 Skill"
- resource: "https://github.com/GoogleChrome/modern-web-guidance/blob/main/skills/modern-web-guidance/guides/ui-components/navigation-drawer.md"
  title: "Modern Web 与 UI 收藏的实现、动效和设计参考 · Navigation Drawer"
- resource: "https://github.com/csdjk/loading-motion-skill/blob/main/skills/loading-motion/SKILL.md"
  title: "Modern Web 与 UI 收藏的实现、动效和设计参考 · SKILL"
- resource: "https://github.com/csdjk/loading-motion-skill/blob/main/skills/loading-motion/references/catalog.md"
  title: "索引"
---

# Modern Web 与 UI 收藏的实现、动效和设计参考

## 从组件行为选择实现

Google Chrome的Modern Web Guidance适合按具体能力查阅。做导航抽屉时，先确定它始终是模态层，还是会随宽屏变成常驻侧栏，再选dialog或popover。原生滚动配合scroll snap可以让拖动跟手并允许中途反向，采用前要检查目标浏览器对滚动时间线、初始滚动位置的支持及降级方案。

Emil Kowalski整理的第三方Apple Design Skill适合检查自行控制的动画。试一次拖动、松手、动画中重新抓住、反向拖动，观察按下是否立即反馈、松手是否承接速度、反向是否从屏幕当前位置继续。越过限位时阻力应逐渐增加。弹簧参数要在真实设备上调，同时检查减少动态效果和提高对比度的偏好。

## 等待状态由业务驱动

Loading Motion收录36款Canvas 2D动效。消息等待可用 `speech`，列表文字加载用 `textSkeleton`，通用等待用 `orbitDots`。任务开始后挂载，结束或组件卸载时调用 `destroy()`，配合可访问的状态文字。总量未知就用不定进度，有实测比例才显示百分比，成功反馈跟随真实结果。

## 视觉方案与交互验收

Oil公开文章前两节建议拿真实内容探索方向，让候选在字体、布局、色彩上拉开差异，选定后提炼字号、间距与配色。已有项目优先复用现有规范。`oil-ui` 0.34.9也区分单方向设计和按需多方案探索。

标签栏按W3C Tabs Pattern检查面板对应、焦点与选中态、方向键及激活方式。窄屏长标题下要能找到当前标签，关闭后焦点有去处。侧栏开关在收起后仍应易找，模态抽屉关闭后焦点回到触发处。

这次我阅读了公开文档，未安装或运行外部Skill。UI Moments、液态标签页、侧栏和横向标签栏视频只看了部分画面，具体动画源码及完整讲解仍缺，适合先作视觉参考。

延伸阅读　[求是 Skill：总原则、九种方法与工作流](/semantic/entities/sources/articles/qiushi-skill.md) · [私人收藏库与小红书增量续存](/semantic/entities/projects/private-favorites-library.md)

[《Modern Web 与 UI 收藏的实现、动效和设计参考》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/engineering/frontend-ui-guidance.md)
