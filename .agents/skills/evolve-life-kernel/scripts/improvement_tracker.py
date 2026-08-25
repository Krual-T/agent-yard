#!/usr/bin/env python3
"""Validate and render human-led LifeKernel improvement items."""

from __future__ import annotations

import argparse
import html
import json
import re
from pathlib import Path
from typing import Any


PROJECT_ROOT = Path(__file__).resolve().parents[4]
DEFAULT_STATE_ROOT = PROJECT_ROOT / ".lifekernel/improvements"
ITEM_ID_RE = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
ALLOWED_STATUSES = {
    "observing",
    "review_due",
    "retained",
    "revised",
    "reverted",
    "abandoned",
}


def read_json(path: Path) -> dict[str, Any]:
    try:
        value = json.loads(path.read_text(encoding="utf-8"))
    except OSError as exc:
        raise ValueError(f"无法读取 {path}: {exc}") from exc
    except json.JSONDecodeError as exc:
        raise ValueError(f"JSON 无效 {path}: {exc}") from exc
    if not isinstance(value, dict):
        raise ValueError(f"{path} 顶层必须是 object")
    return value


def required_mapping(
    value: dict[str, Any], key: str, errors: list[str], prefix: str
) -> dict[str, Any]:
    candidate = value.get(key)
    if not isinstance(candidate, dict):
        errors.append(f"{prefix}.{key} 必须是 object")
        return {}
    return candidate


def required_text(
    value: dict[str, Any], key: str, errors: list[str], prefix: str
) -> str:
    candidate = value.get(key)
    if not isinstance(candidate, str) or not candidate.strip():
        errors.append(f"{prefix}.{key} 必须是非空字符串")
        return ""
    return candidate.strip()


def safe_relative_path(value: object) -> bool:
    if not isinstance(value, str) or not value:
        return False
    path = Path(value)
    return not path.is_absolute() and ".." not in path.parts


def validate_snapshot(
    path: Path,
    item_id: str,
    window_id: str,
    metric_keys: set[str],
    prefix: str,
) -> list[str]:
    try:
        snapshot = read_json(path)
    except ValueError as exc:
        return [str(exc)]

    errors: list[str] = []
    if snapshot.get("schema_version") != 1:
        errors.append(f"{prefix}.schema_version 必须是 1")
    if snapshot.get("item_id") != item_id:
        errors.append(f"{prefix}.item_id 必须是 {item_id}")
    if snapshot.get("window_id") != window_id:
        errors.append(f"{prefix}.window_id 必须是 {window_id}")
    required_text(snapshot, "generated_at", errors, prefix)

    volume = required_mapping(snapshot, "volume", errors, prefix)
    for key in ("messages", "characters"):
        value = volume.get(key)
        if isinstance(value, bool) or not isinstance(value, int) or value < 0:
            errors.append(f"{prefix}.volume.{key} 必须是非负整数")

    metrics = required_mapping(snapshot, "metrics", errors, prefix)
    for key in metric_keys:
        value = metrics.get(key)
        if isinstance(value, bool) or not isinstance(value, (int, float)):
            errors.append(f"{prefix}.metrics.{key} 必须是数值")
    return errors


