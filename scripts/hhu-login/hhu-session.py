#!/usr/bin/env python3
"""Remember this machine's portal session and recover it after a terminal limit."""
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile
import time
from urllib.parse import parse_qs, urlencode, urlsplit


API_URL = "http://eportal.hhu.edu.cn/eportal/InterFace.do?method="


def log(message):
    print(f"[HHU_LOGIN] {message}")


def mac(value):
    value = str(value).replace(":", "").replace("-", "").lower()
    return value if re.fullmatch(r"[0-9a-f]{12}", value) else ""


def local_mac(interface):
    result = subprocess.run(
        ["nmcli", "--escape", "no", "-g", "GENERAL.HWADDR", "device", "show", interface],
        capture_output=True, text=True, timeout=3, check=True,
    )
    address = mac(result.stdout.strip())
    if not address:
        raise ValueError("Wi-Fi MAC is unavailable")
    return address


def read_state(path):
    try:
        value = json.loads(path.read_text())
    except (FileNotFoundError, ValueError):
        return {}
    return value if isinstance(value, dict) else {}


def write_state(path, value):
    path.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
    pending = None
    try:
        with tempfile.NamedTemporaryFile(mode="w", dir=path.parent, delete=False) as stream:
            pending = Path(stream.name)
            json.dump(value, stream)
        os.replace(pending, path)
    finally:
        if pending is not None:
            pending.unlink(missing_ok=True)


def request(interface, method, index):
    result = subprocess.run(
        ["curl", "-q", "-4", "--noproxy", "*", "--interface", interface,
         "--connect-timeout", "2", "--max-time", "5", "--silent", "--show-error",
         "--fail", "--header", "Content-Type: application/x-www-form-urlencoded; charset=UTF-8",
         "--data-binary", "@-", API_URL + method],
        input=urlencode({"userIndex": index}).encode(), capture_output=True, timeout=6,
        check=True,
    )
    value = json.loads(result.stdout)
    if not isinstance(value, dict):
        raise ValueError("Unexpected session response")
    return value


def remember(path, interface, username, landing_url):
    url = urlsplit(landing_url.strip())
    if (url.scheme != "http" or url.netloc not in ("10.96.0.155", "eportal.hhu.edu.cn")
            or url.path != "/eportal/success.jsp"):
        return False
    index = parse_qs(url.query).get("userIndex", [""])[0]
    if not index:
        return False
    address = local_mac(interface)
    previous = read_state(path)
    if (previous.get("userIndex") == index and previous.get("userId") == username
            and previous.get("userMac") == address):
        return True
    write_state(path, {"userIndex": index, "userId": username, "userMac": address,
                       "retryAfter": previous.get("retryAfter", 0)})
    return True


def recover(path, interface, username, rejection, target_ssid):
    if (rejection.get("result") != "fail"
            or "limit_users_err" not in str(rejection.get("message", "")).lower()):
        return False
    previous = read_state(path)
    index = previous.get("userIndex")
    if (not isinstance(index, str) or not index or previous.get("userId") != username
            or previous.get("userMac") != local_mac(interface)):
        log("Terminal limit reached; no matching saved session. Use self-service to inspect devices.")
        return False
    if time.time() < previous.get("retryAfter", 0):
        log("Own-session recovery is cooling down; no logout submitted.")
        return False
    info = request(interface, "getOnlineUserInfo", index)
    if (info.get("result") not in ("success", "wait")
            or info.get("userIndex") != index or info.get("userId") != username
            or mac(info.get("userMac", "")) != previous["userMac"]):
        log("Saved session identity could not be confirmed; no logout submitted.")
        return False
    # Querying the old session may take seconds; the user can switch Wi-Fi meanwhile.
    network = subprocess.run(
        ["nmcli", "--escape", "no", "-t", "-f", "IN-USE,SSID", "device", "wifi", "list",
         "--rescan", "no", "ifname", interface],
        capture_output=True, text=True, timeout=3, check=True,
    )
    ssid = next((line[2:] for line in network.stdout.splitlines() if line.startswith("*:")), "")
    if ssid != target_ssid or local_mac(interface) != previous["userMac"]:
        log("Wi-Fi changed during recovery; no logout submitted.")
        return False
    # Persist before submitting: a lost response must not cause repeated logouts.
    previous["retryAfter"] = time.time() + 300
    write_state(path, previous)
    result = request(interface, "logout", index)
    if result.get("result") != "success":
        log("Portal did not confirm own-session logout; recovery paused for 5 minutes.")
        return False
    previous.pop("userIndex")
    write_state(path, previous)
    log("Portal accepted logout of the verified own session; retrying authentication.")
    return True


def main():
    action, interface, state_dir, target_ssid = sys.argv[1:]
    username = sys.stdin.readline().rstrip("\n")
    body = sys.stdin.read()
    path = Path(state_dir) / "session.json"
    try:
        if action == "remember":
            ok = remember(path, interface, username, body)
        elif action == "recover":
            rejection = json.loads(body)
            ok = isinstance(rejection, dict) and recover(path, interface, username, rejection, target_ssid)
        else:
            return 2
        return 0 if ok else 1
    except (OSError, ValueError, TypeError, subprocess.SubprocessError):
        log("Own-session operation could not be confirmed; automatic recovery stopped.")
        return 1


if __name__ == "__main__":
    sys.exit(main())
