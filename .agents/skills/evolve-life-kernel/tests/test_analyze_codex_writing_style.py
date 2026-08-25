from __future__ import annotations

import importlib.util
import json
import sys
import tempfile
import unittest
from datetime import date
from pathlib import Path
from zoneinfo import ZoneInfo


SKILL_ROOT = Path(__file__).parents[1]


def load_module(name: str, path: Path):
    spec = importlib.util.spec_from_file_location(name, path)
    assert spec and spec.loader
    module = importlib.util.module_from_spec(spec)
    sys.modules[name] = module
    spec.loader.exec_module(module)
    return module


style = load_module(
    "analyze_codex_writing_style",
    SKILL_ROOT / "scripts/analyze_codex_writing_style.py",
)


def item(timestamp: str, item_type: str, payload: dict) -> dict:
    return {"timestamp": timestamp, "type": item_type, "payload": payload}


def write_rollout(path: Path, rows: list[dict]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(
        "".join(json.dumps(row, ensure_ascii=False) + "\n" for row in rows),
        encoding="utf-8",
    )


def session_meta(project: Path, *, source="vscode", thread_source="user", thread_id="thread-1"):
    return item(
        "2026-08-01T00:00:00Z",
        "session_meta",
        {
            "id": thread_id,
            "cwd": str(project),
            "source": source,
            "thread_source": thread_source,
        },
    )


def message(timestamp: str, role: str, text: str, *, message_id: str, phase=None):
    content_type = "output_text" if role == "assistant" else "input_text"
    payload = {
        "type": "message",
        "id": message_id,
        "role": role,
        "content": [{"type": content_type, "text": text}],
    }
    if phase:
        payload["phase"] = phase
    return item(timestamp, "response_item", payload)


class AnalyzeCodexWritingStyleTests(unittest.TestCase):
    def test_filters_threads_roles_dates_and_cleans_markup(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            project = root / "LifeKernel"
            codex_home = root / ".codex"
            main_path = codex_home / "sessions/2026/08/01/rollout-main.jsonl"
            write_rollout(
                main_path,
                [
                    session_meta(project),
                    message(
                        "2026-08-01T15:58:00Z",
                        "user",
                        "# AGENTS.md instructions for /tmp/LifeKernel",
                        message_id="u0",
                    ),
                    message("2026-08-01T15:59:00Z", "user", "测试主题", message_id="u1"),
                    message(
                        "2026-08-01T16:30:00Z",
                        "assistant",
                        "正文不是甲而是乙。\n> 引用而不是正文\n`代码不是丙而是丁`",
                        message_id="a1",
                        phase="final_answer",
                    ),
                    item(
                        "2026-08-01T16:30:00Z",
                        "event_msg",
                        {"type": "agent_message", "message": "不是重复而是副本"},
                    ),
                    message(
                        "2026-08-02T18:00:00Z",
                        "assistant",
                        "先判断，而不是迎合。",
                        message_id="a2",
                        phase="commentary",
                    ),
                ],
            )
            write_rollout(
                codex_home / "sessions/2026/08/01/rollout-subagent.jsonl",
                [
                    session_meta(
                        project,
                        source={"subagent": {}},
                        thread_source="subagent",
                        thread_id="subagent",
                    ),
                    message(
                        "2026-08-02T00:00:00Z",
                        "assistant",
                        "不是应该排除而是纳入",
                        message_id="sub-a1",
                        phase="final_answer",
                    ),
                ],
            )
            write_rollout(
                codex_home / "archived_sessions/rollout-automation.jsonl",
                [
                    session_meta(
                        project,
                        source="exec",
                        thread_source="automation",
                        thread_id="automation",
                    ),
                    message(
                        "2026-08-02T00:00:00Z",
                        "assistant",
                        "不是应该排除而是纳入",
                        message_id="auto-a1",
                        phase="final_answer",
                    ),
                ],
            )

            records, titles, measurement_threads, diagnostics = style.read_rollouts(
                codex_home, project, ZoneInfo("Asia/Shanghai")
            )
            self.assertEqual(len(records), 2)
            self.assertEqual(titles, {"thread-1": "测试主题"})
            self.assertEqual(measurement_threads, set())
            self.assertEqual(diagnostics["eligible_files"], 1)
            self.assertEqual(records[0].day, date(2026, 8, 2))

            result = style.aggregate(
                records,
                titles,
                date(2026, 8, 2),
                date(2026, 8, 3),
                "all",
                [style.ChangeMarker(date(2026, 8, 3), "改版")],
            )
            self.assertEqual(result["summary"]["positive"], 1)
            self.assertEqual(result["summary"]["reverse"], 1)
            self.assertEqual(result["summary"]["combined"], 2)
            self.assertEqual(result["summary"]["er_shi"], 1)
            self.assertEqual(result["raw_summary"]["er_shi"], 2)
            self.assertEqual(result["raw_summary"]["combined"], 4)
            self.assertIn("er_shi_per_10k_chars", result["daily"][0])
            self.assertIn("er_shi_per_10k_chars", result["segments"][0])
            self.assertIn("er_shi_per_10k_chars", result["top_threads"][0])
            self.assertEqual(len(result["segments"]), 2)
            self.assertEqual(result["segments"][1]["label"], "改版")

    def test_er_shi_counts_literal_occurrences_without_reverse_phrase(self) -> None:
        counts = style.count_patterns("关键而是执行。不是速度而是质量。而不是迎合。")

        self.assertEqual(counts["positive"], 1)
        self.assertEqual(counts["reverse"], 1)
        self.assertEqual(counts["combined"], 2)
        self.assertEqual(counts["er_shi"], 2)

    def test_er_shi_uses_cleaned_prose_and_is_exposed_in_report(self) -> None:
        records = [
            style.MessageRecord(
                "t1",
                "m1",
                date(2026, 8, 1),
                "final_answer",
                "正文而是结论。\n> 引用而是噪声\n`代码而是噪声`\n"
                "```text\n围栏而是噪声\n```",
            )
        ]
        result = style.aggregate(records, {"t1": "主题"}, None, None, "all", [])

        self.assertEqual(result["summary"]["er_shi"], 1)
        self.assertEqual(result["raw_summary"]["er_shi"], 4)
        self.assertGreater(result["summary"]["er_shi_per_10k_chars"], 0)

        with tempfile.TemporaryDirectory() as tmp:
            metrics_path, report_path = style.write_outputs(Path(tmp), result)
            metrics = json.loads(metrics_path.read_text(encoding="utf-8"))
            report = report_path.read_text(encoding="utf-8")

        self.assertEqual(metrics["summary"]["er_shi"], 1)
        self.assertIn("er_shi_per_10k_chars", report)
        self.assertIn("字面量“而是”", report)
        self.assertIn("两类对照合计", report)
        self.assertIn("不能与其相加", report)

    def test_phase_filter_and_extended_pattern(self) -> None:
        records = [
            style.MessageRecord(
                "t1", "m1", date(2026, 8, 1), "commentary", "重点不在于数量，而在于密度。"
            ),
            style.MessageRecord(
                "t1", "m2", date(2026, 8, 1), "final_answer", "不是速度而是质量。"
            ),
        ]
        result = style.aggregate(
            records, {"t1": "主题"}, None, None, "final_answer", []
        )
        self.assertEqual(result["summary"]["messages"], 1)
        self.assertEqual(result["summary"]["positive"], 1)
        self.assertEqual(result["summary"]["extended_positive"], 1)

    def test_first_session_meta_controls_ownership(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            project = root / "LifeKernel"
            codex_home = root / ".codex"
            write_rollout(
                codex_home / "sessions/2026/08/01/rollout-fork.jsonl",
                [
                    session_meta(
                        project,
                        source={"subagent": {}},
                        thread_source="subagent",
                        thread_id="sub",
                    ),
                    session_meta(project, thread_id="parent"),
                    message(
                        "2026-08-02T00:00:00Z",
                        "assistant",
                        "不是甲而是乙",
                        message_id="a1",
                        phase="final_answer",
                    ),
                ],
            )
            records, _, _, diagnostics = style.read_rollouts(
                codex_home, project, ZoneInfo("Asia/Shanghai")
            )
            self.assertEqual(records, [])
            self.assertEqual(diagnostics.get("eligible_files", 0), 0)

    def test_turn_context_limits_messages_to_project_and_deduplicates_forks(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            project = root / "LifeKernel"
            other = root / "Other"
            codex_home = root / ".codex"
            write_rollout(
                codex_home / "sessions/2026/08/01/rollout-root.jsonl",
                [
                    session_meta(project, thread_id="root"),
                    item("2026-08-01T00:00:01Z", "turn_context", {"cwd": str(other)}),
                    message(
                        "2026-08-01T00:00:02Z",
                        "assistant",
                        "不是外部而是项目",
                        message_id="outside",
                        phase="final_answer",
                    ),
                    item("2026-08-01T00:00:03Z", "turn_context", {"cwd": str(project)}),
                    message(
                        "2026-08-01T00:00:04Z",
                        "assistant",
                        "不是甲而是乙",
                        message_id="shared",
                        phase="final_answer",
                    ),
                ],
            )
            write_rollout(
                codex_home / "sessions/2026/08/02/rollout-fork.jsonl",
                [
                    session_meta(project, thread_id="fork"),
                    message(
                        "2026-08-01T00:00:04Z",
                        "assistant",
                        "不是甲而是乙",
                        message_id="shared",
                        phase="final_answer",
                    ),
                    message(
                        "2026-08-02T00:00:05Z",
                        "assistant",
                        "而不是重复统计",
                        message_id="fork-new",
                        phase="final_answer",
                    ),
                ],
            )
            records, _, _, diagnostics = style.read_rollouts(
                codex_home, project, ZoneInfo("Asia/Shanghai")
            )
            self.assertEqual([record.message_id for record in records], ["shared", "fork-new"])
            self.assertEqual(diagnostics["duplicate_messages"], 1)

    def test_injected_context_is_not_used_as_thread_title(self) -> None:
        self.assertTrue(
            style.is_injected_user_context("# AGENTS.md instructions for /workspace")
        )
        self.assertFalse(style.is_injected_user_context("请分析实际对话历史"))
        self.assertTrue(style.is_measurement_discussion("查一下不是而是出现过多少次"))
        self.assertFalse(style.is_measurement_discussion("这次不是改代码，而是先分析"))


if __name__ == "__main__":
    unittest.main()
