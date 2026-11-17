import contextlib
import copy
import io
import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import deploy


class FakeDevice:
    def __init__(self):
        self.rules = {}
        self.calls = []
        self.files = {}
        self.fail_check = False
        self.fail_enabling = False
        self.task_state = "running"
        self.candidate_version = "1.0.0"
        self.fail_runtime = False

    def ssh_root(self, command, data=None, timeout=20):
        self.calls.append(("ssh", command))
        if "mktemp" in command:
            return b"/data/local/tmp/hhu-login.test123\n"
        if command.startswith("cat ") and command[4:] in self.files:
            return json.dumps(self.files[command[4:]]).encode()
        return b""

    def root(self, command, allowed=(0,), timeout_ms=10000):
        self.calls.append(("root", command, sum(r["enabled"] for r in self.rules.values())))
        if self.fail_check and command == deploy.PROGRAM + " --check":
            raise deploy.DeviceError("simulated check failure")
        if self.fail_runtime and command.endswith(" --check-runtime"):
            raise deploy.DeviceError("simulated incompatible runtime")
        output = self.candidate_version if command.endswith(" --version") else "authenticated"
        return {"state": "completed", "exit_code": 0, "stdout": output}

    def write_json(self, path, value):
        self.files[path] = copy.deepcopy(value)

    def receipt(self):
        return self.files[deploy.BASE + "/installation.json"]

    def tool(self, name, action, inputs, timeout=25):
        self.calls.append((name, action, copy.deepcopy(inputs)))
        if name == "context":
            return {"runtime": {"readiness": "ready"}, "capabilities": {
                "command.root": {"state": "available"}, "automation.persistent_time": {"state": "available"}}}
        if name == "task_control":
            if action == "cancel":
                self.task_state = "cancelled"
            return {"state": self.task_state}
        if action == "list":
            return {"automations": list(self.rules.values())}
        if action == "save":
            rule = dict(inputs, automation_id="rule-" + str(len(self.rules) + 1), revision=1)
            self.rules[rule["automation_id"]] = rule
            return copy.deepcopy(rule)
        rule = self.rules[inputs["automation_id"]]
        if action == "get":
            return {"automation": copy.deepcopy(rule), "history": rule.get("history", [])}
        if action == "set_enabled":
            if self.fail_enabling and inputs["enabled"] and any(r["enabled"] for r in self.rules.values()):
                raise deploy.DeviceError("simulated enable failure")
            if inputs["expected_revision"] != rule["revision"]:
                raise AssertionError("stale revision used")
            rule["enabled"] = inputs["enabled"]
            rule["revision"] += 1
            return copy.deepcopy(rule)
        if action == "delete":
            if inputs["expected_revision"] != rule["revision"]:
                raise AssertionError("stale deletion revision")
            del self.rules[inputs["automation_id"]]
            return {"deleted": True}
        if action == "run":
            return {"run_requested": True}
        raise AssertionError("unexpected call")


