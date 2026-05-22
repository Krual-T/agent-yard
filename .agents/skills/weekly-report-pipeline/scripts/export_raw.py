#!/usr/bin/env python3
"""
飞书周报原始数据采集脚本
从飞书 API 拉取本周群聊、私聊、云文档操作记录、任务、日历、会议等，保存为原始 JSON。

用法:
    python export_raw.py --week-start 2026-05-11 --week-end 2026-05-16 --output-dir ./raw

参数:
    --week-start        周一开始日期 (YYYY-MM-DD)
    --week-end          结束日期 (不含, YYYY-MM-DD), 默认 week-start + 5 天
    --output-dir        原始数据输出目录, 默认 ./raw
    --config-dir        飞书联系人/群组配置目录, 默认 ./feishu
    --max-doc-contents  最多获取文档内容的数量, 默认 20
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


def extract_image_keys(content: str) -> list[str]:
    """从消息 content 中提取所有 image key，如 [Image: img_xxx] -> img_xxx"""
    if not content:
        return []
    return re.findall(r"\[Image:\s*([^\]]+)\]", content)


def download_message_images(msg: dict, images_dir: Path) -> list[dict]:
    """下载消息中的图片，返回 [{key, path}]，path 为相对于 output_dir 的路径"""
    message_id = msg.get("message_id", "")
    content = msg.get("content", "")
    image_keys = extract_image_keys(content)
    if not image_keys:
        return []

    results = []
    for key in image_keys:
        safe_name = re.sub(r"[^\w\-]", "_", key)
        output_file = images_dir / f"{safe_name}.png"
        # lark-cli 禁止绝对路径，使用相对路径
        output_rel = os.path.relpath(output_file)

        cmd = [
            "lark-cli", "im", "+messages-resources-download",
            "--message-id", message_id,
            "--file-key", key,
            "--type", "image",
            "--output", output_rel,
        ]
        data = run_lark_cli(cmd)
        if isinstance(data, dict) and data.get("ok"):
            saved = data.get("data", {}).get("saved_path", "")
            if saved:
                results.append({"key": key, "path": str(output_file)})
        else:
            err = data.get("_error", "未知错误") if isinstance(data, dict) else str(data)
            print(f"        [警告] 下载图片失败 {key}: {err}")

    return results


def get_current_user() -> dict:
    """获取当前登录用户信息"""
    data = run_lark_cli(["lark-cli", "contact", "+get-user", "--format", "json"])
    if not data.get("ok"):
        print(f"  [警告] 无法获取当前用户信息: {data.get('_error', '未知错误')}")
        return {}
    return data.get("data", {}).get("user", {})


def enrich_message(msg: dict, current_user_open_id: str):
    """为消息添加发送方向标记，保留引用链字段"""
    sender = msg.get("sender", {}) or {}
    sender_id = sender.get("id") if isinstance(sender, dict) else None
    msg["is_sent_by_me"] = sender_id == current_user_open_id
    # root_id / parent_id 已由 API 返回，无需额外处理


def fetch_messages(cmd: list[str], images_dir: Path = None, current_user_open_id: str = "") -> dict:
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

    # 增强消息元数据 + 下载图片
    if all_messages:
        for msg in all_messages:
            if current_user_open_id:
                enrich_message(msg, current_user_open_id)
            if images_dir:
                local_images = download_message_images(msg, images_dir)
                if local_images:
                    msg["local_images"] = local_images
        if images_dir:
            img_count = sum(len(m.get("local_images", [])) for m in all_messages)
            if img_count:
                print(f"    -> 下载了 {img_count} 张图片")

    return {
        "ok": True,
        "messages": all_messages,
        "meta": {
            "page_count": page_count,
            "total": len(all_messages),
        },
    }


def fetch_group_messages(chat_id: str, chat_name: str, week_start: str, week_end: str, images_dir: Path = None, current_user_open_id: str = "") -> dict:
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
    return fetch_messages(cmd, images_dir, current_user_open_id)


def fetch_p2p_messages(open_id: str, contact_name: str, week_start: str, week_end: str, images_dir: Path = None, current_user_open_id: str = "") -> dict:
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
    return fetch_messages(cmd, images_dir, current_user_open_id)


def fetch_docs(action: str, week_start: str, week_end: str) -> dict:
    """获取云文档操作记录"""
    print(f"  采集文档: {action}")

    # 构建 lark-cli drive +search 命令
    cmd = ["lark-cli", "drive", "+search", "--query", "", f"--{action}-since", week_start, f"--{action}-until", week_end, "--format", "json", "--page-size", "20"]

    # 对于 created 需要加 --mine
    if action == "created":
        cmd.append("--mine")

    return run_lark_cli(cmd)


def fetch_doc_contents(docs_edited_path: Path, output_dir: Path, max_docs: int = 20) -> dict:
    """获取本周编辑过的文档的当前内容"""
    print("  采集文档内容...")
    try:
        with open(docs_edited_path, "r", encoding="utf-8") as f:
            docs_data = json.load(f)
    except Exception as e:
        return {"ok": False, "_error": f"无法读取文档列表: {e}"}

    if not isinstance(docs_data, dict):
        return {"ok": False, "_error": "invalid docs data"}

    data = docs_data.get("data", {})
    items = data.get("results", []) if isinstance(data, dict) else []

    results = []
    skipped = 0
    for item in items:
        if len(results) >= max_docs:
            skipped += 1
            continue

        meta = item.get("result_meta", {})
        token = meta.get("token")
        url = meta.get("url")
        doc_types = meta.get("doc_types", "")

        # 跳过不便于文本分析的类型
        if doc_types in ("SHEET", "BITABLE", "MINDNOTE"):
            skipped += 1
            continue

        doc_ref = url or token
        if not doc_ref:
            skipped += 1
            continue

        title = item.get("title_highlighted", "") or token or "unknown"
        print(f"    -> 获取文档: {title[:50]}")
        content_data = run_lark_cli([
            "lark-cli", "docs", "+fetch",
            "--doc", doc_ref,
            "--format", "json",
            "--api-version", "v2",
        ])

        results.append({
            "token": token,
            "url": url,
            "title": title,
            "doc_types": doc_types,
            "edit_user_name": meta.get("edit_user_name"),
            "update_time_iso": meta.get("update_time_iso"),
            "content": content_data,
        })

    return {
        "ok": True,
        "results": results,
        "meta": {"total": len(results), "skipped": skipped},
    }


def fetch_tasks(week_start: str, week_end: str) -> dict:
    """获取本周创建/更新的任务"""
    print("  采集任务...")

    all_tasks = []
    seen_guids = set()

    for cmd_name, extra_args in [
        ("+get-my-tasks", ["--created_at", to_iso_start(week_start)]),
        ("+get-related-tasks", []),
    ]:
        print(f"    -> {cmd_name}")
        cmd = [
            "lark-cli", "task", cmd_name,
            "--page-all",
            "--format", "json",
        ] + extra_args
        data = run_lark_cli(cmd)
        if not data.get("ok"):
            err = data.get("_error", "未知错误")
            print(f"      [警告] {cmd_name} 失败: {err}")
            continue

        items = data.get("data", {}).get("items", []) if isinstance(data.get("data"), dict) else []
        for item in items:
            created = item.get("created_at", "")
            # 客户端时间过滤：只保留 [week_start, week_end) 范围内的任务
            item_date = created[:10] if created else ""
            if item_date and not (week_start <= item_date < week_end):
                continue

            guid = item.get("guid")
            if guid and guid in seen_guids:
                continue
            if guid:
                seen_guids.add(guid)

            item["_source"] = cmd_name.lstrip("+")
            all_tasks.append(item)

    return {
        "ok": True,
        "tasks": all_tasks,
        "meta": {"total": len(all_tasks)},
    }


def fetch_calendar(week_start: str, week_end: str) -> dict:
    """获取日历日程"""
    print("  采集日历日程...")
    cmd = [
        "lark-cli", "calendar", "+agenda",
        "--start", to_iso_start(week_start),
        "--end", to_iso_start(week_end),
        "--format", "json",
    ]
    return run_lark_cli(cmd)


def fetch_vc(week_start: str, week_end: str) -> dict:
    """获取视频会议记录"""
    print("  采集会议记录...")
    cmd = [
        "lark-cli", "vc", "+search",
        "--start", to_iso_start(week_start),
        "--end", to_iso_start(week_end),
        "--format", "json",
    ]
    return run_lark_cli(cmd)


def fetch_minutes(week_start: str, week_end: str) -> dict:
    """获取妙记记录"""
    print("  采集妙记...")
    cmd = [
        "lark-cli", "minutes", "+search",
        "--start", to_iso_start(week_start),
        "--end", to_iso_start(week_end),
        "--format", "json",
    ]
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
    parser.add_argument("--max-doc-contents", type=int, default=20, help="最多获取文档内容的数量")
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
    print("\n[1/6] 加载配置...")
    contacts, groups = load_configs(str(config_dir))
    print(f"  联系人: {len(contacts)} 个")
    print(f"  群组: {len(groups)} 个")
    for name in contacts:
        print(f"    - {name}")
    for name in groups:
        print(f"    - {name}")

    # 获取当前用户信息（用于判断消息方向）
    print("\n[2/6] 获取当前用户信息...")
    current_user = get_current_user()
    current_user_open_id = current_user.get("open_id", "")
    current_user_name = current_user.get("name", "")
    print(f"  当前用户: {current_user_name} ({current_user_open_id})")

    # 图片下载目录
    images_dir = output_dir / "images"
    images_dir.mkdir(exist_ok=True)

    # 采集群聊
    print("\n[3/6] 采集群聊消息...")
    for name, info in groups.items():
        data = fetch_group_messages(info["chat_id"], name, week_start, week_end, images_dir, current_user_open_id)
        safe_name = re.sub(r'[^\w一-鿿-]', '_', name)
        path = output_dir / f"raw_group_{safe_name}.json"
        save_json(data, str(path))
        msg_count = len(data.get("messages", [])) if isinstance(data, dict) else 0
        sent_count = sum(1 for m in data.get("messages", []) if m.get("is_sent_by_me")) if isinstance(data, dict) else 0
        print(f"    -> 保存 {path.name} ({msg_count} 条消息, {sent_count} 条我发出的)")

    # 采集私聊
    print("\n[4/6] 采集私聊消息...")
    for name, info in contacts.items():
        data = fetch_p2p_messages(info["open_id"], name, week_start, week_end, images_dir, current_user_open_id)
        safe_name = re.sub(r'[^\w一-鿿-]', '_', name)
        path = output_dir / f"raw_p2p_{safe_name}.json"
        save_json(data, str(path))
        msg_count = len(data.get("messages", [])) if isinstance(data, dict) else 0
        sent_count = sum(1 for m in data.get("messages", []) if m.get("is_sent_by_me")) if isinstance(data, dict) else 0
        print(f"    -> 保存 {path.name} ({msg_count} 条消息, {sent_count} 条我发出的)")

    # 采集文档
    print("\n[5/6] 采集云文档与任务...")
    doc_actions = ["edited", "commented", "created", "opened", "deleted"]
    for action in doc_actions:
        data = fetch_docs(action, week_start, week_end)
        path = output_dir / f"raw_docs_{action}.json"
        save_json(data, str(path))
        result_count = 0
        if isinstance(data, dict) and "data" in data and isinstance(data["data"], dict):
            result_count = len(data["data"].get("results", []))
        print(f"    -> 保存 {path.name} ({result_count} 条记录)")

    # 采集文档内容（基于 edited 文档）
    docs_edited_path = output_dir / "raw_docs_edited.json"
    if docs_edited_path.exists():
        doc_content_data = fetch_doc_contents(docs_edited_path, output_dir, max_docs=args.max_doc_contents)
        save_json(doc_content_data, str(output_dir / "raw_doc_contents.json"))
        total = doc_content_data.get("meta", {}).get("total", 0) if isinstance(doc_content_data, dict) else 0
        skipped = doc_content_data.get("meta", {}).get("skipped", 0) if isinstance(doc_content_data, dict) else 0
        print(f"    -> 保存 raw_doc_contents.json ({total} 个文档内容, 跳过 {skipped} 个)")

    # 采集任务
    task_data = fetch_tasks(week_start, week_end)
    save_json(task_data, str(output_dir / "raw_tasks.json"))
    task_count = len(task_data.get("tasks", [])) if isinstance(task_data, dict) else 0
    print(f"    -> 保存 raw_tasks.json ({task_count} 条任务)")

    # 采集日历
    print("\n[6/6] 采集日历与会议...")
    calendar_data = fetch_calendar(week_start, week_end)
    save_json(calendar_data, str(output_dir / "raw_calendar.json"))
    event_count = len(calendar_data.get("data", [])) if isinstance(calendar_data, dict) else 0
    print(f"    -> 保存 raw_calendar.json ({event_count} 条日程)")

    # 采集会议记录
    vc_data = fetch_vc(week_start, week_end)
    save_json(vc_data, str(output_dir / "raw_vc.json"))
    vc_count = 0
    if isinstance(vc_data, dict) and isinstance(vc_data.get("data"), dict):
        vc_count = len(vc_data["data"].get("results", []))
    print(f"    -> 保存 raw_vc.json ({vc_count} 条会议记录)")

    # 采集妙记
    minutes_data = fetch_minutes(week_start, week_end)
    save_json(minutes_data, str(output_dir / "raw_minutes.json"))
    minutes_count = 0
    if isinstance(minutes_data, dict) and isinstance(minutes_data.get("data"), dict):
        minutes_count = len(minutes_data["data"].get("items", []))
    print(f"    -> 保存 raw_minutes.json ({minutes_count} 条妙记)")

    # 保存元数据
    meta = {
        "week_start": week_start,
        "week_end": week_end,
        "generated_at": datetime.now().isoformat(),
        "current_user": {
            "open_id": current_user_open_id,
            "name": current_user_name,
        },
        "contacts": list(contacts.keys()),
        "groups": list(groups.keys()),
    }
    save_json(meta, str(output_dir / "_meta.json"))

    print(f"\n{'=' * 60}")
    print(f"采集完成! 原始数据保存在: {output_dir.absolute()}")
    print(f"{'=' * 60}")


if __name__ == "__main__":
    main()
