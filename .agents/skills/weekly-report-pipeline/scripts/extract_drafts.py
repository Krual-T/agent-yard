#!/usr/bin/env python3
"""
飞书周报草稿提取脚本
从原始 JSON 中提取时间、地点、人物、事件，生成按地点组织的 Markdown 草稿。

用法:
    python extract_drafts.py --raw-dir ./raw --output-dir ./drafts

参数:
    --raw-dir       原始数据目录, 默认 ./raw
    --output-dir    草稿输出目录, 默认 ./drafts
"""

import argparse
import html
import json
import os
import re
import sys
from datetime import datetime
from pathlib import Path

# Fix Windows console encoding
if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")
if hasattr(sys.stderr, "reconfigure"):
    sys.stderr.reconfigure(encoding="utf-8")


def strip_html_tags(text: str) -> str:
    """去除 HTML 标签并解码实体"""
    if not text:
        return ""
    # 去除 HTML 标签
    text = re.sub(r"<[^>]+>", "", text)
    # 解码 HTML 实体
    text = html.unescape(text)
    return text.strip()


def format_time(ts: str) -> str:
    """格式化时间字符串"""
    # 输入可能是 "2026-05-11 01:04" 或 ISO 格式
    try:
        dt = datetime.fromisoformat(ts.replace("Z", "+00:00"))
        return dt.strftime("%m-%d %H:%M")
    except Exception:
        return ts


def extract_message_content(msg: dict, draft_file: Path = None) -> str:
    """提取消息的可读内容，图片转为 Markdown 格式"""
    msg_type = msg.get("msg_type", "")
    content = msg.get("content", "")
    local_images = msg.get("local_images", [])

    def resolve_image_path(img_path: str) -> str:
        """将绝对路径转为相对于 draft 文件的路径，统一使用正斜杠"""
        if not draft_file or not img_path:
            return img_path
        try:
            rel = os.path.relpath(img_path, draft_file.parent)
            return rel.replace("\\", "/")
        except ValueError:
            return img_path

    if msg_type == "text":
        return strip_html_tags(content)
    elif msg_type == "post":
        # 替换 [Image: key] 为 Markdown 图片格式
        result = content
        for img in local_images:
            key = img["key"]
            path = resolve_image_path(img["path"])
            result = result.replace(f"[Image: {key}]", f"![图片]({path})")
        # 去除未下载成功的残留标记
        result = re.sub(r"\[Image:\s*[^\]]+\]\n?", "", result)
        return result.strip()
    elif msg_type == "image":
        if local_images:
            path = resolve_image_path(local_images[0]["path"])
            return f"![图片]({path})"
        return f"[图片] {content}"
    elif msg_type == "file":
        return f"[文件] {content}"
    elif msg_type == "audio":
        return "[语音]"
    elif msg_type == "video":
        return f"[视频] {content}"
    elif msg_type == "sticker":
        return "[表情]"
    elif msg_type == "interactive":
        return f"[卡片消息] {content[:100]}"
    elif msg_type == "system":
        return f"[系统] {strip_html_tags(content)}"
    elif msg_type == "share_chat":
        return f"[分享群聊] {content}"
    elif msg_type == "share_user":
        return f"[分享名片] {content}"
    else:
        return f"[{msg_type}] {strip_html_tags(str(content))[:200]}"


def parse_messages_json(path: str) -> list[dict]:
    """解析消息 JSON 文件"""
    try:
        with open(path, "r", encoding="utf-8") as f:
            data = json.load(f)
    except Exception as e:
        print(f"  [警告] 无法解析 {path}: {e}")
        return []

    if isinstance(data, dict) and "messages" in data:
        return data["messages"]
    return []


def parse_docs_json(path: str) -> list[dict]:
    """解析文档 JSON 文件"""
    try:
        with open(path, "r", encoding="utf-8") as f:
            data = json.load(f)
    except Exception as e:
        print(f"  [警告] 无法解析 {path}: {e}")
        return []

    if isinstance(data, dict) and "data" in data and isinstance(data["data"], dict):
        return data["data"].get("results", [])
    return []


def group_messages_by_date(messages: list[dict]) -> dict[str, list[dict]]:
    """按日期分组消息"""
    groups = {}
    for msg in messages:
        ts = msg.get("create_time", "")
        if isinstance(ts, str) and len(ts) >= 10:
            date = ts[:10]
        else:
            date = "未知日期"
        groups.setdefault(date, []).append(msg)
    return groups


