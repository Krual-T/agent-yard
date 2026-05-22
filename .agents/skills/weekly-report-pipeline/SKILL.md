---
name: weekly-report-pipeline
version: 1.0.0
description: "飞书周报自动化流水线。一键采集本周飞书群聊、私聊、云文档操作记录，提取关键事实草稿，最终汇总生成周报（事实记录 + 分析文档）。"
metadata:
  requires:
    bins: ["python", "lark-cli"]
---

# 周报自动化流水线

## 快速用法

```bash
# 一键执行（必填起止时间）
python .agents/skills/weekly-report-pipeline/scripts/run_pipeline.py --week-start 2026-05-11 --week-end 2026-05-16

# 3. 派遣子智能体汇总（事实记录 + 分析文档）
# 由主智能体读取 drafts/*.md 后，派遣子智能体生成最终文档
```

如需分步执行：
```bash
# 1. 采集原始数据
python .agents/skills/weekly-report-pipeline/scripts/export_raw.py --week-start 2026-05-11 --output-dir 周报/2026-W20/raw

# 2. 提取草稿
python .agents/skills/weekly-report-pipeline/scripts/extract_drafts.py --raw-dir 周报/2026-W20/raw --output-dir 周报/2026-W20/drafts
```

## 流水线架构

```
周报/
└── YYYY-WNN/
    ├── raw/                          # 原始 JSON 数据（脚本1产出）
    │   ├── images/                   # 下载的图片资源
    │   │   └── img_xxx.png
    │   ├── raw_group_<群名>.json
    │   ├── raw_p2p_<联系人>.json
    │   ├── raw_docs_edited.json
    │   ├── raw_docs_commented.json
    │   ├── raw_docs_created.json
    │   ├── raw_docs_opened.json
    │   ├── raw_docs_deleted.json
    │   ├── raw_doc_contents.json        # 本周编辑文档的内容快照（如脚本采集到）
    │   ├── raw_tasks.json               # 本周任务记录
    │   ├── raw_calendar.json            # 本周日历日程
    │   ├── raw_vc.json                  # 本周视频会议记录
    │   ├── raw_minutes.json             # 本周妙记记录
    │   └── _meta.json                   # 采集时间范围、当前用户等元数据
    ├── drafts/                       # 提取后的草稿（脚本2产出）
    │   ├── group_<群名>.md           # 每个群一个文档
    │   ├── p2p_<联系人>.md           # 每个私聊一个文档
    │   └── doc_<标题>.md             # 每个云文档一个文档
    ├── 本周事实记录.md               # 子智能体汇总产出
    └── 本周分析.md                   # 子智能体汇总产出
```

## 脚本说明

### 脚本1: `.agents/skills/weekly-report-pipeline/scripts/export_raw.py`

**功能**: 从飞书 API 拉取本周原始数据

**参数**:
| 参数 | 必填 | 说明 |
|------|------|------|
| `--week-start` | 是 | 周一开始日期 (YYYY-MM-DD) |
| `--week-end` | 否 | 结束日期 (不含)，默认 week-start + 5 天 |
| `--output-dir` | 否 | 输出目录，默认 `./raw` |
| `--config-dir` | 否 | 飞书配置目录，默认 `./feishu`（相对于当前工作目录） |

**配置源**: 自动读取 `feishu/联系人/*.md` 和 `feishu/群组/*.md` 的 frontmatter，解析 `open_id`、`chat_id` 等。

**采集范围**:
- 所有群聊的本周消息（`im +chat-messages-list --chat-id`）
- 所有联系人的私聊消息（`im +chat-messages-list --user-id`）
- 云文档五个维度（`drive +search`）：edited / commented / created / opened / deleted
- 本周任务记录：自己创建/相关任务（`task +get-my-tasks` / `task +get-related-tasks`）
- 本周日历日程（`calendar +agenda`）
- 本周视频会议记录（`vc +search`）
- 本周妙记记录（`minutes +search`）
- 本周编辑文档的内容快照（基于 edited 文档尽量采集）
- **消息中的图片**：自动下载到 `raw/images/`，在 draft 中转为 Markdown 图片格式 `![图片](../raw/images/xxx.png)`

### 脚本2: `.agents/skills/weekly-report-pipeline/scripts/extract_drafts.py`

**功能**: 从原始 JSON 提取时间、地点、人物、事件，按地点分文档

