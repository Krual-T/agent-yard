#!/usr/bin/env python3
"""
飞书周报流水线一键执行脚本
传入起止时间，自动完成采集 + 提取草稿。

用法:
    python run_pipeline.py --week-start 2026-05-11 --week-end 2026-05-16

输出:
    周报/YYYY-WNN/
        ├── raw/              # 原始 JSON + 下载的图片
        └── drafts/           # 提取后的 Markdown 草稿
"""

import argparse
import subprocess
import sys
from datetime import datetime, timedelta
from pathlib import Path


def get_iso_week(dt: datetime) -> str:
    """返回 ISO 周格式 YYYY-WNN"""
    year, week, _ = dt.isocalendar()
    return f"{year}-W{week:02d}"


def parse_date(date_str: str) -> datetime:
    return datetime.strptime(date_str, "%Y-%m-%d")


def main():
    parser = argparse.ArgumentParser(description="飞书周报流水线一键执行")
    parser.add_argument("--week-start", required=True, help="开始日期 (YYYY-MM-DD)")
    parser.add_argument("--week-end", required=True, help="结束日期 (不含, YYYY-MM-DD)")
    parser.add_argument("--output-dir", default="周报", help="输出根目录，默认 ./周报")
    args = parser.parse_args()

    week_start = parse_date(args.week_start)
    week_start_str = week_start.strftime("%Y-%m-%d")
    week_end_str = args.week_end

    week_label = get_iso_week(week_start)
    week_dir = Path(args.output_dir) / week_label
    raw_dir = week_dir / "raw"
    drafts_dir = week_dir / "drafts"

    print("=" * 60)
    print(f"飞书周报流水线 — {week_label}")
    print(f"时间范围: {week_start_str} ~ {week_end_str}")
    print(f"输出目录: {week_dir.absolute()}")
    print("=" * 60)

    # Step 1: 采集
    print("\n[Step 1/2] 采集原始数据...")
    script_dir = Path(__file__).parent
    export_script = script_dir / "export_raw.py"

    cmd = [
        sys.executable, str(export_script),
        "--week-start", week_start_str,
        "--week-end", week_end_str,
        "--output-dir", str(raw_dir),
    ]
    result = subprocess.run(cmd, check=False)
    if result.returncode != 0:
        print("[错误] 采集失败，中断流水线")
        sys.exit(1)

    # Step 2: 提取草稿
    print("\n[Step 2/2] 提取草稿...")
    extract_script = script_dir / "extract_drafts.py"

    cmd = [
        sys.executable, str(extract_script),
        "--raw-dir", str(raw_dir),
        "--output-dir", str(drafts_dir),
    ]
    result = subprocess.run(cmd, check=False)
    if result.returncode != 0:
        print("[错误] 提取草稿失败")
        sys.exit(1)

    # 统计
    draft_files = sorted(drafts_dir.glob("*.md"))
    raw_files = sorted(raw_dir.glob("raw_*.json"))

    print(f"\n{'=' * 60}")
    print("流水线完成！")
    print(f"  原始数据: {len(raw_files)} 个 JSON 文件 → {raw_dir}")
    print(f"  草稿文件: {len(draft_files)} 个 Markdown → {drafts_dir}")
    print(f"\n下一步：派遣子智能体读取 drafts/*.md 生成汇总文档")
    print(f"  - {week_dir / '本周事实记录.md'}")
    print(f"  - {week_dir / '本周分析.md'}")
    print(f"{'=' * 60}")


if __name__ == "__main__":
    main()
