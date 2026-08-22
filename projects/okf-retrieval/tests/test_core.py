from __future__ import annotations

import json
import os
import sqlite3
import tempfile
import unittest
from pathlib import Path

import yaml

from okf_retrieval import core


class RetrievalTests(unittest.TestCase):
    def setUp(self) -> None:
        self.temporary = tempfile.TemporaryDirectory()
        self.wiki = Path(self.temporary.name) / "knowledge"
        self.wiki.mkdir()
        (self.wiki / "index.md").write_text("# Index\n", encoding="utf-8")
        (self.wiki / "log.md").write_text("# Log\n", encoding="utf-8")

    def tearDown(self) -> None:
        self.temporary.cleanup()

    def write_page(
        self,
        relative: str,
        *,
        title: str,
        description: str,
        body: str,
        page_type: str = "Completely Custom Type",
        abstract: str = "",
        aliases: list[str] | None = None,
        tags: list[str] | None = None,
        keywords: list[str] | None = None,
        status: str = "stable",
        verified: object | None = None,
        stale_after: str | None = None,
        extra: dict | None = None,
    ) -> Path:
        path = self.wiki / relative
        path.parent.mkdir(parents=True, exist_ok=True)
        frontmatter: dict = {
            "type": page_type,
            "title": title,
            "description": description,
            "abstract": abstract,
            "tags": tags or [],
            "keywords": keywords or [],
            "aliases": aliases or [],
            "status": status,
            "generated": {"by": "test"},
            "sources": [{"resource": "test://fixture"}],
        }
        if verified is not None:
            frontmatter["verified"] = verified
        if stale_after:
            frontmatter["stale_after"] = stale_after
        if extra:
            frontmatter.update(extra)
        yaml_text = yaml.safe_dump(frontmatter, allow_unicode=True, sort_keys=False).rstrip()
        path.write_text(f"---\n{yaml_text}\n---\n\n{body.rstrip()}\n", encoding="utf-8")
        return path

    def base_pages(self) -> None:
        self.write_page(
            "odd-taxonomy/runtime.md",
            title="AssistantDefinition and Bundle",
            description="Defines the distinction between an assistant definition and its resolved bundle",
            abstract="AssistantDefinition is declarative input; Bundle is the resolved runtime package.",
            aliases=["助手定义与运行包", "Assistant Definition"],
            tags=["runtime", "bundle"],
            body=(
                "# AssistantDefinition and Bundle\n\n"
                "The definition is stored configuration.\n\n"
                "## Resolution\n\nThe bundle contains resolved prompts, skills, and tools."
            ),
            verified={"by": "test"},
        )
        self.write_page(
            "arbitrary/skill.md",
            title="Skill runtime",
            description="Skill mounting and runtime gating",
            aliases=["技能挂载"],
            body="# Skill runtime\n\nSkills are mounted after policy checks.\n\n## Gate\n\nThe gate filters disabled skills.",
        )

    def test_explicit_root_needs_no_index_and_auto_discovery_supports_both_shapes(self) -> None:
        (self.wiki / "index.md").unlink()
        self.write_page("custom/page.md", title="Page", description="A page", body="# Page\n\nBody")
        self.assertEqual(core.discover_wiki_root(explicit=self.wiki), self.wiki.resolve())
        with self.assertRaisesRegex(ValueError, "could not discover"):
            core.discover_wiki_root(start=self.wiki / "custom")

        (self.wiki / "index.md").write_text("# Index\n", encoding="utf-8")
        self.assertEqual(core.discover_wiki_root(start=self.wiki / "custom"), self.wiki.resolve())
        project = Path(self.temporary.name) / "project"
        nested = project / "wiki"
        nested.mkdir(parents=True)
        (nested / "index.md").write_text("# Index\n", encoding="utf-8")
        self.assertEqual(core.discover_wiki_root(start=project), nested.resolve())

    def test_l0_l1_l2_and_nested_config_are_profile_independent(self) -> None:
        (self.wiki / ".okf-retrieval.yaml").write_text(
            "searchable_frontmatter:\n  - x-project.card.current\n"
            "l1_frontmatter:\n  - x-project.card.current\n  - x-project.card.next\n",
            encoding="utf-8",
        )
        page = self.write_page(
            "made-up/now.md",
            title="Runtime state",
            description="Current runtime state",
            body="# Runtime state\n\nRoot first paragraph.\n\n## Detail\n\nDetail first paragraph.\n\nSecond paragraph.",
            page_type="My Unregistered Taxonomy",
            extra={"x-project": {"card": {"current": "正在联调火星协议", "next": "验证恢复"}}},
        )

        l0 = core.get_document(self.wiki, "made-up/now.md", "l0")
        l1 = core.get_document(self.wiki, "made-up/now.md", "l1")
        l2 = core.get_document(self.wiki, "made-up/now.md", "l2")
        query = core.query_index(self.wiki, "火星协议")

        self.assertIn("type: My Unregistered Taxonomy", l0["content"])
        self.assertIn("正在联调火星协议", l1["content"])
        self.assertIn("验证恢复", l1["content"])
        self.assertIn("Root first paragraph", l1["content"])
        self.assertEqual(l2["content"], page.read_text(encoding="utf-8"))
        self.assertEqual(query["results"][0]["path"], "made-up/now.md")

    def test_title_alias_chinese_english_and_filters(self) -> None:
        self.base_pages()
        title = core.query_index(self.wiki, "AssistantDefinition and Bundle 有什么区别")
        alias = core.query_index(self.wiki, "助手定义与运行包")
        filtered = core.query_index(
            self.wiki,
            "runtime",
            path_prefix="odd-taxonomy",
            concept_type="Completely Custom Type",
        )

        self.assertEqual(title["results"][0]["path"], "odd-taxonomy/runtime.md")
        self.assertEqual(alias["results"][0]["path"], "odd-taxonomy/runtime.md")
        self.assertEqual(filtered["results"][0]["path"], "odd-taxonomy/runtime.md")
        self.assertIsNone(title["semantic"])
        self.assertEqual(title["schema_version"], 1)

    def test_multi_term_body_evidence_is_recalled_but_incidental_match_is_not(self) -> None:
        self.write_page(
            "policy/memory.md",
            title="Knowledge policy",
            description="Governance rules",
            body="# Policy\n\n正式记忆需要人工批准，检索结果不能自动回写。",
        )
        self.write_page(
            "notes/color.md",
            title="Image note",
            description="An unrelated image note",
            body="# Image\n\n正文顺带提到颜色，但没有偏好记录。",
        )
        self.write_page(
            "notes/approval.md",
            title="Release approval",
            description="正式发布需要批准",
            body="# Release\n\n正式源码切换需要用户批准，但不涉及记忆治理。",
        )

        policy = core.query_index(self.wiki, "正式记忆为什么必须人工批准")
        unknown = core.query_index(self.wiki, "我最喜欢什么颜色")

        self.assertEqual(policy["results"][0]["path"], "policy/memory.md")
        self.assertEqual(unknown["results"], [])

    def test_draft_deprecated_stale_and_custom_status(self) -> None:
        self.write_page(
            "custom/draft.md", title="量子茶壶草稿", description="量子茶壶", body="# Draft", status="draft"
        )
        self.write_page(
            "custom/old.md", title="量子茶壶旧版", description="量子茶壶", body="# Old", status="deprecated"
        )
        self.write_page(
            "custom/review.md",
            title="量子茶壶评审",
            description="量子茶壶",
            body="# Review",
            status="needs-domain-review",
            stale_after="2020-01-01",
        )

        normal = core.query_index(self.wiki, "量子茶壶")
        all_results = core.query_index(
            self.wiki, "量子茶壶", include_draft=True, include_deprecated=True
        )

        self.assertEqual([item["path"] for item in normal["results"]], ["custom/review.md"])
        self.assertEqual(len(all_results["results"]), 3)
        self.assertTrue(normal["results"][0]["governance"]["stale"])
        self.assertTrue(any("stale after" in warning for warning in normal["warnings"]))

    def test_incremental_update_delete_corrupt_rebuild_and_config_change(self) -> None:
        self.base_pages()
        first = core.sync_index(self.wiki)
        page = self.wiki / "arbitrary/skill.md"
        page.write_text(page.read_text(encoding="utf-8").replace("disabled", "unavailable"), encoding="utf-8")
        (self.wiki / "odd-taxonomy/runtime.md").unlink()
        second = core.sync_index(self.wiki)
        _, database, _ = core.runtime_paths(self.wiki)
        database.write_bytes(b"broken")
        rebuilt = core.sync_index(self.wiki)
        (self.wiki / ".okf-retrieval.yaml").write_text(
            "searchable_frontmatter:\n  - x-any.value\n", encoding="utf-8"
        )
        config_changed = core.sync_index(self.wiki)

        self.assertEqual((first["changed"], first["removed"]), (2, 0))
        self.assertEqual((second["changed"], second["removed"]), (1, 1))
        self.assertEqual(rebuilt["documents"], 1)
        self.assertEqual(config_changed["changed"], 1)
        with sqlite3.connect(database) as connection:
            self.assertEqual(connection.execute("PRAGMA integrity_check").fetchone()[0], "ok")

    def test_invalid_source_preserves_last_good_index(self) -> None:
        self.base_pages()
        core.sync_index(self.wiki)
        _, database, _ = core.runtime_paths(self.wiki)
        original = database.read_bytes()
        (self.wiki / "bad.md").write_text("no frontmatter", encoding="utf-8")

        with self.assertRaisesRegex(ValueError, "Wiki validation failed"):
            core.sync_index(self.wiki)

        self.assertEqual(database.read_bytes(), original)
        self.assertFalse(core.status_index(self.wiki)["fresh"])

    def test_hidden_and_symlink_sources_are_excluded_and_get_rejects_escape(self) -> None:
        self.base_pages()
        hidden = self.wiki / ".private"
        hidden.mkdir()
        (hidden / "secret.md").write_text("secret", encoding="utf-8")
        outside = Path(self.temporary.name) / "outside.md"
        outside.write_text("outside", encoding="utf-8")
        link = self.wiki / "arbitrary/link.md"
        link.symlink_to(outside)

        state = core.sync_index(self.wiki)

        self.assertEqual(state["documents"], 2)
        with self.assertRaisesRegex(ValueError, "invalid Wiki path"):
            core.resolve_document_path(self.wiki, "../outside.md")
        with self.assertRaisesRegex(ValueError, "symbolic links"):
            core.resolve_document_path(self.wiki, "arbitrary/link.md")

    def test_permissions_trace_and_no_query_log(self) -> None:
        self.base_pages()
        payload = core.query_index(self.wiki, "技能挂载", trace_level="full")
        runtime, database, lock = core.runtime_paths(self.wiki)

        self.assertEqual(os.stat(runtime).st_mode & 0o777, 0o700)
        self.assertEqual(os.stat(database).st_mode & 0o777, 0o600)
        self.assertEqual(os.stat(lock).st_mode & 0o777, 0o600)
        self.assertEqual([item["stage"] for item in payload["trace"]], ["scope", "lexical", "rank", "candidates"])
        self.assertEqual({path.name for path in runtime.iterdir()}, {"index.sqlite3", "build.lock"})
        json.dumps(payload, ensure_ascii=False)


if __name__ == "__main__":
    unittest.main()
