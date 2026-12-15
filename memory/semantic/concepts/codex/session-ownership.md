---
type: Research Note
title: Codex 跨客户端会话占用与宿主歧义：上游进展
description: 2026年10月19日核查官方更新、共享后台说明、会话锁 issue、版本卸载参数和多宿主工具歧义的已知处理边界
tags: [codex, app-server, ssh, session, troubleshooting]
status: stable
sources:
  - id: owner-research-request
    resource: conversation://codex/01a14efa-5619-7e90-8b8a-ff6e438a7fbf
    author: human:tang-shaokun
  - id: official-changelog
    resource: https://learn.chatgpt.com/docs/changelog
    author: OpenAI
  - id: shared-daemon-explanation
    resource: https://github.com/openai/codex/issues/37403#issuecomment-5513924764
    author: etraut-openai
  - id: recent-linux-reproduction
    resource: https://github.com/openai/codex/issues/37403#issuecomment-6222435310
    author: ciiiii
  - id: remote-owner-retention
    resource: https://github.com/openai/codex/issues/44449
    author: GitHub issue participants
  - id: configurable-unload-delay
    resource: https://github.com/openai/codex/pull/42320
    author: OpenAI
  - id: cli-0163-release
    resource: https://github.com/openai/codex/releases/tag/rust-v0.163.0
    author: OpenAI
  - id: multihost-ambiguity-report
    resource: https://github.com/code-yeongyu/lazycodex/issues/82
    author: MadKangYu
  - id: multihost-failure-handling-fix
    resource: https://github.com/code-yeongyu/oh-my-openagent/pull/5757
    author: code-yeongyu
---

# Codex 跨客户端会话占用与宿主歧义：上游进展

核查时间：2026-10-18 晚至 10-19 凌晨（Asia/Shanghai）。本页区分官方行为说明、已发布代码和社区个案；issue 开放状态通过 GitHub API 实时核对，不能仅凭开放状态断言所有版本都未修复。旧 Wiki 保留了 9 月的 SSH 回连绕法，没有保留当时所查 issue 编号，本次未能恢复原先的 issue 清单。

本机两个后台使用同一 CLI 的进程证据与隔离复现，统一见[设备与访问](/semantic/entities/infrastructure/devices-and-access.md)；自动标题接口的本机代码诊断见[标题插件记录](/semantic/entities/projects/codex-task-title-organizer.md)。本轮只做调研，没有升级 CLI、修改 App、调整运行配置、迁移会话或重启后台。

## 当前判断

没有找到覆盖本机两项问题的已发布完整修复声明：一项是不同 app-server 对同一会话的接续与所有权释放；另一项是 App 工具只凭会话 ID 无法在 local 与回环 SSH 间消歧。前者有官方解释、已合入的空闲卸载缓解和近期复现；后者有报错完全相同的第三方 issue，但其关闭仅代表插件改进失败处理。

