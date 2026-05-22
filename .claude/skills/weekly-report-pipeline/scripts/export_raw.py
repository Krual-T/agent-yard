#!/usr/bin/env python3
"""
飞书周报原始数据采集脚本
从飞书 API 拉取本周群聊、私聊、云文档操作记录，保存为原始 JSON。

用法:
    python export_raw.py --week-start 2026-05-11 --week-end 2026-05-16 --output-dir ./raw

参数:
    --week-start    周一开始日期 (YYYY-MM-DD)
    --week-end      结束日期 (不含, YYYY-MM-DD), 默认 week-start + 5 天
    --output-dir    原始数据输出目录, 默认 ./raw
    --config-dir    飞书联系人/群组配置目录, 默认 ./feishu
"""

import argparse
import json
import os
import re
import shutil
import subprocess
import sys
from datetime import datetime, timedelta
from pathlib import Path

# Fix Windows console encoding
if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")
if hasattr(sys.stderr, "reconfigure"):
    sys.stderr.reconfigure(encoding="utf-8")


def parse_frontmatter(md_path: str) -> dict:
    """解析 markdown 文件的 YAML frontmatter"""
    try:
        with open(md_path, "r", encoding="utf-8") as f:
            content = f.read()
    except Exception as e:
        print(f"  [警告] 无法读取 {md_path}: {e}")
        return {}

    match = re.match(r"^---\s*\n(.*?)\n---\s*\n", content, re.DOTALL)
    if not match:
        return {}

    try:
        import yaml
        return yaml.safe_load(match.group(1)) or {}
    except Exception as e:
        print(f"  [警告] 无法解析 frontmatter {md_path}: {e}")
        return {}


def load_configs(config_dir: str) -> tuple[dict, dict]:
    """加载联系人和群组配置"""
    contacts = {}
    groups = {}

    contacts_dir = Path(config_dir) / "联系人"
    groups_dir = Path(config_dir) / "群组"

    if contacts_dir.exists():
        for md_file in sorted(contacts_dir.glob("*.md")):
            fm = parse_frontmatter(str(md_file))
            name = fm.get("name") or fm.get("real_name") or md_file.stem
            open_id = fm.get("open_id")
            if open_id:
                contacts[name] = {
                    "open_id": open_id,
                    "p2p_chat_id": fm.get("p2p_chat_id"),
                    "email": fm.get("email"),
                    "department": fm.get("department"),
                }

    if groups_dir.exists():
        for md_file in sorted(groups_dir.glob("*.md")):
            fm = parse_frontmatter(str(md_file))
            name = fm.get("name") or fm.get("full_name") or md_file.stem
            chat_id = fm.get("chat_id")
            if chat_id:
                groups[name] = {
                    "chat_id": chat_id,
                    "owner": fm.get("owner"),
                    "owner_open_id": fm.get("owner_open_id"),
                }

    return contacts, groups


def run_lark_cli(cmd: list[str]) -> dict:
    """运行 lark-cli 命令并解析 JSON 输出"""
    try:
        if cmd and cmd[0] == "lark-cli":
            cmd[0] = shutil.which("lark-cli") or cmd[0]
        result = subprocess.run(
            cmd,
            capture_output=True,
            text=True,
            encoding="utf-8",
            check=False,
        )
        if result.returncode != 0:
            stderr = result.stderr.strip()
            # 有些命令即使返回非0也有有效stdout
            if not result.stdout.strip():
                print(f"    [错误] lark-cli 失败: {stderr}")
                return {"_error": stderr, "_cmd": " ".join(cmd)}

        stdout = result.stdout.strip()
        if not stdout:
            return {"_error": "空输出", "_cmd": " ".join(cmd)}

        try:
            return json.loads(stdout)
        except json.JSONDecodeError:
            # 可能不是JSON，返回原始文本
            return {"_raw": stdout, "_cmd": " ".join(cmd)}
    except Exception as e:
        return {"_error": str(e), "_cmd": " ".join(cmd)}


def to_iso_start(date_str: str) -> str:
    """转换为 lark-cli 接受的 ISO 起始时间。"""
    if "T" in date_str:
        return date_str
    return f"{date_str}T00:00:00+08:00"


def fetch_messages(cmd: list[str]) -> dict:
    """分页获取聊天消息，并输出 extract_drafts.py 可直接读取的结构。"""
    all_messages = []
    page_token = ""
    page_count = 0

    while True:
        page_cmd = list(cmd)
        if page_token:
            page_cmd.extend(["--page-token", page_token])

        data = run_lark_cli(page_cmd)
        if not data.get("ok"):
            return data

        page_count += 1
        payload = data.get("data", {}) if isinstance(data.get("data"), dict) else {}
        all_messages.extend(payload.get("messages", []))

        page_token = payload.get("page_token") or ""
        if not payload.get("has_more") or not page_token:
            break

    return {
        "ok": True,
        "messages": all_messages,
        "meta": {
            "page_count": page_count,
            "total": len(all_messages),
        },
    }


