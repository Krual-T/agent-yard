#!/usr/bin/env python3
"""Analyze contrastive/defensive writing patterns in Codex conversation history.

The script reads local rollout JSONL files, keeps only user-owned main threads
for one project, aggregates assistant output, and writes privacy-local JSON and
HTML reports. It never copies full assistant messages into the report.
"""

from __future__ import annotations

import argparse
import json
import re
from collections import Counter, defaultdict
from dataclasses import dataclass
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from typing import Iterable
from zoneinfo import ZoneInfo


ALLOWED_SOURCES = {"vscode", "cli", "exec"}
POSITIVE_RE = re.compile(r"不是[^。！？\n]{0,160}而是")
REVERSE_RE = re.compile(r"而不是")
ER_SHI_RE = re.compile(r"而是")
EXTENDED_POSITIVE_RE = re.compile(
    r"(?:不是|不在于|不追求|并非)[^。！？\n]{0,160}(?:而是|而把|而将|而在于)"
)
FENCED_CODE_RE = re.compile(r"(^|\n)\s*(`{3,}|~{3,})[^\n]*\n.*?\n\s*\2\s*(?=\n|$)", re.S)
INLINE_CODE_RE = re.compile(r"(?<!`)`[^`\n]+`(?!`)")
QUOTE_LINE_RE = re.compile(r"(?m)^\s{0,3}>.*(?:\n|$)")


@dataclass(frozen=True)
class MessageRecord:
    thread_id: str
    message_id: str
    day: date
    phase: str
    text: str


@dataclass(frozen=True)
class ChangeMarker:
    day: date
    label: str


def parse_day(value: str) -> date:
    try:
        return date.fromisoformat(value)
    except ValueError as exc:
        raise argparse.ArgumentTypeError(f"日期必须是 YYYY-MM-DD：{value}") from exc


def parse_change_marker(value: str) -> ChangeMarker:
    raw_day, separator, label = value.partition("=")
    marker_day = parse_day(raw_day)
    return ChangeMarker(marker_day, label.strip() if separator else raw_day)


def parse_timestamp(value: str, tz: ZoneInfo) -> datetime:
    normalized = value[:-1] + "+00:00" if value.endswith("Z") else value
    parsed = datetime.fromisoformat(normalized)
    if parsed.tzinfo is None:
        parsed = parsed.replace(tzinfo=timezone.utc)
    return parsed.astimezone(tz)


def source_name(value: object) -> str | None:
    return value if isinstance(value, str) else None


def is_user_main_thread(meta: dict[str, object]) -> bool:
    if source_name(meta.get("source")) not in ALLOWED_SOURCES:
        return False
    return meta.get("thread_source") in (None, "", "user")


def cwd_matches(value: object, project_root: Path) -> bool:
    if not isinstance(value, str) or not value:
        return False
    try:
        return Path(value).resolve() == project_root.resolve()
    except OSError:
        return False


def output_text(payload: dict[str, object]) -> str:
    parts: list[str] = []
    content = payload.get("content")
    if not isinstance(content, list):
        return ""
    for item in content:
        if isinstance(item, dict) and item.get("type") == "output_text":
            text = item.get("text")
            if isinstance(text, str):
                parts.append(text)
    return "\n".join(parts)


def input_text(payload: dict[str, object]) -> str:
    parts: list[str] = []
    content = payload.get("content")
    if not isinstance(content, list):
        return ""
    for item in content:
        if isinstance(item, dict) and item.get("type") in {"input_text", "text"}:
            text = item.get("text")
            if isinstance(text, str):
                parts.append(text)
    return "\n".join(parts)


def iter_rollout_paths(codex_home: Path) -> Iterable[Path]:
    roots = [codex_home / "sessions", codex_home / "archived_sessions"]
    paths: set[Path] = set()
    for root in roots:
        if root.exists():
            paths.update(root.rglob("rollout-*.jsonl"))
    yield from sorted(paths)