维护者 `etraut-openai` 于 2026-09-01 解释，跨进程单写入保护用于避免不同内存状态产生冲突写入；回合结束不等于后台释放会话。9 月 2 日进一步明确，当时 Desktop 单独启动 app-server，共享已有 daemon 仍属未来工作。CLI 与 Remote Control 连接同一实例可以共享会话；此说明不等于 Desktop 本地入口也已复用该实例。[所有权说明](https://github.com/openai/codex/issues/37403#issuecomment-5496797894) · [Desktop 与 daemon](https://github.com/openai/codex/issues/37403#issuecomment-5513924764)

## 相关 issue 的核查结果

| 入口 | 本次状态与新信息 | 对本机的意义 |
| --- | --- | --- |
| [openai/codex #37403](https://github.com/openai/codex/issues/37403) | Open；10 月 16 日有 Linux / NixOS 用户报告，同一份 `0.162.1` CLI 与 Remote Control 服务仍互斥占用会话，关闭远程界面后也未释放，停止服务后 CLI 才能恢复。 | 近期同版本、同安装的社区复现，与本机“版本一致而进程独立”的机制相符；不是本机全部场景的替代验收。 |
| [openai/codex #44449](https://github.com/openai/codex/issues/44449) | Open；10 月 13 日有人以 App `26.1007.30912`、daemon `0.162.1` 记录两个已完成会话被独立 daemon 持有；重启后新 daemon 又持有同样锁，停止后描述符释放。 | 重启不是可靠的永久修法。该评论未验证随后从手机成功重开，不能把锁释放等同完整恢复。 |
| [openai/codex #37856](https://github.com/openai/codex/issues/37856) | Open；10 月 1 日补充 VS Code Remote-SSH 旧 extension host 在断线宽限期内仍存活；10 月 9 日用户报告定位并正常退出原 CLI 后恢复。 | 重连后保留的旧后台也会造成占用；应确认实际持有者，不能只看可见窗口。 |
| [openai/codex #49137](https://github.com/openai/codex/issues/49137) | Open；9 月 29 日报告 Desktop 已退出、后台仍存活，针对旧后台发送 TERM 后 handoff 成功。 | 属于后台生命周期个案，不能推导为应停止所有 Codex 进程。 |
| [openai/codex #40157](https://github.com/openai/codex/issues/40157) | Open；请求显式接管、只读观察和可靠所有权交接。 | 是需求提案，没有据此取得已发布的通用接管 API 或交付日期。 |
| [lazycodex #82](https://github.com/code-yeongyu/lazycodex/issues/82) | Closed；报告 `Ambiguous Codex thread id ... matching hosts: local, remote-ssh-...`，触发于归档工具。6 月 30 日 [PR #5757](https://github.com/code-yeongyu/oh-my-openagent/pull/5757) 合并。 | PR 只要求插件记录归档失败、保留证据并完成自身状态清理，没有修复 Codex 宿主解析，也不能当作自动标题已修复。 |

## 官方更新与版本差异

- App `26.901` 记录了远程会话宿主变更后重新打开卡住的修复，范围说明不足以覆盖本机“两个后台同时读取同一会话库”的情况。App `26.1007`（10 月 8 日）记录队列发送、次窗口 Steer 等修复，未找到自动标题多宿主消歧或 Desktop 共用 daemon 的声明。App `26.930`（10 月 1 日）新增批量把聊天移入项目，可用于整理侧栏，但不构成后台所有权交接。[官方更新日志](https://learn.chatgpt.com/docs/changelog)
- 本次 GitHub API 返回最新稳定 CLI 为 `0.163.0`，发布时间 2026-10-15 21:30 UTC。其发布说明新增 TUI `/daemon` 重启入口、恢复权限等改动，没有明确宣告本问题修复。[发布记录](https://github.com/openai/codex/releases/tag/rust-v0.163.0)
- [PR #42320](https://github.com/openai/codex/pull/42320) 于 9 月 2 日合入 `thread_unload_delay_secs`，当时将默认卸载等待从 1800 秒缩为 60 秒，允许零延迟。计时前提是**没有订阅者且没有活动**；重新订阅或恢复活动会改变卸载时机，活动回合仍受保护。它不是从回答完成起无条件到期的锁。
- 本次进一步核对已发布 tag 的配置 schema 与 Rust 实际默认值，发现版本有差异：`0.162.1` 为 **60 秒**，`0.163.0` 为 **1800 秒**；本次读取的 `main` schema 也为 1800 秒。没有查明恢复默认值的具体原因，不将较新的版本等同于更短等待。当前本机用户配置与 LifeKernel 项目配置未检出显式顶层覆盖；没有宣称已经查询到运行进程的全部有效配置。[0.162.1 源码](https://github.com/openai/codex/blob/rust-v0.162.1/codex-rs/core/src/config/mod.rs#L3931) · [0.163.0 源码](https://github.com/openai/codex/blob/rust-v0.163.0/codex-rs/core/src/config/mod.rs#L4032)

## 可采用的处理方式

Jarvis 的判断：两地交互继续统一走 DT-Home 的同一个 SSH 后台，仍是本机已有证据支持的办法。统一 CLI 版本没有消除进程边界；批量移动侧栏项目也不能替代会话所有权释放。

需要切换到另一后台时，先完成原会话工作，再让实际持有者退出或通过其正常订阅生命周期释放。共享 daemon 还承载其他任务时，不把全局停止服务作为日常切换方案。官方也提供 fork 作为继续历史的选择，但之后成为独立对话，不能满足保持同一会话的所有需求。不要删除活动锁文件绕过单写入保护。[维护者给出的临时路径](https://github.com/openai/codex/issues/37403#issuecomment-5496797894)

`thread_unload_delay_secs` 是可评估的空闲卸载调节项，修改需要后台重启。它只能缩短满足条件后的等待；当前仍有订阅者、正在执行回合或客户端持续重新恢复会话时，不能靠设零获得安全接管。本轮未配置或验证该调节项在本机 Desktop UI 的端到端效果。

自动改名仍按本机已确认的接口缺口处理：侧栏手动改名路径携带宿主，可以作为候选临时办法，本机尚未做 UI 验收；长期需要 App 沿调用链传递明确宿主。第三方 issue 可借鉴的是宿主歧义后停止无效重试、如实保留失败结果，不能据其关闭状态宣布接口已修好。
