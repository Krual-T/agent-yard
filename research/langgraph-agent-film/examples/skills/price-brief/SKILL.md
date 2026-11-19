---
name: price-brief
description: 核对服务月费与原始来源，生成统一口径的价格图表和简报。
---

# 价格简报

先读取每家服务的原始价格页，记录币种、计费周期、套餐和适用条件。只在口径一致时直接比较；缺少证据时报告缺口。

把已核验数据保存为 `prices.json`，每项包含 `vendor`、`price`、`unit`、`source`。本例统一为 `USD / month`，演示价格使用 A=120、B=90、C=150。

通过已有执行工具运行：

```bash
python skills/price-brief/plot.py prices.json chart.svg
```

检查退出状态与输出文件，把 `chart.svg` 和每条原始来源放进简报。执行权限与资源限制由宿主配置的 sandbox 后端提供。
