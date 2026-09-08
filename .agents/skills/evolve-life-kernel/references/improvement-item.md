# 改进项与量化观察

每个改进项对应一次已经确认方向并发布可观察变化的真实迭代。它不是需求池、能力候选或自动决策器。

## 建立条件

同时满足以下条件时创建 item：

- 用户指出具体感知、失败、重复绕路或已发布退化；
- 已确定目标行为和唯一主要所有者；
- 已发布或即将发布可归因的变化；
- 至少有一个能够稳定复算的量化指标。

没有实际变化、只有探索想法或无法定义观察对象时，不创建 item。

## 数据位置

```text
improvements/
├── items/<item-id>.json
├── snapshots/<item-id>/<window-id>.json
└── dashboard.html
```

`items` 是权威状态，`snapshots` 保存每个窗口的聚合结果；两者体积小、可审计，进入当前私有 Git。`dashboard.html` 是忽略的派生展示，原始实验材料放在忽略的 `evidence/`，原始对话、附件和凭据留在原数据源。

## Item 合同

```json
{
  "schema_version": 1,
  "id": "stable-kebab-case-id",
  "title": "用户可读标题",
  "status": "observing",
  "trigger": {
    "date": "YYYY-MM-DD",
    "source": "user-perception",
    "summary": "具体感知或失败",
    "evidence_refs": ["conversation://..."]
  },
  "change": {
    "owner": "model-instructions | skill | script | data-contract | integration",
    "version": "可选版本",
    "commit": "可选 Git 提交",
    "summary": "已发布变化",
    "rollback": "可恢复方式"
  },
  "measurement": {
    "scope": "稳定统计范围",
    "exclude_meta_discussion": true,
    "minimum_volume": {
      "three_day_characters": 50000,
      "seven_day_characters": 150000
    },
    "meaningful_change_pct": 20,
    "metrics": [
      {
        "key": "metric_key",
        "label": "指标名称",
        "unit": "per_10k_chars",
        "direction": "decrease",
        "role": "primary"
      }
    ],
    "windows": [
      {
        "id": "baseline-7d",
        "role": "baseline",
        "start": "YYYY-MM-DD",
        "end": "YYYY-MM-DD",
        "minimum_characters": 50000,
        "snapshot": "snapshots/<item-id>/baseline-7d.json"
      }
    ]
  },
  "decision": {
    "user_perception": null,
    "metric_result": null,
    "action": null,
    "decided_at": null
  }
}
```

允许状态：`observing`、`review_due`、`retained`、`revised`、`reverted`、`abandoned`。

## 观察约定

- 变更生效后的下一个完整自然日开始计算，避免部分日期混入。
- 三个完整日只判断方向；七个完整日用于讨论是否保留、修订或回滚。
- 三日少于 5 万正文字符、七日少于 15 万正文字符时延长窗口，不用低样本下结论。
- 观察期内避免修改同一目标行为；无法避免时关闭当前窗口，为新版本另建 item 或新分段。
- `meaningful_change_pct` 首版为 20%。下降至少 20% 支持改善，上升至少 20% 提示退化，中间范围视为不确定。它是实用阈值，不代表统计显著性。
- 用户感知决定迭代方向。数据与感知一致时增强判断；二者冲突时先判断指标是否覆盖真实问题，不让代理指标推翻体验。
- 指标存在包含或重叠关系时，在 item 中明确记录，仪表盘并列展示但不直接相加。例如字面量“而是”包含“不是…而是”的尾部命中，而“而不是”不包含连续字面量“而是”。

## Snapshot 合同

```json
{
  "schema_version": 1,
  "item_id": "stable-kebab-case-id",
  "window_id": "baseline-7d",
  "generated_at": "ISO-8601 timestamp",
  "volume": {
    "messages": 0,
    "characters": 0
  },
  "metrics": {
    "metric_key": 0.0
  }
}
```

Snapshot 只保存聚合值。窗口重算时更新对应 snapshot；如果口径发生变化，应使用新的 window id 或 item，不能静默覆盖不同口径。每个窗口用 `minimum_characters` 声明完成门槛；已有 snapshot 未达到门槛时，仪表盘标为“样本不足”并继续延长窗口，不计算变化率。

## 决策关系

| 用户感知 | 量化结果 | 处理 |
| --- | --- | --- |
| 改善 | 改善 | 保留 |
| 未改善 | 持平或退化 | 讨论下一轮修改 |
| 改善 | 持平 | 保留变化，检查指标覆盖 |
| 未改善或更差 | 改善 | 不判定成功，检查代理指标与真实体验的偏离 |

最终决定写入 item，并同步到对应 Prompt Changelog、Skill Git 历史或其他所有者的正常版本记录。不要另建一套正式知识历史。
