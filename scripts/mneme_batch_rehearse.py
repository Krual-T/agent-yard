"""Rehearse old Wiki entry points and append-only rollback in temporary copies."""

import argparse
import json
import posixpath
import shutil
import tempfile
from pathlib import Path
from urllib.parse import quote, unquote

from mneme_rehearse import inventory
from mneme_scope import links, scope
from mneme_verify import verify
from okf_retrieval import core, okf03
from okf_retrieval.changes import PageEdit, save_pages


def redirect(src, target, title):
    path = posixpath.relpath("memory/" + target, "wiki/" + posixpath.dirname(src))
    return (
        "---\ntype: Note\ntitle: "
        + json.dumps(title, ensure_ascii=False)
        + "\ndescription: 正文已迁入 Mneme，请在新页维护。\nstatus: stable\n---\n\n"
        f"# {title}\n\n[打开 Mneme 正文]({quote(path)})\n"
    )


def append_back(original, migrated, current, stub, expected):
    if stub != expected or not current.startswith(migrated):
        raise ValueError("preserve both versions for manual reconciliation")
    suffix = current[len(migrated) :]
    if suffix and not suffix.startswith("\n"):
        raise ValueError("non-line append")
    return original + suffix


def first(root, title, expected):
    hits = core.query_index(root, title, limit=3)["results"]
    if not hits or hits[0]["path"] != expected:
        raise ValueError(f"title miss: {expected}")


def rehearse(repo, shadow, sources):
    if not sources:
        raise ValueError("select at least one page")
    report = verify(repo, shadow)
    data = json.loads((shadow / "manifest.json").read_text())
    plan = scope(shadow / "C", data["files"], report, sources)
    if sorted(set(sources)) != plan["closed"]:
        raise ValueError("unresolved batch dependencies")
    targets = {
        r["source"]: r["target"] for r in data["files"] if r["source"] in sources
    }
    with tempfile.TemporaryDirectory() as temp:
        base = Path(temp)
        wiki, package = base / "wiki", base / "memory"
        for source, dest in [(shadow / "A", wiki), (repo / "memory", package)]:
            shutil.copytree(
                source, dest, ignore=shutil.ignore_patterns(".okf"), symlinks=True
            )
            if any(p.is_symlink() for p in dest.rglob("*")):
                raise ValueError("unexpected symlink")
        original = inventory(wiki)
        stubs = {}
        titles = {}
        for src, target in targets.items():
            dest = package / target
            if dest.exists():
                raise ValueError("occupied target: " + target)
            dest.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(shadow / "C" / target, dest)
            title = okf03.read(dest.read_text())[0]["title"]
            titles[src] = title
            stubs[src] = redirect(src, target, title)
            (wiki / src).write_text(stubs[src])
        incoming = 0
        for src, refs in plan["incoming_to_closed"].items():
            for ref in refs:
                if ref in report["drift"] or src not in links(wiki, ref):
                    raise ValueError("check old inbound link: " + ref)
                incoming += 1
        edits = []
        for src, target in targets.items():
            first(wiki, titles[src], src)
            first(package, titles[src], target)
            raw = core.get_document(wiki, src, "l2")["content"]
            header, body = okf03.read(raw)
            (value,) = [v for v, _, _ in okf03.references(header, body)]
            if (wiki / src).parent.joinpath(unquote(value)).resolve(
                strict=True
            ) != package / target:
                raise ValueError("incorrect pointer")
            uri = okf03.uri(target)
            page = core.get_document(package, uri, "l2")
            edits.append(
                PageEdit(
                    uri, page["content"] + "\nMNEME_REHEARSAL_ONLY\n", page["revision"]
                )
            )
        save_pages(package, edits)
        for src, target in targets.items():
            restored = append_back(
                (shadow / "A" / src).read_text(),
                (shadow / "C" / target).read_text(),
                (package / target).read_text(),
                (wiki / src).read_text(),
                stubs[src],
            )
            (wiki / src).write_text(restored)
        for src in targets:
            first(wiki, titles[src], src)
            if (
                core.get_document(wiki, src, "l2")["content"]
                != (shadow / "A" / src).read_text() + "\nMNEME_REHEARSAL_ONLY\n"
            ):
                raise ValueError("unsynchronized rollback")
        after = inventory(wiki)
        if {
            s for s in original.keys() | after.keys() if after.get(s) != original.get(s)
        } != set(targets):
            raise ValueError("unrelated page changed")
        return {
            "revision": data["revision"],
            "titles_and_pointers": targets,
            "inbound_pairs": incoming,
            "appends_recovered": len(edits),
            "other_files_unchanged": len(original) - len(targets),
        }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("shadow", type=Path)
    parser.add_argument("--repo", type=Path, default=Path.cwd())
    parser.add_argument("--source", action="append", required=True)
    args = parser.parse_args()
    print(
        json.dumps(
            rehearse(args.repo.resolve(), args.shadow.resolve(), args.source),
            ensure_ascii=False,
            indent=2,
        )
    )
