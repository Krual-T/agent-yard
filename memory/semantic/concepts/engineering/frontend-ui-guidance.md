---
type: Knowledge Note
title: Modern Web 与 UI 收藏的实现、动效和设计参考
description: 由9条小红书收藏追到 Modern Web、Apple Design、Loading Motion 和 Oil 原文，整理使用分工、交互检查项与尚未精读的视频
status: draft
tags: [frontend, ui, interaction, animation, accessibility, skills]
sources:
  - id: xhs-captions
    resource: s3://lifekernel/data/wiki/frontend-ui/2026-11-25/xhs-caption-excerpts.json?versionId=1a1e8f98-a2db-4be2-b851-e92058611a85
  - id: modern-web
    resource: https://developer.chrome.com/docs/modern-web-guidance
    author: Google Chrome
  - id: apple-design
    resource: https://github.com/emilkowalski/skills/blob/main/skills/apple-design/SKILL.md
    author: Emil Kowalski
  - id: loading-motion
    resource: https://github.com/csdjk/loading-motion-skill
    author: csdjk
  - id: oil-article
    resource: https://book.oiloil.org/articles/ai-ui-design
    author: Oil 欧呦
  - id: oil-ui
    resource: https://github.com/oil-oil/oil-ui/blob/main/SKILL.md
    author: Oil 欧呦
  - id: tabs-apg
    resource: https://www.w3.org/WAI/ARIA/apg/patterns/tabs/
    author: W3C WAI
generated:
  by: agent:jarvis
  at: "2026-12-15T20:18:04+08:00"
---

# Modern Web 与 UI 收藏的实现、动效和设计参考

2026-11-25，按本人要求整理本次新增收藏中的9条 UI 材料。收藏清单继续由[私人收藏库](/semantic/entities/projects/private-favorites-library.md)维护；本页保存实现时可复用的知识和原文入口。外部 Skill 按资料阅读，本轮完成知识入库，尚未安装或运行这些项目。

建议按当前问题取材料：浏览器能力和兼容性查 Modern Web；手势、动画连续性查 Apple Design；等待状态选 Loading Motion；视觉方向与画面打磨参考 Oil 的文章和公开 Skill；短视频作为具体组件的视觉参考。

## 收藏与阅读范围

以下笔记均在已登录的普通 Chrome 中读到正文。视频只查看了部分画面，尚未做完整转写或逐项复现；有独立项目时继续阅读其公开文档。标题中的星标、热度和排名保留在原始摘录中，本页按具体内容判断用途。

