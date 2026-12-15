---
type: Note
title: DARPA 调研与写作协作
description: DARPA 对标镜鉴精简后由主助手负责综合判断与成果核对，子智能体只保留资料调研专家。通用调研方法已复用到 LifeKernel，独立研究者的知识工具缺失得到修复，完整调研质量仍待验收。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/agent/research-and-writing.md
  title: DARPA 调研与写作协作（重写前全文）
- resource: "conversation://codex/01a16964-319c-7402-b51c-0e637ef45208"
  title: "DARPA 调研与写作协作 · owner-benchmarking-merge-and-deploy-20261023"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_backend/change/59"
  title: "DARPA 调研与写作协作 · benchmarking-research-only-pr-20261023"
- resource: "conversation://codex/01a16906-c5ad-75e2-9d01-6c1b0b1f4060"
  title: "DARPA 调研与写作协作 · owner-benchmarking-scope-20261023"
- resource: "git://darpa_backend/49e8b632a035ccf11d247cc7c6183d309119c418/app/modules/agent/applications/benchmarking/assistants/main/definition.py"
  title: "DARPA 调研与写作协作 · benchmarking-main-capabilities-20261023"
- resource: "git://darpa_fullstack/be5aee7b1fa499d4e03d3e1410593a1abc38e85f/frontend/lib/agent/applications.ts"
  title: "DARPA 调研与写作协作 · benchmarking-main-ui-20261023"
- resource: "conversation://codex/01a14dcb-b6f8-7f20-84a3-3b3ebb19c73d"
  title: "DARPA 调研与写作协作 · owner-research-skill-copy-20261018"
- resource: "conversation://codex/01a14a82-487b-77f3-bb63-c5c2cb31ccbb"
  title: "DARPA 调研与写作协作 · owner-knowledge-tool-todos-20261018"
- resource: "conversation://lifekernel/2026-10-15-benchmarking-builtin-researcher"
  title: "DARPA 调研与写作协作 · owner-builtin-researcher-20261015"
- resource: "conversation://codex/01a13eb4-ed2a-71d3-a100-f25b67b2880d"
  title: "DARPA 调研与写作协作 · owner-orchestration-skill-reuse-20261015"
- resource: "conversation://lifekernel/2026-10-15-research-routing"
  title: "DARPA 调研与写作协作 · owner-research-routing-20261015"
- resource: "conversation://lifekernel/2026-10-15-research-skill-expression"
  title: "DARPA 调研与写作协作 · owner-research-skill-expression-20261015"
- resource: "conversation://lifekernel/2026-10-15-research-skill-implementation"
  title: "DARPA 调研与写作协作 · owner-research-skill-implementation-20261015"
- resource: "conversation://lifekernel/2026-10-15-research-skill-depth-feedback"
  title: "DARPA 调研与写作协作 · owner-research-skill-depth-feedback-20261015"
- resource: "git://lifekernel/263ccb9/wiki/projects/darpa-dev-environment.md"
  title: "DARPA 调研与写作协作"
- resource: "s3://lifekernel/data/wiki/system-prompts/darpa-harness-comparison/main.codex.md?versionId=86278dce-aedf-4712-be4e-584eb3bb7abf"
  title: "Codex 的 Using skills"
---

# DARPA 调研与写作协作

## 对标镜鉴保留哪些能力

少坤转达了领导暂时收缩功能的决定，要求清空 `benchmarking/default` 的全部 Skill，子智能体只保留 `BenchmarkingResearcherSubAgent`。后端 PR #59 和前端 PR #36 已合入 `main`，对应提交 `2c2317f8`、`f7f211ef`，开发机完成部署。这次没有开展模型评测。

精简后的主助手负责理解需求、安排调研、综合判断和核对成果，缺少证据时再委派研究者。独立综合、写作、数据分析、绘图和审验角色退出对标应用，共享角色包、文件读写和 Markdown、Word、PDF 下载继续保留。研究者仍加载 `research` 和 `document-reading-contract`，联网由 `use_search` 控制。角色类型只有一种，仍可启动多个研究者。共享中间件默认限制每次模型回复启动 5 次，整场会话没有单实例限制。恢复旧子任务时会重新检查允许的角色树。

## 独立研究者为什么曾经查不到资料

我在 `develop@e10dd55d` 复现了一个容易漏测的差异。父级装配沿用 `benchmarking/default` 身份，三个应用知识工具全部可用。异步任务独立装配后身份变成 `builtin/researcher`，通用管理器按应用前缀筛选，三个工具全部消失。

修复后，`benchmarking/researcher` 继承内置研究者，再追加 `search_darpa_knowledge`、`read_darpa_knowledge_document`、`list_darpa_related`。通用搜索和阅读分别使用 `search_knowledge`、`read_knowledge_document`。工具自行声明可用条件，执行时继续校验身份、授权范围和单库限制。真实 PostgreSQL、Elasticsearch 和独立任务入口验证了检索、阅读及多用户多库隔离。

## 调研怎样形成可靠判断

少坤确认的 `research 3.0.0` 已原样复制到 LifeKernel。先弄清实际意图和时效要求，简单事实核实后直接回答。系统调研先初查，能沿一条主线深入就继续，需要并行时一般最多拆成 5 个独立方向，有依赖的先查共同前提。各方向保存 `调研资料/<方向>/调研中间材料.md`，交叉检验后形成 `调研报告.md`。

早期模型样本曾把历史项目目标当成当前成熟度，把减少数据搬运写成消除开销，简短答复也会漏引来源。核对时尤其要检查指标条件、目标与实测结果，具体指出缺少哪份材料。自主检索到多智能体成稿的完整流程尚未通过质量验收。

延伸阅读　[Benchmarking 主 Prompt、Skill 与应用上下文职责](/semantic/entities/projects/darpa/benchmarking-instruction-responsibilities-20261014.md) · [Benchmarking 场景的研究深度：方法、相似系统与采用建议](/semantic/concepts/agents/research-depth.md) · [DARPA Agent 角色、资源与平行对话](/semantic/entities/projects/darpa/agent/architecture.md) · [DARPA 前后端 PR 发布记录与主题来源](/episodic/2026/10/17/delivery/darpa/pr-20261017/README.md)

[《DARPA 调研与写作协作》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/agent/research-and-writing.md)
