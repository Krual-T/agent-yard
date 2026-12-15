---
type: Investigation
title: ThinkPad Yard 与 SSH 间歇连接失败
description: 小新访问 ThinkPad 的 Yard 和 SSH 反复失败，查到全机内存耗尽会连带重启 SSH。Yard 部署空闲订阅回收后，又关闭了仍订阅正式后端的 8766 旧验证实例，38 个空闲子会话全部卸载，加载总数从 42 降至 4。
tags:
- thinkpad
- yard
- ssh
- tailscale
- oom
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/semantic/entities/infrastructure/thinkpad/yard-ssh-connectivity.md
  title: ThinkPad Yard 与 SSH 间歇连接失败（重写前全文）
---

# ThinkPad Yard 与 SSH 间歇连接失败

## 为什么 Yard 和 SSH 会一起失联

少坤遇到的是小新连不上 ThinkPad 的 Yard／DT-Home。故障期间主机只有约 7.4 GiB 物理内存，2 GiB swap 持续接近满载。常驻 Codex 的部分工具已运行约 147 小时，搜索时单个 `rg` 占到 1.84 GiB RSS，另一次构建的 `esbuild` 增至 3,056 MiB RSS。多次峰值触发全机 OOM。

当时 `UsePAM no`，Yard、Codex、浏览器和工具都留在 `ssh.service` 资源组。内核杀掉组内 Chrome 的同一秒，SSH 因 `OOMPolicy=stop` 停止，两秒后重新监听。`KillMode=process` 又允许业务子进程继续存活。Yard 同时遭遇主机停顿和上游连接重置。

## 哪个连接还在保留会话

Yard 切换对话时只清理浏览器监听，后端订阅仍在。我参照 Codex App 26.1013.40934 实现回收，按页面和主机各保留最多 10 个普通空闲候选，超额先释放最早空闲的，满 3 小时也释放，失败后 15 秒重试。活跃视图、任务、草稿、发送及待审批状态受保护。560 项测试通过，`f25442fb` 已部署，旧页面需刷新。

复查仍有 42 个会话，其中 38 个是空闲子智能体。Codex 0.169.1 隔离试验中，最后一个订阅取消约 60 秒后卸载，正式样本却在检查连接取消订阅 95 秒后仍驻留。原来 8766 旧验证实例虽无页面用户，仍共用正式 `CODEX_HOME` 和控制 socket。从它的现存连接取消订阅后，样本随即进入回收。按少坤要求关闭旧实例后，只剩 4 个普通会话，磁盘历史保留。以后验证要同时隔离后端、控制 socket 和 `CODEX_HOME`。

## 尚存的风险

完整构建虽设了独立内存上限，仍触发上层 `systemd-oomd`，桌面退出。用户服务和 RustFS 已恢复，桌面需重新登录。重构建宜移到外机，SSH 与业务资源组隔离、跨任务内存预算及扩容 swap 尚未实施。自建中继关闭 STUN 导致频繁 Rebind，其对断连的影响待验证。收尾时两个 Yard 入口均返回 200，持续并发下的稳定性仍待观察。

[本地保留的Codex App 26.1013.40934原始打包代码中的空闲订阅回收实现](https://persistent.oaistatic.com/codex-app-prod/linux/arch/26.1013.40934/x86_64/chatgpt-bin-26.1013.40934-1-x86_64.pkg.tar.zst) · [对话《少坤反馈最近反复无法连接Yard和SSH，并确认方向为小新到ThinkPad》](conversation://lifekernel/2026-11-25-yard-ssh-connectivity)

延伸阅读　[设备与访问](/semantic/entities/infrastructure/devices-and-access.md)

[《ThinkPad Yard 与 SSH 间歇连接失败》的完整记录和引用](/archive/records/semantic/entities/infrastructure/thinkpad/yard-ssh-connectivity.md)
