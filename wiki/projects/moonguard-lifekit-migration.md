---
type: Migration Plan
title: Moonguard 迁入 LifeKit 模板
description: 以 LifeKit 新记忆模型重写旧规则、整理任务接续记录，保全 Luna、个人事实和私人历史的待实施方案
tags: [moonguard, lifekit, migration, memory]
status: draft
generated:
  by: agent:jarvis
  at: 2026-11-05T16:32:37+08:00
sources:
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
---

# Moonguard 迁入 LifeKit 模板

## 目标与当前交付

2026-11-05，汤少坤要求以公开 LifeKit 为模板建立小写 `moonguard`，再提出旧 Moonguard 的迁移办法。当前授权覆盖下载与方案；记忆搬迁、入口切换和外部发布尚未执行。

实际主机为 `dcf-xingyao` 的 Ubuntu WSL 2，用户为 `clingmoon`：

| 目录 | 状态 |
| --- | --- |
| `/home/clingmoon/Moonguard` | 旧私人实例，`main@fc5bcac`，保留现有未提交状态 |
| `/home/clingmoon/moonguard` | WSL 直接从 GitHub 克隆的 LifeKit，`main@1e068c4`，工作区干净，`upstream` 为公开仓库，无私人 `origin` |

新目录的公共基线为 `v0.1.0`，完整提交 `1e068c4f07970b52f1857fc25e95b91593bf8627`。未执行初始化、安装 Skill、启用 Hook 或复制个人记忆。

第一次 WSL 直连探测在 6 秒时超时，随后一度通过 LifeKernel 主机中转。本人明确要求排查 WSL 并直接下载，已改为 WSL 直接克隆 GitHub；中转 bundle 和中转副本均已清理。复查中 Windows 与 WSL 的直连 HTTPS、WSL DNS 和实际 Git 完整下载通过，未复现持续配置故障，未修改全局网络或代理设置。

## 已确认的功能范围

2026-11-05，本人确认采用功能表的前六项：助手定制、Wiki 记忆、知识与工程协作、文档处理、产品经理、周期复盘。六项均纳入本次迁移，覆盖必要的实例配置、依赖准备与实际使用验证；文档读取与 PDF 所需环境、产品经理固定版本参考库、复盘的实际 AGENTS 与 Registry 都在范围内。周期复盘先登记已有授权且实际可读取的来源，按需调用，不新增信源授权或定时任务。

功能表最后两项——对象存储与可选集成——本次不接入：不配置 S3／RustFS，不新增飞书接入、定时自动化、通知或标题插件。公共工具代码仍随上游保留；已有私人任务的本地状态与发送回执继续按迁移保全和切换规则处理。本次确认的是方案范围，实际迁移尚未执行。

## 初始化与存储接入状态

2026-11-05 再次实查公共 README、存储初始化说明与目标现场：LifeKit 的基础初始化包括建立实际 AGENTS、人格与宿主配置，准备实例独立环境、安装检索工具并执行 `ensure`；Hook 的宿主信任另行处理。迁移计划中的入口重建、环境准备和最终目录验收覆盖这些步骤，不能对已有私人内容直接执行全新实例的复制命令。

目标根目录目前没有 `AGENTS.md`、`Assistant.ini.md`、`.codex/config.toml` 或 `.venv`，复盘 Skill 内没有实际 AGENTS、Registry 和 `.env`。公共工具已经随 clone 到位，实例初始化尚未执行。

公共 LifeKit 含 S3 客户端和可选 RustFS 单机部署、初始化与恢复验收工具，可连接已有 S3。该 WSL 用户的默认对象存储配置、RustFS 凭据与用户服务文件均不存在，也没有运行中的 RustFS；当前未接入存储。本人已确认本次不接入该项，原始附件、证据与较大文件按实际用途保留在实例本地，Wiki 正文与私人历史继续由 Git 保存。