def generate_group_draft(name: str, messages: list[dict], draft_file: Path = None) -> str:
    """生成群聊草稿 Markdown"""
    lines = [
        f"# 群聊: {name}",
        "",
        f"> 来源: 飞书群聊",
        f"> 消息总数: {len(messages)} 条",
        "",
        "---",
        "",
    ]

    by_date = group_messages_by_date(messages)
    for date in sorted(by_date.keys()):
        dt = datetime.strptime(date, "%Y-%m-%d")
        weekday = ["周一", "周二", "周三", "周四", "周五", "周六", "周日"][dt.weekday()]
        lines.append(f"## {date}（{weekday}）")
        lines.append("")

        for msg in by_date[date]:
            time_str = msg.get("create_time", "")[11:16] if len(msg.get("create_time", "")) >= 16 else ""
            sender = msg.get("sender", {})
            sender_name = sender.get("name", sender.get("id", "未知")) if isinstance(sender, dict) else "未知"
            content = extract_message_content(msg, draft_file)

            # 处理 @提及
            mentions = msg.get("mentions", [])
            if mentions:
                at_str = " ".join([f"@{m.get('name', m.get('id', ''))}" for m in mentions])
                content = f"{at_str} {content}"

            # 多行内容需要缩进以保持列表格式
            content_lines = content.split("\n")
            if len(content_lines) > 1:
                lines.append(f"- **{time_str}** {sender_name}:")
                for cl in content_lines:
                    if cl.strip():
                        lines.append(f"  {cl}")
            else:
                lines.append(f"- **{time_str}** {sender_name}: {content}")

        lines.append("")

    return "\n".join(lines)


def generate_p2p_draft(name: str, messages: list[dict], draft_file: Path = None) -> str:
    """生成私聊草稿 Markdown"""
    lines = [
        f"# 私聊: {name}",
        "",
        f"> 来源: 飞书私聊（P2P）",
        f"> 消息总数: {len(messages)} 条",
        "",
        "---",
        "",
    ]

    by_date = group_messages_by_date(messages)
    for date in sorted(by_date.keys()):
        dt = datetime.strptime(date, "%Y-%m-%d")
        weekday = ["周一", "周二", "周三", "周四", "周五", "周六", "周日"][dt.weekday()]
        lines.append(f"## {date}（{weekday}）")
        lines.append("")

        for msg in by_date[date]:
            time_str = msg.get("create_time", "")[11:16] if len(msg.get("create_time", "")) >= 16 else ""
            sender = msg.get("sender", {})
            sender_name = sender.get("name", sender.get("id", "未知")) if isinstance(sender, dict) else "未知"
            content = extract_message_content(msg, draft_file)

            # 多行内容需要缩进以保持列表格式
            content_lines = content.split("\n")
            if len(content_lines) > 1:
                lines.append(f"- **{time_str}** {sender_name}:")
                for cl in content_lines:
                    if cl.strip():
                        lines.append(f"  {cl}")
            else:
                lines.append(f"- **{time_str}** {sender_name}: {content}")

        lines.append("")

    return "\n".join(lines)


def generate_doc_draft(doc_info: dict, actions: dict) -> str:
    """生成单个云文档草稿 Markdown"""
    meta = doc_info.get("result_meta", {})
    title = strip_html_tags(doc_info.get("title_highlighted", "")) or "未命名文档"
    doc_type = meta.get("doc_types", "未知类型")
    url = meta.get("url", "")
    owner = meta.get("owner_name", "未知")
    token = meta.get("token", "")

    lines = [
        f"# 云文档: {title}",
        "",
        f"> 类型: {doc_type}",
        f"> 所有者: {owner}",
        f"> Token: {token}",
        f"> URL: {url}",
        "",
        "---",
        "",
        "## 操作记录",
        "",
    ]

    for action_name, action_data in sorted(actions.items()):
        meta_a = action_data.get("result_meta", {})
        time_key = {
            "edited": "update_time_iso",
            "commented": "update_time_iso",
            "created": "create_time_iso",
            "opened": "last_open_time_iso",
            "deleted": "update_time_iso",
        }.get(action_name, "update_time_iso")

        time_str = meta_a.get(time_key, "未知时间")
        if time_str and len(time_str) >= 16:
            time_str = time_str[:16].replace("T", " ")

        actor = meta_a.get("edit_user_name", meta_a.get("owner_name", "未知"))

        action_label = {
            "edited": "编辑",
            "commented": "评论",
            "created": "创建",
            "opened": "打开",
            "deleted": "删除",
        }.get(action_name, action_name)

        lines.append(f"- **{time_str}** {actor} {action_label}了本文档")

    lines.append("")
    return "\n".join(lines)


