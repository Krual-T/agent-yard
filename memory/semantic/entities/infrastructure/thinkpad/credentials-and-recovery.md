---
type: Note
title: ThinkPad KDE 凭据迁移与应用恢复
description: ThinkPad 从 GNOME 转到 KDE 时，少坤选择一次性将凭据迁入 KWallet，继续使用原有应用资料和系统服务。校园网自动登录也补上了掉认证检测和本机旧会话回收，真实故障下的恢复效果仍待检验。
tags:
- infrastructure
- thinkpad
- kde
status: draft
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/semantic/entities/infrastructure/thinkpad/credentials-and-recovery.md
  title: ThinkPad KDE 凭据迁移与应用恢复（重写前全文）
---

# ThinkPad KDE 凭据迁移与应用恢复

## KDE 如何接续原有环境

少坤考虑过卸载 GNOME，希望解决应用逐个修补的问题。最终选择把密码一次性迁入 KWallet，保留 GNOME 原库供回退。Chrome 资料、Fcitx 5／Rime 和 HHU 服务继续原位使用。桌面设置按需要逐项映射，避免常驻同步整个 `~/.config`。

迁移时 GDM 仍负责自动登录，依赖 GNOME Shell。模拟卸载会连带移除 GDM，实际保留了 GNOME。若要卸载，先让 SDDM 等替代入口成功登录 Plasma，再检查 APT 自动清理候选中的字体、指纹和打印组件。无密码登录可能需要手动解锁钱包，改过的 GDM PAM 规则尚未经过重新登录验证。

## 凭据能否继续使用

少坤创建了加密的 `kdewallet`。我通过本机接口迁入全部 13 条持久凭据，逐条比对内容和检索属性，其中 5 条二进制数据改用 `application/octet-stream`，避免 UTF-8 转换损坏内容。KWallet 接管默认 Secret Service，Chrome／Chromium 沿用各自原生密钥。

Chrome 用 `kwallet5` 打开原 Profile 2，22 条密码和 80 条 v11 Cookie 全部解密成功。VS Code 保留 `gnome-libsecret`，通过通用接口读取独立的 Code 密钥，两条数据均解密成功。ChatGPT 后来改用共享 daemon 启动器，保留 `kwallet5`，已连到 Yard，重启后的登录状态待验。KWallet 5.115 缺少 Secret Portal，依赖它的沙箱应用需另查。回退前要保留迁移后新增的凭据。

## Wi-Fi 连着却突然没网

HHU 服务增加了连接、租约和受限状态触发，每轮结束约 30 秒后再检查，最多尝试 3 次，间隔 2、5 秒，明确拒绝后冷却 5 分钟。目录和配置收归 root，权限分别为 `0700`、`0600`。

针对三台终端上限，已启用 `0dc68275`，收到超限响应后核对账号、MAC 和旧会话标识，只下线匹配的本机会话。定时检查、模拟触发及在线查询通过，真实掉认证和旧会话回收尚未遇到。排查时要分开看门户认证、外网连通和人工处理要求，成功页可能延迟，现有脚本也会把临时拒绝统一送入冷却。

延伸阅读　[ThinkPad KDE 桌面迁移与美化](/semantic/entities/infrastructure/thinkpad-kde-desktop.md) · [设备与访问](/semantic/entities/infrastructure/devices-and-access.md)

[《ThinkPad KDE 凭据迁移与应用恢复》的完整记录和引用](/archive/records/semantic/entities/infrastructure/thinkpad/credentials-and-recovery.md)
