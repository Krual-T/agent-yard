from __future__ import annotations

import sys
import unittest
from pathlib import Path


PROJECT_ROOT = Path(__file__).resolve().parents[5]
RETRIEVAL_SRC = PROJECT_ROOT / "projects" / "okf-retrieval" / "src"
sys.path.insert(0, str(RETRIEVAL_SRC))

from okf_retrieval import query_index, validate_wiki  # noqa: E402


WIKI_ROOT = PROJECT_ROOT / "wiki"

PERSONAL_QUERY_CASES = (
    ("我对象是谁", "people/deng-caifang.md"),
    ("我什么时候开始和女朋友交往", "people/deng-caifang.md"),
    ("bb 指谁", "people/deng-caifang.md"),
    ("我的生日习惯是什么", "identity/tang-shaokun.md"),
    ("Fayu 实习对谁保密", "decisions/fayu-internship-disclosure-boundary.md"),
)

GENERAL_QUERY_CASES = (
    ("LifeKernel 是什么", "projects/lifekernel.md"),
    ("我有哪些服务器", "infrastructure/devices-and-access.md"),
)

THIRD_PARTY_RELATION_NEGATIVE_CASES = (
    "刘洋的女朋友是谁",
    "陈泽的对象是谁",
)


class WikiMemoryQueryTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        validation = validate_wiki(WIKI_ROOT)
        if not validation["valid"]:
            raise AssertionError(f"Wiki validation failed: {validation['errors']}")

    def top_result(self, query: str) -> dict:
        payload = query_index(WIKI_ROOT, query, limit=5, trace_level="summary")
        self.assertTrue(
            payload["results"],
            msg=f"No Wiki result for {query!r}; warnings={payload['warnings']}",
        )
        return payload["results"][0]

    def test_personal_memory_queries_route_to_formal_pages(self) -> None:
        for query, expected_path in PERSONAL_QUERY_CASES:
            with self.subTest(query=query):
                result = self.top_result(query)
                self.assertEqual(result["path"], expected_path)

    def test_existing_project_and_infrastructure_routes_remain_stable(self) -> None:
        for query, expected_path in GENERAL_QUERY_CASES:
            with self.subTest(query=query):
                result = self.top_result(query)
                self.assertEqual(result["path"], expected_path)

    def test_project_overview_and_responsibility_evidence_remain_retrievable(self) -> None:
        payload = query_index(WIKI_ROOT, "蓝藻项目是什么，我负责什么", limit=2)
        self.assertEqual({row["path"] for row in payload["results"]}, {
            "projects/cyanobacteria-water-bloom-vision.md",
            "projects/cyanobacteria/history/project-context-202608-202611.md",
        })

    def test_unrelated_person_names_do_not_reuse_tang_shaokun_relationship(self) -> None:
        for query in THIRD_PARTY_RELATION_NEGATIVE_CASES:
            with self.subTest(query=query):
                payload = query_index(WIKI_ROOT, query, limit=5, trace_level="summary")
                self.assertFalse(
                    any(result["path"] == "people/deng-caifang.md" for result in payload["results"]),
                    msg=f"Third-party relationship query leaked Tang Shaokun's relationship: {payload}",
                )


if __name__ == "__main__":
    unittest.main()
