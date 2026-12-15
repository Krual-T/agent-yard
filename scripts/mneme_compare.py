"""Compare top-three evidence on frozen shadow bundles. Does not evaluate agent decisions."""

import argparse
import json
import time
from pathlib import Path

from okf_retrieval import core

CASES = [
    (
        "南网工作树",
        "projects/datgs/nanwang/worktree.md",
        "projects/datgs/workspaces/nanwang.md",
    ),
    (
        "nanwang/develop",
        "projects/datgs/nanwang/worktree.md",
        "projects/datgs/workspaces/nanwang.md",
    ),
    (
        "南网 4536",
        "projects/datgs/nanwang/worktree.md",
        "projects/datgs/deployments/policy.md",
    ),
    (
        "DATGS 后端",
        "projects/datgs/development-workflow.md",
        "repositories/datgs-backend.md",
    ),
    (
        "蓝藻训练",
        "projects/cyanobacteria-water-bloom-vision.md",
        "projects/cyanobacteria.md",
    ),
    (
        "蓝藻业务平台",
        "projects/cyanobacteria-water-bloom-vision.md",
        "repositories/cyanobacteria-platform.md",
    ),
    ("Agent Yard", "projects/agent-task-workbench.md", "projects/agent-yard.md"),
    ("松风", None, "devices/songfeng.md"),
    ("上次客户单独开的那份代码在哪", None, None),
]


def compare(root):
    report = []
    for name in ("A", "B", "C"):
        bundle = root / name
        if name == "C" and not bundle.exists():
            continue
        core.query_index(bundle, "预热", limit=1)
        for query, old, new in CASES:
            expected = (
                old if name == "A" else "semantic/entities/" + new if new else None
            )
            if expected and not (bundle / expected).is_file():
                raise ValueError(expected)
            start = time.monotonic()
            hits = core.query_index(
                bundle,
                query,
                limit=3,
                active_prefixes=() if name == "A" else ("semantic", "episodic"),
            )["results"]
            paths = [h["path"] for h in hits]
            report.append(
                {
                    "bundle": name,
                    "query": query,
                    "expected": expected,
                    "rank": paths.index(expected) + 1 if expected in paths else None,
                    "paths": paths,
                    "seconds": round(time.monotonic() - start, 3),
                }
            )
    return report


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("directory", type=Path)
    args = parser.parse_args()
    rows = compare(args.directory.resolve())
    print(json.dumps(rows, ensure_ascii=False, indent=2))
    raise SystemExit(
        int(any(x["bundle"] != "A" and x["expected"] and not x["rank"] for x in rows))
    )
