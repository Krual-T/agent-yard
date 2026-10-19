# LifeKernel 复盘信源

这是供 Agent 阅读的信源登记。每次按目标时期与主题选用相关来源；自动日报所需的精确项目参数另由[项目读取配置](sources/projects.json)供现有私人脚本使用。

| 来源 | 使用状态 | 阅读方式 | 允许范围与定位 |
| --- | --- | --- | --- |
| 本人 Wiki 与复盘补充 | 已启用 | [本地笔记](sources/notes/README.md)，按 Using Wiki 读取原文 | 本仓库 `wiki/`；日补充位于 `wiki/logs/days/` |
| 飞书工作活动 | 已启用 | [飞书阅读说明](sources/feishu/README.md)，官方 lark-suite 或可选读取脚本 | [账号表](../../../feishu/身份/accounts.yaml)的 `defaults.periodic_report`，当前 `work-report`；群与联系人范围沿用根 `feishu/` 实例配置 |
| LifeKernel Codex 对话 | 已启用 | [Codex 阅读说明](sources/codex/README.md) | 项目配置中 `codex-lifekernel`；仅配置的项目与会话位置，不包含 LifeKernel Git |
| DATGS 后端项目记录 | 已启用 | [Codex](sources/codex/README.md)与 [Git](sources/git/README.md) | 项目配置中 `codex-datgs-backend`，使用其指定开发机、仓库与会话目录 |
| DARPA 前端 Git | 已启用 | [Git 阅读说明](sources/git/README.md) | 项目配置中 `git-darpa-frontend`；不读取 DARPA Codex 对话 |
| DARPA 后端 Git | 已启用 | [Git 阅读说明](sources/git/README.md) | 项目配置中 `git-darpa-backend`；不读取 DARPA Codex 对话 |
| 已归档日证据与既有复盘 | 已启用 | [对象存储直读](../../../scripts/rustfs/README.md)及 Wiki 原文 | 按既有 S3 引用读取；正式正文在 `wiki/logs/`，不为阅读恢复整批原件 |

项目参数以 `sources/projects.json` 的具体条目为准，避免这里重复维护机器路径。自动流程的生效日期仍按该配置；后来新增来源不代表旧报告已经包含它，回看时核对实际来源和覆盖。

Codex 线程排除名单保存在本 Skill 的 `sources/codex/excluded-threads.json`。它是本机运行状态，继续排除既有复盘线程及当前采集线程；不能因迁移位置丢弃原名单。实际采集器显式传给读取脚本，手动阅读也遵守这些排除范围。

飞书周五补充资料的地址与搜索条件在 `sources/feishu/weekly-context.json`。飞书身份、项目范围和通知授权各自保存；登记来源不授权发送消息。

新增来源可以只在这里写明阅读入口和范围。已有自动程序需要固定参数时再给相应工具配置，不要求所有来源使用同一种文件格式或采集程序。
