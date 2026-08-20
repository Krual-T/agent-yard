from __future__ import annotations

import importlib.util
import json
import os
import sqlite3
import sys
import tempfile
import unittest
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo


SCRIPTS = Path(__file__).parents[1] / "scripts"
sys.path.insert(0, str(SCRIPTS))
SCRIPT = SCRIPTS / "wiki_retrieval.py"
SPEC = importlib.util.spec_from_file_location("wiki_retrieval", SCRIPT)
assert SPEC and SPEC.loader
retrieval = importlib.util.module_from_spec(SPEC)
sys.modules[SPEC.name] = retrieval
SPEC.loader.exec_module(retrieval)


class WikiRetrievalTests(unittest.TestCase):
    timezone = ZoneInfo("Asia/Shanghai")

    def setUp(self) -> None:
        self.temp = tempfile.TemporaryDirectory()
        self.root = Path(self.temp.name)
        (self.root / "wiki").mkdir()
        (self.root / "wiki" / "index.md").write_text("# Index\n", encoding="utf-8")
        (self.root / "wiki" / "log.md").write_text("# Log\n", encoding="utf-8")
        (self.root / "feishu" / "logs").mkdir(parents=True)
        (self.root / "feishu" / "logs" / "outside.md").write_text("GPU server outside route", encoding="utf-8")

    def tearDown(self) -> None:
        self.temp.cleanup()

    def write_concept(
        self,
        relative: str,
        *,
        concept_type: str = "Project Profile",
        title: str,
        description: str,
        body: str,
        status: str = "stable",
        verified: bool = False,
        stale_after: str | None = None,
        tags: list[str] | None = None,
        continuity: dict | None = None,
    ) -> Path:
        path = self.root / relative
        path.parent.mkdir(parents=True, exist_ok=True)
        frontmatter: dict = {
            "type": concept_type,
            "title": title,
            "description": description,
            "tags": tags or [],
            "status": status,
            "generated": {"by": "test/1", "at": "2026-08-20T10:00:00+08:00"},
            "sources": [{"id": "source", "resource": "conversation://test"}],
        }
        if verified:
            frontmatter["verified"] = {"by": "human:test", "at": "2026-08-20T10:00:00+08:00"}
        if stale_after:
            frontmatter["stale_after"] = stale_after
        if continuity:
            frontmatter["x-lifekernel-continuity"] = continuity
        import yaml

        rendered = yaml.safe_dump(frontmatter, allow_unicode=True, sort_keys=False).rstrip()
        path.write_text(f"---\n{rendered}\n---\n\n{body.rstrip()}\n", encoding="utf-8")
        return path

    def base_corpus(self) -> None:
        self.write_concept(
            "wiki/identity/owner.md",
            concept_type="Identity Profile",
            title="汤少坤",
            description="LifeKernel 所有者的规范身份与常用标识",
            tags=["identity", "owner"],
            verified=True,
            body="# 汤少坤\n\n本名是汤少坤，常用标识是 Krual。",
        )
        self.write_concept(
            "wiki/infrastructure/servers.md",
            concept_type="Infrastructure Profile",
            title="设备与访问",
            description="学校 GPU 服务器及 SSH 访问方式",
            tags=["ssh", "gpu", "A100", "3090"],
            verified=True,
            body=(
                "# 设备与访问\n\n"
                "## SSH 服务器\n\n"
                "学校有两台 GPU 服务器，使用 hhu-lab-3090-tsk 和 hhu-lab-a100-zhoujunyu 访问。\n\n"
                "## 边界\n\n连接前重新检查网络状态。"
            ),
        )

    def test_sync_builds_secure_index_and_excludes_non_concepts(self) -> None:
        self.base_corpus()

        state = retrieval.sync_index(self.root)

        self.assertEqual(state["documents"], 2)
        runtime, database, lock = retrieval.runtime_paths(self.root)
        self.assertEqual(os.stat(runtime).st_mode & 0o777, 0o700)
        self.assertEqual(os.stat(database).st_mode & 0o777, 0o600)
        self.assertEqual(os.stat(lock).st_mode & 0o777, 0o600)
        with retrieval.connect(database, read_only=True) as connection:
            paths = {row[0] for row in connection.execute("SELECT path FROM documents")}
        self.assertEqual(paths, {"wiki/identity/owner.md", "wiki/infrastructure/servers.md"})

    def test_l0_l1_l2_are_deterministic_and_l2_reads_source(self) -> None:
        self.base_corpus()

        l0 = retrieval.get_concept(self.root, "wiki/infrastructure/servers.md", "l0")
        l1 = retrieval.get_concept(self.root, "infrastructure/servers.md", "l1")
        l2 = retrieval.get_concept(self.root, "wiki/infrastructure/servers.md", "l2")

        self.assertIn("标题：设备与访问", l0["content"])
        self.assertIn("结构：SSH 服务器；边界", l1["content"])
        self.assertIn("hhu-lab-a100-zhoujunyu", l1["content"])
        self.assertTrue(l2["content"].startswith("---\n"))

    def test_handoff_l1_prefers_card(self) -> None:
        continuity = {
            "thread_key": "topic",
            "state": "active",
            "protected": False,
            "last_engaged_at": "2026-08-20T11:00:00+08:00",
            "value": {"continuity": "high", "durable": "medium", "rationale": "test"},
            "card": {"current": "当前状态", "decision": "已经决定", "next": "下一步行动"},
        }
        self.write_concept(
            "wiki/continuity/handoffs/active/topic.md",
            concept_type="Continuity Handoff",
            title="主题",
            description="恢复当前主题",
            continuity=continuity,
            body="# Handoff\n\n## 前因\n很长的背景。\n\n## 当前状态\n正文状态。",
        )

        payload = retrieval.get_concept(self.root, "continuity/handoffs/active/topic.md", "l1")

        self.assertIn("当前：当前状态", payload["content"])
        self.assertIn("决定：已经决定", payload["content"])
        self.assertIn("下一步：下一步行动", payload["content"])

    def test_chinese_and_mixed_query_ranks_authoritative_document_first(self) -> None:
        self.base_corpus()

        payload = retrieval.query_index(self.root, "学校两台 GPU 服务器怎么访问", limit=3)

        self.assertEqual(payload["results"][0]["path"], "wiki/infrastructure/servers.md")
        self.assertEqual(payload["results"][0]["recommended_level"], "l2")
        self.assertIn("infrastructure", [item["branch"] for item in payload["trace"][1]["routes"]])
        self.assertIsNone(payload["results"][0]["scores"]["semantic"])

    def test_short_two_character_chinese_term_is_searchable(self) -> None:
        self.write_concept(
            "wiki/projects/algae.md",
            title="蓝藻研究",
            description="蓝藻水华图像识别",
            body="# 蓝藻研究\n\n研究蓝藻分类与分割。",
        )

        payload = retrieval.query_index(self.root, "蓝藻")

        self.assertEqual(payload["results"][0]["path"], "wiki/projects/algae.md")

    def test_unknown_question_does_not_return_body_only_false_positives(self) -> None:
        self.base_corpus()
        self.write_concept(
            "wiki/continuity/handoffs/active/unrelated.md",
            concept_type="Continuity Handoff",
            title="图片处理",
            description="恢复图片处理事项",
            body="# 图片处理\n\n正文顺带提到颜色，但没有记录个人偏好。",
            continuity={
                "thread_key": "unrelated",
                "state": "active",
                "protected": False,
                "last_engaged_at": "2026-08-20T11:00:00+08:00",
                "value": {"continuity": "medium", "durable": "low", "rationale": "test"},
                "card": {"current": "处理图片", "decision": "保持原图", "next": "等待确认"},
            },
        )

        payload = retrieval.query_index(self.root, "我最喜欢什么颜色")

        self.assertEqual(payload["results"], [])
        self.assertIn("no sufficiently relevant Wiki document found", payload["warnings"])

    def test_title_and_card_match_beat_incidental_body_matches(self) -> None:
        common_continuity = {
            "state": "active",
            "protected": False,
            "last_engaged_at": "2026-08-20T11:00:00+08:00",
            "value": {"continuity": "high", "durable": "medium", "rationale": "test"},
        }
        self.write_concept(
            "wiki/continuity/handoffs/active/jarvis.md",
            concept_type="Continuity Handoff",
            title="Jarvis 助手演进",
            description="恢复助手提示词改造",
            body="# Handoff\n\n正文多次提到写作提示词方案和写作提示词。",
            continuity={
                **common_continuity,
                "thread_key": "jarvis",
                "card": {"current": "助手演进", "decision": "继续观察", "next": "审阅"},
            },
        )
        self.write_concept(
            "wiki/continuity/handoffs/active/writing.md",
            concept_type="Continuity Handoff",
            title="DATGS 开发写作助手智能体 Prompt 方案",
            description="恢复宏观调研与总规划设计",
            body="# Handoff\n\n## 下一步\n起草宏观调研 Prompt。",
            continuity={
                **common_continuity,
                "thread_key": "writing",
                "card": {
                    "current": "写作方案已进入执行设计",
                    "decision": "先设计宏观调研",
                    "next": "起草宏观调研 Prompt",
                },
            },
        )

        payload = retrieval.query_index(self.root, "上次那个写作提示词方案接下来做什么")

        self.assertEqual(
            payload["results"][0]["path"],
            "wiki/continuity/handoffs/active/writing.md",
        )

    def test_incremental_sync_updates_and_deletes_documents(self) -> None:
        self.base_corpus()
        first = retrieval.sync_index(self.root)
        identity = self.root / "wiki/identity/owner.md"
        text = identity.read_text(encoding="utf-8").replace("Krual", "Shaokun.Tang")
        identity.write_text(text, encoding="utf-8")
        (self.root / "wiki/infrastructure/servers.md").unlink()

        second = retrieval.sync_index(self.root)

        self.assertEqual(first["changed"], 2)
        self.assertEqual(second["changed"], 1)
        self.assertEqual(second["removed"], 1)
        self.assertEqual(second["documents"], 1)
        payload = retrieval.query_index(self.root, "Shaokun.Tang")
        self.assertEqual(payload["results"][0]["path"], "wiki/identity/owner.md")

    def test_draft_and_deprecated_require_explicit_flags(self) -> None:
        self.write_concept(
            "wiki/projects/draft.md",
            title="候选方案",
            description="量子茶壶草稿",
            body="# 候选方案\n\n量子茶壶。",
            status="draft",
        )
        self.write_concept(
            "wiki/projects/old.md",
            title="旧方案",
            description="量子茶壶旧方案",
            body="# 旧方案\n\n量子茶壶。",
            status="deprecated",
        )

        normal = retrieval.query_index(self.root, "量子茶壶")
        drafts = retrieval.query_index(self.root, "量子茶壶", include_draft=True)
        all_results = retrieval.query_index(
            self.root, "量子茶壶", include_draft=True, include_deprecated=True
        )

        self.assertEqual(normal["results"], [])
        self.assertEqual([item["path"] for item in drafts["results"]], ["wiki/projects/draft.md"])
        self.assertEqual(len(all_results["results"]), 2)
        self.assertTrue(any("draft concept" in warning for warning in drafts["warnings"]))

    def test_stale_result_is_penalized_and_warned(self) -> None:
        self.write_concept(
            "wiki/projects/stale.md",
            title="旧网络地址",
            description="过期地址信息",
            body="# 旧网络地址\n\n地址是 10.0.0.1。",
            stale_after="2026-08-19",
        )

        payload = retrieval.query_index(self.root, "旧网络地址")

        self.assertTrue(payload["results"][0]["governance"]["stale"])
        self.assertTrue(any("stale_after" in warning for warning in payload["warnings"]))

    def test_current_intent_prefers_active_handoff(self) -> None:
        self.write_concept(
            "wiki/projects/example.md",
            title="Example 项目",
            description="Example 项目状态与长期定位",
            body="# Example\n\n项目状态是长期维护。",
            verified=True,
        )
        continuity = {
            "thread_key": "example",
            "state": "active",
            "protected": False,
            "last_engaged_at": "2026-08-20T11:00:00+08:00",
            "value": {"continuity": "high", "durable": "medium", "rationale": "test"},
            "card": {"current": "Example 当前正在联调", "decision": "保持方案", "next": "继续验收"},
        }
        self.write_concept(
            "wiki/continuity/handoffs/active/example.md",
            concept_type="Continuity Handoff",
            title="Example 当前进展",
            description="恢复 Example 当前状态",
            continuity=continuity,
            body="# Handoff\n\n## 当前状态\nExample 当前正在联调。",
        )

        current = retrieval.query_index(self.root, "Example 当前状态")
        stable = retrieval.query_index(self.root, "Example 项目长期定位")

        self.assertEqual(current["results"][0]["branch"], "continuity")
        self.assertEqual(stable["results"][0]["branch"], "projects")

    def test_invalid_source_does_not_replace_last_good_index(self) -> None:
        self.base_corpus()
        retrieval.sync_index(self.root)
        _, database, _ = retrieval.runtime_paths(self.root)
        original = database.read_bytes()
        invalid = self.root / "wiki/projects/invalid.md"
        invalid.parent.mkdir(parents=True, exist_ok=True)
        invalid.write_text("missing frontmatter", encoding="utf-8")

        with self.assertRaisesRegex(ValueError, "Wiki validation failed"):
            retrieval.sync_index(self.root)

        self.assertEqual(database.read_bytes(), original)
        self.assertFalse(retrieval.index_state(self.root)["fresh"])

    def test_corrupt_database_is_rebuilt(self) -> None:
        self.base_corpus()
        retrieval.sync_index(self.root)
        _, database, _ = retrieval.runtime_paths(self.root)
        database.write_bytes(b"not sqlite")

        state = retrieval.sync_index(self.root)

        self.assertTrue(state["fresh"])
        with sqlite3.connect(database) as connection:
            self.assertEqual(connection.execute("PRAGMA integrity_check").fetchone()[0], "ok")

    def test_get_rejects_outside_paths_and_symlinks(self) -> None:
        self.base_corpus()
        outside = self.root / "outside.md"
        outside.write_text("outside", encoding="utf-8")
        link = self.root / "wiki/projects/link.md"
        link.parent.mkdir(parents=True, exist_ok=True)
        link.symlink_to(outside)

        with self.assertRaisesRegex(ValueError, "outside wiki"):
            retrieval.resolve_get_path(self.root, "../outside.md")
        with self.assertRaisesRegex(ValueError, "symbolic links"):
            retrieval.resolve_get_path(self.root, "projects/link.md")

    def test_query_contract_and_trace_do_not_create_query_logs(self) -> None:
        self.base_corpus()

        payload = retrieval.query_index(self.root, "我的本名和常用标识是什么", trace_level="full")

        self.assertEqual(payload["schema_version"], "1")
        self.assertEqual(payload["results"][0]["path"], "wiki/identity/owner.md")
        self.assertEqual([item["stage"] for item in payload["trace"]], [
            "scope", "route", "lexical", "governance", "rank", "candidates"
        ])
        runtime, _, _ = retrieval.runtime_paths(self.root)
        names = {path.name for path in runtime.iterdir()}
        self.assertEqual(names, {"index.sqlite3", "build.lock"})
        json.dumps(payload, ensure_ascii=False)


if __name__ == "__main__":
    unittest.main()