def read_rollouts(
    codex_home: Path,
    project_root: Path,
    tz: ZoneInfo,
) -> tuple[list[MessageRecord], dict[str, str], set[str], dict[str, int]]:
    records: list[MessageRecord] = []
    titles: dict[str, str] = {}
    measurement_threads: set[str] = set()
    seen_messages: set[str] = set()
    diagnostics = Counter()

    for path in iter_rollout_paths(codex_home):
        diagnostics["files_seen"] += 1
        meta: dict[str, object] | None = None
        eligible = False
        thread_id = ""
        fallback_index = 0
        turn_in_scope = False
        try:
            with path.open("r", encoding="utf-8") as handle:
                for line_number, line in enumerate(handle, 1):
                    try:
                        item = json.loads(line)
                    except json.JSONDecodeError:
                        diagnostics["invalid_json_lines"] += 1
                        continue

                    if meta is None:
                        if item.get("type") != "session_meta":
                            continue
                        candidate = item.get("payload")
                        if not isinstance(candidate, dict):
                            break
                        meta = candidate
                        eligible = is_user_main_thread(meta)
                        if not eligible:
                            break
                        thread_id = str(meta.get("id") or meta.get("session_id") or path.stem)
                        turn_in_scope = cwd_matches(meta.get("cwd"), project_root)
                        diagnostics["eligible_files"] += 1
                        continue

                    if item.get("type") == "turn_context":
                        turn_payload = item.get("payload")
                        if isinstance(turn_payload, dict):
                            turn_in_scope = cwd_matches(turn_payload.get("cwd"), project_root)
                        continue
                    if item.get("type") != "response_item":
                        continue
                    payload = item.get("payload")
                    if not isinstance(payload, dict) or payload.get("type") != "message":
                        continue
                    if not turn_in_scope:
                        continue
                    role = payload.get("role")
                    if role == "user":
                        source_text = input_text(payload)
                        if not is_injected_user_context(source_text):
                            if is_measurement_discussion(source_text):
                                measurement_threads.add(thread_id)
                            if thread_id not in titles:
                                title = summarize_title(source_text)
                                if title:
                                    titles[thread_id] = title
                        continue
                    if role != "assistant":
                        continue
                    text = output_text(payload)
                    if not text:
                        continue
                    timestamp = item.get("timestamp")
                    if not isinstance(timestamp, str):
                        diagnostics["missing_timestamps"] += 1
                        continue
                    fallback_index += 1
                    message_id = str(
                        payload.get("id")
                        or f"{thread_id}:{timestamp}:{line_number}:{fallback_index}"
                    )
                    if message_id in seen_messages:
                        diagnostics["duplicate_messages"] += 1
                        continue
                    seen_messages.add(message_id)
                    phase = str(payload.get("phase") or "legacy_unknown")
                    records.append(
                        MessageRecord(
                            thread_id=thread_id,
                            message_id=message_id,
                            day=parse_timestamp(timestamp, tz).date(),
                            phase=phase,
                            text=text,
                        )
                    )
        except OSError:
            diagnostics["unreadable_files"] += 1

    diagnostics["assistant_messages"] = len(records)
    diagnostics["eligible_threads"] = len({record.thread_id for record in records})
    diagnostics["measurement_discussion_threads"] = len(measurement_threads)
    return records, titles, measurement_threads, dict(diagnostics)


def summarize_title(text: str, limit: int = 48) -> str:
    compact = re.sub(r"\s+", " ", text).strip()
    if len(compact) <= limit:
        return compact
    return compact[: limit - 1] + "…"


def is_injected_user_context(text: str) -> bool:
    stripped = text.lstrip()
    return stripped.startswith(
        (
            "# AGENTS.md instructions for ",
            "<environment_context>",
            "<app-context>",
            "Another language model started to solve this problem",
        )
    )


def is_measurement_discussion(text: str) -> bool:
    compact = re.sub(r"\s+", "", text)
    if any(term in compact for term in ("防御性写作", "不是而是", "不是……而是")):
        return True
    measurement_terms = ("统计", "次数", "出现", "写作", "表达", "句式", "提示词")
    return "不是" in compact and "而是" in compact and any(
        term in compact for term in measurement_terms
    )


def clean_prose(text: str) -> str:
    cleaned = FENCED_CODE_RE.sub("\n", text)
    cleaned = QUOTE_LINE_RE.sub("", cleaned)
    cleaned = INLINE_CODE_RE.sub("", cleaned)
    return cleaned


def visible_chars(text: str) -> int:
    return len(re.sub(r"\s+", "", text))


