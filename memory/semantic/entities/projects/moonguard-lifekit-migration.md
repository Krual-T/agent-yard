---
type: Project Note
title: Moonguard 与 LifeKit 的接入和更新
description: Moonguard 在保留 Luna、私人 Git 历史、研究成果和既有任务授权的前提下接入 LifeKit，随后通过普通合并升级到公共版本 `0614de2`。升级交付时本地 main 为 `6084ca0`，12 项公共 Skill、记忆检索和文档处理均通过验收。
tags:
- moonguard
- lifekit
- migration
- memory
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/moonguard-lifekit-migration.md
  title: Moonguard 与 LifeKit 的接入和更新（重写前全文）
- resource: "https://github.com/Krual-T/LifeKit/tree/0614de2fed6cb820a7d4c7f16c690de96d438687"
  title: "Moonguard 与 LifeKit 的接入和更新 · published-update"
- resource: "conversation://lifekernel/2026-11-05-moonguard-lifekit-migration"
  title: "Moonguard 与 LifeKit 的接入和更新 · owner-request"
- resource: "https://github.com/Krual-T/LifeKit/tree/1e068c4f07970b52f1857fc25e95b91593bf8627"
  title: "Moonguard 与 LifeKit 的接入和更新 · public-baseline"
- resource: "https://learn.chatgpt.com/docs/projects"
  title: "Moonguard 与 LifeKit 的接入和更新 · codex-projects"
- resource: "https://learn.chatgpt.com/docs/config-file/config-reference"
  title: "Moonguard 与 LifeKit 的接入和更新 · codex-configuration"
- resource: "https://docs.github.com/en/pull-requests/how-tos/work-with-forks/syncing-a-fork"
  title: "GitHub 官方同步说明"
- resource: "https://git-scm.com/docs/git-merge-tree"
  title: "Git 官方 merge-tree 文档"
- resource: "https://git-scm.com/docs/git-revert"
  title: "Git 官方 revert 文档"
- resource: "https://github.com/Krual-T/LifeKit/blob/1e068c4f07970b52f1857fc25e95b91593bf8627/README.md"
  title: "Moonguard 与 LifeKit 的接入和更新 · README"
---

# Moonguard 与 LifeKit 的接入和更新

## 私人实例如何接入公共项目

少坤为 Moonguard 选定了助手定制、Wiki 记忆、知识与工程协作、文档处理、产品经理和周期复盘六项能力。对象存储和可选集成留在范围外，复盘沿用实例 Wiki、项目记录和本地 Git 三类来源，未扩大读取或发送权限。

首次迁移在 `dcf-xingyao` 的 Ubuntu WSL 2 完成。旧实例有 108 条提交，另有未提交的人格、配置、源码、图片和删除状态，单独迁移 HEAD 会丢失实际工作内容。我用双父提交 `ad1b1f5` 接上私人历史 `fc5bcac` 与 LifeKit `v0.1.0` 的 `1e068c4`，另行保全 `.luna/`、附件、实验工作簿和发送回执。新实例的唯一写入入口定为 `/home/clingmoon/Moonguard`，旧现场保留在 `Moonguard-old`。原 Codex 项目的 33 份会话文件均在，路径与新实例对应，未实测续聊。

当时的旧 Wiki 将 20 个内容页整理为 17 个主题页，8 份 handoff 的独有信息随主题归位，另存迁移说明。五个近期入口中固定 ReID。现行记忆由 Mneme 维护。

## 人格与日常入口

少坤指出，`Assistant.ini.md` 是初始化模板。Codex 通过 `model_instructions_file` 加载 `.codex/model-instructions/Luna-v0.instructions.md`，获批的 47 行 ISTJ 版保留沟通、独立判断与任务推进要求。根 AGENTS 负责项目规则和记忆入口，省去迁移经过与临时验收说明。法雨周报沿用每周六 21:00 和原对话绑定，E3 保持暂停。

## 更新与恢复

共同历史使后续更新可以从公开 `upstream` 获取，在独立工作树普通合并。此次公共版本 `0614de2` 发布后，Moonguard 从 `924b275` 经 `dba9d27` 集成到 `6084ca0`。两处目录冲突保留私人复盘配置原文。77 项产品参考库与 Node 依赖随 Skill 迁移，PDF 虚拟环境因含旧绝对路径而重建。

43 项测试通过，实际 Codex 宿主发现并启用全部 12 项公共 Skill，Luna 加载正常，Wiki Hook 仍停用。任务工作树和最终根均通过检索、CSV 转换及中文 PDF 验收。私人历史未推送。

撤回这次升级时，在暂停写入后对 `6084ca0` 执行 `git revert -m 1`，保留其后的私人记录和回执，并从 WSL 的 `~/.local/share/moonguard/backups/kit-update-20261107.U4XQaL/` 恢复配套环境。首次迁移归档内也叫 `Moonguard/`，恢复时须另选解压目录。

延伸阅读　[LifeKernel Jarvis 个人助手演进](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/lifekernel/jarvis-assistant.md) · [Codex 基础提示词覆盖与模型目录兼容性](/semantic/concepts/codex/instruction-override.md)

[《Moonguard 与 LifeKit 的接入和更新》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/moonguard-lifekit-migration.md)
