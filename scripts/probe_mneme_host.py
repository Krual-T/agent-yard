"""Run from the repo root in an MCP-enabled Python 3.14 environment. OUT points to a private scratch directory."""

import json
import os
import pathlib
import subprocess
import sys
import tempfile
import threading
import uuid
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

project = pathlib.Path.cwd() / "projects/okf-retrieval"
base = pathlib.Path(os.environ["OUT"]).resolve()
d = pathlib.Path(tempfile.mkdtemp(dir=base, prefix="probe-"))
cwd = d / "work"
cwd.mkdir()
home = d / "home"
home.mkdir()
env = {
    "HOME": str(home),
    "CODEX_HOME": str(home),
    "PATH": os.environ["PATH"],
    "LANG": "C.UTF-8",
    "NO_PROXY": "*",
}
subprocess.run(["git", "init", "-q", str(cwd)], env=env, check=True)
bundle = d / "memory"
(bundle / "semantic").mkdir(parents=True)
(bundle / "index.md").write_text('---\nokf_version: "0.3"\n---\n')
env["PYTHONPATH"] = str(project / "src")
(bundle / "semantic/entities").mkdir()
(bundle / "semantic/entities/self.md").write_text(
    "---\ntype: Person\ntitle: MNEME_START\nverified: {by: 'human:tester', at: 2026-12-01}\n---\n"
)
requests = []


