---
type: Note
title: 白山智能撰写 UI 设计参考
description: 11月10日按现有写作流程制作六场景交互参考，采用协作区与文稿区布局；Figma配色待核对，等待本人反馈
tags: [datgs, baishan, writing, product-design, ui]
status: draft
generated:
  by: agent:jarvis
sources:
  - resource: conversation://codex/01a1c48a-6140-7db3-ba71-5fb38c3b974b
    author: human:tang-shaokun
    title: 2026-11-10要求参考前后端写作流程制作UI参考，Figma只借鉴风格颜色，并强调运用产品设计与UI设计技能
  - resource: https://www.figma.com/design/edtAP7rR2JMHx0O3CArBO1/?node-id=733-878
    title: 白山混合智能决策平台初步设计稿，本轮未成功读取
  - resource: git://datgs-frontend/ccabdb2ec
    title: 开发机前端当前主检出，写作组件和白山品牌配置只读核查
  - resource: git://datgs-backend/0bfbadee97df
    title: 开发机后端当前主检出，写作阶段与正文版本合同只读核查
---

# 白山智能撰写 UI 设计参考

## 已确认的范围

2026-11-10，汤少坤要求设计撰写模块 UI：已有 Figma 初稿仅参考风格和颜色，具体流程以当前前后端为依据；先交付可讨论的 UI 参考，再根据本人想法微调。随后强调需要产品设计和 UI 设计指导，善用 Skill。

本轮使用 `product-management` 的 Jobs to Be Done 梳理阶段任务，使用 `frontend-design` 组织界面与视觉，用 `visualize` 制作可点击场景。目标用户暂按专题报告撰写者处理；本人尚未确认更细的用户角色、使用频率或痛点优先级。有关用户行为和收益的设计推断仍属待验证假设。

## 首版设计判断，待本人反馈

用户需要把研究问题转成可审核、可修改和可交付的报告。界面的优先级随阶段变化：确认需求和方案时便于作决定，运行时知道在做什么、能否继续，成稿后便于阅读和处理修改。

| 场景 | 当前要完成的事 | 页面重点 |
| --- | --- | --- |
| 发起写作 | 说明主题、读者、篇幅与资料范围 | 体裁、自然语言输入、附件、知识库、数据仓库和联网开关 |
| 确认任务 | 核对系统理解与实际要求 | 结构化写作任务、补充意见、确认任务；信息不足时先澄清 |
| 确认方案 | 判断研究问题与思路是否适合 | 右侧研究方案、左侧协作意见，产物旁放确认动作 |
| 调研撰写 | 了解当前阶段，必要时暂停并继续 | 方向级过程、已完成产物；初稿审读时正文只读 |
| 阅读成稿 | 通读、核对引用、定位需修改的段落 | 扩大正文阅读区，保留目录、引用、批注、对话改稿和Word导出 |
| 确认修改 | 决定每处改动是否采用 | 原文与修改对照、逐项采用或保留、全部采用 |

推荐使用“左侧协作、右侧文稿”的主体布局，四个用户可理解的阶段为需求确认、研究规划、调研撰写、成稿修订。后台九阶段保留在执行过程里。历史任务放在抽屉中，成稿后进一步扩大正文空间。采用按当前任务展示信息的方法，可参考 [NN/g复杂应用设计指南](https://www.nngroup.com/articles/complex-application-design/)。

视觉暂沿用源码中的白山品牌蓝 `#0A85FF`，浅灰工作台、白色文稿区、深色正文；主按钮采用更深的蓝色保证文字对比度。界面采用无衬线字，正文阅读采用宋体类字体。Figma 网页未返回设计内容，浏览器连接不可用，不能把这一版配色视为已对齐 Figma。

## 与现有实现的衔接

开发位置为 `fayu-dev-tsk:/home/tsk/projects/datgs/`，前后端独立仓库。2026-11-10只读核查前端 `ccabdb2ec`、后端 `0bfbadee97df`；本轮没有修改产品仓库或部署服务。

- 阶段链为写作意图 → 宏观调研 → 研究方案 → 深度调研 → 证据综合 → 写作蓝图 → 正文撰写 → 正文审验 → 反馈修订。写作意图和研究方案两处要求用户确认；提出意见后修改当前阶段产物并再次确认。
- 三种体裁为通用长文、专报、皮书文章，创建后不能切换。知识库、数据仓库和联网选择由会话配置承载。
- “阶段”和“运行状态”分别展示。当前运行中、待回答、暂停、失败以及本轮完成，对应不同动作；回答确认和暂停续跑须接续原轮次。原型用即时场景切换模拟后台生成过程。
- 正文撰写和审读期间仅预览；反馈修订阶段允许批注及编辑。改稿先生成候选，逐项采用或保留，全部决定后统一形成新版本；全部保留不产生新版本。
- 手动保存及恢复旧版会让旧正文上的开放批注和候选失效，恢复旧版会创建新的正文版本。原型保留相应提示。
- 当前前端主导出入口为 Word。后端还支持其他格式，但本轮没有把格式选择扩成主界面功能。
- 正文编辑和版本恢复是已存在的后端能力，本参考将其显式呈现；正式接入仍需按接口完成。工作区公共文件有固定范围，原型未开放深度调研内部材料树。

源码入口：前端 `src/components/write/WriteContainer.tsx`、`adapters/stageMatrix.ts`、`WriteGateDock.tsx`、`WriteComposer.tsx`、`WriteArticleWorkspace.tsx`、`src/services/writeService.ts`、`src/theme/custom-themes.css:154`；后端 `app/modules/agent/applications/write/stage_service.py:30`、`article_service.py:838`、`repositories/write_revision_repository.py:538`、`workspace_paths.py:15`。

## 参考稿与后续

会话内交互参考的可编辑源文件为 `/home/Shaokun.Tang/.codex/visualizations/2026/11/10/01a1c48a-6140-7db3-ba71-5fb38c3b974b/baishan-writing-ui.html`。内容为演示样例，不连接业务后端；可预览六种场景以及澄清、暂停、审读和中断状态。

主流程点击检查在1024像素与320像素宽度下通过，覆盖六场景渲染与宽度、两次确认、方案修改、暂停与继续、初稿只读、批注、逐项改稿、编辑和恢复。桌面画面已渲染查看。Figma 视觉核对及本人对布局和交互的反馈仍待继续。
