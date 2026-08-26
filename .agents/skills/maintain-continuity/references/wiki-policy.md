# LifeKernel Wiki Policy

`wiki/` 是 LifeKernel 唯一持久记忆层，采用 OKF v0.2 Markdown 格式。它同时保存稳定知识和需要跨对话恢复的 Continuity Handoff；两者可以使用不同 `type`，但都属于同一个 Wiki，不存在另一个会因容量淘汰文件的近期记忆仓库。

## 三层记忆模型

- 当前对话：临时工作记忆，任务结束后不会自动成为持久知识。
- `AGENTS.md`“最近”：容量 5 的热缓存，只保存主题提示和 Wiki 路径，不保存可独立依赖的事实副本。
- `wiki/`：唯一持久 backing store。缓存命中后必须读取对应 L2；缓存未命中时查询 Wiki，读取后可升温。缓存溢出只删卡片，不删 Wiki 页面。

## OKF 格式与 LifeKernel 政策

OKF 格式只规定页面如何被工具解析和检索；LifeKernel 政策决定什么值得保存、谁能写入以及如何处理冲突和隐私。不要把目录体系、缓存规则或写入权限描述成 OKF 标准。

规范来源：

- canonical：[GoogleCloudPlatform/open-knowledge-format 中的 OKF `SPEC.md`](https://github.com/GoogleCloudPlatform/open-knowledge-format/blob/main/SPEC.md)；
- 中文阅读辅助：[awesome-okf 的中文翻译／译注](https://github.com/yzfly/awesome-okf/blob/main/docs/okf-spec-zh.md)。

发生差异或需要判断规范语义时，以官方英文 canonical 为准；中文页面仅用于辅助阅读。

除 `index.md` 和 `log.md` 外，每个被索引的 Markdown 页面都必须有 YAML frontmatter mapping 和非空 `type`：

```yaml
---
type: Person Profile
---
```

`type` 和目录 taxonomy 都是开放的。优先复用已有名称和自然目录；出现真实长期知识且现有目录无法自然承载时可以新增类型或目录，不预建空分类，不维护封闭枚举。

以下是常用但按需使用的 OKF 字段，不是所有页面的必填项：

```yaml
title: <可扫描标题>
description: <一句话用途>
abstract: <摘要>
aliases: []
tags: []
keywords: []
status: stable            # draft | stable | deprecated
verified: <复核信息>
stale_after: 2026-09-01T00:00:00+08:00  # 页面在该时刻后需要复核
generated: <生成信息>
sources:
  - id: <稳定来源标识>
    resource: <URL、相对路径或 conversation:// 范围>
    author: <actor>
    last_modified: 2026-08-26T12:00:00+08:00
```

工具会消费其中一部分字段，但不会因为字段存在就验证事实真实性。例如 `sources` 提供来源和审计线索，不参与可信度排序；`verified` 只有经过真实复核时才使用。

自定义 frontmatter extension 只有存在明确机器消费者时才增加，并使用命名空间。不要为了表达普通日期、任务状态或文档结构创建通用 `x-lifekernel` 本体；这些内容优先写进正文或使用已有 OKF 字段。

## 主题与目录

当前常用目录包括：

- `identity/`：汤少坤的规范身份、别名和稳定身份信息。
- `people/`：跨系统、长期有用的人物知识；飞书 ID 仍以 `feishu/联系人/` 为准。
- `goals/`：长期目标及明确变更。
- `projects/`：跨周期项目背景、边界和稳定状态。
- `decisions/`：重要决定、理由、替代方案和影响。
- `lessons/`：经过验证、可复用的经验。
- `infrastructure/`：个人设备、服务器、网络节点、稳定访问身份和彼此映射；不保存认证材料或短期运行状态。
- `continuity/`：需要跨对话恢复的任务上下文。

这些目录只承担主归属和导航，不构成封闭本体。一个事实只写入一份权威页，其他页面通过链接引用。

## 写入权限与事实边界

助手可以自动：

- 创建和更新 Continuity Handoff；
- 维护 Wiki 索引、日志和 `AGENTS.md` 热缓存；
- 将汤少坤本人直接、明确、持续有用、无冲突且未要求仅限当前对话的陈述，创建或更新到唯一权威页；
- 整理草稿和提出需要确认的知识候选。

本人直接陈述本身就是写入依据，不要求再说一次“写入 Wiki”。推断、歧义、冲突、稳定性不明或第三方未经核验的客观主张仍需确认；得到确认后先更新唯一权威 Wiki 页面，再同步必要缓存提示。

助手不可以：

- 把未经核验的推断写成稳定事实或标记为 human-reviewed；
- 因新摘要与旧来源冲突而改写旧证据；
- 保存密钥、token、Cookie、私钥、动态鉴权信息、原始附件或可重放登录会话的材料；
- 因热缓存容量、排序变化或一次未命中删除 Wiki 页面。

第三方姓名、别名、与汤少坤的关系及汤少坤设定的交互或披露边界，可以按本人直接陈述保存。第三方动机、心理、医学结论或未经核验的外部事实，必须明确写成“汤少坤表示／理解为”，或使用 `status: draft` 等待确认。

直接陈述可以通过 `sources[].author: human:tang-shaokun` 表达。只有汤少坤审阅页面或明确批准具体候选后，才写 `verified.by: human:tang-shaokun`；来源是本人不等于整页已经人工审阅。

## 日期、时效与来源

- 在正文中使用 `YYYY-MM-DD` 等明确日期说明关系、岗位、项目状态和事件的有效边界，不把“当前”“最近”永久外推。
- OKF 定义的时间戳字段使用带显式 UTC offset 的 ISO 8601 datetime。只有日期粒度、没有可靠时刻时，把日期写进正文，不为满足格式伪造时间；`sources[].last_modified` 可以省略。
- `sources[].last_modified` 表示来源最后修改或确认时刻，不表示页面自动失效。
- 页面确实需要在某个日期重新核验时使用 `stale_after`；到期后检索器会降权并警告。
- 推断或待确认主张使用 `status: draft`，或在正文中明确主体与证据强度。
- 页面可以同时使用 `sources` 和 CommonMark 内联链接、引用式链接或 Markdown 脚注。来源表负责结构化审计，正文引用负责把具体主张绑定到证据；两者不要求机械地一一重复。

## 检索

1. 优先从 `AGENTS.md` 热缓存或根、局部 `index.md` 路由，不预加载整个 Wiki。
2. 缓存卡只提供主题和路径；命中后读取 L2 原文。
3. 缓存未命中时使用 OKF 查询定位候选，读取 L2 后可按路径升温。
4. 需要具体日期和工作事实时下钻到 `feishu/logs/`；需要当前外部状态时查询对应实时来源。
5. 检查正文、明确日期、`status`、`stale_after`、`verified` 和来源；过期、废弃、草稿或未核验内容要按实际证据强度使用。

`index.md` 和 `log.md` 由维护脚本生成或更新，不手工维护生成区域。
