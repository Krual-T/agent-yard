"""Regression tests for the on-demand SSHFS mount lifecycle."""

from contextlib import redirect_stdout
import errno
from io import StringIO
from pathlib import Path
import subprocess
import tempfile
import unittest
from unittest.mock import patch

from scripts.devices import mounts


class MountTests(unittest.TestCase):
    SOURCE = "fayu-dev-tsk:/home/tsk/projects/datgs"

    def setUp(self):
        workspace = self.enterContext(tempfile.TemporaryDirectory())
        self.workspace = Path(workspace)
        self.target = self.workspace / "remotes/fayu-dev-tsk/datgs"
        self.table = self.enterContext(patch.object(mounts, "mounted_filesystems", return_value={}))
        self.run_command = self.enterContext(patch.object(mounts.subprocess, "run"))

    def attach(self, kind="fuse.sshfs", source=SOURCE):
        self.table.return_value[str(self.target)] = (kind, source)

    def cli(self, action):
        with (
            patch.object(mounts.sys, "argv", ["mounts.py", "--workspace", str(self.workspace), action, "datgs"]),
            redirect_stdout(StringIO()) as output,
        ):
            return mounts.main(), output.getvalue()

    def test_ensure_mounts_unmounted_project_and_checks_health(self):
        def command(argv, **kwargs):
            if argv[0] == "sshfs":
                self.assertEqual(argv[1:3], [self.SOURCE, str(self.target)])
                self.assertTrue(kwargs["check"])
                self.attach()
            return subprocess.CompletedProcess(argv, 0)

        self.run_command.side_effect = command
        code, message = self.cli("ensure")
        self.assertEqual(code, 0)
        self.assertIn("mounted datgs:", message)
        self.assertTrue(self.target.is_dir())
        self.assertEqual(self.run_command.call_count, 2)
        self.assertEqual(self.run_command.call_args.args[0][-1], str(self.target))
        self.assertEqual(self.run_command.call_args.kwargs["timeout"], 10)

    def test_ensure_reuses_healthy_mount_without_remount(self):
        self.attach()
        self.run_command.return_value = subprocess.CompletedProcess([], 0)
        self.assertIn("reused datgs:", self.cli("ensure")[1])
        self.run_command.assert_called_once()
        self.assertEqual(self.run_command.call_args.args[0][0], mounts.sys.executable)

    def test_ensure_remounts_confirmed_disconnected_mount(self):
        self.attach()
        calls = []

        def command(argv, **_kwargs):
            calls.append(argv[0])
            if argv[0] == "fusermount3":
                self.assertEqual(argv[1:], ["-u", str(self.target)])
                del self.table.return_value[str(self.target)]
            elif argv[0] == "sshfs":
                self.attach()
            code = errno.ENOTCONN if len(calls) == 1 else 0
            return subprocess.CompletedProcess(argv, code)

        self.run_command.side_effect = command
        self.assertIn("remounted datgs:", self.cli("ensure")[1])
        self.assertEqual(calls, [mounts.sys.executable, "fusermount3", "sshfs", mounts.sys.executable])

    def test_ensure_does_not_detach_on_timeout(self):
        self.attach()
        self.run_command.side_effect = subprocess.TimeoutExpired(["stat"], 10)
        with self.assertRaisesRegex(RuntimeError, "timed out; keeping mount"):
            self.cli("ensure")
        self.run_command.assert_called_once()

    def test_ensure_rejects_other_health_error_without_unmounting(self):
        self.attach()
        self.run_command.return_value = subprocess.CompletedProcess([], errno.EACCES)
        with self.assertRaisesRegex(RuntimeError, "health check failed"):
            self.cli("ensure")
        self.run_command.assert_called_once()

    def test_ensure_does_not_overlay_busy_disconnected_mount(self):
        self.attach()
        self.run_command.side_effect = [
            subprocess.CompletedProcess([], errno.ENOTCONN),
            subprocess.CompletedProcess([], 1, "", "Device or resource busy"),
        ]
        with self.assertRaisesRegex(RuntimeError, "stale mount could not be detached"):
            self.cli("ensure")
        self.assertEqual(self.run_command.call_count, 2)
        self.assertEqual(self.run_command.call_args.args[0], ["fusermount3", "-u", str(self.target)])

    def test_umount_busy_is_a_successful_skip(self):
        self.attach()
        self.run_command.return_value = subprocess.CompletedProcess([], 1, "", "target is busy")
        code, message = self.cli("umount")
        self.assertEqual(code, 0)
        self.assertIn("target is busy; skipped", message)
        self.assertEqual(self.run_command.call_args.args[0], ["fusermount3", "-u", str(self.target)])

    def test_umount_uses_normal_unmount_and_is_idempotent(self):
        self.attach()
        self.run_command.return_value = subprocess.CompletedProcess([], 0)
        self.assertIn("unmounted datgs:", self.cli("umount")[1])
        self.assertEqual(self.run_command.call_args.args[0], ["fusermount3", "-u", str(self.target)])
        self.table.return_value.clear()
        self.run_command.reset_mock()
        self.assertIn("not mounted datgs:", self.cli("umount")[1])
        self.run_command.assert_not_called()

    def test_umount_reports_errors_other_than_busy(self):
        self.attach()
        self.run_command.return_value = subprocess.CompletedProcess([], 1, "", "Operation not permitted")
        with self.assertRaisesRegex(RuntimeError, "Operation not permitted"):
            self.cli("umount")

    def test_other_filesystem_is_left_in_place(self):
        self.attach("ext4", "/dev/test")
        for action in ("ensure", "umount"):
            with self.subTest(action=action), self.assertRaisesRegex(RuntimeError, "different filesystem"):
                self.cli(action)
        self.run_command.assert_not_called()

    def test_nonempty_directory_is_not_hidden(self):
        self.target.mkdir(parents=True)
        (self.target / "keep").touch()
        with self.assertRaisesRegex(RuntimeError, "nonempty directory"):
            self.cli("ensure")
        self.assertTrue((self.target / "keep").exists())
        self.run_command.assert_not_called()


if __name__ == "__main__":
    unittest.main()