def count_patterns(text: str) -> dict[str, int]:
    positive = len(POSITIVE_RE.findall(text))
    reverse = len(REVERSE_RE.findall(text))
    return {
        "positive": positive,
        "reverse": reverse,
        "combined": positive + reverse,
        "er_shi": len(ER_SHI_RE.findall(text)),
        "extended_positive": len(EXTENDED_POSITIVE_RE.findall(text)),
    }


def empty_bucket() -> dict[str, object]:
    return {
        "messages": 0,
        "hit_messages": 0,
        "characters": 0,
        "positive": 0,
        "reverse": 0,
        "combined": 0,
        "er_shi": 0,
        "extended_positive": 0,
    }


def add_record(bucket: dict[str, object], record: MessageRecord) -> dict[str, int]:
    cleaned = clean_prose(record.text)
    counts = count_patterns(cleaned)
    bucket["messages"] = int(bucket["messages"]) + 1
    bucket["characters"] = int(bucket["characters"]) + visible_chars(cleaned)
    if counts["combined"]:
        bucket["hit_messages"] = int(bucket["hit_messages"]) + 1
    for key, value in counts.items():
        bucket[key] = int(bucket[key]) + value
    return counts


def finalize_bucket(bucket: dict[str, object]) -> dict[str, object]:
    characters = int(bucket["characters"])
    messages = int(bucket["messages"])
    for key in ("positive", "reverse", "combined", "er_shi", "extended_positive"):
        bucket[f"{key}_per_10k_chars"] = round(
            int(bucket[key]) * 10_000 / characters, 3
        ) if characters else 0.0
    bucket["hit_message_pct"] = round(
        int(bucket["hit_messages"]) * 100 / messages, 3
    ) if messages else 0.0
    return bucket


def daterange(start: date, end: date) -> Iterable[date]:
    current = start
    while current <= end:
        yield current
        current += timedelta(days=1)


def aggregate(
    records: list[MessageRecord],
    titles: dict[str, str],
    start: date | None,
    end: date | None,
    phase: str,
    markers: list[ChangeMarker],
) -> dict[str, object]:
    if not records:
        raise ValueError("没有找到符合项目与线程范围的 assistant 消息")
    available_start = min(record.day for record in records)
    available_end = max(record.day for record in records)
    selected_start = start or available_start
    selected_end = end or available_end
    if selected_start > selected_end:
        raise ValueError("开始日期不能晚于结束日期")

    selected_phase = "final_answer" if phase == "final" else phase
    selected = [
        record
        for record in records
        if selected_start <= record.day <= selected_end
        and (selected_phase == "all" or record.phase == selected_phase)
    ]
    if not selected:
        raise ValueError("所选日期、phase 和项目范围内没有 assistant 消息")

    total = empty_bucket()
    raw_total = empty_bucket()
    daily_buckets: dict[date, dict[str, object]] = {
        day: empty_bucket() for day in daterange(selected_start, selected_end)
    }
    phase_counts = Counter()
    thread_buckets: dict[str, dict[str, object]] = defaultdict(empty_bucket)

    for record in selected:
        add_record(total, record)
        raw_counts = count_patterns(record.text)
        raw_total["messages"] = int(raw_total["messages"]) + 1
        raw_total["characters"] = int(raw_total["characters"]) + visible_chars(record.text)
        if raw_counts["combined"]:
            raw_total["hit_messages"] = int(raw_total["hit_messages"]) + 1
        for key, value in raw_counts.items():
            raw_total[key] = int(raw_total[key]) + value
        add_record(daily_buckets[record.day], record)
        add_record(thread_buckets[record.thread_id], record)
        phase_counts[record.phase] += 1

    daily = []
    for day, bucket in daily_buckets.items():
        daily.append({"date": day.isoformat(), **finalize_bucket(bucket)})

    valid_markers = sorted(
        {marker.day: marker for marker in markers if selected_start <= marker.day <= selected_end}.values(),
        key=lambda marker: marker.day,
    )
    segments = build_segments(selected, selected_start, selected_end, valid_markers)

    top_threads = []
    for thread_id, bucket in sorted(
        thread_buckets.items(),
        key=lambda item: (int(item[1]["combined"]), int(item[1]["messages"])),
        reverse=True,
    )[:15]:
        top_threads.append(
            {
                "thread_id": thread_id,
                "title": titles.get(thread_id, thread_id),
                **finalize_bucket(bucket),
            }
        )

    cleaned_total = finalize_bucket(total)
    raw_final = finalize_bucket(raw_total)
    return {
        "range": {
            "start": selected_start.isoformat(),
            "end": selected_end.isoformat(),
            "available_start": available_start.isoformat(),
            "available_end": available_end.isoformat(),
            "timezone": "local",
            "phase": phase,
        },
        "summary": {
            **cleaned_total,
            "threads": len({record.thread_id for record in selected}),
            "threads_with_hits": len(
                {
                    thread_id
                    for thread_id, bucket in thread_buckets.items()
                    if int(bucket["combined"]) > 0
                }
            ),
        },
        "raw_summary": raw_final,
        "daily": daily,
        "segments": segments,
        "change_markers": [
            {"date": marker.day.isoformat(), "label": marker.label}
            for marker in valid_markers
        ],
        "phase_breakdown": dict(sorted(phase_counts.items())),
        "top_threads": top_threads,
    }


