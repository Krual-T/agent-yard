"""Offline retrieval experiment for frozen snapshots. Use a local BGE small Chinese ONNX model and its tokenizer."""

import argparse
import hashlib
import json
import re
import statistics
import sys
import time
from pathlib import Path

import numpy as np
import onnxruntime as ort
from mneme_compare import CASES
from okf_retrieval import core
from tokenizers import Tokenizer

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("root", type=Path)
parser.add_argument("model", type=Path)
args = parser.parse_args()
root = args.root.resolve()
if not core.is_v03(root):
    raise ValueError("expected a shadow OKF 0.3 bundle")
if not args.model.is_dir():
    raise ValueError("expected a local model directory")
core.sync_index(root)
cases = [(q, new) for q, _, new in CASES] + [
    (
        "那个专门给客户另辟的南方电网代码副本还在吗",
        "projects/datgs/workspaces/nanwang.md",
    ),
    ("少坤把哪台电脑叫作松风", "devices/songfeng.md"),
    ("我们自己开发的桌面工作台代码和管家是不是同一个库", "projects/agent-yard.md"),
    ("水华识别模型训练和网站运行在同一份代码里吗", "projects/cyanobacteria.md"),
    ("客户写研究报告的网页开在哪个端口", "projects/datgs/deployments/policy.md"),
    ("实验室那台跑藻类模型的机器", "devices/r740.md"),
    ("AI4SS 5000 5006", "projects/datgs/deployments/ai4ss.md"),
    ("昨日我和父亲吃了什么", None),
]
items = []
for q, target in cases:
    start = time.monotonic()
    hits = core.query_index(
        root, q, limit=12, active_prefixes=("semantic", "episodic")
    )["results"]
    items.append(
        [
            q,
            "semantic/entities/" + target if target else None,
            [(h["path"], h["scores"]["lexical"]) for h in hits],
            time.monotonic() - start,
        ]
    )
docs = []
with core.connect(core.runtime_paths(root)[1], read_only=True) as db:
    for r in db.execute(
        "SELECT path,title,description,stale_after FROM documents WHERE status='stable' and (path like 'semantic/%' or path like 'episodic/%') order by path"
    ):
        if core.is_stale(r["stale_after"], v03=True):
            continue
        path = r["path"]
        text = (root / path).read_text()
        heading = " ".join(re.findall("(?m)^#+ (.+)$", text)[:4])
        excerpt = core.plain_markdown(text.split("\n---\n", 1)[-1])[:170]
        passage = " ".join((r["title"], r["description"], heading, excerpt))
        docs.append((path, passage, hashlib.sha256(passage.encode()).hexdigest()))

tok = Tokenizer.from_file(str(args.model / "tokenizer.json"))
tok.enable_truncation(max_length=256)
tok.enable_padding()
options = ort.SessionOptions()
options.intra_op_num_threads = 3
session = ort.InferenceSession(
    str(args.model / "model.onnx"),
    sess_options=options,
    providers=["CPUExecutionProvider"],
)


def encode(strings):
    tokens = tok.encode_batch(strings)
    features = {
        k: np.array([getattr(t, field) for t in tokens], dtype=np.int64)
        for k, field in [
            ("input_ids", "ids"),
            ("attention_mask", "attention_mask"),
            ("token_type_ids", "type_ids"),
        ]
    }
    vectors = session.run(
        None, {arg.name: features[arg.name] for arg in session.get_inputs()}
    )[0][:, 0, :]
    return vectors / np.linalg.norm(vectors, axis=1, keepdims=True)


start = time.monotonic()
matrix = np.concatenate(
    [encode([t for _, t, _ in docs[i : i + 8]]) for i in range(0, len(docs), 8)]
)
print("index", time.monotonic() - start, matrix.shape, matrix.nbytes, file=sys.stderr)
rows = []
for q, goal, results, sec in items:
    start = time.monotonic()
    scores = matrix @ encode(["为这个句子生成表示以用于检索相关文章：" + q])[0]
    semantic = [docs[i][0] for i in np.argsort(-scores)[:12]]
    elapsed = time.monotonic() - start
    lexical = [p for p, s in results]
    ranks = {}
    for group in [lexical, semantic]:
        for i, path in enumerate(group):
            ranks[path] = ranks.get(path, 0) + 1 / (60 + i + 1)
    mixed = sorted(ranks, key=ranks.get, reverse=True)
    orders = [
        l.index(goal) + 1 if goal in l else None for l in [lexical, semantic, mixed]
    ]

    rows.append(
        {
            "query": q,
            "goal": goal,
            "ranks": orders,
            "lexical": lexical[:3],
            "semantic": semantic[:3],
            "mixed": mixed[:3],
            "seconds": elapsed,
            "lexical_seconds": sec,
        }
    )
for case, item in zip(rows, items, strict=True):
    locked = bool(item[2] and item[2][0][1] >= 0.75)
    candidates = (
        case["lexical"]
        if locked
        else list(
            dict.fromkeys(case["lexical"][:1] + case["semantic"] + case["lexical"])
        )[:3]
    )
    case["supplement"] = candidates
    case["locked"] = locked
    case["ranks"].append(
        candidates.index(case["goal"]) + 1 if case["goal"] in candidates else None
    )

print(
    [
        sum(bool(x["goal"] and x["ranks"][i] and x["ranks"][i] <= 3) for x in rows)
        for i in range(4)
    ],
    statistics.median(x["seconds"] for x in rows),
    file=sys.stderr,
)
print(json.dumps(rows, ensure_ascii=False, indent=2))
