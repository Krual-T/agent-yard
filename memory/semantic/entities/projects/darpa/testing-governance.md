---
type: Note
title: DARPA 测试与提交门禁
description: DARPA 的本地门禁按改动影响选测，commit 检查暂存差异，push 检查全部引用的累计差异，ci 执行完整回归。少坤想减少重复运行，并提出让独立测试智能体设计用例，与业务实现进行代码对抗。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/testing-governance.md
  title: DARPA 测试与提交门禁（重写前全文）
- resource: "git://lifekernel/263ccb9/wiki/projects/darpa-benchmark-retrieval-model.md"
  title: "DARPA 测试与提交门禁"
- resource: "conversation://codex/01a1475e-d495-7011-82f8-8910e70fd187"
  title: "DARPA 测试门禁修复"
- resource: "conversation://codex/01a14a8a-b021-7880-80c6-1cafbd9796f1"
  title: "逐日补复盘"
- resource: "git://lifekernel/cabc4621e8e9e089c6c5e082abdcc20068530891/wiki/projects/lifekernel-pre-question-judgments.md"
  title: "DARPA 测试与提交门禁 · original-record-1"
- resource: "conversation://codex/01a14d21-e76f-7303-b40c-58462a8718ab"
  title: "本周复盘"
- resource: "s3://lifekernel/data/daily_log/2026/10/17/runs/20261018T102430%2B0800/project-dialogues/codex-lifekernel/drafts/codex-lifekernel-2026-10-17-dialogue-0004.md"
  title: "17 日 PR 改写记录"
- resource: "conversation://codex/01a14a33-53dc-7de2-9c15-6c0d2546252a"
  title: "17 日界面讨论"
- resource: "https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents"
  title: "Anthropic 的 Agent 评测实践"
- resource: "https://crfm.stanford.edu/2022/11/17/helm.html"
  title: "Stanford HELM 的场景覆盖与多指标方法"
- resource: "https://docs.langchain.com/langsmith/analyze-an-experiment"
  title: "LangSmith 的实验结果分析"
- resource: "s3://lifekernel/data/daily_log/2026/10/16/runs/20261018T013245%2B0800/project-dialogues/codex-lifekernel/drafts/codex-lifekernel-2026-10-16-dialogue-0009.md"
  title: "16 日测试提问"
- resource: "https://istqb.org/wp-content/uploads/2024/11/ISTQB_CTFL_Syllabus_v4.0.1.pdf"
  title: "DARPA 测试与提交门禁 · ISTQB CTFL v4.0.1"
- resource: "s3://lifekernel/data/daily_log/2026/10/16/runs/20261018T013245%2B0800/project-dialogues/codex-lifekernel/drafts/codex-lifekernel-2026-10-16-dialogue-0011.md"
  title: "当日事件 17—19"
- resource: "s3://lifekernel/data/daily_log/2026/10/16/runs/20261018T013245%2B0800/project-dialogues/codex-lifekernel/drafts/codex-lifekernel-2026-10-16-dialogue-0003.md"
  title: "入口纠正原文"
- resource: "s3://lifekernel/data/daily_log/2026/10/16/runs/20261018T013245%2B0800/project-dialogues/codex-lifekernel/drafts/codex-lifekernel-2026-10-16-dialogue-0008.md"
  title: "冻结方案说明与本人撤回"
- resource: "conversation://codex/01a14acb-5b3b-7fc1-aff4-c4ada780b235"
  title: "本轮来源"
---

# DARPA 测试与提交门禁

少坤希望测试回答两个问题，改动本身是否有效，受它影响的行为是否仍然成立。他说测试太死板，想省掉的是“反复跑同一批测试”。当时 commit 和 push 之间没有跨调用结果缓存，两次选测可能重叠。他还提出让独立于业务开发的智能体从测试行业专家的角度设计用例，再“用代码进行对抗”。角色如何组织、怎样裁决结果和复用已有验证，当时都还没实施。

### 已落地的门禁

当时远端没有 CI。后端 `AGENTS.md` 引用 fullstack 仓库里的测试 Skill，模块保留架构约束。Skill 集中说明执行时机、自动与人工分工、何时扩大范围或停止。commit 按暂存变更选测，push 按所有引用的累计差异选测，完整回归留给本地 ci。测试 Git Hook 时要清除指向真实仓库的环境变量，否则临时仓库里的操作可能写回真实仓库。PostgreSQL fixture 可共用定义，各测试数据库独立。

前端 `4f8bd86c` 把 5 项模拟 API 测试换成真实后端集成场景。`npm run test:agent` 的 95 项本地测试和 5 项集成测试全部通过，覆盖取消、编辑与回答的迟到响应隔离、人物会话管理和发送目标。恢复校验需要 DeepSeek 配置，可用 `DARPA_FRONTEND_TEST_ENV` 指向已有配置文件。数据库锁暂停了后台执行，验证集中在请求受理与会话状态，未评估模型生成质量。

后端补齐迁移、资源和脚本的测试关联，worker 回归改用真实 Taskiq 启停。`319b7f70..b00a4169` 累计门禁通过 48 项治理和 1,748 项业务测试，1 项因缺少真实 PaddleOCR 配置跳过，33 项外部测试按规则排除。改动已合入开发机 `develop`，未向远端推送或重启开发服务。

延伸阅读　[DARPA 测试指导与门禁修改记录](/episodic/2026/10/14/investigations/darpa/2026-10-14-testing-policy-audit.md) · [DARPA 开发环境历史与提交映射](/semantic/entities/projects/darpa/development-history.md) · [提问前判断记录：2026-W42](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/lifekernel/pre-question-judgments/2026-W42.md)

[《DARPA 测试与提交门禁》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/testing-governance.md)
