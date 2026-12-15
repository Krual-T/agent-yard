# infrastructure

## 目录

* [thinkpad](/semantic/entities/infrastructure/thinkpad/index.md)

## 文档

* [星曜 Yard 部署与兼容性排查](/semantic/entities/infrastructure/dcf-xingyao-yard.md) - 11月26日经授权将WSL从mirrored改为NAT，恢复App原生MCP反向转发；三端共用daemon59，Yard三层访问、模型、附件及独立工具验收通过
* [SSHFS 挂载表与使用](/semantic/entities/infrastructure/device-mounts.md) - DATGS、DARPA 与蓝藻项目的按需 SSHFS 挂载、本机编辑、远端执行与旧克隆恢复入口
* [设备与访问](/semantic/entities/infrastructure/devices-and-access.md) - 汤少坤的个人设备、服务器访问身份与 Tailscale 节点映射
* [Langfuse 部署、DARPA 轨迹观察与数据保留](/semantic/entities/infrastructure/fayu-langfuse-performance.md) - 11月12日查明生产中间件重复采集完整状态，现场已改两天保留；开发机按环境保留并每日物理回收，eval长期保留
* [Fayu 开发机磁盘容量排查与清理](/semantic/entities/infrastructure/fayu-storage-capacity.md) - 2026-10-18 累计清理 73 个工作树，根盘可用空间由 2.2 GiB 恢复至 34.4 GiB；共享代理配置已迁回主工作区
* [Pad 6 校园网自动登录迁移](/semantic/entities/infrastructure/pad6-hhu-autologin.md) - 11月17日升级1.1.0，改用KernelSU独立唤醒服务并恢复已保存校园Wi-Fi；旧HHU规则已停用，实机验收见正文
* [ThinkPad KDE 桌面迁移与美化](/semantic/entities/infrastructure/thinkpad-kde-desktop.md) - Plasma 5.27 的 Mac 风格配置与回退；圆角应用切换器、中文苹果菜单已启用，Chrome 与 VS Code 红黄绿已验证，Codex 待重开验收
* [Windows 河海校园网自动登录](/semantic/entities/infrastructure/windows-hhu-autologin.md) - 小新本机会话恢复已启用，v1.5.0 安装包已发布，61 项测试通过，支持安装凭据中的特殊字符
* [小新与星曜 WSL 网络和性能排查](/semantic/entities/infrastructure/wsl-network-and-performance.md) - 2026年11月16日已修复小新与星曜的WSL代理和运行环境，两机真实Codex请求通过；保留DNS、跨盘文件性能与回退记录
