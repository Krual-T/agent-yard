---
name: feishu-lark-hub
description: "飞书/Lark 操作的统一入口。按任务读取本机全局安装的业务技能，处理消息、日程、文档、任务、会议等飞书操作。"
metadata:
  requires:
    bins: ["lark-cli"]
  cliHelp: "lark-cli --help"
---

# 飞书/Lark 操作入口

本入口负责选择业务技能；具体命令、参数和工作流由与 `lark-cli` 配套的全局技能维护。

## 读取方式

全局技能位于 `~/.agents/skills/`。根据下表选择技能，直接读取 `~/.agents/skills/<技能名>/SKILL.md`，再按其指引读取当前任务所需的参考文件。

- `~` 指当前用户主目录，与项目或工作树位置无关。相对链接以正在读取的文件所在目录解析，跨技能链接也留在全局技能目录内。
- 全局业务技能已禁用独立登记，但正文可正常读取；通过文件路径加载，不依赖按技能名调用的工具。
- 本目录只保存总入口，不复制业务技能。全局安装缺失时说明缺失位置；若需要核对与当前 CLI 配套的正文，可用 `lark-cli skills list`、`lark-cli skills read <技能名>` 和 `lark-cli skills read <技能名>/<参考文件路径>` 读取程序内置资料。
- 认证、身份选择和具体执行前置条件遵循所选业务技能；认证或权限问题进入 `lark-shared`。

## 任务路由

| 任务 | 全局技能 |
| --- | --- |
| 收发或搜索消息、群聊管理、聊天附件 | `lark-im` |
| 日程、预约会议、忙闲与会议室 | `lark-calendar` |
| 历史或进行中的视频会议、智能纪要、妙记、录制与机器人参会 | `lark-meeting` |
| 读取、创建或编辑云文档，文档素材与思维笔记 | `lark-doc` |
| 搜索云空间文件、上传下载、文件权限、独立评论与导入导出 | `lark-drive` |
| 电子表格内容、公式、样式与图表 | `lark-sheets` |
| 多维表格、字段、记录、视图、仪表盘与 Base 应用模式 | `lark-base` |
| 飞书原生幻灯片 | `lark-slides` |
| 飞书原生 Markdown 文件 | `lark-markdown` |
| 画板内容与导出 | `lark-whiteboard` |
| 飞书任务、任务清单与任务智能体 | `lark-task` |
| 邮件与邮件草稿 | `lark-mail` |
| 通讯录、姓名与身份 ID 解析 | `lark-contact` |
| 知识空间、节点与空间成员 | `lark-wiki` |
| 审批 | `lark-approval` |
| 考勤 | `lark-attendance` |
| OKR | `lark-okr` |
| 事件监听与订阅 | `lark-event` |
| 用户明确要求的妙搭应用开发、托管或管理 | `lark-apps` |
| CLI 未覆盖的飞书 OpenAPI | `lark-openapi-explorer` |
| 封装飞书业务技能 | `lark-skill-maker` |
| 初始化、认证、身份、权限与 CLI 更新 | `lark-shared` |
| 汇总指定时间范围内的会议纪要 | `lark-workflow-meeting-summary` |
| 汇总日程与未完成待办 | `lark-workflow-standup-report` |

`lark-vc`、`lark-vc-agent`、`lark-minutes`、`lark-note` 是全局版的兼容入口，会议相关任务直接进入 `lark-meeting`。同时涉及未来安排和已发生会议时，分别读取日历与会议技能。

文档中的表格、多维表格或画板，按文档技能的读取结果转入对应技能；只有姓名而后续操作需要身份 ID 时，先通过通讯录解析。跨资源步骤沿用来源身份和真实标识。

本入口不增加外部操作授权；发送、修改、删除及权限变更仍遵守用户当前授权和项目规则。