def validate_item(path: Path, state_root: Path) -> tuple[dict[str, Any], list[str]]:
    try:
        item = read_json(path)
    except ValueError as exc:
        return {}, [str(exc)]

    errors: list[str] = []
    prefix = path.name
    if item.get("schema_version") != 1:
        errors.append(f"{prefix}.schema_version 必须是 1")
    item_id = required_text(item, "id", errors, prefix)
    if item_id and not ITEM_ID_RE.fullmatch(item_id):
        errors.append(f"{prefix}.id 必须是 kebab-case")
    if item_id and path.stem != item_id:
        errors.append(f"{prefix}.id 必须与文件名一致")
    required_text(item, "title", errors, prefix)
    status = item.get("status")
    if status not in ALLOWED_STATUSES:
        errors.append(f"{prefix}.status 不受支持: {status!r}")

    trigger = required_mapping(item, "trigger", errors, prefix)
    for key in ("date", "source", "summary"):
        required_text(trigger, key, errors, f"{prefix}.trigger")
    refs = trigger.get("evidence_refs")
    if not isinstance(refs, list) or not refs or not all(
        isinstance(ref, str) and ref.strip() for ref in refs
    ):
        errors.append(f"{prefix}.trigger.evidence_refs 必须是非空字符串数组")

    change = required_mapping(item, "change", errors, prefix)
    for key in ("owner", "summary", "rollback"):
        required_text(change, key, errors, f"{prefix}.change")

    measurement = required_mapping(item, "measurement", errors, prefix)
    required_text(measurement, "scope", errors, f"{prefix}.measurement")
    threshold = measurement.get("meaningful_change_pct")
    if not isinstance(threshold, (int, float)) or not 0 < threshold < 100:
        errors.append(
            f"{prefix}.measurement.meaningful_change_pct 必须在 0 和 100 之间"
        )

    minimum_volume = required_mapping(
        measurement, "minimum_volume", errors, f"{prefix}.measurement"
    )
    for key in ("three_day_characters", "seven_day_characters"):
        value = minimum_volume.get(key)
        if not isinstance(value, int) or value <= 0:
            errors.append(
                f"{prefix}.measurement.minimum_volume.{key} 必须是正整数"
            )

    metrics = measurement.get("metrics")
    metric_keys: set[str] = set()
    if not isinstance(metrics, list) or not metrics:
        errors.append(f"{prefix}.measurement.metrics 必须是非空数组")
        metrics = []
    for index, metric in enumerate(metrics):
        metric_prefix = f"{prefix}.measurement.metrics[{index}]"
        if not isinstance(metric, dict):
            errors.append(f"{metric_prefix} 必须是 object")
            continue
        metric_key = required_text(metric, "key", errors, metric_prefix)
        for key in ("label", "unit", "direction", "role"):
            required_text(metric, key, errors, metric_prefix)
        if metric_key in metric_keys:
            errors.append(f"{metric_prefix}.key 重复: {metric_key}")
        metric_keys.add(metric_key)

    windows = measurement.get("windows")
    window_ids: set[str] = set()
    if not isinstance(windows, list) or not windows:
        errors.append(f"{prefix}.measurement.windows 必须是非空数组")
        windows = []
    for index, window in enumerate(windows):
        window_prefix = f"{prefix}.measurement.windows[{index}]"
        if not isinstance(window, dict):
            errors.append(f"{window_prefix} 必须是 object")
            continue
        window_id = required_text(window, "id", errors, window_prefix)
        for key in ("role", "start", "end"):
            required_text(window, key, errors, window_prefix)
        if window_id in window_ids:
            errors.append(f"{window_prefix}.id 重复: {window_id}")
        window_ids.add(window_id)
        snapshot = window.get("snapshot")
        if snapshot is not None and not safe_relative_path(snapshot):
            errors.append(f"{window_prefix}.snapshot 必须是安全的相对路径")
        minimum_characters = window.get("minimum_characters")
        if (
            isinstance(minimum_characters, bool)
            or not isinstance(minimum_characters, int)
            or minimum_characters <= 0
        ):
            errors.append(f"{window_prefix}.minimum_characters 必须是正整数")

    for index, window in enumerate(windows):
        if not isinstance(window, dict):
            continue
        compare_to = window.get("compare_to")
        if compare_to is not None and compare_to not in window_ids:
            errors.append(
                f"{prefix}.measurement.windows[{index}].compare_to 不存在: {compare_to}"
            )

    if item_id:
        for window in windows:
            if not isinstance(window, dict):
                continue
            window_id = window.get("id")
            snapshot = window.get("snapshot")
            if not isinstance(window_id, str) or not safe_relative_path(snapshot):
                continue
            snapshot_path = state_root / str(snapshot)
            if snapshot_path.exists():
                errors.extend(
                    validate_snapshot(
                        snapshot_path,
                        item_id,
                        window_id,
                        metric_keys,
                        f"{prefix}.{window_id}",
                    )
                )

    decision = required_mapping(item, "decision", errors, prefix)
    for key in ("user_perception", "metric_result", "action", "decided_at"):
        if key not in decision:
            errors.append(f"{prefix}.decision 缺少 {key}")

    return item, errors


def load_items(state_root: Path) -> tuple[list[dict[str, Any]], list[str]]:
    items_dir = state_root / "items"
    if not items_dir.exists():
        return [], [f"改进项目录不存在: {items_dir}"]
    items: list[dict[str, Any]] = []
    errors: list[str] = []
    for path in sorted(items_dir.glob("*.json")):
        item, item_errors = validate_item(path, state_root)
        errors.extend(item_errors)
        if not item_errors:
            item["_path"] = str(path)
            items.append(item)
    if not list(items_dir.glob("*.json")):
        errors.append(f"改进项目录为空: {items_dir}")
    return items, errors


def load_snapshot(state_root: Path, relative: object) -> dict[str, Any] | None:
    if not safe_relative_path(relative):
        return None
    path = state_root / str(relative)
    if not path.exists():
        return None
    try:
        snapshot = read_json(path)
    except ValueError:
        return None
    return snapshot


def metric_value(snapshot: dict[str, Any] | None, key: str) -> float | None:
    if not snapshot:
        return None
    metrics = snapshot.get("metrics")
    if not isinstance(metrics, dict):
        return None
    value = metrics.get(key)
    return float(value) if isinstance(value, (int, float)) else None


