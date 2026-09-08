# `.lifekernel` 兼容边界

`.lifekernel/` 不再是通用运行目录或临时工作区。

新数据必须按所有权和生命周期放置：

- 持久、可审计的项目数据：进入对应业务目录并由 Git 跟踪；
- 周期报告原始证据：`feishu/logs/evidence/`；
- 模块构建产物：进入所属模块，例如 `dsh-extensions/.artifacts/`；
- 实验室资料和附件：`projects/lab/`；
- 一次性任务材料：`tmp/`；
- 可重建工具缓存：`${XDG_CACHE_HOME:-$HOME/.cache}/lifekernel/`；
- 机器本地备份副本：`${XDG_DATA_HOME:-$HOME/.local/share}/lifekernel/backups/`。

当前唯一未跟踪的条目是 `dsh-package-artifacts`：它是已安装 DSH profile 的兼容链接。下一次获批重装改写外部 profile 依赖后删除。

权威放置与 Git 规则见 `GIT_DATA_POLICY.md`。
