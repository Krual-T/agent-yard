"""Build an isolated, reversible Mneme preview. Run with the okf-retrieval environment."""

import argparse
import hashlib
import io
import json
import posixpath
import re
import subprocess
import tarfile
from collections import Counter
from pathlib import Path
from urllib.parse import quote, unquote

from okf_retrieval import core, okf03

PREFIXES = {
    "people": "semantic/entities/people",
    "projects": "semantic/entities/projects",
    "infrastructure": "semantic/entities/infrastructure",
    "life": "semantic/entities/life",
    "ideas": "semantic/concepts/ideas",
    "topics": "semantic/concepts",
    "sources": "semantic/entities/sources",
    "decisions": "semantic/methods/decisions",
    "journal": "episodic",
    "identity": "semantic/entities/identity",
}
FIELD = re.compile(
    r"""(?m)^([ \t]*(?:-[ \t]+)?(?:resource|computation|superseded_by):[ \t]*)(["']?)([^\n]+?)\2[ \t]*$"""
)
LINK = re.compile(
    r"""(?m)(?:\]\([ \t]*|^ {0,3}\[[^\]\n]+\]:[ \t]*)(?:<([^>\n]+)>|([^\s)]+))"""
)
INLINE = re.compile(r"(\x60+).*?\1", re.DOTALL)


def destination(path):
    if Path(path).name == "AGENTS.md":
        return "archive/wiki-rules/" + posixpath.join(
            posixpath.dirname(path), "maintenance.md"
        )
    if path == "projects/cyanobacteria/classification.md":
        return "semantic/entities/projects/cyanobacteria/classification/overview.md"
    if path == "identity/tang-shaokun.md":
        return "semantic/entities/you.md"
    if path.startswith("projects/archive/"):
        return "archive/projects/" + path.removeprefix("projects/archive/")
    if path.startswith("journal/"):
        event = re.fullmatch(r"journal/([^/]+)/(\d{4}/\d\d/\d\d)/(.+)", path)
        if event:
            group, day, tail = event.groups()
            return f"episodic/{day}/{group}/{tail}"
    group, _, tail = path.partition("/")
    return PREFIXES[group] + "/" + tail if tail else "semantic/entities/" + path


def relocate(raw, source, mapping, revision, tracked, historical=None):
    """Patch destinations only. Any disagreement with the parsed link graph blocks release."""
    issues = set()

    def target(value):
        if not value or value.startswith(("#", "//")) or re.match(r"^[\w+.-]+:", value):
            return value
        path = re.split("[?#]", value, maxsplit=1)[0]
        tail = value[len(path) :]
        local = unquote(path)
        if local.startswith("/home/Shaokun.Tang/Projects/LifeKernel/wiki/"):
            local = "/" + local.split("/LifeKernel/wiki/", 1)[1]
        base = posixpath.dirname(source)
        original = posixpath.normpath(posixpath.join(base, local)).lstrip("/")
        if original in mapping:
            return okf03.uri(mapping[original]) + tail
        if original + "/index.md" in mapping:
            return okf03.uri(mapping[original + "/index.md"]) + tail
        if original.startswith("../"):
            outside = original[3:]
            if outside in tracked:
                return f"git://lifekernel/{revision}/" + quote(outside) + tail
            if historical and outside in historical:
                return (
                    f"git://lifekernel/{historical[outside]}/" + quote(outside) + tail
                )
        issues.add("check original reference: " + value)
        return value

    head = core.FRONTMATTER_RE.match(raw)
    offset = head.end() if head else 0

    def field(m):
        before, delimiter, value = m.groups()
        return before + delimiter + target(value) + delimiter

    header = FIELD.sub(field, raw[:offset])
    body = raw[offset:]
    lines = body.splitlines(keepends=True)
    for token in okf03.MARKDOWN.parse(body):
        if token.type in ("fence", "code_block", "html_block") and token.map:
            for i in range(*token.map):
                lines[i] = " " * len(lines[i])
    mask = INLINE.sub(lambda m: " " * len(m[0]), "".join(lines))
    patches = []
    for match in LINK.finditer(mask):
        i, j = match.span(1 if match[1] else 2)
        patches.append((i, j, target(body[i:j])))
    for i, j, replacement in reversed(patches):
        body = body[:i] + replacement + body[j:]
    migrated = header + body

    def refs(text):
        try:
            info, content = okf03.read(text)
        except okf03.Asset:
            info, content = {}, text
        values = [(loc, value) for value, loc, _ in okf03.references(info, content)]
        for tok in okf03.MARKDOWN.parse(content):
            for child in tok.children or ():
                if child.type == "image":
                    values.append(("image", child.attrGet("src")))
        return values

    expected = [(loc, target(v)) for loc, v in refs(raw)]
    actual = refs(migrated)
    if expected != actual:
        issues.add(
            "graph mismatch: "
            + str((Counter(expected) - Counter(actual)).most_common(3))
        )
    return migrated, sorted(issues)


