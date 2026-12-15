---
type: Project Note
title: Moonguard 与 LifeKit 的接入和更新
description: KIT 0614de2已发布；Moonguard通过普通合并接入并交付到main 6084ca0，12项Skill、记忆与文档能力验收通过
tags: [moonguard, lifekit, migration, memory]
status: draft
generated:
  by: agent:jarvis
  at: 2026-11-07T01:37:00+08:00
sources:
  - id: upstream-update-execution-20261107
    resource: command://moonguard/lifekit-update/2026-11-07
    author: agent:jarvis
    title: KIT发布、Moonguard普通合并、最终目录宿主与功能验收
  - id: published-update
    resource: https://github.com/Krual-T/LifeKit/tree/0614de2fed6cb820a7d4c7f16c690de96d438687
    author: LifeKit contributors
  - id: upstream-update-plan-20261107
    resource: command://moonguard/lifekit-update-plan/2026-11-07
    author: agent:jarvis
    title: 上游版本与远端实例只读核验、隔离合并预演和更新计划
  - id: owner-request
    resource: conversation://lifekernel/2026-11-05-moonguard-lifekit-migration
    author: human:tang-shaokun
  - id: direct-clone
    resource: command://ssh/dcf-xingyao/2026-11-05-lifekit-direct-clone
    author: agent:jarvis
  - id: compatibility-check
    resource: command://ssh/dcf-xingyao/2026-11-05-moonguard-readonly-validation
    author: agent:jarvis
  - id: initialization-audit
    resource: command://ssh/dcf-xingyao/2026-11-05-moonguard-initialization-audit
    author: agent:jarvis
  - id: public-baseline
    resource: https://github.com/Krual-T/LifeKit/tree/1e068c4f07970b52f1857fc25e95b91593bf8627
    author: LifeKit contributors
  - id: migration-execution
    resource: command://ssh/dcf-xingyao/2026-11-05-moonguard-migration-and-final-root-validation
    author: agent:jarvis
  - id: automation-cutover
    resource: command://ssh/dcf-xingyao/2026-11-05-existing-automation-cutover
    author: agent:jarvis
  - id: project-rename
    resource: command://ssh/dcf-xingyao/2026-11-05-capitalized-project-root-and-session-audit
    author: agent:jarvis
  - id: codex-projects
    resource: https://learn.chatgpt.com/docs/projects
    author: OpenAI
  - id: codex-instructions-correction
    resource: command://ssh/dcf-xingyao/2026-11-05-native-codex-instructions-config-read
    author: agent:jarvis
  - id: codex-configuration
    resource: https://learn.chatgpt.com/docs/config-file/config-reference
    author: OpenAI
  - id: resident-entry-rewrite
    resource: command://ssh/dcf-xingyao/2026-11-05-moonguard-resident-entry-rewrite
    author: agent:jarvis
  - id: luna-instructions-update
    resource: command://ssh/dcf-xingyao/2026-11-05-luna-istj-instructions-update
    author: agent:jarvis
---

# Moonguard 与 LifeKit 的接入和更新

## 2026-11-07：更新已交付

本人审阅计划后以“go”授权实施。LifeKit 的三个公共提交已推送到 GitHub main，API 复核目标为 `0614de2fed6cb820a7d4c7f16c690de96d438687`，本地与远端一致，首发标签保留。

Moonguard 在 `dcf-xingyao` 的 Ubuntu WSL 完成开发和交付：

| 对象 | 实际结果 |
| --- | --- |
| 工作树与分支 | `/home/clingmoon/worktrees/moonguard/kit-update`，`user/tangshaokun/moonguard-kit-update`，起点 `924b275f1353b2147fb61d3758a5155fc17bcf1f` |
| 公共接入提交 U | `dba9d27ac51f5315c44974563470551fbf4cccbd`；第一父为私人起点，第二父为公共 `0614de2` |
| 最终集成提交 F | `/home/clingmoon/Moonguard` 的 main 为 `6084ca02feda1f72f0a58ed865a42b5bf5eaed07`；第一父为原 `924b275`，第二父为 U |
| 实际冲突 | 两处 file location，分别是复盘实际 AGENTS 与 Registry；确认新位置内容与原文一致后暂存解决 |
| 实例适配 | 根 AGENTS 四处链接、注释中的 Hook 路径、wiki-index 命令链接已更新；77项产品参考库及 Node 依赖迁到新位置，PDF 环境在新位置重建 |
| 私人内容 | 两份复盘配置、Luna 指令原文和五个近期入口（含 ReID 固定）保持；私人受控内容的差异仅为本次实例迁移记录及其导航 |
| 恢复副本 | `/home/clingmoon/.local/share/moonguard/backups/kit-update-20261107.U4XQaL/`，包含原实例配置、旧产品参考库和PDF环境，保留于该 WSL |