| 收藏 | 已读内容与确认的来源 | 如何使用、接续位置 |
| --- | --- | --- |
| [UI 微交互动效第5期](https://www.xiaohongshu.com/explore/6b064c40000000002a00f78e) | lobby；正文与36格 UI Moments 画面，含 Magnetic Button、Pull Cord Lamp、Hold to Confirm 等；正文写预计开源 | 作为反馈与状态过渡参考；需继续核对实际代码开放情况 |
| [Loading Motion](https://www.xiaohongshu.com/explore/6afd8a4c0000000026012fe8) | L；正文直接链接 [csdjk/loading-motion-skill](https://github.com/csdjk/loading-motion-skill)；已读 README、SKILL 与36款索引 | 按业务状态选款，接入约束见下文；尚未在项目中运行 |
| [UI 微交互动效第4期](https://www.xiaohongshu.com/explore/6b0404920000000025012227) | lobby；正文、36格画面与作者置顶评论；评论给出 [guanmo-ai](https://github.com/guanmo-ai) 主页，画面标注 ui-moments | Swipe Confirm、Download Ring 等视觉参考；当日直接访问对应仓库返回404，保留代码待核对状态 |
| [UI侧栏开关、标签与圆角](https://www.xiaohongshu.com/explore/6b041568000000001603e14b) | skill大王王王王；正文与部分侧栏展开、收起画面 | 用于检查开关位置、点击目标和形状衔接；视频的完整讲解尚未提取 |
| [液态标签页复刻](https://www.xiaohongshu.com/explore/6b0012e2000000001c031959) | 设计招财头；正文、开头画面与置顶评论；画面显示 SVG Continuous Path 和 Spring(380, 28)，作者称源码、教程在粉丝群 | 保存为连续轮廓动效案例；公开正文未提供可直接回读的源码地址 |
| [横向标签栏的5个细节](https://www.xiaohongshu.com/explore/6afbae3b000000002c00daa1) | skill大王王王王；正文、1分18秒视频开头与作者评论；作者表示原作者尚未确认 | 继续精读视频后再逐项记录其“五个细节”；当前先使用下文有原始规范支持的检查项 |
| [Apple Design Skill](https://www.xiaohongshu.com/explore/6af82e7f0000000025012aea) | 云说时光；全文与其直接链接的 [apple-design/SKILL.md](https://github.com/emilkowalski/skills/blob/main/skills/apple-design/SKILL.md) | 已读第三方整理的手势、材质、字体和无障碍规则；具体数值需结合组件验证 |
| [Modern Web Guidance](https://www.xiaohongshu.com/explore/6af739b9000000002a02e25b) | 🦈；全文、Google 官方介绍、入口 Skill、源仓库 README 和 Navigation Drawer 指南 | 作为现代浏览器实现与兼容性入口；只在具体任务涉及旧代码改造时考虑 legacy-scan |
| [如何使用 AI 做出有高级感的设计](https://www.xiaohongshu.com/explore/6af6f19a000000002b03e355) | oil欧呦；31分03秒视频正文与开头，定位到[同名文章](https://book.oiloil.org/articles/ai-ui-design)；已读公开的前两节，并补读同作者的 oil-ui 公开入口 | 提取视觉方向探索与规范固化方法；文章后续 Pro 部分和完整视频尚未精读 |

## Modern Web：按组件查浏览器实现

[官方项目](https://github.com/GoogleChrome/modern-web-guidance)包含浏览器能力、性能、可访问性和兼容性指南，[源仓库](https://github.com/GoogleChrome/modern-web-guidance-src)维护内容、CLI 和评测。[入口 Skill](https://github.com/GoogleChrome/modern-web-guidance/blob/main/skills/modern-web-guidance/SKILL.md)采用“围绕一个具体能力搜索 → 取回相关指南 → 按浏览器目标实现与验证”的流程，适合做组件时定点查阅。

本轮实读的 [Navigation Drawer](https://github.com/GoogleChrome/modern-web-guidance/blob/main/skills/modern-web-guidance/guides/ui-components/navigation-drawer.md)先区分纯模态抽屉和宽屏时转为常驻侧栏的组件，再决定 dialog 或 popover 方案；其拖动依靠浏览器滚动与 scroll snap，支持跟手和中途改变方向。采用时同时读取指南末尾的 fallback，核对目标浏览器对滚动时间线、初始滚动位置等能力的支持情况。

这里值得保留的是选型顺序：先确定组件语义、交互状态和支持范围，再选动画机制。Google 的抽屉示例可用原生滚动实现连续手势；Apple Design 的弹簧建议适合需要自行控制运动的组件。两份资料可以按组件机制互补。

## Apple Design：把连续性写成可检查行为

Emil Kowalski 的 [apple-design](https://github.com/emilkowalski/skills/blob/main/skills/apple-design/SKILL.md)把 Apple WWDC 演讲中的设计原则转成 Web 做法。它是第三方整理的 Skill。此次提取：按下即反馈、拖动持续跟手、松手承接速度、中途反向从屏幕当前值继续、边界阻力渐增。材质层次和字距也服务于层级与可读性。

实现时重点验证一次连续操作：拖动 → 松手 → 动画中再次抓住 → 反向拖动，检查跳变、输入锁定与速度衔接；再检查减少动态效果、提高对比度等偏好。具体弹簧参数作为调试起点，按真实组件和设备调整。

## Loading Motion：状态语义与实例生命周期一起接入

[SKILL](https://github.com/csdjk/loading-motion-skill/blob/main/skills/loading-motion/SKILL.md)和[索引](https://github.com/csdjk/loading-motion-skill/blob/main/skills/loading-motion/references/catalog.md)列出36款 Canvas 2D 动效。例如 `speech` 用于消息等待，`textSkeleton` 用于列表文字加载，`orbitDots` 用于通用等待。

其接入要求包括：任务开始后挂载，完成或组件卸载时 `destroy()`；配合可访问的状态文字；有实测比例才显示百分比，真实成功后才切成功状态。未知总量用不定进度。画廊中的自动进度仅作演示，接入时由业务结果驱动。本轮未运行其代码，也未测量动画开销。

## Oil：先确定视觉方向，再固化规范

同名文章的[公开前两节](https://book.oiloil.org/articles/ai-ui-design)建议：围绕真实内容与偏好探索视觉方向，需要比较时让字体、布局、色彩真正拉开差异；选定后提炼字号、间距、配色等规范，保持后续页面一致。对于已有规范的项目，复用项目现有权威位置中的规范。

补查的 [oil-ui 公开入口](https://github.com/oil-oil/oil-ui/blob/main/SKILL.md)当日版本为0.34.9，已把单方向轻流程与按需多方案探索分开，并按改动范围安排截图和评审。当前工作应按具体任务选择投入，结合已有 frontend-design、React 性能和界面审查能力使用。文章中的模型偏好属于作者经验，当前未做模型效果对照。

## 标签栏与侧栏：下一次实现时的检查项

下表是结合 [W3C Tabs Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/tabs/)、上述实现资料和视频线索整理的工作建议；短视频自身的完整要点待精读后补入对应来源行。

| 对象 | 要检查的实际行为 |
| --- | --- |
| 标签栏 | 当前标签和内容面板一一对应；选中态与键盘焦点可辨；箭头键、Enter/Space 按激活模式工作 |
| 标签溢出 | 窄屏和长标题下仍能找到、滚动到当前标签；翻页箭头和关闭按钮留足空间，不遮挡标签 |
| 关闭标签 | 删除当前标签后，把焦点交给合理的相邻标签；最后一个被关闭后仍有明确去处 |
| 侧栏开关 | 展开、收起后开关仍容易定位；名称和图标说明实际动作；模态抽屉关闭后焦点回到触发处 |
| 液态轮廓与微动效 | 快速连续切换、反向和尺寸变化时检查轮廓断裂、裁切与跳变；关闭动态效果后仍有清楚反馈 |

后续使用本页时，先读取与当前组件对应的原文，再在项目的真实视口、输入方式和状态下验证。需要复刻短视频的具体动作时，从表中的接续位置补看，不把未读视频当作已提取的规则。

## 留存与接续

小红书9条 UI 正文和1条[求是 Skill](/semantic/entities/sources/articles/qiushi-skill.md)正文共10条摘录，合计8,669字节，已保存为 [RustFS 固定版本](s3://lifekernel/data/wiki/frontend-ui/2026-11-25/xhs-caption-excerpts.json?versionId=1a1e8f98-a2db-4be2-b851-e92058611a85)，指定版本回读与原摘录逐字节一致。摘录只含标题、正文和去掉查询参数的来源地址；视频、图片及登录信息未归档。可直接回看的公开文档保留原始 URL。

待接续：侧栏与横向标签栏视频完整精读；液态标签页可回读代码来源；UI Moments 仓库开放状态；Oil 完整视频或获授权的文章后半部分。上述缺口各自在来源行保留，不影响已核对公开文档的定点使用。
