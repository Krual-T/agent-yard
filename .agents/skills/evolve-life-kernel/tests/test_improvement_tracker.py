from __future__ import annotations

import importlib.util
import json
import sys
import tempfile
import unittest
from pathlib import Path


SKILL_ROOT = Path(__file__).parents[1]


def load_module(name: str, path: Path):
    spec = importlib.util.spec_from_file_location(name, path)
    assert spec and spec.loader
    module = importlib.util.module_from_spec(spec)
    sys.modules[name] = module
    spec.loader.exec_module(module)
    return module


tracker = load_module(
    "improvement_tracker", SKILL_ROOT / "scripts/improvement_tracker.py"
)


def write_json(path: Path, value: dict) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, ensure_ascii=False), encoding="utf-8")


def item() -> dict:
    return {
        "schema_version": 1,
        "id": "example-improvement",
        "title": "Example improvement",
        "status": "observing",
        "trigger": {
            "date": "2026-08-25",
            "source": "user-perception",
            "summary": "A concrete behavior needs improvement",
            "evidence_refs": ["conversation://example"],
        },
        "change": {
            "owner": "model-instructions",
            "summary": "Published a focused change",
            "rollback": "Publish a higher version restoring prior behavior",
        },
        "measurement": {
            "scope": "LifeKernel main threads",
            "exclude_meta_discussion": True,
            "minimum_volume": {
                "three_day_characters": 50000,
                "seven_day_characters": 150000,
            },
            "meaningful_change_pct": 20,
            "metrics": [
                {
                    "key": "rate",
                    "label": "Rate",
                    "unit": "per_10k_chars",
                    "direction": "decrease",
                    "role": "primary",
                }
            ],
            "windows": [
                {
                    "id": "baseline-3d",
                    "label": "3 日基线",
                    "role": "baseline",
                    "start": "2026-08-22",
                    "end": "2026-08-24",
                    "minimum_characters": 50000,
                    "snapshot": "snapshots/example-improvement/baseline-3d.json",
                },
                {
                    "id": "observation-3d",
                    "label": "3 日观察",
                    "role": "observation",
                    "start": "2026-08-26",
                    "end": "2026-08-28",
                    "minimum_characters": 50000,
                    "compare_to": "baseline-3d",
                    "snapshot": "snapshots/example-improvement/observation-3d.json",
                },
            ],
        },
        "decision": {
            "user_perception": None,
            "metric_result": None,
            "action": None,
            "decided_at": None,
        },
    }


class ImprovementTrackerTests(unittest.TestCase):
    def test_valid_item_and_pending_observation_render(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            write_json(root / "items/example-improvement.json", item())
            write_json(
                root / "snapshots/example-improvement/baseline-3d.json",
                {
                    "schema_version": 1,
                    "item_id": "example-improvement",
                    "window_id": "baseline-3d",
                    "generated_at": "2026-08-25T00:00:00+08:00",
                    "volume": {"messages": 100, "characters": 50000},
                    "metrics": {"rate": 4.0},
                },
            )
            items, errors = tracker.load_items(root)
            self.assertEqual(errors, [])
            rendered = tracker.render_dashboard(items, root)
            self.assertIn("Example improvement", rendered)
            self.assertIn("待生成", rendered)
            self.assertIn("<b>4</b><small>基线</small>", rendered)

    def test_snapshot_contract_is_validated(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            value = item()
            write_json(root / "items/example-improvement.json", value)
            write_json(
                root / "snapshots/example-improvement/baseline-3d.json",
                {
                    "schema_version": 1,
                    "item_id": "wrong-item",
                    "window_id": "baseline-3d",
                    "generated_at": "2026-08-25T00:00:00+08:00",
                    "volume": {"messages": 100, "characters": 50000},
                    "metrics": {},
                },
            )

            _, errors = tracker.load_items(root)

            self.assertTrue(any("item_id" in error for error in errors))
            self.assertTrue(any("metrics.rate" in error for error in errors))

    def test_low_volume_snapshot_renders_as_insufficient(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            write_json(root / "items/example-improvement.json", item())
            write_json(
                root / "snapshots/example-improvement/baseline-3d.json",
                {
                    "schema_version": 1,
                    "item_id": "example-improvement",
                    "window_id": "baseline-3d",
                    "generated_at": "2026-08-25T00:00:00+08:00",
                    "volume": {"messages": 20, "characters": 10000},
                    "metrics": {"rate": 4.0},
                },
            )

            items, errors = tracker.load_items(root)
            self.assertEqual(errors, [])
            rendered = tracker.render_dashboard(items, root)

            self.assertIn("样本不足", rendered)
            self.assertNotIn("<b>4</b><small>基线</small>", rendered)

    def test_rejects_snapshot_path_traversal(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            value = item()
            value["measurement"]["windows"][0]["snapshot"] = "../secret.json"
            path = root / "items/example-improvement.json"
            write_json(path, value)
            _, errors = tracker.validate_item(path, root)
            self.assertTrue(any("安全的相对路径" in error for error in errors))


if __name__ == "__main__":
    unittest.main()