工作树的43项 Wiki／Hook 测试通过。任务工作树和最终根目录的 ensure 均返回 `ok=true`、`fresh=true`；身份、ReID 和法雨周报查询命中对应主题。实际 Codex App 后端 `0.166.0-alpha.6` 在两个目录均发现全部12项公共 Skill，均启用、无发现错误；最终 config/read 确认仍使用原 Luna 指令路径，Hook 停用。

新路径的本地 CSV 转 Markdown 与中文 PDF 导出在两个目录均通过。最终 PDF 为一页 A4，正文、表格与页码可提取，渲染后已查看，未见截断或布局异常。导出记录为思源宋体／黑体；Chromium 输出嵌入的 Type 3 字形，pdffonts 未提供族名。产品经理77个子技能和许可可读，任务副本与原库逐文件比较一致，核心 editable 检索包仍指向最终目录自身源码。

最终切换前复核主目录干净、无 Git 锁，WSL 主目录无业务进程，Windows 无活动 Codex 进程；在远离周六21:00触发时段的窗口完成集成与环境迁移，最终根复验通过、工作区干净。本轮未调整既有自动任务、来源或发送权限，私人历史未推送。此后继续以现有 upstream 获取公开更新并普通合并；撤回时使用下文方案中的 F，恢复副本按本节实际路径取用。

Moonguard 自身的 `wiki/projects/lifekit-migration-20261105.md` 已补充当前公共版本、配置迁移、工作树验收和恢复入口。升级任务工作树已正常回收，分支与提交保留；两个原有研究工作树继续保留。已清理本轮转换样本、依赖副本和最终根的旧 PDF 环境，原环境仍可从上述恢复副本取回。

## 2026-11-07：已批准计划与实施前快照

以下保留实施前的调查和计划；其中待发布、待合并状态对应计划形成时，实际交付结果见上节。目标是在保留 Luna、私人记忆、项目成果和现有授权的前提下，接入 KIT 的公共能力更新。

### 当前判断

沿用现有 Git 共同历史，以普通合并接收已发布的公共提交。此次升级需要处理 Skill 目录和本地环境路径，无需重新建立实例或重跑全新初始化。

| 对象 | 本次实查 |
| --- | --- |
| LifeKit | 本机 `/home/Shaokun.Tang/Projects/LifeKit`，`main@0614de2fed6cb820a7d4c7f16c690de96d438687`，工作区干净 |
| 待发布提交 | `303b47f` 原生人格初始化修复、`350be25` Skill 分组与能力更新、`0614de2` 实例配置迁移说明 |
| GitHub 公共 main | `1e068c4f07970b52f1857fc25e95b91593bf8627`，仍为 `v0.1.0`；本轮三个提交尚未发布 |
| Moonguard | `dcf-xingyao` 的 Ubuntu WSL，`/home/clingmoon/Moonguard`，`main@924b275`，工作区干净 |
| 接入关系 | `upstream=https://github.com/Krual-T/LifeKit.git`；共同祖先为上述 `1e068c4`，已具备普通合并条件 |
| 私人远程 | 未配置私人 `origin`；`remote.pushDefault=origin`，本次继续本地交付 |
| 当前加载 | `model_instructions_file="model-instructions/Luna-v0.instructions.md"`；Wiki Hook 注释停用 |
| 本地资产 | 产品经理 `references/.library/`、PDF `.venv/` 和 `node_modules/` 存在；Wiki 实际 `config.toml`、复盘 `.env` 当前不存在 |

Moonguard 在共享公共范围内保留了两份实际复盘配置、Luna 指令与宿主配置，以及私人忽略规则和第三方声明；公共工具源码未作定制。KIT 本轮未改根依赖文件、检索实现或通用存储脚本。

### 执行顺序

1. **先交付公共 KIT。** 复核并在取得发布授权后，将上述三个公共提交推到 LifeKit 的公开 `main`；以实际公开提交为准固定升级目标，当前候选为 `0614de2`。Moonguard 随后从已有 `upstream` 获取。当前直接 fetch 只能获取旧版，不能取得本轮更新。
2. **在实际 WSL 建立升级工作树。** 重新确认 Moonguard 的最新 `main`、未提交内容与同目录写入情况，从本地 `main` 建立 `user/tangshaokun/moonguard-kit-update` 主题分支和独立任务工作树，记录起点。保全需要迁移的忽略资产，任务工作树使用自己的环境；主目录继续使用现有版本。
3. **普通合并固定的公共目标。** 在主题工作树执行 `git merge --no-ff --no-commit <已发布目标提交>`，逐文件解决冲突，并在这次合并中完成下表的实例适配。两份实际复盘配置保留 Moonguard 原文；核对新位置后分别 `git add <新路径>`，完成合并提交，实例适配与公共升级共同提交。公共工具、Skills 和模板采用 KIT 版本，私人忽略规则与第三方归因继续保留。
4. **在暂停写入的窗口完成最终集成。** 工作树验收后，避开既有每周六21:00周报触发时段，确认主目录的使用者暂停新写入，等待在途写入完成；窗口覆盖最后同步 main、集成、迁移本地资产、修复命令入口和最终验收。进入窗口后重新核对 main 及未提交内容，必要时在主题工作树普通合并最新 main 并复验受影响部分，最终目录用 `git merge --no-ff <升级分支>` 集成，记录合并提交 F，其第一父为切换前 main。最终目录验收通过后才恢复写入；无法确认该窗口时保留原 main 与升级工作树。其他独立工作树可继续工作，窗口内暂停向 main 集成。此次不新增远程、不推送私人历史、不调整既有自动任务。

