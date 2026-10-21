"""Exercise network recovery with fake nmcli/curl; never contact the real portal."""
import fcntl
import json
import os
from pathlib import Path
import subprocess
import tempfile
import unittest
from urllib.parse import quote


ROOT = Path(__file__).resolve().parent
AUTH_PAGE = (
    "<script>top.self.location.href='http://eportal.hhu.edu.cn/eportal/index.jsp?"
    "wlanuserip=10.0.0.2&test=a%20b'</script>\nhttp://123.123.123.123/"
)
ONLINE_PAGE = "<html>online</html>\nhttp://10.96.0.155/eportal/success.jsp?userIndex=test"
MOCK = '''#!/usr/bin/python3
import json, os, pathlib, sys
root = pathlib.Path(os.environ["HHU_TEST_DIR"])
name = pathlib.Path(sys.argv[0]).name
with (root / "calls").open("a") as stream:
    stream.write(json.dumps([name, *sys.argv[1:]]) + "\\n")
if name == "sleep" or name == "systemctl":
    sys.exit(0)
steps = json.loads((root / (name + ".json")).read_text())
count_file = root / (name + ".count")
count = int(count_file.read_text()) if count_file.exists() else 0
count_file.write_text(str(count + 1))
step = steps[min(count, len(steps) - 1)]
if name == "curl" and "--data-binary" in sys.argv:
    (root / "payload").write_text(sys.stdin.read())
print(step.get("out", ""), end="")
sys.exit(step.get("code", 0))
'''


class RecoveryTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory(prefix="hhu-login-test-")
        self.addCleanup(self.tmp.cleanup)
        self.path = Path(self.tmp.name)
        (self.path / "bin").mkdir()
        (self.path / "run").mkdir()
        self.config = self.path / "config.sh"
        self.config.write_text(
            "TARGET_SSID='Hohai University'\nPORTAL_USERNAME='dummy user'\n"
            "PORTAL_PASSWORD='dummy pass&%'\nSERVICE_NAME='test service'\n"
            "WIFI_INTERFACE='wlan-test'\n"
        )
        for command in ("curl", "nmcli", "sleep", "systemctl"):
            stub = self.path / "bin" / command
            stub.write_text(MOCK)
            stub.chmod(0o755)
        self.env = dict(os.environ, HHU_CONFIG_FILE=str(self.config),
                        RUNTIME_DIRECTORY=str(self.path / "run"),
                        HHU_TEST_DIR=str(self.path),
                        PATH=f"{self.path / 'bin'}:{os.environ['PATH']}")
        self.steps("nmcli", {"out": "*:Hohai University\n:Other network\n"})
        self.steps("curl", {"out": ONLINE_PAGE})

    def steps(self, command, *steps):
        (self.path / (command + ".json")).write_text(json.dumps(steps))

    def run_login(self, *args):
        return subprocess.run(["bash", str(ROOT / "hhu-login.sh"), *args],
                              env=self.env, text=True, capture_output=True, timeout=10)

    def calls(self, name):
        path = self.path / "calls"
        rows = [json.loads(line) for line in path.read_text().splitlines()] if path.exists() else []
        return [row[1:] for row in rows if row[0] == name]

    def test_online_only_probes_without_wifi_scan_or_login(self):
        result = self.run_login()
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(len(self.calls("curl")), 1)
        self.assertFalse((self.path / "payload").exists())
        self.assertIn("--rescan", self.calls("nmcli")[0])
        self.assertIn("no", self.calls("nmcli")[0])
        self.assertIn("wlan-test", self.calls("nmcli")[0])
        self.assertIn("--noproxy", self.calls("curl")[0])
        self.assertIn("--interface", self.calls("curl")[0])

    def test_foreign_ssid_and_disconnected_skip_all_http(self):
        for output in ("*:Mobile Hotspot\n:Hohai University\n", ""):
            with self.subTest(output=output):
                self.steps("nmcli", {"out": output})
                self.assertEqual(self.run_login().returncode, 0)
                self.assertEqual(self.calls("curl"), [])

    def test_transient_failure_retries_and_recovers_in_same_run(self):
        self.steps("curl", {"code": 28}, {"out": AUTH_PAGE},
                   {"out": '{"result": "success"}'}, {"out": ONLINE_PAGE})
        result = self.run_login()
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)
        self.assertEqual(self.calls("sleep"), [["2"]])
        self.assertIn("portal session confirmed", result.stdout)
        payload = (self.path / "payload").read_text()
        encode = lambda value: quote(quote(value, safe=""), safe="")
        self.assertIn("password=" + encode("dummy pass&%"), payload)
        self.assertIn("queryString=" + encode("wlanuserip=10.0.0.2&test=a%20b"), payload)
        self.assertNotIn("dummy pass", result.stdout + result.stderr)
        self.assertNotIn("dummy pass", json.dumps(self.calls("curl")))

    def test_read_only_check_never_submits(self):
        self.steps("curl", {"out": AUTH_PAGE})
        result = self.run_login("--check")
        self.assertEqual(result.returncode, 10)
        self.assertFalse((self.path / "payload").exists())
        self.assertEqual(list((self.path / "run").iterdir()), [])

    def test_switch_away_before_post_sends_no_credentials(self):
        self.steps("nmcli", {"out": "*:Hohai University\n"}, {"out": "*:Mobile Hotspot\n"})
        self.steps("curl", {"out": AUTH_PAGE})
        self.assertEqual(self.run_login().returncode, 0)
        self.assertFalse((self.path / "payload").exists())

    def test_rejected_login_has_cooldown_across_invocations(self):
        self.steps("curl", {"out": AUTH_PAGE}, {"out": '{"result":"fail","message":"test"}'},
                   {"out": AUTH_PAGE})
        self.assertEqual(self.run_login().returncode, 1)
        self.assertEqual(self.run_login().returncode, 0)
        self.assertEqual(len([c for c in self.calls("curl") if "--data-binary" in c]), 1)
        self.assertEqual(self.calls("sleep"), [])

    def test_total_failure_has_bounded_retries(self):
        self.steps("curl", {"code": 28})
        result = self.run_login()
        self.assertEqual(result.returncode, 1)
        self.assertEqual(len(self.calls("curl")), 3)
        self.assertEqual(self.calls("sleep"), [["2"], ["5"]])

    def test_login_response_alone_does_not_count_as_confirmed(self):
        self.steps("curl", {"out": AUTH_PAGE}, {"out": '{"result":"success"}'}, {"code": 28})
        result = self.run_login()
        self.assertEqual(result.returncode, 1)
        self.assertNotIn("Login successful", result.stdout)

    def test_existing_lock_prevents_duplicate_work(self):
        with (self.path / "run" / "login.lock").open("w") as lock:
            fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
            self.assertEqual(self.run_login().returncode, 0)
        self.assertEqual(self.calls("curl"), [])
        self.assertEqual(self.calls("nmcli"), [])

    def test_dispatcher_handles_global_events_without_connection_id(self):
        cases = [("up", "", True), ("dhcp4-change", "", True), ("reapply", "", True),
                 ("connectivity-change", "PORTAL", True), ("connectivity-change", "LIMITED", True),
                 ("connectivity-change", "FULL", False), ("connectivity-change", "NONE", False),
                 ("down", "", False), ("dns-change", "", False)]
        for action, connectivity, expected in cases:
            with self.subTest(action=action, connectivity=connectivity):
                before = len(self.calls("systemctl"))
                result = subprocess.run(["bash", str(ROOT / "99-hhu-login"), "", action],
                                        env=dict(self.env, CONNECTIVITY_STATE=connectivity),
                                        capture_output=True, timeout=5)
                self.assertEqual(result.returncode, 0)
                self.assertEqual(len(self.calls("systemctl")) - before, int(expected))
                if expected:
                    self.assertEqual(self.calls("systemctl")[-1],
                                     ["--no-block", "start", "hhu-login.service"])


if __name__ == "__main__":
    unittest.main()
