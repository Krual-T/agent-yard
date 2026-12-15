"""Exercise a reversible, isolated cutover with an audited page and a simulated late edit."""

import argparse
import json
import shutil
import tempfile
from pathlib import Path

from mneme_shadow import digest
from mneme_verify import verify
from okf_retrieval import core, okf03
from okf_retrieval.changes import PageEdit, save_pages


def switch(pointer, name):
    temp = pointer.with_suffix(".next")
    temp.write_text(name)
    temp.replace(pointer)


def retreat(pointer, package, expected):
    # Both writers must already be stopped.
    if inventory(package) != expected:
        raise ValueError("reconcile changes in new package before rollback")
    switch(pointer, "wiki")


def inventory(root):
    return {
        p.relative_to(root).as_posix(): digest(p.read_bytes())
        for p in root.rglob("*")
        if p.is_file() and ".okf" not in p.relative_to(root).parts
    }


def rehearse(repo, shadow, source, query):
    report = verify(repo, shadow)
    if (
        report["errors"]
        or report["restore_errors"]
        or source not in report["accepted"]
        or source in report["issues"]
        or source in report["drift"]
    ):
        raise ValueError("unverified source or inconsistent baseline")
    manifest = json.loads((shadow / "manifest.json").read_text())
    target = next(x["target"] for x in manifest["files"] if x["source"] == source)
    with tempfile.TemporaryDirectory() as tmp:
        folder = Path(tmp)
        pointer = folder / "writer"
        for name, snap in (("wiki", "A"), ("memory", "C")):
            shutil.copytree(
                shadow / snap, folder / name, ignore=shutil.ignore_patterns(".okf")
            )
        package = folder / "memory"
        old = inventory(folder / "wiki")
        baseline = inventory(package)
        hits = []

        def probe(expected):
            root = folder / pointer.read_text()
            prefixes = ("semantic", "episodic") if root == package else ()
            paths = [
                x["path"]
                for x in core.query_index(
                    root, query, limit=3, active_prefixes=prefixes
                )["results"]
            ]
            if expected not in paths:
                raise ValueError((expected, paths))
            hits.append({"writer": root.name, "rank": paths.index(expected) + 1})

        switch(pointer, "wiki")
        probe(source)
        switch(pointer, "memory")
        probe(target)
        uri = okf03.uri(target)
        page = core.get_document(package, uri, "l2")
        late = page["content"] + "\nMNEME_REHEARSAL_ONLY\n"
        save_pages(package, [PageEdit(uri, late, page["revision"])])
        try:
            retreat(pointer, package, baseline)
        except ValueError:
            if (
                pointer.read_text() != "memory"
                or (package / target).read_text() != late
            ):
                raise RuntimeError("late edit lost")
        else:
            raise RuntimeError("rollback accepted unsynchronized edit")
        # Only undo our own marker in this private copy, using its exact expected hash.
        save_pages(package, [PageEdit(uri, page["content"], digest(late.encode()))])
        retreat(pointer, package, baseline)
        probe(source)
        if old != inventory(folder / "wiki"):
            raise RuntimeError("originals changed")
        return {
            "revision": manifest["revision"],
            "source": source,
            "target": target,
            "query": query,
            "hits": hits,
            "blocked_late_edit": True,
            "originals": len(old),
            "candidate_files": len(baseline),
        }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("shadow", type=Path)
    parser.add_argument("--repo", type=Path, default=Path.cwd())
    parser.add_argument("--source", required=True)
    parser.add_argument("--query", required=True)
    args = parser.parse_args()
    print(
        json.dumps(
            rehearse(args.repo, args.shadow, args.source, args.query),
            ensure_ascii=False,
            indent=2,
        )
    )