### 需要适配的具体位置

| 现有位置 | 更新动作 |
| --- | --- |
| `.agents/skills/periodic-review/AGENTS.md`、`Registry.md` | 进入 `.agents/skills/memory-pack/periodic-review/`，保留复盘要求、来源选择和授权；相对 `sources/` 链接随目录继续有效 |
| 根 `AGENTS.md` | 更新 Using Wiki、复盘和配置样板的四处现行路径；保留身份入口、项目规则、五个近期入口及 ReID 固定标记 |
| `.codex/config.toml` | 将注释中的 Hook 脚本路径改到 `memory-pack/using-wiki/`，保持停用；Luna 加载路径继续有效 |
| `.venv/bin/wiki-index` | 重建链接到 `../../.agents/skills/memory-pack/using-wiki/scripts/wiki_index.py`；最终根的核心环境位置不变，依赖文件未变时沿用 |
| 产品经理隐藏参考库 | 将既有 `product-management/references/.library/` 放到 `engineering-pack/product-management/references/.library/`，保留固定版本与许可；工作树验证时复制，主目录切换时再迁移 |
| PDF 本地运行环境 | `node_modules/` 进入 `writing-pack/markdown-to-pdf/`；在新位置重建 PDF `.venv/` 并复用现有下载缓存和浏览器。旧虚拟环境的脚本含旧绝对路径，不直接搬作新环境 |
| 其余公共 Skill 与模板 | 随 KIT 合并进入四个 pack，`output-style` 改为 `presentation-style`，新增 `find-methodology` 和 `pytorch-patterns`，共12个公共入口 |
| 实际 Luna 人格与私人 Wiki | 本轮 Luna 指令保留原文，其通用规则已覆盖候选模板，并保留 Luna、ISTJ 和私人表达要求；历史记录中固定版本的旧路径引用继续作为历史证据 |

执行前若新增了 Wiki `config.toml`、复盘 `.env` 或本地第三方能力，再按其实际内容随所属 Skill 迁移。本轮不安装 README 中可选的第三方扩展，也不增加外部信源、通知或存储接入。日常入口只描述有效规则与路径；升级经过留在本记录及 Git 中。

### 验收与恢复

先在任务工作树验证，再在最终 `/home/clingmoon/Moonguard` 复验实际入口：

- `wiki-index ensure` 返回 `ok=true`、`fresh=true`；身份、ReID 研究和法雨周报三类查询可恢复相应原文，近期入口及固定标记保留。
- 实际宿主能发现12个公共 Skill，现行 AGENTS 与配置中的本地链接有效；Luna 继续通过既有路径加载，Hook 保持停用。
- 两份实际复盘配置仍指向原三类本地来源；产品经理的77个子技能及许可可读；通过新路径完成一次本地文档转换和中文 PDF 导出。
- Git 差异仅含公共升级与必要实例适配；私人 Wiki、项目成果、`.luna/`、附件和发送回执保留。验收不运行研究训练或发送周报。

合入前失败，保留主题工作树修复，主目录继续服务。切换后若需撤回，重新进入暂停写入窗口，从最新 main 建立恢复主题工作树，对记录的 F 执行 `git revert -m 1 <F>`，生成回退提交 R；第一父代表切换前的私人 main。逐文件处理与后续日常提交的冲突，保留新增私人记录和发送回执。验证并集成回退结果，同时恢复原 Wiki 命令入口及对应 PDF 环境、参考库，恢复验收通过后再开放写入。

Git 撤回内容后仍保留 F 及公共提交的祖先关系。再次采用该公共目标时，在新的升级主题分支先执行 `git revert <R>` 撤销回退，复核实例适配，再合并需要的更新公共目标，并重新执行环境迁移与验收。成功交付后按项目规则回收已用完的任务工作树，保留分支与提交。

### 后续更新方式

以后继续使用已有 upstream：获取公开提交，查看自上次接入以来的提交、文件和模板差异，在独立主题工作树普通合并选定目标，按真实改动验证后集成本地 main。Git 历史记录已接入版本；实际 AGENTS、Luna 指令和宿主配置按模板差异采纳。Skill 目录稳定的版本按实际变化更新，目录迁移只在上游确有调整时执行。