def snapshot_complete(
    snapshot: dict[str, Any] | None, window: dict[str, Any]
) -> bool:
    if not snapshot:
        return False
    volume = snapshot.get("volume")
    minimum = window.get("minimum_characters")
    if not isinstance(volume, dict) or not isinstance(minimum, int):
        return False
    characters = volume.get("characters")
    return (
        isinstance(characters, int)
        and not isinstance(characters, bool)
        and characters >= minimum
    )


def displayed_metric(
    snapshot: dict[str, Any] | None, window: dict[str, Any], key: str
) -> tuple[str, float | None]:
    if snapshot is None:
        return "待生成", None
    if not snapshot_complete(snapshot, window):
        return "样本不足", None
    value = metric_value(snapshot, key)
    return fmt(value), value


def fmt(value: float | None) -> str:
    if value is None:
        return "待生成"
    return f"{value:.3f}".rstrip("0").rstrip(".")


def delta(baseline: float | None, observed: float | None) -> str:
    if baseline in (None, 0) or observed is None:
        return "—"
    change = (observed - baseline) * 100 / baseline
    return f"{change:+.1f}%"


def window_map(item: dict[str, Any]) -> dict[str, dict[str, Any]]:
    measurement = item["measurement"]
    return {window["id"]: window for window in measurement["windows"]}


def item_section(item: dict[str, Any], state_root: Path) -> str:
    measurement = item["measurement"]
    windows = window_map(item)
    snapshots = {
        window_id: load_snapshot(state_root, window.get("snapshot"))
        for window_id, window in windows.items()
    }
    baseline_windows = [
        window for window in windows.values() if window.get("role") == "baseline"
    ]
    observations = [
        window for window in windows.values() if window.get("role") == "observation"
    ]

    rows: list[str] = []
    for metric in measurement["metrics"]:
        key = metric["key"]
        values: list[str] = []
        for baseline in baseline_windows:
            rendered_value, _ = displayed_metric(
                snapshots.get(baseline["id"]), baseline, key
            )
            values.append(
                "<div class='comparison'>"
                f"<span>{html.escape(str(baseline.get('label') or baseline['id']))}</span>"
                f"<b>{rendered_value}</b><small>基线</small></div>"
            )
        for observation in observations:
            baseline_id = observation.get("compare_to")
            baseline = windows.get(str(baseline_id))
            baseline_snapshot = snapshots.get(str(baseline_id))
            baseline_value = (
                metric_value(baseline_snapshot, key)
                if isinstance(baseline, dict)
                and snapshot_complete(baseline_snapshot, baseline)
                else None
            )
            rendered_value, observed_value = displayed_metric(
                snapshots.get(observation["id"]), observation, key
            )
            label = observation.get("label") or observation["id"]
            baseline_label = (
                baseline.get("label") if isinstance(baseline, dict) else baseline_id
            )
            values.append(
                "<div class='comparison'>"
                f"<span>{html.escape(str(label))}</span>"
                f"<b>{rendered_value}</b>"
                f"<small>对 {html.escape(str(baseline_label))} {delta(baseline_value, observed_value)}</small>"
                "</div>"
            )
        relationship = metric.get("relationship")
        metric_note = f"{metric['role']} · {metric['unit']}"
        if isinstance(relationship, str) and relationship.strip():
            metric_note += f" · {relationship.strip()}"
        rows.append(
            "<div class='metric-row'>"
            f"<div><strong>{html.escape(metric['label'])}</strong>"
            f"<small>{html.escape(metric_note)}</small></div>"
            f"<div class='comparisons'>{''.join(values)}</div>"
            "</div>"
        )

    timeline = []
    for window in measurement["windows"]:
        snapshot = snapshots.get(window["id"])
        complete = snapshot_complete(snapshot, window)
        state_note = ""
        if snapshot is not None and not complete:
            state_note = " · 样本不足，延长窗口"
        timeline.append(
            f"<li class='{'done' if complete else 'pending'}'>"
            f"<strong>{html.escape(str(window.get('label') or window['id']))}</strong>"
            f"<span>{html.escape(window['start'])}～{html.escape(window['end'] + state_note)}</span>"
            "</li>"
        )

    change = item["change"]
    trigger = item["trigger"]
    decision = item["decision"]
    perception = decision.get("user_perception") or "待复核"
    action = decision.get("action") or "观察中"
    return f"""
    <article class="item">
      <header>
        <div><code>{html.escape(item['id'])}</code><h2>{html.escape(item['title'])}</h2></div>
        <span class="status">{html.escape(item['status'])}</span>
      </header>
      <div class="flow">
        <div><small>用户感知</small><strong>{html.escape(trigger['summary'])}</strong></div>
        <i>→</i>
        <div><small>已发布变化</small><strong>{html.escape(change['summary'])}</strong></div>
      </div>
      <ol class="timeline">{''.join(timeline)}</ol>
      <section class="metrics">{''.join(rows)}</section>
      <footer>
        <span>当前感知：<strong>{html.escape(str(perception))}</strong></span>
        <span>当前决定：<strong>{html.escape(str(action))}</strong></span>
      </footer>
    </article>
    """


