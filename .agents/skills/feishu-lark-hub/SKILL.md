---
name: feishu-lark-hub
description: 飞书/Lark 操作的统一入口。按当前任务读取消息、日历、文档、任务、多维表格等业务子技能，再使用已配置的 lark-cli 执行。
metadata:
  requires:
    bins: [lark-cli]
---

# 飞书 / Lark

所有飞书操作从本入口选择对应子技能，使用可用的文件读取工具直接打开其 `SKILL.md`。子技能位于隐藏参考库，不需要出现在宿主技能列表中，也不按独立技能名调用。

## 读取与身份

1. 首次执行飞书操作时，读取[共享认证与安全规则](references/.library/lark-shared/SKILL.md)。
2. 按下表只读取当前业务入口，再按需要读该入口引用的命令说明；共享规则在同一上下文中可复用。
3. 账号与应用的绑定从项目根目录的 `feishu/身份/accounts.yaml` 恢复。读取本人工作资料和周期复盘显式使用 `--profile work-report --as user`；其他账号按当前请求选择，不能凭显示名或最近登录推断归属。
4. 使用现有授权完成请求。对外发送和状态修改遵守项目及当前会话的授权边界。权限缺失按共享规则处理，不借入口整理扩大 scope 或改换身份。

## 任务路由

| 当前需要 | 子技能 |
| --- | --- |
| 发送、回复、搜索消息，群成员、消息附件与回应 | [lark-im](references/.library/lark-im/SKILL.md) |
| 查看日程，预约或修改会议，空闲时间、会议室 | [lark-calendar](references/.library/lark-calendar/SKILL.md) |
| 读取、创建或编辑云文档 | [lark-doc](references/.library/lark-doc/SKILL.md) |
| 搜索文件，上传、下载、导入、权限与评论 | [lark-drive](references/.library/lark-drive/SKILL.md) |
| 在线 Markdown 文件 | [lark-markdown](references/.library/lark-markdown/SKILL.md) |
| 电子表格、单元格、公式、导出 | [lark-sheets](references/.library/lark-sheets/SKILL.md) |
| 在线幻灯片、PPT 与模板 | [lark-slides](references/.library/lark-slides/SKILL.md) |
| 多维表格、字段、视图、查询与仪表盘 | [lark-base](references/.library/lark-base/SKILL.md) |
| 查看或维护任务、清单、负责人和进度 | [lark-task](references/.library/lark-task/SKILL.md) |
| 邮件查询、发送、回复与转发 | [lark-mail](references/.library/lark-mail/SKILL.md) |
| 查找用户、部门与联系方式 | [lark-contact](references/.library/lark-contact/SKILL.md) |
| 历史会议、录制和会议纪要 | [lark-vc](references/.library/lark-vc/SKILL.md) |
| 会议机器人入会及会中事件 | [lark-vc-agent](references/.library/lark-vc-agent/SKILL.md) |
| 知识空间、Wiki 节点与成员 | [lark-wiki](references/.library/lark-wiki/SKILL.md) |
| 妙记、音视频转写与上传 | [lark-minutes](references/.library/lark-minutes/SKILL.md) |
| OKR、关键结果与进展 | [lark-okr](references/.library/lark-okr/SKILL.md) |
| 查询或处理审批 | [lark-approval](references/.library/lark-approval/SKILL.md) |
| 考勤与打卡记录 | [lark-attendance](references/.library/lark-attendance/SKILL.md) |
| 画板、流程图、架构图与导出 | [lark-whiteboard](references/.library/lark-whiteboard/SKILL.md) |
| Webhook 与实时事件订阅 | [lark-event](references/.library/lark-event/SKILL.md) |
| 现有命令未覆盖的 OpenAPI | [lark-openapi-explorer](references/.library/lark-openapi-explorer/SKILL.md) |
| 封装飞书业务 Skill | [lark-skill-maker](references/.library/lark-skill-maker/SKILL.md) |
| 汇总会议内容或会议周报 | [lark-workflow-meeting-summary](references/.library/lark-workflow-meeting-summary/SKILL.md) |
| 今日站会或工作概览 | [lark-workflow-standup-report](references/.library/lark-workflow-standup-report/SKILL.md) |

LifeKernel 个人日、周、月、年复盘由现有 `periodic-review` 主导，飞书子技能负责其中的具体读写操作。

## 组合操作

- 文档中嵌入的 sheet、bitable、whiteboard，按资源类型继续读取对应子技能。
- Wiki 链接先由 `lark-wiki` 解析节点；取得底层资源后交给文档或其他对应入口。
- 需要将姓名解析为用户 ID 时使用 `lark-contact`，不根据昵称猜测身份。
- 命令参数以子技能和本机 `lark-cli <业务> --help` 为准；原生 API 先读取 `lark-cli schema <service.resource.method>`。

## 本地参考库

`references/.library/` 保留本次整理前已安装的 25 个子技能及配套文件，正文与内部相对路径保持不变。搜索时使用 `rg --hidden` 并限定这个目录。

本入口由 LifeKernel 维护并进入 Git；第三方库留在忽略目录，来源边界、备份与恢复方式见[技能整理记录](../../../wiki/projects/lifekernel-skills-map.md)。库缺失时明确说明缺失，不根据本表猜测业务命令，也不自动安装其他版本。
