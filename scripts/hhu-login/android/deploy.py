# /// script
# requires-python = ">=3.11"
# dependencies = ["python-dotenv>=1.0,<2"]
# ///
"""Deploy/status/rollback Pad HHU login; keep private configuration on the device."""
import argparse
import base64
import io
import json
from pathlib import Path
import re
import shlex
import subprocess
import time
import tomllib
from urllib.parse import parse_qs, urlencode, urlsplit

BASE = "/data/adb/hhu-login"
PROGRAM = BASE + "/hhu-login"
MODULE = "/data/adb/modules/hhu_login"
VERSION = "1.1.0"
RULES = [
    ("HHU / startup", {"type": "event", "name": "runtime.ready"}),
    ("HHU / network", {"type": "event", "name": "network.default_changed"}),
    ("HHU / periodic", {"type": "interval", "every_ms": 60000}),
]
TERMINAL = {"completed", "succeeded", "failed", "cancelled", "canceled", "interrupted"}


class DeviceError(RuntimeError):
    pass


class Device:
    def __init__(self):
        self.ssh = ["ssh", "-o", "BatchMode=yes", "-o", "IdentityAgent=none",
                    "-o", "ConnectTimeout=8", "-o", "ServerAliveInterval=5",
                    "-o", "ServerAliveCountMax=2", "pad6"]
        raw = self.remote("cat .codex/config.toml")
        config = tomllib.loads(raw.decode())["mcp_servers"]["droidbridge"]
        if config["url"] != "http://127.0.0.1:8766/mcp":
            raise DeviceError("Unexpected local MCP address")
        self.headers = config["http_headers"]

    def remote(self, command, data=None, timeout=20):
        result = subprocess.run(self.ssh + [command], input=data, capture_output=True, timeout=timeout)
        if result.returncode:
            # Never include captured payloads, stderr, tokens or private portal URLs.
            raise DeviceError(f"SSH operation failed (exit {result.returncode})")
        return result.stdout

    def ssh_root(self, script, data=None, timeout=20):
        # Android mksh closes extra descriptors on exec; BusyBox ash preserves
        # the service's descriptor-based flock guards.
        command = "/data/adb/ksu/bin/busybox sh -c " + shlex.quote("set -eu\n" + script)
        return self.remote("su -c " + shlex.quote(command), data, timeout)

    def rpc(self, method, params, timeout=25):
        params = dict(params)
        params["_meta"] = {
                "io.modelcontextprotocol/protocolVersion": "2026-07-28",
                "io.modelcontextprotocol/clientInfo": {"name": "pad6-hhu", "version": "1.0.0"},
                "io.modelcontextprotocol/clientCapabilities": {},
        }
        body = {"jsonrpc": "2.0", "id": 1, "method": method, "params": params}
        headers = dict(self.headers)
        headers.update({"Content-Type": "application/json", "Accept": "application/json, text/event-stream",
                        "MCP-Protocol-Version": "2026-07-28", "Mcp-Method": method})
        if method == "tools/call":
            headers["Mcp-Name"] = params["name"]
        def quote(value):
            return '"' + value.replace("\\", "\\\\").replace('"', '\\"').replace("\n", "\\n").replace("\r", "\\r") + '"'
        config = "\n".join(["header = " + quote(k + ": " + v) for k, v in headers.items()]
                           + ["data = " + quote(json.dumps(body, separators=(",", ":")))]) + "\n"
        command = ("/system/bin/curl -q --silent --show-error --noproxy '*' --max-time " + str(timeout)
                   + " --include --config - http://127.0.0.1:8766/mcp")
        raw = self.remote(command, config.encode(), timeout + 10).decode(errors="replace")
        _, separator, payload = raw.partition("\r\n\r\n")
        if not separator:
            raise DeviceError("Missing MCP HTTP response")
        if payload.lstrip().startswith("{"):
            response = json.loads(payload)
        else:
            messages = [json.loads(line[6:]) for line in payload.splitlines() if line.startswith("data: ")]
            response = next((m for m in messages if "result" in m or "error" in m), {})
        if "error" in response:
            raise DeviceError("MCP protocol error " + str(response["error"].get("code")))
        return response.get("result", {})

    def tool(self, name, action, inputs, timeout=25):
        result = self.rpc("tools/call", {"name": name, "arguments": {"action": action, "input": inputs}}, timeout)
        content = result.get("structuredContent")
        if content is None:
            content = next((json.loads(b["text"]) for b in result.get("content", []) if b.get("type") == "text"), {})
        if result.get("isError") or ("code" in content and "operation" in content):
            raise DeviceError("MCP tool error " + str(content.get("code", "unknown")))
        return content

    def root(self, command, allowed=(0,), timeout_ms=10000):
        result = self.tool("command", "run", {"command": command, "run_as": "root",
                           "timeout_ms": timeout_ms, "max_output_bytes": 4096}, timeout=timeout_ms // 1000 + 8)
        if (result.get("state") not in ("completed", "failed") or result.get("exit_code") not in allowed
                or result.get("actual_run_as") != "root"):
            raise DeviceError(f"Root command failed (exit {result.get('exit_code')})")
        return result

    def write_json(self, file, value):
        if not file.startswith(BASE + "/"):
            raise DeviceError("Unexpected installation path")
        temporary = shlex.quote(file + ".pending")
        self.ssh_root(f"umask 077\ncat > {temporary}\nchmod 600 {temporary}\nmv {temporary} {shlex.quote(file)}",
                      json.dumps(value, ensure_ascii=False).encode())

    def receipt(self):
        data = json.loads(self.ssh_root("cat " + BASE + "/installation.json"))
        if data.get("version") not in ("1.0.0", VERSION) or not isinstance(data.get("automations"), list):
            raise DeviceError("Unexpected installation receipt")
        return data


def windows_credentials():
    # Read the existing installation, not source defaults. Base64 avoids console encoding changes.
    from dotenv import dotenv_values
    script = ("$ErrorActionPreference='Stop';$ProgressPreference='SilentlyContinue';"
              "[Convert]::ToBase64String([IO.File]::ReadAllBytes('C:\\Program Files\\HohaiAutoLogin\\.env'))")
    encoded = base64.b64encode(script.encode("utf-16le")).decode()
    result = subprocess.run(["ssh", "-o", "BatchMode=yes", "-o", "IdentityAgent=none", "-o", "ConnectTimeout=8",
                             "XiaoXin", "powershell.exe -NoProfile -NonInteractive -EncodedCommand " + encoded],
                            capture_output=True, timeout=20)
    if result.returncode:
        raise DeviceError("Cannot read existing Windows credential configuration")
    text = base64.b64decode(result.stdout.strip(), validate=True).decode("utf-8-sig")
    values = dotenv_values(stream=io.StringIO(text), interpolate=False)
    fields = {"ssid": "TARGET_SSID", "username": "PORTAL_USERNAME", "password": "PORTAL_PASSWORD", "service": "SERVICE_NAME"}
    config = {key: values.get(source) for key, source in fields.items()}
    if any(not isinstance(value, str) or not value for value in config.values()):
        raise DeviceError("Existing credential configuration is incomplete")
    if config["ssid"] != "Hohai University":
        raise DeviceError("Unexpected target SSID in existing configuration")
    return config


def current_account(device):
    """Read-only portal identity check. Raw session data stays in this process."""
    curl = ("/system/bin/curl -q -4 --noproxy '*' --interface wlan0 "
            "--resolve eportal.hhu.edu.cn:80:10.96.0.155 --connect-timeout 2 --max-time 5 --silent --show-error --fail ")
    raw = device.ssh_root(curl + "--location --max-redirs 4 --write-out '\\n%{url_effective}' http://10.96.0.155")
    address = urlsplit(raw.rsplit(b"\n", 1)[-1].decode().strip())
    if address.hostname not in ("10.96.0.155", "eportal.hhu.edu.cn") or address.path not in ("/eportal/success.jsp", "/eportal/./success.jsp"):
        return None
    index = parse_qs(address.query).get("userIndex", [""])[0]
    if not index:
        raise DeviceError("Authenticated Pad session has no identity reference")
    raw = device.ssh_root(curl + "--header 'Content-Type: application/x-www-form-urlencoded; charset=UTF-8' "
                          "--data-binary @- 'http://eportal.hhu.edu.cn/eportal/InterFace.do?method=getOnlineUserInfo'",
                          urlencode({"userIndex": index}).encode())
    info = json.loads(raw)
    wifi = device.ssh_root("/system/bin/cmd wifi status").decode(errors="replace")
    match = re.search(r"WifiInfo:.*?MAC: ([0-9a-fA-F:]{17})", wifi)
    actual_mac = match.group(1).replace(":", "").lower() if match else ""
    reported_mac = re.sub(r"[^0-9a-f]", "", str(info.get("userMac", "")).lower())
    if info.get("result") not in ("success", "wait") or info.get("userIndex") != index or not actual_mac or reported_mac != actual_mac:
        raise DeviceError("Current Pad portal identity could not be confirmed")
    return info.get("userId")


def stop_rules(device, records, allow_orphan=False):
    """Disable first, then cancel this installation's in-flight automation tasks."""
    orphans = []
    for record in records:
        current = device.tool("automation", "get", {"automation_id": record["automation_id"], "history_limit": 100})
        rule = current["automation"]
        if rule["enabled"]:
            device.tool("automation", "set_enabled", {"automation_id": rule["automation_id"], "expected_revision": rule["revision"], "enabled": False})
    for record in records:
        current = device.tool("automation", "get", {"automation_id": record["automation_id"], "history_limit": 100})
        for run in current.get("history", []):
            if run.get("state") in TERMINAL:
                continue
            if run.get("task_id"):
                task = device.tool("task_control", "get", {"task_id": run["task_id"]})
                if task.get("state") in TERMINAL:
                    continue
                device.tool("task_control", "cancel", {"task_id": run["task_id"]})
                for _ in range(20):
                    task = device.tool("task_control", "get", {"task_id": run["task_id"]})
                    if task.get("state") in TERMINAL:
                        break
                    time.sleep(0.5)
                else:
                    if not allow_orphan:
                        raise DeviceError("An automation task has not stopped")
                    # 0.5.8 can retain a running container after its command has
                    # exited. Leave that metadata intact, and prove this HHU
                    # installation has neither a process nor its login lock.
                    device.root(f'''if ps -A -o NAME | grep -qx hhu-login; then exit 1; fi
/data/adb/ksu/bin/busybox flock -n {BASE}/login.lock /data/adb/ksu/bin/busybox true''')
                    orphans.append(run["task_id"])
    return orphans


def rollback(device, records=None, remove_program=True):
    if records is None:
        receipt = device.receipt()
        if receipt["version"] == VERSION:
            restore(device, receipt["backup"])
            return {"restored_previous_installation": True, "private_state_retained": True}
        records = receipt["automations"]
    stop_rules(device, records)
    for record in records:
        rule = device.tool("automation", "get", {"automation_id": record["automation_id"]})["automation"]
        device.tool("automation", "delete", {"automation_id": rule["automation_id"], "expected_revision": rule["revision"]})
    if remove_program:
        # Keep root-only credentials/session for explicit owner-controlled deletion or reinstall.
        device.ssh_root("rm -f " + PROGRAM)
        device.write_json(BASE + "/installation.json", {"version": "1.0.0", "automations": [], "disabled": True})
    return {"rules_removed": len(records), "program_removed": remove_program, "private_state_retained": True}


def rule_states(device, records):
    return [{"automation_id": record["automation_id"], "name": record["name"],
             "enabled": device.tool("automation", "get", {"automation_id": record["automation_id"]})["automation"]["enabled"]}
            for record in records]


def restore_rules(device, records):
    for record in records:
        rule = device.tool("automation", "get", {"automation_id": record["automation_id"]})["automation"]
        if rule["enabled"] != record["enabled"]:
            device.tool("automation", "set_enabled", {"automation_id": rule["automation_id"],
                        "expected_revision": rule["revision"], "enabled": record["enabled"]})


def stop_service(device):
    device.ssh_root(f'''if [ -d {MODULE} ]; then
    test "$(sed -n 's/^id=//p' {MODULE}/module.prop)" = hhu_login
    touch {MODULE}/disable
    if [ -f {BASE}/supervisor.pid ]; then
        pid=$(cat {BASE}/supervisor.pid)
        case "$pid" in ''|*[!0-9]*) exit 1;; esac
        if [ -f /proc/$pid/cmdline ]; then
            case "$(tr '\\000' ' ' </proc/$pid/cmdline)" in
                *{MODULE}/service.sh*) kill -TERM "$pid";;
                *) exit 1;;
            esac
        fi
    fi
    exec 8>{BASE}/daemon.lock
    exec 9>{BASE}/service.lock
    n=0
    until /data/adb/ksu/bin/busybox flock -n 9 && /data/adb/ksu/bin/busybox flock -n 8; do
        n=$((n + 1))
        [ "$n" -lt 30 ] || exit 1
        /data/adb/ksu/bin/busybox sleep 0.2
    done
fi''')


def start_service(device):
    # MCP command.run cleans its process group. SSH + setsid deliberately starts
    # the same persistent entry point KernelSU invokes at boot.
    device.ssh_root(f'''rm -f {MODULE}/disable {BASE}/service.json
/data/adb/ksu/bin/busybox setsid /data/adb/ksu/bin/busybox sh {MODULE}/service.sh </dev/null >/dev/null 2>&1 &''')


def service_status(device):
    state = json.loads(device.ssh_root(f"cat {BASE}/service.json"))
    pid = state.get("pid")
    if not isinstance(pid, int) or pid <= 1 or state.get("version") != VERSION:
        raise DeviceError("Unexpected service heartbeat")
    device.ssh_root(f'test "$(readlink /proc/{pid}/exe)" = {PROGRAM}')
    return state


def restore(device, backup):
    if not re.fullmatch(re.escape(BASE) + r"/backups/[0-9]+", backup):
        raise DeviceError("Unexpected backup path")
    saved = json.loads(device.ssh_root(f"cat {backup}/restore.json"))
    stop_service(device)
    device.ssh_root(f'''cp -p {backup}/hhu-login {PROGRAM}.pending
mv {PROGRAM}.pending {PROGRAM}
cp -p {backup}/installation.json {BASE}/installation.json
rm -f {BASE}/hhu-wifi.jar {BASE}/service.json {BASE}/supervisor.pid
if [ -f {backup}/hhu-wifi.jar ]; then cp -p {backup}/hhu-wifi.jar {BASE}/hhu-wifi.jar; fi
rm -rf {MODULE}
if [ -d {backup}/module ]; then cp -a {backup}/module {MODULE}; fi''')
    restore_rules(device, saved["rules"])
    if saved["module_enabled"]:
        start_service(device)


def upgrade(device, binary, jar):
    binary, jar = Path(binary).resolve(), Path(jar).resolve()
    if not binary.is_file() or not jar.is_file():
        raise DeviceError("Candidate program or Wi-Fi adapter is missing")
    receipt = device.receipt()
    status = device.tool("context", "status", {"detail": "full"})
    if status.get("runtime", {}).get("readiness") != "ready" or status.get("capabilities", {}).get("command.root", {}).get("state") != "available":
        raise DeviceError("Root backend is unavailable")
    staging = device.ssh_root("umask 077\nmktemp -d /data/local/tmp/hhu-login.XXXXXX").decode().strip()
    if not re.fullmatch(r"/data/local/tmp/hhu-login\.[A-Za-z0-9]+", staging):
        raise DeviceError("Unexpected staging directory")
    backup, changed = BASE + "/backups/" + str(time.time_ns()), False
    try:
        for source, name, mode in ((binary, "hhu-login", "700"), (jar, "hhu-wifi.jar", "600")):
            target = shlex.quote(staging + "/" + name)
            device.ssh_root(f"umask 077\ncat > {target}\nchmod {mode} {target}", source.read_bytes(), timeout=40)
        candidate = shlex.quote(staging + "/hhu-login")
        version = device.root(candidate + " --version")["stdout"].strip()
        if version != VERSION:
            raise DeviceError("Unexpected candidate version")
        device.root(candidate + " --check-runtime", timeout_ms=20000)
        device.root(candidate + " --check", allowed=(0, 10, 11), timeout_ms=15000)
        print(json.dumps({"candidate_validated": True, "version": version}), flush=True)
        saved = {"rules": rule_states(device, receipt["automations"]), "module_enabled": False}
        module = device.ssh_root(f'''if [ -d {MODULE} ]; then
    test "$(sed -n 's/^id=//p' {MODULE}/module.prop)" = hhu_login
    if [ ! -e {MODULE}/disable ] && [ ! -e {MODULE}/remove ]; then echo enabled; fi
fi''').strip()
        saved["module_enabled"] = module == b"enabled"
        device.ssh_root(f'''umask 077
mkdir -p {backup}
chmod 700 {BASE}/backups {backup}
cp -p {PROGRAM} {BASE}/installation.json {backup}/
if [ -f {BASE}/hhu-wifi.jar ]; then cp -p {BASE}/hhu-wifi.jar {backup}/; fi
if [ -d {MODULE} ]; then cp -a {MODULE} {backup}/module; fi''')
        device.write_json(backup + "/restore.json", saved)
        changed = True
        stop_service(device)
        orphans = stop_rules(device, receipt["automations"], allow_orphan=True)
        device.ssh_root(f'''cp {candidate} {PROGRAM}.pending
chmod 700 {PROGRAM}.pending
mv {PROGRAM}.pending {PROGRAM}
cp {shlex.quote(staging + '/hhu-wifi.jar')} {BASE}/hhu-wifi.jar.pending
chmod 600 {BASE}/hhu-wifi.jar.pending
mv {BASE}/hhu-wifi.jar.pending {BASE}/hhu-wifi.jar
mkdir -p {MODULE}
chmod 700 {MODULE}
touch {MODULE}/disable''')
        for file in ("module.prop", "service.sh", "skip_mount"):
            mode = "700" if file == "service.sh" else "600"
            device.ssh_root(f"umask 077\ncat > {MODULE}/{file}\nchmod {mode} {MODULE}/{file}",
                            (Path(__file__).parent / "module" / file).read_bytes())
        device.write_json(BASE + "/installation.json", {"version": VERSION, "scheduler": "kernelsu",
                          "module": MODULE, "automations": receipt["automations"], "backup": backup,
                          "orphan_tasks": orphans})
        device.root(PROGRAM + " --check-runtime", timeout_ms=20000)
        initial = device.root(PROGRAM, timeout_ms=90000)
        device.root(PROGRAM + " --check", timeout_ms=15000)
        start_service(device)
        for _ in range(20):
            try:
                state = service_status(device)
                if state.get("finished_at") and state.get("exit_code") == 0:
                    return {"installed": True, "version": VERSION, "scheduler": "kernelsu", "backup": backup,
                            "service": state, "old_orphan_tasks": len(orphans),
                            "initial_output": initial.get("stdout", "").strip()}
            except DeviceError:
                pass
            time.sleep(0.5)
        raise DeviceError("New service has not completed its first round")
    except BaseException:
        if changed:
            try:
                restore(device, backup)
                print(json.dumps({"restored_previous_installation": True}), flush=True)
            except Exception:
                print(json.dumps({"rollback_incomplete": True, "backup": backup}), flush=True)
        raise
    finally:
        device.ssh_root("rm -rf " + shlex.quote(staging))


def install(device, binary):
    binary = Path(binary).resolve()
    if not binary.is_file():
        raise DeviceError("Candidate binary is missing")
    status = device.tool("context", "status", {"detail": "full"})
    if status.get("runtime", {}).get("readiness") != "ready" or any(
        status.get("capabilities", {}).get(key, {}).get("state") != "available"
        for key in ("command.root", "automation.persistent_time")
    ):
        raise DeviceError("Root scheduler is unavailable")
    existing = device.tool("automation", "list", {"limit": 500})["automations"]
    if any(rule.get("name") in {name for name, _ in RULES} for rule in existing):
        raise DeviceError("HHU rules already exist; inspect before replacing them")
    device.ssh_root("test ! -e " + BASE)
    staging = device.ssh_root("umask 077\nmktemp -d /data/local/tmp/hhu-login.XXXXXX").decode().strip()
    if not re.fullmatch(r"/data/local/tmp/hhu-login\.[A-Za-z0-9]+", staging):
        raise DeviceError("Unexpected staging directory")
    records = []
    created = False
    try:
        candidate = shlex.quote(staging + "/hhu-login")
        device.ssh_root("umask 077\ncat > " + candidate + "\nchmod 700 " + candidate, binary.read_bytes(), timeout=35)
        if device.root(candidate + " --version")["stdout"].strip() != "1.0.0":
            raise DeviceError("Legacy install requires 1.0.0; use upgrade for an existing installation")
        check = device.root(candidate + " --check", allowed=(0, 10), timeout_ms=15000)
        print(json.dumps({"candidate_check": check["exit_code"], "candidate_output": check.get("stdout", "").strip()}), flush=True)
        credentials = windows_credentials()
        account = current_account(device)
        if account is not None and account != credentials["username"]:
            raise DeviceError("Windows credentials do not match the current Pad account")
        print(json.dumps({"credential_source": "existing Windows installation", "account_match": account is not None}), flush=True)
        device.ssh_root("umask 077\nmkdir " + BASE + "\nchmod 700 " + BASE)
        created = True
        device.write_json(BASE + "/installation.json", {"version": "1.0.0", "automations": []})
        device.ssh_root("cp " + candidate + " " + PROGRAM + "\nchmod 700 " + PROGRAM)
        device.write_json(BASE + "/config.json", credentials)
        for name, trigger in RULES:
            rule = device.tool("automation", "save", {"name": name, "enabled": False, "trigger": trigger,
                "action": {"type": "call", "tool": "command", "action": "run",
                           "args": {"command": PROGRAM, "run_as": "root", "timeout_ms": 90000, "max_output_bytes": 4096}}})
            if rule.get("enabled") is not False:
                raise DeviceError("New rule was unexpectedly enabled")
            records.append({"automation_id": rule["automation_id"], "name": name})
            device.write_json(BASE + "/installation.json", {"version": "1.0.0", "automations": records})
        device.root(PROGRAM + " --check", allowed=(0, 10), timeout_ms=15000)
        initial = device.root(PROGRAM, timeout_ms=90000)
        device.root(PROGRAM + " --check", timeout_ms=15000)
        for record in records:
            rule = device.tool("automation", "get", {"automation_id": record["automation_id"]})["automation"]
            device.tool("automation", "set_enabled", {"automation_id": rule["automation_id"], "expected_revision": rule["revision"], "enabled": True})
        device.tool("automation", "run", {"automation_id": records[2]["automation_id"]})
        return {"installed": True, "enabled_rules": len(records), "initial_output": initial.get("stdout", "").strip()}
    except BaseException:
        if created:
            try:
                rollback(device, records)
                device.ssh_root("rm -rf " + BASE)
            except Exception:
                print(json.dumps({"rollback_incomplete": True, "receipt": BASE + "/installation.json"}), flush=True)
        raise
    finally:
        device.ssh_root("rm -rf " + shlex.quote(staging))


def inspect(device):
    receipt = device.receipt()
    rules = []
    for record in receipt["automations"]:
        current = device.tool("automation", "get", {"automation_id": record["automation_id"], "history_limit": 3})
        rule = current["automation"]
        rules.append({"name": rule["name"], "enabled": rule["enabled"], "trigger": rule["trigger"], "history": current.get("history", [])})
    check = device.root(PROGRAM + " --check", allowed=(0, 1, 10, 11), timeout_ms=15000)
    result = {"version": receipt["version"], "portal_check": check["exit_code"], "rules": rules}
    if receipt["version"] == VERSION:
        result.update(scheduler=receipt["scheduler"], service=service_status(device), backup=receipt["backup"])
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest="operation", required=True)
    sub.add_parser("status")
    sub.add_parser("rollback")
    deploy = sub.add_parser("install")
    deploy.add_argument("binary")
    update = sub.add_parser("upgrade")
    update.add_argument("binary")
    update.add_argument("jar")
    args = parser.parse_args()
    device = Device()
    if args.operation == "install":
        result = install(device, args.binary)
    elif args.operation == "upgrade":
        result = upgrade(device, args.binary, args.jar)
    elif args.operation == "rollback":
        result = rollback(device)
    else:
        result = inspect(device)
    print(json.dumps(result, ensure_ascii=False), flush=True)


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        # Imported dotenv/JSON errors may contain source text; expose only known safe errors.
        message = str(exc) if isinstance(exc, DeviceError) else type(exc).__name__
        print(json.dumps({"error": message}), flush=True)
        raise SystemExit(1)