def fetch_group_messages(chat_id: str, chat_name: str, week_start: str, week_end: str) -> dict:
    """获取群聊消息"""
    print(f"  采集群聊: {chat_name}")
    cmd = [
        "lark-cli", "im", "+chat-messages-list",
        "--chat-id", chat_id,
        "--start", to_iso_start(week_start),
        "--end", to_iso_start(week_end),
        "--sort", "asc",
        "--page-size", "50",
        "--format", "json",
    ]
    return fetch_messages(cmd)


def fetch_p2p_messages(open_id: str, contact_name: str, week_start: str, week_end: str) -> dict:
    """获取私聊消息"""
    print(f"  采集私聊: {contact_name}")
    cmd = [
        "lark-cli", "im", "+chat-messages-list",
        "--user-id", open_id,
        "--start", to_iso_start(week_start),
        "--end", to_iso_start(week_end),
        "--sort", "asc",
        "--page-size", "50",
        "--format", "json",
    ]
    return fetch_messages(cmd)


def fetch_docs(action: str, week_start: str, week_end: str) -> dict:
    """获取云文档操作记录"""
    print(f"  采集文档: {action}")

    # 构建 lark-cli drive +search 命令
    cmd = ["lark-cli", "drive", "+search", "--query", "", f"--{action}-since", week_start, f"--{action}-until", week_end, "--format", "json", "--page-size", "20"]

    # 对于 created 需要加 --mine
    if action == "created":
        cmd.append("--mine")

    return run_lark_cli(cmd)


def save_json(data: dict, path: str):
    """保存 JSON 文件"""
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)


def main():
    parser = argparse.ArgumentParser(description="飞书周报原始数据采集")
    parser.add_argument("--week-start", required=True, help="周一开始日期 (YYYY-MM-DD)")
    parser.add_argument("--week-end", help="结束日期 (不含, YYYY-MM-DD)")
    parser.add_argument("--output-dir", default="./raw", help="输出目录")
    parser.add_argument("--config-dir", default="./feishu", help="配置目录 (默认相对于当前工作目录)")
    args = parser.parse_args()

    week_start = args.week_start
    week_end = args.week_end or (datetime.strptime(week_start, "%Y-%m-%d") + timedelta(days=5)).strftime("%Y-%m-%d")

    output_dir = Path(args.output_dir)
    output_dir.mkdir(parents=True, exist_ok=True)

    # 配置目录相对于当前工作目录解析
    config_dir = Path(args.config_dir).resolve()

    print(f"=" * 60)
    print(f"飞书周报原始数据采集")
    print(f"时间范围: {week_start} ~ {week_end}")
    print(f"输出目录: {output_dir.absolute()}")
    print(f"配置目录: {config_dir}")
    print(f"=" * 60)

    # 加载配置
    print("\n[1/3] 加载配置...")
    contacts, groups = load_configs(str(config_dir))
    print(f"  联系人: {len(contacts)} 个")
    print(f"  群组: {len(groups)} 个")
    for name in contacts:
        print(f"    - {name}")
    for name in groups:
        print(f"    - {name}")

    # 采集群聊
    print("\n[2/3] 采集群聊消息...")
    for name, info in groups.items():
        data = fetch_group_messages(info["chat_id"], name, week_start, week_end)
        safe_name = re.sub(r'[^\w一-鿿-]', '_', name)
        path = output_dir / f"raw_group_{safe_name}.json"
        save_json(data, str(path))
        msg_count = len(data.get("messages", [])) if isinstance(data, dict) else 0
        print(f"    -> 保存 {path.name} ({msg_count} 条消息)")

    # 采集私聊
    print("\n[3/3] 采集私聊消息...")
    for name, info in contacts.items():
        data = fetch_p2p_messages(info["open_id"], name, week_start, week_end)
        safe_name = re.sub(r'[^\w一-鿿-]', '_', name)
        path = output_dir / f"raw_p2p_{safe_name}.json"
        save_json(data, str(path))
        msg_count = len(data.get("messages", [])) if isinstance(data, dict) else 0
        print(f"    -> 保存 {path.name} ({msg_count} 条消息)")

    # 采集文档
    print("\n[4/4] 采集云文档操作记录...")
    doc_actions = ["edited", "commented", "created", "opened", "deleted"]
    for action in doc_actions:
        data = fetch_docs(action, week_start, week_end)
        path = output_dir / f"raw_docs_{action}.json"
        save_json(data, str(path))
        result_count = 0
        if isinstance(data, dict) and "data" in data and isinstance(data["data"], dict):
            result_count = len(data["data"].get("results", []))
        print(f"    -> 保存 {path.name} ({result_count} 条记录)")

    # 保存元数据
    meta = {
        "week_start": week_start,
        "week_end": week_end,
        "generated_at": datetime.now().isoformat(),
        "contacts": list(contacts.keys()),
        "groups": list(groups.keys()),
    }
    save_json(meta, str(output_dir / "_meta.json"))

    print(f"\n{'=' * 60}")
    print(f"采集完成! 原始数据保存在: {output_dir.absolute()}")
    print(f"{'=' * 60}")


if __name__ == "__main__":
    main()