### 计划阶段的验证及边界

本次只读核实了真实仓库、共同祖先、公开远程版本、私人配置和忽略资产。另在本机临时仓库，以公共基线加上 Moonguard `924b275` 的相关路径差异构造受限快照，使用 Git 2.43.0 的 `merge-tree --write-tree` 预演合并 `0614de2`：出现两项 `CONFLICT (file location)`，分别为实际复盘 `AGENTS.md` 和 `Registry.md`；`.gitignore`、`THIRD_PARTY_NOTICES.md` 自动合并。

该预演覆盖 `.agents/`、`.codex/`、根 AGENTS、忽略规则与第三方声明。Moonguard 实机 Git 为2.34.1；计划形成时尚未在远端执行合并、迁移环境、发现12项新入口或运行升级后的功能验收，后续实际结果见本页开头。

本计划已通过独立技术复审，审阅覆盖上游获取、实例适配、暂停写入窗口、验收、撤回和再次升级；实际发布与升级仍按上述步骤执行。

共同历史下通过 fetch、merge 接收上游的机制参考 [GitHub 官方同步说明](https://docs.github.com/en/pull-requests/how-tos/work-with-forks/syncing-a-fork)；隔离预演使用的命令语义参考 [Git 官方 merge-tree 文档](https://git-scm.com/docs/git-merge-tree)；撤回合并及再次接入的语义参考 [Git 官方 revert 文档](https://git-scm.com/docs/git-revert)。

## 2026-11-05：首次接入与交付

2026-11-05，汤少坤最初要求以公开 LifeKit 为模板建立小写 `moonguard`，审阅可视化方案并确认采用前六项能力，随后以“go”授权实施。迁移完成后，要求旧目录加 `-old`，新目录首字母改为大写 M，并核对 Codex 会话接续。记忆迁移、初始化、目录更名与既有任务入口切换已完成，本次没有推送或公开发布。

实际主机为 `dcf-xingyao` 的 Ubuntu WSL 2，用户为 `clingmoon`：

| 目录 | 状态 |
| --- | --- |
| `/home/clingmoon/Moonguard-old` | 迁移前现场，`main@fc5bcac`，保留原未提交状态；根 AGENTS 提示停止写入并转往新实例 |
| `/home/clingmoon/Moonguard` | 当前唯一写入入口，`main@3199c00` 已接上公共及私人历史；`upstream` 为公开仓库，无私人 `origin` |

公共基线为 `v0.1.0`，完整提交 `1e068c4f07970b52f1857fc25e95b91593bf8627`。双父迁移提交 `ad1b1f5c7856716714b38733b8f098e7782c2917` 保留旧 `fc5bcacb42bb09073638a8a8560a31e777349061` 与公共基线为父提交，收尾记录提交 `5c88c8c`，均已本地合入新 main。迁移前后源 P0、P1 相同，暂停既有调度后与原归档比较，源内容没有最后增量。

第一次 WSL 直连探测在 6 秒时超时，随后一度通过 LifeKernel 主机中转。本人明确要求排查 WSL 并直接下载，已改为 WSL 直接克隆 GitHub；中转 bundle 和中转副本均已清理。复查中 Windows 与 WSL 的直连 HTTPS、WSL DNS 和实际 Git 完整下载通过，未复现持续配置故障，未修改全局网络或代理设置。

## 已确认的功能范围

2026-11-05，本人确认采用功能表的前六项：助手定制、Wiki 记忆、知识与工程协作、文档处理、产品经理、周期复盘。六项均纳入本次迁移，覆盖必要的实例配置、依赖准备与实际使用验证；文档读取与 PDF 所需环境、产品经理固定版本参考库、复盘的实际 AGENTS 与 Registry 都在范围内。周期复盘先登记已有授权且实际可读取的来源，按需调用，不新增信源授权或定时任务。

功能表最后两项——对象存储与可选集成——本次不接入：不配置 S3／RustFS，不新增飞书接入、定时自动化、通知或标题插件。公共工具代码仍随上游保留；已有私人任务的本地状态、发送回执与原权限已经保全。

## 初始化与存储接入状态

2026-11-05 再次实查公共 README、存储初始化说明与目标现场：LifeKit 的基础初始化包括建立实际 AGENTS、人格与宿主配置，准备实例独立环境、安装检索工具并执行 `ensure`；Hook 的宿主信任另行处理。迁移计划中的入口重建、环境准备和最终目录验收覆盖这些步骤，不能对已有私人内容直接执行全新实例的复制命令。

目标根目录已建立实际 `AGENTS.md`、无凭据的 `.codex/config.toml` 和独立 `.venv`；复盘 Skill 的实际 AGENTS 与 Registry 已完成。Luna 指令保存在 `.codex/model-instructions/Luna-v0.instructions.md`，由 Codex 通过 `model_instructions_file` 加载，根 AGENTS 维护项目规则。旧 continuity 机制和安装器已经从新目标树移除，许可声明合入已有 THIRD_PARTY_NOTICES。

公共 LifeKit 含 S3 客户端和可选 RustFS 单机部署、初始化与恢复验收工具，可连接已有 S3。该 WSL 用户的默认对象存储配置、RustFS 凭据与用户服务文件均不存在，也没有运行中的 RustFS；当前未接入存储。本人已确认本次不接入该项，原始附件、证据与较大文件按实际用途保留在实例本地，Wiki 正文与私人历史继续由 Git 保存。

周期复盘登记本实例 Wiki、项目记录和本地 Git，未读取新增外部来源。产品经理的 77 个子技能按固定版本恢复，AnyDoc 0.2.3、PDF 独立环境、Playwright 浏览器与验收依赖直接在 WSL 准备。最终根使用 Python 3.14.7、既有 Node 24.19.0；editable 检索包指向最终目录自身源码。功能总览以目标公共版本的 [README](https://github.com/Krual-T/LifeKit/blob/1e068c4f07970b52f1857fc25e95b91593bf8627/README.md) 为准。

## 已核实的迁移范围

旧实例有 108 条提交，Wiki 有 30 个 Markdown 文件：20 个可检索内容页（含 8 份 handoff、12 个其他内容页）、9 个导航页和 1 个日志页。`projects/` 约 154 MB，`.luna/` 约 164 MB；另有 `outputs/` 中的实验工作簿。

未提交内容包括实际 AGENTS 与日志修改、两个旧 Codex JSON 的删除、Luna 人格和配置、检索源码、依赖文件及图片。只迁移 `HEAD` 会漏掉当前运行状态。旧 `.venv` 为 Python 3.14.7；`uv` 已存在于 `~/.local/bin`，非交互 PATH 未包含它；Git 为 2.34.1。

用新目录源码和旧环境执行只读 `validate`，20 个可检索内容页中 19 个报错，集中在日期型 `sources[].last_modified` 和一处日期型 `stale_after`。旧最近入口为多行格式，上游 `parse_recent` 要求单行格式。旧 `maintain-continuity` 与新 `wiki-index` 都会写导航和近期区域，需要统一写入方。

## 采用的改造方案

本次按 LifeKit 的当前模型重建实例规则。旧实例仍采用记忆分层、强制 handoff 和仅未结束任务进入近期索引的旧约定，对应我们 2026-10-10 简化记忆模型之前的做法。旧目录中既有个人事实，也有规定系统如何运行的文字，按下表逐页整理。Luna 指令内容按初始化模板更新，Codex 的原有加载约定继续使用。

| 旧内容 | 目标处理 |
| --- | --- |
| 根 `AGENTS.md` 的记忆分层、稳定长期知识限制、仅未结束任务索引 | 以 LifeKit 样板重写，补入已确认的私人偏好、授权边界和身份入口 |
| `wiki/decisions/memory-storage-architecture.md` 的现行决定 | 在原主题页重写当前记忆规则；旧决定保留必要的日期、来源和被替代经过，旧人工确认只归属于原决定 |
| 8 份旧 handoff | 将事实、最新已确认状态、决定、未决事项与来源并入对应主题；如论文接续记录并入 `wiki/projects/reid-thesis.md`，身份采集结果并入 `wiki/identity/owner.md`。独立有价值的主题可单独保留普通记忆页，完成归位后移除重复交接页、旧卡片和空目录 |
| `x-luna-continuity` 与只服务这些字段的 `wiki/.okf-retrieval.yaml` | 先将其中独有信息写入普通正文，再移除这些旧机制；检索使用默认配置 |
| 旧 Luna 人格与宿主加载 | 以 LifeKit 的 `.codex/templates/Assistant.ini.md` 为初始化底稿，迁入 Luna 名称、性格和私人表达偏好；实际指令保存在原 `.codex/model-instructions/Luna-v0.instructions.md`，由 `model_instructions_file` 加载。根 AGENTS 保存项目规则，所用第三方文字的归因和许可保留 |
| `wiki/projects/luna.md` 与旧接入评估、操作说明 | 更新当前定位、实际入口和命令，移除“重跑旧安装器”等失效指示；有日期的旧评估作为历史证据保留，并标明已被本轮决定替代 |
| 身份、经历、关系、研究事实与项目进度 | 核对后按主题整理，保留日期、证据与未决状态；已确认的私人隐私偏好和授权边界继续有效，新规则不扩张权限 |
| 导航、近期入口、缓存与环境 | 按新主题落点全部重建 |

1. **固定旧现场并保留历史。** 迁移实施前重新记录旧实例当时最新起点 P0，核对新写入和已有调度，在同一 WSL 保存当前工作区的可恢复副本，涵盖未提交修改、删除状态、未跟踪文件和有价值的忽略文件。准备阶段旧目录继续服务。在新仓库从公共基线建立独立任务工作树与 `user/tangshaokun/moonguard-lifekit-migration` 分支，导入旧 `main`，以一次双父合并连接两段历史；逐文件裁决冲突。验收时确认 P0（本次实查为 `fc5bcac`）和公共 `1e068c4` 均为迁移结果的祖先。
2. **逐页整理私人记忆与本地成果。** 按上表重写规则页并整理旧 handoff，记录来源页与目标主题的对应关系，逐项核对独有事实、状态、决定、未决事项和来源的去向，修正所有入链。私人项目文档和脚本按真实用途保留并更新失效说明，以当前工作区状态为准。`.luna/` 中仍有消费者的状态、原始附件、图片及工作簿保存在新实例本地，保留明确的忽略规则；私人 Git 历史继续保留。密钥与登录态沿用宿主，不写入新 Git。新写的规则不沿用旧页的人审标识，原人工确认事件与对应历史内容一起保存。
3. **按模板重建入口和人格。** 从 LifeKit 样板建立根 AGENTS、Luna 指令和宿主配置；迁入有效私人偏好和授权，通用流程按新模型重写。实际指令使用 `.codex/model-instructions/Luna-v0.instructions.md`，通过 `.codex/config.toml` 的 `model_instructions_file` 加载；AGENTS 维护项目协作、数据与记忆规则。所用第三方声明合入现有 `THIRD_PARTY_NOTICES.md`。公共工具、Skills 和检索源码采用 LifeKit 版本，文档读取按新入口按需准备缓存；旧缓存留在现场副本。模板中的 Hook 在真实宿主验证前保持未启用。
4. **统一新模型与元数据。** 将旧卡片中的独有信息归入普通正文后，删除目标中的 `x-luna-continuity` 及其专用检索配置；删除旧 `.agents/skills/maintain-continuity/`、`setup_luna.sh` 与旧维护命令，由 `using-wiki` 和 `wiki-index` 维护一般主题记忆。根据最新已确认状态重新选择最多 5 个近期入口，ReID 研究优先保持固定，不沿用旧“只限未完成任务”的筛选。修复目标副本日期字段：来源日期以 `last_modified_date` 保持原精度；日期型 `stale_after` 按旧 `Asia/Shanghai` 判定边界等价写为 `2027-07-01T00:00:00+08:00`，注明这是规则边界的派生值。
5. **在任务工作树验证内容和行为。** 创建独立环境，明确 Python >=3.11 与 `uv` 的实际入口，安装该工作树的 `wiki-retrieval`。运行 `ensure`，要求 `ok=true`、`fresh=true`；依据来源到目标的对应关系核对事实、来源与状态，检查新的现行规则是否一致、历史规则是否标明已被替代。抽查身份、论文、周报三类查询及近期入口，确认已合并的接续内容能在主题页恢复，现行指令中无旧维护入口。检查旧路径引用与周报发送状态。Git 2.34.1 暂用受限的 `git log/show` 阅读，实际选用依赖新 Git 的采集脚本时再处理版本；Hook 完成真实宿主验证后再启用。
6. **将成果落到最终目录后切换。** 核实绑定旧入口的写入与调度，暂停旧端写入并等待在途任务结束；无法核实绑定时保留旧入口，暂缓切换。记录最终源 `main` 为 P1；若与 P0 不同，在同一迁移工作树获取并普通合并 P1，再处理未提交差异、删除状态和周报发送回执。最后增量同样按上表整理，避免把已替换的规则、目录或维护入口重新带回目标。提交并合入新实例 `main`，确认 P1 和公共基线都是结果的祖先。本地状态、附件和工作簿单独落到最终实例根，在该根目录重新创建环境、安装 editable 包和重建索引。最终 `ensure`、三类查询、事实去向、路径及发送去重核验通过后，才切换已确认的任务执行目录，由新入口唯一写入。目录随后按本人要求更名为 `/home/clingmoon/Moonguard`，更名验收见下文。

旧目录及迁移前副本保留。若切换后需要回退，先停止新端写入与调度，再按来源到目标的对应关系，将切换后记忆、私人文件及发送回执的新增、修改和删除状态等价迁回旧端，必要时恢复旧工具需要的结构与元数据；保留旧代码和入口，重建旧索引并确认发送去重后再恢复旧入口。回退期间同样只有一个写入方，不增加双向同步程序。

新的私人远程由本人提供或确认；实施时设私人 `origin` 为 `remote.pushDefault`，地址未确认期间保持不推送。私人内容仅进入自己的私有仓库，公开 `upstream` 用于后续获取与普通合并更新。当前不创建远程仓库、不推送、不注册调度。

## 实际验收与恢复入口

20 个原内容页整理为 17 个主题页，另加迁移记录，共 18 个内容页、6 个生成导航页和 1 个原日志页。8 份 handoff 已按身份、论文及各项目归位，保留独有事实、最新状态、决定、未决问题和来源。原手机号保护、身份资料批准人为邓采方及 MSMT 暂停决定继续有效；新正文没有沿用旧人审标识。

| 验收对象 | 实际结果 |
| --- | --- |
| 最终目录记忆 | ensure 返回 ok=true、fresh=true；身份、MSMT 暂停与法雨周报查询均命中相应主题 |
| 入口与链接 | 5 个近期入口，ReID 固定；最终 117 处本地链接存在，现行规则无旧维护入口 |
| 文档读取 | 实际 ReID xlsx 转为 Markdown，4 完成、1 中断；最终目录转换内容与工作树结果一致 |
| PDF | 实际工作簿说明导出 2 页 A4，中文与页码可提取，两页已渲染查看；导出记录载明思源字体，Chromium 156 输出嵌入的 Type 3 字形，pdffonts 未提供族名 |
| 产品经理与复盘 | 77 个固定版本子技能可读且许可保留；复盘实际配置、三类本地来源与按时期阅读办法可用 |
| 本地数据 | `.luna/` 与 outputs 同旧目录逐文件比较一致，原附件、成果及发送回执保留；没有运行训练或发送消息 |
| 既有调度 | 法雨周报恢复 ACTIVE，原每周六 21:00 与对话绑定保持；E3 仍为 PAUSED，二者提示词已指向新根和普通主题页 |

完整备份位于远端 WSL `/home/clingmoon/.local/share/moonguard/backups/lifekit-20261105.xw8u9T/Moonguard-P0.tar`，约 328 MiB，3620 个条目，权限 600；调度原配置保存在同目录 automations/ 下。新实例内 `wiki/projects/lifekit-migration-20261105.md` 保存 8 份来源映射、验收和回退办法。公开 upstream 保持只读用途，remote.pushDefault 设为待补齐的私人 origin，当前没有推送。

归档内部前缀仍为 `Moonguard/`。更名后恢复归档必须先解压到独立恢复目录，再核对并切换，不能覆盖当前同名新实例。

实施分支保留；有价值的忽略文件与成果落到最终目录并核对后，临时任务工作树已正常回收，未强制删除。最终实例工作区干净。迁移结果可视化已更新到原 HTML 文件。

自动 Wiki Hook 尚未完成真实 Codex 宿主信任及触发验证，配置保持未启用，当前使用显式 wiki-index ensure。既有调度仅核验本地配置、原绑定与回执，下一次真实定时执行沿用原离线和授权限制，本次没有为验收发送周报。

方案实施前已通过独立技术设计复审；设计与实际执行证据分别如上记录。旧项目的 10 月 21 日评估已标为历史说明，不再作为当前操作入口。

## 最终更名与 Codex 会话接续

2026-11-05 按本人后续要求，原 `/home/clingmoon/Moonguard` 更名为 `Moonguard-old`，新 `/home/clingmoon/moonguard` 更名为 `Moonguard`。路径规则、Luna 定位、附件入口与法雨周报 UNC 路径在独立分支 `user/tangshaokun/moonguard-capitalized-entry` 更新，提交 `f5a9070` 已本地快进合入 main，任务工作树已正常回收。旧现场只更新此前追加的迁移提示，原未提交内容继续保留。

新根重新创建核心和 PDF 两个虚拟环境，使用既有离线缓存；editable 安装指向 `file:///home/clingmoon/Moonguard/projects/okf-retrieval`。最终 `ensure` 返回 `ok=true`、`fresh=true`，论文查询与实际 2 页中文 PDF 导出通过。更名前的两个环境和当时两份调度配置位于 WSL `/home/clingmoon/.local/share/moonguard/backups/rename-20261105.25q7MZ/`。原周报恢复 ACTIVE，E3 继续 PAUSED，周期与 target_thread_id 均保持，提示词使用最终新根。

只读核对 Windows 用户目录 `C:\Users\Clingmoon\.codex`：项目共 33 条会话，33 份 rollout 均存在。24 份原始会话头保存 WSL UNC 路径，9 份保存 Linux `/home/clingmoon/Moonguard`；App 的现有 Moonguard 项目根为 `\\wsl.localhost\Ubuntu\home\clingmoon\Moonguard`，均与新实例的最终路径对应。9 条早期数据库 cwd 表现为 `C:\home\clingmoon\Moonguard`，对应 rollout 会话头仍为正确的 Linux 路径，本次没有改写这项既有元数据。

会话及索引继续保存在原 Codex 用户目录，历史数据库未改写、未导入 Git。按 [OpenAI 项目与会话说明](https://learn.chatgpt.com/docs/projects)，保存的会话保留消息记录和工作目录，续聊读取当前工作树；各个会话独立保存记录。继续打开原项目中的对应旧会话即可接续；新会话通过 Wiki 和项目文件恢复跨会话记忆。项目绑定和历史文件已核对，本次没有发起真实续聊来代用户发送消息。

旧项目只有两个项目级 Skill：`maintain-continuity` 已由 LifeKit 的 using-wiki、wiki-index 和主题记忆模型替代，`read-local-documents` 采用 LifeKit 当前实现。本次没有其他旧 Skill 待迁入。

## Codex 指令加载修正

2026-11-05，汤少坤指出 Assistant.ini.md 用于初始化 Codex 的助手指令，其地位相当于 LifeKernel 的 Jarvis 指令，并以“go”授权修正。首次迁移照公共 README 把实际人格放在根目录、交由 AGENTS 读取，又移除了原 `model_instructions_file`；这改变了本实例既有加载方式。现已修正，当前规则与上文方案反映最终状态。

现有人格正文完整迁入 `.codex/model-instructions/Luna-v0.instructions.md`，包括此前未提交的“个人事实从 wiki 读取”修改；根目录实际 `Assistant.ini.md` 已移除。`.codex/config.toml` 恢复原生加载，AGENTS 取消主动读取人格文件的要求，只说明加载位置并保留项目规则。`.gitignore` 按本人后续要求放行整个 `.codex/model-instructions/` 目录；初始化模板继续保留在 `.codex/templates/Assistant.ini.md`。

功能提交 `24fdf20`、验收记录提交 `67ceebc` 已本地合入新 main，任务工作树已正常回收。最终 Wiki ensure 返回 ok=true、fresh=true。使用桌面正在运行的同一 Codex 二进制 `0.166.0-alpha.5.1` 调用只读 config/read，现有项目的 model_instructions_file 从空值变为 Luna 文件的 WSL UNC 绝对路径，配置来源为项目 .codex 层，disabledReason 为 null。没有通过模型请求、实际续聊或对外发送验证。

原周报和 E3 提示词中的根人格读取要求同步替换，状态、周期、对话绑定保持：周报 ACTIVE，E3 PAUSED。切换前的人格、根 AGENTS、项目配置和两份自动任务配置保存在 WSL `/home/clingmoon/.local/share/moonguard/backups/codex-instructions-20261105.Vv21bL/`，可恢复；旧项目和原会话历史继续保留。

## 常驻入口精简与 Luna 指令更新

2026-11-05，汤少坤指出根 AGENTS 混入迁移过程与临时验收说明，要求按 LifeKernel 的结构重写，并在审阅完整候选后批准实施。另指出本机运行规则不应依赖控制端的连接别名。

根 AGENTS 已改为“记忆地图、记忆维护、项目运行边界、最近”，以 Wiki 路径引用项目状态，移除迁移、更名、能力接入清单与初始化验收叙述；本地路径和 main 约定继续保留。Luna 人格仅保留维护位置，未增加手动读取要求。原有五个近期入口及 ReID 固定标记保持。提交 `f3dd5b3` 已在目标 WSL 本地快进合入 main；任务工作树与最终根 ensure 均返回 ok=true、fresh=true，任务工作树已正常回收。

11月6日复盘中，本人进一步指出部署时反复写入没有必要的迁移话术。该反馈及日常入口的信息筛选原则统一保存在[Jarvis已确认原则](/archive/records/semantic/entities/projects/lifekernel/jarvis-assistant.md#已确认原则)，后续按该条评价此类交付。

实施前的未提交 AGENTS 正文与差异保存在 WSL `/home/clingmoon/.local/share/moonguard/backups/agents-entry-20261105.3Zo69W/`，可以恢复。该次提交只修改根 AGENTS，没有修改人格、宿主配置或自动任务。

本人要求以其提供的 Jarvis 指令为底稿展示 Luna 适配稿，随后指定 MBTI 由 INTJ 改为 ISTJ，并提出移除与 Codex 原生指令重复的“工作规则”。完整候选审阅后，本人以“ok 直接改，不需要通过 worktree，然后提交即可”授权实施；本轮直接在目标根目录 main 更新并提交，没有创建工作树。

正式 `.codex/model-instructions/Luna-v0.instructions.md` 已替换为获批的 47 行 ISTJ 精简版，保留人格、沟通、讨论中的独立判断与任务推进，整篇没有“工作规则”章节。提交为 `3199c00`；实际文件与获批候选逐字比较一致，Git 差异检查通过，提交后目标工作区干净。Codex 加载路径继续沿用原配置，未修改自动任务或发起模型请求。讨论判断记录按需要保存在 `wiki/projects/moonguard-pre-question-judgments.md`，本轮没有需要预先提问的实质讨论，尚未建立该页。

Jarvis 活动指令保持原样。工程取舍、哈希使用限制与按未决问题安排验证属于额外工程偏好，建议在开发约定中保留，尚未迁移这些规则。此前覆盖方式失效的背景以[Codex 基础提示词覆盖调查](/semantic/concepts/codex/instruction-override.md)为准，本轮未重跑服务探针或修改加载配置。