def process_messages(raw_dir: Path, output_dir: Path):
    """处理群聊和私聊消息"""
    print("\n[1/2] 处理消息记录...")

    # 处理群聊
    for json_file in sorted(raw_dir.glob("raw_group_*.json")):
        name = json_file.stem.replace("raw_group_", "")
        print(f"  处理群聊: {name}")
        messages = parse_messages_json(str(json_file))
        if not messages:
            print(f"    -> 无消息，跳过")
            continue
        out_path = output_dir / f"group_{name}.md"
        md = generate_group_draft(name, messages, out_path)
        with open(out_path, "w", encoding="utf-8") as f:
            f.write(md)
        print(f"    -> 保存 {out_path.name} ({len(messages)} 条)")

    # 处理私聊
    for json_file in sorted(raw_dir.glob("raw_p2p_*.json")):
        name = json_file.stem.replace("raw_p2p_", "")
        print(f"  处理私聊: {name}")
        messages = parse_messages_json(str(json_file))
        if not messages:
            print(f"    -> 无消息，跳过")
            continue
        out_path = output_dir / f"p2p_{name}.md"
        md = generate_p2p_draft(name, messages, out_path)
        with open(out_path, "w", encoding="utf-8") as f:
            f.write(md)
        print(f"    -> 保存 {out_path.name} ({len(messages)} 条)")


def process_docs(raw_dir: Path, output_dir: Path):
    """处理云文档记录"""
    print("\n[2/2] 处理云文档记录...")

    # 收集所有文档的操作记录
    doc_actions = {}  # token -> {title, type, url, owner, actions: {action_name: data}}

    action_files = {
        "edited": raw_dir / "raw_docs_edited.json",
        "commented": raw_dir / "raw_docs_commented.json",
        "created": raw_dir / "raw_docs_created.json",
        "opened": raw_dir / "raw_docs_opened.json",
        "deleted": raw_dir / "raw_docs_deleted.json",
    }

    for action_name, json_file in action_files.items():
        if not json_file.exists():
            continue
        results = parse_docs_json(str(json_file))
        for result in results:
            meta = result.get("result_meta", {})
            token = meta.get("token", "")
            if not token:
                continue

            if token not in doc_actions:
                doc_actions[token] = {
                    "title": strip_html_tags(result.get("title_highlighted", "")) or "未命名",
                    "doc_type": meta.get("doc_types", ""),
                    "url": meta.get("url", ""),
                    "owner": meta.get("owner_name", ""),
                    "actions": {},
                }
            doc_actions[token]["actions"][action_name] = result

    # 为每个文档生成草稿
    for token, info in doc_actions.items():
        safe_title = re.sub(r'[^\w一-鿿-]', '_', info["title"])[:50]
        md = generate_doc_draft({"result_meta": info, "title_highlighted": info["title"]}, info["actions"])
        out_path = output_dir / f"doc_{safe_title}.md"
        with open(out_path, "w", encoding="utf-8") as f:
            f.write(md)
        print(f"    -> 保存 {out_path.name} ({len(info['actions'])} 种操作)")

    print(f"  共处理 {len(doc_actions)} 个云文档")


def main():
    parser = argparse.ArgumentParser(description="飞书周报草稿提取")
    parser.add_argument("--raw-dir", default="./raw", help="原始数据目录")
    parser.add_argument("--output-dir", default="./drafts", help="草稿输出目录")
    args = parser.parse_args()

    raw_dir = Path(args.raw_dir)
    output_dir = Path(args.output_dir)

    if not raw_dir.exists():
        print(f"[错误] 原始数据目录不存在: {raw_dir}")
        sys.exit(1)

    output_dir.mkdir(parents=True, exist_ok=True)

    print(f"=" * 60)
    print(f"飞书周报草稿提取")
    print(f"原始目录: {raw_dir.absolute()}")
    print(f"输出目录: {output_dir.absolute()}")
    print(f"=" * 60)

    process_messages(raw_dir, output_dir)
    process_docs(raw_dir, output_dir)

    # 统计
    draft_files = list(output_dir.glob("*.md"))
    print(f"\n{'=' * 60}")
    print(f"提取完成! 共生成 {len(draft_files)} 个草稿文件:")
    for f in sorted(draft_files):
        print(f"  - {f.name}")
    print(f"{'=' * 60}")


if __name__ == "__main__":
    main()