def render_dashboard(items: list[dict[str, Any]], state_root: Path) -> str:
    body = "".join(item_section(item, state_root) for item in items)
    return f"""<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>LifeKernel 改进观察</title>
<style>
:root{{color-scheme:light dark;--bg:#f5f7f5;--surface:#fff;--ink:#17201d;--muted:#66716b;--line:#d5ddd8;--accent:#16755a;--soft:#edf4f0;font-family:Inter,"Noto Sans SC",system-ui,sans-serif}}
@media(prefers-color-scheme:dark){{:root{{--bg:#101512;--surface:#18201c;--ink:#edf7f2;--muted:#9eaaa4;--line:#3b4842;--accent:#67d4aa;--soft:#222d27}}}}
*{{box-sizing:border-box}}body{{margin:0;background:var(--bg);color:var(--ink)}}main{{max-width:1120px;margin:auto;padding:32px 20px 60px}}h1{{font-size:25px;margin:0 0 22px}}.item{{background:var(--surface);border:1px solid var(--line);padding:18px;margin:0 0 18px}}header{{display:flex;justify-content:space-between;gap:14px;align-items:flex-start}}header code{{color:var(--muted);font-size:11px}}h2{{font-size:19px;margin:4px 0 0}}.status{{border:1px solid var(--accent);color:var(--accent);padding:4px 8px;font-size:11px}}.flow{{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:12px;margin:18px 0}}.flow div{{background:var(--soft);padding:11px 12px}}small{{display:block;color:var(--muted);font-size:11px}}.flow strong{{display:block;font-size:13px;margin-top:4px}}.flow i{{font-style:normal;color:var(--accent)}}.timeline{{display:grid;grid-template-columns:repeat(auto-fit,minmax(125px,1fr));padding:0;margin:20px 0;list-style:none}}.timeline li{{border-top:2px solid var(--line);padding:10px 7px 0;font-size:11px}}.timeline li.done{{border-top-color:var(--accent)}}.timeline strong,.timeline span{{display:block}}.timeline span{{color:var(--muted);margin-top:3px}}.metric-row{{display:grid;grid-template-columns:minmax(180px,.7fr) minmax(0,1.3fr);gap:15px;padding:12px 0;border-top:1px solid var(--line)}}.metric-row>div>strong{{font-size:13px}}.comparisons{{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:8px}}.comparison{{background:var(--soft);padding:8px 10px}}.comparison span,.comparison b,.comparison small{{display:block}}.comparison span{{font-size:11px;color:var(--muted)}}.comparison b{{font-size:17px;margin:2px 0}}footer{{display:flex;gap:22px;flex-wrap:wrap;border-top:1px solid var(--line);padding-top:13px;font-size:12px}}@media(max-width:620px){{.flow,.metric-row{{grid-template-columns:1fr}}.flow i{{transform:rotate(90deg);text-align:center}}}}
</style></head><body><main><h1>LifeKernel 改进观察</h1>{body}</main></body></html>
"""


def command_validate(args: argparse.Namespace) -> int:
    _, errors = load_items(args.state_root)
    if errors:
        for error in errors:
            print(f"ERROR: {error}")
        return 1
    print("Improvement items are valid.")
    return 0


def command_render(args: argparse.Namespace) -> int:
    items, errors = load_items(args.state_root)
    if errors:
        for error in errors:
            print(f"ERROR: {error}")
        return 1
    output = args.output or args.state_root / "dashboard.html"
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(render_dashboard(items, args.state_root), encoding="utf-8")
    print(output)
    return 0


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description="Validate and render LifeKernel improvement items")
    parser.add_argument(
        "--state-root", type=Path, default=DEFAULT_STATE_ROOT, help="改进项运行态目录"
    )
    subparsers = parser.add_subparsers(dest="command", required=True)
    validate = subparsers.add_parser("validate", help="校验全部 item")
    validate.set_defaults(func=command_validate)
    render = subparsers.add_parser("render", help="生成 dashboard.html")
    render.add_argument("--output", type=Path, help="自定义输出路径")
    render.set_defaults(func=command_render)
    return parser


def main() -> int:
    args = build_parser().parse_args()
    args.state_root = args.state_root.expanduser().resolve()
    return args.func(args)


if __name__ == "__main__":
    raise SystemExit(main())
