"""Render verified monthly prices with Python's standard library."""
import json
import math
import sys
from html import escape
from pathlib import Path

rows = json.loads(Path(sys.argv[1] if len(sys.argv)>1 else 'prices.json').read_text())
if not rows:
    raise ValueError('需要至少一条价格证据')
for row in rows:
    if row['unit'] != 'USD / month':
        raise ValueError('先统一为 USD / month，再比较')
    if not math.isfinite(row['price']) or row['price'] < 0:
        raise ValueError('月费必须是有效的非负数')
maximum = max(1, max(row['price'] for row in rows))
height = 210 + len(rows)*120
items = []
for i, row in enumerate(rows):
    y = 150+i*120
    width = row['price']/maximum*680
    color = '#E8BA78' if row['price']==min(r['price'] for r in rows) else '#A6CFDF'
    items.append(f'<g><a href="{escape(row["source"],quote=True)}"><text x="65" y="{y+32}" fill="#EDF3F7" font-size="36">{escape(row["vendor"])}</text></a><rect x="140" y="{y}" width="{width:.2f}" height="40" rx="3" fill="{color}"/><text x="875" y="{y+32}" fill="#EDF3F7" font-size="36">${row["price"]:g}</text></g>')
spread=max(r['price'] for r in rows)-min(r['price'] for r in rows)
svg=f'<svg xmlns="http://www.w3.org/2000/svg" width="1100" height="{height}" viewBox="0 0 1100 {height}"><rect width="100%" height="100%" fill="#0D1D2C"/><g font-family="sans-serif"><text x="65" y="75" font-size="35" fill="#BED4E1">USD / month</text>{"".join(items)}<text x="65" y="{height-35}" font-size="28" fill="#9FBACB">Monthly spread: ${spread:g}</text></g></svg>'
output=Path(sys.argv[2] if len(sys.argv)>2 else 'chart.svg')
output.write_text(svg)
print(json.dumps({'file':str(output),'spread':spread,'sources':[r['source'] for r in rows]},ensure_ascii=False))