**参数**:
| 参数 | 必填 | 说明 |
|------|------|------|
| `--raw-dir` | 否 | 原始数据目录，默认 `./raw` |
| `--output-dir` | 否 | 草稿输出目录，默认 `./drafts` |

**输出格式**:
- 群聊草稿：按日期分组，每条 `- **HH:MM** 发送者: 内容`
- 私聊草稿：同上
- 文档草稿：记录谁在什么时间做了什么操作
- **图片消息**：`image` / `post` 类型中的图片自动转为 Markdown 格式 `![图片](../raw/images/xxx.png)`，支持在 Markdown 阅读器中直接预览

## 子智能体汇总阶段

脚本产出 `drafts/` 后，由主智能体派遣子智能体完成最终汇总：

**子智能体 A — 事实记录汇总**:
- 读取 `raw/_meta.json` 确认本周时间范围、当前用户身份、采集时间
- 读取 `drafts/group_*.md` → 整理群聊事实
- 读取 `drafts/p2p_*.md` → 整理私聊事实
- 读取 `drafts/doc_*.md` → 整理文档操作事实
- 补充读取 raw 数据源：`raw_tasks.json`、`raw_calendar.json`、`raw_vc.json`、`raw_minutes.json`、`raw_doc_contents.json`，以及文档五类操作 raw JSON
- 输出：`本周事实记录.md`

事实记录必须按**主题**分组，而不是按数据源简单罗列。主题包括但不限于：
- 被分配或主动承担的任务
- 主动发起的话题讨论
- Bug / 故障 / 问题定位与修复
- 方案设计、评审、需求澄清、文档协作
- 会议推动的事项
- 跨群聊、私聊、文档、会议反复推进的同一件事

每个主题必须用时间顺序叙述完整行动过程：
- 什么时候开始：在哪个群组、私聊、文档或会议中出现，谁提出了什么
- 中间如何推进：讨论、分配、排查、补充材料、开会、改文档、创建任务等
- 是否有明确产出：完成、暂停、转交、待确认、形成文档、进入下周
- 如有具体细节，保留关键细节；如没有证据，不要补写

`本周事实记录.md` 推荐结构：

```markdown
# 本周事实记录

> 时间范围: YYYY-MM-DD ~ YYYY-MM-DD（不含结束日）
> 生成时间: YYYY-MM-DD HH:MM
> 说明: 本文只记录可从飞书消息、任务、文档、日历、会议、妙记中追溯的事实，不做主观评价。

## 主题 1: <主题名>

### 时间线
- **MM-DD HH:MM** | <地点/来源> | <人物>: <发生了什么>
  - 证据: `<draft或raw路径>`；如可定位，补充群名/私聊对象/文档标题/会议标题
- **MM-DD HH:MM** | <地点/来源> | <人物>: <后续推进、反馈、完成或阻塞>
  - 证据: `<draft或raw路径>`

### 当前状态
- 状态: 已完成 / 推进中 / 阻塞 / 待确认 / 已转交
- 结果或产出: <文档、任务、修复、结论、会议纪要等>
- 待跟进: <如有；没有则写“无明确待跟进”>

## 主题 2: <主题名>
...

## 零散事实

- **MM-DD HH:MM** | <地点/来源> | <人物>: <有事实价值但无法归入主题的单点记录>
  - 证据: `<draft或raw路径>`

## 数据覆盖与缺口

- 已使用数据源: <列出 group/p2p/doc/task/calendar/vc/minutes/doc_content 等>
- 未采集或不可用数据源: <如有>
- 低置信度记录: <证据不完整、仅图片、仅语音、无法识别发送者等>
```

事实处理规则：
- 每条事实必须能追溯到至少一个 draft 或 raw 文件；不能凭印象补全。
- 同一主题跨多个地点出现时要合并成一个主题，不要拆成“群聊事实”“私聊事实”“文档事实”三份。
- 同一事项的任务分配、讨论、文档更新、会议推进、完成汇报要串成一条时间线。
- 优先保留与当前用户有关的行动：被分配、主动发起、回复承诺、提交产出、汇报完成、提出风险、推动他人。
- 闲聊、表情、无上下文单字回复、纯通知类噪音默认丢弃；除非它们是某个主题时间线的关键证据。
- 图片、语音、文件消息无法判断内容时，只记录“出现过相关素材”，并标为低置信度，不要猜测图片/语音含义。
- 文档操作草稿可能只保留某文档每种 action 的一条记录；涉及多次编辑/评论时必须回查文档 raw JSON。
- 如果主题没有明确结论，状态写“待确认”或“推进中”，不要写成已完成。

