---
type: Migration Plan
title: Moonguard 迁入 LifeKit 模板
description: WSL 已直接克隆 LifeKit 到小写 moonguard，记录保留 Luna、私人历史、记忆及本地状态的待实施迁移方案
tags: [moonguard, lifekit, migration, memory]
status: draft
generated:
  by: agent:jarvis
  at: 2026-11-05T15:36:11+08:00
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

## 已核实的迁移范围

旧实例有 108 条提交，Wiki 有 30 个 Markdown 文件：20 个可检索内容页（含 8 份 handoff、12 个其他内容页）、9 个导航页和 1 个日志页。`projects/` 约 154 MB，`.luna/` 约 164 MB；另有 `outputs/` 中的实验工作簿。

未提交内容包括实际 AGENTS 与日志修改、两个旧 Codex JSON 的删除、Luna 人格和配置、检索源码、依赖文件及图片。只迁移 `HEAD` 会漏掉当前运行状态。旧 `.venv` 为 Python 3.14.7；`uv` 已存在于 `~/.local/bin`，非交互 PATH 未包含它；Git 为 2.34.1。

用新目录源码和旧环境执行只读 `validate`，20 个可检索内容页中 19 个报错，集中在日期型 `sources[].last_modified` 和一处日期型 `stale_after`。旧最近入口为多行格式，上游 `parse_recent` 要求单行格式。旧 `maintain-continuity` 与新 `wiki-index` 都会写导航和近期区域，需要统一写入方。

## 待实施方案

1. **固定旧现场并保留历史。** 迁移实施前重新记录旧实例当时最新起点 P0，核对新写入和已有调度，在同一 WSL 保存当前工作区的可恢复副本，涵盖未提交修改、删除状态、未跟踪文件和有价值的忽略文件。准备阶段旧目录继续服务。在新仓库从公共基线建立独立任务工作树与 `user/tangshaokun/moonguard-lifekit-migration` 分支，导入旧 `main`，以一次双父合并连接两段历史；逐文件裁决冲突。验收时确认 P0（本次实查为 `fc5bcac`）和公共 `1e068c4` 均为迁移结果的祖先。
2. **保留私人内容与本地成果。** 迁入整个 Wiki 的记忆正文、来源、核验记录和 8 份 handoff，保持页面相对路径；私人项目文档与脚本同步迁入。以当前工作区叠加结果为准，保留未提交删除的含义。`.luna/`、原始附件、图片及工作簿保存在新实例本地，沿用明确的忽略规则；已存在于私人 Git 的历史继续保留。密钥与登录态沿用宿主，不写入新 Git。环境和派生索引在新路径重建。
3. **用模板重组入口，保留 Luna。** 根 AGENTS 对照 LifeKit 样板合入本人身份入口、私有约定和记忆路由，同时移除样板读取默认 `Assistant.ini.md` 的要求。保留 `.codex/model-instructions/Luna-v0.instructions.md` 与现有 `model_instructions_file` 单一加载入口。公共 `.gitignore` 的 `/.codex/*` 会忽略该目录，私人规则须显式放行 `model-instructions/` 及其中的 Luna 人格、`THIRD_PARTY_NOTICES.md`，将两份现有文件纳入私人 Git。公共工具、Skills 和检索源码采用 LifeKit 版本，文档读取按新 Skill 入口按需准备缓存；旧缓存保留在现场副本。私人项目、人格与公共工具的差异分别提交。
4. **处理记忆格式并统一维护。** 仅在目标副本修复元数据：日期精度的来源时间改存为明确的 `last_modified_date` 扩展字段，保持原值；旧运行时区已实查为 `Asia/Shanghai`，将日期型 `stale_after` 的旧判定边界等价写为 `2027-07-01T00:00:00+08:00`，注明这是规则边界的派生值。保留已有人工核验信息。最近区域一次性转为 LifeKit 格式，按原顺序登记 5 个入口，ReID 论文保护项设为固定。保留 `x-luna-continuity` 与检索配置中的自定义字段；原 handoff 正文继续可检索。目标树删除旧 `.agents/skills/maintain-continuity/` 与 `setup_luna.sh`，并移除旧检索和维护命令；旧实现仍在私人历史和源目录中。保留的 handoff 阅读、状态与保护约定写入根 AGENTS 的私人条款，以 `wiki-index` 为唯一导航写入方；后续近期选择采用 LifeKit 的一般记忆入口规则。
5. **在任务工作树准备与试验。** 创建独立环境，明确 Python >=3.11 与 `uv` 的实际入口，安装该工作树的 `wiki-retrieval`。运行 `ensure`，要求 `ok=true`、`fresh=true`；对比页面清单、正文与私人文件差异，解释全部元数据改动，抽查身份、论文、周报三类查询及 5 个近期入口和固定项。检查旧路径引用与现有周报发送状态。Git 2.34.1 暂用受限的 `git log/show` 阅读，若实际选用依赖新 Git 的采集脚本再处理版本。Hook 先通过显式 `ensure` 使用，实际宿主触发验证完成后再启用。
6. **将成果落到最终目录后切换。** 先核实所有仍绑定旧入口的写入与调度，暂停旧端写入并等待在途任务结束；无法核实绑定时保留旧入口，暂缓切换。停写后记录源 `main` 为 P1；若与 P0 不同，在同一迁移工作树获取并普通合并 P1，逐文件解决冲突，再叠加源端未提交差异、删除状态和周报发送回执。提交并按本地维护流程合入小写实例 `main`，确认最终源提交 P1 和公共基线均为结果的祖先。Git 合并不会携带忽略文件：`.luna/`、附件、工作簿等有价值的本地文件须单独落到最终 `/home/clingmoon/moonguard`。在最终根目录重新创建独立环境、安装 editable 检索包并重建索引，不搬用任务工作树的 `.venv`。最终目录再次通过 `ensure`、三类查询、私人文件对比、路径及发送去重核验后，才更新已确认的任务执行目录并启用新入口作为唯一写入方。

旧目录及迁移前副本保留。若切换后需要回退，先停止新端写入与调度，再把切换后记忆正文、私人文件及周报发送回执的新增、修改和删除状态迁回旧端，必要时按旧工具要求回转元数据；保留旧代码和入口，重建旧索引并确认发送去重状态后再恢复旧入口。回退期间同样只有一个写入方，不增加双向同步程序。

新的私人远程由本人提供或确认；实施时设私人 `origin` 为 `remote.pushDefault`，地址未确认期间保持不推送。私人内容仅进入自己的私有仓库，公开 `upstream` 用于后续获取与普通合并更新。当前不创建远程仓库、不推送、不注册调度。

## 实施验收界限

下载已经完成；以上迁移尚未执行。当前确认了格式冲突与源工作区范围，尚未验证迁移后数据、真实宿主 Hook 或周报入口切换。旧项目的 10 月 21 日评估可在源目录 `projects/lifekit-integration-assessment.md` 回看；本页以本次实查为准。

2026-11-05，独立技术设计审阅通过。审阅直接读取新旧仓库，修订并复核了 Luna 跟踪、旧工具退出、最终目录落盘、最终源提交历史与停写切换，以及包含删除和发送回执的回退操作。迁移和实机验收待实施。
