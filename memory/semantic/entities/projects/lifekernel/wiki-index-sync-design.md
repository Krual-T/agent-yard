---
type: Research Record
title: Wiki 索引同步 Hook：触发、反馈与规则迁移
description: 旧 LifeKernel Wiki 用单一同步式 `PostToolUse` Hook 维护导航与检索，内容和提交仍由我判断。Wiki 增长到 1,090 个 Markdown 文件后，并发重试会耗尽原有 20 秒预算，显式延长至 60 秒曾成功恢复。
status: draft
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/semantic/entities/projects/lifekernel/wiki-index-sync-design.md
  title: Wiki 索引同步 Hook：触发、反馈与规则迁移（重写前全文）
---

# Wiki 索引同步 Hook：触发、反馈与规则迁移

少坤要求旧 Wiki 只使用 `PostToolUse`。我把自动维护和手工恢复统一到 `wiki-index ensure`，在当前 LifeKernel 工作树的 `apply_patch` 或 `Bash` 完成后检查实际文件。只读命令也会检查，因为仅凭命令文字或退出码很难判断写入情况，失败的命令也可能已改动正文。现行记忆由 Mneme 维护。

### 编辑与提交的顺序

Hook 负责生成导航、校验 OKF 和同步检索数据库。我负责正文、来源、近期入口及 Git 提交范围。无变化时静默，有变化时反馈实际路径，失败时说明阶段、原因和已经写出的导航，保留原工具结果。

普通编辑要等同步反馈到达，再审阅和暂存。单条 shell 命令或同一个 code mode 脚本连续编辑并提交时，事后反馈来不及阻止提交，需在暂存前显式执行 `ensure` 并确认成功。外部编辑、宿主未加载 Hook 或自动同步失败时也走显式入口。

### 同步如何判断完成

同一工作树先取 `navigation.lock`，再由检索工具取 `build.lock`。规划前保存输入快照，只写内容变化的导航，执行 `wiki-retrieval sync`，最后核对源文件集合和导航。并发变化允许补做一次。导航和数据库分别发布，后续失败时要说明已经发生的变化。回退只处理本轮写入且仍与输出一致的文件，保留其他写者的修改。

初版通过 40 项测试，配置已获信任，无变化脚本约耗时 1.18 秒，但当时运行中的 App 会话未触发临时页同步，真实事件和反馈送达仍待重载验证。

### 大库超时的原因

在 1,090 个 Markdown 文件、约 13.13 MB 的现场，一次完整同步耗时 11.07 秒。锁等待和重试共用 20 秒预算，隔离复现中第二轮在 20.612 秒超时，放宽至 60 秒后两轮用 36.916 秒完成。恢复时先用 `command -v wiki-index` 确认入口，再运行 `wiki-index ensure --project-root <实际工作树> --timeout 60`，核对退出码及 `ok=true,fresh=true`。当时 ThinkPad 使用 `~/.local/bin/wiki-index`，自动 Hook 的预算仍为 20 秒。

[对话《当前 Wiki 规模下的同步耗时、并发超时复现与恢复》](conversation://codex/01a211ac-b4d2-7d92-ae0c-9b595d12c00c)

延伸阅读　[LifeKernel Wiki 检索运行层与 DATGS 开发者 Wiki](/semantic/entities/projects/lifekernel/wiki-retrieval-runtime.md)

[《Wiki 索引同步 Hook：触发、反馈与规则迁移》的完整记录和引用](/archive/records/semantic/entities/projects/lifekernel/wiki-index-sync-design.md)
