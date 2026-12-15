---
type: Note
title: 蓝藻标注工作台：多人协作
description: 蓝藻工作台按数据集、版本和图片分工，管理员可以跨成员改标，任务归属与实际操作者分别保留。一次专项迁移将 qirz 的已完成和待标任务全部转给 tangshaokun，并将15份五级分割标注从 v1.3 补入 v1.2。
tags:
- cyanobacteria
- annotation
- collaboration
- accounts
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/cyanobacteria/annotation/multiuser.md
  title: 蓝藻标注工作台：多人协作（重写前全文）
- resource: "conversation://codex/01a20221-b5a4-70b3-a031-767fe52c46c0"
  title: "本人要求管理员可以修改其他成员负责的标注，并授权更新网站"
- resource: "conversation://codex/01a1f240-18d0-7e11-9ecc-5bad16b4fd24"
  title: "本人要求查看成员任务视图、按模型预测和标注类别筛选，明确复选框与分区按钮共同选择，并授权发布"
- resource: "conversation://codex/01a1ea38-a735-7063-b4d3-28871691bcb2"
  title: "本人要求修复管理员个人任务入口，明确我的任务文案，并授权修改后部署"
- resource: "conversation://codex/01a1e8bf-e80f-7213-a1c4-99cbb36d18a4"
  title: "本人反馈多人标注UI和分配逻辑太细，查看简化布局后明确要求修改并部署"
- resource: "https://www.sqlite.org/lang_transaction.html"
  title: "SQLite事务"
- resource: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/If-Match"
  title: "蓝藻标注工作台：多人协作 · MDN If-Match"
- resource: "https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html"
  title: "蓝藻标注工作台：多人协作 · OWASP Authorization Cheat Sheet"
---

# 蓝藻标注工作台：多人协作

## 多人共同完成一套标签

少坤担心多人同时标注会互相覆盖，决定按图片分工。分类与分割共用账号，任务由数据集、标注版本和图片共同确定。普通成员只看自己的任务，登录后优先续做上次版本的待办。管理员可在“我的任务”“全部图片”和具体成员之间切换，进度、筛选和翻页都跟随所选范围。

“团队分工”把未分配且未完成的图片均分给选定人员，管理员也能参加。成员行的“转交”把剩余任务交给另一人，“收回”让图片回到未分配池，已完成归属保留。分割只要有保存结果就算已标注，历史草稿也计入，分类看人工标签。预览后若有人又完成了图片，提交会返回409，刷新数量后重新确认。

## 改标、转交与管理员移交

管理员在可写版本选择其他成员后，可以直接修改、撤销或生成分割候选，负责人和分配修订保持原样，历史记实际操作者。v1.0 原标始终只读。保存时在事务内重新检查身份、权限和标签修订，旧页面遇到并发修改会提示冲突，分割草稿留在本地。草稿、浏览位置和撤销记录按账号隔离。管理员移交在同一事务中将目标成员升为管理员、原管理员降为成员，图片和历史随原任务保留。

## qirz 的整批任务迁移

少坤这次要求连同已完成进度一起转移。我先把 qirz 在 v1.3 新标的15份掩膜和分区补入 v1.2，另14份后补已在该版。涉及的任务中8张原属杜、1张原属孔，其中4张用 qirz 新标替换了杜的保存结果，原操作历史保留。

迁移后 qirz 在三个分割版本的任务归零。tangshaokun 当时的已完成数／任务总数分别为 v1.2 的84／404、v1.2.1 的33／1144、v1.3 的70／1099。分类没有 qirz 的分工，账号角色未变。

少坤截图里的20／270是 v1.3 筛选“出现4级重度水华”后的进度。页面随后改为并列显示筛选进度和账号总进度。空任务页也补上了空状态处理，保留版本、归属和筛选入口，载入图片后才启用编辑。

[对话《少坤要求管理员可以修改其他成员负责的标注，并授权更新网站》](conversation://codex/01a20221-b5a4-70b3-a031-767fe52c46c0) · [对话《少坤要求修复管理员个人任务入口，明确我的任务文案，并授权修改后部署》](conversation://codex/01a1ea38-a735-7063-b4d3-28871691bcb2)

延伸阅读　[工作台的数据集、标注版本与恢复入口](/semantic/entities/projects/cyanobacteria/annotation/workspace.md) · [蓝藻五级分割编辑器开发与上线历史（11月14—21日）](/episodic/2026/11/14/cyanobacteria-segmentation-editor-20261114-21.md) · [185张五级分割的三组损失与日期留出验证](/episodic/2026/11/24/experiments/cyanobacteria-185-losses-validation.md) · [提问前判断记录](/semantic/methods/independent-judgment.md)

[《蓝藻标注工作台：多人协作》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/cyanobacteria/annotation/multiuser.md)
