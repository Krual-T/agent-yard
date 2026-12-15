"""Verify A/B/C receipts, check for drift and reconstruct A from its recorded Git revision."""

import argparse
import json
import re
import subprocess
import tempfile
from pathlib import Path

from mneme_shadow import digest
from okf_retrieval import okf03


def restored(repo, revision, expected):
    if not re.fullmatch("[0-9a-f]{40}", revision):
        raise ValueError("invalid revision")
    with tempfile.TemporaryDirectory() as folder:
        root = Path(folder)
        with tempfile.NamedTemporaryFile() as index:
            import os

            env = dict(os.environ, GIT_INDEX_FILE=index.name)
            subprocess.run(
                ["git", "-C", repo, "read-tree", revision], env=env, check=True
            )
            subprocess.run(
                [
                    "git",
                    "-C",
                    repo,
                    "checkout-index",
                    "--prefix=" + folder + "/",
                    "--stdin",
                    "-z",
                ],
                input=b"".join(("wiki/" + s).encode() + b"\0" for s in expected),
                env=env,
                check=True,
            )
        return [
            src
            for src, sha in expected.items()
            if digest((root / "wiki" / src).read_bytes()) != sha
        ]


def compare_page(before, after):
    h1, b1 = okf03.read(before)
    h2, b2 = okf03.read(after)
    for key in set(h1) | set(h2):
        if key not in ("description", "title", "generated") and h1.get(key) != h2.get(
            key
        ):
            return "metadata " + key
    if after != before and (
        h1.get("generated") == h2.get("generated")
        or not isinstance(h2.get("generated"), dict)
        or not h2["generated"].get("at")
    ):
        return "generation date"

    for key in ("title", "description"):
        for pattern in (r"\d+(?:[.]\d+)*%?", r"“[^”]*”", r"`[^`]*`", r"s3://[^\s)]+"):
            if re.findall(pattern, str(h1.get(key, ""))) != re.findall(
                pattern, str(h2.get(key, ""))
            ):
                return key + " " + pattern

    def refs(h, b):
        return [v for v, _, _ in okf03.references(h, b)]

    if refs(h1, b1) != refs(h2, b2):
        return "links"

    def literals(body):
        return [
            t.content
            for t in okf03.MARKDOWN.parse(body)
            for t in [t, *(t.children or [])]
            if t.type in ("code_inline", "code_block", "fence")
        ]

    if literals(b1) != literals(b2):
        return "code"
    for pattern in (
        r"(?m)^>.*",
        r"\d+(?:[.]\d+)*%?",
        r"(?m)^#+ .*",
        r"s3://[^\s)]+",
        r"“[^”]*”",
    ):
        if re.findall(pattern, b1) != re.findall(pattern, b2):
            return pattern
    return None


def replay(before, after, edits):
    """Every text change must be reproducible, including edits in the summary."""
    if not isinstance(edits, list):
        return "missing edit list"
    text = before
    for pair in edits:
        if (
            not isinstance(pair, list)
            or len(pair) != 2
            or not all(isinstance(v, str) for v in pair)
        ):
            return "invalid edit"
        old, new = pair
        if not old or text.count(old) != 1 or old == new:
            return "ambiguous edit"
        text = text.replace(old, new)

    def without_generation(raw):
        header, sep, body = raw.partition("\n---\n")
        if not header.startswith("---\n") or not sep:
            return raw
        return (
            re.sub(
                r"(?m)^generated:[^\n]*\n(?:  [^\n]*\n)*", "", header + "\n", count=1
            )
            + "---\n"
            + body
        )

    if without_generation(text) != without_generation(after):
        return "unlisted change"
    return None


def check_inventory(root, targets):
    # Trial pages and configuration carried over from memory/ must stay intact.
    def extras(package):
        files = {}
        for path in package.rglob("*"):
            rel = path.relative_to(package)
            if rel.parts[0] == ".okf" or rel.as_posix() in targets:
                continue
            if path.is_symlink():
                raise ValueError("unexpected link: " + str(rel))
            if path.is_file():
                files[rel.as_posix()] = digest(path.read_bytes())
        return files

    b, c = extras(root / "B"), extras(root / "C")
    return [
        [name, "outside manifest"]
        for name in sorted(b.keys() | c.keys())
        if b.get(name) != c.get(name)
    ]


def verify(repo, root):
    data = json.loads((root / "manifest.json").read_text())
    reviews = json.loads((root / "reviews.json").read_text())
    expected = {}
    report = {
        "revision": data["revision"],
        "pending": [],
        "accepted": [],
        "issues": [],
        "drift": [],
        "errors": check_inventory(root, {r["target"] for r in data["files"]}),
    }
    for r in data["files"]:
        src = r["source"]
        target = r["target"]
        if any(Path(s).is_absolute() or ".." in Path(s).parts for s in (src, target)):
            raise ValueError("unexpected path")
        expected[src] = r["original"]
        if r["issues"]:
            report["issues"].append(src)
        current = repo / "wiki" / src
        if (
            not current.is_file()
            or current.is_symlink()
            or digest(current.read_bytes()) != r["original"]
        ):
            report["drift"].append(src)
        b = root / "B" / target
        c = root / "C" / target
        if any(not f.is_file() or f.is_symlink() for f in (root / "A" / src, b, c)):
            report["errors"].append([src, "missing or linked file"])
            continue
        if (
            digest((root / "A" / src).read_bytes()) != r["original"]
            or digest(b.read_bytes()) != r["migrated"]
        ):
            report["errors"].append([src, "baseline"])
            continue
        changed = digest(c.read_bytes()) != r["migrated"]
        receipt = reviews.get(src)
        if not receipt:
            if changed:
                report["errors"].append([src, "unlogged edit"])
            if r["kind"] == "page":
                report["pending"].append(src)
            continue
        if (
            receipt["source_hash"] != r["original"]
            or receipt["before"] != r["migrated"]
            or receipt["after"] != digest(c.read_bytes())
            or not receipt["note"].strip()
        ):
            report["errors"].append([src, "receipt"])
            continue
        if r["kind"] != "page":
            report["errors"].append([src, "unexpected receipt"])
            continue
        before, after = b.read_text(), c.read_text()
        err = replay(before, after, receipt.get("diff"))
        if err or (changed and receipt["decision"] == "待核实"):
            report["errors"].append([src, err or "changed unresolved page"])
            continue
        if receipt["decision"] == "待核实":
            report["pending"].append(src)
            continue
        if receipt["decision"] != ("已改" if changed else "保留"):
            report["errors"].append([src, "decision"])
            continue
        err = compare_page(before, after)
        if err:
            report["errors"].append([src, err])
        else:
            report["accepted"].append(src)
    for path in (repo / "wiki").rglob("*"):
        src = path.relative_to(repo / "wiki").as_posix()
        if (
            path.is_file()
            and src not in expected
            and not any(p.startswith(".") for p in Path(src).parts)
        ):
            report["drift"].append(src)
    report["restore_errors"] = restored(repo, data["revision"], expected)
    report["restored"] = len(expected) - len(report["restore_errors"])
    return report


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("root", type=Path)
    parser.add_argument(
        "--repo", type=Path, default=Path(__file__).resolve().parents[1]
    )
    args = parser.parse_args()
    report = verify(args.repo.resolve(), args.root.resolve())
    print(json.dumps(report, ensure_ascii=False, indent=2))
    raise SystemExit(
        int(
            any(
                report[k]
                for k in ("restore_errors", "errors", "pending", "issues", "drift")
            )
        )
    )