def build_segments(
    records: list[MessageRecord],
    start: date,
    end: date,
    markers: list[ChangeMarker],
) -> list[dict[str, object]]:
    starts = [start] + [marker.day for marker in markers if marker.day != start]
    marker_labels = {marker.day: marker.label for marker in markers}
    segments: list[dict[str, object]] = []
    for index, segment_start in enumerate(starts):
        segment_end = starts[index + 1] - timedelta(days=1) if index + 1 < len(starts) else end
        bucket = empty_bucket()
        segment_threads: set[str] = set()
        for record in records:
            if segment_start <= record.day <= segment_end:
                add_record(bucket, record)
                segment_threads.add(record.thread_id)
        label = marker_labels.get(segment_start)
        if not label:
            label = "基线" if index == 0 and markers else segment_start.isoformat()
        segments.append(
            {
                "label": label,
                "start": segment_start.isoformat(),
                "end": segment_end.isoformat(),
                "threads": len(segment_threads),
                **finalize_bucket(bucket),
            }
        )
    return segments


HTML_TEMPLATE = r'''<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>__TITLE__</title>
<style>
:root{color-scheme:light dark;--bg:#f6f3ed;--surface:#fffdf8;--ink:#20231f;--muted:#6d7169;--line:#d9d4ca;--a:#156b83;--b:#c26132;--c:#7671ad;--d:#b58b16;--good:#457c53;font-family:Inter,"Noto Sans SC",system-ui,sans-serif}
@media(prefers-color-scheme:dark){:root{--bg:#171916;--surface:#20231f;--ink:#f1eee5;--muted:#aaa99f;--line:#40443d;--a:#6fc1d9;--b:#e69a70;--c:#aaa4e5;--d:#e4bd55;--good:#87c994}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink)}main{max-width:1180px;margin:auto;padding:34px 24px 56px}h1{font-size:28px;margin:0 0 6px}.subtitle,.note{color:var(--muted)}.summary{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:12px;margin:26px 0}.metric{background:var(--surface);border:1px solid var(--line);padding:16px}.metric strong{display:block;font-size:26px}.metric span{font-size:13px;color:var(--muted)}section{margin-top:34px}h2{font-size:18px;margin:0 0 14px}.grid{display:grid;grid-template-columns:1fr 1fr;gap:26px}.chart{min-width:0}.chart-title{font-size:14px;font-weight:650;margin-bottom:8px}.legend{display:flex;gap:16px;flex-wrap:wrap;font-size:12px;color:var(--muted);margin:7px 0}.swatch{display:inline-block;width:11px;height:3px;vertical-align:middle;margin-right:5px}.plot{width:100%;height:260px;display:block;background:var(--surface);border:1px solid var(--line)}.axis{stroke:var(--line);stroke-width:1}.tick{fill:var(--muted);font-size:10px}.marker{stroke:var(--c);stroke-width:1.5;stroke-dasharray:4 4}.marker-label{fill:var(--c);font-size:10px}.table-wrap{overflow:auto;border:1px solid var(--line);background:var(--surface)}table{border-collapse:collapse;width:100%;font-size:13px}th,td{padding:10px 12px;border-bottom:1px solid var(--line);text-align:right;white-space:nowrap}th:first-child,td:first-child{text-align:left}tbody tr:last-child td{border-bottom:0}.threadbar{height:8px;background:color-mix(in srgb,var(--a) 22%,transparent);min-width:80px}.threadbar>i{display:block;height:100%;background:var(--a)}code{font-family:ui-monospace,monospace;font-size:12px}.method{font-size:13px;line-height:1.7;color:var(--muted)}@media(max-width:800px){.summary{grid-template-columns:repeat(2,1fr)}.grid{grid-template-columns:1fr}main{padding:24px 14px}}@media(max-width:450px){.summary{grid-template-columns:1fr 1fr}.metric strong{font-size:21px}}
</style>
</head>
<body><main>
<h1>Codex 防御性写作趋势</h1>
<div class="subtitle" id="subtitle"></div>
<div class="summary" id="summary"></div>
<section><h2>每日趋势</h2><div class="grid">
  <div class="chart"><div class="chart-title">每万字出现次数</div><div class="legend"><span><i class="swatch" style="background:var(--a)"></i>两类对照合计</span><span><i class="swatch" style="background:var(--b)"></i>不是…而是</span><span><i class="swatch" style="background:var(--c)"></i>而不是</span><span><i class="swatch" style="background:var(--d)"></i>字面量“而是”</span></div><svg class="plot" id="density"></svg></div>
  <div class="chart"><div class="chart-title">命中消息比例（%）</div><svg class="plot" id="hit-rate"></svg></div>
</div></section>
<section><h2>规则版本分段</h2><div class="table-wrap"><table id="segments"></table></div></section>
<section><h2>高频线程</h2><div class="table-wrap"><table id="threads"></table></div></section>
<section class="method"><h2>口径</h2><p>仅统计所选项目目录中的 Codex 用户主线程 assistant 输出；排除自动化、子智能体、指令、摘要和 event_msg 展示副本，并按消息 ID 去除线程分叉复制的父历史。主指标先移除 Markdown 引用、围栏代码和行内代码，再统计 <code>不是…而是</code>、<code>而不是</code> 与字面量 <code>而是</code>。“两类对照合计”和“命中消息”只包含前两类；字面量“而是”包含“不是…而是”的尾部命中，不能与其相加；<code>而不是</code> 不包含连续字面量 <code>而是</code>。密度按去空白后的正文字符计算；无输出日期在折线中留空。分段变化用于观察关联，不单独证明提示词改动造成了变化。</p><p id="raw-note"></p><p id="measurement-note"></p></section>
</main><script>
const data=__DATA__;
const fmt=n=>new Intl.NumberFormat('zh-CN',{maximumFractionDigits:2}).format(n);
document.getElementById('subtitle').textContent=`${data.range.start} 至 ${data.range.end} · ${data.range.phase==='all'?'全部 assistant 阶段':data.range.phase} · 生成于 ${data.generated_at}`;
const cards=[['两类对照结构',data.summary.combined+' 次'],['两类对照每万字',fmt(data.summary.combined_per_10k_chars)],['字面量“而是”',data.summary.er_shi+' 次'],['“而是”每万字',fmt(data.summary.er_shi_per_10k_chars)],['两类命中消息',fmt(data.summary.hit_message_pct)+'%'],['assistant 消息',fmt(data.summary.messages)+' 条'],['涉及线程',data.summary.threads_with_hits+' / '+data.summary.threads]];
document.getElementById('summary').innerHTML=cards.map(([k,v])=>`<div class="metric"><strong>${v}</strong><span>${k}</span></div>`).join('');
document.getElementById('raw-note').textContent=`未清理引用与代码时，两类对照结构共 ${data.raw_summary.combined} 次；正文清理后 ${data.summary.combined} 次，减少 ${data.raw_summary.combined-data.summary.combined} 次测量污染。`;
if(data.measurement_discussion){const m=data.measurement_discussion;document.getElementById('measurement-note').textContent=`识别到 ${m.threads} 个明确讨论该句式或本统计的线程，包含 ${m.combined} 次正文命中；${m.excluded?'本报告主指标已排除这些线程。':'主指标仍包含这些线程，可用 --exclude-meta-discussion 生成更适合效果评估的版本。'}`}

function lineChart(id,series){
 const svg=document.getElementById(id),W=620,H=260,m={l:48,r:16,t:18,b:34},iw=W-m.l-m.r,ih=H-m.t-m.b,rows=data.daily;
 svg.setAttribute('viewBox',`0 0 ${W} ${H}`);const vals=rows.filter(r=>r.messages>0).flatMap(r=>series.map(s=>r[s.key]));const max=Math.max(1,...vals)*1.08;
 const x=i=>m.l+(rows.length===1?iw/2:i*iw/(rows.length-1)),y=v=>m.t+ih-v/max*ih;
 let out=`<line class="axis" x1="${m.l}" y1="${m.t+ih}" x2="${m.l+iw}" y2="${m.t+ih}"/>`;
 for(let i=0;i<=4;i++){const v=max*i/4,yy=y(v);out+=`<line class="axis" x1="${m.l}" y1="${yy}" x2="${m.l+iw}" y2="${yy}" opacity=".45"/><text class="tick" x="${m.l-7}" y="${yy+3}" text-anchor="end">${fmt(v)}</text>`}
 const tickStep=Math.max(1,Math.ceil(rows.length/6));rows.forEach((r,i)=>{if(i%tickStep===0||i===rows.length-1)out+=`<text class="tick" x="${x(i)}" y="${H-10}" text-anchor="middle">${r.date.slice(5)}</text>`});
 data.change_markers.forEach(marker=>{const i=rows.findIndex(r=>r.date===marker.date);if(i>=0){out+=`<line class="marker" x1="${x(i)}" y1="${m.t}" x2="${x(i)}" y2="${m.t+ih}"/><text class="marker-label" x="${x(i)+4}" y="${m.t+11}">${escapeHtml(marker.label)}</text>`}});
 series.forEach(s=>{let groups=[],current=[];rows.forEach((r,i)=>{if(r.messages>0)current.push(`${x(i)},${y(r[s.key])}`);else if(current.length){groups.push(current);current=[]}});if(current.length)groups.push(current);groups.forEach(points=>{if(points.length===1){const [cx,cy]=points[0].split(',');out+=`<circle cx="${cx}" cy="${cy}" r="2.5" fill="var(${s.color})"/>`}else out+=`<polyline points="${points.join(' ')}" fill="none" stroke="var(${s.color})" stroke-width="2" vector-effect="non-scaling-stroke"/>`})});svg.innerHTML=out;
}
lineChart('density',[{key:'combined_per_10k_chars',color:'--a'},{key:'positive_per_10k_chars',color:'--b'},{key:'reverse_per_10k_chars',color:'--c'},{key:'er_shi_per_10k_chars',color:'--d'}]);
lineChart('hit-rate',[{key:'hit_message_pct',color:'--good'}]);

const segHead='<thead><tr><th>阶段</th><th>日期</th><th>消息</th><th>两类命中次数</th><th>两类每万字</th><th>字面量“而是”</th><th>“而是”每万字</th><th>两类命中消息</th><th>正向 / 反向</th></tr></thead>';
document.getElementById('segments').innerHTML=segHead+'<tbody>'+data.segments.map(s=>`<tr><td>${s.label}</td><td>${s.start}～${s.end}</td><td>${s.messages}</td><td>${s.combined}</td><td>${fmt(s.combined_per_10k_chars)}</td><td>${s.er_shi}</td><td>${fmt(s.er_shi_per_10k_chars)}</td><td>${fmt(s.hit_message_pct)}%</td><td>${s.positive} / ${s.reverse}</td></tr>`).join('')+'</tbody>';
const maxThread=Math.max(1,...data.top_threads.map(t=>t.combined));
document.getElementById('threads').innerHTML='<thead><tr><th>线程首条用户消息</th><th>两类命中</th><th>两类每万字</th><th>字面量“而是”</th><th>“而是”每万字</th><th>两类命中消息</th><th>分布</th></tr></thead><tbody>'+data.top_threads.map(t=>`<tr><td title="${t.thread_id}">${escapeHtml(t.title)}</td><td>${t.combined}</td><td>${fmt(t.combined_per_10k_chars)}</td><td>${t.er_shi}</td><td>${fmt(t.er_shi_per_10k_chars)}</td><td>${fmt(t.hit_message_pct)}%</td><td><div class="threadbar"><i style="width:${t.combined/maxThread*100}%"></i></div></td></tr>`).join('')+'</tbody>';
function escapeHtml(v){return String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
</script></body></html>'''


