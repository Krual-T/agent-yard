"""List cross-batch references on a verified preview, without publishing pages."""

import argparse
import json
from collections import defaultdict
from pathlib import Path
from urllib.parse import urlsplit

from mneme_verify import verify
from okf_retrieval import okf03


def links(root, target):
    raw = (root / target).read_text()
    try:
        header, body = okf03.read(raw)
    except okf03.Asset:
        header, body = {}, raw
    refs = [v for v, _, _ in okf03.references(header, body)]
    refs.extend(
        child.attrGet("src")
        for t in okf03.MARKDOWN.parse(body)
        for child in t.children or ()
        if child.type == "image"
    )
    for value in refs:
        if not value or urlsplit(value).scheme or value.startswith("//"):
            continue
        try:
            yield okf03.resolve(root, target, value)[0]
        except ValueError:
            yield "unresolved:" + value


def scope(root, records, report, seeds):
    if report["errors"] or report["restore_errors"]:
        raise ValueError("inconsistent preview")
    mapping = {r["target"]: r["source"] for r in records}
    eligible = set(report["accepted"]) - set(report["issues"]) - set(report["drift"])
    selected = set(seeds) if seeds else eligible
    if not selected <= set(mapping.values()):
        raise ValueError("supply original paths")
    outgoing, incoming = defaultdict(set), defaultdict(set)
    for target, src in mapping.items():
        if not target.endswith(".md"):
            continue
        for link in links(root, target):
            if link in mapping:
                other = mapping[link]
                outgoing[src].add(other)
                incoming[other].add(src)
            elif link.startswith("unresolved:") or not (root / link).is_file():
                outgoing[src].add(link)
    group = selected & eligible
    # Keep cycles whose members have no dependencies outside the set.
    closed = set(group)
    blocked = [s for s in group if outgoing[s] - group]
    while blocked:
        page = blocked.pop()
        if page in closed:
            closed.remove(page)
            blocked.extend(incoming[page] & closed)
    return {
        "closed": sorted(closed),
        "incoming_to_closed": {
            s: sorted(incoming[s] - closed)
            for s in sorted(closed)
            if incoming[s] - closed
        },
        "requested": sorted(selected),
        "excluded": sorted(selected - eligible),
        "included": sorted(group),
        "outgoing": {
            s: sorted(outgoing[s] - group) for s in sorted(group) if outgoing[s] - group
        },
        "incoming": {
            s: sorted(incoming[s] - group) for s in sorted(group) if incoming[s] - group
        },
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("shadow", type=Path)
    parser.add_argument(
        "--repo", type=Path, default=Path(__file__).resolve().parents[1]
    )
    parser.add_argument("--source", action="append")
    args = parser.parse_args()
    report = verify(args.repo.resolve(), args.shadow.resolve())
    records = json.loads((args.shadow / "manifest.json").read_text())["files"]
    result = scope(args.shadow.resolve() / "C", records, report, args.source)
    print(json.dumps(result, ensure_ascii=False, indent=2))
