#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.11"
# dependencies = ["numpy==2.3.4", "pillow==12.0.0", "scipy==1.18.1", "scikit-image==0.26.0"]
# ///
"""Serve a local, one-image-at-a-time human review queue."""

import argparse
import json
import mimetypes
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import re
import sys

import cyanobacteria_pipeline as pipeline


HTML = Path(__file__).with_name("cyanobacteria_review.html")
ASSET_KEYS = {"original", "groups", "proposal_a", "proposal_b", "scene", "scope"}
CHOICES = {"adopt_a": "producer", "adopt_b": "reviewer", "re_evaluate": "re_evaluate"}
MAX_BODY = 16 * 1024


def asset_url(job_id, key, index=None):
    if key == "cards":
        return f"/assets/{job_id}/cards/{index}"
    return f"/assets/{job_id}/{key}"


def public_item(item):
    if item is None:
        return None
    result = {key: value for key, value in item.items() if key != "assets"}
    assets = item.get("assets") or {}
    result["assets"] = {key: asset_url(item["job_id"], key) for key in ASSET_KEYS if assets.get(key)}
    result["assets"]["cards"] = [asset_url(item["job_id"], "cards", index)
                                  for index, _ in enumerate(assets.get("cards", []))]
    return result


def resolve_asset(run, job_id, key, index=None):
    item = pipeline.human_next(run)
    if item is None or int(item["job_id"]) != job_id:
        return None
    assets = item.get("assets") or {}
    if key == "cards":
        cards = assets.get("cards") or []
        if index is None or index < 0 or index >= len(cards):
            return None
        path = cards[index]
    elif key in ASSET_KEYS:
        path = assets.get(key)
    else:
        return None
    if not path:
        return None
    resolved = Path(path).resolve()
    return resolved if resolved.is_file() else None


def make_handler(run):
    class ReviewHandler(BaseHTTPRequestHandler):
        server_version = "CyanobacteriaReview/1"

        def log_message(self, format, *args):
            sys.stderr.write("review: " + format % args + "\n")

        def send_json(self, status, value):
            body = json.dumps(value, ensure_ascii=False, default=str).encode("utf-8")
            self.send_response(status)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.send_header("Cache-Control", "no-store")
            self.send_header("X-Content-Type-Options", "nosniff")
            self.end_headers()
            if self.command != "HEAD":
                self.wfile.write(body)

        def send_error_json(self, status, message):
            self.send_json(status, {"error": message})

        def do_GET(self):
            if self.path in ("/", "/index.html"):
                try:
                    body = HTML.read_bytes()
                except OSError:
                    return self.send_error_json(500, "Review page is unavailable")
                self.send_response(200)
                self.send_header("Content-Type", "text/html; charset=utf-8")
                self.send_header("Content-Length", str(len(body)))
                self.send_header("Cache-Control", "no-store")
                self.send_header("X-Content-Type-Options", "nosniff")
                self.end_headers()
                if self.command != "HEAD":
                    self.wfile.write(body)
                return
            if self.path == "/api/status":
                try:
                    return self.send_json(200, pipeline.human_status(run))
                except Exception as error:
                    return self.send_error_json(500, str(error))
            if self.path == "/api/review/next":
                try:
                    return self.send_json(200, {"item": public_item(pipeline.human_next(run))})
                except Exception as error:
                    return self.send_error_json(500, str(error))
            match = re.fullmatch(r"/assets/(\d+)/(original|groups|proposal_a|proposal_b|scene|scope)", self.path)
            card_match = re.fullmatch(r"/assets/(\d+)/cards/(\d+)", self.path)
            if match or card_match:
                job_id = int((match or card_match).group(1))
                key = match.group(2) if match else "cards"
                index = int(card_match.group(2)) if card_match else None
                path = resolve_asset(run, job_id, key, index)
                if path is None:
                    return self.send_error_json(404, "Asset is not available for the current review item")
                try:
                    size = path.stat().st_size
                    content_type = mimetypes.guess_type(path.name)[0] or "application/octet-stream"
                    self.send_response(200)
                    self.send_header("Content-Type", content_type)
                    self.send_header("Content-Length", str(size))
                    self.send_header("Cache-Control", "no-store")
                    self.send_header("X-Content-Type-Options", "nosniff")
                    self.end_headers()
                    if self.command != "HEAD":
                        with path.open("rb") as stream:
                            while chunk := stream.read(1024 * 1024):
                                self.wfile.write(chunk)
                except OSError:
                    return self.send_error_json(404, "Asset file could not be read")
                return
            self.send_error_json(404, "Not found")

        def do_HEAD(self):
            self.do_GET()

        def read_body(self):
            try:
                length = int(self.headers.get("Content-Length", "0"))
            except ValueError:
                raise ValueError("Invalid Content-Length")
            if length < 1 or length > MAX_BODY:
                raise ValueError("Request body must be between 1 byte and 16 KB")
            try:
                return json.loads(self.rfile.read(length))
            except (json.JSONDecodeError, UnicodeDecodeError) as error:
                raise ValueError("Request body must be valid JSON") from error

        def do_PUT(self):
            match = re.fullmatch(r"/api/settings/(producer_workers|reviewer_workers)", self.path)
            if not match:
                return self.send_error_json(404, "Not found")
            try:
                payload = self.read_body()
                value = payload.get("value") if isinstance(payload, dict) else None
                if type(value) is not int or not 0 <= value <= 16:
                    raise ValueError("Worker count must be an integer from 0 to 16")
                key = match.group(1)
                kwargs = {key: value}
                settings = pipeline.configure_workers(run, **kwargs)
                return self.send_json(200, {"settings": settings})
            except ValueError as error:
                return self.send_error_json(422, str(error))
            except Exception as error:
                return self.send_error_json(500, str(error))

        def do_POST(self):
            match = re.fullmatch(r"/api/review/(\d+)", self.path)
            if not match:
                return self.send_error_json(404, "Not found")
            try:
                payload = self.read_body()
                if not isinstance(payload, dict):
                    raise ValueError("Request body must be an object")
                choice = CHOICES.get(payload.get("decision"))
                note = payload.get("note", "")
                revision = payload.get("revision")
                if choice is None:
                    raise ValueError("Decision must be adopt_a, adopt_b, or re_evaluate")
                if not isinstance(note, str) or len(note) > 2000:
                    raise ValueError("Note must be text up to 2000 characters")
                if type(revision) is not int:
                    raise ValueError("Revision must be an integer")
                result = pipeline.human_decide(run, int(match.group(1)), choice, note, revision)
                return self.send_json(200, result)
            except ValueError as error:
                return self.send_error_json(409, str(error))
            except Exception as error:
                return self.send_error_json(500, str(error))

    return ReviewHandler


def serve(args):
    run = args.run.resolve()
    if not (run / "queue.sqlite3").is_file():
        raise ValueError(f"Run database not found: {run / 'queue.sqlite3'}")
    server = ThreadingHTTPServer(("127.0.0.1", args.port), make_handler(run))
    server.daemon_threads = True
    print(f"Review UI: http://127.0.0.1:{args.port}/", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="command", required=True)
    serve_command = commands.add_parser("serve", help="Serve the local human review UI")
    serve_command.add_argument("--run", type=Path, required=True)
    serve_command.add_argument("--port", type=int, default=8770)
    serve_command.set_defaults(action=serve)
    args = parser.parse_args()
    if not 1 <= args.port <= 65535:
        parser.error("--port must be between 1 and 65535")
    try:
        args.action(args)
    except ValueError as error:
        parser.exit(2, f"{error}\n")


if __name__ == "__main__":
    main()
