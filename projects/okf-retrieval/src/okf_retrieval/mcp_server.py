"""Local stdio MCP access to a single authorized Mneme sample."""

import argparse
from pathlib import Path
from typing import Any, Literal

from . import core


def make_server(root: Path, *, writable: bool = False):
    from mcp.server.fastmcp import FastMCP
    from mcp.types import ToolAnnotations

    from .okf03 import uri

    if not root.is_absolute() or root.resolve(strict=True) != root or not core.is_v03(root):
        raise ValueError("supply the canonical absolute path of an OKF 0.3 bundle")
    server = FastMCP("mneme")
    read_only = ToolAnnotations(readOnlyHint=True, openWorldHint=False)

    def check_root() -> None:
        if root.resolve(strict=True) != root or not core.is_v03(root):
            raise ValueError("bundle location or format changed")

    @server.tool(annotations=read_only)
    def mneme_search(query: str, limit: int = 3, include_draft: bool = False,
                     scope: Literal["current", "semantic", "episodic", "archive"] = "current") -> dict[str, Any]:
        """Search current memories. Use include_draft for duplicate checks and archive for past evidence."""
        check_root()
        if not query.strip() or not 1 <= limit <= 20:
            raise ValueError("provide a search term and a limit from 1 to 20")
        active = ("semantic", "episodic") if scope == "current" else (scope,)
        history = scope == "archive"
        result = core.query_index(root, query, limit=limit,
                                  active_prefixes=() if history else active,
                                  path_prefix="archive" if history else None,
                                  include_deprecated=history, include_draft=history or include_draft)
        fields = ("title", "description", "type", "status", "governance", "matched")
        hits = [dict({key: hit[key] for key in fields}, path=uri(hit["path"])) for hit in result["results"]]
        return {"results": hits, "warnings": result["warnings"]}

    @server.tool(annotations=read_only)
    def mneme_read_page(path: str, level: Literal["l0", "l1", "l2"] = "l2") -> dict[str, Any]:
        """Use a bundle path starting with /, e.g. /semantic/entities/you.md. Includes historical evidence. l2 returns the original page."""
        check_root()
        result = core.get_document(root, path, level)
        result["path"] = uri(result["path"])
        return result

    @server.tool(annotations=read_only)
    def mneme_backlinks(path: str) -> dict[str, Any]:
        """List incoming references from concepts across this bundle, including historical pages."""
        check_root()
        return core.backlinks(root, path)

    if writable:
        from . import changes
        changes.recover(root)

        @server.tool(annotations=ToolAnnotations(readOnlyHint=False, destructiveHint=True, openWorldHint=False))
        def mneme_save_pages(edits: list[changes.PageEdit]) -> dict[str, Any]:
            """Save complete pages together. Every path must start with /, e.g. /episodic/2026/12/15.md. Use the mneme_read_page revision as expected, null to create."""
            check_root()
            return changes.save_pages(root, edits)

    return server


def main() -> None:
    parser = argparse.ArgumentParser(prog="mneme-mcp")
    parser.add_argument("--root", type=Path, required=True, help="absolute path of one authorized bundle")
    parser.add_argument("--writable", action="store_true", help="enable reviewed batch edits and recovery")
    args = parser.parse_args()
    try:
        server = make_server(args.root, writable=args.writable)
    except ModuleNotFoundError as exc:
        parser.error(f"{exc}. Install wiki-retrieval[mcp] or use uv run --extra mcp")
    except (OSError, ValueError) as exc:
        parser.error(str(exc))
    server.run(transport="stdio")


if __name__ == "__main__":
    main()