**子智能体 B — 分析汇总**:
- 首先读取 `本周事实记录.md`
- 必要时回查所有 drafts + 原始 JSON，补充证据或修正事实
- 基于事实内容进行结构化分析
- 输出：`本周分析.md`

`本周分析.md` 必须和事实记录保持边界：
- 分析可以归纳主题、进展、风险、协作模式、下周建议
- 分析中的每个重要判断必须引用事实记录中的主题名或时间线证据
- 不允许把没有证据的猜测写成结论；弱信号必须明确标为“可能/待确认”

`本周分析.md` 推荐结构：

```markdown
# 本周分析

> 时间范围: YYYY-MM-DD ~ YYYY-MM-DD（不含结束日）
> 依据: `本周事实记录.md` + 必要 raw/drafts 回查

## 总览

- 本周主要投入主题: <主题 A>、<主题 B>、<主题 C>
- 完成/推进的关键结果: <按事实归纳>
- 仍需跟进的问题: <按事实归纳>

## 主题分析

### <主题名>
- 事实依据: 引用 `本周事实记录.md` 中对应主题/时间线
- 行动过程: <简述从发起、推进到当前状态>
- 产出与影响: <已经形成的结果>
- 风险与阻塞: <如有；没有则写“未看到明确风险”>
- 下周建议: <只基于事实提出可执行建议>

## 协作与沟通观察

- 主动发起的话题: <哪些主题由当前用户主动推动>
- 被分配事项: <哪些事项来自他人分配或会议沉淀>
- 跨场景推进: <哪些事项跨群聊/私聊/文档/会议推进>
- 响应与闭环: <哪些事项有完成汇报，哪些没有>

## 风险、阻塞与待确认

- <风险/阻塞/待确认项>：依据、影响、建议下一步

## 数据源覆盖

- 已纳入: `drafts/group_*.md`、`drafts/p2p_*.md`、`drafts/doc_*.md`、`raw_tasks.json`、`raw_calendar.json`、`raw_vc.json`、`raw_minutes.json`、`raw_doc_contents.json`、文档操作 raw JSON
- 可能遗漏: <未成功采集、为空、权限不足、无法解析的来源>
- 分析限制: <比如图片/语音不可读、会议纪要缺失、文档内容快照不完整>
```

分析处理规则：
- 以主题为主线，不以工具或数据源为主线。
- 先看 `本周事实记录.md`，再用 raw/drafts 校正；不要跳过事实层直接写分析。
- 对“已完成”的判断必须看到完成汇报、任务状态、文档产出、会议结论或其他明确证据。
- 对“Bug 修复/问题解决”的判断必须看到修复动作或验证反馈；只看到讨论时写“定位/处理中”。
- 对“主动发起”的判断必须看到当前用户在时间线中发起问题、方案、讨论、文档、会议或任务。
- 对“下周建议”必须关联未闭环主题、风险或待确认项，不要生成泛泛建议。

## 完整示例

```bash
# 假设今天是 2026-05-15，本周是 2026-W20
WEEK_START="2026-05-11"
WEEK_DIR="周报/2026-W20"
mkdir -p "$WEEK_DIR"

# Step 1: 采集
python .agents/skills/weekly-report-pipeline/scripts/export_raw.py \
  --week-start "$WEEK_START" \
  --output-dir "$WEEK_DIR/raw"

# Step 2: 提取
python .agents/skills/weekly-report-pipeline/scripts/extract_drafts.py \
  --raw-dir "$WEEK_DIR/raw" \
  --output-dir "$WEEK_DIR/drafts"

# Step 3: 子智能体汇总（由主智能体派遣）
# - 子智能体 A 生成 "$WEEK_DIR/本周事实记录.md"
# - 子智能体 B 生成 "$WEEK_DIR/本周分析.md"
```

## 注意事项

1. **认证**: 运行前确保 `lark-cli auth status` 正常，且拥有 `search:docs:read` scope
2. **分页**: export_raw.py 使用 `--page-all` 自动处理消息分页
3. **编码**: Windows 环境下脚本已内置 `sys.stdout.reconfigure(encoding='utf-8')`
4. **增量**: 当前脚本全量采集，如需增量可基于 `_meta.json` 中的时间戳做过滤