class Local(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def do_POST(self):
        n = int(self.headers["content-length"])
        body = self.rfile.read(n)
        if self.headers.get("content-encoding") == "zstd":
            from compression import zstd

            body = zstd.decompress(body)
        q = json.loads(body)
        msgs = [
            (s.get("role", ""), str(s.get("content", ""))) for s in q.get("input", [])
        ]
        rec = {
            "markers": [
                [r, word]
                for r, val in msgs
                for word in ["MNEME_START", "WED_31", "FRI_42"]
                if word in val
            ],
            "mcp": "mneme" in json.dumps(q.get("tools", [])),
            "input_count": len(msgs),
        }
        requests.append(rec)
        tools = [t for t in q.get("tools", []) if "mneme" in json.dumps(t)]
        if len(requests) == 1:
            print("tool", str(tools)[:480], flush=True)
        rec["received"] = [
            ("WED_31" in str(m), "FRI_42" in str(m))
            for m in q.get("input", [])
            if m.get("type") == "function_call_output"
        ]

        self.send_response(200)
        self.send_header("Content-Type", "text/event-stream")
        self.end_headers()
        rid = "resp_" + uuid.uuid4().hex
        item = {
            "type": "message",
            "role": "assistant",
            "id": "msg_1",
            "status": "completed",
            "content": [{"type": "output_text", "text": "ok"}],
        }
        if tools and not rec["received"] and len(requests) == 1:
            tool = tools[0]
            sub = tool.get("tools", tools)
            search = next((t for t in sub if "search" in t.get("name", "")), None)
            if search:
                item = {
                    "type": "function_call",
                    "name": search["name"],
                    "call_id": "call_234",
                    "id": "fc_234",
                    "arguments": json.dumps({"query": "答辩安排"}),
                    "status": "completed",
                }
                if "tools" in tool:
                    item["namespace"] = tool["name"]
                print("test call", item, flush=True)
        events = [
            {
                "type": "response.created",
                "response": {"id": rid, "status": "in_progress"},
            },
            {"type": "response.output_item.done", "output_index": 0, "item": item},
            {
                "type": "response.completed",
                "response": {"id": rid, "status": "completed", "output": [item]},
            },
        ]
        for e in events:
            self.wfile.write(
                ("event: " + e["type"] + "\ndata: " + json.dumps(e) + "\n\n").encode()
            )


server = ThreadingHTTPServer(("127.0.0.1", 0), Local)
threading.Thread(target=server.serve_forever, daemon=True).start()
(home / "config.toml").write_text(f'''model="gpt-5.4"
model_provider="localtest"
[model_providers.localtest]
name="LocalTest"
base_url="http://127.0.0.1:{server.server_port}/v1"
wire_api="responses"
request_max_retries=0
stream_max_retries=0
[mcp_servers.mneme]
command="{sys.executable}"
args=["-m","okf_retrieval.mcp_server","--root", "{bundle}"]
required=true
''')
(home / "hooks.json").write_text(
    json.dumps(
        {
            "hooks": {
                evt: [
                    {
                        "hooks": [
                            {
                                "type": "command",
                                "command": f"{sys.executable} -m okf_retrieval.context --root {bundle} --workspace {cwd}",
                            }
                        ]
                    }
                ]
                for evt in ["SessionStart", "UserPromptSubmit"]
            }
        }
    )
)
print("isolation", d.name, flush=True)
import signal

signal.alarm(75)


def send(msg):
    proc.stdin.write(json.dumps(msg, ensure_ascii=False) + "\n")
    proc.stdin.flush()


def read():
    line = proc.stdout.readline()
    if not line:
        raise RuntimeError("EOF " + (d / "err.log").read_text()[-500:])
    data = json.loads(line)
    if "error" in data:
        raise RuntimeError(str(data)[:900])
    return data


def req(name, opts, i):
    send({"method": name, "params": opts, "id": i})
    while True:
        m = read()
        if m.get("id") == i:
            return m["result"]


def start():
    global proc
    proc = subprocess.Popen(
        ["codex", "app-server", "--listen", "stdio://"],
        cwd=cwd,
        env=env,
        stdin=subprocess.PIPE,
        stdout=subprocess.PIPE,
        stderr=(d / "err.log").open("a"),
        text=True,
    )
    req(
        "initialize",
        {
            "clientInfo": {"name": "mneme_test", "version": "0.1"},
            "capabilities": {"experimentalApi": True},
        },
        1,
    )
    send({"method": "initialized", "params": {}})


def close():
    proc.stdin.close()
    try:
        proc.wait(timeout=4)
    except subprocess.TimeoutExpired:
        proc.terminate()
        proc.wait()


start()
try:
    h = req("hooks/list", {"cwds": [str(cwd)]}, 2)
    print("hooks", str(h)[:510], flush=True)
    hooks = h["data"][0]["hooks"]
    for entry in hooks:
        if (
            entry["sourcePath"] == str(home / "hooks.json")
            and entry["eventName"]
            in ("sessionStart", "userPromptSubmit", "SessionStart", "UserPromptSubmit")
            and not entry["isManaged"]
        ):
            with (home / "config.toml").open("a") as f:
                f.write(
                    f'''\n[hooks.state."{entry["key"]}"]\ntrusted_hash = "{entry["currentHash"]}"\n'''
                )
finally:
    close()
start()
try:
    resp = req(
        "thread/start",
        {"cwd": str(cwd), "approvalPolicy": "never", "sandbox": "read-only"},
        3,
    )
    tid = resp["thread"]["id"]
    second = req(
        "thread/start",
        {"cwd": str(cwd), "approvalPolicy": "never", "sandbox": "read-only"},
        9,
    )["thread"]["id"]
    for i, marker in enumerate(["WED_31", "FRI_42", "FRI_42"]):
        (bundle / "semantic/meeting.md").write_text(
            f"---\ntype: Meeting\ntitle: 答辩安排\ndescription: {marker}\nverified: {{by: human:tester, at: 2026-12-01}}\n---\n"
        )
        req(
            "turn/start",
            {
                "threadId": second if i == 1 else tid,
                "input": [{"type": "text", "text": "答辩安排", "text_elements": []}],
            },
            4 + i,
        )
        while True:
            evt = read()
            if evt.get("method") == "turn/completed":
                print("turn", i, evt["params"]["turn"]["status"], flush=True)
                break
    print(requests)
    assert len(requests) == 4
    assert requests[1]["received"] == [(True, False)]
    assert ["developer", "MNEME_START"] in requests[0]["markers"]
    assert ["developer", "WED_31"] in requests[0]["markers"]
    assert ["developer", "FRI_42"] in requests[-1]["markers"] and [
        "developer",
        "FRI_42",
    ] in requests[-2]["markers"]
    (d / "call-result.json").write_text(json.dumps(requests, indent=2))
finally:
    close()