def digest(data):
    return hashlib.sha256(data).hexdigest()


def build(repo, out):
    out = out.resolve()
    if out.exists() or any(out.is_relative_to(repo / d) for d in ("wiki", "memory")):
        raise ValueError("choose a new output directory outside wiki/ and memory/")
    revision = subprocess.check_output(
        ["git", "-C", repo, "rev-parse", "HEAD"], text=True
    ).strip()
    out.mkdir(mode=0o700, parents=True)
    preview = out / "B"
    tracked = set(
        subprocess.check_output(
            ["git", "-C", repo, "ls-tree", "-rz", "--name-only", revision]
        )
        .decode()
        .split("\0")
    )
    # Last snapshots before these paths were moved or removed. Never infer a current route.
    historical = {}
    for prefix, commit in [
        ("projects/codex-yard", "b490487e3140411c9dd2328c371e11b57057670a"),
        ("projects/agents-workbench", "0e8ed4599044f4035d4ade2a9d0f90ae366d988c"),
        (".agents/development.md", "be48e26e6e905d2317c4d4f7e5f8f56a3059ab36"),
    ]:
        files = subprocess.run(
            ["git", "-C", repo, "ls-tree", "-rz", "--name-only", commit, "--", prefix],
            capture_output=True,
            check=False,
        )
        if files.returncode == 0:
            historical.update(
                {name: commit for name in files.stdout.decode().split("\0") if name}
            )
    archive = subprocess.check_output(
        ["git", "-C", repo, "archive", revision, "wiki", "memory"]
    )
    with tarfile.open(fileobj=io.BytesIO(archive)) as tar:
        if any(not (item.isfile() or item.isdir()) for item in tar):
            raise ValueError("unexpected link in source bundle")
        tar.extractall(out, filter="data")
    wiki = out / "A"
    (out / "wiki").rename(wiki)
    (out / "memory").rename(preview)
    with (preview / "index.md").open("a") as index:
        index.write("\n[原 Wiki 导航](/semantic/index.md)\n")
    files = [
        f
        for f in wiki.rglob("*")
        if f.is_file()
        and not f.is_symlink()
        and not any(p.startswith(".") for p in f.relative_to(wiki).parts)
    ]
    mapping = {}
    used = {
        p.relative_to(preview).as_posix() for p in preview.rglob("*") if p.is_file()
    }
    for f in sorted(files):
        src = f.relative_to(wiki).as_posix()
        dest = "semantic/index.md" if src == "index.md" else destination(src)
        if dest in used:
            raise ValueError(f"conflicting destination: {src} -> {dest}")
        used.add(dest)
        mapping[src] = dest
    records = []
    for src, dest in mapping.items():
        original = (wiki / src).read_bytes()
        kind = "asset"
        data = original
        issues = []
        if src.endswith(".md"):
            kind = "navigation" if Path(src).name in core.RESERVED_MARKDOWN else "page"
            raw = original.decode()
            if src == "index.md":
                raw = core.FRONTMATTER_RE.sub("", raw, count=1)
            relocated, issues = relocate(
                raw, src, mapping, revision, tracked, historical
            )
            data = relocated.encode()
            if re.findall(r"s3://[^\s)]+", raw) != re.findall(
                r"s3://[^\s)]+", relocated
            ):
                raise ValueError(f"changed RustFS pointer: {src}")
        path = preview / dest
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(data)
        records.append(
            {
                "source": src,
                "target": dest,
                "kind": kind,
                "original": digest(original),
                "migrated": digest(data),
                "issues": issues,
                "review": "pending" if kind == "page" else kind,
            }
        )
    (out / "manifest.json").write_text(
        json.dumps(
            {"revision": revision, "files": records}, ensure_ascii=False, indent=2
        )
    )
    print(
        Counter(item["kind"] for item in records),
        sum(bool(i["issues"]) for i in records),
        "pages with references to review",
        flush=True,
    )
    result = core.validate_wiki(preview)
    (out / "validation.json").write_text(
        json.dumps(result, ensure_ascii=False, indent=2)
    )
    print(
        result["valid"],
        result["documents"],
        len(result["errors"]),
        len(result["warnings"]),
    )
    return result["valid"] and not any(
        issue.startswith("graph mismatch")
        for record in records
        for issue in record["issues"]
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("out", type=Path)
    args = parser.parse_args()
    raise SystemExit(
        0 if build(Path(__file__).resolve().parents[1], args.out.resolve()) else 1
    )
