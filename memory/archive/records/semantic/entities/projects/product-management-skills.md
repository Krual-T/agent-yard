---
type: Integration Note
title: 产品经理 Skills 的单入口安装
description: 将 deanpeters 的 77 个产品经理子技能收纳为隐藏参考库，通过 product-management 总入口按需读取
tags: [skills, product-management, codex, lifekernel]
status: stable
generated:
  by: agent:jarvis
sources:
  - id: owner-request
    resource: conversation://codex/01a14a3c-37c4-72c3-8029-7b3cebf1dd0e
    author: human:tang-shaokun
  - id: upstream
    resource: https://github.com/deanpeters/Product-Manager-Skills/tree/cfcb697f14b8891d8b3ec43c16c3547df3e70e13
    author: deanpeters
  - id: discovery-verification
    resource: command://codex/product-management-router/2026-10-17
    author: agent:jarvis
  - id: codex-skill-loading
    resource: https://learn.chatgpt.com/docs/build-skills
    author: OpenAI
---

# 产品经理 Skills 的单入口安装

2026-10-17，汤少坤要求把 `deanpeters/Product-Manager-Skills` 安装到 LifeKernel；发现其包含 77 个独立技能后，明确选择保留整套内容，但收纳在一个文件夹中，由总路由在需要时调用，避免每次会话启动都带入 77 条无关技能描述。[本人要求](conversation://codex/01a14a3c-37c4-72c3-8029-7b3cebf1dd0e)

## 当前结构

安装主机为 `Shaokun.Tang-ThinkPad`，仓库为 `/home/Shaokun.Tang/Projects/LifeKernel`。项目级总入口是 [product-management](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/engineering-pack/product-management/SKILL.md)，常用任务从其中的路由表直接进入；其他领域按需查[子技能目录](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/.agents/skills/engineering-pack/product-management/references/catalog.md)。

```text
.agents/skills/engineering-pack/product-management/
├── SKILL.md                    唯一自动登记的产品经理入口
├── agents/openai.yaml          入口显示信息
└── references/
    ├── catalog.md              77 个方法的分类目录，按需读取
    └── .library/               本地第三方参考库，不进入 Git
        ├── skills/<name>/SKILL.md
        ├── docs/
        ├── scripts/
        ├── README.md
        └── LICENSE
```

上游固定提交为 `cfcb697f14b8891d8b3ec43c16c3547df3e70e13`，许可证为上游标注的 `CC BY-NC-SA 4.0`。77 个子目录及其模板、示例、脚本保持原文；上游配套 `docs/`、`scripts/`、README 和许可证也保存在库内，以支持正文中的相对引用。LifeKernel 自有的总入口、分类目录和来源记录进入 Git，第三方副本遵循 [Git 数据策略](/semantic/methods/decisions/lifekernel-data-placement.md)。

总入口将子技能中的 `skills/...`、`docs/...` 和 `scripts/...` 路径定位到 `.library/`，无需把子技能注册为顶层技能。需求已明确、需要技术设计时衔接已有 `write-technical-design`。上游退出流程有少量 `stakeholder-map` 错名引用，分类目录记录了实际目标 `stakeholder-mapping`，未改写第三方原文。

## 验证依据与范围

使用本机 Codex CLI `0.162.1` 的独立 app-server，通过 `skills/list`、`forceReload: true` 检查实际加载结果：

| 结构 | 登记的产品经理技能数 | 结论 |
| --- | ---: | --- |
| 77 个顶层目录 | 77 | 每个都独立启用 |
| 总入口加普通 `references/library/` | 78 | 仍被递归登记，不能达到目标 |
| 总入口加隐藏 `references/.library/` | 1 | 仅 `product-management` 启用，77 个子技能不进入列表 |

原 77 个技能的 `name` 与完整 `description` 合计 14,277 字符；单入口对应合计 89 字符。该指标不含路径、格式开销、宿主截断和历史消息，不等于实际 token 消耗。官方文档说明启动时登记名称、描述和路径，正文在使用时读取；本次解决的是技能发现列表的开销。[官方说明](https://learn.chatgpt.com/docs/build-skills)

已验证子技能原文完整、77 项目录映射齐全、总入口的本地链接可解析，并通过 `quick_validate.py`。加载验证没有调用模型或重启正在服务其他对话的 Codex 进程；尚未对 77 种方法逐一做真实产品任务评估。已进入当前对话历史的旧列表不会因移动文件而消失。

## 恢复与维护

Git 中的路由与目录可随 LifeKernel 恢复；第三方库需按固定提交重新安装。目标 `.library/` 不存在时，在仓库根目录运行以下命令，可恢复同一版本的本地参考库。网络直连失败时按 `proxy-network-commands` 重试。

```bash
set -e
task_pm_source=$(mktemp -d)
git clone --depth 1 https://github.com/deanpeters/Product-Manager-Skills.git "$task_pm_source/upstream"
git -C "$task_pm_source/upstream" fetch --depth 1 origin cfcb697f14b8891d8b3ec43c16c3547df3e70e13
mkdir .agents/skills/engineering-pack/product-management/references/.library
git -C "$task_pm_source/upstream" archive cfcb697f14b8891d8b3ec43c16c3547df3e70e13 skills docs scripts README.md LICENSE |
  tar -x -C .agents/skills/engineering-pack/product-management/references/.library
```

升级时先在隔离目录审阅版本变化，更新分类目录并再次验证只登记一个入口；不要将 77 个子技能重新安装到顶层。若要撤销本次分层，可从隐藏库逐个移回原顶层目录，并将总入口移出搜索路径；移动前检查重名和本地修改，保留可恢复副本。无需改变全局技能配置。
