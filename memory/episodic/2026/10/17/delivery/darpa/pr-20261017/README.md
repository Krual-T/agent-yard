---
type: Research Record
title: DARPA 前后端 PR 发布记录与主题来源
description: 'DARPA 前端 #11 和后端 #32 首次发布后，又在原分支追加评测界面、知识工具与研究者修复。两份 PR 最后核对时均待合并、无冲突，完整文案已汇入同一篇飞书文档。'
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/17/delivery/darpa/pr-20261017/README.md
  title: DARPA 前后端 PR 发布记录与主题来源（重写前全文）
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/pr-20261017/README.md"
  title: "DARPA 前后端 PR 发布记录与主题来源 · original-research-record"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/11"
  title: "前端 PR #11"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/32"
  title: "后端 PR #32"
- resource: "s3://lifekernel/data/wiki/darpa/research-202610/pr-20261017/fullstack.md?versionId=26262a79-66e3-4dc7-b0d6-bb13bee644a8"
  title: "DARPA 前后端 PR 发布记录与主题来源 · fullstack.md"
- resource: "s3://lifekernel/data/wiki/darpa/research-202610/pr-20261017/backend.md?versionId=bae0dc1c-5285-4a45-b998-cd16aa4bb8a2"
  title: "DARPA 前后端 PR 发布记录与主题来源 · backend.md"
- resource: "https://lawftech.feishu.cn/docx/YXU8dkQ3KoWjbXxSYi3ctMQDnYg"
  title: "DARPA 前后端 PR 文案｜2026-10-18"
- resource: "https://applink.feishu.cn/client/chat/open?openChatId=oc_cfc2eaa4ae94b2ed3dc243c025d12cdd&position=46"
  title: "打开飞书消息"
- resource: "https://applink.feishu.cn/client/chat/open?openChatId=oc_cfc2eaa4ae94b2ed3dc243c025d12cdd&position=44"
  title: "打开消息"
- resource: "https://applink.feishu.cn/client/chat/open?openChatId=oc_cfc2eaa4ae94b2ed3dc243c025d12cdd&position=45"
  title: "打开消息"
---

# DARPA 前后端 PR 发布记录与主题来源

## 怎样确定这批 PR 包含什么

两仓库的远程 `main` 都停在 10 月 12 日，但 13 日曾向开发分支整合 `main`，尚未发布的知识库工作可追溯至 9 月 25 日。我按 `origin/main...<发布版本>` 核对最终差异，再用提交和工作树追溯主题。首次发布的前端 `4f8bd86c` 涉及 103 条提交、162 个文件，后端 `6d55497d` 涉及 174 条提交、770 个文件。

少坤确认的两个标题是：

- 前端 #11《【Feat】完善 DARPA 知识库、对标协作与评测交互》
- 后端 #32《【Feat】扩展 Agent Harness 与应用体系，完善知识库并新增评测能力》

两边都从独立工作树的 `user/tangshaokun/20261017_feat_darpa_platform` 提交到 `main`。前端按 7 项职责、后端按 8 项职责组织，先写目的和效果，再展开操作与实现。17 日晚发出正式 PR 和文案，随后补充队列恢复、组件扩展、调研分工和评测判分等说明。

## 18 日追加的两批改动

先把评测界面 `b8c87acb` 拣入前端为 `b7315793`，只增加对应的 16 个文件。后端已有配套接口。随后为加入知识工具和研究者修复，两端一起引入应用目录及 `general` 改名依赖。后端补齐角色继承、工具归属、历史恢复和模块完成状态，前端同步名称、图标与历史展示。独立历史筛选、隐藏 URL 参数和助手显示名调整留在其他任务。

最终前端为 `f9c72961`，后端为 `f61ca9af`。前端通过 104 项本地检查和 7 个真实后端场景，外层 Node 共计 105 项。后端推送时通过 48 项治理检查和 849 项业务回归，排除 5 项 external，有 5 项警告。两个 PR 均为 `TO_BE_MERGED`、`NO_CONFLICT`，未合入 `main`。统一飞书文档第 5 版的前端 44 条、后端 66 条与本地一致，链接和验证结果已发给少坤。

正式切换时，旧前端会把思考增量显示成正文，需先让前端识别新事件。数据库迁移链延续至 `20261018_0058`，切换 Taskiq 前还要检查并排空旧 Celery 任务。

延伸阅读　[DARPA PR 内容覆盖审阅](/episodic/2026/10/17/delivery/darpa/pr-20261017/review.md) · [DARPA 评测管理界面实施记录](/episodic/2026/10/17/investigations/darpa/benchmarking-eval/evaluation-ui-implementation-20261017.md) · [DARPA PR 功能与设计覆盖复核](/episodic/2026/10/17/delivery/darpa/pr-20261017/published-description-audit.md) · [DARPA 测试与提交门禁](/semantic/entities/projects/darpa/testing-governance.md)

[《DARPA 前后端 PR 发布记录与主题来源》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/17/delivery/darpa/pr-20261017/README.md)
