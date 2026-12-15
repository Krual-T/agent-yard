---
type: Research Record
title: DARPA develop 新增改动 PR（2026-10-19）
description: 'DARPA 测试发布前，少坤要求把 develop 中尚未发布的改动拆成前端 #12 和后端 #33。两个 PR 完成回归后保留历史合入 main，发布工作树随即更新并重新构建 test 制品。'
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/19/delivery/darpa/pr-20261019/README.md
  title: DARPA develop 新增改动 PR（2026-10-19）（重写前全文）
- resource: "conversation://codex/01a152a5-11e4-7d83-8e69-53782e083115"
  title: "DARPA develop 新增改动 PR（2026-10-19） · owner-create-pr-20261019"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/12"
  title: "DARPA develop 新增改动 PR（2026-10-19） · fullstack-pr-12"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/33"
  title: "DARPA develop 新增改动 PR（2026-10-19） · backend-pr-33"
- resource: "s3://lifekernel/data/wiki/darpa/research-202610/pr-20261019/fullstack.md?versionId=6c1df436-057b-4ee6-8889-075b11eb4702"
  title: "DARPA develop 新增改动 PR（2026-10-19） · fullstack.md"
- resource: "s3://lifekernel/data/wiki/darpa/research-202610/pr-20261019/backend.md?versionId=5397c8fe-b446-4f5c-8327-1f6353506cfe"
  title: "DARPA develop 新增改动 PR（2026-10-19） · backend.md"
---

# DARPA develop 新增改动 PR（2026-10-19）

发布准备期间发现，前后端此前挑选提交形成了两条历史，直接看分支差异容易把已发布内容也带进 PR。少坤要求分别提交尚未进入 `main` 的改动。执行时复用了 `fayu-dev-tsk` 上的 `test-deploy-20261019` 嵌套工作树，两个来源分支各自合入当前 `origin/main`，接续历史后文件内容与原 `develop` 完全一致，三点差异只剩未发布部分。主目录的 `develop` 和已有编辑器配置修改都保留了。

前端 #12 完善 Agent 调试台历史筛选与会话归属，涉及 15 个文件，新增 325 行、删除 94 行。类型检查通过，13 个变更脚本的 ESLint 留有一条既有未使用变量警告。`pnpm test:agent` 实跑 105 个顶层测试，含 104 个本地测试和 1 个真实后端包装测试，内部 10 个 FastAPI 场景全部通过，覆盖同名助手、跨应用筛选、内容保留和删除归属等行为。

后端 #33 统一主助手名称并整理模块待办，涉及 5 个文件，新增 21 行、删除 12 行。正式推送前通过 48 项治理检查和 660 项关联回归，按规则排除 5 项 external，留下 5 条依赖弃用警告。业务回归耗时 1,393.82 秒，涉及真实数据库、队列、进程和 Docker，未测外部模型回答质量。

少坤批准后，两个 PR 于 16:44 先后以 `no-fast-forward` 合入，云效均返回 `MERGED`。前端 `main` 更新至 `1249476d`，后端至 `d37c5e15`。合并后文件与已验证提交一致，沿用回归结果，发布工作树快进后重新构建正式版和 demo 并发布 test。来源分支保留。

延伸阅读　[DARPA 测试机发布记录](/semantic/entities/projects/darpa/test-deployment-preflight.md)

[《DARPA develop 新增改动 PR（2026-10-19）》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/19/delivery/darpa/pr-20261019/README.md)
