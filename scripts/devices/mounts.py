#!/usr/bin/env python3
"""Mount registered remote directories; run project commands through SSH."""

import argparse
import csv
import errno
import fcntl
import os
from pathlib import Path, PurePosixPath
import re
import shlex
import subprocess
import sys


ROOT = Path(__file__).resolve().parents[2]
SSH_OPTIONS = [
    "BatchMode=yes", "StrictHostKeyChecking=yes", "ConnectTimeout=10",
    "ServerAliveInterval=15", "ServerAliveCountMax=3",
]
MOUNT_OPTIONS = SSH_OPTIONS + [
    "reconnect", "idmap=user", "dir_cache=no", "direct_io",
    "no_readahead", "sshfs_sync", "attr_timeout=0", "entry_timeout=0",
    "negative_timeout=0",
]


def mounted_filesystems():
    """Read mount metadata without accessing a possibly disconnected mount."""
    def unescape(value):
        return re.sub(r"\\([0-7]{3})", lambda m: chr(int(m[1], 8)), value)

    mounts = {}
    for line in Path("/proc/self/mountinfo").read_text().splitlines():
        before, after = line.split(" - ", 1)
        kind, source, *_ = after.split()
        mounts[unescape(before.split()[4])] = (kind, unescape(source))
    return mounts


def expected_mount(target, expected):
    mounted = mounted_filesystems().get(str(target))
    if mounted and mounted != expected:
        raise RuntimeError(f"different filesystem already mounted at {target}: {mounted}")
    return mounted is not None


def healthy_mount(target):
    # Bound a FUSE metadata request without detaching mounts on ambiguous failures.
    try:
        result = subprocess.run([
            sys.executable, "-c",
            "import os, sys\ntry: os.stat(sys.argv[1])\n"
            "except OSError as error: sys.exit(error.errno or 1)",
            str(target),
        ], timeout=10)
    except subprocess.TimeoutExpired as error:
        raise RuntimeError(f"health check timed out; keeping mount at {target}") from error
    if result.returncode == errno.ENOTCONN:
        return False
    if result.returncode:
        raise RuntimeError(f"health check failed at {target}: {os.strerror(result.returncode)}")
    return True


def unmount(target):
    result = subprocess.run(
        ["fusermount3", "-u", str(target)], timeout=15, capture_output=True, text=True,
        env={**os.environ, "LC_ALL": "C"},
    )
    if result.returncode == 0:
        return True
    message = (result.stderr or result.stdout).strip()
    if any(reason in message.lower() for reason in ("target is busy", "device or resource busy")):
        return False
    raise RuntimeError(f"could not unmount {target}: {message or f'exit {result.returncode}'}")


def ensure_mount(target, source):
    expected = ("fuse.sshfs", source)
    remount = expected_mount(target, expected)
    if remount:
        if healthy_mount(target):
            return "reused"
        if not unmount(target) or expected_mount(target, expected):
            raise RuntimeError(f"stale mount could not be detached; keeping it at {target}")

    if target.is_symlink():
        raise RuntimeError(f"mountpoint must be a directory, not a symlink: {target}")
    target.mkdir(parents=True, exist_ok=True)
    if any(target.iterdir()):
        raise RuntimeError(f"refusing to hide nonempty directory: {target}")
    subprocess.run(
        ["sshfs", source, str(target), "-o", ",".join(MOUNT_OPTIONS)], check=True, timeout=30,
    )
    if not expected_mount(target, expected) or not healthy_mount(target):
        raise RuntimeError(f"mount did not become available: {target}")
    return "remounted" if remount else "mounted"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--workspace", type=Path, default=ROOT)
    commands = parser.add_subparsers(dest="action", required=True)
    commands.add_parser("list", help="show configured paths and mount state")
    commands.add_parser("ensure", help="mount or reuse one registered project").add_argument("name")
    commands.add_parser("umount", help="unmount one project unless it is busy").add_argument("name")
    execute = commands.add_parser("exec", help="execute argv on the registered SSH host")
    execute.add_argument("name")
    execute.add_argument("command", nargs=argparse.REMAINDER)
    args = parser.parse_args()

    with Path(__file__).resolve().with_suffix(".tsv").open(newline="") as stream:
        entries = list(csv.DictReader(stream, delimiter="\t"))
    if not entries or len({entry["name"] for entry in entries}) != len(entries):
        parser.error("mount table must contain unique names")
    workspace = args.workspace.resolve()
    for entry in entries:
        relative = Path(entry["local"])
        if (len(relative.parts) != 3 or relative.parts[:2] != ("remotes", entry["host"])
                or ".." in relative.parts):
            parser.error("local paths must be remotes/<host>/<project> inside the workspace")
        if not PurePosixPath(entry["remote"]).is_absolute():
            parser.error("remote paths must be absolute")
        entry["target"] = workspace / relative
        entry["source"] = f"{entry['host']}:{entry['remote']}"

    if args.action == "list":
        mounts = mounted_filesystems()
        for entry in entries:
            target = entry["target"]
            mounted = mounts.get(str(target))
            expected = ("fuse.sshfs", entry["source"])
            state = "mounted" if mounted == expected else "other mount" if mounted else "unmounted"
            print(f"{entry['name']}\t{state}\t{entry['source']}\t{target}")
        return 0

    entry = next((entry for entry in entries if entry["name"] == args.name), None)
    if entry is None:
        parser.error(f"unknown entry: {args.name}")

    if args.action == "exec":
        command = args.command
        if command[:1] == ["--"]:
            command = command[1:]
        if not command:
            parser.error("exec requires a command after the entry name")
        remote_command = f"cd {shlex.quote(entry['remote'])} && {shlex.join(command)}"
        ssh = ["ssh"]
        for option in SSH_OPTIONS:
            ssh.extend(["-o", option])
        return subprocess.run([*ssh, entry["host"], remote_command]).returncode

    target = entry["target"]
    mount_root = workspace / "remotes"
    mount_root.mkdir(exist_ok=True)
    # Serialize changes from parallel sessions without leaving a lock file.
    fd = os.open(mount_root, os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW)
    try:
        fcntl.flock(fd, fcntl.LOCK_EX)
        if target.parent.is_symlink():
            raise RuntimeError(f"mountpoint parent must not be a symlink: {target.parent}")
        if args.action == "ensure":
            state = ensure_mount(target, entry["source"])
        elif not expected_mount(target, ("fuse.sshfs", entry["source"])):
            state = "not mounted"
        elif unmount(target):
            state = "unmounted"
        else:
            state = "target is busy; skipped unmount of"
        print(f"{state} {entry['name']}: {target}")
    finally:
        os.close(fd)
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except (OSError, RuntimeError, subprocess.SubprocessError) as error:
        print(f"mounts: {error}", file=sys.stderr)
        sys.exit(1)