周期复盘来源、产品经理参考库、PDF 依赖和文档转换缓存按各自说明在本次迁移中准备并验收；飞书和标题插件等可选集成保持未新增接入。功能总览以目标公共版本的 [README](https://github.com/Krual-T/LifeKit/blob/1e068c4f07970b52f1857fc25e95b91593bf8627/README.md) 为准。

## 已核实的迁移范围

旧实例有 108 条提交，Wiki 有 30 个 Markdown 文件：20 个可检索内容页（含 8 份 handoff、12 个其他内容页）、9 个导航页和 1 个日志页。`projects/` 约 154 MB，`.luna/` 约 164 MB；另有 `outputs/` 中的实验工作簿。

未提交内容包括实际 AGENTS 与日志修改、两个旧 Codex JSON 的删除、Luna 人格和配置、检索源码、依赖文件及图片。只迁移 `HEAD` 会漏掉当前运行状态。旧 `.venv` 为 Python 3.14.7；`uv` 已存在于 `~/.local/bin`，非交互 PATH 未包含它；Git 为 2.34.1。

用新目录源码和旧环境执行只读 `validate`，20 个可检索内容页中 19 个报错，集中在日期型 `sources[].last_modified` 和一处日期型 `stale_after`。旧最近入口为多行格式，上游 `parse_recent` 要求单行格式。旧 `maintain-continuity` 与新 `wiki-index` 都会写导航和近期区域，需要统一写入方。

## 待实施方案

本次按 LifeKit 的当前模型重建实例规则。旧实例仍采用记忆分层、强制 handoff 和仅未结束任务进入近期索引的旧约定，对应我们 2026-10-10 简化记忆模型之前的做法。旧目录中既有个人事实，也有规定系统如何运行的文字；这些文字需要逐页整理。此前方案中“整篇正文、原路径、旧人格加载和 continuity 扩展全部保留”的安排已被下表取代。

| 旧内容 | 目标处理 |
| --- | --- |
| 根 `AGENTS.md` 的记忆分层、稳定长期知识限制、仅未结束任务索引 | 以 LifeKit 样板重写，补入已确认的私人偏好、授权边界和身份入口 |
| `wiki/decisions/memory-storage-architecture.md` 的现行决定 | 在原主题页重写当前记忆规则；旧决定保留必要的日期、来源和被替代经过，旧人工确认只归属于原决定 |
| 8 份旧 handoff | 将事实、最新已确认状态、决定、未决事项与来源并入对应主题；如论文接续记录并入 `wiki/projects/reid-thesis.md`，身份采集结果并入 `wiki/identity/owner.md`。独立有价值的主题可单独保留普通记忆页，完成归位后移除重复交接页、旧卡片和空目录 |
| `x-luna-continuity` 与只服务这些字段的 `wiki/.okf-retrieval.yaml` | 先将其中独有信息写入普通正文，再移除这些旧机制；检索使用默认配置 |
| 旧 Luna 人格与宿主加载 | 以 LifeKit 的 `Assistant.ini.md` 为底稿，迁入 Luna 名称、性格和私人表达偏好；通用运行规则按新模板重写。由根 AGENTS 明确读取，移除旧 `model_instructions_file` 加载及旧人格目录；保留所用第三方文字的归因和许可 |
| `wiki/projects/luna.md` 与旧接入评估、操作说明 | 更新当前定位、实际入口和命令，移除“重跑旧安装器”等失效指示；有日期的旧评估作为历史证据保留，并标明已被本轮决定替代 |
| 身份、经历、关系、研究事实与项目进度 | 核对后按主题整理，保留日期、证据与未决状态；已确认的私人隐私偏好和授权边界继续有效，新规则不扩张权限 |
| 导航、近期入口、缓存与环境 | 按新主题落点全部重建 |

1. **固定旧现场并保留历史。** 迁移实施前重新记录旧实例当时最新起点 P0，核对新写入和已有调度，在同一 WSL 保存当前工作区的可恢复副本，涵盖未提交修改、删除状态、未跟踪文件和有价值的忽略文件。准备阶段旧目录继续服务。在新仓库从公共基线建立独立任务工作树与 `user/tangshaokun/moonguard-lifekit-migration` 分支，导入旧 `main`，以一次双父合并连接两段历史；逐文件裁决冲突。验收时确认 P0（本次实查为 `fc5bcac`）和公共 `1e068c4` 均为迁移结果的祖先。
2. **逐页整理私人记忆与本地成果。** 按上表重写规则页并整理旧 handoff，记录来源页与目标主题的对应关系，逐项核对独有事实、状态、决定、未决事项和来源的去向，修正所有入链。私人项目文档和脚本按真实用途保留并更新失效说明，以当前工作区状态为准。`.luna/` 中仍有消费者的状态、原始附件、图片及工作簿保存在新实例本地，保留明确的忽略规则；私人 Git 历史继续保留。密钥与登录态沿用宿主，不写入新 Git。新写的规则不沿用旧页的人审标识，原人工确认事件与对应历史内容一起保存。
3. **按模板重建入口和人格。** 从 LifeKit 样板建立根 AGENTS、`Assistant.ini.md` 和宿主配置，助手在文件中命名为 Luna；迁入有效私人偏好和授权，通用流程按新模型重写。根 AGENTS 只读取这一份人格，删除旧宿主 `model_instructions_file` 项和目标树的旧人格目录；保留文字涉及的第三方声明合入现有 `THIRD_PARTY_NOTICES.md`。公共工具、Skills 和检索源码采用 LifeKit 版本，文档读取按新入口按需准备缓存；旧缓存留在现场副本。模板中的 Hook 在真实宿主验证前保持未启用。
4. **统一新模型与元数据。** 将旧卡片中的独有信息归入普通正文后，删除目标中的 `x-luna-continuity` 及其专用检索配置；删除旧 `.agents/skills/maintain-continuity/`、`setup_luna.sh` 与旧维护命令，由 `using-wiki` 和 `wiki-index` 维护一般主题记忆。根据最新已确认状态重新选择最多 5 个近期入口，ReID 研究优先保持固定，不沿用旧“只限未完成任务”的筛选。修复目标副本日期字段：来源日期以 `last_modified_date` 保持原精度；日期型 `stale_after` 按旧 `Asia/Shanghai` 判定边界等价写为 `2027-07-01T00:00:00+08:00`，注明这是规则边界的派生值。
5. **在任务工作树验证内容和行为。** 创建独立环境，明确 Python >=3.11 与 `uv` 的实际入口，安装该工作树的 `wiki-retrieval`。运行 `ensure`，要求 `ok=true`、`fresh=true`；依据来源到目标的对应关系核对事实、来源与状态，检查新的现行规则是否一致、历史规则是否标明已被替代。抽查身份、论文、周报三类查询及近期入口，确认已合并的接续内容能在主题页恢复，现行指令中无旧维护入口。检查旧路径引用与周报发送状态。Git 2.34.1 暂用受限的 `git log/show` 阅读，实际选用依赖新 Git 的采集脚本时再处理版本；Hook 完成真实宿主验证后再启用。
6. **将成果落到最终目录后切换。** 核实绑定旧入口的写入与调度，暂停旧端写入并等待在途任务结束；无法核实绑定时保留旧入口，暂缓切换。记录最终源 `main` 为 P1；若与 P0 不同，在同一迁移工作树获取并普通合并 P1，再处理未提交差异、删除状态和周报发送回执。最后增量同样按上表整理，避免把已替换的规则、目录或维护入口重新带回目标。提交并合入小写实例 `main`，确认 P1 和公共基线都是结果的祖先。本地状态、附件和工作簿单独落到最终 `/home/clingmoon/moonguard`，在该根目录重新创建环境、安装 editable 包和重建索引。最终 `ensure`、三类查询、事实去向、路径及发送去重核验通过后，才切换已确认的任务执行目录，由新入口唯一写入。

旧目录及迁移前副本保留。若切换后需要回退，先停止新端写入与调度，再按来源到目标的对应关系，将切换后记忆、私人文件及发送回执的新增、修改和删除状态等价迁回旧端，必要时恢复旧工具需要的结构与元数据；保留旧代码和入口，重建旧索引并确认发送去重后再恢复旧入口。回退期间同样只有一个写入方，不增加双向同步程序。

新的私人远程由本人提供或确认；实施时设私人 `origin` 为 `remote.pushDefault`，地址未确认期间保持不推送。私人内容仅进入自己的私有仓库，公开 `upstream` 用于后续获取与普通合并更新。当前不创建远程仓库、不推送、不注册调度。

## 实施验收界限

下载已经完成；以上迁移尚未执行。当前确认了格式冲突与源工作区范围，尚未验证迁移后数据、真实宿主 Hook 或周报入口切换。旧项目的 10 月 21 日评估可在源目录 `projects/lifekit-integration-assessment.md` 回看；本页以本次实查为准。

2026-11-05，前版方案经过独立技术设计审阅，覆盖历史、最终目录落盘和切换恢复。随后本人指出旧记忆模型的规则与记录需要重写，本页据此修订了正文迁移、人格加载和检索结构。本轮语义复审已通过，实读旧规则、Luna 人格、身份 handoff 与公共模板，确认主题归并、人审归属、最后增量和语义回退安排无残余阻断；该结论仅覆盖设计，迁移和实机验收待实施。