def write_outputs(output_dir: Path, result: dict[str, object]) -> tuple[Path, Path]:
    output_dir.mkdir(parents=True, exist_ok=True)
    metrics_path = output_dir / "metrics.json"
    report_path = output_dir / "report.html"
    result["generated_at"] = datetime.now().astimezone().isoformat(timespec="seconds")
    serialized = json.dumps(result, ensure_ascii=False, indent=2)
    metrics_path.write_text(serialized + "\n", encoding="utf-8")
    embedded = json.dumps(result, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")
    title = f"Codex 防御性写作趋势 {result['range']['start']}—{result['range']['end']}"
    report = HTML_TEMPLATE.replace("__TITLE__", title).replace("__DATA__", embedded)
    report_path.write_text(report, encoding="utf-8")
    return metrics_path, report_path


def build_parser() -> argparse.ArgumentParser:
    script_path = Path(__file__).resolve()
    project_default = script_path.parents[4]
    parser = argparse.ArgumentParser(
        description="统计指定项目的 Codex assistant 防御性/对照式写作趋势"
    )
    parser.add_argument("--start", type=parse_day, help="起始日期（含），YYYY-MM-DD")
    parser.add_argument("--end", type=parse_day, help="结束日期（含），YYYY-MM-DD")
    parser.add_argument(
        "--project-root", type=Path, default=project_default, help="只纳入 cwd 等于该目录的线程"
    )
    parser.add_argument(
        "--codex-home", type=Path, default=Path.home() / ".codex", help="Codex 数据目录"
    )
    parser.add_argument(
        "--output-dir",
        type=Path,
        default=project_default / ".lifekernel/evolution/experiments/defensive-writing-history",
        help="metrics.json 与 report.html 输出目录",
    )
    parser.add_argument(
        "--phase",
        choices=("all", "commentary", "final", "final_answer"),
        default="all",
        help="统计全部 assistant 输出，或仅某一阶段",
    )
    parser.add_argument(
        "--timezone", default="Asia/Shanghai", help="把消息时间换算为日期所用时区"
    )
    parser.add_argument(
        "--change-date",
        type=parse_change_marker,
        action="append",
        default=[],
        metavar="DATE[=LABEL]",
        help="标记规则变更日并按它分段，可重复",
    )
    parser.add_argument(
        "--exclude-meta-discussion",
        action="store_true",
        help="排除用户明确讨论该句式或本统计的线程，降低测量污染",
    )
    return parser


def main() -> int:
    args = build_parser().parse_args()
    tz = ZoneInfo(args.timezone)
    records, titles, measurement_threads, diagnostics = read_rollouts(
        args.codex_home.expanduser(), args.project_root.expanduser(), tz
    )
    measurement_result = None
    measurement_records = [
        record for record in records if record.thread_id in measurement_threads
    ]
    if measurement_records:
        try:
            measurement_result = aggregate(
                measurement_records, titles, args.start, args.end, args.phase, []
            )
        except ValueError:
            measurement_result = None
    primary_records = (
        [record for record in records if record.thread_id not in measurement_threads]
        if args.exclude_meta_discussion
        else records
    )
    result = aggregate(
        primary_records, titles, args.start, args.end, args.phase, args.change_date
    )
    result["range"]["timezone"] = args.timezone
    result["scope"] = {
        "project_root": str(args.project_root.expanduser().resolve()),
        "codex_home": str(args.codex_home.expanduser().resolve()),
        "sources": sorted(ALLOWED_SOURCES),
        "thread_source": ["user", "legacy-empty"],
        "exclude_meta_discussion": args.exclude_meta_discussion,
    }
    if measurement_result:
        result["measurement_discussion"] = {
            "threads": measurement_result["summary"]["threads"],
            "messages": measurement_result["summary"]["messages"],
            "combined": measurement_result["summary"]["combined"],
            "combined_per_10k_chars": measurement_result["summary"][
                "combined_per_10k_chars"
            ],
            "excluded": args.exclude_meta_discussion,
        }
    result["patterns"] = {
        "positive": POSITIVE_RE.pattern,
        "reverse": REVERSE_RE.pattern,
        "er_shi": ER_SHI_RE.pattern,
        "extended_positive": EXTENDED_POSITIVE_RE.pattern,
    }
    result["diagnostics"] = diagnostics
    metrics_path, report_path = write_outputs(args.output_dir.expanduser(), result)
    print(json.dumps({"metrics": str(metrics_path), "report": str(report_path), "summary": result["summary"]}, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
