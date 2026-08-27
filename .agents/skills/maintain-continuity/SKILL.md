---
name: maintain-continuity
description: "维护 LifeKernel 跨对话记忆与 LLM Wiki。用于冷启动读取 AGENTS.md 的记忆地图和容量 5 的热缓存，继续之前的话题，检索或维护 wiki/ 下的 OKF v0.2 知识，以及把有跨对话价值的当前任务状态保存为普通 Continuity Handoff 页面。"
---

# LifeKernel Continuity

LifeKernel 只维护三层记忆：

1. 当前对话保存临时工作记忆，不把完整对话或中间推理复制进仓库；
2. 根 `AGENTS.md` 的“最近”保存最多 5 张热缓存卡，只提供主题和 Wiki 路径；
3. `wiki/` 是唯一持久 backing store，保存长期知识和需要跨对话恢复的任务 handoff。

缓存不是事实来源。命中缓存后必须读取卡片指向的 Wiki L2 原文；缓存未命中时查询 Wiki，读取后可按路径升温。缓存溢出只删除 `AGENTS.md` 中的卡片，不删除 Wiki 页面。

## 冷启动与检索

1. 读取根 `AGENTS.md`，理解项目规则、记忆地图和“最近”，并遵守写权限规则。
2. 用户请求明确命中“最近”中的主题时，在实质回答前读取卡片指向的 Wiki 页面；不得只依据卡片恢复事实。只说“继续、上次、之前”且可能对应多个主题时，结合当前任务和缓存消歧，不能把一次词法查询的 top1 当成用户意图；“我最近在做什么”应聚合缓存卡。
3. 问题涉及稳定身份、偏好、目标、人物、项目、决定、经验、基础设施或近期任务，而准确路径尚未确定时，先使用 [Wiki 检索运行层](references/wiki-retrieval.md) 查询候选。日常路由使用 `--limit 3 --format text`，只在排序异常、需要检查匹配依据或机器消费时读取 JSON/trace；已有准确路径或文件已加载时不重复查询。
4. 精简文本候选只用于路由；候选不明确时查看 JSON 中的 L0/L1 和匹配依据。形成重要事实判断前读取候选的 L2 原文，检查正文、明确日期、`status`、`stale_after` 和来源。
5. 缓存未命中但找到并读取了仍有近期价值的 Wiki 页面时，可以运行 `maintain --touch <wiki-relative-path>` 将其加入热缓存。
6. 检索失败时回退到 `wiki/index.md`、`rg` 和直接读取，并如实说明影响；不得继续使用已标记为不新鲜的派生索引。
7. 具体飞书活动和周期记录从 `feishu/logs/index.md` 路由；记忆不能替代实时飞书查询。
8. 只加载与当前请求相关的页面，再沿其中的资料链接按需下钻。

## 任务结束检查点

每个可能产生跨对话价值的任务结束前判断一次：

- 没有形成新决定、状态变化、未决事项或未来仍需使用的上下文：不写 Wiki。
- 形成稳定身份、偏好、人物、目标、项目、决定或经验：按 [Wiki 政策](references/wiki-policy.md) 查询唯一权威页。汤少坤本人直接、明确、持续有用且无冲突的陈述可以自动创建或更新；推断、冲突和第三方未经核验的客观主张不能因此写成稳定事实。
- 当前任务尚需继续，但内容还不适合并入稳定主题页：创建或更新一页普通 OKF `type: Continuity Handoff`，写清恢复任务所需的状态；不复制完整聊天记录。
- 推断、冲突或待确认内容不能写成稳定事实；确有保留价值时使用 `status: draft`，或在正文中明确写成“汤少坤表示／当前推断／待确认”。
- 既有主题继续推进时更新同一权威页，删除已经解决、被替代或不再影响行动的临时状态；不要在正文末尾无限追加流水账。
- 自动维护 continuity 页面、索引和缓存无需逐项播报；新增或改变正式长期知识时，在最终回复中展示具体主张和对应页面。

Continuity Handoff 使用 [handoff-schema.md](references/handoff-schema.md) 的轻量合同。验收标准是：一个没有历史对话的新 Agent 读取页面后，能够恢复当前任务、已经确定的事项、下一步和必要资料；具体标题结构不作强制要求。

编辑完成后运行：

```bash
uv run .agents/skills/maintain-continuity/scripts/continuity.py maintain \
  --note "Updated <wiki-path> after <material change>"
uv run .agents/skills/maintain-continuity/scripts/continuity.py check
okf-retrieval sync --wiki-root wiki
```

三步分别承担不同职责：`maintain` 原子生成 Wiki 导航、更新日志和热缓存；`check` 验证这些 LifeKernel 生成内容与页面 metadata 一致；`sync` 先按完整 OKF 合同校验源页面，再更新派生 SQLite 索引，并在成功输出中报告 freshness、文档数和变更数。`validate` 已包含在 `sync` 中，成功的 `sync` 也已经返回 `status` 信息；只有单独诊断而不更新索引时才运行它们。

需要把已读取页面加入热缓存时运行：

```bash
uv run .agents/skills/maintain-continuity/scripts/continuity.py maintain \
  --touch <wiki-relative-path>
```

`maintain` 负责重建 Markdown 导航索引、更新日志，并从 Wiki 页面同步根 `AGENTS.md` 的“最近”；检索使用的派生 SQLite 索引由 `okf-retrieval sync` 更新。热缓存最多保留 5 个不同主题；超出容量时只淘汰最久未使用的缓存卡，不移动或删除对应 Wiki 页面。不要手工编辑 `AGENTS.md` 的 `memory-recent` marker 区域或生成的 Wiki `index.md`。

## 历史恢复

主题再次被用户提及时：

1. 先从 Wiki、项目文件和外部权威来源恢复当前事实。
2. 只有历史版本确实影响判断时才查看 Git 历史；Git 历史不能替代 Wiki 的当前权威页面。
3. 恢复后仍有近期价值时，读取 L2 并用 `maintain --touch` 升温。

## 安全边界

- 不写入密钥、token、raw 附件、运行环境或完整对话日志。
- 不把推测写成事实；不确定内容使用 `draft` 或明确主体归因。
- 不因缓存读取改变 Wiki 事实；`touch` 只影响热缓存次序。
- 不因缓存容量删除、移动或压缩 Wiki 页面。
- 不删除或改写权威来源来让记忆看起来一致。
- 版本控制遵守根 `GIT_DATA_POLICY.md`。
