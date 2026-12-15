---
type: Note
title: 白山智能撰写 UI 设计参考
description: 少坤为白山智能撰写选定了首发后出现的顶部三节点时间轴，中央随任务切换对话、确认文本、智能体过程和正文。成稿后收起时间轴，通过标题旁图标回看产出，批注与改稿按需展开。
tags:
- datgs
- baishan
- writing
- product-design
- ui
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/datgs/writing-ui-design.md
  title: 白山智能撰写 UI 设计参考（重写前全文）
- resource: "conversation://codex/01a1c48a-6140-7db3-ba71-5fb38c3b974b"
  title: "2026-11-10至11日撰写UI讨论；从阶段流程到成稿阅读、对话改稿、产物回看及展示层级"
- resource: "https://www.figma.com/design/edtAP7rR2JMHx0O3CArBO1/?node-id=733-878"
  title: "白山混合智能决策平台初步设计稿；网页未成功读取，后续以本人提供的截图与SVG核对视觉"
- resource: "git://datgs-frontend/ccabdb2ec"
  title: "开发机前端当前主检出，写作组件和白山品牌配置只读核查"
- resource: "git://datgs-frontend/60a8d1b746fed49a331e7550ae90628c2d6fc710"
  title: "2026-11-11 develop 隔离基线；箴研 /chat/agent_chat 消息、工具行和澄清卡真实组件"
- resource: "git://datgs-backend/e24667e68610"
  title: "开发机后端当前主检出，写作阶段与正文版本合同只读核查"
- resource: "https://www.nngroup.com/articles/progressive-disclosure/"
  title: "NN/g 对分阶段展示的说明"
- resource: "https://www.nngroup.com/articles/progress-indicators/"
  title: "系统状态与进度反馈建议"
---

# 白山智能撰写 UI 设计参考

## 让用户看得见进展，知道何时需要决定

少坤希望初次打开页面时只看到输入框和简短引导。首条消息发出后，顶部一次显示「写作意图 → 研究方案 → 启动撰写」。宏观调研和方案生成放在第一段连接线上，深度调研、证据综合和蓝图放在第二段，正文生成与全文整理归入第三节点。连接线可展开查看内部进度与产物。只有意图和方案需要确认，启动撰写自动发生。

中央保留一个限宽工作区。澄清时使用箴研问答和表单，确认时展示完整文本与调整入口，自动执行时展示对应智能体的检索、阅读、核对与材料。深度调研从总控的委派记录进入各方向专家，再返回父级。少坤强调用布局传达层次，因此减少分割线和灰色说明，取消常驻任务视窗、知识卡片与独立审验页。初稿可提前只读预览。

## 成稿后把空间留给阅读

左栏只放目录。标题左侧蓝色图标展开「写作产出」，列出正文、写作要求、研究方案、宏观调研报告、调研报告和写作蓝图。切换资料时保留改稿进度，返回正文恢复阅读位置。

选中文字可加批注，原文高亮与右侧批注互相定位。底部输入整篇修改要求后展开右侧对话，与批注共用可关闭的侧栏。正文旁显示运行状态或待处理数量。全部候选决定后统一更新正文，全部保留原文时版本不变。

独立原型 `baishan-writing-timeline.html` 采用附件的浅蓝侧栏、白色正文和主色 `#008AE6`，编译了箴研原生展示组件。在 1440 和 320 像素宽度下各通过 93 项浏览器检查。过程和六处改稿候选使用演示数据，未接后端或真实 Word 下载，调整后的视觉仍待少坤确认。

延伸阅读　[白山撰写界面的组件与 API 映射](/semantic/entities/projects/datgs/writing-ui-api-map.md)

[《白山智能撰写 UI 设计参考》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/datgs/writing-ui-design.md)
