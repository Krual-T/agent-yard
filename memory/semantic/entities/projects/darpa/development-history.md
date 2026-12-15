---
type: Note
title: DARPA 开发环境历史与提交映射
description: DARPA 前后端独立维护 Git 历史，开发成果曾通过挑选提交和普通合并两种方式进入 main。判断功能是否交付，需要对照 PR 基线、最终文件内容和实际部署版本。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/development-history.md
  title: DARPA 开发环境历史与提交映射（重写前全文）
- resource: "/episodic/2026/10/17/delivery/darpa/pr-20261017/published-description-audit.md"
  title: "DARPA PR 功能与设计覆盖复核"
- resource: "/episodic/2026/10/17/delivery/darpa/pr-20261017/README.md"
  title: "DARPA 前后端 PR 发布记录与主题来源"
- resource: "/semantic/entities/projects/darpa/testing-governance.md"
  title: "DARPA 测试与提交门禁"
- resource: "/episodic/2026/10/17/delivery/darpa/pr-20261017/review.md"
  title: "DARPA PR 内容覆盖审阅"
- resource: "/semantic/entities/you.md"
  title: "汤少坤"
- resource: "/episodic/2026/10/14/investigations/darpa/2026-10-14-testing-policy-audit.md"
  title: "DARPA 测试指导与门禁修改记录"
- resource: "/semantic/entities/projects/darpa/task-queue.md"
  title: "DARPA 后台任务与 Taskiq 切换"
- resource: "conversation://codex/01a15ca3-e11e-7811-bb73-854d1874f48b"
  title: "DARPA 开发环境历史与提交映射 · owner-document-reader-pr-20261021"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/18"
  title: "DARPA 开发环境历史与提交映射 · document-reader-frontend-pr-20261021"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/41"
  title: "DARPA 开发环境历史与提交映射 · document-reader-backend-pr-20261021"
- resource: "conversation://codex/01a14a8a-b021-7880-80c6-1cafbd9796f1"
  title: "DARPA 开发环境历史与提交映射 · owner-pr-collaboration-reflection-20261018"
- resource: "conversation://codex/01a14a30-791e-79a2-a1fe-14dcdb5e69a5"
  title: "DARPA 开发环境历史与提交映射 · owner-pr-review-scope-20261017"
- resource: "conversation://codex/01a13e22-61de-7c20-93b6-b65b96d1c9de"
  title: "DARPA 开发环境历史与提交映射 · owner-git-history-normalization-20261015"
- resource: "git://lifekernel/263ccb9/wiki/projects/darpa-dev-environment.md"
  title: "DARPA 开发环境历史与提交映射"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/12"
  title: "前端 PR #12「【Feat】完善 Agent 调试台历史筛选与会话归属」"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/33"
  title: "后端 PR #33「【Opt】统一主助手显示名称并整理模块待办」"
- resource: "https://lawftech.feishu.cn/docx/YXU8dkQ3KoWjbXxSYi3ctMQDnYg"
  title: "同一篇飞书文档"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/11"
  title: "前端 PR #11「【Feat】完善 DARPA 知识库、对标协作与评测交互」"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/32"
  title: "后端 PR #32「【Feat】扩展 Agent Harness 与应用体系，完善知识库并新增评测能力」"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/27"
  title: "后端 PR #27「【Feat】完善知识库检索、解析与管理流程」"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/3"
  title: "前端 PR #3「【Feat】完善 Agent 对话体验与知识库管理」"
---

# DARPA 开发环境历史与提交映射

## 开发环境与历史映射

DARPA 最初在 `fayu-dev-tsk` 建立 fullstack 仓库和独立嵌套的后端仓库，使用 CPython 3.12、pnpm 10.34.5。少坤指定前端 7000、后端 7006，同机 6006 属于 DATGS。早期知识库与会话功能经前端 #3、后端 #27 合入 `main`，合并提交分别为 `8f87428d`、`104a2aa7`。

后续两个仓库改用 `develop` 开发。一次 Git Hook 测试继承真实仓库定位变量，临时仓库身份很可能因此写入后端配置。门禁后来在启动 pytest 前清除 Git 本地环境变量。按少坤要求，开发机前端 10 条、后端 19 条分支从 `codex/` 改为 `dev/`，后端 36 个提交修正常用身份。核对 143 个候选提交后产生 52 个新对象，保留文件树、时间、合并关系和未提交工作，未推送中央远程。旧副本合并前可用 `darpa-git-cleanup-20261015-JpQtOQ` 下两仓的 `commit-map.txt` 对照历史。

## 哪些功能进入了 main

平台整合 PR 前端 #11、后端 #32 通过 `cherry-pick -x` 补入评测界面、应用目录和知识工具等改动，合并到 `f85000b7`、`83686719`。此时与 `develop` 比较仍有前端 15 个、后端 5 个文件不同。调试台历史筛选、会话归属、助手选择保存、“专业版”显示名和模块待办随后经 #12、#33 合入 `1249476d`、`d37c5e15`，文件与已验证的开发版一致，已部署 test。

文件阅读器另提前端 #18 `d08750a8`、后端 #41 `af0bd777`，支持连续 PDF 阅读、缩放、原件预览、双语摘要、归属展示和文档去重分页。提审时两者尚未合并。前端通过 29 项回归，浏览器手势和视觉待验。后端两次通过 48 项治理检查和 914 项业务测试，SSH 推送均以 141 退出，少坤授权跳过同一提交的重复门禁后经 HTTPS 推送成功。

少坤反馈双标签页下资料持续加载，刷新后恢复。复查 14 份资料时直连约 0.08 秒、代理约 0.27 秒，SSE 保持连接也能读取。缺少故障当时的浏览器请求记录，连接耗尽的猜测尚未核实。

延伸阅读　[DARPA develop 新增改动 PR（2026-10-19）](/episodic/2026/10/19/delivery/darpa/pr-20261019/README.md) · [DARPA 开发机前后端联调环境](/semantic/entities/projects/darpa-dev-environment.md) · [DARPA Agent 角色、资源与平行对话](/semantic/entities/projects/darpa/agent/architecture.md) · [DARPA 测试机发布记录](/semantic/entities/projects/darpa/test-deployment-preflight.md)

[《DARPA 开发环境历史与提交映射》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/development-history.md)