class DeploymentTests(unittest.TestCase):
    def run_install(self, device, account="student"):
        with tempfile.TemporaryDirectory() as folder:
            candidate = Path(folder) / "hhu-login"
            candidate.write_bytes(b"synthetic candidate")
            with patch.object(deploy, "windows_credentials", return_value={
                "ssid": "Hohai University", "username": "student", "password": "synthetic $'中文", "service": "test"
            }), patch.object(deploy, "current_account", return_value=account), contextlib.redirect_stdout(io.StringIO()):
                return deploy.install(device, candidate)

    def test_rules_stay_disabled_until_checks_complete(self):
        device = FakeDevice()
        result = self.run_install(device)
        self.assertTrue(result["installed"])
        self.assertEqual(len(device.rules), 3)
        self.assertTrue(all(r["enabled"] for r in device.rules.values()))
        saves = [call for call in device.calls if call[:2] == ("automation", "save")]
        self.assertTrue(all(call[2]["enabled"] is False for call in saves))
        checks = [call for call in device.calls if call[0] == "root"]
        self.assertTrue(all(call[2] == 0 for call in checks))
        self.assertTrue(all("password" not in str(rule) for rule in device.rules.values()))

    def test_failed_check_removes_rules_before_program(self):
        device = FakeDevice()
        device.fail_check = True
        with self.assertRaises(deploy.DeviceError):
            self.run_install(device)
        self.assertEqual(device.rules, {})
        self.assertFalse(any(c[:2] == ("automation", "set_enabled") and c[2]["enabled"] for c in device.calls))
        self.assertIn(("ssh", "rm -rf " + deploy.BASE), device.calls)

    def test_partial_enable_failure_rolls_back_every_created_rule(self):
        device = FakeDevice()
        device.fail_enabling = True
        with self.assertRaises(deploy.DeviceError):
            self.run_install(device)
        self.assertEqual(device.rules, {})

    def test_different_account_stops_before_installation(self):
        device = FakeDevice()
        with self.assertRaises(deploy.DeviceError):
            self.run_install(device, account="another-account")
        self.assertEqual(device.rules, {})
        self.assertEqual(device.files, {})
        self.assertNotIn(("ssh", "rm -rf " + deploy.BASE), device.calls)

    def test_rollback_disables_all_rules_before_cancelling_and_removing(self):
        device = FakeDevice()
        self.run_install(device)
        first = next(iter(device.rules.values()))
        first["history"] = [{"task_id": "own-task", "state": "running"}]
        device.calls.clear()
        result = deploy.rollback(device)
        self.assertEqual(result["rules_removed"], 3)
        self.assertEqual(device.task_state, "cancelled")
        self.assertEqual(device.rules, {})
        cancel_at = next(i for i,c in enumerate(device.calls) if c[:2] == ("task_control", "cancel"))
        disable_at = [i for i,c in enumerate(device.calls) if c[:2] == ("automation", "set_enabled")]
        self.assertEqual(len(disable_at), 3)
        self.assertLess(max(disable_at), cancel_at)
        self.assertIn(deploy.BASE + "/config.json", device.files)

    def test_readonly_exit_classification_and_root_identity(self):
        device = object.__new__(deploy.Device)
        expected = {"state": "failed", "exit_code": 10, "actual_run_as": "root"}
        device.tool = lambda *args, **kwargs: expected
        self.assertEqual(device.root("check", allowed=(0, 10))["exit_code"], 10)
        expected["actual_run_as"] = "app"
        with self.assertRaises(deploy.DeviceError):
            device.root("check", allowed=(0, 10))

    def run_upgrade(self, device, start_error=False):
        device.candidate_version = deploy.VERSION
        with tempfile.TemporaryDirectory() as folder:
            binary, jar = Path(folder) / "hhu-login", Path(folder) / "hhu-wifi.jar"
            binary.write_bytes(b"synthetic candidate")
            jar.write_bytes(b"synthetic adapter")
            with patch.object(deploy, "start_service", side_effect=deploy.DeviceError("start failed") if start_error else None), \
                 patch.object(deploy, "service_status", return_value={"finished_at": "now", "exit_code": 0}), \
                 contextlib.redirect_stdout(io.StringIO()):
                return deploy.upgrade(device, binary, jar)

    def test_upgrade_rejects_candidate_before_stopping_working_rules(self):
        device = FakeDevice()
        self.run_install(device)
        device.calls.clear()
        device.fail_runtime = True
        with self.assertRaises(deploy.DeviceError):
            self.run_upgrade(device)
        self.assertTrue(all(r["enabled"] for r in device.rules.values()))
        self.assertFalse(any(c[:2] == ("automation", "set_enabled") for c in device.calls))
        self.assertEqual(device.receipt()["version"], "1.0.0")

    def test_upgrade_disables_old_rules_and_retains_private_state(self):
        device = FakeDevice()
        self.run_install(device)
        original_config = copy.deepcopy(device.files[deploy.BASE + "/config.json"])
        device.calls.clear()
        result = self.run_upgrade(device)
        self.assertEqual(result["version"], deploy.VERSION)
        self.assertFalse(any(r["enabled"] for r in device.rules.values()))
        formal = [c for c in device.calls if c[0] == "root" and c[1].startswith(deploy.PROGRAM)]
        self.assertTrue(formal)
        self.assertTrue(all(c[2] == 0 for c in formal))
        self.assertEqual(device.files[deploy.BASE + "/config.json"], original_config)
        backup = device.receipt()["backup"]
        self.assertTrue(all(r["enabled"] for r in device.files[backup + "/restore.json"]["rules"]))

    def test_failed_service_start_restores_old_rules_and_files(self):
        device = FakeDevice()
        self.run_install(device)
        device.calls.clear()
        with self.assertRaises(deploy.DeviceError):
            self.run_upgrade(device, start_error=True)
        self.assertTrue(all(r["enabled"] for r in device.rules.values()))
        restore_commands = [c[1] for c in device.calls if c[0] == "ssh" and "cp -p" in c[1] and "/hhu-login.pending" in c[1]]
        self.assertTrue(restore_commands)
        self.assertTrue(all("config.json" not in c and "session.json" not in c for c in restore_commands))

    def test_orphan_metadata_requires_process_and_login_lock_check(self):
        device = FakeDevice()
        self.run_install(device)
        first = next(iter(device.rules.values()))
        first["history"] = [{"task_id": "orphan"}]
        original_tool = device.tool
        def stuck(name, action, inputs, timeout=25):
            if name == "task_control":
                return {"state": "running"}
            return original_tool(name, action, inputs, timeout)
        with patch.object(device, "tool", side_effect=stuck), patch.object(deploy.time, "sleep"):
            orphans = deploy.stop_rules(device, device.receipt()["automations"], allow_orphan=True)
        self.assertEqual(orphans, ["orphan"])
        self.assertFalse(any(r["enabled"] for r in device.rules.values()))
        self.assertTrue(any(c[0] == "root" and "flock -n " + deploy.BASE + "/login.lock" in c[1] and "ps -A" in c[1] for c in device.calls))
        with patch.object(device, "tool", side_effect=stuck), patch.object(deploy.time, "sleep"), \
             patch.object(device, "root", side_effect=deploy.DeviceError("process still running")):
            with self.assertRaises(deploy.DeviceError):
                deploy.stop_rules(device, device.receipt()["automations"], allow_orphan=True)

    def test_stop_does_not_query_pruned_tasks_from_completed_history(self):
        device = FakeDevice()
        self.run_install(device)
        next(iter(device.rules.values()))["history"] = [{"task_id": "already-pruned", "state": "completed"}]
        device.calls.clear()
        deploy.stop_rules(device, device.receipt()["automations"])
        self.assertFalse(any(c[0] == "task_control" for c in device.calls))


if __name__ == "__main__":
    unittest.main()
