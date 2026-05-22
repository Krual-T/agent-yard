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
# 1. 采集原始数据
python scripts/export_raw.py --week-start 2026-05-11 --output-dir 周报/2026-W20/raw

# 2. 提取草稿
python scripts/extract_drafts.py --raw-dir 周报/2026-W20/raw --output-dir 周报/2026-W20/drafts

# 3. 派遣子智能体汇总（事实记录 + 分析文档）
# 由主智能体读取 drafts/*.md 后，派遣子智能体生成最终文档
```

## 流水线架构

```
周报/
└── YYYY-WNN/
    ├── raw/                          # 原始 JSON 数据（脚本1产出）
    │   ├── raw_group_<群名>.json
    │   ├── raw_p2p_<联系人>.json
    │   ├── raw_docs_edited.json
    │   ├── raw_docs_commented.json
    │   ├── raw_docs_created.json
    │   └── raw_docs_opened.json
    ├── drafts/                       # 提取后的草稿（脚本2产出）
    │   ├── group_<群名>.md           # 每个群一个文档
    │   ├── p2p_<联系人>.md           # 每个私聊一个文档
    │   └── doc_<标题>.md             # 每个云文档一个文档
    ├── 本周事实记录.md               # 子智能体汇总产出
    └── 本周分析.md                   # 子智能体汇总产出
```

## 脚本说明

### 脚本1: `scripts/export_raw.py`

**功能**: 从飞书 API 拉取本周原始数据

**参数**:
| 参数 | 必填 | 说明 |
|------|------|------|
| `--week-start` | 是 | 周一开始日期 (YYYY-MM-DD) |
| `--week-end` | 否 | 结束日期 (不含)，默认 week-start + 5 天 |
| `--output-dir` | 否 | 输出目录，默认 `./raw` |
| `--config-dir` | 否 | 飞书配置目录，默认 `../feishu` |

**配置源**: 自动读取 `feishu/联系人/*.md` 和 `feishu/群组/*.md` 的 frontmatter，解析 `open_id`、`chat_id` 等。

**采集范围**:
- 所有群聊的本周消息（`im +chat-messages-list --chat-id`）
- 所有联系人的私聊消息（`im +chat-messages-list --user-id`）
- 云文档五个维度（`drive +search`）：edited / commented / created / opened / deleted

### 脚本2: `scripts/extract_drafts.py`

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

## 子智能体汇总阶段

脚本产出 `drafts/` 后，由主智能体派遣子智能体完成最终汇总：

**子智能体 A — 事实记录汇总**:
- 读取 `drafts/group_*.md` → 整理群聊事实
- 读取 `drafts/p2p_*.md` → 整理私聊事实
- 读取 `drafts/doc_*.md` → 整理文档操作事实
- 输出：`本周事实记录.md`

**子智能体 B — 分析汇总**:
- 读取所有 drafts + 原始 JSON
- 基于事实内容进行结构化分析
- 输出：`本周分析.md`

## 完整示例

```bash
# 假设今天是 2026-05-15，本周是 2026-W20
WEEK_START="2026-05-11"
WEEK_DIR="周报/2026-W20"
mkdir -p "$WEEK_DIR"

# Step 1: 采集
python scripts/export_raw.py \
  --week-start "$WEEK_START" \
  --output-dir "$WEEK_DIR/raw"

# Step 2: 提取
python scripts/extract_drafts.py \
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
